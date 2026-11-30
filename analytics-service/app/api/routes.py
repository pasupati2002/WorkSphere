from fastapi import APIRouter, Depends

from app.api.auth import require_service_key
from app.schemas.requests import (
    ProjectAnalyticsRequest,
    WorkloadAnalyticsRequest,
)
from app.services.analytics_service import (
    calculate_cycle_time,
    calculate_delivery_analytics,
    calculate_project_health,
    calculate_team_workload,
)

router = APIRouter()


@router.get("/health")
async def health():
    return {"status": "healthy", "service": "analytics"}


@router.get("/ready")
async def readiness():
    return {"status": "ready"}


@router.post(
    "/project-health",
    dependencies=[Depends(require_service_key)],
)
async def project_health(request: ProjectAnalyticsRequest):
    tasks = [task.model_dump(mode="json") for task in request.tasks]
    return calculate_project_health(request.project_id, tasks)


@router.post(
    "/workload",
    dependencies=[Depends(require_service_key)],
)
async def team_workload(request: WorkloadAnalyticsRequest):
    tasks = [task.model_dump(mode="json") for task in request.tasks]
    return calculate_team_workload(tasks)


@router.post(
    "/cycle-time",
    dependencies=[Depends(require_service_key)],
)
async def cycle_time(request: ProjectAnalyticsRequest):
    tasks = [task.model_dump(mode="json") for task in request.tasks]
    return calculate_cycle_time(request.project_id, tasks)


@router.post(
    "/delivery",
    dependencies=[Depends(require_service_key)],
)
async def delivery(request: ProjectAnalyticsRequest):
    tasks = [task.model_dump(mode="json") for task in request.tasks]
    return calculate_delivery_analytics(request.project_id, tasks)
