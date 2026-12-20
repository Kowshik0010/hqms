# app/crud/billing.py
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.billing import Bill, BillItem
from app.models.visit import Visit
from app.models.department_visit_log import DepartmentVisitLog
from app.models.department import Department
import uuid
from datetime import datetime, timezone

def is_visit_ready_for_discharge(db: Session, visit_id: str) -> bool:
    """Check if all departments (that the patient visited) have marked 'Ready for Discharge'."""
    # Find all departments this patient visited (logs)
    logs = db.query(DepartmentVisitLog).filter(DepartmentVisitLog.visit_id == visit_id).all()
    
    if not logs:
        return True # If no logs, assume ready (e.g. direct discharge)
        
    for log in logs:
        # Check if the department is 'Discharge' department - we don't wait for its flag
        dept = db.query(Department).filter(Department.id == log.department_id).first()
        if dept and dept.name == "Discharge":
            continue
            
        # If any other department is NOT ready, return False
        if not log.is_ready_for_discharge:
            return False
            
    return True

def generate_invoice_number(db: Session) -> str:
    year = datetime.now(timezone.utc).year
    last_bill = db.query(Bill).filter(Bill.invoice_number.like(f"INV-{year}-%")).order_by(Bill.invoice_number.desc()).first()
    if last_bill:
        last_num = int(last_bill.invoice_number.split("-")[-1])
        new_num = last_num + 1
    else:
        new_num = 1
    return f"INV-{year}-{new_num:05d}"

def generate_bill_for_visit(db: Session, visit_id: str, generated_by: str = None):
    # Check if bill already exists
    existing = db.query(Bill).filter(Bill.visit_id == visit_id).first()
    if existing:
        return existing
        
    visit = db.query(Visit).filter(Visit.id == visit_id).first()
    if not visit:
        raise ValueError("Visit not found")
        
    logs = db.query(DepartmentVisitLog).filter(DepartmentVisitLog.visit_id == visit_id).all()
    
    # Calculate fees mapping
    fee_mapping = {
        "OPD": 500.0,
        "LAB": 1000.0,
        "PHARMACY": 800.0,
        "ER": 1500.0
    }
    
    new_bill = Bill(
        visit_id=visit_id,
        invoice_number=generate_invoice_number(db),
        generated_by=generated_by,
        status="pending"
    )
    db.add(new_bill)
    db.flush()
    
    total = 0.0
    processed_depts = set()
    
    for log in logs:
        # Don't double charge for returning to same dept
        if log.department_id in processed_depts:
            continue
            
        processed_depts.add(log.department_id)
        dept = db.query(Department).filter(Department.id == log.department_id).first()
        if dept:
            base_fee = fee_mapping.get(dept.code.upper(), 300.0)
            item_name = f"{dept.name} Consultation/Service"
            
            item = BillItem(
                bill_id=new_bill.id,
                department_id=dept.id,
                item_name=item_name,
                category="service",
                unit_price=base_fee,
                quantity=1.0,
                amount=base_fee
            )
            db.add(item)
            total += base_fee
            
    new_bill.total_amount = total
    db.commit()
    db.refresh(new_bill)
    new_bill.is_ready_for_discharge = is_visit_ready_for_discharge(db, visit_id)
    return new_bill

def process_payment(db: Session, bill_id: str, payment_method: str):
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if not bill:
        raise ValueError("Bill not found")
        
    if bill.status == "paid":
        return bill
        
    # Check if visit is ready for discharge
    if not is_visit_ready_for_discharge(db, bill.visit_id):
        raise ValueError("Cannot discharge. Some departments have not marked the patient as 'Ready for Discharge'.")

    now = datetime.now(timezone.utc)
    bill.status = "paid"
    bill.payment_method = payment_method
    bill.paid_at = now
    
    visit = db.query(Visit).filter(Visit.id == bill.visit_id).first()
    if visit:
        visit.status = "discharged"
        visit.discharge_time = now
        
    db.commit()
    db.refresh(bill)
    return bill

def add_manual_bill_item(db: Session, bill_id: str, item_name: str, amount: float):
    if not item_name or not item_name.strip():
        raise ValueError("Item name cannot be empty")
    if amount < 0:
        raise ValueError("Amount cannot be negative")
        
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if not bill:
        raise ValueError("Bill not found")
        
    item = BillItem(
        bill_id=bill.id,
        item_name=item_name,
        amount=amount,
        department_id=None
    )
    db.add(item)
    
    # Update global invoice total mathematically
    bill.total_amount = (bill.total_amount or 0) + amount
    
    db.commit()
    db.refresh(bill)
    return bill

def get_bill_by_visit(db: Session, visit_id: str):
    bill = db.query(Bill).filter(Bill.visit_id == visit_id).first()
    if bill:
        bill.is_ready_for_discharge = is_visit_ready_for_discharge(db, visit_id)
    return bill
    
def get_bill(db: Session, bill_id: str):
    return db.query(Bill).filter(Bill.id == bill_id).first()

from app.models.prescription import Prescription

def sync_prescriptions_to_bill(db: Session, visit_id: str):
    """Scan all prescriptions for a visit and add unbilled ones to the bill."""
    bill = get_bill_by_visit(db, visit_id)
    if not bill:
        bill = generate_bill_for_visit(db, visit_id)
        
    prescriptions = db.query(Prescription).filter(
        Prescription.visit_id == visit_id, 
        Prescription.is_billed == False,
        Prescription.is_deleted == False
    ).all()
    
    if not prescriptions:
        return bill
        
    total_added = 0.0
    for presc in prescriptions:
        # Avoid zero-price items if not needed, but here we add them as items
        item = BillItem(
            bill_id=bill.id,
            item_name=f"{presc.medicine_name} ({presc.dosage})",
            category="medication",
            unit_price=presc.unit_price,
            quantity=presc.quantity,
            amount=presc.total_price,
            department_id=presc.department_id, # Link to source department
            prescription_id=presc.id
        )
        db.add(item)
        total_added += presc.total_price
        presc.is_billed = True
        
    bill.total_amount = (bill.total_amount or 0) + total_added
    db.commit()
    db.refresh(bill)
    return bill

def update_bill_item(db: Session, item_id: str, amount: float = None, item_name: str = None, quantity: float = None, unit_price: float = None, is_paid: bool = None, payment_method: str = None):
    item = db.query(BillItem).filter(BillItem.id == item_id).first()
    if not item:
        return None
        
    old_amount = item.amount
    
    if item_name is not None:
        item.item_name = item_name
    if quantity is not None:
        item.quantity = quantity
    if unit_price is not None:
        item.unit_price = unit_price
    if is_paid is not None:
        item.is_paid = is_paid
    if payment_method is not None:
        item.payment_method = payment_method
        
    # Recalculate amount if qty or unit_price changed
    if quantity is not None or unit_price is not None:
        item.amount = (item.quantity or 1.0) * (item.unit_price or 0.0)
    elif amount is not None:
        item.amount = amount

    # Update bill total
    bill = db.query(Bill).filter(Bill.id == item.bill_id).first()
    if bill:
        bill.total_amount = (bill.total_amount or 0) - old_amount + item.amount
        
    db.commit()
    db.refresh(item)
    return item
def mark_all_items_as_paid(db: Session, bill_id: str, payment_method: str):
    items = db.query(BillItem).filter(BillItem.bill_id == bill_id, BillItem.is_paid == False).all()
    for item in items:
        item.is_paid = True
        item.payment_method = payment_method
    db.commit()
    return len(items)
