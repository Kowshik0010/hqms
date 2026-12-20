from sqlalchemy.orm import Session
from app.models.prescription import Prescription
from app.schemas.prescription import PrescriptionCreate, PrescriptionUpdate
from sqlalchemy import func
from app.crud import common as COMMON
from uuid import UUID

def create_prescription(db: Session, data: PrescriptionCreate, created_by: UUID = None) -> Prescription:
    try:
        creation_data = data.model_dump()
        if created_by:
            creation_data["created_by"] = created_by
        
        # Calculate total price
        creation_data["total_price"] = creation_data.get("unit_price", 0) * creation_data.get("quantity", 1)
            
        obj = COMMON.create(db, Prescription, creation_data)
        db.commit()
        db.refresh(obj)
        return obj
    except Exception as e:
        db.rollback()
        raise e

def get_prescriptions_by_visit(db: Session, visit_id: UUID):
    from app.models.department import Department
    results = db.query(Prescription, Department.name.label("dept_name"))\
        .outerjoin(Department, Prescription.department_id == Department.id)\
        .filter(Prescription.visit_id == visit_id, Prescription.is_deleted == False).all()
    
    # Map the results to include department_name on the object
    prescs = []
    for p, dept_name in results:
        p.department_name = dept_name or "General"
        prescs.append(p)
    return prescs

def get_prescription(db: Session, presc_id: UUID):
    return db.query(Prescription).filter(Prescription.id == presc_id, Prescription.is_deleted == False).first()

def update_prescription(db: Session, presc_id: UUID, data: PrescriptionUpdate):
    try:
        obj = db.query(Prescription).filter(Prescription.id == presc_id).first()
        if not obj:
            print(f"ERROR: Prescription {presc_id} not found for update")
            return None
        
        print(f"DEBUG: Updating Prescription {presc_id} with data: {data.model_dump(exclude_unset=True)}")
        update_data = data.model_dump(exclude_unset=True)
        if obj.payment_method and not ("payment_method" in update_data and update_data["payment_method"] is None):
             raise ValueError("Prescription is locked after payment. Edit not allowed.")
        
        print("DEBUG: Calculating total price...")
        if "unit_price" in update_data or "quantity" in update_data:
            up = update_data.get("unit_price", obj.unit_price)
            if up is None: up = obj.unit_price or 0.0
            
            qty = update_data.get("quantity", obj.quantity)
            if qty is None: qty = obj.quantity or 1
            
            obj.total_price = float(up) * int(qty)
        
        print(f"DEBUG: Calling COMMON.update with {update_data}")
        updated = COMMON.update(db, obj, update_data)
        print("DEBUG: COMMON.update successful")
        
        # Propagate to BillItem if it exists for this medication
        try:
            print("DEBUG: Starting Bill propagation...")
            from app.models.billing import BillItem, Bill
            item = db.query(BillItem).filter(BillItem.prescription_id == obj.id).first()
            
            if item:
                print(f"DEBUG: Found BillItem {item.id}, updating...")
                if "unit_price" in update_data and update_data["unit_price"] is not None:
                    item.unit_price = float(update_data["unit_price"])
                if "quantity" in update_data and update_data["quantity"] is not None:
                    item.quantity = float(update_data["quantity"])
                if "payment_method" in update_data: 
                    item.payment_method = update_data["payment_method"]
                    item.is_paid = True if update_data["payment_method"] else False
                
                qty = float(item.quantity) if item.quantity is not None else 1.0
                price = float(item.unit_price) if item.unit_price is not None else 0.0
                item.amount = qty * price
                
                db.flush() 
                print("DEBUG: BillItem flush complete")
                
                from sqlalchemy import text
                raw_sql = text("UPDATE bills SET total_amount = (SELECT COALESCE(SUM(amount), 0) FROM bill_items WHERE bill_id = :bid) WHERE id = :bid")
                db.execute(raw_sql, {"bid": item.bill_id})
                print("DEBUG: Bill total update execution successful")
            else:
                print("DEBUG: No associated BillItem found for this prescription")
        except Exception as inner_err:
            print(f"DEBUG WARNING: Bill propagation failed: {inner_err}")
                
        print("DEBUG: Attempting final commit...")
        db.commit()
        print("DEBUG: Commit successful, refreshing object...")
        db.refresh(updated)
        print("DEBUG: Refresh successful, returning object")
        return updated
    except Exception as e:
        db.rollback()
        raise e

def delete_prescription(db: Session, presc_id: UUID) -> bool:
    try:
        obj = db.query(Prescription).filter(Prescription.id == presc_id).first()
        if not obj:
            return False
        
        obj.is_deleted = True
        db.commit()
        return True
    except Exception as e:
        db.rollback()
        raise e
