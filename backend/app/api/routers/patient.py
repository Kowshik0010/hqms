from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.get_db import get_db
from app.schemas.patient import PatientCreate, PatientLOV
from app.crud import patient as PATIENT_CRUD

router = APIRouter()


@router.post("/register")
def register_patient(payload: PatientCreate, db: Session = Depends(get_db)):
    created = PATIENT_CRUD.create_patient(db, payload.model_dump())
    return {
        "data": created,
        "message": "Patient created successfully",
    }


@router.get("/")
def get_patients(db: Session = Depends(get_db)):
    return PATIENT_CRUD.get_patients(db)


@router.get("/{patient_id}")
def get_patient(patient_id: str, db: Session = Depends(get_db)):
    return PATIENT_CRUD.get_patient_by_id(db, patient_id)


@router.put("/{patient_id}")
def update_patient(
    patient_id: str, payload: PatientCreate, db: Session = Depends(get_db)
):
    patient = PATIENT_CRUD.get_patient_by_id(db, patient_id)
    updated = PATIENT_CRUD.update_patient(
        db, patient, payload.model_dump(exclude_unset=True)
    )
    return {
        "data": updated,
        "message": "Patient updated successfully",
    }


@router.delete("/{patient_id}")
def delete_patient(patient_id: str, db: Session = Depends(get_db)):
    patient = PATIENT_CRUD.get_patient_by_id(db, patient_id)
    return PATIENT_CRUD.delete_patient(db, patient)


@router.get("/list/lov", response_model=list[PatientLOV])
def get_patient_lov(db: Session = Depends(get_db)):
    return PATIENT_CRUD.get_patient_lov(db)

