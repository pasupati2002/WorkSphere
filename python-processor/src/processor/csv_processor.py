from collections.abc import Iterator
from pathlib import Path

import pandas as pd
from pydantic import ValidationError

from processor.models import TaskRecord


REQUIRED_COLUMNS = {
    "task_id",
    "project_id",
    "assignee_id",
    "status",
    "priority",
    "due_date",
    "completed_at",
    "estimated_hours",
    "actual_hours",
    "completion_percent",
}


def stream_task_csv(
    file_path: str | Path,
    chunk_size: int = 5000,
    rejected_rows: list[dict] | None = None,
) -> Iterator[list[TaskRecord]]:
    if chunk_size < 1:
        raise ValueError("chunk_size must be greater than zero")

    row_number = 2

    for frame in pd.read_csv(
        file_path,
        chunksize=chunk_size,
        dtype=str,
        keep_default_na=False,
    ):
        missing = REQUIRED_COLUMNS - set(frame.columns)
        if missing:
            raise ValueError(
                f"CSV is missing required columns: {sorted(missing)}"
            )

        records: list[TaskRecord] = []

        for row in frame.to_dict(orient="records"):
            current_row_number = row_number
            row_number += 1

            normalized = {
                key: value if value != "" else None
                for key, value in row.items()
            }

            try:
                records.append(TaskRecord.model_validate(normalized))
            except ValidationError as exc:
                if rejected_rows is not None:
                    errors = "; ".join(
                        f"{'.'.join(str(part) for part in error['loc'])}: {error['msg']}"
                        for error in exc.errors()
                    )
                    rejected_rows.append({
                        "row_number": current_row_number,
                        "raw_data": row,
                        "errors": errors,
                    })

        yield records
