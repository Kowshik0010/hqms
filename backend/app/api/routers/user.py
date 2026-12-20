from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.get_db import get_db
from app.schemas.user import UserCreate, UserResponse, ChangePassword
from app.crud import user as USER_CRUD
from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter()


@router.post("/change-password")
def change_password(data: ChangePassword, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    USER_CRUD.update_user(db, current_user, {
        "password": data.new_password,
        "must_reset_password": False
    })
    return {"message": "Password updated successfully"}


@router.post("/register")
def register_user(user: UserCreate, db: Session = Depends(get_db)):
    created = USER_CRUD.create_user(db, user.model_dump(exclude_unset=True))
    return {"data": created, "message": "User created successfully"}


@router.get("/all", response_model=List[UserResponse])
def get_all_users(db: Session = Depends(get_db)):
    users = USER_CRUD.get_all_users(db)
    return users


@router.get("/get/{user_id}", response_model=UserResponse)
def get_user_by_id(user_id: UUID, db: Session = Depends(get_db)):
    user = USER_CRUD.get_user_by_id(db, user_id)
    return user


@router.delete("/delete/{user_id}")
def delete_user(user_id: UUID, db: Session = Depends(get_db)):
    is_deleted = USER_CRUD.delete_user(db, user_id)
    return {"data": is_deleted, "message": "User deleted successfully"}
