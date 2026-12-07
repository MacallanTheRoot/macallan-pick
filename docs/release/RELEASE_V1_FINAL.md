# Macallan Pick v1.0.0 release candidate

**7 December 2026 · Macallan Pick 1.0.0-rc.1 · Public release gated.**

This report records the earlier technical acceptance. The [initial publication preflight](PUBLICATION_PREFLIGHT.md) records the subsequent MIT decision and current publication status.

The development sprint started at `06a5b40`. The existing publication candidate at `96b1492` had the same tracked tree and one independent root commit. The reviewed application changes are in `fa66d51` and `271c595`. The final documentation commit is the revision containing this report. The final development HEAD, independent publication HEAD and shared tree hash are recorded together in `artifacts/release-v1-final/revisions.txt` after the export, since a commit cannot contain its own hash.

## Game acceptance

| Game | Workflows exercised |
| --- | --- |
| Counter-Strike 2 | Quick Pick, Competitive and Premier, Cobblestone, Wingman, custom pools, BO1/BO3/BO5, priority, bans, picks, CT/T and decider rules, results and Match Center. The catalog validates 51 map entries, including 13 Competitive, seven Premier and eight Wingman entries, plus 21 photographs and 13 emblems. |
| VALORANT | Quick Pick, BO1/BO3/BO5, custom pools, the dated Shanghai grand-final upper-bracket preset, starting Attack/Defense, results and Match Center. The Competitive pool is Abyss, Bind, Corrode, Haven, Lotus, Summit and Sunset, set by patch 13.08 and reviewed through 13.11. |
| League of Legends | Quick Selection, independent Blue/Red and First/Second assignment, Standard Draft and hard Fearless, champion locks and restrictions, BO1/BO3/BO5 series logic, series progression and Match Center. Both Data Dragon catalogs contain 173 standard champions. |

The cross-game suite exercises team and event branding, profiles, tosses, clocks, opt-in audio, restore and history, live same-browser Broadcast Mode, result exports and EN/TR. Named tournament rules apply to their dated events. Organizers remain responsible for the rules they select in custom presets. The reviewed pool and champion snapshots required no changes. [Valve Cobblestone update](https://store.steampowered.com/news/app/730/view/1849827110421973) · [Riot 13.08](https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-13-08/) · [Riot 13.11](https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-13-11/) · [Game rules](../GAME_RULES.md)

In the separate League BO5 acceptance run, each browser completed all 100 draft turns using the Worlds 16.20.1 roster and organizer-selected hard Fearless rules. The series finished 3–2 and the previous-game restriction counts rose from 0 to 40 in steps of 10. Both browsers opened the five-game read-only share and exported a 1920 × 1080 series PNG. See `league-bo5.json` and `{chromium,firefox}/league-bo5/` in the evidence folder.

## Fixed release defects

- The selector, document titles, package metadata, Open Graph title and site name, broadcast headings, result graphics and legal introduction use the Macallan Pick identity. The original logo still serves as the favicon. The footer credits MacallanTheRoot.
- Invalid CS2 shared results now identify the problem in English or Turkish and link back to Match Center. Shared result names wrap on narrow screens. Language controls have a minimum 30 × 32 CSS-pixel target.
- Coin-scene teardown now closes image bitmaps owned by the loaded GLB as well as disposing of textures. A load that finishes after teardown disposes its scene once.
- A source export previously generated 110.23 kB of initial CSS compared with 72.71 kB in the working checkout. Tailwind now discovers classes under the application source directory. The checked-out and exported builds produce the same 72.38 kB stylesheet and byte-identical output.

- The published React Three Fiber package declares MIT and omits the full license text. The build now ships the exact notice from its version tag. [React Three Fiber license](https://github.com/pmndrs/react-three-fiber/blob/v9.8.2/LICENSE)

## Source security review

| Severity | Evidence | Disposition |
| --- | --- | --- |
| Low | The CS2 import limit was checked after schema traversal. A size-bounded JSON file could still contain enough array entries to cause unnecessary validation work. | Pool, snapshot and decision counts are checked before per-entry validation in `src/features/cs2/exchange.ts`. The import regression verifies rejection without replacing the workspace. |
| Low | Workflow references pointed to moving release tags and checkout used its default credential persistence. | Official action versions are pinned to verified commit SHAs and checkout credential persistence is disabled. Validation and production browser checks run with read-only contents access. Pages uses an explicit dispatch on `main`, with deployment permissions scoped to the deploy job. |
| Informational | React renders user-provided labels as text and exports draw on canvas. The source scan found no use of HTML insertion sinks such as `innerHTML` or `dangerouslySetInnerHTML`. | Reviewed the paths for JSON imports, share links, team and tournament logos, custom maps, Workshop links and exports. |
| Informational | Uploads accept bounded PNG, JPEG and WebP, check dimensions and re-encode pixels as WebP. Imported image bytes and dimensions are checked. Local storage is used for workspaces and settings. | Upload and import flows reject remote image URLs and SVG. Workshop links require the HTTPS Steam Community file-details route and a numeric ID. The project does not use IndexedDB. |
| Informational | Rendered maps and champion images resolve from the build. Shares are size bounded, parsed and validated as structured data. Game data uses schemas and rule replay rather than merging imported objects into live stores. | No prototype-pollution path was found in the reviewed import or share code. Data and dependency fetches are confined to build-time and intentionally opened external links. Credential patterns, embedded API keys and private configuration were checked separately from advisory results. |

`npm audit` returned zero known advisories for the installed lockfile during this review. Resolved dependencies use HTTPS npm registry URLs and their recorded integrity hashes. This is a point-in-time source review and automated scan. [Pinned workflows](../../.github/workflows/) · [GitHub Actions security guidance](https://docs.github.com/en/actions/reference/security/secure-use)

## Performance and accessibility

| Production artifact | Minified | Gzip |
| --- | ---: | ---: |
| Initial JavaScript | 516.78 kB | 159.82 kB |
| Initial CSS | 72.38 kB | 17.30 kB |
| Lazy Three.js scene and renderer | 971.39 kB | 258.34 kB |
| VALORANT workspace | 62.46 kB | 17.27 kB |
| League desk | 16.93 kB | 5.22 kB |
| Champion grid / draft | 44.06 / 8.25 kB | 8.08 / 3.04 kB |

The initial and 3D chunks exceed Vite's default 500 kB warning. Browser checks exercise import boundaries and a single selected GLB per compatible coin route. Quick Selection requests neither the champion catalog chunks nor portraits. The champion library renders 30 records per page. Its first 30 portraits total 826,892 encoded bytes. Each browser decoded 173 portraits, 42 CS2 map renditions, 13 CS2 emblems, 26 VALORANT map renditions and five cover and reference images. The two self-hosted font families use WOFF2 with swap behavior. Timer updates are scoped to the readout and use deadlines to recover after backgrounding. In the captured CS2 scene both engines recorded zero renders during 400 ms idle windows before and after the toss. Default audio initialized zero contexts in all three games, and an explicit Preview action initialized one per test.

In a 390-pixel synthetic workspace, filtering a 551-map library to one match took 291 ms in Chromium and 341 ms in Firefox. A completed CS2 BO1 summary with a long name stayed within the 390-pixel viewport and its 1920 × 1080 PNG downloaded in 206 ms and 234 ms, respectively. These are single local samples that include browser automation and concurrent load.

Reviewed keyboard navigation, visual focus, native dialog focus and Escape recovery, accessible names, tablet and mobile layouts, reduced motion, status announcements, form errors, and use of text alongside color or sound. Automated axe coverage and manual keyboard and visual review are evidence toward WCAG 2.2 AA alignment. Assistive-technology testing and physical-device testing were unavailable. The coin's text result and competitive entitlement are available without the canvas, sound or color.

## Coin integrity

The random selection still uses one native Web Crypto byte per accepted toss. Its parity groups have equal size and the implementation carries no outcome history or balancing state. Tests exercise consistent toss IDs, repeated identical outcomes, animated and reduced-motion presentations, model face and winner, competitive entitlement, blocked rerolls, reload and renderer failure. Both the CSS and 3D presentations reveal the same committed result.

The native diagnostic sampled 100,000 draws. It recorded 49,878 heads and 50,122 tails, with 50.0645% identical consecutive results. The longest heads and tails streaks were 16 and 15. The runs-test p-value was 0.6847 and the two-sided distribution-test p-value was 0.4422. These describe this sample. Absolute fairness cannot be inferred from a finite run. The diagnostic was written to a fresh path so the earlier audit stayed intact. [Coin implementation audit](../COIN_FAIRNESS_AUDIT.md)

| Model | GLB bytes | Khronos errors / warnings |
| --- | ---: | ---: |
| Counter-Strike 2 | 840,588 | 0 / 0 |
| VALORANT | 729,156 | 0 / 0 |
| League of Legends | 846,244 | 0 / 0 |
| Classic | 728,920 | 0 / 0 |

Blender's background CLI opened each of the four original source files and found no unpacked external image references. The Blender MCP listener was unavailable. The browser evidence comes from desktop software rendering. Physical GPU performance remains unmeasured.

## Local evidence

Node 24.18.0 and npm 11.16.0 installed the checked-in lockfile with `npm ci`. An isolated source export also installed and built with an empty artwork cache. Catalog validation, ESLint, strict TypeScript, the production build, Actionlint, and the coin diagnostic passed.

| Check | Result |
| --- | --- |
| Vitest | 332 passed across 15 files |
| Full Playwright suite | 262 passed, 131 each in Chromium and Firefox |
| Headed Firefox WebGL | 14 selected coin cases passed as supplemental runs |
| Final notices and recovery smoke check | 4 repeat cases passed after rebuilding with the supplemental license notice |
| Additional production route audit | 96 browser and viewport combinations completed with no captured request or page errors |

The baseline suite contained 260 cases. The shared-link recovery regression adds one case per engine. The first browser run was stopped for the CSS reproducibility fix and a later runner received a termination signal. The detached full rerun completed with zero failures. No assertions were relaxed.

The browser matrix covers both engines and 320, 390, 768 and 1440 pixels, with larger widths in the suite. Private screenshots and captured outputs are under `artifacts/release-v1-final/`.

| Evidence | Path under the evidence root |
| --- | --- |
| Selector, all game homes, libraries and Credits | `{chromium,firefox}/routes/{390,768,1440}/` |
| CS2 veto, starting side, summary and Match Center | `{chromium,firefox}/journeys/cs2/` |
| VALORANT veto, Attack/Defense, broadcast and completed result | `{chromium,firefox}/journeys/valorant/` |
| League First Selection, Standard Draft, Fearless and recap | `{chromium,firefox}/journeys/league/` |
| Cinematic coin and text reveal | `coin/browser/{chromium,firefox}/` |
| Full five-game League draft and shared series | `{chromium,firefox}/league-bo5/` |
| Cross-browser visual review | `review/` |
| Logs and crypto / model validation | `playwright.log`, `playwright-headed-firefox.log`, `web-crypto-100000.json`, `glb-validation/` |

Only the genuine Classic coin application capture made with original project artwork is tracked for the README. The older documentation captures containing publisher material are preserved in `previous-documentation/`.

## Publication gate

The GitHub CLI authenticated as `MacallanTheRoot`. The requested remote repository returned 404 with that account. Public creation and push are blocked. GitHub CI has no run for this candidate. The intended repository is `MacallanTheRoot/macallan-pick`, default branch `main`, with the product description in `package.json`. Pages is a separate decision and the `v1.0.0` tag awaits final release acceptance.

| Gate | Status and maintainer action |
| --- | --- |
| Riot registration and audit | Pending. Submit the integrated product under the maintainer account, secure an accepted review channel, and record the actual audit outcome and conditions for League and VALORANT. [Registration brief](RIOT_REGISTRATION.md) |
| Riot asset use | Data Dragon and the Public Content Catalog are documented developer assets. Confirm the exact approved uses in hosted views, broadcasts, screenshots and exports. Obtain permission for the VALORANT gallery use or approve permitted replacements. The source candidate stores acquisition records and rules data. The build contains copies of Riot imagery. [Riot legal](https://www.riotgames.com/en/legal) · [Developer policies](https://developer.riotgames.com/policies/general) |
| Valve asset distribution | The noncommercial fan-art terms provide a basis for integrated display and distribution of qualifying fan works. Confirm whether tracked map photos, thumbnails and emblems can be redistributed as discrete files in the source repository, including images indexed by MurkyYT. Retain attribution and confirm any third-party rights. [Steam Subscriber Agreement §2.D](https://store.steampowered.com/subscriber_agreement/#2) · [Asset inventory](../map-assets.json) |
| Original source and artwork license | Pending. Select and record the license policy for original code and artwork. Preserve third-party terms. [Licensing decision](LICENSING.md) |
| Clean candidate | Prepared as a separate one-commit `main` in `macallan-pick-public-v1-final`. Its source tree is a local release candidate pending rights clearance. The development history and earlier publication workspace are preserved. |

After the external gates clear, recheck the exact approved tree and destination, create or verify the public repository and use a normal push from the independent candidate. Record remote HEAD and completed CI. Pages should stay off until deployment is separately approved.
