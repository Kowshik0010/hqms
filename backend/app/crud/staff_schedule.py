from sqlalchemy.orm import Session
from app.models.staff_schedule import StaffSchedule
from app.schemas.staff_schedule import StaffScheduleCreate, StaffScheduleUpdate
from app.crud import common as COMMON
from uuid import UUID
from datetime import date

def create_schedule(db: Session, data: StaffScheduleCreate) -> StaffSchedule:
    return COMMON.create(db, StaffSchedule, data.model_dump())

def get_schedule(db: Session, obj_id: str | UUID) -> StaffSchedule:
    return COMMON.get_one(db, StaffSchedule, obj_id)

def get_user_schedule(db: Session, user_id: str | UUID, shift_date: date = None) -> list[StaffSchedule]:
    query = db.query(StaffSchedule).filter(StaffSchedule.user_id == user_id)
    if shift_date:
        query = query.filter(db.func.date(StaffSchedule.shift_date) == shift_date)
    return query.all()

def update_schedule(db: Session, obj_id: str | UUID, data: StaffScheduleUpdate) -> StaffSchedule:
    return COMMON.update(db, StaffSchedule, obj_id, data.model_dump(exclude_unset=True))

def delete_schedule(db: Session, obj_id: str | UUID) -> StaffSchedule:
    return COMMON.delete(db, StaffSchedule, obj_id)
