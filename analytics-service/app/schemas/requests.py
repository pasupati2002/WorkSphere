from datetime import date
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class TaskInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    task_id: str = Field(min_length=1, max_length=100)
    organization_id: UUID
    project_id: str = Field(min_length=1, max_length=100)
    assignee_id: str | None = Field(default=None, max_length=100)
    status: Literal["todo", "in_progress", "review", "completed"]
    due_date: date | None = None
    started_at: date | None = None
    completed_at: date | None = None
    estimated_hours: float = Field(default=0, ge=0)
    actual_hours: float = Field(default=0, ge=0)
    completion_percent: float = Field(default=0, ge=0, le=100)


class ProjectAnalyticsRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    organization_id: UUID
    project_id: str = Field(min_length=1, max_length=100)
    tasks: list[TaskInput] = Field(max_length=10000)

    @model_validator(mode="after")
    def validate_task_scope(self):
        for task in self.tasks:
            if task.organization_id != self.organization_id:
                raise ValueError("Task organization does not match request organization")
            if task.project_id != self.project_id:
                raise ValueError("Task project does not match request project")
        return self


class WorkloadAnalyticsRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    organization_id: UUID
    tasks: list[TaskInput] = Field(max_length=10000)

    @model_validator(mode="after")
    def validate_task_scope(self):
        for task in self.tasks:
            if task.organization_id != self.organization_id:
                raise ValueError("Task organization does not match request organization")
        return self
