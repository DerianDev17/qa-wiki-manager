from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models import TestCase, Certification, Evidence, CaseStatus
from app.schemas import (
    TestCase as CaseSchema, TestCaseCreate, TestCaseUpdate,
    TestCaseBatchCreate, TestCaseWithEvidence
)

router = APIRouter(prefix="/api/test-cases", tags=["test-cases"])


@router.get("/", response_model=List[CaseSchema])
def get_test_cases(
    certification_id: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(TestCase)
    
    if certification_id is not None:
        query = query.filter(TestCase.certification_id == certification_id)
    
    if status:
        query = query.filter(TestCase.status == status)
    
    return query.order_by(TestCase.case_number).all()


@router.get("/stats/{certification_id}")
def get_case_stats(certification_id: int, db: Session = Depends(get_db)):
    cert = db.query(Certification).filter(Certification.id == certification_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="Certification not found")
    
    stats = db.query(
        TestCase.status,
        func.count(TestCase.id).label("count")
    ).filter(
        TestCase.certification_id == certification_id
    ).group_by(TestCase.status).all()
    
    result = {
        "total": 0,
        CaseStatus.PENDING.value: 0,
        CaseStatus.IN_PROGRESS.value: 0,
        CaseStatus.APPROVED.value: 0,
        CaseStatus.REJECTED.value: 0,
        CaseStatus.BLOCKED.value: 0,
}
    
    for stat in stats:
        status_key = stat.status
        if status_key in result:
            result[status_key] = stat.count
        result["total"] += stat.count
    
    result["approval_rate"] = round(
        (result[CaseStatus.APPROVED.value] / result["total"] * 100), 1
    ) if result["total"] > 0 else 0.0
    
    return result


@router.get("/{case_id}", response_model=TestCaseWithEvidence)
def get_test_case(case_id: int, db: Session = Depends(get_db)):
    case = db.query(TestCase).filter(TestCase.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Test case not found")
    
    evidence_count = db.query(func.count(Evidence.id)).filter(
        Evidence.test_case_id == case_id
    ).scalar()
    
    result = TestCaseWithEvidence.model_validate(case)
    result.evidence_count = evidence_count or 0
    return result


@router.post("/", response_model=CaseSchema, status_code=status.HTTP_201_CREATED)
def create_test_case(case: TestCaseCreate, db: Session = Depends(get_db)):
    cert = db.query(Certification).filter(Certification.id == case.certification_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="Certification not found")
    
    db_case = TestCase(**case.model_dump())
    db.add(db_case)
    db.commit()
    db.refresh(db_case)
    return db_case


@router.post("/batch", status_code=status.HTTP_201_CREATED)
def create_test_cases_batch(batch: TestCaseBatchCreate, db: Session = Depends(get_db)):
    cert = db.query(Certification).filter(Certification.id == batch.certification_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="Certification not found")
    
    now = datetime.utcnow()
    cases = []
    
    for i in range(batch.start_index, batch.start_index + batch.count):
        case_number = str(i).zfill(batch.digits)
        full_case_id = f"{batch.prefix}{case_number}"
        
        case = TestCase(
            certification_id=batch.certification_id,
            case_number=case_number,
            prefix=batch.prefix,
            status=CaseStatus.PENDING.value,
            created_at=now,
            updated_at=now
        )
        cases.append(case)
    
    db.add_all(cases)
    db.commit()
    
    return {
        "created": len(cases),
        "prefix": batch.prefix,
        "start_index": batch.start_index,
        "end_index": batch.start_index + batch.count - 1,
        "message": f"Created {len(cases)} test cases"
    }


@router.put("/{case_id}", response_model=CaseSchema)
def update_test_case(case_id: int, case: TestCaseUpdate, db: Session = Depends(get_db)):
    db_case = db.query(TestCase).filter(TestCase.id == case_id).first()
    if not db_case:
        raise HTTPException(status_code=404, detail="Test case not found")
    
    update_data = case.model_dump(exclude_unset=True)
    
    if "status" in update_data:
        valid_statuses = [s.value for s in CaseStatus]
        if update_data["status"] not in valid_statuses:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status. Valid values: {', '.join(valid_statuses)}"
            )
    
    for key, value in update_data.items():
        setattr(db_case, key, value)
    
    db.commit()
    db.refresh(db_case)
    return db_case


@router.delete("/{case_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_test_case(case_id: int, db: Session = Depends(get_db)):
    db_case = db.query(TestCase).filter(TestCase.id == case_id).first()
    if not db_case:
        raise HTTPException(status_code=404, detail="Test case not found")
    
    db.delete(db_case)
    db.commit()
