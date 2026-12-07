# CS2 experience refinement

## Baseline audit

The starting revision was `e73e73b`. The real production preview uses the repository subpath. The previous sprint's contact sheets and the rerun captures under `artifacts/cs2-refinement/before/` show the following.

| Screen | Observed evidence | Acceptance criterion |
| --- | --- | --- |
| Home | At 1440 the lone Cobblestone photo uses two fifths of the panel. The same photo becomes a narrow banner at 390. Names, BO format and order have almost identical form styling. | Both teams, the format, the selected pool and the starter are identifiable before submission. Photographs represent actual selected maps. |
| Pool | The native Quick Pick select clips its value at 390. Map names sit behind a count disclosure. The full library already has search, pressed map cards and separate queue filters. | Wrap the pool name at 320, 390 and 430. Provide a photographic editor and preserve names, format and selection while editing. |
| Order | The coin is 152px on desktop and 120px on mobile. The two entrant panels repeat the assignments. Role explanations and sequence compete with Flip coin. | Give the original coin and face assignments priority. Expose one direct action per state and conceal the winner until reveal. |
| Arena | The 1440 pending capture shows a sticky bar across the photographs. On mobile, the title, tools, squads and turn consume most of the first screen. | Place confirmation in its own region. Keep acting team, action, series and selected map legible. The last card must be fully reachable. |
| Side | At 390 the heading and large map push the two assignment controls below the fold. | Put both complementary assignments together with the entitled team, map and number. |
| Result | Five export controls sit above the photographs. PNG and copy have competing emphasis. | Show the ordered series first, with a single primary sharing action and grouped file actions. |

## Direction

CS2 players and organizers share one local match desk. The visual character is compact, composed and photographic. Graphite surfaces reference a broadcast control room. Photographic map selection and the engraved toss coin carry the detail. The slanted cut in the existing wordmark identifies the active setup and selected choices. Retain system sans for instructions and controls, with Barlow Condensed for display and entrant identities. Use brass for the primary action, labeled blue and amber for sides, and separate marks for pending, banned and picked maps.

The critique follows the Unslop review by Damir Sokolovsky. The motion pass keeps the existing brief transform-only toss and its reduced-motion path.

## Implementation and browser review

Quick Pick previously invoked Web Crypto, recorded a face and assigned the first actor inside match creation. The order route checks whether the actor has already been assigned, so it went straight to veto. Quick Pick now returns the validated unresolved match for coin order. The existing workspace transaction saves it before navigation. Order commits the single draw before animation and maps the persisted winner to the first playable action. A one-map pool can open directly on a side decision or resolve automatically in map-only mode. Manual order still assigns the starter during creation.

The new setup pairs editable entrant identities with series buttons and named starter choices. Three photographs come from the selected maps, with a count for the rest. Editing the pool supports catalog search, saved pools, Wingman layouts, selection review and archived maps. The editor keeps Quick Pick state separate from the tournament draft. A previous tournament draft and an unfinished match retain their existing resume paths.

| Review finding | Implemented correction |
| --- | --- |
| The long Turkish pool title clipped inside a select. | The title wraps outside the control. Preset buttons and whole-card map toggles retain accessible names and pressed states. |
| The first visual pass compressed all 51 editor cards into tiny rows on mobile. | The photo grid scrolls independently with content-sized rows. A browser regression checks a card's rendered height with the complete catalog visible. |
| A mobile library footer partly covered the map information buttons. | Selection review sits with the catalog controls and the footer stays in document flow. |
| At 320px, long names made the three starting choices unusually tall. | Long entrant names use stacked team fields and full-width order choices on narrow screens. |
| The arena confirmation bar hid map photography. | Desktop places the confirmation in the series rail. Mobile inserts it immediately after the selected row. The browser test compares the actual card and confirmation rectangles at four widths. |
| Rule copy and team panels repeated information beside the coin. | Original brass and silver faces can reach 240px, with labeled face assignments, a separate winner reveal and a collapsible rule sequence. The existing 680ms transform and reduced-motion behavior govern the toss. |
| Side controls and summary exports competed with the map. | Both side choices include the choosing team and the opponent. Completed sheets lead with the numbered planned maps. The result link is primary, and PNG, text, JSON and print sit together below the series. |

New entrant defaults use lilac and sage. The saved draft comparison recognizes the earlier default pair. Existing entrant identities, saved coin faces and match roles survive restoration. The catalog, tournament sequence and League selection engine use their existing data and rules.

## Evidence

The baseline produced 256 passing unit tests and 106 passing browser tests. The coin checkpoint produced 260 passing unit tests and 16 passing focused browser tests before visual work began. Controlled browser draws cover heads and tails, the double click guard, ready-state reload, reload during motion and after reveal, reduced motion and winner-to-actor consistency. New unit coverage also restores an already committed result with the legacy entrant palette.

Local evidence is under `artifacts/cs2-refinement/`.

| Path | Contents |
| --- | --- |
| `before/{chromium,firefox}/` | Baseline Quick Pick, pool, tournament order, veto, side and result captures. The former Quick Pick bypassed the coin scene, so before captures use Tournament mode for that scene. |
| `after/{chromium,firefox}/walk/` | English and Turkish long-name captures. The filenames include the scene, language and viewport width. |
| `after/{chromium,firefox}/cs2/` | Full-page tournament runs, map library, selection, Match Center and export evidence. |
| `after/mobile-review.jpg` and `after/desktop-review.jpg` | Contact sheets from the production preview. |
| `performance.json` | Build totals and all 69 production files verified byte for byte beneath the Pages subpath. |

The review used Chromium and Firefox at 320 × 568, 390 × 844, 430 × 932, 768 × 1024, 1024 × 768, 1440 × 900 and 1920 × 1080. Mobile evidence uses emulated viewports. Physical devices and live hosting were outside this run.

Total built JavaScript grew from 589,701 to 594,725 bytes (+5,024 bytes, 0.85%). CSS grew from 56,686 to 65,562 bytes (+8,876 bytes). Baseline raw sizes come from the previous production manifest. The editor mounts its photographic card list when opened and requests existing thumbnails. The dependency manifest and lockfile have no changes. These figures measure build payloads. Field load time and animation frame rate were unmeasured.

## Final gate

Node 24.18.0 ran the catalog check, lint, strict type checking, unit suite, production build and Playwright suite. All passed. The catalog checker verified 51 entries and 18 photographs. Membership tests verified 13 Competitive maps including Cobblestone, with distinct Premier and Wingman selections.

The final suite passed 261 unit tests and 114 browser tests, split evenly between Chromium and Firefox. Coverage includes complete CS2 BO1, BO3 and BO5 series, Wingman, standalone tools, broadcast, result sharing, Match Center, archive restoration and League workflows. The dedicated long-name walkthrough captured ten scenes at all seven viewports in both languages and both browsers. The final geometry logs recorded zero document-width violations. The card and confirmation checks also assert their actual placement.

The release logs are `catalog.log`, `lint.log`, `typecheck.log`, `unit.log`, `build.log` and `release-e2e.log` under `artifacts/cs2-refinement/`. No push or deployment was performed.
