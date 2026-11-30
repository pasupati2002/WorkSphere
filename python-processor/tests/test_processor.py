import csv
import json
from datetime import date
from pathlib import Path

from processor.csv_processor import stream_task_csv
from processor.metrics import calculate_productivity
from processor.models import TaskRecord
from processor.pipeline import process_task_csv


def make_task(**overrides):
    data = {
        "task_id": "T-001",
        "project_id": "P-001",
        "assignee_id": "U-001",
        "status": "completed",
        "priority": "high",
        "due_date": "2026-11-20",
        "completed_at": "2026-11-19",
        "estimated_hours": "4",
        "actual_hours": "5",
        "completion_percent": "100",
    }
    data.update(overrides)
    return data


def write_csv(path, rows):
    columns = [
        "task_id", "project_id", "assignee_id", "status",
        "priority", "due_date", "completed_at",
        "estimated_hours", "actual_hours", "completion_percent",
    ]
    with path.open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=columns)
        writer.writeheader()
        writer.writerows(rows)


def test_task_record_rejects_invalid_completion():
    import pytest
    from pydantic import ValidationError

    with pytest.raises(ValidationError):
        TaskRecord.model_validate(make_task(completion_percent="150"))


def test_csv_streaming_processes_multiple_chunks(tmp_path):
    source = tmp_path / "tasks.csv"
    write_csv(source, [make_task(task_id=f"T-{i}") for i in range(5)])

    chunks = list(stream_task_csv(source, chunk_size=2))

    assert [len(chunk) for chunk in chunks] == [2, 2, 1]
    assert sum(len(chunk) for chunk in chunks) == 5


def test_csv_streaming_skips_invalid_rows(tmp_path):
    source = tmp_path / "tasks.csv"
    write_csv(source, [
        make_task(task_id="VALID"),
        make_task(task_id="INVALID", completion_percent="150"),
    ])

    chunks = list(stream_task_csv(source, chunk_size=10))

    assert len(chunks) == 1
    assert len(chunks[0]) == 1
    assert chunks[0][0].task_id == "VALID"


def test_productivity_and_overdue_metrics():
    today = date(2026, 11, 28)
    completed = TaskRecord.model_validate(make_task())
    overdue = TaskRecord.model_validate(make_task(
        task_id="T-002",
        status="in_progress",
        due_date="2026-11-25",
        completed_at=None,
        completion_percent="50",
    ))

    result = calculate_productivity([completed, overdue], as_of=today)

    assert result["summary"]["total_tasks"] == 2
    assert result["summary"]["completed_tasks"] == 1
    assert result["summary"]["overdue_tasks"] == 1
    assert result["summary"]["completion_rate"] == 50.0
    assert result["assignees"]["U-001"]["total_tasks"] == 2


def test_pipeline_generates_csv_and_json_reports(tmp_path):
    source = tmp_path / "input.csv"
    output = tmp_path / "reports"

    write_csv(source, [
        make_task(task_id="T-001"),
        make_task(
            task_id="T-002",
            status="in_progress",
            due_date="2026-11-25",
            completed_at="",
            completion_percent="50",
        ),
    ])

    result = process_task_csv(
        source,
        output,
        chunk_size=1,
        as_of=date(2026, 11, 28),
    )

    assert result["report"]["summary"]["total_tasks"] == 2
    assert result["report"]["summary"]["overdue_tasks"] == 1
    assert result["report"]["summary"]["completed_tasks"] == 1
    assert result["report"]["summary"]["completion_rate"] == 50.0

    assert (output / "validated_tasks.csv").is_file()
    assert (output / "productivity_report.json").is_file()

    with (output / "productivity_report.json").open(encoding="utf-8") as file:
        saved_report = json.load(file)

    assert saved_report["summary"]["total_tasks"] == 2
def test_pipeline_records_rejected_rows(tmp_path):
    source = tmp_path / "input.csv"
    output = tmp_path / "reports"

    write_csv(source, [
        make_task(task_id="VALID-1"),
        make_task(task_id="INVALID-1", completion_percent="150"),
        make_task(task_id="VALID-2"),
    ])

    result = process_task_csv(source, output, chunk_size=1)

    assert result["report"]["summary"]["total_tasks"] == 2
    assert result["report"]["rejected_rows"] == 1
    assert Path(result["rejected_csv_path"]).is_file()

    with open(result["rejected_csv_path"], newline="", encoding="utf-8") as file:
        rejected = list(csv.DictReader(file))

    assert len(rejected) == 1
    assert rejected[0]["row_number"] == "3"
    assert json.loads(rejected[0]["raw_data"])["task_id"] == "INVALID-1"
    assert "completion_percent" in rejected[0]["errors"]
