from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class TaskRecord(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    task_id: str = Field(min_length=1, max_length=100)
    project_id: str = Field(min_length=1, max_length=100)
    assignee_id: str | None = Field(default=None, max_length=100)
    status: Literal["todo", "in_progress", "review", "completed"]
    priority: Literal["low", "medium", "high", "urgent"]
    due_date: date | None = None
    completed_at: date | None = None
    estimated_hours: float = Field(default=0, ge=0)
    actual_hours: float = Field(default=0, ge=0)
    completion_percent: float = Field(default=0, ge=0, le=100)