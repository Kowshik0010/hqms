from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID

from app.api.get_db import get_db
from app.schemas.queue import QueueCreate, QueueUpdate, QueueResponse, QueuePaymentRequest, QueueCompleteRequest
from app.crud import queue as crud_queue
from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter()

@router.post("/join", response_model=QueueResponse, status_code=status.HTTP_201_CREATED, summary="Add patient to queue", description="Automatically assigns logic for patients to join a specific department queue and logs tokens.")
def join_queue(queue_data: QueueCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    data = queue_data.model_dump()
    data["created_by"] = str(current_user.id)
    return crud_queue.add_to_queue(db, data)

@router.get("/department/{department_id}", response_model=List[QueueResponse], summary="Get department queue")
def get_department_queue(
    department_id: UUID, 
    status: str = None, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # RBAC: If not admin, restrict to their own department
    if current_user.role.name.lower() != "admin":
        if str(department_id) != str(current_user.department_id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, 
                detail="You do not have access to this department queue"
            )

    return crud_queue.get_department_queue(db, department_id=str(department_id), status=status)

@router.post("/{department_id}/call", response_model=QueueResponse, summary="Call next patient")
def call_next_patient(department_id: UUID, called_by: UUID, db: Session = Depends(get_db)):
    try:
        patient = crud_queue.call_next_patient(db, department_id=str(department_id), called_by=called_by)
        if not patient:
            raise HTTPException(status_code=404, detail="No waiting patients in queue")
        return patient
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{queue_id}/start", response_model=QueueResponse, summary="Start service")
def start_service(queue_id: UUID, handled_by: UUID, db: Session = Depends(get_db)):
    try:
        queue = crud_queue.start_service(db, queue_id=str(queue_id), handled_by=handled_by)
        if not queue:
            raise HTTPException(status_code=404, detail="Queue not found")
        return queue
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{queue_id}/complete", response_model=QueueResponse, summary="Complete service", description="Marks the service as completed and calculates total waiting and service durations.")
def complete_service(queue_id: UUID, payload: QueueCompleteRequest, db: Session = Depends(get_db)):
    queue = crud_queue.complete_service(
        db, 
        queue_id=str(queue_id), 
        completed_by=payload.completed_by, 
        notes=payload.notes, 
        moved_to_dept_id=payload.moved_to_dept_id,
        is_ready_for_discharge=payload.is_ready_for_discharge
    )
    if not queue:
        raise HTTPException(status_code=404, detail="Queue not found")
    return queue

@router.get("/{department_id}/{queue_id}/position", summary="Get queue position", description="Check the real-time position of a specific patient in a department queue.")
def get_queue_position(department_id: UUID, queue_id: UUID, db: Session = Depends(get_db)):
    position = crud_queue.get_queue_position(db, department_id=str(department_id), queue_id=str(queue_id))
    if not position:
        raise HTTPException(status_code=404, detail="Queue not found")
    return {"position": position}

@router.get("/monitor/{token_number}", summary="Track token location")
def monitor_token(token_number: str, db: Session = Depends(get_db)):
    status = crud_queue.get_active_token_status(db, token_number)
    if not status:
        raise HTTPException(status_code=404, detail="Token not found or inactive")
    return status

@router.post("/{queue_id}/pay", response_model=QueueResponse)
def record_payment(queue_id: UUID, payload: QueuePaymentRequest, db: Session = Depends(get_db)):
    try:
        return crud_queue.record_queue_payment(db, str(queue_id), payload.items, payload.method)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
@router.post("/{queue_id}/hold", response_model=QueueResponse, summary="Hold patient", description="Puts a patient on hold status to allow staff to call other patients if needed.")
def hold_patient(queue_id: UUID, performed_by: UUID, db: Session = Depends(get_db)):
    queue = crud_queue.put_on_hold(db, queue_id=str(queue_id), performed_by=performed_by)
    if not queue:
        raise HTTPException(status_code=404, detail="Queue not found")
    return queue

@router.patch("/{queue_id}/notes", response_model=QueueResponse)
def update_notes(queue_id: UUID, payload: QueueUpdate, db: Session = Depends(get_db)):
    queue = crud_queue.update_queue_notes(db, str(queue_id), payload.notes)
    if not queue:
        raise HTTPException(status_code=404, detail="Queue not found")
    return queue
