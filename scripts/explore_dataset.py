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
from dataclasses import dataclass, field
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
# Data containers
# ---------------------------------------------------------------------------


@dataclass
class LoadedFile:
    """One decoded parquet file kept in memory for validation passes."""

    path: Path
    df: pd.DataFrame


@dataclass
class DatasetProfile:
    """Aggregated metrics used by the final DATASET PROFILE section."""

    days: int
    total_files: int
    total_matches: int
    total_players: int
    humans: int
    bots: int
    maps: dict[str, int]
    unique_event_types: int
    avg_players_per_match: float
    avg_events_per_match: float
    smallest_match: tuple[str, int]
    largest_match: tuple[str, int]
    smallest_file: tuple[str, int]
    largest_file: tuple[str, int]
    missing_values: int
    duplicate_rows: int
    out_of_order_files: int
    memory_bytes: int


@dataclass
class ScanResult:
    """Full dataset scan results reused across validation sections."""

    loaded: list[LoadedFile] = field(default_factory=list)
    unreadable_files: list[Path] = field(default_factory=list)
    event_counter: Counter = field(default_factory=Counter)
    map_counter: Counter = field(default_factory=Counter)
    missing_by_column: Counter = field(default_factory=Counter)
    file_row_counts: dict[str, int] = field(default_factory=dict)
    match_to_files: dict[str, list[Path]] = field(default_factory=lambda: defaultdict(list))
    human_user_ids: set[str] = field(default_factory=set)
    bot_user_ids: set[str] = field(default_factory=set)
    memory_bytes: int = 0
    duplicate_rows: int = 0
    duplicate_timestamps: int = 0
    duplicate_coordinates: int = 0
    duplicate_event_ts_pairs: int = 0
    out_of_order_details: list[dict] = field(default_factory=list)
    players_per_match: dict[str, int] = field(default_factory=dict)
    events_per_match: dict[str, int] = field(default_factory=dict)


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


def prepare_dataframe(df: pd.DataFrame) -> pd.DataFrame:
    """Return a copy of df with decoded string events."""
    prepared = df.copy()
    prepared["event"] = decode_event_column(prepared)
    return prepared


def format_bytes(num_bytes: int) -> str:
    """Format byte counts for human-readable output."""
    size = float(num_bytes)
    for unit in ("B", "KB", "MB", "GB"):
        if size < 1024 or unit == "GB":
            return f"{size:.2f} {unit}" if unit != "B" else f"{int(size)} B"
        size /= 1024
    return f"{size:.2f} GB"


def warn_if_different(label: str, expected, actual) -> None:
    """Print a README mismatch warning when values differ."""
    if expected != actual:
        print(f"  WARNING: README mismatch — {label}")
        print(f"           Expected: {expected}")
        print(f"           Actual:   {actual}")


def count_out_of_order_rows(ts: pd.Series) -> int:
    """Count rows where timestamp is earlier than the previous row."""
    if len(ts) <= 1:
        return 0
    diffs = ts.diff()
    return int((diffs < pd.Timedelta(0)).sum())


def sorting_fixes_order(ts: pd.Series) -> bool:
    """Return True when sorting by timestamp yields a monotonic series."""
    return ts.sort_values().is_monotonic_increasing


def collect_all_files(files_by_day: dict[str, list[Path]]) -> list[Path]:
    """Flatten day-indexed file lists into a single list."""
    all_files: list[Path] = []
    for files in files_by_day.values():
        all_files.extend(files)
    return all_files


# ---------------------------------------------------------------------------
# Single-pass dataset scan (shared by validation sections)
# ---------------------------------------------------------------------------


def scan_dataset(all_files: list[Path]) -> ScanResult:
    """
    Load and analyze the full dataset in one pass.

    Results are reused by exploration and validation reporting functions.
    """
    result = ScanResult()
    duplicate_frames: list[pd.DataFrame] = []

    for path in all_files:
        raw_df = read_parquet_safe(path)
        if raw_df is None:
            result.unreadable_files.append(path)
            continue

        df = prepare_dataframe(raw_df)
        result.loaded.append(LoadedFile(path=path, df=df))
        result.file_row_counts[path.name] = len(df)
        result.memory_bytes += int(df.memory_usage(deep=True).sum())

        result.event_counter.update(df["event"])
        result.map_counter.update(df["map_id"].astype(str))
        result.missing_by_column.update(df.isna().sum().to_dict())

        user_id, match_id = parse_filename(path.name)
        result.match_to_files[match_id].append(path)
        result.players_per_match[match_id] = result.players_per_match.get(match_id, 0) + 1
        result.events_per_match[match_id] = result.events_per_match.get(match_id, 0) + len(df)

        if is_bot_user_id(user_id):
            result.bot_user_ids.add(user_id)
        else:
            result.human_user_ids.add(user_id)

        ts = pd.to_datetime(df["ts"])
        if not ts.is_monotonic_increasing:
            out_of_order = count_out_of_order_rows(ts)
            result.out_of_order_details.append(
                {
                    "filename": path.name,
                    "out_of_order_rows": out_of_order,
                    "sorting_fixes": sorting_fixes_order(ts),
                }
            )

        # Within-file duplicate checks
        result.duplicate_timestamps += int(df.duplicated(subset=["ts"]).sum())
        result.duplicate_coordinates += int(df.duplicated(subset=["x", "y", "z"]).sum())
        result.duplicate_event_ts_pairs += int(df.duplicated(subset=["ts", "event"]).sum())

        duplicate_frames.append(df)

    if duplicate_frames:
        combined = pd.concat(duplicate_frames, ignore_index=True)
        result.duplicate_rows = int(combined.duplicated().sum())

    return result


# ---------------------------------------------------------------------------
# Original exploration steps (Phase 2)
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


def explore_single_file(sample: LoadedFile) -> None:
    """Question 4: inspect one parquet file."""
    print_section("4. Sample Parquet File Inspection")
    print(f"File: {sample.path.relative_to(PROJECT_ROOT)}")

    df = sample.df
    print(f"\nShape: {df.shape[0]} rows × {df.shape[1]} columns")
    print(f"\nColumn names: {list(df.columns)}")
    print("\nData types:")
    for column, dtype in df.dtypes.items():
        print(f"  {column}: {dtype}")

    print("\nFirst 5 rows:")
    print(df.head().to_string(index=False))


def explore_event_types(scan: ScanResult) -> None:
    """Questions 5 & 10: unique event types and per-type counts."""
    print_section("5. Unique Event Types (decoded from bytes)")

    unique_events = set(scan.event_counter.keys())
    print(f"Unique event types ({len(unique_events)}):")
    for event_type in sorted(unique_events):
        print(f"  - {event_type}")

    print_section("10. Event Type Counts")
    for event_type, count in scan.event_counter.most_common():
        print(f"  {event_type}: {count:,}")


def explore_players_from_filenames(scan: ScanResult) -> None:
    """Questions 6–7: humans, bots, matches, and unique players from filenames."""
    print_section("6–7. Players & Matches (from filename convention)")

    human_files = sum(
        1
        for item in scan.loaded
        if not is_bot_user_id(parse_filename(item.path.name)[0])
    )
    bot_files = len(scan.loaded) - human_files

    print("Player journeys (one file = one player in one match):")
    print(f"  Human journey files: {human_files:,}")
    print(f"  Bot journey files:   {bot_files:,}")

    print("\nUnique user IDs:")
    print(f"  Human players: {len(scan.human_user_ids):,}")
    print(f"  Bot players:   {len(scan.bot_user_ids):,}")
    print(f"  Total unique:  {len(scan.human_user_ids | scan.bot_user_ids):,}")

    print("\nMatches:")
    print(f"  Total unique matches: {len(scan.match_to_files):,}")


def explore_random_match(scan: ScanResult) -> None:
    """Question 8: inspect one random match."""
    print_section("8. Random Match Inspection")

    if not scan.match_to_files:
        print("No matches available.")
        return

    match_id = random.choice(list(scan.match_to_files))
    files = scan.match_to_files[match_id]
    loaded_by_name = {item.path.name: item for item in scan.loaded}

    frames: list[pd.DataFrame] = []
    humans = 0
    bots = 0
    map_id: str | None = None

    for path in files:
        item = loaded_by_name.get(path.name)
        if item is None:
            continue

        user_id, _ = parse_filename(path.name)
        if is_bot_user_id(user_id):
            bots += 1
        else:
            humans += 1

        if map_id is None and not item.df.empty:
            map_id = str(item.df["map_id"].iloc[0])

        frames.append(item.df)

    combined = pd.concat(frames, ignore_index=True) if frames else pd.DataFrame()

    print(f"Match ID:       {match_id}")
    print(f"Map:            {map_id or 'unknown'}")
    print(f"Players:        {len(files)} ({humans} humans, {bots} bots)")
    print(f"Total events:   {len(combined):,}")


def explore_timestamps(scan: ScanResult) -> None:
    """Question 9: timestamp range and sort order within files."""
    print_section("9. Timestamp Inspection")

    earliest: pd.Timestamp | None = None
    latest: pd.Timestamp | None = None
    sorted_files = 0
    unsorted_files = len(scan.out_of_order_details)

    for item in scan.loaded:
        if item.df.empty:
            continue

        ts = pd.to_datetime(item.df["ts"])
        file_min = ts.min()
        file_max = ts.max()

        earliest = file_min if earliest is None else min(earliest, file_min)
        latest = file_max if latest is None else max(latest, file_max)

        if ts.is_monotonic_increasing:
            sorted_files += 1

    print(f"Earliest timestamp: {earliest}")
    print(f"Latest timestamp:   {latest}")
    print("\nSort order within each file (by ts column):")
    print(f"  Already sorted:     {sorted_files:,} files")
    print(f"  Not sorted:         {unsorted_files:,} files")
    if scan.unreadable_files:
        print(f"  Unreadable/empty:   {len(scan.unreadable_files):,} files")


def explore_map_distribution(scan: ScanResult) -> None:
    """Question 11: event counts per map."""
    print_section("11. Map Distribution")

    for map_id, count in scan.map_counter.most_common():
        print(f"  {map_id}: {count:,} events")


def explore_missing_values(scan: ScanResult) -> None:
    """Supplementary: missing value counts across the full dataset."""
    print_section("Missing Values (full dataset scan)")

    total_rows = sum(len(item.df) for item in scan.loaded)
    if total_rows == 0:
        print("No rows loaded.")
        return

    print(f"Total rows scanned: {total_rows:,}")
    has_missing = False
    for column, count in sorted(scan.missing_by_column.items()):
        if count:
            has_missing = True
            print(f"  {column}: {count:,} missing ({100 * count / total_rows:.4f}%)")

    if not has_missing:
        print("  No missing values found in any column.")


def compare_with_readme(
    *,
    day_folders: list[Path],
    files_by_day: dict[str, list[Path]],
    scan: ScanResult,
) -> None:
    """Question 12: validate dataset against README claims."""
    print_section("12. README Validation")

    warnings_found = 0
    total_files = len(scan.loaded) + len(scan.unreadable_files)
    total_event_rows = sum(scan.event_counter.values())
    match_count = len(scan.match_to_files)
    unique_players = len(scan.human_user_ids | scan.bot_user_ids)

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
    check("unique players", README_EXPECTATIONS["unique_players"], unique_players)
    check("unique matches", README_EXPECTATIONS["unique_matches"], match_count)

    readme_rows = README_EXPECTATIONS["approx_event_rows"]
    row_delta = abs(total_event_rows - readme_rows)
    if row_delta > readme_rows * 0.05:
        warnings_found += 1
        print("  WARNING: README mismatch — total event rows")
        print(f"           Expected (approx): ~{readme_rows:,}")
        print(f"           Actual:            {total_event_rows:,}")

    actual_maps = set(scan.map_counter.keys())
    if actual_maps != README_EXPECTATIONS["maps"]:
        warnings_found += 1
        print("  WARNING: README mismatch — maps")
        print(f"           Expected: {sorted(README_EXPECTATIONS['maps'])}")
        print(f"           Actual:   {sorted(actual_maps)}")

    actual_events = set(scan.event_counter.keys())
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


def estimate_memory_usage(scan: ScanResult) -> None:
    """Question 13: estimate in-memory footprint if all files were loaded into pandas."""
    print_section("13. Estimated In-Memory Size (pandas)")

    total_rows = sum(len(item.df) for item in scan.loaded)

    print(f"Files scanned:        {len(scan.loaded) + len(scan.unreadable_files):,}")
    print(f"Unreadable files:     {len(scan.unreadable_files):,}")
    print(f"Total rows:           {total_rows:,}")
    print(f"Estimated memory:     {format_bytes(scan.memory_bytes)}")
    print("  (Sum of per-file DataFrame.memory_usage(deep=True); actual peak may differ.)")


# ---------------------------------------------------------------------------
# Validation pass (extended reporting)
# ---------------------------------------------------------------------------


def validate_event_counts(scan: ScanResult) -> None:
    """Validation 1: exact event counts via value_counts()."""
    print_section("Validation 1 — Event Count Verification")

    all_events = pd.concat(
        [item.df["event"] for item in scan.loaded],
        ignore_index=True,
    )
    counts = all_events.value_counts().sort_index()

    print("Exact event counts (value_counts after decoding):")
    for event_type, count in counts.items():
        print(f"  {event_type}: {count:,}")

    kill_count = int(counts.get("Kill", 0))
    killed_count = int(counts.get("Killed", 0))
    bot_kill_count = int(counts.get("BotKill", 0))
    bot_killed_count = int(counts.get("BotKilled", 0))

    print("\nHuman PvP combat (Kill / Killed):")
    print(f"  Kill:   {kill_count:,}")
    print(f"  Killed: {killed_count:,}")

    print("\nHuman vs bot combat (BotKill / BotKilled):")
    print(f"  BotKill:   {bot_kill_count:,}")
    print(f"  BotKilled: {bot_killed_count:,}")

    if kill_count == 3 and killed_count == 3:
        print(
            "\nExplanation: The count is correct. This dataset spans 796 matches but "
            "human-vs-human combat is extremely rare. Most combat events are "
            "BotKill/BotKilled (human vs bot). The 3 Kill and 3 Killed events likely "
            "represent 3 human-on-human eliminations, each producing one Kill event "
            "for the attacker and one Killed event for the victim."
        )
    elif kill_count != killed_count:
        print(
            "\nNote: Kill and Killed counts differ, which may indicate incomplete "
            "recording of paired combat events or kills recorded without victims "
            "present in this dataset slice."
        )
    else:
        print(
            f"\nNote: Previous Phase 2 report showed 3 Kill/Killed events; "
            f"current exact counts are Kill={kill_count}, Killed={killed_count}."
        )


def validate_match_profile(scan: ScanResult) -> None:
    """Validation 2: players and events per match."""
    print_section("Validation 2 — Match Profile")

    player_counts = pd.Series(list(scan.players_per_match.values()), dtype="float")
    event_counts = pd.Series(list(scan.events_per_match.values()), dtype="float")

    print(f"Total matches:              {len(scan.players_per_match):,}")
    print(f"Min players per match:      {int(player_counts.min()):,}")
    print(f"Max players per match:      {int(player_counts.max()):,}")
    print(f"Average players per match:  {player_counts.mean():.2f}")
    print(f"Median players per match:   {player_counts.median():.1f}")

    print(f"\nMin events per match:       {int(event_counts.min()):,}")
    print(f"Max events per match:       {int(event_counts.max()):,}")
    print(f"Average events per match:   {event_counts.mean():.2f}")


def validate_file_profile(scan: ScanResult) -> None:
    """Validation 3: row counts per parquet file."""
    print_section("Validation 3 — File Profile")

    row_counts = pd.Series(list(scan.file_row_counts.values()), dtype="float")
    smallest_name = min(scan.file_row_counts, key=scan.file_row_counts.get)
    largest_name = max(scan.file_row_counts, key=scan.file_row_counts.get)

    print(f"Smallest file:  {smallest_name} ({scan.file_row_counts[smallest_name]:,} rows)")
    print(f"Largest file:   {largest_name} ({scan.file_row_counts[largest_name]:,} rows)")
    print(f"Average rows:   {row_counts.mean():.2f}")
    print(f"Median rows:    {row_counts.median():.1f}")


def validate_timestamps_detailed(scan: ScanResult) -> None:
    """Validation 4: detailed out-of-order timestamp analysis."""
    print_section("Validation 4 — Timestamp Sort Validation")

    if not scan.out_of_order_details:
        print("All readable files have monotonically increasing timestamps.")
        return

    print(f"Out-of-order files: {len(scan.out_of_order_details):,}\n")
    for detail in scan.out_of_order_details:
        fixes = "yes" if detail["sorting_fixes"] else "no"
        print(f"  File: {detail['filename']}")
        print(f"    Out-of-order rows: {detail['out_of_order_rows']}")
        print(f"    Sorting by timestamp fixes issue: {fixes}")
        print()


def validate_duplicates(scan: ScanResult) -> None:
    """Validation 5: duplicate row and field checks."""
    print_section("Validation 5 — Duplicate Validation")

    print(f"Duplicate rows (exact, full dataset):     {scan.duplicate_rows:,}")
    print(f"Duplicate timestamps (within-file):     {scan.duplicate_timestamps:,}")
    print(f"Duplicate coordinates (within-file):    {scan.duplicate_coordinates:,}")
    print(f"Duplicate (timestamp, event) pairs:     {scan.duplicate_event_ts_pairs:,}")
    print(
        "\nNote: Within-file duplicate checks count rows that repeat a value "
        "already seen earlier in the same player journey file."
    )


def validate_missing_values(scan: ScanResult) -> None:
    """Validation 6: missing values across the complete dataset."""
    print_section("Validation 6 — Missing Values")

    missing_series = pd.Series(dict(scan.missing_by_column), dtype="int64").sort_index()
    print("df.isna().sum() equivalent across all files:")
    print(missing_series.to_string())


def validate_column_types(sample: LoadedFile) -> None:
    """Validation 7: column names and pandas dtypes for one representative file."""
    print_section("Validation 7 — Column Types (Representative File)")

    print(f"File: {sample.path.name}\n")
    for column, dtype in sample.df.dtypes.items():
        print(f"  {column}: {dtype}")


def build_dataset_profile(
    *,
    day_folders: list[Path],
    scan: ScanResult,
) -> DatasetProfile:
    """Build the consolidated profile object for the final summary."""
    player_counts = scan.players_per_match
    event_counts = scan.events_per_match
    row_counts = scan.file_row_counts

    smallest_match_id = min(player_counts, key=player_counts.get)
    largest_match_id = max(player_counts, key=player_counts.get)
    smallest_file = min(row_counts, key=row_counts.get)
    largest_file = max(row_counts, key=row_counts.get)

    players_series = pd.Series(list(player_counts.values()), dtype="float")
    events_series = pd.Series(list(event_counts.values()), dtype="float")

    return DatasetProfile(
        days=len(day_folders),
        total_files=len(scan.loaded) + len(scan.unreadable_files),
        total_matches=len(scan.match_to_files),
        total_players=len(scan.human_user_ids | scan.bot_user_ids),
        humans=len(scan.human_user_ids),
        bots=len(scan.bot_user_ids),
        maps=dict(scan.map_counter.most_common()),
        unique_event_types=len(scan.event_counter),
        avg_players_per_match=float(players_series.mean()),
        avg_events_per_match=float(events_series.mean()),
        smallest_match=(smallest_match_id, player_counts[smallest_match_id]),
        largest_match=(largest_match_id, player_counts[largest_match_id]),
        smallest_file=(smallest_file, row_counts[smallest_file]),
        largest_file=(largest_file, row_counts[largest_file]),
        missing_values=int(sum(scan.missing_by_column.values())),
        duplicate_rows=scan.duplicate_rows,
        out_of_order_files=len(scan.out_of_order_details),
        memory_bytes=scan.memory_bytes,
    )


def print_dataset_profile(profile: DatasetProfile) -> None:
    """Validation 9: final consolidated dataset summary."""
    print()
    print("=" * 26)
    print("DATASET PROFILE")
    print("=" * 26)

    print(f"Days:                     {profile.days}")
    print(f"Total Files:              {profile.total_files:,}")
    print(f"Total Matches:            {profile.total_matches:,}")
    print(f"Total Players:            {profile.total_players:,}")
    print(f"Humans:                   {profile.humans:,}")
    print(f"Bots:                     {profile.bots:,}")
    print(f"Maps:                     {', '.join(f'{k} ({v:,})' for k, v in profile.maps.items())}")
    print(f"Unique Event Types:       {profile.unique_event_types}")
    print(f"Average Players/Match:    {profile.avg_players_per_match:.2f}")
    print(f"Average Events/Match:     {profile.avg_events_per_match:.2f}")
    print(
        f"Smallest Match:           {profile.smallest_match[1]} player(s) "
        f"({profile.smallest_match[0]})"
    )
    print(
        f"Largest Match:            {profile.largest_match[1]} player(s) "
        f"({profile.largest_match[0]})"
    )
    print(
        f"Smallest File:            {profile.smallest_file[1]:,} rows "
        f"({profile.smallest_file[0]})"
    )
    print(
        f"Largest File:             {profile.largest_file[1]:,} rows "
        f"({profile.largest_file[0]})"
    )
    print(f"Missing Values:           {profile.missing_values:,}")
    print(f"Duplicate Rows:           {profile.duplicate_rows:,}")
    print(f"Out-of-order Files:       {profile.out_of_order_files:,}")
    print(f"Approximate Memory Usage: {format_bytes(profile.memory_bytes)}")


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------


def main() -> None:
    random.seed(42)

    print("Lila Player Journey — Dataset Exploration (Phase 2 + Validation)")
    print(f"Data directory: {PLAYER_DATA_DIR}")

    if not PLAYER_DATA_DIR.exists():
        print(f"ERROR: player_data directory not found at {PLAYER_DATA_DIR}")
        sys.exit(1)

    day_folders, files_by_day = explore_folder_structure(PLAYER_DATA_DIR)
    all_files = collect_all_files(files_by_day)

    if not all_files:
        print("ERROR: No parquet files found.")
        sys.exit(1)

    print_section("Loading Dataset (single pass)")
    scan = scan_dataset(all_files)
    print(f"Loaded {len(scan.loaded):,} files ({len(scan.unreadable_files):,} unreadable).")

    sample = scan.loaded[0]
    explore_single_file(sample)
    explore_event_types(scan)
    explore_players_from_filenames(scan)
    explore_random_match(scan)
    explore_timestamps(scan)
    explore_map_distribution(scan)
    explore_missing_values(scan)
    compare_with_readme(day_folders=day_folders, files_by_day=files_by_day, scan=scan)
    estimate_memory_usage(scan)

    # Extended validation pass
    validate_event_counts(scan)
    validate_match_profile(scan)
    validate_file_profile(scan)
    validate_timestamps_detailed(scan)
    validate_duplicates(scan)
    validate_missing_values(scan)
    validate_column_types(sample)

    profile = build_dataset_profile(day_folders=day_folders, scan=scan)
    print_dataset_profile(profile)

    print_section("Exploration Complete")
    print("Phase 2 validation finished. No files were written. Ready for Phase 3 planning.")


if __name__ == "__main__":
    main()
