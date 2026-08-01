#!/usr/bin/env python3
"""
Phase 2 dataset exploration for the Lila Player Journey assignment.

Reads parquet files from player_data/ and prints summaries to the console.
Does NOT generate output files or preprocess data.
"""

from __future__ import annotations

import random
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

import pandas as pd
import pyarrow.parquet as pq

# ---------------------------------------------------------------------------
# Paths & README reference values (for validation in section 12)
# ---------------------------------------------------------------------------

PROJECT_ROOT = Path(__file__).resolve().parent.parent
PLAYER_DATA_DIR = PROJECT_ROOT / "player_data"

README_EXPECTATIONS = {
    "day_folder_count": 5,
    "files_per_day": {
        "February_10": 437,
        "February_11": 293,
        "February_12": 268,
        "February_13": 166,
        "February_14": 79,
    },
    "total_files": 1243,
    "approx_event_rows": 89_000,
    "unique_players": 339,
    "unique_matches": 796,
    "maps": {"AmbroseValley", "GrandRift", "Lockdown"},
    "event_types": {
        "Position",
        "BotPosition",
        "Kill",
        "Killed",
        "BotKill",
        "BotKilled",
        "KilledByStorm",
        "Loot",
    },
}

UUID_PATTERN = re.compile(
    r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$",
    re.IGNORECASE,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def print_section(title: str) -> None:
    """Print a formatted section header."""
    print()
    print("=" * 72)
    print(title)
    print("=" * 72)


def get_day_folders(data_dir: Path) -> list[Path]:
    """Return sorted day folders (February_* directories only)."""
    return sorted(
        path
        for path in data_dir.iterdir()
        if path.is_dir() and path.name.startswith("February_")
    )


def get_parquet_files(folder: Path) -> list[Path]:
    """Return parquet files in a day folder, excluding hidden/system files."""
    return sorted(
        path
        for path in folder.iterdir()
        if path.is_file() and not path.name.startswith(".")
    )


def parse_filename(filename: str) -> tuple[str, str]:
    """
    Parse {user_id}_{match_id}.nakama-0 into (user_id, match_id).

    match_id includes the .nakama-0 suffix to align with parquet contents.
    """
    stem = filename.removesuffix(".nakama-0")
    user_id, match_uuid = stem.split("_", 1)
    return user_id, f"{match_uuid}.nakama-0"


def is_bot_user_id(user_id: str) -> bool:
    """Bots have numeric user IDs; humans have UUID user IDs."""
    return not bool(UUID_PATTERN.match(user_id))


def read_parquet_safe(path: Path) -> pd.DataFrame | None:
    """Read a parquet file, returning None if the file is corrupted."""
    try:
        return pq.read_table(path).to_pandas()
    except Exception as exc:  # noqa: BLE001 — exploration script; log and continue
        print(f"  WARNING: Skipping corrupted file {path.name}: {exc}")
        return None


def decode_event_column(df: pd.DataFrame) -> pd.Series:
    """Decode the binary event column into UTF-8 strings."""
    return df["event"].apply(
        lambda value: value.decode("utf-8") if isinstance(value, bytes) else str(value)
    )


def format_bytes(num_bytes: int) -> str:
    """Format byte counts for human-readable output."""
    for unit in ("B", "KB", "MB", "GB"):
        if num_bytes < 1024 or unit == "GB":
            return f"{num_bytes:.2f} {unit}" if unit != "B" else f"{num_bytes} B"
        num_bytes /= 1024
    return f"{num_bytes:.2f} GB"


def warn_if_different(label: str, expected, actual) -> None:
    """Print a README mismatch warning when values differ."""
    if expected != actual:
        print(f"  WARNING: README mismatch — {label}")
        print(f"           Expected: {expected}")
        print(f"           Actual:   {actual}")


# ---------------------------------------------------------------------------
# Exploration steps
# ---------------------------------------------------------------------------


def explore_folder_structure(data_dir: Path) -> tuple[list[Path], dict[str, list[Path]]]:
    """Questions 1–3: day folders and file counts."""
    print_section("1–3. Folder Structure & File Counts")

    day_folders = get_day_folders(data_dir)
    print(f"Day folders found: {len(day_folders)}")

    files_by_day: dict[str, list[Path]] = {}
    total_files = 0

    for folder in day_folders:
        files = get_parquet_files(folder)
        files_by_day[folder.name] = files
        total_files += len(files)
        print(f"  {folder.name}: {len(files)} parquet files")

    print(f"\nTotal parquet files: {total_files}")
    return day_folders, files_by_day


def explore_single_file(sample_path: Path) -> pd.DataFrame | None:
    """Question 4: inspect one parquet file."""
    print_section("4. Sample Parquet File Inspection")
    print(f"File: {sample_path.relative_to(PROJECT_ROOT)}")

    df = read_parquet_safe(sample_path)
    if df is None:
        return None

    print(f"\nShape: {df.shape[0]} rows × {df.shape[1]} columns")
    print(f"\nColumn names: {list(df.columns)}")
    print("\nData types:")
    for column, dtype in df.dtypes.items():
        print(f"  {column}: {dtype}")

    print("\nFirst 5 rows:")
    print(df.head().to_string(index=False))
    return df


def explore_event_types(all_files: list[Path]) -> Counter:
    """Questions 5 & 10: unique event types and per-type counts."""
    print_section("5. Unique Event Types (decoded from bytes)")

    event_counter: Counter = Counter()
    unique_events: set[str] = set()

    for path in all_files:
        df = read_parquet_safe(path)
        if df is None:
            continue
        events = decode_event_column(df)
        event_counter.update(events)
        unique_events.update(events.unique())

    print(f"Unique event types ({len(unique_events)}):")
    for event_type in sorted(unique_events):
        print(f"  - {event_type}")

    print_section("10. Event Type Counts")
    for event_type, count in event_counter.most_common():
        print(f"  {event_type}: {count:,}")

    return event_counter


def explore_players_from_filenames(all_files: list[Path]) -> tuple[set[str], set[str], dict[str, list[Path]]]:
    """Questions 6–7: humans, bots, matches, and unique players from filenames."""
    print_section("6–7. Players & Matches (from filename convention)")

    human_user_ids: set[str] = set()
    bot_user_ids: set[str] = set()
    human_files = 0
    bot_files = 0
    match_to_files: dict[str, list[Path]] = defaultdict(list)

    for path in all_files:
        user_id, match_id = parse_filename(path.name)
        match_to_files[match_id].append(path)

        if is_bot_user_id(user_id):
            bot_user_ids.add(user_id)
            bot_files += 1
        else:
            human_user_ids.add(user_id)
            human_files += 1

    all_user_ids = human_user_ids | bot_user_ids

    print("Player journeys (one file = one player in one match):")
    print(f"  Human journey files: {human_files:,}")
    print(f"  Bot journey files:   {bot_files:,}")

    print("\nUnique user IDs:")
    print(f"  Human players: {len(human_user_ids):,}")
    print(f"  Bot players:   {len(bot_user_ids):,}")
    print(f"  Total unique:  {len(all_user_ids):,}")

    print("\nMatches:")
    print(f"  Total unique matches: {len(match_to_files):,}")

    return human_user_ids, bot_user_ids, match_to_files


def explore_random_match(match_to_files: dict[str, list[Path]]) -> None:
    """Question 8: inspect one random match."""
    print_section("8. Random Match Inspection")

    if not match_to_files:
        print("No matches available.")
        return

    match_id = random.choice(list(match_to_files))
    files = match_to_files[match_id]

    frames: list[pd.DataFrame] = []
    humans = 0
    bots = 0
    map_id: str | None = None

    for path in files:
        df = read_parquet_safe(path)
        if df is None:
            continue

        user_id, _ = parse_filename(path.name)
        if is_bot_user_id(user_id):
            bots += 1
        else:
            humans += 1

        if map_id is None and not df.empty:
            map_id = str(df["map_id"].iloc[0])

        frames.append(df)

    combined = pd.concat(frames, ignore_index=True) if frames else pd.DataFrame()

    print(f"Match ID:       {match_id}")
    print(f"Map:            {map_id or 'unknown'}")
    print(f"Players:        {len(files)} ({humans} humans, {bots} bots)")
    print(f"Total events:   {len(combined):,}")


def explore_timestamps(all_files: list[Path]) -> None:
    """Question 9: timestamp range and sort order within files."""
    print_section("9. Timestamp Inspection")

    earliest: pd.Timestamp | None = None
    latest: pd.Timestamp | None = None
    sorted_files = 0
    unsorted_files = 0
    unreadable_files = 0

    for path in all_files:
        df = read_parquet_safe(path)
        if df is None or df.empty:
            unreadable_files += 1
            continue

        ts = pd.to_datetime(df["ts"])
        file_min = ts.min()
        file_max = ts.max()

        earliest = file_min if earliest is None else min(earliest, file_min)
        latest = file_max if latest is None else max(latest, file_max)

        if ts.is_monotonic_increasing:
            sorted_files += 1
        else:
            unsorted_files += 1

    print(f"Earliest timestamp: {earliest}")
    print(f"Latest timestamp:   {latest}")
    print("\nSort order within each file (by ts column):")
    print(f"  Already sorted:     {sorted_files:,} files")
    print(f"  Not sorted:         {unsorted_files:,} files")
    if unreadable_files:
        print(f"  Unreadable/empty:   {unreadable_files:,} files")


def explore_map_distribution(all_files: list[Path]) -> Counter:
    """Question 11: event counts per map."""
    print_section("11. Map Distribution")

    map_counter: Counter = Counter()

    for path in all_files:
        df = read_parquet_safe(path)
        if df is None or df.empty:
            continue
        map_counter.update(df["map_id"].astype(str))

    for map_id, count in map_counter.most_common():
        print(f"  {map_id}: {count:,} events")

    return map_counter


def explore_missing_values(all_files: list[Path]) -> pd.Series:
    """Supplementary: missing value counts across the full dataset."""
    print_section("Missing Values (full dataset scan)")

    missing_totals: Counter = Counter()
    total_rows = 0

    for path in all_files:
        df = read_parquet_safe(path)
        if df is None:
            continue
        total_rows += len(df)
        missing_totals.update(df.isna().sum().to_dict())

    if total_rows == 0:
        print("No rows loaded.")
        return pd.Series(dtype=int)

    print(f"Total rows scanned: {total_rows:,}")
    has_missing = False
    for column, count in sorted(missing_totals.items()):
        if count:
            has_missing = True
            print(f"  {column}: {count:,} missing ({100 * count / total_rows:.4f}%)")

    if not has_missing:
        print("  No missing values found in any column.")

    return pd.Series(dict(missing_totals))


def compare_with_readme(
    *,
    day_folders: list[Path],
    files_by_day: dict[str, list[Path]],
    total_files: int,
    total_event_rows: int,
    human_user_ids: set[str],
    bot_user_ids: set[str],
    match_count: int,
    event_counter: Counter,
    map_counter: Counter,
) -> None:
    """Question 12: validate dataset against README claims."""
    print_section("12. README Validation")

    warnings_found = 0

    def check(label: str, expected, actual) -> None:
        nonlocal warnings_found
        if expected != actual:
            warnings_found += 1
            warn_if_different(label, expected, actual)

    check("day folder count", README_EXPECTATIONS["day_folder_count"], len(day_folders))

    for day_name, expected_count in README_EXPECTATIONS["files_per_day"].items():
        actual_count = len(files_by_day.get(day_name, []))
        check(f"files in {day_name}", expected_count, actual_count)

    check("total parquet files", README_EXPECTATIONS["total_files"], total_files)

    unique_players = len(human_user_ids | bot_user_ids)
    check("unique players", README_EXPECTATIONS["unique_players"], unique_players)
    check("unique matches", README_EXPECTATIONS["unique_matches"], match_count)

    readme_rows = README_EXPECTATIONS["approx_event_rows"]
    row_delta = abs(total_event_rows - readme_rows)
    if row_delta > readme_rows * 0.05:
        warnings_found += 1
        print("  WARNING: README mismatch — total event rows")
        print(f"           Expected (approx): ~{readme_rows:,}")
        print(f"           Actual:            {total_event_rows:,}")

    actual_maps = set(map_counter.keys())
    if actual_maps != README_EXPECTATIONS["maps"]:
        warnings_found += 1
        print("  WARNING: README mismatch — maps")
        print(f"           Expected: {sorted(README_EXPECTATIONS['maps'])}")
        print(f"           Actual:   {sorted(actual_maps)}")

    actual_events = set(event_counter.keys())
    if actual_events != README_EXPECTATIONS["event_types"]:
        warnings_found += 1
        print("  WARNING: README mismatch — event types")
        missing = README_EXPECTATIONS["event_types"] - actual_events
        extra = actual_events - README_EXPECTATIONS["event_types"]
        if missing:
            print(f"           Documented but not found: {sorted(missing)}")
        if extra:
            print(f"           Found but not documented: {sorted(extra)}")

    if warnings_found == 0:
        print("  All checked README assumptions match the dataset.")

    print(f"\nREADME validation complete ({warnings_found} warning(s)).")


def estimate_memory_usage(all_files: list[Path]) -> int:
    """
    Question 13: estimate in-memory footprint if all files were loaded into pandas.

    Files are read one at a time to avoid holding the full dataset in RAM.
    """
    print_section("13. Estimated In-Memory Size (pandas)")

    total_bytes = 0
    total_rows = 0
    unreadable = 0

    for path in all_files:
        df = read_parquet_safe(path)
        if df is None:
            unreadable += 1
            continue
        total_bytes += int(df.memory_usage(deep=True).sum())
        total_rows += len(df)

    print(f"Files scanned:        {len(all_files):,}")
    print(f"Unreadable files:     {unreadable:,}")
    print(f"Total rows:           {total_rows:,}")
    print(f"Estimated memory:     {format_bytes(total_bytes)}")
    print("  (Sum of per-file DataFrame.memory_usage(deep=True); actual peak may differ.)")

    return total_bytes


def collect_all_files(files_by_day: dict[str, list[Path]]) -> list[Path]:
    """Flatten day-indexed file lists into a single list."""
    all_files: list[Path] = []
    for files in files_by_day.values():
        all_files.extend(files)
    return all_files

# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------


def main() -> None:
    random.seed(42)

    print("Lila Player Journey — Dataset Exploration (Phase 2)")
    print(f"Data directory: {PLAYER_DATA_DIR}")

    if not PLAYER_DATA_DIR.exists():
        print(f"ERROR: player_data directory not found at {PLAYER_DATA_DIR}")
        sys.exit(1)

    day_folders, files_by_day = explore_folder_structure(PLAYER_DATA_DIR)
    all_files = collect_all_files(files_by_day)

    sample_path = all_files[0] if all_files else None
    if sample_path is None:
        print("ERROR: No parquet files found.")
        sys.exit(1)

    explore_single_file(sample_path)

    event_counter = explore_event_types(all_files)
    human_user_ids, bot_user_ids, match_to_files = explore_players_from_filenames(all_files)
    explore_random_match(match_to_files)
    explore_timestamps(all_files)
    map_counter = explore_map_distribution(all_files)
    explore_missing_values(all_files)

    total_event_rows = sum(event_counter.values())
    compare_with_readme(
        day_folders=day_folders,
        files_by_day=files_by_day,
        total_files=len(all_files),
        total_event_rows=total_event_rows,
        human_user_ids=human_user_ids,
        bot_user_ids=bot_user_ids,
        match_count=len(match_to_files),
        event_counter=event_counter,
        map_counter=map_counter,
    )

    estimate_memory_usage(all_files)

    print_section("Exploration Complete")
    print("Phase 2 finished. No files were written. Ready for Phase 3 planning.")


if __name__ == "__main__":
    main()
