from datetime import date

from fastapi.testclient import TestClient

from app.api import auth
from app.main import app
from app.services.analytics_service import (
    calculate_cycle_time,
    calculate_delivery_analytics,
    calculate_project_health,
    calculate_team_workload,
)

client = TestClient(app)

ORG_ID = "11111111-1111-4111-8111-111111111111"

SAMPLE_TASKS = [
    {
        "organization_id": ORG_ID,
        "task_id": "T1",
        "project_id": "P1",
        "assignee_id": "U1",
        "status": "completed",
        "due_date": "2026-11-20",
        "started_at": "2026-11-10",
        "completed_at": "2026-11-18",
        "estimated_hours": 5,
        "actual_hours": 4,
        "completion_percent": 100,
    },
    {
        "organization_id": ORG_ID,
        "task_id": "T2",
        "project_id": "P1",
        "assignee_id": "U1",
        "status": "in_progress",
        "due_date": "2026-11-25",
        "started_at": "2026-11-15",
        "completed_at": None,
        "estimated_hours": 8,
        "actual_hours": 3,
        "completion_percent": 50,
    },
    {
        "organization_id": ORG_ID,
        "task_id": "T3",
        "project_id": "P1",
        "assignee_id": "U2",
        "status": "todo",
        "due_date": "2026-12-10",
        "started_at": None,
        "completed_at": None,
        "estimated_hours": 2,
        "actual_hours": 0,
        "completion_percent": 0,
    },
]


def test_project_health_calculates_completion_and_overdue():
    result = calculate_project_health(
        "P1", SAMPLE_TASKS, date(2026, 11, 28)
    )
    assert result.total_tasks == 3
    assert result.completed_tasks == 1
    assert result.overdue_tasks == 1
    assert result.completion_rate == 33.33
    assert result.health_status == "at_risk"


def test_team_workload_calculates_assignee_metrics():
    result = calculate_team_workload(SAMPLE_TASKS, date(2026, 11, 28))
    user = next(item for item in result if item.assignee_id == "U1")

    assert user.assigned_tasks == 2
    assert user.completed_tasks == 1
    assert user.overdue_tasks == 1
    assert user.estimated_hours == 13
    assert user.actual_hours == 7


def test_cycle_time_uses_completed_tasks():
    result = calculate_cycle_time("P1", SAMPLE_TASKS)
    assert result.completed_tasks == 1
    assert result.average_cycle_time_days == 8


def test_delivery_analytics_calculates_on_time_rate():
    result = calculate_delivery_analytics(
        "P1", SAMPLE_TASKS, date(2026, 11, 28)
    )
    assert result.total_tasks == 3
    assert result.completed_tasks == 1
    assert result.overdue_tasks == 1
    assert result.completion_rate == 33.33
    assert result.on_time_completion_rate == 100


def test_analytics_endpoint_requires_api_key():
    auth.settings.service_api_key = "test-secret"
    response = client.post(
        "/api/v1/analytics/project-health",
        json={"organization_id": ORG_ID, "project_id": "P1", "tasks": SAMPLE_TASKS},
    )
    assert response.status_code == 401


def test_analytics_endpoint_accepts_valid_api_key():
    auth.settings.service_api_key = "test-secret"
    response = client.post(
        "/api/v1/analytics/project-health",
        headers={"X-Service-API-Key": "test-secret"},
        json={"organization_id": ORG_ID, "project_id": "P1", "tasks": SAMPLE_TASKS},
    )
    assert response.status_code == 200
    assert response.json()["project_id"] == "P1"
    assert response.json()["total_tasks"] == 3


def test_invalid_task_input_is_rejected():
    auth.settings.service_api_key = "test-secret"
    invalid_tasks = [
        {
            **SAMPLE_TASKS[0],
            "completion_percent": 150,
        }
    ]
    response = client.post(
        "/api/v1/analytics/project-health",
        headers={"X-Service-API-Key": "test-secret"},
        json={"project_id": "P1", "tasks": invalid_tasks},
    )
    assert response.status_code == 422



def test_workload_endpoint():
    auth.settings.service_api_key = "test-secret"
    response = client.post(
        "/api/v1/analytics/workload",
        headers={"X-Service-API-Key": "test-secret"},
        json={"organization_id": ORG_ID, "tasks": SAMPLE_TASKS},
    )
    assert response.status_code == 200
    assert len(response.json()) == 2


def test_cycle_time_endpoint():
    auth.settings.service_api_key = "test-secret"
    response = client.post(
        "/api/v1/analytics/cycle-time",
        headers={"X-Service-API-Key": "test-secret"},
        json={"organization_id": ORG_ID, "project_id": "P1", "tasks": SAMPLE_TASKS},
    )
    assert response.status_code == 200
    assert response.json()["average_cycle_time_days"] == 8


def test_delivery_endpoint():
    auth.settings.service_api_key = "test-secret"
    response = client.post(
        "/api/v1/analytics/delivery",
        headers={"X-Service-API-Key": "test-secret"},
        json={"organization_id": ORG_ID, "project_id": "P1", "tasks": SAMPLE_TASKS},
    )
    assert response.status_code == 200
    assert response.json()["total_tasks"] == 3


def test_project_health_rejects_cross_organization_task():
    auth.settings.service_api_key = "test-secret"
    invalid_tasks = [
        {
            **SAMPLE_TASKS[0],
            "organization_id": "22222222-2222-4222-8222-222222222222",
        }
    ]
    response = client.post(
        "/api/v1/analytics/project-health",
        headers={"X-Service-API-Key": "test-secret"},
        json={
            "organization_id": ORG_ID,
            "project_id": "P1",
            "tasks": invalid_tasks,
        },
    )
    assert response.status_code == 422


def test_project_health_rejects_task_from_another_project():
    auth.settings.service_api_key = "test-secret"
    invalid_tasks = [
        {
            **SAMPLE_TASKS[0],
            "project_id": "P2",
        }
    ]
    response = client.post(
        "/api/v1/analytics/project-health",
        headers={"X-Service-API-Key": "test-secret"},
        json={
            "organization_id": ORG_ID,
            "project_id": "P1",
            "tasks": invalid_tasks,
        },
    )
    assert response.status_code == 422
