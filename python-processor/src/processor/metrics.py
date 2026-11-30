from collections import defaultdict
from datetime import date
from typing import Iterable

from processor.models import TaskRecord


def calculate_productivity(
    records: Iterable[TaskRecord],
    as_of: date | None = None,
) -> dict:
    today = as_of or date.today()

    totals = {
        "total_tasks": 0,
        "completed_tasks": 0,
        "overdue_tasks": 0,
        "estimated_hours": 0.0,
        "actual_hours": 0.0,
    }

    assignees = defaultdict(
        lambda: {
            "total_tasks": 0,
            "completed_tasks": 0,
            "overdue_tasks": 0,
            "estimated_hours": 0.0,
            "actual_hours": 0.0,
        }
    )

    for task in records:
        totals["total_tasks"] += 1

        is_completed = task.status == "completed"
        is_overdue = (
            task.due_date is not None
            and task.due_date < today
            and not is_completed
        )

        totals["completed_tasks"] += int(is_completed)
        totals["overdue_tasks"] += int(is_overdue)
        totals["estimated_hours"] += task.estimated_hours
        totals["actual_hours"] += task.actual_hours

        if task.assignee_id:
            person = assignees[task.assignee_id]
            person["total_tasks"] += 1
            person["completed_tasks"] += int(is_completed)
            person["overdue_tasks"] += int(is_overdue)
            person["estimated_hours"] += task.estimated_hours
            person["actual_hours"] += task.actual_hours

    total = totals["total_tasks"]
    totals["completion_rate"] = (
        round(totals["completed_tasks"] / total * 100, 2)
        if total else 0.0
    )

    for person in assignees.values():
        count = person["total_tasks"]
        person["completion_rate"] = (
            round(person["completed_tasks"] / count * 100, 2)
            if count else 0.0
        )

    totals["estimated_hours"] = round(totals["estimated_hours"], 2)
    totals["actual_hours"] = round(totals["actual_hours"], 2)

    return {
        "generated_on": today.isoformat(),
        "summary": totals,
        "assignees": dict(assignees),
    }