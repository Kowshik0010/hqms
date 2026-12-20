from sqlalchemy.orm import Session
from app.models.diagnosis import Diagnosis
from app.schemas.diagnosis import DiagnosisCreate, DiagnosisUpdate
from app.crud import common as COMMON
from uuid import UUID

def create_diagnosis(db: Session, data: DiagnosisCreate, created_by: UUID = None) -> Diagnosis:
    try:
        creation_data = data.model_dump()
        if created_by:
            creation_data["created_by"] = created_by
            
        obj = COMMON.create(db, Diagnosis, creation_data)
        db.commit()
        db.refresh(obj)
        return obj
    except Exception as e:
        db.rollback()
        raise e

from app.models.user import User
from app.models.department import Department

def get_diagnoses_by_visit(db: Session, visit_id: UUID):
    # Join with User and Department to get the source of the diagnosis
    results = db.query(Diagnosis, Department.name).outerjoin(
        User, User.id == Diagnosis.created_by
    ).outerjoin(
        Department, Department.id == User.department_id
    ).filter(
        Diagnosis.visit_id == visit_id, 
        Diagnosis.is_deleted == False
    ).all()
    
    # Manually attach department name for the JSON response
    final_diagnoses = []
    for diag, dept_name in results:
        diag.department_name = dept_name or "General"
        final_diagnoses.append(diag)
        
    return final_diagnoses
