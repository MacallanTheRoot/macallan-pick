# Match-day experience

## Baseline

The sprint started from the clean `10f7aae` checkout. Node 24.18.0 and npm 11.16.0 reproduced 261 passing unit tests and 156 passing Playwright cases. The WebP inventory contained 18 photographs with 18 thumbnails. The catalog contained 51 selectable entries across 46 level and night-variant IDs. Chromium baseline captures of the selector, Quick Pick, library and tournament setup are in `artifacts/match-day-experience/baseline-*.png`.

The baseline used hash routes under `/macallan-pick/`, game scopes in the header and a document-level theme token set. CS2 had a Quick Pick home, tournament setup, library, live arena, local Match Center, read-only broadcast tab and portable results. Its workspace held drafts, saved pools, one editable match and archives under an exclusive editor lease. The veto engine already replayed frozen pool IDs, automatic deciders and side entitlements. League used its own independent record, official event-specific presets, game identities and selection engine. The team profile registry, animated coin presentations, local photo retries and Legal & Credits screen were present.

The baseline browser review found the largest photo gap in Wingman. It also found a sticky mobile setup action strip that could sit over form inputs and a library that repeated current status on most cards. The sprint kept the existing CS2 typography and palette. It put photography and match status first, restored clear form flow at mobile widths and wrapped long names in tournament setup.

## CS2 asset and map review

| Scope | Entries | Before | After |
| --- | ---: | ---: | ---: |
| Entire catalog | 51 | 18 | 21 |
| Currently playable catalog entries | 27 | 18 | 21 |
| Competitive matchmaking | 13 | 13 | 13 |
| Premier | 7 | 7 | 7 |
| Active Duty | 7 | 7 | 7 |
| Wingman | 8 | 0 | 3 |
| Archived | 24 | 0 | 0 |

The staged app 730 Steam feed and Valve news index were reviewed through December 7, 2026. The last map rotation in that window added Cobblestone to Competitive, Casual, Wingman, Deathmatch and Retakes on November 17. The November follow-ups addressed fixes, and the July 8 Active Duty change still provides the current Premier rotation. The catalog membership stayed at the last reviewed snapshot. Cobblestone remains in its matchmaking pools and has a distinct Wingman selection ID. Saved and historical selections retain their original map IDs. [Valve news](https://www.counter-strike.net/news/CS2) · [Cobblestone update](https://store.steampowered.com/news/app/730/view/687522235410286587) · [November 23 follow-up](https://www.counter-strike.net/newsentry/694278269818635488) · [July 8 rotation](https://store.steampowered.com/news/app/730/view/1836506165581825)

The new Wingman crops show Nuke B, Overpass B and Vertigo A. All use Valve game assets from the pinned image index and the project's documented noncommercial fan-work basis. Each full-level image depicts the relevant playable Wingman bombsite. The 13 Competitive map emblems use the same reviewed asset index. The inventory records actual source URLs, owners, dates, permissions, output dimensions, SHA-256 hashes and withheld status. Both browsers decoded 55 files on the development and production origins. [Map asset inventory](map-assets.json) · [Third-party notices](../THIRD_PARTY_NOTICES.md) · [Valve fan-work terms](https://store.steampowered.com/subscriber_agreement/#2)

Debris, El Dorado, Poseidon and Pool Day need a verified usage grant for a specific image. The full-map photographs for Inferno and Cobblestone remain visible in Competitive, and the distinct Wingman cards use original geometric fallbacks while their playable-area photographs are pending review. All 24 archived rows use fallbacks. Community author pages and extracted artwork helped identify candidates and did not supply a verified redistribution grant. [Debris Workshop page](https://steamcommunity.com/sharedfiles/filedetails/?id=3539217452) · [El Dorado Workshop page](https://steamcommunity.com/sharedfiles/filedetails/?id=3408790618) · [Poseidon Workshop page](https://steamcommunity.com/sharedfiles/filedetails/?id=3522144043)

## Operator and viewer workflows

- **Timing.** Tournament options expose separate ban, pick and side limits. Unlimited is the fresh-install default. Organizers can pause, resume or reset the current turn. Expiry is advisory and permits the same decision. The deadline persists across reload and advances through browser throttling. Automatic deciders resolve in the existing replay. The clock readout updates independently of the board.
- **Keyboard.** Arrow keys move among enabled arena cards. Enter or Space selects a card. Enter on the confirmation button commits it. Escape cancels the pending choice or closes the active dialog. Ctrl/Cmd+Z undoes an eligible decision. **?** opens help in the arena and **F** toggles fullscreen in presentation. Text fields and modals retain normal keyboard behavior.
- **Sound and motion.** Audio starts disabled. The settings gear provides volume, preview and an optional warning at five seconds. The synthesizer opens only after an enabled user gesture. Committed operator actions and live countdown transitions trigger sounds. League uses the shared audio infrastructure and its own timbre. VALORANT has a settings preview only. System motion is respected, and reduced motion can also be selected explicitly.
- **Tournament setup.** Optional tournament name, match name, stage, organizer and raster logo sit under advanced options, alongside branding, seeds and rules. Locking the match copies the draft and timing policy. Quick Pick stays unlimited. New coin designs are game-themed, classic or team emblem. Appearance is separate from the saved toss and role assignment.
- **Broadcast and export.** The CS2 broadcast shows tournament branding, both entrants, active turn, timer, map states, series order and CT/T. League has a themed view of its selection history, current decision and organizer-recorded outcomes. The views follow the same browser profile and origin. The CS2 PNG keeps 1920 × 1080 and loads only its final map photographs and logos on the result route, supporting download after the result is open offline. Ownership, sides, decider and developer credit appear on the graphic. Text, JSON, print and compact share links remain available.
- **Local personalization.** Favorites feed an optional compatible saved pool through the existing pool writer. A star toggles membership in the favorite collection alone. Match Center shows completed veto counts, formats, picks, bans and assigned sides drawn from local CS2 records. Copies of the same dated result count once. These totals describe veto decisions.

## Verification and performance

The final gate passed `npm ci`, catalog validation, lint, strict type checking, 268 unit tests, the production build and 176 Playwright cases under `/macallan-pick/`. npm audit reported zero vulnerabilities. The visual tests captured no unexpected console errors, page exceptions or failed network requests.

The evidence is organized by browser and viewport under `artifacts/match-day-experience/{chromium,firefox}/{320,390,430,768,1024,1440,1920}/`. Numbered captures cover the selector, Quick Pick, Wingman library, setup, timing configuration, coin states, active and expired clock, CT/T, broadcast, result, insights, settings and League. The 390- and 1440-pixel live arena captures include Turkish and long names. The PNGs are 1920 × 1080 files created by the application's download action. Axe was run on the public routes and the timed arena, preferences and presentation at 390 pixels.

| Build measure | Baseline | Sprint |
| --- | ---: | ---: |
| Initial JS bundle | 487,508 B | 498,875 B |
| All JS chunks | 614,710 B | 649,125 B |
| All CSS files | 72,017 B | 78,148 B |
| Full-size photos and thumbnails | 1,191,500 B | 1,408,966 B |
| Map emblems | 0 B | 54,342 B |

Sizes are exact on-disk bytes. In five fresh 390-pixel Chromium contexts per build, median selector first contentful paint on localhost was 108 ms at baseline and 112 ms after the sprint. The selector made 10 resource requests in each build and transferred 148,395 and 151,868 JS bytes respectively. It fetched zero catalog assets. The first library sample used 131,294 photo bytes in both builds and added 54,342 emblem bytes. These timings describe local preview. Per-run values and gzip estimates are in `artifacts/match-day-experience/browser-performance.json` and `build-sizes.json`. Settings, League, the Map Library and production broadcast have independent route or interaction chunks. Selector requests cover the application shell, fonts and game entry artwork. Web Audio initializes on an enabled gesture. Countdown reads update at visible second boundaries, and the timer persists only state changes. PNG preparation is limited to the final one to five maps and the applicable logos. The production test suite exercises a BO5 PNG download with the browser offline after the result has opened.

## Publication status

The local source candidate is built from the sprint's verified tracked tree. Keep the earlier `5399a38` workspace as a historical snapshot. The new candidate lives at `artifacts/publication/macallan-pick-match-day`. The original development repository retains its full history. Candidate preparation strips history by exporting the tracked tree and checks its Git tree hash before handoff. Generated artwork caches, local screenshots, artifacts, historical raw Riot assets and environment files stay outside the candidate.

CS2 and League are local release candidates. Public release requires a maintainer decision for the original-code license, Riot product registration and the publisher terms for public source and site distribution, plus approval of the intended publication destination. VALORANT remains a read-only reference workspace. [Release checklist](RELEASE_CHECKLIST.md) · [Riot registration brief](RIOT_REGISTRATION.md)
