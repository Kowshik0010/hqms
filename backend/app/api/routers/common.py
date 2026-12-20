from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.get_db import get_db
from app.models.role import Role
from app.models.department import Department

router = APIRouter()


@router.get("/lov/{type}")
def get_lov(type: str, db: Session = Depends(get_db)):
    if type == "roles":
        data = db.query(Role.id, Role.name).all()

    elif type == "departments":
        data = db.query(Department.id, Department.name).all()

    else:
        return {"data": [], "message": "Invalid type"}

    result = [{"id": str(d.id), "name": d.name} for d in data]

    return {"data": result, "message": "Success"}
