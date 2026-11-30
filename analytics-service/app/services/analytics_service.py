from collections import defaultdict
from datetime import date

from app.schemas.analytics import (
    AssigneeWorkload,
    CycleTimeAnalytics,
    DeliveryAnalytics,
    ProjectHealth,
)


def _completion_rate(completed: int, total: int) -> float:
    return round(completed / total * 100, 2) if total else 0.0


def calculate_project_health(
    project_id: str,
    tasks: list[dict],
    as_of: date | None = None,
) -> ProjectHealth:
    today = as_of or date.today()
    project_tasks = [t for t in tasks if t.get("project_id") == project_id]

    total = len(project_tasks)
    completed = sum(t.get("status") == "completed" for t in project_tasks)
    overdue = sum(
        bool(t.get("due_date"))
        and date.fromisoformat(t["due_date"]) < today
        and t.get("status") != "completed"
        for t in project_tasks
    )

    rate = _completion_rate(completed, total)

    if total == 0:
        status = "no_data"
    elif overdue / total >= 0.3:
        status = "at_risk"
    elif rate >= 75 and overdue == 0:
        status = "healthy"
    else:
        status = "needs_attention"

    return ProjectHealth(
        project_id=project_id,
        total_tasks=total,
        completed_tasks=completed,
        overdue_tasks=overdue,
        completion_rate=rate,
        health_status=status,
    )


def calculate_team_workload(tasks: list[dict], as_of: date | None = None) -> list[AssigneeWorkload]:
    today = as_of or date.today()
    grouped = defaultdict(list)

    for task in tasks:
        assignee = task.get("assignee_id")
        if assignee:
            grouped[assignee].append(task)

    results = []

    for assignee_id, assigned in grouped.items():
        results.append(
            AssigneeWorkload(
                assignee_id=assignee_id,
                assigned_tasks=len(assigned),
                completed_tasks=sum(t.get("status") == "completed" for t in assigned),
                overdue_tasks=sum(bool(t.get("due_date")) and date.fromisoformat(t["due_date"]) < today and t.get("status") != "completed" for t in assigned),
                estimated_hours=sum(float(t.get("estimated_hours", 0)) for t in assigned),
                actual_hours=sum(float(t.get("actual_hours", 0)) for t in assigned),
            )
        )

    return results


def calculate_cycle_time(
    project_id: str,
    tasks: list[dict],
) -> CycleTimeAnalytics:
    durations = []

    for task in tasks:
        if task.get("project_id") != project_id or task.get("status") != "completed":
            continue

        started = task.get("started_at")
        completed = task.get("completed_at")

        if started and completed:
            start_date = date.fromisoformat(started)
            end_date = date.fromisoformat(completed)
            days = (end_date - start_date).days

            if days >= 0:
                durations.append(days)

    average = round(sum(durations) / len(durations), 2) if durations else 0.0

    return CycleTimeAnalytics(
        project_id=project_id,
        completed_tasks=len(durations),
        average_cycle_time_days=average,
    )


def calculate_delivery_analytics(
    project_id: str,
    tasks: list[dict],
    as_of: date | None = None,
) -> DeliveryAnalytics:
    today = as_of or date.today()
    project_tasks = [t for t in tasks if t.get("project_id") == project_id]

    completed = [t for t in project_tasks if t.get("status") == "completed"]
    overdue = [
        t for t in project_tasks
        if t.get("due_date")
        and date.fromisoformat(t["due_date"]) < today
        and t.get("status") != "completed"
    ]

    on_time = sum(
        bool(t.get("completed_at"))
        and bool(t.get("due_date"))
        and date.fromisoformat(t["completed_at"]) <= date.fromisoformat(t["due_date"])
        for t in completed
    )

    return DeliveryAnalytics(
        project_id=project_id,
        report_date=today,
        total_tasks=len(project_tasks),
        completed_tasks=len(completed),
        overdue_tasks=len(overdue),
        completion_rate=_completion_rate(len(completed), len(project_tasks)),
        on_time_completion_rate=_completion_rate(on_time, len(completed)),
    )
