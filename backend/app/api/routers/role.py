from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID

from app.api.get_db import get_db
from app.schemas.role import RoleCreate, RoleUpdate, RoleResponse
from app.crud import role as crud_role

router = APIRouter()

@router.post("/", response_model=RoleResponse, status_code=status.HTTP_201_CREATED, summary="Create a role", description="Add a new role (e.g., Doctor, Nurse, Admin) to the system.")
def create_role(role: RoleCreate, db: Session = Depends(get_db)):
    return crud_role.create_role(db, role)

@router.get("/", response_model=List[RoleResponse], summary="Get roles", description="List all available roles in the hospital system.")
def read_roles(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud_role.get_roles(db, skip=skip, limit=limit)

@router.get("/{role_id}", response_model=RoleResponse, summary="Get role", description="Get details of a specific role.")
def read_role(role_id: UUID, db: Session = Depends(get_db)):
    db_role = crud_role.get_role(db, obj_id=role_id)
    if db_role is None:
        raise HTTPException(status_code=404, detail="Role not found")
    return db_role

@router.put("/{role_id}", response_model=RoleResponse, summary="Update role", description="Update a specific role's permissions or description.")
def update_role(role_id: UUID, role: RoleUpdate, db: Session = Depends(get_db)):
    db_role = crud_role.update_role(db, obj_id=role_id, data=role)
    if db_role is None:
        raise HTTPException(status_code=404, detail="Role not found")
    return db_role
