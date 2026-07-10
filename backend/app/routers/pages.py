import re
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database import get_db
from app.models import Page, Space, PageVersion, PageComment
from app.schemas import (
    Page as PageSchema, PageCreate, PageUpdate,
    PageTree, PageVersion as VersionSchema,
    PageComment as CommentSchema, PageCommentCreate
)

router = APIRouter(prefix="/api/pages", tags=["pages"])


def generate_slug(title: str) -> str:
    slug = re.sub(r"[^a-z0-9\u00e1-\u00f1\u00d1\u00c0-\u00dc]+", "-", title.lower())
    return slug.strip("-")


def build_page_tree(pages: List[Page], parent_id: int = None) -> List[PageTree]:
    result = []
    for page in sorted([p for p in pages if p.parent_id == parent_id], key=lambda p: p.position):
        tree_page = PageTree.model_validate(page)
        tree_page.children = build_page_tree(pages, page.id)
        result.append(tree_page)
    return result


@router.get("/", response_model=List[PageSchema])
def get_pages(
    space_id: Optional[int] = Query(None),
    parent_id: Optional[int] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(Page).filter(Page.is_archived == False)
    
    if space_id is not None:
        query = query.filter(Page.space_id == space_id)
    
    if parent_id is not None:
        query = query.filter(Page.parent_id == parent_id)
    
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            or_(
                Page.title.ilike(search_term),
                Page.content.ilike(search_term)
            )
        )
    
    return query.order_by(Page.position, Page.created_at).all()


@router.get("/tree/{space_id}", response_model=List[PageTree])
def get_page_tree(space_id: int, db: Session = Depends(get_db)):
    space = db.query(Space).filter(Space.id == space_id).first()
    if not space:
        raise HTTPException(status_code=404, detail="Space not found")
    
    pages = db.query(Page).filter(
        Page.space_id == space_id,
        Page.is_archived == False
    ).all()
    
    return build_page_tree(pages, parent_id=None)


@router.get("/{page_id}", response_model=PageSchema)
def get_page(page_id: int, db: Session = Depends(get_db)):
    page = db.query(Page).filter(Page.id == page_id).first()
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    return page


@router.post("/", response_model=PageSchema, status_code=status.HTTP_201_CREATED)
def create_page(page: PageCreate, db: Session = Depends(get_db)):
    space = db.query(Space).filter(Space.id == page.space_id).first()
    if not space:
        raise HTTPException(status_code=404, detail="Space not found")
    
    slug = generate_slug(page.title)
    
    existing = db.query(Page).filter(
        Page.space_id == page.space_id,
        Page.slug == slug
    ).first()
    
    if existing:
        slug = f"{slug}-{int(datetime.utcnow().timestamp())}"
    
    db_page = Page(
        **page.model_dump(exclude={"slug"}),
        slug=slug
    )
    db.add(db_page)
    db.flush()
    
    version = PageVersion(
        page_id=db_page.id,
        version=1,
        title=db_page.title,
        content=db_page.content,
        change_note="Initial version"
    )
    db.add(version)
    db.commit()
    db.refresh(db_page)
    return db_page


@router.put("/{page_id}", response_model=PageSchema)
def update_page(
    page_id: int, 
    page: PageUpdate, 
    db: Session = Depends(get_db)
):
    db_page = db.query(Page).filter(Page.id == page_id).first()
    if not db_page:
        raise HTTPException(status_code=404, detail="Page not found")
    
    old_title = db_page.title
    old_content = db_page.content
    
    update_data = page.model_dump(exclude_unset=True)
    title_changed = "title" in update_data and update_data["title"] != db_page.title
    
    for key, value in update_data.items():
        setattr(db_page, key, value)
    
    if title_changed:
        db_page.slug = generate_slug(db_page.title)
    
    db.flush()
    
    last_version = db.query(PageVersion).filter(
        PageVersion.page_id == page_id
    ).order_by(PageVersion.version.desc()).first()
    
    new_version = (last_version.version + 1) if last_version else 1
    version = PageVersion(
        page_id=db_page.id,
        version=new_version,
        title=db_page.title,
        content=db_page.content,
        change_note=f"Updated: {', '.join(update_data.keys())}"
    )
    db.add(version)
    
    db.commit()
    db.refresh(db_page)
    return db_page


@router.delete("/{page_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_page(page_id: int, db: Session = Depends(get_db)):
    db_page = db.query(Page).filter(Page.id == page_id).first()
    if not db_page:
        raise HTTPException(status_code=404, detail="Page not found")
    
    db.delete(db_page)
    db.commit()


@router.get("/{page_id}/versions", response_model=List[VersionSchema])
def get_page_versions(page_id: int, db: Session = Depends(get_db)):
    page = db.query(Page).filter(Page.id == page_id).first()
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    
    return db.query(PageVersion).filter(
        PageVersion.page_id == page_id
    ).order_by(PageVersion.version.desc()).all()


@router.post("/comments/", response_model=CommentSchema, status_code=status.HTTP_201_CREATED)
def create_comment(comment: PageCommentCreate, db: Session = Depends(get_db)):
    page = db.query(Page).filter(Page.id == comment.page_id).first()
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    
    db_comment = PageComment(**comment.model_dump())
    db.add(db_comment)
    db.commit()
    db.refresh(db_comment)
    return db_comment


@router.get("/{page_id}/comments", response_model=List[CommentSchema])
def get_page_comments(page_id: int, db: Session = Depends(get_db)):
    page = db.query(Page).filter(Page.id == page_id).first()
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    
    return db.query(PageComment).filter(
        PageComment.page_id == page_id
    ).order_by(PageComment.created_at).all()
