from sqlalchemy.orm import Session
from app.models.vital import Vital
from app.schemas.vital import VitalCreate, VitalUpdate
from app.crud import common as COMMON
from uuid import UUID
from datetime import datetime

def create_vital(db: Session, data: VitalCreate, recorded_by: UUID = None) -> Vital:
    try:
        creation_data = data.model_dump()
        if recorded_by:
            creation_data["recorded_by"] = recorded_by
        creation_data["recorded_at"] = datetime.now()
        
        vital = COMMON.create(db, Vital, creation_data)
        
        db.commit()
        db.refresh(vital)
        
        return vital
    except Exception as e:
        db.rollback()
        raise e

def get_vital(db: Session, obj_id: str | UUID) -> Vital:
    return COMMON.get_one(db, Vital, obj_id)

def get_vitals_by_visit(db: Session, visit_id: str | UUID) -> list[Vital]:
    return db.query(Vital).filter(Vital.visit_id == visit_id, Vital.is_deleted == False).order_by(Vital.recorded_at.desc()).all()

def update_vital(db: Session, obj_id: str | UUID, data: VitalUpdate) -> Vital:
    try:
        vital = get_vital(db, obj_id)
        if not vital:
            return None
            
        updated = COMMON.update(db, vital, data.model_dump(exclude_unset=True))
        
        db.commit()
        db.refresh(updated)
        
        return updated
    except Exception as e:
        db.rollback()
        raise e

def delete_vital(db: Session, obj_id: str | UUID) -> Vital:
    try:
        vital = get_vital(db, obj_id)
        if not vital:
            return None
            
        deleted = COMMON.soft_delete(db, vital)
        
        db.commit()
        return vital
    except Exception as e:
        db.rollback()
        raise e
