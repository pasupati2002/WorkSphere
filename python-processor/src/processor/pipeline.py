import csv
import json
from datetime import date
from pathlib import Path

from processor.csv_processor import stream_task_csv
from processor.metrics import calculate_productivity
from processor.reports import export_json
from processor.models import TaskRecord


def process_task_csv(
    input_path: str | Path,
    output_directory: str | Path,
    chunk_size: int = 5000,
    as_of: date | None = None,
) -> dict:
    output = Path(output_directory)
    output.mkdir(parents=True, exist_ok=True)

    csv_path = output / "validated_tasks.csv"
    json_path = output / "productivity_report.json"
    rejected_csv_path = output / "rejected_tasks.csv"

    today = as_of or date.today()

    summary = {
        "total_tasks": 0,
        "completed_tasks": 0,
        "overdue_tasks": 0,
        "estimated_hours": 0.0,
        "actual_hours": 0.0,
    }
    assignees = {}
    rejected_count = 0

    columns = list(TaskRecord.model_fields.keys())
    rejected_columns = ["row_number", "raw_data", "errors"]

    with (
        csv_path.open("w", newline="", encoding="utf-8") as valid_file,
        rejected_csv_path.open("w", newline="", encoding="utf-8") as rejected_file,
    ):
        writer = csv.DictWriter(valid_file, fieldnames=columns)
        writer.writeheader()

        rejected_writer = csv.DictWriter(
            rejected_file,
            fieldnames=rejected_columns,
        )
        rejected_writer.writeheader()

        for chunk in stream_task_csv(
            input_path,
            chunk_size,
            rejected_rows := [],
        ):
            metrics = calculate_productivity(chunk, today)

            for key in summary:
                summary[key] += metrics["summary"][key]

            for assignee_id, person in metrics["assignees"].items():
                target = assignees.setdefault(
                    assignee_id,
                    {
                        "total_tasks": 0,
                        "completed_tasks": 0,
                        "overdue_tasks": 0,
                        "estimated_hours": 0.0,
                        "actual_hours": 0.0,
                    },
                )
                for key in target:
                    target[key] += person[key]

            for record in chunk:
                writer.writerow(record.model_dump(mode="json"))

            for rejected in rejected_rows:
                rejected_writer.writerow({
                    "row_number": rejected["row_number"],
                    "raw_data": json.dumps(
                        rejected["raw_data"],
                        ensure_ascii=False,
                    ),
                    "errors": rejected["errors"],
                })

            rejected_count += len(rejected_rows)
            rejected_rows.clear()

    total = summary["total_tasks"]
    summary["completion_rate"] = (
        round(summary["completed_tasks"] / total * 100, 2)
        if total else 0.0
    )

    for person in assignees.values():
        count = person["total_tasks"]
        person["completion_rate"] = (
            round(person["completed_tasks"] / count * 100, 2)
            if count else 0.0
        )
        person["estimated_hours"] = round(person["estimated_hours"], 2)
        person["actual_hours"] = round(person["actual_hours"], 2)

    summary["estimated_hours"] = round(summary["estimated_hours"], 2)
    summary["actual_hours"] = round(summary["actual_hours"], 2)

    report = {
        "generated_on": today.isoformat(),
        "summary": summary,
        "assignees": assignees,
        "rejected_rows": rejected_count,
    }

    export_json(report, json_path)

    return {
        "report": report,
        "csv_path": str(csv_path),
        "json_path": str(json_path),
        "rejected_csv_path": str(rejected_csv_path),
    }
