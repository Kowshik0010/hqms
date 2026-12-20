from fastapi import APIRouter
from app.api.routers import (
    auth, user, patient, common, visit,
    department, queue, vital, role, billing,
    diagnosis, prescription, analytics,
    staff_schedule, staff_activity_log, public
)

api_router = APIRouter()

# Core Entities
api_router.include_router(auth.router, prefix="/auth", tags=["Auth"])
api_router.include_router(user.router, prefix="/user", tags=["User"])
api_router.include_router(role.router, prefix="/role", tags=["Role"])

# Hospital specific entities
api_router.include_router(department.router, prefix="/department", tags=["Department"])
api_router.include_router(patient.router, prefix="/patient", tags=["Patient"])
api_router.include_router(visit.router, prefix="/visit", tags=["Visit"])
api_router.include_router(vital.router, prefix="/vital", tags=["Vitals"])
api_router.include_router(diagnosis.router, prefix="/diagnosis", tags=["Diagnosis"])
api_router.include_router(prescription.router, prefix="/prescription", tags=["Prescription"])
api_router.include_router(queue.router, prefix="/queue", tags=["Queue"])
api_router.include_router(billing.router, prefix="/billing", tags=["Billing"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])

# Staff specific entities
api_router.include_router(staff_schedule.router, prefix="/staff-schedule", tags=["Staff Schedule"])
api_router.include_router(staff_activity_log.router, prefix="/staff-activity", tags=["Staff Activity Log"])

# Public endpoints (Unauthenticated)
api_router.include_router(public.router, prefix="/public", tags=["Public Portal"])

# Common endpoints
api_router.include_router(common.router, prefix="/common", tags=["Common LOV"])
