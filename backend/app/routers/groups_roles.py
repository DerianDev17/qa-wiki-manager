from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.routers.auth import require_super_admin, get_current_active_user
from app.models.user_management import UserGroup, UserGroupMember, Role, DEFAULT_ROLES, RESOURCES, ACTIONS

router = APIRouter(prefix="/api", tags=["groups_roles"])


class RoleCreate(BaseModel):
    name: str
    description: str = ""
    permissions: list[str] = []


class RoleUpdate(BaseModel):
    description: str | None = None
    permissions: list[str] | None = None
    is_active: bool | None = None


class RoleResponse(BaseModel):
    id: int
    name: str
    description: str | None
    permissions: list[str]
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class GroupCreate(BaseModel):
    name: str
    description: str | None = None


class GroupUpdate(BaseModel):
    name: str | None = None
    description: str | None = None


class GroupResponse(BaseModel):
    id: int
    name: str
    description: str | None
    created_at: datetime
    member_count: int = 0

    class Config:
        from_attributes = True


class GroupMemberResponse(BaseModel):
    user_id: int
    username: str
    nombre: str
    rol: str
    added_at: datetime

    class Config:
        from_attributes = True


@router.get("/roles/", response_model=list[RoleResponse])
async def list_roles(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    roles = db.query(Role).order_by(Role.name).all()
    return [RoleResponse.model_validate(r) for r in roles]


@router.post("/roles/", response_model=RoleResponse)
async def create_role(
    request: RoleCreate,
    current_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    existing = db.query(Role).filter(Role.name == request.name).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Role name already exists",
        )

    for perm in request.permissions:
        parts = perm.split(":")
        if len(parts) != 2:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid permission format: {perm}. Expected format: resource:action",
            )
        resource, action = parts
        if resource != "*" and resource not in RESOURCES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid resource: {resource}. Valid resources: {RESOURCES}",
            )
        if action != "*" and action not in ACTIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid action: {action}. Valid actions: {ACTIONS}",
            )

    role = Role(
        name=request.name,
        description=request.description,
        permissions=request.permissions,
        is_active=True
    )
    db.add(role)
    db.commit()
    db.refresh(role)

    return RoleResponse.model_validate(role)


@router.put("/roles/{role_id}", response_model=RoleResponse)
async def update_role(
    role_id: int,
    request: RoleUpdate,
    current_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    role = db.query(Role).filter(Role.id == role_id).first()
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found",
        )

    if request.permissions is not None:
        for perm in request.permissions:
            parts = perm.split(":")
            if len(parts) != 2:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Invalid permission format: {perm}. Expected format: resource:action",
                )
            resource, action = parts
            if resource != "*" and resource not in RESOURCES:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Invalid resource: {resource}",
                )
            if action != "*" and action not in ACTIONS:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Invalid action: {action}",
                )
        role.permissions = request.permissions

    if request.description is not None:
        role.description = request.description

    if request.is_active is not None:
        role.is_active = request.is_active

    role.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(role)

    return RoleResponse.model_validate(role)


@router.delete("/roles/{role_id}")
async def delete_role(
    role_id: int,
    current_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    role = db.query(Role).filter(Role.id == role_id).first()
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found",
        )

    users_with_role = db.query(User).filter(User.role_id == role_id).count()
    if users_with_role > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot delete role. {users_with_role} user(s) have this role assigned",
        )

    db.delete(role)
    db.commit()

    return {"message": "Role deleted successfully"}


@router.get("/groups/", response_model=list[GroupResponse])
async def list_groups(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    groups = db.query(UserGroup).order_by(UserGroup.name).all()

    result = []
    for g in groups:
        member_count = db.query(UserGroupMember).filter(UserGroupMember.group_id == g.id).count()
        resp = GroupResponse(
            id=g.id,
            name=g.name,
            description=g.description,
            created_at=g.created_at,
            member_count=member_count
        )
        result.append(resp)

    return result


@router.post("/groups/", response_model=GroupResponse)
async def create_group(
    request: GroupCreate,
    current_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    existing = db.query(UserGroup).filter(UserGroup.name == request.name).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Group name already exists",
        )

    group = UserGroup(
        name=request.name,
        description=request.description
    )
    db.add(group)
    db.commit()
    db.refresh(group)

    return GroupResponse(
        id=group.id,
        name=group.name,
        description=group.description,
        created_at=group.created_at,
        member_count=0
    )


@router.get("/groups/{group_id}", response_model=GroupResponse)
async def get_group(
    group_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    group = db.query(UserGroup).filter(UserGroup.id == group_id).first()
    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found",
        )

    member_count = db.query(UserGroupMember).filter(UserGroupMember.group_id == group.id).count()

    return GroupResponse(
        id=group.id,
        name=group.name,
        description=group.description,
        created_at=group.created_at,
        member_count=member_count
    )


@router.put("/groups/{group_id}", response_model=GroupResponse)
async def update_group(
    group_id: int,
    request: GroupUpdate,
    current_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    group = db.query(UserGroup).filter(UserGroup.id == group_id).first()
    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found",
        )

    if request.name:
        existing = db.query(UserGroup).filter(UserGroup.name == request.name, UserGroup.id != group_id).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Group name already exists",
            )
        group.name = request.name

    if request.description is not None:
        group.description = request.description

    db.commit()
    db.refresh(group)

    member_count = db.query(UserGroupMember).filter(UserGroupMember.group_id == group.id).count()

    return GroupResponse(
        id=group.id,
        name=group.name,
        description=group.description,
        created_at=group.created_at,
        member_count=member_count
    )


@router.delete("/groups/{group_id}")
async def delete_group(
    group_id: int,
    current_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    group = db.query(UserGroup).filter(UserGroup.id == group_id).first()
    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found",
        )

    db.query(UserGroupMember).filter(UserGroupMember.group_id == group_id).delete()
    db.delete(group)
    db.commit()

    return {"message": "Group deleted successfully"}


@router.get("/groups/{group_id}/members", response_model=list[GroupMemberResponse])
async def get_group_members(
    group_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    group = db.query(UserGroup).filter(UserGroup.id == group_id).first()
    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found",
        )

    members = db.query(UserGroupMember).filter(UserGroupMember.group_id == group_id).all()

    result = []
    for m in members:
        user = db.query(User).filter(User.id == m.user_id).first()
        if user:
            result.append(GroupMemberResponse(
                user_id=user.id,
                username=user.username,
                nombre=user.nombre,
                rol=user.rol,
                added_at=m.added_at
            ))

    return result


@router.post("/groups/{group_id}/members/{user_id}")
async def add_group_member(
    group_id: int,
    user_id: int,
    current_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    group = db.query(UserGroup).filter(UserGroup.id == group_id).first()
    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found",
        )

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    existing = db.query(UserGroupMember).filter(
        UserGroupMember.group_id == group_id,
        UserGroupMember.user_id == user_id
    ).first()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is already a member of this group",
        )

    member = UserGroupMember(user_id=user_id, group_id=group_id)
    db.add(member)
    db.commit()

    return {"message": "User added to group"}


@router.delete("/groups/{group_id}/members/{user_id}")
async def remove_group_member(
    group_id: int,
    user_id: int,
    current_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    member = db.query(UserGroupMember).filter(
        UserGroupMember.group_id == group_id,
        UserGroupMember.user_id == user_id
    ).first()

    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User is not a member of this group",
        )

    db.delete(member)
    db.commit()

    return {"message": "User removed from group"}


@router.post("/init-defaults")
async def initialize_default_roles(
    current_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    created = []
    for role_name, config in DEFAULT_ROLES.items():
        existing = db.query(Role).filter(Role.name == role_name).first()
        if not existing:
            role = Role(
                name=role_name,
                description=config["description"],
                permissions=config["permissions"],
                is_active=True
            )
            db.add(role)
            created.append(role_name)

    db.commit()
    return {"message": f"Created {len(created)} default roles", "roles": created}