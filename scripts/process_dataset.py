#!/usr/bin/env python3
"""
Phase 3 preprocessing: convert player_data parquet files into frontend-ready JSON.

Reads from player_data/ only. Writes to public/data/.
"""

from __future__ import annotations

import json
import re
import shutil
import sys
from collections import Counter, defaultdict
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

PROJECT_ROOT = Path(__file__).resolve().parent.parent
PLAYER_DATA_DIR = PROJECT_ROOT / "player_data"
OUTPUT_DIR = PROJECT_ROOT / "public" / "data"
MATCHES_DIR = OUTPUT_DIR / "matches"

# Validated in Phase 2 exploration
EXPECTED = {
    "totalDays": 5,
    "totalFiles": 1243,
    "totalMatches": 796,
    "totalPlayers": 339,
    "humanPlayers": 245,
    "botPlayers": 94,
    "uniqueEventTypes": 8,
}

UUID_PATTERN = re.compile(
    r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$",
    re.IGNORECASE,
)


def discover_files(data_dir: Path) -> tuple[list[Path], int]:
    """Find all parquet files and count day folders."""
    day_folders = sorted(
        path
        for path in data_dir.iterdir()
        if path.is_dir() and path.name.startswith("February_")
    )

    files: list[Path] = []
    for folder in day_folders:
        for path in sorted(folder.iterdir()):
            if path.is_file() and not path.name.startswith("."):
                files.append(path)

    return files, len(day_folders)


def raw_ts_seconds(table: pa.Table) -> list[int]:
    """Extract ts column integers reinterpreted as Unix epoch seconds."""
    values: list[int] = []
    for chunk in table.column("ts").chunks:
        values.extend(int(value) for value in chunk.cast(pa.int64()).to_pylist())
    return values


def load_parquet(path: Path) -> pd.DataFrame | None:
    """Load one parquet file, returning None if corrupted."""
    try:
        table = pq.read_table(path)
        df = table.to_pandas()
        # Parquet declares timestamp[ms], but values are Unix epoch seconds.
        df["ts"] = pd.to_datetime(raw_ts_seconds(table), unit="s", utc=True)
        return df
    except Exception as exc:  # noqa: BLE001
        print(f"  WARNING: Skipping {path.name}: {exc}")
        return None


def decode_events(df: pd.DataFrame) -> pd.DataFrame:
    """Decode binary event column to UTF-8 strings."""
    decoded = df.copy()
    decoded["event"] = decoded["event"].apply(
        lambda value: value.decode("utf-8") if isinstance(value, bytes) else str(value)
    )
    return decoded


def sort_events(df: pd.DataFrame) -> pd.DataFrame:
    """Sort rows by timestamp. Stable sort preserves duplicate ordering."""
    return df.sort_values("ts", kind="mergesort").reset_index(drop=True)


def classify_player(user_id: str) -> str:
    """Classify player as human (UUID) or bot (numeric ID)."""
    if UUID_PATTERN.match(user_id):
        return "human"
    return "bot"


def events_to_records(df: pd.DataFrame) -> list[dict[str, Any]]:
    """Convert sorted event rows to JSON-serializable dicts."""
    records: list[dict[str, Any]] = []
    for row in df.itertuples(index=False):
        ts = pd.Timestamp(row.ts)
        records.append(
            {
                "timestamp": ts.isoformat(),
                "event": row.event,
                "x": float(row.x),
                "y": float(row.y),
                "z": float(row.z),
            }
        )
    return records


def group_by_match(
    files: list[Path],
) -> tuple[dict[str, dict[str, Any]], set[str], Counter, Counter, int]:
    """
    Process all parquet files and group player journeys by match.

    Returns matches dict, unique user IDs, event type counter, map event
    counter, and count of successfully loaded files.
    """
    matches: dict[str, dict[str, Any]] = {}
    human_ids: set[str] = set()
    bot_ids: set[str] = set()
    event_types: Counter = Counter()
    map_events: Counter = Counter()
    loaded_files = 0

    # Per-map stats for maps.json
    map_match_ids: dict[str, set[str]] = defaultdict(set)
    map_player_files: Counter = Counter()

    for path in files:
        raw = load_parquet(path)
        if raw is None or raw.empty:
            continue

        loaded_files += 1
        df = sort_events(decode_events(raw))

        match_id = str(df["match_id"].iloc[0])
        map_id = str(df["map_id"].iloc[0])
        user_id = str(df["user_id"].iloc[0])

        event_types.update(df["event"])
        map_events[map_id] += len(df)
        map_match_ids[map_id].add(match_id)
        map_player_files[map_id] += 1

        if classify_player(user_id) == "human":
            human_ids.add(user_id)
        else:
            bot_ids.add(user_id)

        player = {
            "userId": user_id,
            "type": classify_player(user_id),
            "events": events_to_records(df),
        }

        if match_id not in matches:
            matches[match_id] = {
                "matchId": match_id,
                "map": map_id,
                "players": [],
            }

        matches[match_id]["players"].append(player)

    # Attach map stats for later maps.json generation
    matches["_map_stats"] = {
        "match_ids": map_match_ids,
        "player_files": map_player_files,
        "events": map_events,
    }

    return matches, human_ids | bot_ids, event_types, map_events, loaded_files


def extract_map_stats(matches: dict[str, dict[str, Any]]) -> dict[str, Any]:
    """Pull map aggregation data out of the matches working dict."""
    return matches.pop("_map_stats")


def generate_metadata(
    *,
    total_days: int,
    total_files: int,
    matches: dict[str, dict[str, Any]],
    human_ids: set[str],
    bot_ids: set[str],
    event_types: Counter,
    map_events: Counter,
) -> dict[str, Any]:
    """Build metadata.json content."""
    return {
        "totalDays": total_days,
        "totalFiles": total_files,
        "totalMatches": len(matches),
        "totalPlayers": len(human_ids) + len(bot_ids),
        "humanPlayers": len(human_ids),
        "botPlayers": len(bot_ids),
        "maps": sorted(map_events.keys()),
        "uniqueEventTypes": sorted(event_types.keys()),
        "generatedAt": datetime.now(UTC).isoformat(),
    }


def generate_maps(map_stats: dict[str, Any]) -> list[dict[str, Any]]:
    """Build maps.json content."""
    match_ids_by_map: dict[str, set[str]] = map_stats["match_ids"]
    player_files: Counter = map_stats["player_files"]
    events: Counter = map_stats["events"]

    maps: list[dict[str, Any]] = []
    for map_id in sorted(events.keys()):
        maps.append(
            {
                "mapId": map_id,
                "totalMatches": len(match_ids_by_map[map_id]),
                "totalPlayerFiles": player_files[map_id],
                "totalEvents": events[map_id],
            }
        )
    return maps


def generate_match_index(matches: dict[str, dict[str, Any]]) -> dict[str, list[str]]:
    """Build match-index.json from grouped in-memory match data."""
    index: dict[str, list[str]] = defaultdict(list)

    for match_id, match_data in matches.items():
        index[match_data["map"]].append(match_id)

    return {
        map_id: sorted(match_ids)
        for map_id, match_ids in sorted(index.items())
    }


def get_match_calendar_date(match_data: dict[str, Any]) -> str | None:
    """Extract YYYY-MM-DD from the earliest event timestamp in a match."""
    earliest: str | None = None

    for player in match_data["players"]:
        for event in player["events"]:
            timestamp = event["timestamp"]
            if earliest is None or timestamp < earliest:
                earliest = timestamp

    if earliest is None:
        return None

    return earliest[:10]


def generate_match_dates(matches: dict[str, dict[str, Any]]) -> dict[str, str]:
    """Build match-dates.json keyed by match ID."""
    dates: dict[str, str] = {}

    for match_id, match_data in matches.items():
        calendar_date = get_match_calendar_date(match_data)
        if calendar_date:
            dates[match_id] = calendar_date

    return dates


def write_json(path: Path, data: Any) -> None:
    """Write pretty-printed JSON to disk."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as handle:
        json.dump(data, handle, indent=2)
        handle.write("\n")


def prepare_output_dir() -> None:
    """Clear previous JSON output so the pipeline is fully rerunnable."""
    if MATCHES_DIR.exists():
        shutil.rmtree(MATCHES_DIR)
    MATCHES_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


def write_match_files(matches: dict[str, dict[str, Any]]) -> int:
    """Write one JSON file per match. Returns number of files written."""
    for match_id, match_data in matches.items():
        filename = f"{match_id}.json"
        write_json(MATCHES_DIR / filename, match_data)
    return len(matches)


def events_are_sorted(events: list[dict[str, Any]]) -> bool:
    """Return True when event timestamps are monotonically non-decreasing."""
    if len(events) <= 1:
        return True
    timestamps = [event["timestamp"] for event in events]
    return timestamps == sorted(timestamps)


def validate_output(
    metadata: dict[str, Any],
    matches: dict[str, dict[str, Any]],
    match_file_count: int,
) -> bool:
    """Verify generated JSON against Phase 2 exploration numbers."""
    print("\nValidating output...")
    ok = True

    checks = [
        ("totalDays", EXPECTED["totalDays"], metadata["totalDays"]),
        ("totalFiles", EXPECTED["totalFiles"], metadata["totalFiles"]),
        ("totalMatches", EXPECTED["totalMatches"], metadata["totalMatches"]),
        ("totalPlayers", EXPECTED["totalPlayers"], metadata["totalPlayers"]),
        ("humanPlayers", EXPECTED["humanPlayers"], metadata["humanPlayers"]),
        ("botPlayers", EXPECTED["botPlayers"], metadata["botPlayers"]),
        ("uniqueEventTypes count", EXPECTED["uniqueEventTypes"], len(metadata["uniqueEventTypes"])),
        ("match JSON files", EXPECTED["totalMatches"], match_file_count),
    ]

    for label, expected, actual in checks:
        if expected != actual:
            ok = False
            print(f"  FAIL: {label} — expected {expected}, got {actual}")
        else:
            print(f"  OK:   {label} = {actual}")

    empty_matches = [mid for mid, data in matches.items() if not data["players"]]
    if empty_matches:
        ok = False
        print(f"  FAIL: {len(empty_matches)} match(es) have no players")

    unsorted_players = 0
    for match_data in matches.values():
        for player in match_data["players"]:
            if not events_are_sorted(player["events"]):
                unsorted_players += 1

    if unsorted_players:
        ok = False
        print(f"  FAIL: {unsorted_players} player(s) have unsorted events")
    else:
        print("  OK:   all player events sorted by timestamp")

    if ok:
        print("\nValidation passed.")
    else:
        print("\nValidation failed.")

    return ok


def main() -> None:
    print("Lila Player Journey — Dataset Preprocessing (Phase 3)")

    if not PLAYER_DATA_DIR.exists():
        print(f"ERROR: player_data not found at {PLAYER_DATA_DIR}")
        sys.exit(1)

    print("Reading files...")
    files, total_days = discover_files(PLAYER_DATA_DIR)
    matches, all_user_ids, event_types, map_events, loaded_files = group_by_match(files)
    map_stats = extract_map_stats(matches)

    human_ids = {uid for uid in all_user_ids if classify_player(uid) == "human"}
    bot_ids = all_user_ids - human_ids

    print("Grouping matches...")
    metadata = generate_metadata(
        total_days=total_days,
        total_files=loaded_files,
        matches=matches,
        human_ids=human_ids,
        bot_ids=bot_ids,
        event_types=event_types,
        map_events=map_events,
    )
    maps = generate_maps(map_stats)
    match_index = generate_match_index(matches)
    match_dates = generate_match_dates(matches)

    print("Writing JSON...")
    prepare_output_dir()
    write_json(OUTPUT_DIR / "metadata.json", metadata)
    write_json(OUTPUT_DIR / "maps.json", maps)
    write_json(OUTPUT_DIR / "match-index.json", match_index)
    write_json(OUTPUT_DIR / "match-dates.json", match_dates)
    match_file_count = write_match_files(matches)

    if not validate_output(metadata, matches, match_file_count):
        sys.exit(1)

    print("\nGenerated")
    print("✓ metadata.json")
    print("✓ maps.json")
    print("✓ match-index.json")
    print("✓ match-dates.json")
    print(f"✓ {match_file_count} match JSON files")
    print("\nDone.")


if __name__ == "__main__":
    main()
