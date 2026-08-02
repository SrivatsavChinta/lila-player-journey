# Gameplay Insights

Three observations derived from exploring match telemetry in the Player Journey Explorer across AmbroseValley, GrandRift, and Lockdown. All evidence below can be reproduced using Replay, High Traffic, Kill Zone, Death Zone, Timeline, Match Summary, and Event Analytics.

---

# Insight 1: Players spend significantly more time inside compounds than travelling between them

## What caught my eye?

While stepping through replay on multiple matches, human movement paths frequently trace tight loops and clusters within compound areas. Paths between compounds tend to be shorter, straighter segments with fewer sampled position events. High Traffic heatmaps across different maps and dates reinforce this: dense colour bands appear over compound interiors and immediate surroundings, while connecting routes show comparatively lighter traffic.

---

## Evidence

- **High Traffic heatmaps** consistently show compounds becoming hotspots while roads and open corridors between them act primarily as traversal paths with lower sustained density.
- **Replay playback** demonstrated that position events accumulate within compound boundaries — players pause, reposition, and retrace areas — whereas movement between compounds is faster and less dense on the timeline.
- **Timeline scrubbing** indicated longer elapsed intervals with continuous position sampling inside compounds compared to the brief transit periods between them.
- Across multiple matches on AmbroseValley and Lockdown, this compound-centred pattern recurred regardless of session length captured in the telemetry.

---

## Actionable Takeaway

Level designers could treat compounds as primary engagement anchors and evaluate whether the space between them is underused relative to its footprint.

Metrics that could be affected:

- Map utilization
- Loot interaction rate
- Player movement diversity
- Navigation patterns

---

## Why should a level designer care?

If most recorded movement concentrates inside a subset of compounds, loot placement, cover, and encounter design outside those areas may not be experienced as intended. Rebalancing compound appeal — or improving incentives to traverse and hold intermediate zones — could spread engagement more evenly across the map without adding new geometry.

---

# Insight 2: Combat is concentrated in localized hotspots instead of being evenly distributed

## What caught my eye?

Kill Zone and Death Zone heatmaps rarely produce uniform coverage. Instead, specific regions — often overlapping with high-traffic compound areas or choke points visible on the minimap — repeatedly light up, while large portions of each map remain relatively quiet in both kill and death layers.

---

## Evidence

- **Kill Zone heatmaps** highlighted localized engagement areas where `Kill` and `BotKill` events cluster, rather than spreading evenly across the playable space.
- **Death Zone heatmaps** showed a similar concentration pattern for `Killed`, `BotKilled`, and `KilledByStorm` events, frequently aligning with or adjacent to kill hotspots.
- **Replay playback** confirmed that gameplay event markers appear in bursts at specific map locations rather than distributed uniformly along player paths.
- **Match Summary** event counts by type varied between matches, but the spatial distribution visible in heatmaps consistently favoured certain zones over others.
- Across multiple matches, large minimap regions showed little to no kill or death density despite movement traffic passing through nearby corridors.

---

## Actionable Takeaway

Designers could audit cover, sightlines, and loot density at identified hotspots and deliberately seed engagement incentives in quieter regions to avoid predictability.

Metrics that could be affected:

- Kill distribution
- Death distribution
- Engagement frequency
- Map utilization

---

## Why should a level designer care?

When combat predictably concentrates in the same locations, players learn optimal routes and ambush points quickly, which can flatten encounter variety over time. Understanding where fights actually occur — not just where movement happens — helps balance risk/reward around hotspots and gives underused areas a clearer design purpose.

---

# Insight 3: Bot participation varies across recorded sessions and should be interpreted carefully during gameplay analysis

## What caught my eye?

Match Summary and replay layers did not behave uniformly across the dataset. Some matches listed bot participants with visible bot paths; others showed bot-related gameplay events without any bot entries in the player list; still others appeared human-only. Additionally, each telemetry file captures one player's journey through a portion of a match — not the full session — and provides no extraction or win/loss outcome.

---

## Evidence

While analysing multiple matches, three recurring patterns were observed:

1. **Human-only sessions** — Match Summary showed human participants only; replay displayed human paths with no bot layer toggles active.
2. **Human + bot sessions** — Match Summary listed both human and bot counts; replay showed distinct bot paths alongside human movement.
3. **Bot-event-only sessions** — Match Summary reported zero bot participants, yet Event Analytics and replay markers still recorded `BotKill` and `BotKilled` events on the map and timeline.

Additionally:

- **Replay playback** and **Timeline** cover only the interval present in the captured player file. Scrubbing to the end of the timeline does not reveal match outcome — there is no extraction, elimination, or victory indicator in the telemetry.
- **High Traffic heatmaps** with "All Players" scope include bot movement only when bot participants exist; in bot-event-only matches, traffic density reflects human movement alone despite bot combat markers appearing in Kill and Death Zone layers.
- **Event distribution** in Match Summary remains useful across all three patterns, but movement-based analysis and encounter-based analysis answer different questions depending on which pattern a match follows.

---

## Actionable Takeaway

Analysts and designers should separate movement analysis from encounter analysis and choose matches appropriate to each question.

Possible approaches:

- Use bot-participant matches for studying navigation and bot path behaviour.
- Use all matches for analysing where engagement events occur, regardless of bot participant presence.
- Scope conclusions to behaviour during the captured interval rather than complete match progression.

Metrics that could be affected:

- Navigation patterns
- Bot encounter frequency
- Replay completeness
- Engagement analysis

---

## Why should a level designer care?

Drawing navigation or bot-AI conclusions from matches where bots exist only as gameplay events would misrepresent how players actually move through the map. Likewise, treating a partial player journey as a full match narrative risks over-interpreting behaviour at the end of the captured window. Recognizing these patterns keeps design decisions grounded in what the telemetry actually records.
