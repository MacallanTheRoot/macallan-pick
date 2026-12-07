# VALORANT integration

Release sprint 01/03 began from `6f17d7d` on a clean `main`. The evidence review was completed on 7 December 2026. Public release still requires the maintainer’s approval and Riot product review.

## Baseline and implementation

The baseline had a game selector, VALORANT theme, read-only rotation, original entrant emblems and a Radianite-style coin. CS2 had the live Quick Pick and tournament workflows. League had a separate series engine and local workspace. The audit also covered the shared map veto primitives, deadlines, sound, preferences, team identities, upload handling, broadcast subscription, exports and asset manifests.

VALORANT uses the existing shell, theme, team profiles, upload controls, artwork fallback, coin, clock, audio, keyboard help and broadcast infrastructure. The game-specific rules and workspace live in `src/features/games/valorant/` and `src/features/valorant/`. The canvas renderer, file downloads, raster import validation and share encoding are also used by CS2 through its existing entry points. League continues to track its own draft and game outcomes.

| Route under `#/valorant` | Workflow |
| --- | --- |
| Home, `/maps`, `/matches` | Start or resume a match, browse verified pools and favorites, manage local drafts, results, profiles and pools |
| `/quick`, `/setup` | Editable default teams, named presets, BO1/BO3/BO5, saved/custom pools and full sequence preview. Setup additionally exposes tournament metadata, a logo, timers and per-match mute. |
| `/coin`, `/match`, `/veto`, `/side` | Animated toss or priority choice, resume, confirm map decisions, choose complementary sides, undo or reset |
| `/result`, `/result/:id`, `/shared/:token` | Active summary, archived summary and portable read-only result |
| `/broadcast` | Live same-origin record, map order, team branding and optional countdown in a read-only tab |
| `/tools/coin`, `/tools/randomMap`, `/tools/randomSide` | Standalone coin, map and side draws |
| `/legacy-sheet` | Existing VALORANT foundation sheet, when present |

## Map and asset evidence

| Scope | Reviewed membership | Provenance |
| --- | --- | --- |
| Competitive, live through 13.11 | Abyss, Bind, Corrode, Haven, Lotus, Sunset, Summit | 13.00 introduced Summit and returned Sunset. 13.04 replaced Breeze with Abyss. 13.08 replaced Ascent and Split with Bind and Corrode. 13.09, 13.10 and 13.11 carried forward this membership. The effective rotation patch remains 13.08. [13.00](https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-13-00/) · [13.04](https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-13-04/) · [13.08](https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-13-08/) · [13.09](https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-1309/) · [13.10](https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-13-10/) · [13.11](https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-13-11/) · [Full rotation table](https://wiki.playvalorant.com/en-us/Maps) |
| Premier V26 Act 6 | Bind, Corrode, Sunset, Haven, Summit, Abyss, Lotus, in weekly order | Riot’s schedule spans 21 October to 5 December and lists playoffs on 6 December. The library shows eligibility for this completed stage. Weekly or regional match windows are set by Premier. [Riot announcement](https://x.com/VALORANT/status/2110400239605895330) · [Schedule graphic](https://pbs.twimg.com/media/HUkRiF1aMAAmJ_0.jpg) · [Riot playoff procedure](https://support.riotgames.com/en-us/valorant/gameplay/premier-playoff-tournaments) |
| Champions Shanghai 2026, 13.05b and 13.05c | Split, Summit, Sunset, Haven, Lotus, Ascent, Abyss | Event rulebook §§6–7. [Champions rulebook](https://cdn.sanity.io/files/dsfx7636/news_live/b476c425bfe9d5235d438ade60674e3e4cac36a9.pdf) |
| Game Changers Championship 2026 | Split, Summit, Sunset, Haven, Lotus, Ascent, Abyss | Championship rulebook §12.11.3. [Game Changers rulebook](https://cdn.sanity.io/files/dsfx7636/news_live/b94688520fbd4bae9a750afbc424aabe7329082a.pdf) |
| 2027 VCT Americas Kickoff NA Qualifier | Abyss, Bind, Corrode, Haven, Lotus, Summit, Sunset | Event rulebook §45. Patch lines vary across phases. [NA Qualifier rulebook](https://cdn.sanity.io/files/dsfx7636/news_live/3c512f7cb9f62b2062abe1244b862ebed09f3b2d.pdf) |
| Standard maps outside Competitive | Ascent, Breeze, Fracture, Icebox, Pearl, Split | Eligible for an organizer’s custom pool. [Riot map gallery](https://playvalorant.com/en-us/maps/) · [Rotation table](https://wiki.playvalorant.com/en-us/Maps) |
| Other modes | District, Drift, Glitch, Kasbah and Piazza for Team Deathmatch. Skirmish A–E, Gauntlet and The Range complete the reference list. | Another 12 entries, giving 25 catalog entries including 13 5v5 Spike maps. The library lists the respective modes with individual sources. Availability may vary with mode and schedule. [VALORANT Wiki map index](https://wiki.playvalorant.com/en-us/Maps) |

Pool snapshots carry the schema version, scope, effective and verification dates, and source URLs. Each tournament has its own stable event ID. Catalog updates are editorial and offline. A failed source fetch, validation or review leaves the last reviewed files and previous build available. Keep historical event snapshots and preset keys immutable. Add a new dated identity for a revised edition so previous saved matches continue to replay against their reviewed rules.

Riot’s official gallery provides 13/13 standard-map photographs, including 7/7 Competitive maps. Each image has a 360px thumbnail and a 720px detail rendition. Summit uses 900px for the home feature. The inventory pins exact source images, provider renditions, rights holder, policies, dimensions and SHA-256 hashes. The acquisition script writes to the ignored publisher-art cache after checking the bytes. Vite serves hashed assets from the same origin, including on Pages, so the PNG exporter can compose approved images on canvas. Local custom and other-mode entries use the original map placeholder when an image is unavailable. [Photograph manifest](valorant-map-assets.json) · [Riot policy](https://www.riotgames.com/en/legal) · [Third-party notices](../THIRD_PARTY_NOTICES.md)

## Verified rules

The 2026 VCT Official Competition Ruleset, last updated 18 December 2025, specifies the shared 2026 procedures in §§4.6.6–10. The VCT27 Rules of the Game, listed by Riot in October 2026, specifies the same map sequences in rules 25–32 and defers unseeded assignment to the event. Tournament presets use the particular rulebook and event pool. [2026 VCT rules](https://cdn.sanity.io/files/dsfx7636/news_live/f600a428dbcb54cff5814750f4c4be2b699d7934.pdf) · [VCT27 rules](https://cdn.sanity.io/files/dsfx7636/news_live/df2d3c161a9878583b3ca7f9c4d95d122bcde8f0.pdf) · [Riot Competitive Operations library](https://competitiveops.riotgames.com/en-US/library?game=val)

| Format | Map sequence | Starting sides and decider |
| --- | --- | --- |
| BO1 | A/B alternate six bans | The remaining map is map 1. A chooses its side. |
| BO3 | A ban, B ban, A picks map 1, B picks map 2, A ban, B ban | The opposing role chooses Attack or Defense immediately after each pick. A chooses on the remaining map 3. |
| BO5 | A ban, B ban, then A/B/A/B pick maps 1–4 | The opposing role chooses after each pick. B chooses on the remaining map 5. |
| Double-elimination grand final BO5 | The upper-bracket entrant makes both opening bans. The four picks otherwise follow BO5. | The upper entrant can select role A or B and keeps both bans. The side and decider procedures follow BO5. |

| Event edition | Presets and priority determination |
| --- | --- |
| Champions Shanghai, 16 September 2026 event rulebook §§2.2, 2.4, 7 | Seven stage choices. BO3 group matches use higher regional seed except group lower finals, which give priority to the upper-bracket entrant. Playoff openers use the group winners. Other BO3 playoff matches give priority to the upper-bracket drop when applicable or use the coin when the rulebook calls for one. The BO5 lower final uses the upper-bracket drop. The BO5 grand final applies the global upper-bracket advantage. The priority team chooses its role. |
| Game Changers Championship, 13 October 2026 library edition §§5.1, 12.11.3–7 | Four choices cover standard BO3, BO5 lower final, BO5 double-elimination grand final and a separately labeled BO1 rulebook procedure. §5.1 schedules the championship itself as BO3/BO5. The BO1 entry reproduces the published §12.11.4 procedure using the event map set. It makes no claim about the actual championship schedule. Higher seed or designated Home entrant has priority when assigned. Otherwise the coin determines priority. The upper entrant gets the double-ban advantage in the grand final. |
| VCT Americas Kickoff NA Qualifier, 30 October 2026 library edition §§1–3, 45–48 and VCT27 rules 26–32 | Six choices cover BO3 open/Swiss, BO3 playoffs, BO3 lower bracket, BO5 upper final, BO5 lower final and BO5 grand final. Enter the event-determined seeds or select coin where applicable. A coin winner chooses a role in Open and Swiss. In playoffs the toss directly determines roles. This desk assigns role A to the winning face’s entrant. In applicable lower bracket fixtures the later upper-bracket drop chooses its role. The NA document gives the global Rules of the Game precedence on conflict, so rules 27 and 32 supply the upper-bracket role choice and two bans for the double-elimination grand final. The NA rulebook assigns timeout randomization to officials. The local optional clock records the countdown and leaves the choice with the operator. |

Custom rules support 1–64 distinct maps with at least the selected series length. The operator controls the opening ban count, initial pick role, picked-map side entitlement and decider entitlement. An organizer can use any reviewed pool as a starting point and include named local maps. In the default custom rules, a manual starter or toss winner gets the first manual action, even when the first action belongs to role B. This covers a single-map BO1 where the only action is choosing a side. Official presets keep their exact pool and format.

Entrant identity, coin face, veto role, map ownership and starting side are independent. Every selected map has exactly one Attack and one Defense team when complete. The shared map engine rejects absent, banned or picked maps and incorrect acting teams. The adapter validates side values and the active map. Replay derives automatic deciders and undo removes one decision at a time. The app records the planned veto and side assignments. Gameplay and match winners are administered separately.

## Storage and match files

`macallan.valorant.workspace.v1` is a versioned local record for a setup draft, active match, named pools, profiles, favorites and archive. Each successful change validates the new record and commits it atomically while the tab holds the VALORANT editor lease. Changing games releases that lease. CS2 and League use their existing keys. A broadcast or shared route takes no writer lease. A toss commits on the Flip action and keeps the result hidden until the animation lands. Reloading during animation reveals the saved face. A reload derives the screen and actions from the validated record. Old VALORANT foundation sheets keep their existing key and legacy link. Unknown or damaged workspace data remains available for raw backup.

The workspace supports 32 archived results, saved pools and profiles per collection and up to three million serialized characters, subject to browser quota. A match stores its own team, rules, pool and decision snapshots. Archive operations and imports preserve the active match and independent setup. The ordinary result export is `schemaVersion: 1`, `game: "valorant"`, `kind: "result"` and the match record. Setup exports use `kind: "configuration"` and the validated config. Imports reject other games, out-of-order actions, duplicate identities and unapproved image formats. The shared fragment contains validated names, format, map order, optional event labels and starting-side roles. Uploads and full match logs stay in the JSON file. [Match file formats](MATCH_FILES.md)

Timers and sounds default to disabled. The optional shared settings can supply timer and coin defaults. An event clock stores the wall-clock deadline or paused remaining time. The timer can reset or expire without selecting a map or side. The standalone randomizers use browser cryptographic randomness and do not create a match.

## Visual review

The Unslop review of the starting shell found an upcoming label above inactive controls, a narrow, soft crop on the right, and a separate identity panel with no action. The finished home presents the two entry actions alongside Summit, with the current rotation directly below. Setup uses a compact entrant editor and quiet field surfaces. The veto and side desks put the current decision above the live sequence, with coral marking the action and original Attack/Defense line icons identifying choices. Mobile cards allow names and Turkish labels to wrap. Side selection shows one large photograph of the current map. Broadcast and the PNG reuse match branding and the map order.

The browser tests generate Home, map library, Quick Pick, tournament setup, coin, active veto, sides, broadcast, summary and exported PNG for Chromium and Firefox at 320, 390, 430, 768, 1024, 1440 and 1920 pixels. Evidence lives under `artifacts/valorant-integration/<browser>/<width>/`. Turkish is exercised at 320, 430, 768 and 1024 pixels. Each capture checks width, and all displayed approved images must decode with positive dimensions. The production tests start from `/macallan-pick/` and use real hash routes and downloaded file bytes.

## Build and performance

Using Node 24 and the checked-in lockfile, the measured Vite entry chunk grew from 153.21 to 156.37 kB gzip against `6f17d7d`, a 3.16 kB increase. The lazy VALORANT route adds 17.19 kB gzip JavaScript and 3.64 kB gzip CSS before shared dependencies. The 26 WebPs add 586,806 bytes to the static output. Home requests the Summit hero and the seven rotation thumbnails, which total 104,650 bytes. Other map photography loads on demand. The production build succeeds with a Vite warning for the 505.03 kB minified entry chunk.

A clean artwork cache downloaded and verified all 29 Riot renditions used across the product. Each of the 26 VALORANT map renditions also decoded at nonzero dimensions in Chromium and Firefox in Vite development and the production Pages preview. The development and preview evidence is in `artifacts/valorant-integration/performance/images.json`.

## Quality gates

The six repository checks passed locally with Node 24.18.0 and npm 11.16.0. The catalog check reported 13 VALORANT standard maps, 12 other-mode entries and 26 reviewed renditions. ESLint, strict TypeScript and the production build passed. Vitest passed 305 tests in 12 files. Playwright passed 204 tests in Chromium and Firefox in 4.1 minutes, including the existing CS2 and League regression coverage. The visual matrix includes 140 PNGs. The match result images are 1920 × 1080 at every viewport.

## Public release

The sprint is local. The current publication brief needs the VALORANT product registration and artwork audit, plus the maintainer’s original-code license and release decision. Official gallery renditions are used in an integrated noncommercial fan work under Riot’s policy. Raw publisher images and generated evidence are excluded from source commits. [Registration brief](RIOT_REGISTRATION.md) · [Third-party notices](../THIRD_PARTY_NOTICES.md)
