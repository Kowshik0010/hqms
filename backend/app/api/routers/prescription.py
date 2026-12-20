from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID

from app.api.get_db import get_db
from app.schemas.prescription import PrescriptionCreate, PrescriptionUpdate, PrescriptionResponse
from app.crud import prescription as crud_presc
from app.crud import billing as crud_billing

router = APIRouter()

from app.api.deps import get_current_user
from app.models.user import User

@router.post("/", response_model=PrescriptionResponse, status_code=status.HTTP_201_CREATED)
def create_prescription(presc: PrescriptionCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Auto-assign department if not provided
    if not presc.department_id:
        presc.department_id = current_user.department_id
    return crud_presc.create_prescription(db, presc, created_by=current_user.id)

@router.get("/visit/{visit_id}", response_model=List[PrescriptionResponse])
def get_prescriptions_by_visit(visit_id: UUID, db: Session = Depends(get_db)):
    return crud_presc.get_prescriptions_by_visit(db, visit_id=visit_id)

@router.get("/{id}", response_model=PrescriptionResponse)
def get_prescription(id: UUID, db: Session = Depends(get_db)):
    presc = crud_presc.get_prescription(db, id)
    if not presc:
        raise HTTPException(status_code=404, detail="Prescription not found")
    return presc

@router.patch("/{id}", response_model=PrescriptionResponse)
def update_prescription(id: UUID, presc: PrescriptionUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    existing = crud_presc.get_prescription(db, id)
    if not existing:
        raise HTTPException(status_code=404, detail="Prescription not found")

    # Payment Lock Rule - Once paid, NO ONE can edit
    if existing.payment_method:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Once done no one can edit including admin also.")

    try:
        updated = crud_presc.update_prescription(db, id, presc)
        return updated
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.delete("/{id}")
def delete_prescription(id: UUID, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    existing = crud_presc.get_prescription(db, id)
    if not existing:
        raise HTTPException(status_code=404, detail="Prescription not found")

    if existing.payment_method:
        raise HTTPException(status_code=400, detail="Cannot delete a prescription after payment.")

    success = crud_presc.delete_prescription(db, id)
    return {"message": "Prescription deleted"}

@router.post("/sync-bill/{visit_id}", summary="Sync prescriptions to patient bill")
def sync_to_bill(visit_id: UUID, db: Session = Depends(get_db)):
    bill = crud_billing.sync_prescriptions_to_bill(db, visit_id=visit_id)
    if not bill:
        raise HTTPException(status_code=404, detail="Active bill not found for this visit. Please generate bill first.")
    return {"success": True, "message": "Pharmacy items synced to bill", "total_amount": bill.total_amount}
