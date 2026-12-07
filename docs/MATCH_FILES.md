# Portable CS2 match files

Choose a JSON file in Match center. Import first shows the entrants and format. **Restore archived result** adds a read-only record without touching current play. **Create draft from file** copies settings and map definitions. Starting that draft asks before replacing a live match. The file limit is 8,000,000 bytes.

| Field | Result | Configuration |
| --- | --- | --- |
| `schemaVersion` | 2 | 2 |
| `game` | `cs2` | `cs2` |
| `kind` | `result` | `configuration` |
| Authoritative payload | `session` | `config` and `snapshot` |

A configuration contains two entrant slots, A and B, each with a name (1–48 characters), hex RGB color and integer seed (1–9999) or null. The optional fields are tag (up to eight characters), emblem (falcon, spire, wolf or delta) and WebP logo. The format is BO1, BO3 or BO5. Other required fields are preset (major/custom), mode (standard/mapOnly), deciderSide (A/B/knife), method (coin/manual/seed) and an ordered pool of unique map IDs. The optional coinRule is roles/direct. A playable configuration must pass the normal name, seed, pool size, mode and preset checks.

For example, this configuration creates a manual-order BO1 draft with one automatic map and a knife round.

```json
{
  "schemaVersion": 2,
  "game": "cs2",
  "kind": "configuration",
  "config": {
    "teams": {
      "A": {"name": "North", "color": "#79a7c9", "seed": null},
      "B": {"name": "South", "color": "#c39a61", "seed": null}
    },
    "format": "BO1",
    "preset": "custom",
    "mode": "standard",
    "deciderSide": "knife",
    "method": "manual",
    "pool": ["de_nuke"]
  },
  "snapshot": [{"id": "de_nuke", "name": "Nuke", "mode": "defusal"}]
}
```

A result session contains its config, snapshot, coin (heads/tails/null), first (entrant assigned to veto role A) and chronological decisions. The optional createdAt and completedAt fields are UTC ISO timestamps. Each manual decision has kind (ban/pick/side), team (veto role A/B) and mapId. A side decision also has side (ct/t/knife). Replay computes automatic deciders and must reach completion. The result export also carries readable maps, pool, teams, events, history, startOrder and format metadata for consumers. The importer recomputes these projections from the session.

A snapshot has exactly one entry for each pool ID, in pool order. Built-in entries store id, name and mode. Local entries use the local UUID-based map ID and may include a validated Steam Workshop item link and uploaded WebP image. Renderers use bundled catalog photos for built-in IDs. Imported image data must be a bounded WebP data URL (at most 260,000 characters, dimensions at most 600 × 600) and decode successfully. The import accepts up to 2,048 map references and 2,060 manual decisions. Labels containing markup delimiters or control characters are rejected. No imported URL is fetched as artwork.

The historical Nightshift 03 result format (schemaVersion 1, game cs2, session and pool) can be restored when its map definitions and decisions are compatible. Its custom-map exports lacked uploaded photos. Those entries use the photo fallback. Standalone pool files and raw workspace backups have separate formats.


## VALORANT

VALORANT exchanges use `schemaVersion: 1` and `game: "valorant"`. A `configuration` contains `config`, comprising two entrant snapshots, format, preset, ordered pool, priority settings and optional branding and clock durations. A `result` contains `match`, including its configuration, UUID, creation and completion times, coin face when used, assigned role A and ordered decisions. Import replays the complete match and rejects unfinished files, cross-game payloads, invalid sides or actors and duplicate archived IDs. JSON may include validated WebP logos. The shared URL uses a smaller, independently validated read-only payload without uploaded images. [Integration and storage details](VALORANT_INTEGRATION.md#storage-and-match-files)

## League draft extension

League JSON remains `schemaVersion: 1` with `game: "lol"` and an authoritative `series`. Tournament records include optional `config.drafting`, champion-lock and position events, and an optional deadline or paused clock. The current and historical champion snapshots stay available for replay. Imports validate the event log and image bytes and recompute assignments and score. Read-only shares omit uploaded images and the editable clock. [League completion](LEAGUE_COMPLETION.md#persistence-and-corrections)
