# reset_db.py
import sys
import os

# Add the parent directory to Python path so we can import app modules
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.db.session import SessionLocal
from app.models.role import Role
from app.models.user import User
from app.models.patient import Patient
from app.models.visit import Visit
from app.models.billing import Bill, BillItem
from app.models.department import Department
from app.models.queue import Queue
from app.models.prescription import Prescription
from app.models.diagnosis import Diagnosis
from app.models.vital import Vital
from app.models.queue_history import QueueHistory
from app.models.department_visit_log import DepartmentVisitLog
from app.models.staff_activity_log import StaffActivityLog
from app.models.staff_schedule import StaffSchedule
from app.models.token_counter import TokenCounter

def reset_database():
    print("🔄 Initializing surgical database reset...")
    db = SessionLocal()
    try:
        # 1. Clear Transactional / Patient-specific tables
        print("🗑️  Clearing transactional items...")
        db.query(BillItem).delete()
        db.query(Bill).delete()
        db.query(Prescription).delete()
        db.query(Diagnosis).delete()
        db.query(Vital).delete()
        db.query(QueueHistory).delete()
        db.query(DepartmentVisitLog).delete()
        db.query(Queue).delete()
        db.query(Visit).delete()
        db.query(Patient).delete()
        db.query(StaffActivityLog).delete()
        db.query(StaffSchedule).delete()
        
        # 2. Reset token counters so next generated token starts back at TKN0001
        print("🔢 Resetting token counters...")
        db.query(TokenCounter).delete()
        
        db.commit()
        print("✅ Transactional data successfully wiped!")
        print("🛡️  Safe config preserved: Users, Roles, and Departments are intact.")
        
    except Exception as e:
        db.rollback()
        print(f"❌ Failed to reset database: {str(e)}")
    finally:
        db.close()

if __name__ == "__main__":
    reset_database()
