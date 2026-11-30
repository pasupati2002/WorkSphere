# WorkSphere Python Processor

Processes task CSV files in chunks, validates task records, calculates productivity and overdue-task metrics, and generates CSV and JSON reports.

## Requirements

- Python 3.12+
- Dependencies listed in requirements.txt

## Setup

From the WorkSphere root:

1. cd python-processor
2. python -m venv .venv
3. .\.venv\Scripts\Activate.ps1
4. python -m pip install -r requirements.txt

## Run tests

From the frontend directory:

    $processorRoot = (Resolve-Path ..\python-processor).Path
    $env:PYTHONPATH = Join-Path $processorRoot "src"
    python -m pytest (Join-Path $processorRoot "tests") -v -p no:cacheprovider

## Generated reports

- validated_tasks.csv: validated task records.
- productivity_report.json: overall and per-assignee metrics, including rejected-row count.
- rejected_tasks.csv: rejected row number, original row data, and validation error details.

Invalid rows are recorded separately and are not included in productivity metrics.

## Verified tests

- 6 automated tests passed.
- Includes multi-chunk processing, validation, productivity metrics, and rejected-row reporting.

## Benchmark evidence

- Input: 100,000 records
- Chunk size: 5,000
- Processed: 100,000 records
- Elapsed time: 9.981 seconds
- Throughput: 10,019.07 records/second
- Peak Python-tracked memory: 14.88 MB

Peak Python-tracked memory excludes native allocations and is not total process memory.

## Current limitations

- Not yet connected to the WorkSphere Node API or FastAPI analytics service.
- Benchmark results depend on hardware and data.
