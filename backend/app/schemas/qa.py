from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from enum import Enum


class TaskStatusEnum(str, Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


class TaskPriorityEnum(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class CertificationBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    environment: str = "QA"
    version: str = "1.0"
    terminal_type: str = "ATM/VTS"
    responsible: str = "QA Automatización"
    description: Optional[str] = None
    space_id: Optional[int] = None


class CertificationCreate(CertificationBase):
    pass


class CertificationUpdate(BaseModel):
    name: Optional[str] = None
    environment: Optional[str] = None
    version: Optional[str] = None
    terminal_type: Optional[str] = None
    responsible: Optional[str] = None
    description: Optional[str] = None
    space_id: Optional[int] = None


class Certification(CertificationBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CertificationWithStats(Certification):
    total_cases: int = 0
    approved_cases: int = 0
    pending_cases: int = 0
    in_progress_cases: int = 0
    rejected_cases: int = 0


class TestCaseBase(BaseModel):
    case_number: str = Field(..., min_length=1, max_length=100)
    prefix: str = Field(default="", max_length=50)
    sheet_name: Optional[str] = None
    status: str = "pending"
    case_name: Optional[str] = None
    req_xml: Optional[str] = None
    resp_xml: Optional[str] = None
    observations: Optional[str] = None


class TestCaseCreate(TestCaseBase):
    certification_id: int


class TestCaseBatchCreate(BaseModel):
    certification_id: int
    prefix: str = Field(..., min_length=1, max_length=50)
    count: int = Field(..., ge=1, le=100)
    digits: int = Field(default=4, ge=1, le=10)
    start_index: int = Field(default=1, ge=1)


class TestCaseUpdate(BaseModel):
    case_number: Optional[str] = None
    prefix: Optional[str] = None
    status: Optional[str] = None
    req_xml: Optional[str] = None
    resp_xml: Optional[str] = None
    observations: Optional[str] = None


class TestCase(TestCaseBase):
    id: int
    certification_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class TestCaseWithEvidence(TestCase):
    evidence_count: int = 0


class EvidenceBase(BaseModel):
    file_name: str
    notes: Optional[str] = None


class EvidenceCreate(EvidenceBase):
    test_case_id: int
    file_path: str


class Evidence(EvidenceBase):
    id: int
    test_case_id: int
    file_path: str
    file_type: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class GenerateRequest(BaseModel):
    certification_id: int
    test_case_ids: Optional[List[int]] = None
    prefix: Optional[str] = None
    count: Optional[int] = None
    digits: int = 4
    use_template: bool = True
    template_path: Optional[str] = None


class GenerateResponse(BaseModel):
    success: int
    errors: int
    files: List[str]
    message: str


class ConvertRequest(BaseModel):
    docx_files: List[str]
    output_dir: Optional[str] = None


class ConvertResponse(BaseModel):
    success: List[str]
    errors: List[str]
    message: str


class TaskBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    status: str = TaskStatusEnum.PENDING.value
    priority: str = TaskPriorityEnum.MEDIUM.value
    due_date: Optional[datetime] = None


class TaskCreate(TaskBase):
    certification_id: int


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[datetime] = None


class Task(TaskBase):
    id: int
    certification_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class TaskStats(BaseModel):
    total: int = 0
    pending: int = 0
    in_progress: int = 0
    completed: int = 0


class ImportExcelRequest(BaseModel):
    prefix: str = "GTI-"
    file_name: str


class ImportExcelResponse(BaseModel):
    created: int
    sheets: List[str]
    message: str


class ColumnAnalysis(BaseModel):
    sheet: str
    column_index: int
    header: str
    matched_field: Optional[str] = None
    sample_values: List[str] = []


class ImportMapping(BaseModel):
    column_mapping: Dict[str, str] = {}
    prefix: str = ""


class ImportWithMappingRequest(BaseModel):
    column_mapping: Dict[str, str]
    prefix: str = ""


class ExportFor2Request(BaseModel):
    template_path: Optional[str] = None
    include_xml: bool = True
    include_observations: bool = True


class ExcelTemplateBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    form_type: str = "FOR-2"
    token_mapping: Optional[Dict[str, str]] = None


class ExcelTemplateCreate(ExcelTemplateBase):
    pass


class ExcelTemplateUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    form_type: Optional[str] = None
    token_mapping: Optional[Dict[str, str]] = None


class ExcelTemplate(ExcelTemplateBase):
    id: int
    file_path: str
    created_at: datetime

    class Config:
        from_attributes = True


class CertificationSummary(BaseModel):
    id: int
    name: str
    environment: str
    version: str
    total_cases: int = 0
    approved_cases: int = 0
    pending_cases: int = 0
    in_progress_cases: int = 0
    rejected_cases: int = 0


class TaskSummary(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    status: str
    priority: str
    certification_name: str
    certification_id: int


class SpaceDashboard(BaseModel):
    total_certifications: int
    total_test_cases: int
    approved_cases: int
    pending_cases: int
    approval_rate: float
    certifications: List[CertificationSummary]
    recent_tasks: List[TaskSummary]
