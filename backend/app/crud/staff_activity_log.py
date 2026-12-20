from sqlalchemy.orm import Session
from app.models.staff_activity_log import StaffActivityLog
from app.schemas.staff_activity_log import StaffActivityLogCreate
from uuid import UUID
from datetime import datetime

def log_activity(db: Session, data: StaffActivityLogCreate) -> StaffActivityLog:
    creation_data = data.model_dump()
    creation_data["performed_at"] = datetime.now()
    db_obj = StaffActivityLog(**creation_data)
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    return db_obj

def get_logs_by_user(db: Session, user_id: str | UUID, skip: int = 0, limit: int = 100) -> list[StaffActivityLog]:
    return db.query(StaffActivityLog).filter(StaffActivityLog.user_id == user_id).order_by(StaffActivityLog.performed_at.desc()).offset(skip).limit(limit).all()
