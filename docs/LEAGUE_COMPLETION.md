# League of Legends completion

Release sprint 02/03 starts from the verified VALORANT commit `9d255b6`. The baseline audit covered the League Home, Maps, legacy sheets, independent First Selection, event presets, versioned series events, team profiles, Hextech-style coin, local writer lease, broadcast and existing sheet exports. The integration extends that series engine and its storage key. Existing CS2, VALORANT and League selection-only records remain readable.

## League workflows

| Route under `#/league` | Workflow |
| --- | --- |
| Home and `/quick` | Start with Demacia and Noxus, choose BO1/BO3/BO5 and the entitlement method, and record side and pick order without a champion draft. |
| `/tournament` | Choose the fixture rules, champion mode and data patch. Optional controls cover organizer exclusions, team and tournament logos, and the draft clock. |
| `/maps`, `/champions` | Summoner’s Rift is the competitive map. The separate library searches official champion names, titles and asset aliases, and reflects Draft availability when a series is active. |
| `/match`, `/draft` | Record First Selection each game, lock the four phases of a tournament draft, optionally assign positions, then manually record the winner. |
| `/matches`, `/result/:id`, `/shared/:token` | Resume a draft, view archived series, import validated League JSON or open a read-only result. |
| `/broadcast` | Follow the current draft, team picks and bans, sides, restrictions, clock and recorded results on the same origin and browser profile. |

Quick Selection preserves the existing setup controls and legacy `#league` bookmark. The desk uses public Data Dragon assets and records organizer-entered decisions in the browser.

## Reviewed rules

Riot introduced independent First Selection in 2026. The entitled team chooses either its side or its draft priority. The opponent chooses the remaining category. Each map side and each draft position belongs to exactly one team. Red Side can have First Pick. The local custom side-coupled option models organizers that expressly use that older relationship. [2026 season announcement](https://lolesports.com/en-GB/news/season-start-2026-lol-esports)

The 2026 LEC Official Rulebook v3.1, dated May 18, gives the order in §7.8.6. In the table, A is the team with First Pick and B has Second Pick. The 2026 International Events Competition Ruleset v1.1 also specifies a snake draft in §4.5.4. The former 2019 LCS rulebook illustrates the historical color-coupled sequence. [LEC rulebook](https://cdn.sanity.io/files/dsfx7636/news_live/0f4dfef1847940147e991c54e9228f6dbe2787b6.pdf) · [International rules](https://cdn.sanity.io/files/dsfx7636/news_live/d29e446e0a0d0813a8caaae1d2817dd82cfe79c6.pdf) · [Historical LCS rulebook](https://nexus.leagueoflegends.com/wp-content/uploads/2019/01/2019-LCS-Rule-Set-v19.3_uh6o67g0zd58db0o5p08.pdf#page=31)

| Phase | Order |
| --- | --- |
| First bans | A B A B A B |
| First picks | A B B A A B |
| Second bans | B A B A |
| Second picks | B A A B |

| Preset | Scope and entitlement |
| --- | --- |
| LEC 2026 Spring / Summer regular season, v3.1 | BO3 hard Fearless, §§6.3.2–4, 6.8, 6.9, 7.8. Organizer enters the team assigned by officials for the fixture. Later entitlement goes to the previous game’s loser. The operator selects the fixture patch and any additional exclusions communicated by officials. [LEC rulebook](https://cdn.sanity.io/files/dsfx7636/news_live/0f4dfef1847940147e991c54e9228f6dbe2787b6.pdf) |
| Worlds 2026 semifinals and final, v1.0 | BO5 on competition patch 26.20 (§5.1) with the 16.20.1 Data Dragon roster. The opener uses an allowed coin toss, later entitlement goes to the previous game’s loser (§4.1.4.4.2 and §4.1.4.6). The preset verifies those aspects. Tournament Draft asks the operator to set the local champion mode for the fixture. Other Worlds stages have different entitlement and remain outside this preset. [Worlds rulebook](https://cdn.sanity.io/files/dsfx7636/news_live/faa5ce974e58615911fbee931c6123e2785a8b46.pdf) |
| Custom organizer rules | BO1, BO3 or BO5. Choose independent or side-coupled selection, opening priority, the next game’s entitlement and Standard, hard Fearless or Custom Draft. The custom mode can explicitly carry normal bans forward. |

The 2025 First Stand primer established hard Fearless picks for both teams and ten ordinary bans per game. The archived 2025 side-entitlement process preceded independent First Selection. The 2026 season announcement confirms that First Stand 2026 used BO5 and Fearless Draft. Event-specific entitlement rules still apply. [2025 First Stand primer](https://lolesports.com/en-US/news/fst-2025-primer) · [2026 season announcement](https://lolesports.com/en-GB/news/season-start-2026-lol-esports) · [Competitive Operations library](https://competitiveops.riotgames.com/en-US/library?game=lol)

Official private preference submissions, competition clock penalties, champion trades, hardware faults, bans forfeited in officiated matches and match adjudication remain with officials. A standard local draft requires all ten bans and ten picks. Optional role assignments are manual record annotations. Role, team identity, side and pick priority never limit eligibility.

## Data Dragon and licensing

As of 7 December 2026, Riot’s version list and standard champion resources identify **16.23.1** as the latest available Data Dragon data, corresponding to patch **26.23**. The current and Worlds snapshots each contain **173** standard champions in **en_US** and **tr_TR**. Both snapshots come from the base game’s standard champion endpoint. Each entry records Riot’s stable numeric key, asset token, official names and titles in both languages, a square portrait filename, dimensions, byte count and SHA-256 hash. Snapshots also record the source URLs, verification timestamp and Riot ownership. The 173 portraits have the same reviewed bytes across both patches. [Data Dragon versions](https://ddragon.leagueoflegends.com/api/versions.json) · [Riot developer resources](https://developer.riotgames.com/docs/lol#data-dragon) · [26.23 patch notes](https://www.leagueoflegends.com/en-au/news/game-updates/league-of-legends-patch-26-23-notes/)

`npm run champions:candidate` stages the latest advertised standard patch. `npm run champions:candidate -- 16.23.1` stages a particular official version. The script retrieves only the two standard champion summaries and their listed square portraits, validates their keys and dimensions, and writes the dated candidate under `artifacts/league-catalog/<version>/`. After reviewing the candidate, add the snapshot in `src/data/champions/`, append its numeric IDs to `versions.json`, and update the latest pointer when appropriate. Keep every version referenced by saved records. `npm run catalog:check` validates the index, provenance and any cached bytes. A failed fetch or validation leaves the checked-in data and existing cache intact. Build preparation retrieves and verifies the pinned bytes before writing to `artifacts/publisher-art/league/`.

The running app uses same-origin hashed images from the built product, including for the canvas export. New matches freeze their selected data version and organizer exclusions. The first page shows 30 lazy-loaded cards and every search covers the full catalog. The app uses no assumed role classification. Organizer restrictions are recorded from the fixture and remain distinct from normal bans and Fearless restrictions. Riot supplies restrictions to participating teams and can change them during events, so the publisher roster is eligibility input rather than an event allowlist. [Worlds restrictions §5.1](https://cdn.sanity.io/files/dsfx7636/news_live/faa5ce974e58615911fbee931c6123e2785a8b46.pdf)

Portraits are used as part of the independent noncommercial utility under Riot’s fan-project and developer policies. Provenance and notices are available in Legal & Credits, in the library and in exported graphics. The Developer Portal requires product registration and auditing, including new features. The maintainer owns those decisions and submissions. [Riot fan policy](https://www.riotgames.com/en/legal) · [Developer product policies](https://developer.riotgames.com/policies/general) · [Registration brief](RIOT_REGISTRATION.md) · [Third-party notices](../THIRD_PARTY_NOTICES.md)

## Persistence and corrections

The existing version-1 League workspace stores a typed event history and, when drafting, the patch, exclusions, local mode and optional clock state. Earlier records have no drafting configuration and replay as selection-only series. An editor lease and serialized-state check protect the atomic browser write. Only operator routes acquire the League writer lock.

Draft replay checks the active actor, phase and champion availability on each action. Hard Fearless eligibility comes from picks committed in earlier played drafts. Normal bans stay in their game unless the custom carry-ban rule is enabled. A pending highlight stays in the view. A completed draft and organizer-recorded outcome are required to open the next game. A recorded win opens the next game or completes the series at one, two or three wins for BO1, BO3 and BO5.

Undo removes the most recent eligible action. The explicit **Reopen draft** action rewinds the selected game to its last lock and, after confirmation, removes that lock, its result and all dependent later events. Archived and shared results are read-only. The optional timer begins with the current actionable draft turn, persists a deadline or paused duration and leaves the choice open at expiry. Audio retains the shared disabled default.

The existing League JSON version and game marker stay compatible. Imports validate the authoritative series, champion version, draft sequence, game results and bounded raster logos. Imported completed records go into the archive, and unfinished records can resume when the workspace has no active series. Shared links omit uploaded logos and the editable clock, and decode into a validated read-only record. Both graphics and text export reflect organizer-entered results. The single-game PNG includes portraits, normal bans, assigned sides, draft order and detailed Fearless restrictions. The series PNG summarizes each completed draft, shows restrictions by game count and labels wins when recorded.

## Visual review

The initial screen paired a two-column setup with a small map icon and the independent First Selection desk. The revised Home gives Quick Selection and Tournament Draft distinct entry actions. The draft workspace uses the established slate and gold palette. Portraits supply the color, while a gold turn border and explicit phase and actor labels identify the decision. Separate side labels carry Blue and Red. On mobile the entrant panels compact into two columns and the confirmation control follows the current selection.

Playwright generated 92 review screenshots in Chromium and Firefox at 320, 390, 768 and 1440 pixels under `artifacts/league-completion/<browser>/<width>/` and `<browser>/fearless/`. The visual workflow covers the League Home, Quick Selection, First Selection, library, tournament setup, Standard Draft, pending interaction, live broadcast, summary, progression and 1920 × 1080 export. A separate Fearless run captures the later-game roster, its restriction source and the series graphic.

## Performance and asset checks

The Vite entry grew from 156.37 kB gzip at `9d255b6` to 159.18 kB gzip. The lazy champion grid adds 8.08 kB gzip JavaScript and 2.02 kB gzip CSS. The live draft adds 3.04 kB gzip JavaScript, and the selected patch data adds 15.66 kB gzip. Quick Selection loaded no draft-specific resources in either Chromium or Firefox. Vite reported the existing-size-class bundle warning for the 514.76 kB minified shared entry.

The output contains 173 unique Riot images (4,866,217 bytes) across the two verified sets, since their portrait bytes are identical. The first 30 champion tiles use 826,892 bytes of original PNGs when fully loaded. All 173 portraits decoded at 128 × 128 in both browsers under the production Pages path. The first 30 also decoded in Vite development. Measurements are recorded in `artifacts/league-completion/portrait-measurements.json`.

## Quality checks

`npm run catalog:check`, `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` passed with Node 24.18.0 and npm 11.16.0. Vitest passed all 323 tests across 13 files. `npm run test:e2e -- --workers=2 --reporter=line` passed all 216 tests in Chromium and Firefox against the `/macallan-pick/` production preview, including the existing CS2, VALORANT and League regression suites.

## Public release

Sprint 02 is verified locally under `/macallan-pick/`. Public release still requires the maintainer’s software-license and deployment decision, Riot registration and audit, and review of the integrated use of publisher artwork.
