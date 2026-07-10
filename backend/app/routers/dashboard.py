from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models import Space, Page, Certification, TestCase, CaseStatus, Task
from app.schemas import DashboardStats, SpaceDashboard, CertificationSummary, TaskSummary

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(db: Session = Depends(get_db)):
    total_spaces = db.query(func.count(Space.id)).scalar() or 0
    total_pages = db.query(func.count(Page.id)).filter(Page.is_archived == False).scalar() or 0
    total_certs = db.query(func.count(Certification.id)).scalar() or 0
    total_cases = db.query(func.count(TestCase.id)).scalar() or 0
    
    stats = db.query(
        TestCase.status,
        func.count(TestCase.id).label("count")
    ).group_by(TestCase.status).all()
    
    stats_dict = {s.status: s.count for s in stats}
    
    approved = stats_dict.get(CaseStatus.APPROVED.value, 0)
    pending = stats_dict.get(CaseStatus.PENDING.value, 0)
    
    approval_rate = round((approved / total_cases * 100), 1) if total_cases > 0 else 0.0
    
    return DashboardStats(
        total_spaces=total_spaces,
        total_pages=total_pages,
        total_certifications=total_certs,
        total_test_cases=total_cases,
        approved_cases=approved,
        pending_cases=pending,
        approval_rate=approval_rate
    )


@router.get("/recent-activity")
def get_recent_activity(db: Session = Depends(get_db)):
    recent_certs = db.query(Certification).order_by(
        Certification.updated_at.desc()
    ).limit(5).all()
    
    recent_pages = db.query(Page).filter(
        Page.is_archived == False
    ).order_by(
        Page.updated_at.desc()
    ).limit(5).all()
    
    return {
        "recent_certifications": [
            {
                "id": c.id,
                "name": c.name,
                "environment": c.environment,
                "updated_at": str(c.updated_at)
            }
            for c in recent_certs
        ],
        "recent_pages": [
            {
                "id": p.id,
                "title": p.title,
                "space_id": p.space_id,
                "updated_at": str(p.updated_at)
            }
            for p in recent_pages
        ]
    }


@router.get("/space/{space_id}", response_model=SpaceDashboard)
def get_space_dashboard(space_id: int, db: Session = Depends(get_db)):
    space = db.query(Space).filter(Space.id == space_id).first()
    if not space:
        raise HTTPException(status_code=404, detail="Space not found")

    certs = db.query(Certification).filter(
        Certification.space_id == space_id
    ).order_by(Certification.updated_at.desc()).all()

    total_certifications = len(certs)
    total_test_cases = 0
    approved_cases = 0
    pending_cases = 0

    cert_summaries = []
    for cert in certs:
        stats = db.query(
            TestCase.status,
            func.count(TestCase.id).label("count")
        ).filter(
            TestCase.certification_id == cert.id
        ).group_by(TestCase.status).all()

        stats_dict = {s.status: s.count for s in stats}
        cert_total = sum(stats_dict.values())
        cert_approved = stats_dict.get(CaseStatus.APPROVED.value, 0)
        cert_pending = stats_dict.get(CaseStatus.PENDING.value, 0)
        cert_in_progress = stats_dict.get(CaseStatus.IN_PROGRESS.value, 0)
        cert_rejected = stats_dict.get(CaseStatus.REJECTED.value, 0)

        total_test_cases += cert_total
        approved_cases += cert_approved
        pending_cases += cert_pending

        cert_summaries.append(CertificationSummary(
            id=cert.id,
            name=cert.name,
            environment=cert.environment,
            version=cert.version,
            total_cases=cert_total,
            approved_cases=cert_approved,
            pending_cases=cert_pending,
            in_progress_cases=cert_in_progress,
            rejected_cases=cert_rejected,
        ))

    approval_rate = round((approved_cases / total_test_cases * 100), 1) if total_test_cases > 0 else 0.0

    cert_ids = [c.id for c in certs]
    recent_tasks_raw = []
    if cert_ids:
        from sqlalchemy import desc
        recent_tasks_raw = db.query(Task).filter(
            Task.certification_id.in_(cert_ids)
        ).order_by(desc(Task.created_at)).limit(10).all()

    cert_map = {c.id: c.name for c in certs}
    recent_tasks = [
        TaskSummary(
            id=t.id,
            title=t.title,
            description=t.description,
            status=t.status,
            priority=t.priority,
            certification_name=cert_map.get(t.certification_id, ""),
            certification_id=t.certification_id,
        )
        for t in recent_tasks_raw
    ]

    return SpaceDashboard(
        total_certifications=total_certifications,
        total_test_cases=total_test_cases,
        approved_cases=approved_cases,
        pending_cases=pending_cases,
        approval_rate=approval_rate,
        certifications=cert_summaries,
        recent_tasks=recent_tasks,
    )
