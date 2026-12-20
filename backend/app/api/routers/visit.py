# app/api/visit.py
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from uuid import UUID

from app.api.get_db import get_db
from app.schemas.visit import VisitCreate, VisitUpdate, VisitResponse, VisitWithDetails
from app.crud import visit as VISIT_CRUD

router = APIRouter()


@router.post("/", response_model=VisitResponse)
def create_visit(payload: VisitCreate, db: Session = Depends(get_db)):
    created = VISIT_CRUD.create_visit(db, payload.model_dump())
    return created


@router.get("/")
def get_visits(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    status: Optional[str] = None,
    db: Session = Depends(get_db),
):
    visits = VISIT_CRUD.get_visits(db, skip=skip, limit=limit, status=status)
    return visits


@router.get("/{visit_id}/details")
def get_visit_details(visit_id: str, db: Session = Depends(get_db)):
    visit_details = VISIT_CRUD.get_visit_with_details(db, visit_id)
    if not visit_details:
        return {"error": "Visit not found"}
    return visit_details


@router.get("/active")
def get_active_visits(db: Session = Depends(get_db)):
    visits = VISIT_CRUD.get_active_visits(db)
    result = []
    for v in visits:
        result.append({
            "id": v.id,
            "visit_number": v.visit_number,
            "latest_token": v.token_number, # Primary Token
            "patient": {
                "full_name": v.patient.full_name if v.patient else "Unknown"
            }
        })
    return {"data": result, "count": len(result)}

from app.api.deps import get_current_user

@router.get("/dashboard/summary")
def get_dashboard_summary(
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: any = Depends(get_current_user),
    search: Optional[str] = Query(None)
):
    is_admin = current_user.role.name.lower() == "admin"
    return VISIT_CRUD.get_dashboard_summary(
        db, 
        skip=skip, 
        limit=limit, 
        user_dept_id=str(current_user.department_id) if current_user.department_id else None,
        is_admin=is_admin,
        search=search
    )


@router.get("/patient/{patient_id}")
def get_patient_visits(patient_id: UUID, db: Session = Depends(get_db)):
    visits = VISIT_CRUD.get_visits_by_patient(db, patient_id)
    return {"data": visits, "count": len(visits), "patient_id": patient_id}


@router.get("/{visit_id}", response_model=VisitResponse)
def get_visit(visit_id: str, db: Session = Depends(get_db)):
    return VISIT_CRUD.get_visit_by_id(db, visit_id)




@router.put("/{visit_id}")
def update_visit(visit_id: str, payload: VisitUpdate, db: Session = Depends(get_db)):
    visit = VISIT_CRUD.get_visit_by_id(db, visit_id)
    if not visit:
        return {"error": "Visit not found"}

    updated = VISIT_CRUD.update_visit(db, visit, payload.model_dump(exclude_unset=True))
    return {"data": updated, "message": "Visit updated successfully"}


@router.patch("/{visit_id}/status")
def update_visit_status(
    visit_id: str,
    status: str = Query(
        ..., regex="^(registered|waiting|called|in_progress|completed)$"
    ),
    db: Session = Depends(get_db),
):
    updated = VISIT_CRUD.update_visit_status(db, visit_id, status)
    if not updated:
        return {"error": "Visit not found"}
    return {"data": updated, "message": f"Visit status updated to {status}"}


@router.delete("/{visit_id}")
def delete_visit(visit_id: str, db: Session = Depends(get_db)):
    visit = VISIT_CRUD.get_visit_by_id(db, visit_id)
    if not visit:
        return {"error": "Visit not found"}

    VISIT_CRUD.delete_visit(db, visit)
    return {"message": "Visit deleted successfully"}

@router.get("/{visit_id}/flow", summary="Get complete patient flow", description="Gets the entire chronological journey of a patient including department logs and queue histories. Used for admin tracking.")
def get_patient_flow(visit_id: str, db: Session = Depends(get_db)):
    flow = VISIT_CRUD.get_patient_flow(db, visit_id)
    if not flow:
        raise HTTPException(status_code=404, detail="Visit not found or no flow available")
    return flow
@router.get("/patient/{patient_id}/history", summary="Get complete patient clinical history")
def get_patient_history(patient_id: str, db: Session = Depends(get_db)):
    history = VISIT_CRUD.get_patient_history(db, patient_id)
    if not history:
        raise HTTPException(status_code=404, detail="Patient not found or no history available")
    return {"data": history}
