from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID

from app.api.get_db import get_db
from app.schemas.vital import VitalCreate, VitalUpdate, VitalResponse
from app.crud import vital as crud_vital

router = APIRouter()

@router.post("/", response_model=VitalResponse, status_code=status.HTTP_201_CREATED, summary="Record patient vitals", description="Nurses record initial vitals for a patient visit.")
def create_vital(vital: VitalCreate, recorded_by: UUID = None, db: Session = Depends(get_db)):
    return crud_vital.create_vital(db, vital, recorded_by=recorded_by)

@router.get("/visit/{visit_id}", response_model=List[VitalResponse], summary="Get vitals for a visit", description="Retrieve all vitals recorded during a specific patient visit.")
def get_vitals_by_visit(visit_id: UUID, db: Session = Depends(get_db)):
    return crud_vital.get_vitals_by_visit(db, visit_id=visit_id)

@router.put("/{vital_id}", response_model=VitalResponse, summary="Update vitals", description="Update a recorded patient vital metric.")
def update_vital(vital_id: UUID, vital: VitalUpdate, db: Session = Depends(get_db)):
    db_vital = crud_vital.update_vital(db, obj_id=vital_id, data=vital)
    if db_vital is None:
        raise HTTPException(status_code=404, detail="Vitals record not found")
    return db_vital
