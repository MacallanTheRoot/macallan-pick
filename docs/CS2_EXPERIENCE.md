# CS2 experience sprint · 7 December 2026

## Matchmaking diagnosis

On baseline `299292eb6bf5`, the Competitive snapshot, catalog tags, aliases and production photograph already included `de_cbble`. The default tournament draft used Active Duty and a seven-map Major veto. The guided map picker recognized those seven IDs and initialized its category to Active Duty. The resulting board had seven maps and zero Cobblestone cards. Explicitly applying Competitive produced all 13 maps on the old build.

The new home form starts with reviewed Competitive membership. It creates a custom veto and presents the first action immediately. Tournament setup retains its seven-map default and organizer controls. Current queue filters and the snapshot provider read the same catalog selections. Full and Wingman maps keep separate identities. The browser displays the review date and reads bundled assets.

| Reviewed pool | Playable selections |
| --- | --- |
| Competitive · 13 | Ancient, Anubis, Cache, Cobblestone, Dust II, Inferno, Italy, Mirage, Nuke, Office, Overpass, Train, Vertigo |
| Premier · 7 and Active Duty · 7 | Ancient, Anubis, Cache, Dust II, Inferno, Mirage, Nuke |
| Wingman · 8 | Cobblestone, Inferno, Nuke, Overpass and Vertigo 2v2 layouts, plus Debris, El Dorado and Poseidon |
| Casual · 13 and Deathmatch · 13 | Competitive selections with Ancient (Night) in place of Ancient |
| Retakes · 11 | The defusal selections from Casual |
| Arms Race · 4 and Rush · 1 | Baggage, Pool Day, Shoots (Day), Shoots (Night) and the Rush map Complex |

The Valve feed available on December 7 listed November 23 as the latest release. The November 17 announcement established the queue additions and removals. The November 18 and 23 follow-ups addressed map fixes. The reviewed online mode templates supplied the complete queue lists. Premier and Active Duty retain their separate Season 5 evidence. [November 17 notes](https://store.steampowered.com/news/app/730/view/687522235410286587) · [November 23 follow-up](https://www.counter-strike.net/newsentry/694278269818635488) · [Season 5](https://www.counter-strike.net/newsentry/701021228894257508) · [Reviewed templates](https://github.com/SteamTracking/GameTracking-CS2/blob/66514f5591c6e285d1167e3da7884447873e5d11/game/csgo/pak01_dir/gamemodes.txt)

The 51 catalog selections include 27 current and 24 archived entries. Boulder, Fachwerk and Shelter remain selectable in custom pools. All 13 Competitive selections have reviewed photographs. The full catalog has 18 photographs and 33 labeled fallbacks. The five shared 2v2 layouts await layout-specific images. Community artwork requires permission for the particular photograph. [Asset inventory](map-assets.json)

## Match setup and storage

A browser walkthrough counted a click, completed name entry or option selection as one interaction, from Home to the first actionable veto turn. The baseline production build took six interactions on its default Major BO3 path. For the same Alpha-first Competitive BO1 that Quick Pick now opens in one click, the original build took ten. Those ten included setting two names, changing format and order, opening the library, applying Competitive, switching rules and confirming the first actor. These measurements cover automation. Human setup time was unmeasured.

Quick Pick permits map exclusions before starting. It supports both named starter choices and a secure draw. Tournament and match names travel with the configuration and appear on the operator board, display, printed result, plaintext, PNG and JSON. The live board names the team and required action. Existing veto replay governs both experiences.

Saved pools keep their original IDs across migration. To update one, load it, apply the desired preset, review the selected cards and choose **Update**. The active match owns its pool and completed results retain their snapshots. The map review candidate command stores evidence locally for editorial review. [Data maintenance](DATA_SOURCES.md)

## Tools, broadcast and sharing

Home links to three independent tools under `#tools/`. Their draws use Web Crypto and never write the match record. The read-only `#broadcast` board follows storage changes from the same browser profile and origin. It also reads the current validated state on reload. It never takes the match editor lease. Its in-page layout also works when the fullscreen API is unavailable.

Completed sheets can copy a version 1 historical summary into a URL fragment. The strict reader checks text bounds, format, map count, ownership and side values. A link carries team and event names, map order and sides. The payload omits uploaded images. The writer limits the token to 3,500 characters and the whole URL to 4,000. The existing exports cover oversized results and clipboard failures. Opening a link renders a read-only sheet independently of local match storage.

## Release evidence

The local production preview used the GitHub Pages subpath. Evidence lives under `artifacts/cs2-experience/`. The browser matrix covers Chromium and Firefox at 320, 390, 430, 768, 1024, 1440 and 1920 pixels. Both languages were exercised. Human visual inspection covered 390, 768 and 1440 pixels. Presentation captures include 1366 × 768 and 1920 × 1080.

| Evidence | Local artifact |
| --- | --- |
| Comparable original ten-action walkthrough and original default six-action walkthrough | `comparable-baseline.json`, `baseline.json` |
| Quick Pick in English and Turkish, all seven widths | `chromium/quick/`, `firefox/quick/` |
| Map selection, arena, side choice and result sheets | `chromium/cs2/`, `firefox/cs2/` |
| Fullscreen check, Turkish tools and shared BO3 result | `displays/` |
| Install, advisory scan, unit tests, build and release browser run | `install.log`, `npm-audit.json`, `unit.log`, `build.log`, `release-browser.log` |
| JavaScript comparison and byte-for-byte subpath check | `bundle.json`, `pages-manifest.json` |
| Reviewed Valve feed and mode definitions | `steam-review.json`, `gamemodes.txt` |

All JavaScript chunks together grew from 568,827 to 589,701 bytes (+20,874 bytes, 3.67%). Broadcast, standalone tools and shared results load on demand. All 69 files served under the production base matched the local build byte for byte. No runtime service or new dependency was added.

The original-code license, repository destination, Pages configuration and publication authorization remain maintainer release decisions. The walkthroughs used desktop browser engines and emulated mobile viewports. Physical devices and live hosting were outside the verification environment.

### Final checks

Node 24.18.0 and npm 11.16.0 installed the checked-in lockfile. The advisory scan reported zero known vulnerabilities. Catalog integrity, ESLint, strict TypeScript, all 256 unit tests and the production build passed. All 106 Playwright tests passed, 53 in Chromium and 53 in Firefox. This includes the existing League workflows, migration and storage recovery, organizer setup, all export paths and the added CS2 walkthroughs. The baseline logs recorded 240 unit tests and 96 browser tests.
