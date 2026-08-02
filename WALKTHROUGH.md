# Player Journey Explorer Walkthrough

This walkthrough provides a quick tour of the Player Journey Explorer and highlights the major features implemented for the LILA Games Product Engineer assignment.

**Live Application:** https://lila-player-journey-ten.vercel.app/

---

# 1. Select a Match

Begin by selecting:

- Map
- Date
- Match

The Explorer loads the selected match and automatically displays the correct minimap with all associated telemetry.

---

# 2. Replay Mode

Replay mode visualizes how a player's journey unfolds over time.

Features:

- Play / Pause
- Timeline Scrubbing
- Playback Speed (0.5×, 1×, 2×, 4×)
- Elapsed Match Time
- Human and Bot Paths
- Start and End Markers

Replay is driven by a shared playback timeline that synchronizes all visualizations.

---

# 3. Gameplay Events

Gameplay events are rendered directly on the minimap with distinct markers.

Supported events include:

- Player Kill
- Player Death
- Bot Kill
- Killed by Bot
- Loot
- Storm Death

Selecting an event:

- Highlights it on the map
- Opens the Event Details panel
- Seeks the replay timeline to the selected event

---

# 4. Event Filters

Replay mode supports filtering gameplay events.

Users can:

- Show or hide individual event types
- Focus on specific gameplay interactions
- Reduce visual clutter while analysing a match

---

# 5. Heatmap Mode

Switch to Heatmap mode to analyse player behaviour spatially.

Three heatmap visualizations are available.

## High Traffic

Shows movement density using player position events.

Useful for identifying:

- Frequently visited compounds
- Traversal routes
- Underutilized regions

---

## Kill Zones

Shows where combat most frequently occurs.

Useful for identifying:

- Engagement hotspots
- High-risk combat locations

---

## Death Zones

Shows where players most frequently die.

Useful for analysing:

- Dangerous areas
- Storm pressure
- Common elimination locations

---

# 6. Player Scope

Heatmaps support two analysis scopes:

- All Players
- Selected Player

This allows comparison between overall match behaviour and an individual player's movement.

---

# 7. Match Summary

The Match Summary panel provides contextual information about the selected match, including:

- Match Duration
- Human Participants
- Bot Participants
- Movement Events
- Gameplay Events
- Event Counts by Type

---

# 8. Timeline

The playback timeline synchronizes every visualization.

Seeking updates:

- Player Paths
- Gameplay Events
- Event List
- Heatmaps

This shared playback engine ensures Replay and Heatmap modes remain perfectly synchronized.

---

# 9. Responsive Experience

The Explorer adapts across different screen sizes.

Desktop:

- Three-column analytics layout
- Dedicated visualization and analytics panels

Tablet:

- Stacked control layout

Mobile:

- Responsive stacked interface
- Collapsible legend
- Collapsible event list

---

# 10. Repository Documentation

The repository also includes:

- `README.md` – Project overview, setup instructions and deployment details
- `ARCHITECTURE.md` – System architecture, data flow, coordinate mapping, assumptions and tradeoffs
- `INSIGHTS.md` – Gameplay insights derived from analysing telemetry using the Explorer

---

Thank you for taking the time to review the Player Journey Explorer. I hope it provides a useful and intuitive way to explore player behaviour and gameplay telemetry.