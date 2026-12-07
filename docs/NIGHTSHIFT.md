# Macallan Pick nightshift

The six tasks run in sequence from release candidate `93cf86bcb723`. The CS2 release target is December 9, 2026. League of Legends targets December 11, 2026. VALORANT is postponed.

| Task | Status | Local implementation commit |
| --- | --- | --- |
| 01 · Product redesign and UX architecture | Complete | `e959224e52ee` |
| 02 · CS2 map intelligence and visual library | Complete | `62bdeae0b009` |
| 03 · Tournament arena and coin toss | Complete | `55db2b7e2585` |
| 04 · Match center and CS2 release candidate | Complete | `b84239fd67d0` |
| 05 · League of Legends series selection | Complete | `e47ea7fc3417` |
| 06 · Production hardening and final QA | Complete | `47ba0dab6d7d` |

## Working agreement

Start each task from the previous verified local commit. Read the working tree, retain successful changes and preserve user files. Implement the assigned task, run its unit and browser checks, inspect rendered screens and resolve regressions before committing. Update this ledger with the exact commands, results, screenshot locations, outstanding issues and implementation hash. Keep local artifacts under the ignored artifacts directory. Pushing and deploying require explicit approval.

## Task 01 audit and decisions

| Observation at the baseline | Implemented change |
| --- | --- |
| Home offered a setup entry but gave returning players little indication of a saved draft or active veto. | Show New match, Continue draft, Resume match or the finished result according to local state. Confirm replacement of existing progress. |
| Team branding, seeds and tournament rules competed with names and format. On mobile, the primary action came after a long form. | Put the team panels and series choices first. Offer a default coin toss and a quick start with the shown pool. Move optional settings and sequence detail into a disclosure. |
| Moving between team setup and the pool library obscured the next step. | Keep a dedicated guided pool step, a separate browsable library and a persistent draft. Show the current step and an explicit return path. |
| A mismatched pool or empty filter result could leave the player unsure how to proceed. | Offer a specific compatible rule change for approval, inline validation and a clear-filters recovery action. |
| Compact labels and technical typography made ordinary controls harder to scan. | Use system sans-serif controls, condensed headings, larger touch targets and a compact progress strip with accessible stage names. Give side selection its own focused view. |
| The lengthy footer gave publisher notices equal prominence with primary controls. | Place the developer credit and Credits & Legal in the footer. The home page retains the Riot notice beside the relevant titles. Credits includes attribution and license links. |

Use hash navigation under the existing Pages base path. The guided route is `#setup/pool`, map links use `#pools/<map-id>` and attribution uses `#credits`. Existing setup, pool, match and sheet entry points remain available. The optional draft marker is compatible with the v2 workspace. Setup changes persist during navigation. Once the toss or order is committed, returning to Home preserves the match. Team order and per-map sides remain independent. The veto engine, map catalog and dependency lockfile remain on their existing release-candidate versions.

## Verification and handoff

The release checks for Task 01 are `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npm run test:e2e`. All passed locally. Vitest passed 45 tests. Playwright passed 12 tests, including complete BO3 workflows at 320, 390, 768, 1024, 1440 and 1920 pixels. Coverage includes BO1 and BO5, draft and active-match resume, back navigation, explicit rule changes, safe replacement, language switching and credits links.

Local visual evidence is in `artifacts/nightshift/01/before/` and `artifacts/nightshift/01/after/`. The latter covers Home, team setup, map pool, coin toss, live veto, side selection and results at every target width, plus Turkish credits. Baseline evidence includes fresh mobile and desktop captures alongside the previous CS2 screenshot set.

No known blocker for the next task. Browser coverage is Chromium. Physical-device and player usability testing remain outside this verification. Publication remains a separate release decision.

## Task 02 · CS2 map intelligence and visual library

Started from `d474f362dc7e`. The audit confirmed 46 existing entries, 22 current and 24 archived, with 17 photographs. The reviewed catalog adds five selectable Wingman layouts linked to existing Valve level IDs. It now contains 51 entries, 27 current and 24 archived. Every prior ID remains usable. The Premier preset is independently checked against its queue snapshot.

Map cards now support alias and level-ID search, availability and mode filters, sorting and selection by matching results. Map details expose provenance and Workshop references. The selected-map review supports individual removal on touch devices. Compatibility guidance uses the existing series sequence to count manual actions, including side choices. Map-only rules still require an explicit choice.

Named pools and local maps support editing, duplication and confirmed deletion. The versioned JSON exchange includes portable local map definitions and leaves uploaded images on their originating device. Existing workspace v2 saves need no migration. Saved pool references protect local maps from deletion, and a stored match protects its local maps from edits and deletion.

The asset inventory contains 18 reviewed photographs with two WebP sizes each. The new Cobblestone view is Valve's CS2 announcement poster. Twenty-eight community images await confirmed redistribution rights, and five Wingman layouts await layout-specific views. These entries remain selectable. The full images total 1,060,206 bytes. The 320-pixel set totals 131,294 bytes. Chromium requested only thumbnails on opening the library at 390, 768 and 1440 pixels. Network measurements and screenshots are in `artifacts/nightshift/02/`.

Validation included `npm run catalog:inventory`, `npm run catalog:check`, `npm run catalog:candidate`, lint, strict type checking, 58 Vitest tests, the production build and 19 Playwright tests. The browser coverage includes pool and map CRUD, JSON round trips, invalid imports, active-match protection, failed thumbnails, Turkish controls, mobile selection review and the existing complete veto flows. Catalog candidates are local review artifacts. No runtime feed or deployment change is required.

The remaining photography limitations and per-entry evidence are recorded in [Data sources](DATA_SOURCES.md) and the [asset inventory](map-assets.json). There is no known functional blocker for Task 03.

## Task 03 · Tournament arena and coin toss

Started from `edd6e9288de3`. Team identity now includes an editable tag, one of four original emblems, an optional uploaded logo, color and optional seed. Local profiles can be saved by name and loaded into either entrant slot. The team snapshot travels with the entrant when swapped and stays fixed after the match starts.

The toss assigns faces before the flip, writes one cryptographic result to the workspace, then runs a 680 ms presentation. Both visible result text and accessible announcements wait for the reveal. Reload restores the stored result, and reduced motion skips the animation. The custom direct-start rule maps the winning entrant to whichever role performs the first manual action. The Major sequences and the side entitlements remain those in Valve’s published procedure.

The Unslop review found that the small coin lacked a distinct reverse, map cards committed on the first touch, and ownership and history competed for space. The replacement uses an engraved brass and silver coin, opposing team panels, photo cards, a separate series list and a sticky confirmation bar. Selection can be changed or canceled before commit. Each side option shows the complementary team assignment. History and sequence details are available during play, and reopening a completed result for undo requires confirmation.

Local review images are in `artifacts/nightshift/03/`. They cover the ready coin at six widths, the spinning and revealed states, a pending selection, bans, picked maps, side choice and results. The browser suite checks full BO1 and BO5 matches at 390 and 1440 pixels and BO3 at 320, 390, 768, 1024, 1440 and 1920 pixels.

The toss is local to one browser. Independent verification would require a separate protocol. The visual and keyboard review used Chromium, including emulated reduced motion.

### Recovery verification · December 7, 2026

The recovery retained the interrupted implementation. The original ready-coin screenshots showed the loading screen at the reviewed widths. The BO3 browser test now waits for the Flip coin button before checking the layout and capturing that screen. The original images are preserved locally in `artifacts/nightshift/03-recovery/original/`.

| Command | Local result on Node 24.18.0 |
| --- | --- |
| `git diff --check` and `git diff --cached --check` | Passed |
| `npm run catalog:check` | Passed, 51 entries and 18 verified photographs |
| `npm run lint` | Passed |
| `npm run typecheck` | Passed |
| `npm test` | 201 tests passed across 4 files |
| `npm run build` | Production build passed |
| `npm run test:e2e` | 26 Chromium tests passed in 44.0 seconds |

Visual review covered setup, pool, veto, side choice and results at 390, 768 and 1440 pixels. The corrected ready-coin captures show the face assignments and flip button at all six widths. See `artifacts/nightshift/03/` for the full screenshots and `artifacts/nightshift/03-recovery/playwright-final.log` for the final browser run. No known blocker remains for Task 04.

## Task 04 · Match center and CS2 release candidate

Started from `b7ce8ba6f93a`. Implementation `b84239fd67d0` passed the local CS2 release gate on December 7, 2026. The match center supports a separate draft alongside an active veto, immutable completed series, duplication, rematches and confirmed archive deletion. Result sheets prioritize map order, expand to show the full history and export landscape PNG, JSON, text and print. Configurations and compatible historical results can be imported with a preview.

The persistence review covered the legacy sheet, the v2 workspace, saved profiles, pools, map images, logos and veto history. The v3 migration reuses the original storage key and commits with one atomic write. The release suite exercised conflicting tabs, interrupted or failed saves, missing storage access, corrupt input, an unsupported version and user-confirmed recovery with an external backup under quota pressure. Existing historical records without timestamps display an unknown date.

| Command | Local result |
| --- | --- |
| `npm ci` | Node 24.18.0, npm 11.16.0, checked-in lockfile, zero vulnerabilities reported |
| `git diff --check` and `git diff --cached --check` | Passed |
| `npm run catalog:check` | 51 entries and 18 verified photographs, including both image sizes |
| `npm run lint` and `npm run typecheck` | Passed |
| `npm test` | 206 tests passed across 5 files |
| `npm run build` | Production build passed |
| `npx playwright install chromium` | Chromium available |
| `CI=1 npm run test:e2e -- --reporter=list` | 31 Chromium tests passed in 53.0 seconds against a fresh production preview under `/macallan-pick/` |

The first-time review followed Home through team setup, pool selection, coin toss, veto, sides and sharing. It covered keyboard focus, mobile actions, language persistence and returning to an in-progress match. The review corrected a false draft indicator after reload and improved word wrapping on the shared PNG. Browser sessions covered all six BO3 widths, BO1 and BO5, a 51-map map-only veto, an archived map without photography, uploaded assets and a rematch alongside a separate draft.

The visuals are in `artifacts/nightshift/04/`. The center, coin, board, side selection and result were inspected at 390, 768 and 1440 pixels. `veto-bo5.png` is the full 1920 × 1080 offline export. `planned-series.pdf` includes the complete veto history when printed from the concise view. `playwright-final.log` records the final browser run. The catalog and asset inventory remain on the reviewed December 7 snapshot.

**Verdict:** No known critical CS2 flow remains broken. The local release candidate is ready for maintainer review and development can move to League. Publication still requires approval of the original-code license, a release decision and the intended GitHub destination. This checkout has no Git remote configured. Browser automation covered Chromium. Portrait PNG and physical-device verification are outside this candidate. [Release checklist and publication commands](CS2_RELEASE.md) · [Portable match format](MATCH_FILES.md)

## Task 05 · League of Legends integration

Verified locally on December 7, 2026 for the December 11 release target. Nightshift 04 had passed its CS2 release gate. Implementation commit `e47ea7fc3417` adds a dedicated League desk, versioned local workspace, reusable team profiles, separate side and pick-order choices, manual results, corrections, Match Center archives and plaintext, JSON, print and 1920 × 1080 PNG output. The League and CS2 workspaces can be edited in separate tabs at the same time.

The Worlds 2026 semifinals/final BO5 preset opens with a coin toss. The LEC 2026 Spring/Summer regular-season BO3 preset accepts the league’s assigned opening team. In both presets the previous game’s loser has First Selection thereafter. Event officials retain responsibility for private submissions. Users can explicitly configure other procedures under custom rules, including BO1. Rule editions, dates, source links and stage exceptions are in [Game rules](GAME_RULES.md). [Asset and source record](DATA_SOURCES.md)

| Command | Local result |
| --- | --- |
| `git diff --check` and `git diff --cached --check` | Passed |
| `npm run catalog:check` | 51 entries and 18 verified photographs |
| `npm run lint` and `npm run typecheck` | Passed |
| `npm test` | 238 tests passed across six files |
| `npm run build` | Production build passed under Node 24.18.0 |
| `CI=1 npm run test:e2e -- --reporter=list` | 38 Chromium tests passed in 1.1 minutes against the production preview under `/macallan-pick/`, including all 31 previous tests |

Browser sessions covered BO1, BO3 and BO5, complementary assignments, manual outcome correction, archiving, reload, profiles, Turkish language persistence, exports and simultaneous CS2/League edits. Setup, arena and result captures at 320, 390, 768 and 1440 pixels are in `artifacts/nightshift/05/`. The desktop, tablet and mobile visual review led to showing the opponent’s assignment directly on each selection button. The directory also holds the finished `series.png`, `series.pdf`, `series.json` and final build and Playwright logs.

**Release verdict.** The League candidate passed the local gate and CS2 remains green. Browser automation covered Chromium. The original-code license and publication decision remain with the maintainer. VALORANT remains unavailable.

## Task 06 · Final release gate

Implementation `47ba0dab6d7d` passed on December 7, 2026. Both games are ready for maintainer release review. The final run used Node 24.18.0, npm 11.16.0 and the checked-in lockfile. Clean installation, dependency audit, catalog validation, lint, strict type checking, 240 unit tests, production build and 96 Playwright tests passed. Chromium and Firefox each ran 48 browser tests against `/macallan-pick/`. The site served all 65 build files byte-for-byte. The catalog contains 51 entries and 18 reviewed photographs.

Nightshift 06 bounds image dimensions before decode, excludes unresolved Riot artwork, reduces homepage image transfer, exposes complementary League assignments to screen readers and removes transient feedback from printed results. Screenshots at the seven release sizes and the final logs are under `artifacts/nightshift/06/`. WebKit lacks required host libraries. Publication awaits repository configuration, the original-code licensing decision and explicit release authorization. [Six-shift report and verification commands](NIGHTSHIFT_REPORT.md) · [Release checklist](RELEASE_CHECKLIST.md)
