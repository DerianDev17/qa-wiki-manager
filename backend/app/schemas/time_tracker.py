from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel


class TimeEntryBase(BaseModel):
    gti_certification_id: Optional[int] = None
    description: Optional[str] = None
    user: str = "QA Automatización"


class TimeEntryCreate(TimeEntryBase):
    start_time: datetime
    end_time: Optional[datetime] = None
    duration_seconds: Optional[int] = None
    is_running: bool = False


class TimeEntryUpdate(BaseModel):
    gti_certification_id: Optional[int] = None
    description: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    duration_seconds: Optional[int] = None


class TimeEntry(TimeEntryBase):
    id: int
    start_time: datetime
    end_time: Optional[datetime] = None
    duration_seconds: Optional[int] = None
    is_running: bool
    created_at: datetime
    updated_at: datetime
    gti_certification_name: Optional[str] = None

    class Config:
        from_attributes = True


class TimerStart(BaseModel):
    gti_certification_id: Optional[int] = None
    description: Optional[str] = None


class ManualTimeEntry(BaseModel):
    gti_certification_id: Optional[int] = None
    description: Optional[str] = None
    start_time: datetime
    end_time: datetime
    duration_seconds: Optional[int] = None
    user: str = "QA Automatización"


class TimeReportFilter(BaseModel):
    gti_certification_id: Optional[int] = None
    user: Optional[str] = None
    from_date: Optional[str] = None
    to_date: Optional[str] = None


class TimeBucket(BaseModel):
    id: int = 0
    name: str = ""
    total_seconds: int = 0


class TimeReport(BaseModel):
    total_seconds: int = 0
    entries_count: int = 0
    by_certification: List[TimeBucket] = []
    by_user: List[TimeBucket] = []
    by_date: List[TimeBucket] = []
