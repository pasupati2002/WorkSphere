import argparse
import json
from pathlib import Path

from processor.pipeline import process_task_csv


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Process a WorkSphere task CSV file."
    )
    parser.add_argument("--input", required=True, help="Input task CSV path")
    parser.add_argument(
        "--output",
        required=True,
        help="Directory where generated reports will be saved",
    )
    parser.add_argument(
        "--chunk-size",
        type=int,
        default=5000,
        help="Number of records processed per chunk",
    )
    args = parser.parse_args()

    if args.chunk_size < 1:
        parser.error("--chunk-size must be greater than zero")

    result = process_task_csv(
        input_path=Path(args.input),
        output_directory=Path(args.output),
        chunk_size=args.chunk_size,
    )

    print(json.dumps(result["report"], indent=2))


if __name__ == "__main__":
    main()
