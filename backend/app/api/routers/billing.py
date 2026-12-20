# app/api/routers/billing.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api.get_db import get_db
from app.schemas.billing import BillResponse, PaymentRequest
from app.crud import billing as BILLING_CRUD

router = APIRouter()

@router.post("/generate/{visit_id}", response_model=BillResponse)
def generate_bill(visit_id: str, db: Session = Depends(get_db)):
    try:
        bill = BILLING_CRUD.generate_bill_for_visit(db, visit_id)
        return bill
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/visit/{visit_id}", response_model=BillResponse)
def get_visit_bill(visit_id: str, db: Session = Depends(get_db)):
    bill = BILLING_CRUD.get_bill_by_visit(db, visit_id)
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    return bill

@router.post("/pay/{bill_id}", response_model=BillResponse)
def pay_bill(bill_id: str, payload: PaymentRequest, db: Session = Depends(get_db)):
    try:
        bill = BILLING_CRUD.process_payment(db, bill_id, payload.payment_method)
        return bill
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

from pydantic import BaseModel

class BillItemRequest(BaseModel):
    item_name: str
    amount: float

@router.post("/{bill_id}/items", response_model=BillResponse)
def add_bill_item(bill_id: str, payload: BillItemRequest, db: Session = Depends(get_db)):
    try:
        bill = BILLING_CRUD.add_manual_bill_item(db, bill_id, payload.item_name, payload.amount)
        return bill
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

class BillItemUpdate(BaseModel):
    item_name: str = None
    amount: float = None
    unit_price: float = None
    quantity: float = None
    is_paid: bool = None
    payment_method: str = None

@router.patch("/items/{item_id}")
def update_bill_item(item_id: str, payload: BillItemUpdate, db: Session = Depends(get_db)):
    item = BILLING_CRUD.update_bill_item(
        db, 
        item_id, 
        amount=payload.amount, 
        item_name=payload.item_name,
        quantity=payload.quantity,
        unit_price=payload.unit_price,
        is_paid=payload.is_paid,
        payment_method=payload.payment_method
    )
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return {"message": "Item updated", "amount": item.amount, "quantity": item.quantity, "unit_price": item.unit_price}

@router.post("/pay-all/{bill_id}")
def pay_all_items(bill_id: str, payload: PaymentRequest, db: Session = Depends(get_db)):
    try:
        updated_count = BILLING_CRUD.mark_all_items_as_paid(db, bill_id, payload.payment_method)
        return {"message": f"Settled {updated_count} items", "bill_id": bill_id}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
