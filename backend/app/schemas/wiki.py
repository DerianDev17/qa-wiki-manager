from datetime import datetime
from typing import Optional, List, Literal
from pydantic import BaseModel, Field


class SpaceBase(BaseModel):
    key: str = Field(..., min_length=1, max_length=50)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    icon: Optional[str] = "📁"
    color: Optional[str] = "#3b82f6"
    is_public: bool = False
    status: Literal["active", "archived", "in_review"] = "active"
    owner_id: Optional[int] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    tags: Optional[List[str]] = None
    banner_url: Optional[str] = None


class SpaceCreate(SpaceBase):
    pass


class SpaceUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    icon: Optional[str] = None
    color: Optional[str] = None
    is_public: Optional[bool] = None
    status: Optional[Literal["active", "archived", "in_review"]] = None
    owner_id: Optional[int] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    tags: Optional[List[str]] = None
    banner_url: Optional[str] = None


class Space(SpaceBase):
    id: int
    created_at: datetime
    updated_at: datetime
    owner_name: Optional[str] = None

    class Config:
        from_attributes = True


class PageBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    content: Optional[str] = None
    parent_id: Optional[int] = None
    position: int = 0


class PageCreate(PageBase):
    space_id: int


class PageUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    parent_id: Optional[int] = None
    position: Optional[int] = None
    is_archived: Optional[bool] = None


class Page(PageBase):
    id: int
    space_id: int
    slug: str
    is_archived: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class PageTree(Page):
    children: List["PageTree"] = []


PageTree.model_rebuild()


class PageVersionBase(BaseModel):
    title: str
    content: Optional[str] = None
    change_note: Optional[str] = None


class PageVersion(PageVersionBase):
    id: int
    page_id: int
    version: int
    created_at: datetime

    class Config:
        from_attributes = True


class PageCommentBase(BaseModel):
    content: str = Field(..., min_length=1)
    author_name: Optional[str] = "Anonymous"
    parent_id: Optional[int] = None


class PageCommentCreate(PageCommentBase):
    page_id: int


class PageComment(PageCommentBase):
    id: int
    page_id: int
    created_at: datetime

    class Config:
        from_attributes = True


class DashboardStats(BaseModel):
    total_spaces: int
    total_pages: int
    total_certifications: int
    total_test_cases: int
    approved_cases: int
    pending_cases: int
    approval_rate: float
