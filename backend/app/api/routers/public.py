from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.api.get_db import get_db
from app.schemas.public import PublicTokenRequest, PublicTokenResponse
from app.crud import patient as crud_patient
from app.crud import visit as crud_visit
from app.crud import queue as crud_queue
from app.models.department import Department
import uuid

router = APIRouter()

@router.post("/register-token", response_model=PublicTokenResponse)
def public_register_token(payload: PublicTokenRequest, db: Session = Depends(get_db)):
    """Public endpoint for patients to get an online token for OPD without logging in."""
    
    # 1. Find or Create Patient
    patient = None
    if payload.patient_mrd:
        patient = crud_patient.get_patient_by_mrd(db, payload.patient_mrd)
        if not patient:
            raise HTTPException(status_code=404, detail="Patient MRD not found")
    else:
        if not payload.full_name or not payload.phone:
            raise HTTPException(status_code=400, detail="Full Name and Phone are required for registration")
        
        # Create new patient record
        patient_data = {
            "full_name": payload.full_name,
            "phone": payload.phone,
            "alternate_phone": payload.alternate_phone,
            "age": payload.age,
            "date_of_birth": payload.date_of_birth,
            "gender": payload.gender,
            "blood_group": payload.blood_group,
            "father_name": payload.father_name or "Online Walk-in",
            "mother_name": payload.mother_name,
            "address": payload.address or "Public Registration",
        }
        patient = crud_patient.create_patient(db, patient_data)

    # 2. Find OPD Department
    # We search by code 'OPD' as it's the standard for outpatient
    opd_dept = db.query(Department).filter(Department.code == "OPD", Department.is_active == True).first()
    if not opd_dept:
        # Fallback to first active department if OPD code is missing
        opd_dept = db.query(Department).filter(Department.is_active == True).first()
        if not opd_dept:
            raise HTTPException(status_code=500, detail="No active departments available for registration")

    # 3. Create Visit
    visit_data = {
        "patient_id": str(patient.id),
        "visit_type": "OPD",
        "complaint": "Public Online Token Registration",
        "status": "waiting"
    }
    visit = crud_visit.create_visit(db, visit_data)

    # 4. Join Queue
    queue_item = crud_queue.add_to_queue(db, {
        "visit_id": str(visit.id),
        "department_id": str(opd_dept.id),
        "priority_score": 0
    })

    return {
        "token_number": queue_item.token_number,
        "patient_name": patient.full_name,
        "patient_mrd": patient.patient_id,
        "department_name": opd_dept.name,
        "estimated_wait_time": opd_dept.average_service_time or 15,
        "visit_id": visit.id
    }
