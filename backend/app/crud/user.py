# app/crud/user.py
from sqlalchemy.orm import Session
from app.models.user import User
from app.crud import common as COMMON
import uuid
from datetime import datetime
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def generate_employee_id():
    """Generate unique employee ID: EMP-2026-0001"""
    year = datetime.now().year
    # This will be implemented with database sequence
    return f"EMP-{year}-"  # Will append number in create


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def create_user(db: Session, data: dict):
    try:
        # Generate employee ID if not provided
        if not data.get("employee_id"):
            # Get last employee ID
            last_user = (
                db.query(User)
                .filter(User.employee_id.like(f"EMP-{datetime.now().year}-%"))
                .order_by(User.employee_id.desc())
                .first()
            )

            if last_user:
                last_num = int(last_user.employee_id.split("-")[-1])
                new_num = last_num + 1
            else:
                new_num = 1

            data["employee_id"] = f"EMP-{datetime.now().year}-{new_num:04d}"

        # Map frontend degree to qualifications array
        if "degree" in data:
            degree_val = data.pop("degree")
            if degree_val:
                data["qualifications"] = [degree_val]

        # Hash password
        if "password" in data:
            data["password_hash"] = hash_password(data.pop("password"))

        user = COMMON.create(db, User, data)

        db.commit()
        db.refresh(user)

        return user

    except Exception as e:
        db.rollback()
        raise e


def get_users(
    db: Session, role_id: str = None, department_id: str = None, is_active: bool = None
):
    query = db.query(User).filter(User.is_deleted == False)

    if role_id:
        query = query.filter(User.role_id == role_id)
    if department_id:
        query = query.filter(User.department_id == department_id)
    if is_active is not None:
        query = query.filter(User.is_active == is_active)

    return query.order_by(User.created_at.desc()).all()


def get_available_staff(db: Session, role_name: str, department_id: str = None):
    """Get available staff by role"""
    query = (
        db.query(User)
        .join(User.role)
        .filter(
            Role.name == role_name,
            User.is_available == True,
            User.is_active == True,
            User.is_deleted == False,
        )
    )

    if department_id:
        query = query.filter(User.department_id == department_id)

    return query.all()


def update_user(db: Session, user, data: dict):
    try:
        # Map frontend degree to qualifications array
        if "degree" in data:
            degree_val = data.pop("degree")
            if degree_val:
                data["qualifications"] = [degree_val]

        # Hash password if updated
        if "password" in data and data["password"]:
            data["password_hash"] = hash_password(data.pop("password"))

        updated = COMMON.update(db, user, data)

        db.commit()
        db.refresh(updated)

        return updated

    except Exception as e:
        db.rollback()
        raise e


def authenticate_user(db: Session, email: str, password: str):
    user = (
        db.query(User)
        .filter(User.email == email, User.is_active == True, User.is_deleted == False)
        .first()
    )

    if not user:
        return None

    if not verify_password(password, user.password_hash):
        return None

    # Update last login
    user.last_login_at = datetime.now()
    db.commit()

    return user

def get_all_users(db: Session):
    return get_users(db)

def get_user_by_id(db: Session, user_id: str | uuid.UUID):
    return COMMON.get_one(db, User, str(user_id))

def delete_user(db: Session, user_id: str | uuid.UUID):
    user = get_user_by_id(db, user_id)
    if not user:
        return False
    try:
        COMMON.soft_delete(db, user)
        db.commit()
        return True
    except Exception as e:
        db.rollback()
        raise e
