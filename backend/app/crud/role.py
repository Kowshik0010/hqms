from sqlalchemy.orm import Session
from app.models.role import Role
from app.schemas.role import RoleCreate, RoleUpdate
from app.crud import common as COMMON
from uuid import UUID

def create_role(db: Session, data: RoleCreate) -> Role:
    return COMMON.create(db, Role, data.model_dump())

def get_role(db: Session, obj_id: str | UUID) -> Role:
    return COMMON.get_one(db, Role, obj_id)

def get_roles(db: Session, skip: int = 0, limit: int = 100) -> list[Role]:
    return COMMON.get_all(db, Role, skip=skip, limit=limit)

def update_role(db: Session, obj_id: str | UUID, data: RoleUpdate) -> Role:
    return COMMON.update(db, Role, obj_id, data.model_dump(exclude_unset=True))

def delete_role(db: Session, obj_id: str | UUID) -> Role:
    return COMMON.delete(db, Role, obj_id)
