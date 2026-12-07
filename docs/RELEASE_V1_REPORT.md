# Macallan Pick release audit

**7 December 2026. Local technical acceptance passed. Public publication is blocked.** The release target remains provisional until the documented gates clear. The development history starts this audit at `0ba6f16`, with the VALORANT integration ending at `9d255b6` and the CS2 match-day baseline at `6f17d7d`. Existing application routes, replay engines, workspaces and tests are part of this audit.

## Game acceptance and data

| Desk | Journeys reviewed | Dated catalog and image coverage |
| --- | --- | --- |
| Counter-Strike 2 | Quick Pick, animated coin, Competitive, Cobblestone, Wingman, BO1/BO3/BO5, map veto, CT/T, summary and exports | 51 catalog entries, 13 Competitive choices, eight Wingman choices and a seven-map Premier and Active Duty pool. 21 photographs with full and thumbnail files and 13 emblems. All 13 Competitive entries have a photograph. Three Wingman layouts have reviewed photographs. |
| VALORANT | Quick Pick, animated toss and both outcomes, current Competitive, custom BO1/BO3/BO5, Shanghai grand-final upper-bracket bans, Attack/Defense, broadcast, result, JSON and read-only sharing | 25 catalog entries, including 13 standard 5v5 maps, seven in Competitive through patch 13.11. All 13 standard maps have two renditions. Other modes use reference entries and fallbacks. |
| League of Legends | Quick Selection, Red Side with First Pick, BO1/BO3/BO5 series, Standard Draft, hard Fearless, LEC regular-season rules, Worlds semifinal/final entitlement, earlier-game corrections and exports | Summoner’s Rift, Data Dragon 16.23.1 and the Worlds roster 16.20.1. Each snapshot has 173 standard champions in English and Turkish and the complete square portrait set. |

Valve’s November update includes Cobblestone in Competitive and Wingman. Riot’s 13.08 rotation with Abyss, Bind, Corrode, Haven, Lotus, Sunset and Summit remains the reviewed Competitive snapshot through 13.11. VCT event pools remain separately dated. Riot’s version index lists 16.23.1 first. [Valve announcement](https://store.steampowered.com/news/app/730/view/1849827110421973) · [Riot 13.08](https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-13-08/) · [Riot 13.11](https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-13-11/) · [Data Dragon versions](https://ddragon.leagueoflegends.com/api/versions.json)

Browser coverage exercises the shared navigation and game themes, faction and region team profiles, timer expiry, keyboard controls, language switching, independent match centers, session restoration, historical migration, safe imports and exports, read-only sharing, broadcast and 1920 × 1080 handoffs. The program retains rulebook scope, including the organizer’s champion mode under the Worlds entitlement preset. [Game rules](GAME_RULES.md) · [VALORANT integration](VALORANT_INTEGRATION.md) · [League completion](LEAGUE_COMPLETION.md)

A supplemental League BO5 with organizer-selected hard Fearless ran all 100 draft turns in each browser and finished 3–2. The prior-game restriction counts were 0, 10, 20, 30 and 40. Both browsers opened the five-game read-only result and produced the 1920 × 1080 series graphic using the pinned 16.20.1 roster.

## Quality and visual review

Node 24.18.0 and npm 11.16.0 installed from the checked-in lockfile with `npm ci`. Catalog validation, ESLint, TypeScript, production build, and all 323 unit tests passed. The separate `npm audit` report contained zero advisories at audit time. A fresh source export installed and built with an empty publisher-art cache.

`npm run test:e2e -- --workers=2 --reporter=line` passed all 216 tests in Chromium and Firefox under `/macallan-pick/`. Additional checks covered 96 route and viewport combinations at 390, 768 and 1440 pixels. Every directly checked route rendered at its intended viewport with no captured page errors, console errors, failed requests or requests to an external origin. The full suite separately exercises legacy bookmarks, smaller screens, keyboard flow, axe checks, storage recovery and result downloads.

The Unslop review examined the existing keyboard and touch layouts, both navigation levels, game homes, libraries, setup, arenas, coin, starting sides, draft, results and Credits. Each game keeps its own palette and imagery, with the accent used to mark the current action. The 224 PNGs and test evidence are local under `artifacts/release-v1/`. The README uses a separate synthetic CS2 capture with the reviewed Valve imagery.

## Performance, assets and security

The final Vite entry is 514.76 kB minified and 159.19 kB gzip. Vite warns above 500 kB minified. The lazy VALORANT workspace is 17.19 kB gzip JavaScript, the champion grid 8.08 kB and the draft view 3.03 kB. A selected catalog adds 15.66 kB gzip. Quick Selection loaded zero draft-specific chunks or portraits in either browser. The portrait grid’s first 30 images used 826,892 bytes when all were loaded. The 173 unique portrait PNGs use 4,866,217 bytes and the 26 VALORANT WebPs use 586,806 bytes.

Chromium and Firefox each decoded all 42 CS2 photograph renditions, 13 CS2 emblems, 26 VALORANT map renditions, 173 champion portraits and five inventoried hero and map images from the production subpath. Every portrait decoded at 128 × 128. Browser instrumentation also verified silent default settings, audio initialization after the explicit preview click and distinct oscillator pitches for all three games.

The production app has no runtime publisher requests or credentials. Independent browser storage keys and writer leases guard game state, and malformed or unknown historical records are preserved for recovery. Uploaded images are bounded and decoded as raster pixels before local storage. Imported image bytes and dimensions are checked. Match schemas, stable IDs and event replay validate imports. Share decoders bound encoded payloads and validate replay or result structure. Imported user text renders through React and result graphics, without executable HTML. Timers use deadline-based clocks, and expiry leaves a manual decision open. Older profiles and session formats remain covered by regression tests.

GitHub Actions definitions resolve to existing release tags. Push and pull request events run CI with `contents: read`. The Pages workflow has a manual trigger, uses a separate checked build and grants page and identity write permissions only to its deployment job. [Workflow files](../.github/workflows/)

## Legal gate

Legal & Credits includes the English Riot Developer Portal boilerplate, localized notices, original art acknowledgments, provenance inventories, font and icon licenses, bundled dependency notices and the linked **Dev by macallantheroot** footer. Valve artwork in this noncommercial integrated utility follows the reviewed fan-art basis. Unknown map artwork stays behind an original fallback. Sound effects are synthesized from original envelopes. [Third-party notices](../THIRD_PARTY_NOTICES.md) · [Steam Subscriber Agreement §2.D](https://store.steampowered.com/subscriber_agreement/#2)

Data Dragon and the VALORANT Public Content Catalog are documented developer resources. Riot’s general fan policy limits app and trademark use, and gallery access alone supplies no permission for public app display or downstream graphics. The asset inventory records the exact official bytes. The tracked tree contains acquisition metadata for Riot images, with the downloaded bytes confined to the ignored build cache. The integrated product still needs registration and audit, and the gallery uses need a confirmed basis for the public app. [Riot General Policies](https://developer.riotgames.com/policies/general) · [League documentation](https://developer.riotgames.com/docs/lol) · [VALORANT documentation](https://developer.riotgames.com/docs/valorant) · [Legal Jibber Jabber](https://www.riotgames.com/en/legal)

The maintainer must register the integrated product through the Developer Portal, supply a reviewer-approved demonstration covering League and VALORANT, and record the audit outcome and applicable conditions. Include dated rules, Data Dragon portraits, the Public Content Catalog banner and all gallery uses in hosted pages, broadcast and downloadable graphics. Confirm permission for those uses or replace any unapproved images and rerun verification. Record the original-code license decision separately. The root package keeps its `UNLICENSED` status until that decision. [Submission brief](RIOT_REGISTRATION.md)

## Candidate and GitHub status

The clean local workspace is `~/Downloads/projects/macallan-pick-public-v1`. Its independent `main` contains one commit imported from the reviewed development tree, with matching tree hashes. The scan found no credential or private path matches, obsolete Riot image files, local artifacts, dependencies or build output. All 57 tracked publisher raster files matched their SHA-256 inventories. The two interface captures were reviewed separately. The complete working history remains in the development repository. [Future update procedure](RELEASE_CHECKLIST.md#keep-development-history-separate)

The authenticated GitHub account is `MacallanTheRoot`. The target returned HTTP 404 when queried with that account. Public creation and push did not occur because of the pending legal gate. The target has no verified default branch, remote HEAD or CI run. The static build is ready for local Pages-path service. Pages activation, deployment and tagging are separate release decisions. [Intended repository](https://github.com/MacallanTheRoot/macallan-pick)
