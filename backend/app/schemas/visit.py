# app/schemas/visit.py
from pydantic import BaseModel
from typing import Optional, Dict, List
from datetime import datetime
from uuid import UUID


class VisitCreate(BaseModel):
    patient_id: UUID
    visit_type: Optional[str] = "OPD"
    visit_source: Optional[str] = "walk_in"
    complaint: Optional[str] = None
    symptoms: Optional[Dict] = None
    triage_level: Optional[int] = 5
    triage_notes: Optional[str] = None
    is_walk_in: Optional[bool] = True
    scheduled_time: Optional[datetime] = None


class VisitUpdate(BaseModel):
    visit_type: Optional[str] = None
    visit_source: Optional[str] = None
    complaint: Optional[str] = None
    symptoms: Optional[Dict] = None
    triage_level: Optional[int] = None
    triage_notes: Optional[str] = None
    status: Optional[str] = None
    current_department_id: Optional[UUID] = None
    priority_score: Optional[float] = None
    special_notes: Optional[str] = None


class VisitResponse(BaseModel):
    id: UUID
    patient_id: UUID
    visit_number: str
    visit_type: Optional[str]
    visit_source: Optional[str]
    complaint: Optional[str]
    triage_level: Optional[int]
    priority_score: Optional[float]
    status: str
    token_number: Optional[str] = None
    current_department_id: Optional[UUID]
    registration_time: datetime
    created_at: datetime
    
    class Config:
        from_attributes = True


class VisitWithDetails(BaseModel):
    id: UUID
    visit_number: str
    token_number: Optional[str] = None
    active_queue_id: Optional[UUID] = None
    visit_type: Optional[str]
    status: str
    patient: Dict
    current_queue: Optional[Dict]
    vitals: Optional[Dict]
    is_ready_for_discharge: Optional[bool] = False
    bill_id: Optional[UUID] = None
    bill_amount: Optional[float] = 0.0
    bill_items: Optional[List[Dict]] = []
    created_at: datetime