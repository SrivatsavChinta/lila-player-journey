#!/usr/bin/env python3
"""
Temporary experiment: are parquet ts values Unix seconds mislabeled as timestamp[ms]?

Read-only. Does not modify preprocessing outputs or frontend code.
"""

from __future__ import annotations

from datetime import UTC, datetime
from pathlib import Path

import pyarrow as pa
import pyarrow.parquet as pq

PROJECT_ROOT = Path(__file__).resolve().parent.parent
PLAYER_DATA_DIR = PROJECT_ROOT / "player_data"
MATCH_ID = "fbbc5d02-dd79-42fb-bba5-d768023891c8.nakama-0"
MATCH_UUID = MATCH_ID.replace(".nakama-0", "")
MOVEMENT = {"Position", "BotPosition"}


def discover_match_files() -> list[Path]:
    files: list[Path] = []
    for folder in sorted(PLAYER_DATA_DIR.iterdir()):
        if folder.is_dir() and folder.name.startswith("February_"):
            for path in sorted(folder.iterdir()):
                if path.is_file() and MATCH_UUID in path.name and path.name.endswith(".nakama-0"):
                    files.append(path)
    return files


def decode_event(value) -> str:
    return value.decode("utf-8") if isinstance(value, bytes) else str(value)


def raw_integers_from_column(column: pa.ChunkedArray) -> list[int]:
    """Extract underlying int64 values without pandas datetime conversion."""
    values: list[int] = []
    for chunk in column.chunks:
        arr = chunk.cast(pa.int64())
        values.extend(int(v) for v in arr.to_pylist())
    return values


def fmt_dt_from_ms(value_ms: int) -> str:
    return datetime.fromtimestamp(value_ms / 1000, tz=UTC).isoformat()


def fmt_dt_from_s(value_s: int) -> str:
    return datetime.fromtimestamp(value_s, tz=UTC).isoformat()


def print_cadence(label: str, raw_values: list[int], unit: str) -> None:
    print(f"\n{label} — consecutive diffs ({unit}):")
    for index in range(min(19, len(raw_values) - 1)):
        diff = raw_values[index + 1] - raw_values[index]
        print(f"  Event {index + 1} -> Event {index + 2} = {diff} {unit}")


def main() -> None:
    files = discover_match_files()
    if not files:
        raise SystemExit(f"No parquet files found for match {MATCH_ID}")

    print("=" * 80)
    print("TIMESTAMP SECONDS EXPERIMENT")
    print("=" * 80)
    print(f"\nMatch: {MATCH_ID}")
    print(f"Parquet files found: {len(files)}")
    for path in files:
        print(f"  {path.relative_to(PROJECT_ROOT)}")

    sample_path = files[0]
    table = pq.read_table(sample_path)
    schema = pq.read_schema(sample_path)

    print("\n" + "-" * 80)
    print("1. Schema and raw integer values")
    print("-" * 80)
    print(f"\nSample file: {sample_path.name}")
    for field in schema:
        if field.name == "ts":
            print(f"  Column 'ts' logical type: {field.type}")

    ts_column = table.column("ts")
    raw_ts = raw_integers_from_column(ts_column)

    print(f"\nTotal rows in sample file: {len(raw_ts)}")
    print(f"Raw integer count: {len(raw_ts)}")
    print("\nFirst 10 raw integer timestamp values:")
    for index, value in enumerate(raw_ts[:10], start=1):
        print(f"  [{index}] {value}")

    print("\nLast 10 raw integer timestamp values:")
    for index, value in enumerate(raw_ts[-10:], start=len(raw_ts) - 9):
        print(f"  [{index}] {value}")

    first_raw = raw_ts[0]
    last_raw = raw_ts[-1]
    span_raw = last_raw - first_raw

    print("\n" + "-" * 80)
    print("2. Interpretation comparison (single sample file)")
    print("-" * 80)

    print("\nInterpretation A — raw integers are MILLISECONDS since Unix epoch")
    print(f"  First datetime: {fmt_dt_from_ms(first_raw)}")
    print(f"  Last datetime:  {fmt_dt_from_ms(last_raw)}")
    print(f"  Duration:       {span_raw} ms ({span_raw / 1000:.3f} s)")

    print("\nInterpretation B — raw integers are SECONDS since Unix epoch")
    print(f"  First datetime: {fmt_dt_from_s(first_raw)}")
    print(f"  Last datetime:  {fmt_dt_from_s(last_raw)}")
    print(f"  Duration:       {span_raw} s ({span_raw / 60:.2f} min)")

    # Pick one player with enough movement events for cadence analysis
    cadence_path = max(files, key=lambda path: pq.read_metadata(path).num_rows)
    cadence_table = pq.read_table(cadence_path, columns=["ts", "event"])
    cadence_raw = raw_integers_from_column(cadence_table.column("ts"))
    cadence_events = [decode_event(v) for v in cadence_table.column("event").to_pylist()]

    movement_indices = [i for i, event in enumerate(cadence_events) if event in MOVEMENT][:20]
    movement_raw = [cadence_raw[i] for i in movement_indices]

    print("\n" + "-" * 80)
    print("3. Event cadence (first 20 movement events, one player)")
    print("-" * 80)
    print(f"\nCadence file: {cadence_path.name}")
    print(f"Movement events selected: {len(movement_raw)}")

    print_cadence("Interpretation A (ms epoch)", movement_raw, "ms")
    print_cadence("Interpretation B (seconds epoch)", movement_raw, "s")

    # Cross-player match-level duration under both interpretations
    print("\n" + "-" * 80)
    print("4. Match-level duration (all players combined)")
    print("-" * 80)

    all_raw: list[int] = []
    for path in files:
        column = pq.read_table(path, columns=["ts"]).column("ts")
        all_raw.extend(raw_integers_from_column(column))

    match_first = min(all_raw)
    match_last = max(all_raw)
    match_span = match_last - match_first

    print(f"\nCombined rows across {len(files)} files: {len(all_raw)}")
    print("\nInterpretation A (ms):")
    print(f"  First: {fmt_dt_from_ms(match_first)}")
    print(f"  Last:  {fmt_dt_from_ms(match_last)}")
    print(f"  Duration: {match_span} ms ({match_span / 1000:.3f} s)")

    print("\nInterpretation B (seconds):")
    print(f"  First: {fmt_dt_from_s(match_first)}")
    print(f"  Last:  {fmt_dt_from_s(match_last)}")
    print(f"  Duration: {match_span} s ({match_span / 60:.2f} min)")

    # Summary stats for cadence
    if len(movement_raw) >= 2:
        diffs = [movement_raw[i + 1] - movement_raw[i] for i in range(len(movement_raw) - 1)]
        print("\n" + "-" * 80)
        print("5. Cadence summary")
        print("-" * 80)
        print(f"  Diff min: {min(diffs)}, max: {max(diffs)}, mean: {sum(diffs)/len(diffs):.2f}")
        print("  (Same numeric diffs under A and B — only the unit label changes.)")


if __name__ == "__main__":
    main()
