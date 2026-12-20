from fastapi import HTTPException
from sqlalchemy.orm import Session
from app.models.user import User
from app.utils.token import create_access_token
from app.utils.hashing import verify_password


def login(db: Session, email: str, password: str):
    try:
        user = db.query(User).filter(User.email == email).first()
        if not user:
            raise HTTPException(status_code=400, detail="Invalid email or password")

        if not verify_password(password, user.password_hash):
            raise HTTPException(status_code=400, detail="Invalid email or password")
        
        token_data = {
            "id": str(user.id),
            "full_name": user.full_name,
            "email": user.email,
            "phone": user.phone,
            "role_id": str(user.role_id),
            "department_id": str(user.department_id) if user.department_id else None,
            "must_reset_password": user.must_reset_password
        }

        access_token = create_access_token(token_data)

        return access_token

    except HTTPException:
        raise
