import argparse
import csv
import json
import tempfile
import time
import tracemalloc
from pathlib import Path

from processor.pipeline import process_task_csv


def generate_csv(path: Path, rows: int) -> None:
    columns = [
        "task_id", "project_id", "assignee_id", "status",
        "priority", "due_date", "completed_at",
        "estimated_hours", "actual_hours", "completion_percent",
    ]

    with path.open("w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)
        writer.writerow(columns)

        for index in range(rows):
            completed = index % 3 == 0
            writer.writerow([
                f"T-{index}",
                f"P-{index % 100}",
                f"U-{index % 50}",
                "completed" if completed else "in_progress",
                "medium",
                "2026-11-20",
                "2026-11-19" if completed else "",
                4,
                5,
                100 if completed else 50,
            ])


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--rows", type=int, default=100_000)
    parser.add_argument("--chunk-size", type=int, default=5_000)
    args = parser.parse_args()

    if args.rows < 1 or args.chunk_size < 1:
        parser.error("--rows and --chunk-size must be positive")

    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        source = root / "benchmark_tasks.csv"
        output = root / "reports"

        generate_csv(source, args.rows)

        tracemalloc.start()
        started = time.perf_counter()

        result = process_task_csv(
            source,
            output,
            chunk_size=args.chunk_size,
        )

        elapsed = time.perf_counter() - started
        _, peak_memory = tracemalloc.get_traced_memory()
        tracemalloc.stop()

        report = {
            "input_rows": args.rows,
            "processed_rows": result["report"]["summary"]["total_tasks"],
            "chunk_size": args.chunk_size,
            "elapsed_seconds": round(elapsed, 3),
            "rows_per_second": round(args.rows / elapsed, 2),
            "peak_python_memory_mb": round(peak_memory / (1024 * 1024), 2),
            "note": "Peak Python-tracked memory; excludes native allocations."
        }

        print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()