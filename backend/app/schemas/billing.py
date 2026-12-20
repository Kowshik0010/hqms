# app/schemas/billing.py
from pydantic import BaseModel
from typing import List, Optional
from uuid import UUID
from datetime import datetime

class BillItemSchema(BaseModel):
    id: UUID
    bill_id: UUID
    department_id: Optional[UUID] = None
    department_name: Optional[str] = "General"
    item_name: str
    category: str
    quantity: float
    unit_price: float
    amount: float
    is_paid: bool
    payment_method: Optional[str] = None
    
    class Config:
        from_attributes = True

class BillResponse(BaseModel):
    id: UUID
    visit_id: UUID
    invoice_number: str
    total_amount: float
    status: str
    payment_method: Optional[str] = None
    generated_at: datetime
    paid_at: Optional[datetime] = None
    items: List[BillItemSchema] = []
    is_ready_for_discharge: Optional[bool] = False
    
    class Config:
        from_attributes = True

class PaymentRequest(BaseModel):
    payment_method: str
