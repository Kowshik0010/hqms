# app/crud/patient.py

from sqlalchemy.orm import Session
from app.models.patient import Patient
from app.crud import common as COMMON
import uuid


def generate_patient_id():
    return f"PAT{uuid.uuid4().hex[:6].upper()}"


def create_patient(db: Session, data: dict):
    try:
        data["patient_id"] = generate_patient_id()

        patient = COMMON.create(db, Patient, data)

        db.commit()
        db.refresh(patient)

        return patient

    except Exception as e:
        db.rollback()
        raise e


from app.models.visit import Visit

def get_patients(db: Session):
    patients = db.query(Patient).filter(Patient.is_deleted == False).order_by(Patient.created_at.desc()).all()
    result = []
    for p in patients:
        last_visit = db.query(Visit).filter(Visit.patient_id == p.id).order_by(Visit.created_at.desc()).first()
        p_dict = {c.name: getattr(p, c.name) for c in p.__table__.columns}
        p_dict["last_visited_at"] = last_visit.created_at if last_visit else p.created_at
        result.append(p_dict)
    return result


def get_patient_by_id(db: Session, patient_id: str):
    return COMMON.get_one(db, Patient, patient_id)


def get_patient_by_mrd(db: Session, mrd: str):
    return db.query(Patient).filter(Patient.patient_id == mrd, Patient.is_deleted == False).first()


def update_patient(db: Session, patient, data: dict):
    try:
        updated = COMMON.update(db, patient, data)

        db.commit()
        db.refresh(updated)

        return updated

    except Exception as e:
        db.rollback()
        raise e


def delete_patient(db: Session, patient):
    try:
        COMMON.soft_delete(db, patient)

        db.commit()

        return None

    except Exception as e:
        db.rollback()
        raise e


def get_patient_lov(db: Session):
    patients = db.query(
        Patient.id,
        Patient.patient_id,
        Patient.full_name,
        Patient.age,
        Patient.gender,
        Patient.phone,
        Patient.alternate_phone,
        Patient.blood_group,
        Patient.father_name,
        Patient.address,
    ).all()

    return patients
