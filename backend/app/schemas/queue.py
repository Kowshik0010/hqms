# app/schemas/queue.py
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from uuid import UUID


class QueueCreate(BaseModel):
    visit_id: UUID
    department_id: UUID
    priority_score: Optional[float] = 0
    notes: Optional[str] = None


class QueueUpdate(BaseModel):
    status: Optional[str] = None
    priority_score: Optional[float] = None
    called_by: Optional[UUID] = None
    handled_by: Optional[UUID] = None
    notes: Optional[str] = None


class QueueResponse(BaseModel):
    id: UUID
    visit_id: UUID
    department_id: UUID
    token_number: str
    priority_score: Optional[float]
    status: str
    queue_position: Optional[int]
    entered_at: datetime
    called_at: Optional[datetime]
    started_at: Optional[datetime]
    completed_at: Optional[datetime]
    payment_status: Optional[str]
    payment_amount: Optional[float]
    main_token: Optional[str] = None
    triage_level: Optional[int] = None
    patient_id: Optional[UUID] = None
    patient_name: Optional[str] = None
    moved_to_dept_id: Optional[UUID] = None
    moved_to_dept_name: Optional[str] = None
    notes: Optional[str] = None
    called_by: Optional[UUID] = None
    handled_by: Optional[UUID] = None
    called_by_name: Optional[str] = None
    handled_by_name: Optional[str] = None
    bill_id: Optional[UUID] = None
    bill_amount: Optional[float] = None
    bill_status: Optional[str] = None
    assigned_by_name: Optional[str] = None

    
    class Config:
        from_attributes = True


class QueueWithDetails(BaseModel):
    id: UUID
    token_number: str
    status: str
    priority_score: float
    queue_position: int
    patient_name: str
    patient_id: str
    visit_number: str
    waiting_time: int  # in minutes
    called_at: Optional[datetime]

class BillItemStep(BaseModel):
    name: str
    amount: float

class QueuePaymentRequest(BaseModel):
    items: list[BillItemStep]
    method: str

class QueueCompleteRequest(BaseModel):
    completed_by: UUID
    notes: Optional[str] = None
    moved_to_dept_id: Optional[UUID] = None
    is_ready_for_discharge: Optional[bool] = False
