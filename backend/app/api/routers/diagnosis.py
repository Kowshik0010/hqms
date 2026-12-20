from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID

from app.api.get_db import get_db
from app.schemas.diagnosis import DiagnosisCreate, DiagnosisUpdate, DiagnosisResponse
from app.crud import diagnosis as crud_diag

router = APIRouter()

@router.post("/", response_model=DiagnosisResponse, status_code=status.HTTP_201_CREATED)
def create_diagnosis(diag: DiagnosisCreate, created_by: UUID = None, db: Session = Depends(get_db)):
    return crud_diag.create_diagnosis(db, diag, created_by=created_by)

@router.get("/visit/{visit_id}", response_model=List[DiagnosisResponse])
def get_diagnoses_by_visit(visit_id: UUID, db: Session = Depends(get_db)):
    return crud_diag.get_diagnoses_by_visit(db, visit_id=visit_id)
