from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models import Task, Certification, TaskStatus, TaskPriority
from app.schemas import Task as TaskSchema, TaskCreate, TaskUpdate, TaskStats

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


@router.get("/", response_model=List[TaskSchema])
def get_tasks(
    certification_id: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(Task)

    if certification_id is not None:
        query = query.filter(Task.certification_id == certification_id)

    if status:
        query = query.filter(Task.status == status)

    return query.order_by(Task.created_at.desc()).all()


@router.get("/stats/{certification_id}")
def get_task_stats(certification_id: int, db: Session = Depends(get_db)):
    cert = db.query(Certification).filter(Certification.id == certification_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="Certification not found")

    stats = db.query(
        Task.status,
        func.count(Task.id).label("count")
    ).filter(
        Task.certification_id == certification_id
    ).group_by(Task.status).all()

    result = {
        "total": 0,
        TaskStatus.PENDING.value: 0,
        TaskStatus.IN_PROGRESS.value: 0,
        TaskStatus.COMPLETED.value: 0,
    }

    for stat in stats:
        status_key = stat.status
        if status_key in result:
            result[status_key] = stat.count
        result["total"] += stat.count

    return result


@router.get("/{task_id}", response_model=TaskSchema)
def get_task(task_id: int, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.post("/", response_model=TaskSchema, status_code=status.HTTP_201_CREATED)
def create_task(task: TaskCreate, db: Session = Depends(get_db)):
    cert = db.query(Certification).filter(Certification.id == task.certification_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="Certification not found")

    valid_statuses = [s.value for s in TaskStatus]
    if task.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Valid: {', '.join(valid_statuses)}")

    valid_priorities = [p.value for p in TaskPriority]
    if task.priority not in valid_priorities:
        raise HTTPException(status_code=400, detail=f"Invalid priority. Valid: {', '.join(valid_priorities)}")

    db_task = Task(**task.model_dump())
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task


@router.put("/{task_id}", response_model=TaskSchema)
def update_task(task_id: int, task: TaskUpdate, db: Session = Depends(get_db)):
    db_task = db.query(Task).filter(Task.id == task_id).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")

    update_data = task.model_dump(exclude_unset=True)

    valid_statuses = [s.value for s in TaskStatus]
    if "status" in update_data and update_data["status"] not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Valid: {', '.join(valid_statuses)}")

    valid_priorities = [p.value for p in TaskPriority]
    if "priority" in update_data and update_data["priority"] not in valid_priorities:
        raise HTTPException(status_code=400, detail=f"Invalid priority. Valid: {', '.join(valid_priorities)}")

    for key, value in update_data.items():
        setattr(db_task, key, value)

    db.commit()
    db.refresh(db_task)
    return db_task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task_id: int, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    db.delete(task)
    db.commit()


@router.post("/toggle/{task_id}", response_model=TaskSchema)
def toggle_task_status(task_id: int, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    if task.status == TaskStatus.PENDING.value:
        task.status = TaskStatus.IN_PROGRESS.value
    elif task.status == TaskStatus.IN_PROGRESS.value:
        task.status = TaskStatus.COMPLETED.value
    else:
        task.status = TaskStatus.PENDING.value

    db.commit()
    db.refresh(task)
    return task