# Architecture

The existing React/Vite shell serves hash routes under the Pages repository base. The default route presents the three game entries. The pool builder edits the next configuration, while a live match owns a frozen configuration. Previous foundation sheets remain readable. Compatible CS2 team names and formats seed the initial configuration on first use.

### Game navigation and compatibility

The neutral selector lives at `#/` and legal credits at `#/legal`. Each of `#/cs2`, `#/valorant` and `#/league` has its own Home, `/maps` and `/matches`. CS2 adds `/setup`, `/setup/pool`, `/match`, `/maps/:id`, `/result/:id`, `/broadcast`, `/tools/{coin,randomMap,randomSide}`, `/shared/:token` and `/sheet`. League adds `/quick`, `/tournament`, `/champions`, `/match`, `/draft`, `/result/:id`, `/broadcast` and `/shared/:token`. The old foundation sheet can be opened through its game’s `/legacy-sheet`.

Native fragment links retain browser history and work under the Pages subpath. The shell subscribes to hash changes and replaces a legacy address in its existing history entry. For example, `#library` opens the original CS2 desk, `#pools/de_cbble` opens the map, `#center` opens CS2 Match Center, and `#league` resumes the original League workflow. Portable `#shared/` links still decode in the CS2 read-only view. Unknown pages offer a link to game selection.

Switching games changes the URL and game theme without writing a match record. CS2 and League continue to use their existing keys, schema versions, archive readers and editor locks. The selector acquires no writer lease. Each Match Center reads its own records. A foundation sheet links from the center matching its stored game.

| Boundary | Responsibility |
| --- | --- |
| features/games/cs2.ts | Catalog view, reviewed presets, custom map schema, Workshop URL validation |
| features/veto/engine.ts | Pure map availability, preset and actor validation |
| features/veto/series.ts | CS2 sequence compilation, side entitlement, automatic deciders and deterministic replay |
| features/games/valorant/ | Shared map-veto primitives adapted to VALORANT event rules, side entitlement, match validation and dated pools |
| features/valorant/ | VALORANT routes, editor lease, draft, broadcast, result view and file exchange |
| features/broadcast/ | Shared screenshot rendering, share encoding, file helpers and read-only storage subscription |
| features/cs2/match.ts | Typed setup, toss/order guards, reset, undo and replay validation |
| features/cs2/poolFile.ts | Portable pool format, strict import validation and local identity reconciliation |
| scripts/catalog.mjs | Offline snapshot and image checks, inventory generation and staged Steam news candidates |
| features/cs2/state.ts | Storage transaction and local workspace restoration |
| features/cs2 | Team setup, pool builder, broadcast controls and export |
| persistence/local.ts | Browser storage boundary |
| data | Reviewed versioned snapshots and source evidence |
| locales | English and Turkish resources |
| components/ui | Shared shadcn input |

The state machine has four stages: pre-order, role choice, veto, and complete. The UI derives the stage from the saved toss, first actor and replay result. The veto engine never reads the clock, browser storage, randomness, or a React store. User decisions replay against immutable pool IDs. Sole remaining maps resolve automatically. Undo replays the shortened decision list and recomputes derived side assignments and deciders.

The v3 workspace stores the active veto, an optional separate draft, archived results, custom images, profiles and pools in one localStorage record. The stable key remains `macallan.cs2.workspace.v2`. Its internal version selects the migration. Valid v2 data is upgraded in memory, including a snapshot for an already completed match. The first successful edit commits the migration. Older records can lack dates. The app labels an unknown date and preserves the original `macallan.sheet.v1` record. A legacy CS2 sheet seeds names and format only when the workspace key is absent.

The store takes an exclusive Web Lock for the editing tab and releases it on page exit. A storage event marks another tab stale. Each mutation compares the previous serialized value, prepares the next state, then makes one synchronous atomic replacement. The UI advances only after success. A reload or interrupted write therefore sees a complete record. The workspace uses throwing storage operations to distinguish denial from missing data. Language and legacy sheet reads use the tolerant helpers in `persistence/local.ts`.

The archive holds up to 32 entries. Workspace growth stops at four million UTF-16 code units or the browser quota, whichever comes first. Smaller replacements can reduce an existing oversized workspace. Organizers can export and delete archived matches, saved profiles, unused custom images and recovery backups. Under these limits one atomic record keeps maps, teams and history consistent. IndexedDB would add a second asset lifecycle without a requirement for a larger archive.

A future schema opens with writes blocked and a raw download action. Recovery from damaged known data is explicit. The app saves the original bytes under the recovery key before replacing the workspace, retains independently valid maps, pools, profiles and results, and protects the previous backup. A quota failure leaves the original workspace intact. If there is too little room for the backup, the organizer can download the original bytes and explicitly confirm the external backup before recovering. Raw workspace backups are for recovery or inspection. The public match importer accepts the documented portable formats.

Completing the veto freezes the map names, IDs, modes, custom images, team identities and ordered decisions. Built-in photographs resolve by bundled map ID. Older release assets must remain available under those IDs to retain the same catalog photography. Archived results are read-only and independent of subsequent profile and map edits. Duplicating an old configuration gives a conflicting local map a fresh ID. A rematch starts with empty decisions and a fresh starting order.

Local images accept decoded JPEG, PNG and WebP, with a 3 MiB input limit, 16-megapixel decoded limit, a 600-pixel maximum output dimension and a bounded WebP data URL. Workshop item URLs are stored as strings. No downloaded content executes, and the production site has no runtime data synchronization. The summary derives plaintext and structured JSON from the same replay as the board.

Team tags, emblem choices, saved profiles and the custom toss policy are optional fields introduced in the v2 record. A profile is copied into the draft, and the match receives its own team snapshot when started. Entrant order fixes heads and tails. Veto role assignment maps those entrants to A and B. Map ownership and CT/T come from replay.

A map highlighted in the arena is local view state. Confirmation commits one validated decision to storage. Cancel or reload drops an unconfirmed highlight. Coin reveal timing affects presentation only. A reload during the flip reads the committed face immediately. Undo operates on the decision list, and reopening a completed result for undo requires confirmation.

## VALORANT veto

The VALORANT adapter builds a pure turn plan from a reviewed event preset or configurable house rules and applies bans, picks and deciders through the shared map engine. It replays side decisions against the selected map and the entitled role. The match model validates entrant-to-role mapping, immutable pool membership and complementary Attack/Defense assignments. Timestamps are provided by the caller. The React desk obtains random draws, writes the workspace and routes to the next derived screen.

`macallan.valorant.workspace.v1` uses the shared Web Locks editor helper and atomic localStorage replacement. The draft, active veto, history, profiles and named/favorite pools have independent fields. Existing foundation sheets remain accessible as legacy records. Restoring a result replays the complete log. Same-origin broadcast updates read the active record without locking it. The result model projects to the shared canvas renderer, plain text, print, a validated versioned JSON envelope and a compact read-only hash fragment. [VALORANT integration](VALORANT_INTEGRATION.md)

## League series

The pure TypeScript engine in `features/games/league/series.ts` replays a frozen configuration and typed coin, entitlement, choice and outcome events. It derives scores, game numbers, both teams’ complementary assignments and the next legal action. Event-specific presets validate their allowed format, entitlement and choice model even during restoration. Optional champion drafting flows through the pure `features/games/league/draft.ts` adapter. The four draft phases follow First/Second Pick entitlement. Older series replay through the selection-only path. The engine never invokes randomness, browser storage or CS2 transitions.

The League desk reuses the team schema, emblem renderer, raster upload, coin presentation and file download helpers. League users can load existing CS2 profiles or save League profiles independently. The separate `macallan.league.workspace.v1` key stores the draft, active series, League profiles and up to 32 completed records. A write commits before UI advancement. The app compares the saved bytes and uses independent browser writer leases. Opening a League route releases the CS2 lease. Reload replays and validates each record, including the terminal state and unique identity of archived series. Errors block replacement of unreadable data. Storage growth is capped at three million serialized characters; archive deletion requires confirmation.

The Match Center links the active League series and immutable archive detail routes. League JSON uses `schemaVersion: 1`, `game: "lol"`, an authoritative series record, per-game assignments, derived score and champion slot. Each assignment distinguishes awaiting selections, planned and played states. League JSON imports replay the authoritative series before restoration into the active workspace or archive. The read-only result shares a compact validated event log without uploaded logos. The CS2 importer continues to accept only CS2 files. Both games can run on the same origin without sharing match state.

## Coin presentation

All three coin screens and both standalone utilities use the same presentation component. Existing match writes commit the outcome before the renderer receives a face. A short visual timeline schedules the pose and optional synthesized sounds. WebGL and the CSS fallback share the reveal deadline and have no access to either a winner generator or a workspace writer. Restored results are rendered as already settled. [3D coin system](COIN_3D_SYSTEM.md)

## Entrant identity

The game identity registry supplies starter values to existing team objects. Team storage accepts optional profile IDs and emblem keys alongside the existing name, color, seed, tag and uploaded logo. Both game flows keep validated historical records with their original values. Coin presentation consumes the saved team record and game variant. Order, veto, and League series resolve through the same persisted events and competitive rules. [Identity registry and sources](GAME_IDENTITIES.md)

## Organizer timing and presentation

CS2 stores optional ban, pick and side durations in the frozen configuration. The workspace commits a timed manual turn with its decision index and wall-clock deadline. The clock code accepts a supplied time, and veto replay remains pure. Pausing stores remaining milliseconds. Resuming creates a deadline from that value. Undo and confirmed actions derive the next actionable step through replay, including any automatic decider, before initializing its clock. A completed match carries no live clock. Expiration is an idempotent workspace update and leaves decisions untouched. Only the clock component schedules display updates, and it catches up on page visibility and restoration.

The settings record is independent of either game's workspace. A new tournament takes the default duration when the organizer has supplied no per-action rules. Quick Pick stays unlimited. Coin appearance is frozen with a new match, independently of the committed coin face. Web Audio is allocated in response to an enabled user gesture. Event handlers emit cues after successful writes and the countdown emits at most one warning or expiration per deadline.

Broadcast views read validated snapshots through same-origin storage events and refresh on visibility, focus and page restoration. Their subscriptions are read-only. Timing in a presentation is read from the persisted deadline, even between operator writes. Each view follows the corresponding live workspace on this origin and browser profile. A separate OBS browser context or remote device has no connection to this workspace.

Favorite IDs are stored alongside collections in the CS2 workspace. Toggling a favorite writes only the favorite ID collection. Saving a compatible subset creates a named pool through the regular pool writer. Insights replay completed local CS2 records and use frozen map names.
