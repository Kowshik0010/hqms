from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.get_db import get_db
import app.crud.auth as AUTH_CRUD
from app.schemas.auth import LoginData


from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter()

@router.post("/login")
def login(login_data: LoginData, db: Session = Depends(get_db)):
    access_token = AUTH_CRUD.login(db, login_data.email, login_data.password)
    return {"data": {"access_token": access_token}, "message": "Login successful"}

@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    # Include role name and department for frontend logic
    return {
        "id": str(current_user.id),
        "full_name": current_user.full_name,
        "email": current_user.email,
        "role": current_user.role.name if current_user.role else None,
        "department_id": str(current_user.department_id) if current_user.department_id else None,
        "department_name": current_user.department.name if current_user.department else None,
        "must_reset_password": current_user.must_reset_password
    }

    
