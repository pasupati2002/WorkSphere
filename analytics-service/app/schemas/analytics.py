from datetime import date
from pydantic import BaseModel, ConfigDict, Field


class AnalyticsBase(BaseModel):
    model_config = ConfigDict(extra="forbid")


class ProjectHealth(AnalyticsBase):
    project_id: str = Field(min_length=1)
    total_tasks: int = Field(ge=0)
    completed_tasks: int = Field(ge=0)
    overdue_tasks: int = Field(ge=0)
    completion_rate: float = Field(ge=0, le=100)
    health_status: str


class AssigneeWorkload(AnalyticsBase):
    assignee_id: str = Field(min_length=1)
    assigned_tasks: int = Field(ge=0)
    completed_tasks: int = Field(ge=0)
    overdue_tasks: int = Field(ge=0)
    estimated_hours: float = Field(ge=0)
    actual_hours: float = Field(ge=0)


class CycleTimeAnalytics(AnalyticsBase):
    project_id: str = Field(min_length=1)
    completed_tasks: int = Field(ge=0)
    average_cycle_time_days: float = Field(ge=0)


class DeliveryAnalytics(AnalyticsBase):
    project_id: str = Field(min_length=1)
    report_date: date
    total_tasks: int = Field(ge=0)
    completed_tasks: int = Field(ge=0)
    overdue_tasks: int = Field(ge=0)
    completion_rate: float = Field(ge=0, le=100)
    on_time_completion_rate: float = Field(ge=0, le=100)
