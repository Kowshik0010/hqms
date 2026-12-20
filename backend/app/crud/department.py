from sqlalchemy.orm import Session
from app.models.department import Department
from app.schemas.department import DepartmentCreate, DepartmentUpdate
from app.crud import common as COMMON
from uuid import UUID

def create_department(db: Session, data: DepartmentCreate) -> Department:
    return COMMON.create(db, Department, data.model_dump())

def get_department(db: Session, obj_id: str | UUID) -> Department:
    return COMMON.get_one(db, Department, obj_id)

def get_departments(db: Session, skip: int = 0, limit: int = 100) -> list[Department]:
    return COMMON.get_all(db, Department, skip=skip, limit=limit)

def update_department(db: Session, obj_id: str | UUID, data: DepartmentUpdate) -> Department:
    return COMMON.update(db, Department, obj_id, data.model_dump(exclude_unset=True))

def delete_department(db: Session, obj_id: str | UUID) -> Department:
    return COMMON.delete(db, Department, obj_id)
