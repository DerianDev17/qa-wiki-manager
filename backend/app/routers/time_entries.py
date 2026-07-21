from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
import io
import csv

from app.database import get_db
from app.models import TimeEntry, GtiCertification
from app.schemas import (
    TimeEntry as TimeEntrySchema,
    TimeEntryCreate,
    TimeEntryUpdate,
    TimerStart,
    ManualTimeEntry,
    TimeReport,
    TimeBucket,
)

router = APIRouter(prefix="/api/time-entries", tags=["time-entries"])


def _enrich(entry: TimeEntry) -> TimeEntry:
    """Populate display name fields from relationships."""
    if entry.gti_certification:
        entry.gti_certification_name = entry.gti_certification.nombre
    return entry


def _enrich_list(entries: list) -> list:
    for e in entries:
        _enrich(e)
    return entries


@router.get("/current", response_model=TimeEntrySchema)
def get_current_timer(db: Session = Depends(get_db)):
    entry = db.query(TimeEntry).filter(
        TimeEntry.is_running == True
    ).order_by(TimeEntry.start_time.desc()).first()
    if not entry:
        raise HTTPException(status_code=404, detail="No active timer")
    return _enrich(entry)


@router.post("/timer/start", response_model=TimeEntrySchema, status_code=status.HTTP_201_CREATED)
def start_timer(data: TimerStart, db: Session = Depends(get_db)):
    active = db.query(TimeEntry).filter(
        TimeEntry.is_running == True
    ).first()
    if active:
        raise HTTPException(status_code=400, detail="Ya hay un timer activo. Detenlo antes de iniciar uno nuevo.")

    if data.gti_certification_id:
        gti_cert = db.query(GtiCertification).filter(GtiCertification.id == data.gti_certification_id).first()
        if not gti_cert:
            raise HTTPException(status_code=404, detail="GTI certification not found")

    entry = TimeEntry(
        gti_certification_id=data.gti_certification_id,
        description=data.description,
        start_time=datetime.utcnow(),
        is_running=True,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return _enrich(entry)


@router.post("/timer/stop", response_model=TimeEntrySchema)
def stop_timer(db: Session = Depends(get_db)):
    entry = db.query(TimeEntry).filter(
        TimeEntry.is_running == True
    ).first()
    if not entry:
        raise HTTPException(status_code=404, detail="No active timer to stop")

    entry.end_time = datetime.utcnow()
    delta = entry.end_time - entry.start_time
    entry.duration_seconds = int(delta.total_seconds())
    entry.is_running = False
    db.commit()
    db.refresh(entry)
    return _enrich(entry)


@router.get("/", response_model=List[TimeEntrySchema])
def list_time_entries(
    gti_certification_id: Optional[int] = Query(None),
    user: Optional[str] = Query(None),
    from_date: Optional[str] = Query(None),
    to_date: Optional[str] = Query(None),
    limit: int = Query(100, le=500),
    offset: int = Query(0),
    db: Session = Depends(get_db)
):
    query = db.query(TimeEntry)

    if gti_certification_id is not None:
        query = query.filter(TimeEntry.gti_certification_id == gti_certification_id)
    if user:
        query = query.filter(TimeEntry.user == user)
    if from_date:
        query = query.filter(TimeEntry.start_time >= datetime.fromisoformat(from_date))
    if to_date:
        query = query.filter(TimeEntry.start_time <= datetime.fromisoformat(to_date))

    return _enrich_list(query.order_by(TimeEntry.start_time.desc()).offset(offset).limit(limit).all())


@router.get("/{entry_id}", response_model=TimeEntrySchema)
def get_time_entry(entry_id: int, db: Session = Depends(get_db)):
    entry = db.query(TimeEntry).filter(TimeEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Time entry not found")
    return _enrich(entry)


@router.post("/manual", response_model=TimeEntrySchema, status_code=status.HTTP_201_CREATED)
def create_manual_entry(data: ManualTimeEntry, db: Session = Depends(get_db)):
    if data.start_time > data.end_time:
        raise HTTPException(status_code=400, detail="start_time must be before end_time")

    if data.gti_certification_id:
        gti_cert = db.query(GtiCertification).filter(GtiCertification.id == data.gti_certification_id).first()
        if not gti_cert:
            raise HTTPException(status_code=404, detail="GTI certification not found")

    duration = data.duration_seconds
    if duration is None:
        delta = data.end_time - data.start_time
        duration = int(delta.total_seconds())
    if duration < 0:
        raise HTTPException(status_code=400, detail="Duration must be positive")

    entry = TimeEntry(
        gti_certification_id=data.gti_certification_id,
        description=data.description,
        start_time=data.start_time,
        end_time=data.end_time,
        duration_seconds=duration,
        is_running=False,
        user=data.user,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return _enrich(entry)


@router.put("/{entry_id}", response_model=TimeEntrySchema)
def update_time_entry(entry_id: int, data: TimeEntryUpdate, db: Session = Depends(get_db)):
    entry = db.query(TimeEntry).filter(TimeEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Time entry not found")
    if entry.is_running:
        raise HTTPException(status_code=400, detail="Cannot edit a running timer")

    update_data = data.model_dump(exclude_unset=True)
    if "gti_certification_id" in update_data and update_data["gti_certification_id"] is not None:
        gti_cert = db.query(GtiCertification).filter(GtiCertification.id == update_data["gti_certification_id"]).first()
        if not gti_cert:
            raise HTTPException(status_code=404, detail="GTI certification not found")

    duration = update_data.get("duration_seconds", entry.duration_seconds)
    if duration is not None and duration < 0:
        raise HTTPException(status_code=400, detail="Duration must be positive")

    start_time = update_data.get("start_time", entry.start_time)
    end_time = update_data.get("end_time", entry.end_time)
    if start_time is not None and end_time is not None and start_time > end_time:
        raise HTTPException(status_code=400, detail="start_time must be before end_time")

    for key, value in update_data.items():
        setattr(entry, key, value)

    db.commit()
    db.refresh(entry)
    return _enrich(entry)


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_time_entry(entry_id: int, db: Session = Depends(get_db)):
    entry = db.query(TimeEntry).filter(TimeEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Time entry not found")
    if entry.is_running:
        raise HTTPException(status_code=400, detail="Cannot delete a running timer")
    db.delete(entry)
    db.commit()


@router.get("/reports/aggregated", response_model=TimeReport)
def get_time_report(
    gti_certification_id: Optional[int] = Query(None),
    user: Optional[str] = Query(None),
    from_date: Optional[str] = Query(None),
    to_date: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(TimeEntry).filter(TimeEntry.is_running == False)

    if gti_certification_id is not None:
        query = query.filter(TimeEntry.gti_certification_id == gti_certification_id)
    if user:
        query = query.filter(TimeEntry.user == user)
    if from_date:
        query = query.filter(TimeEntry.start_time >= datetime.fromisoformat(from_date))
    if to_date:
        query = query.filter(TimeEntry.start_time <= datetime.fromisoformat(to_date))

    entries = query.all()
    total_seconds = sum(e.duration_seconds or 0 for e in entries)

    cert_groups = {}
    for e in entries:
        if e.gti_certification_id:
            cert_name = "Unknown"
            if e.gti_certification:
                cert_name = e.gti_certification.nombre
            key = str(e.gti_certification_id)
            if key not in cert_groups:
                cert_groups[key] = {"id": e.gti_certification_id, "name": cert_name, "total_seconds": 0}
            cert_groups[key]["total_seconds"] += e.duration_seconds or 0

    user_groups = {}
    for e in entries:
        u = e.user or "Unknown"
        if u not in user_groups:
            user_groups[u] = {"id": 0, "name": u, "total_seconds": 0}
        user_groups[u]["total_seconds"] += e.duration_seconds or 0

    date_groups = {}
    for e in entries:
        d = e.start_time.strftime("%Y-%m-%d")
        if d not in date_groups:
            date_groups[d] = {"id": 0, "name": d, "total_seconds": 0}
        date_groups[d]["total_seconds"] += e.duration_seconds or 0

    return TimeReport(
        total_seconds=total_seconds,
        entries_count=len(entries),
        by_certification=[TimeBucket(**v) for v in cert_groups.values()],
        by_user=[TimeBucket(**v) for v in user_groups.values()],
        by_date=[TimeBucket(**v) for v in sorted(date_groups.values(), key=lambda x: x["name"])],
    )


@router.get("/export/csv")
def export_csv(
    gti_certification_id: Optional[int] = Query(None),
    user: Optional[str] = Query(None),
    from_date: Optional[str] = Query(None),
    to_date: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(TimeEntry).filter(TimeEntry.is_running == False)

    if gti_certification_id is not None:
        query = query.filter(TimeEntry.gti_certification_id == gti_certification_id)
    if user:
        query = query.filter(TimeEntry.user == user)
    if from_date:
        query = query.filter(TimeEntry.start_time >= datetime.fromisoformat(from_date))
    if to_date:
        query = query.filter(TimeEntry.start_time <= datetime.fromisoformat(to_date))

    entries = query.order_by(TimeEntry.start_time.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Certificación GTI", "Descripción", "Usuario", "Inicio", "Fin", "Duración (seg)", "Duración (HH:MM:SS)"])
    for e in entries:
        cert_name = e.gti_certification.nombre if e.gti_certification else ""
        hours = e.duration_seconds // 3600 if e.duration_seconds else 0
        mins = (e.duration_seconds % 3600) // 60 if e.duration_seconds else 0
        secs = e.duration_seconds % 60 if e.duration_seconds else 0
        writer.writerow([
            e.id, cert_name, e.description or "",
            e.user, e.start_time.isoformat(),
            e.end_time.isoformat() if e.end_time else "",
            e.duration_seconds or 0,
            f"{hours:02d}:{mins:02d}:{secs:02d}"
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=time_entries.csv"}
    )


@router.get("/export/excel")
def export_excel(
    gti_certification_id: Optional[int] = Query(None),
    user: Optional[str] = Query(None),
    from_date: Optional[str] = Query(None),
    to_date: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment

    query = db.query(TimeEntry).filter(TimeEntry.is_running == False)

    if gti_certification_id is not None:
        query = query.filter(TimeEntry.gti_certification_id == gti_certification_id)
    if user:
        query = query.filter(TimeEntry.user == user)
    if from_date:
        query = query.filter(TimeEntry.start_time >= datetime.fromisoformat(from_date))
    if to_date:
        query = query.filter(TimeEntry.start_time <= datetime.fromisoformat(to_date))

    entries = query.order_by(TimeEntry.start_time.desc()).all()

    wb = Workbook()
    ws = wb.active
    ws.title = "Time Entries"

    headers = ["ID", "Certificación GTI", "Descripción", "Usuario", "Inicio", "Fin", "Duración (seg)", "Duración (HH:MM:SS)"]
    header_font = Font(bold=True, color="FFFFFF")
    header_fill = PatternFill(start_color="2563EB", end_color="2563EB", fill_type="solid")

    for col, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col, value=header)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center")

    for row, e in enumerate(entries, 2):
        cert_name = e.gti_certification.nombre if e.gti_certification else ""
        hours = e.duration_seconds // 3600 if e.duration_seconds else 0
        mins = (e.duration_seconds % 3600) // 60 if e.duration_seconds else 0
        secs = e.duration_seconds % 60 if e.duration_seconds else 0
        ws.cell(row=row, column=1, value=e.id)
        ws.cell(row=row, column=2, value=cert_name)
        ws.cell(row=row, column=3, value=e.description or "")
        ws.cell(row=row, column=4, value=e.user)
        ws.cell(row=row, column=5, value=e.start_time.isoformat())
        ws.cell(row=row, column=6, value=e.end_time.isoformat() if e.end_time else "")
        ws.cell(row=row, column=7, value=e.duration_seconds or 0)
        ws.cell(row=row, column=8, value=f"{hours:02d}:{mins:02d}:{secs:02d}")

    for col in range(1, 9):
        ws.column_dimensions[chr(64 + col)].width = 20

    output = io.BytesIO()
    wb.save(output)
    output.seek(0)

    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=time_entries.xlsx"}
    )

