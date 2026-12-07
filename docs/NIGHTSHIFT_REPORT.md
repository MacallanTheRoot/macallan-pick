# Macallan Pick release candidate · December 7, 2026

CS2 targets December 9 and League of Legends targets December 11. Both are local tournament utilities. VALORANT remains postponed. The [release checklist](RELEASE_CHECKLIST.md) contains verification, preview and publication commands.

## What shipped

| Shift | Implementation / ledger | User-facing result |
| --- | --- | --- |
| 01 | `e959224e52ee` / `d474f362dc7e` | Guided CS2 team setup, draft, pool review and resume |
| 02 | `62bdeae0b009` / `edd6e9288de3` | Searchable map library, filters, source details and portable saved pools |
| 03 | `55db2b7e2585` / `b7ce8ba6f93a` | Coin, explicit starting roles, reversible veto decisions and per-map starting sides |
| 04 | `b84239fd67d0` / `3faf6e1fac6b` | Match Center, frozen CS2 results, migration, validated result/configuration exchange and landscape PNG |
| 05 | `e47ea7fc3417` / `10b12f59c772` | Independent League engine, team profiles, BO1/3/5, First Selection, manual results, archives and sharing |
| 06 | `47ba0dab6d7d` / final verification ledger | Responsive artwork, upload checks before decoding, cross-browser and accessibility gates |

The reviewed catalog contains 51 entries. Eighteen have a verified photo and a thumbnail. Twenty-eight community entries await photo permission and five Wingman layouts await a verified layout-specific image. All 33 remain selectable with a labeled fallback. Each named League preset specifies its rule edition and stage. [Asset inventory](map-assets.json) · [Game rules](GAME_RULES.md)

## Findings and corrections

| Priority | Finding | Disposition |
| --- | --- | --- |
| Critical | No release-stopping loss of match data or incorrect series outcome observed in the tested workflows | Restore, correction, archive and isolated-session checks retained |
| High | A fan-policy link and source attribution did not establish app redistribution permission for Riot splash art and map graphics | Removed all four Riot image files and used an original Blue/Red illustration in setup, selection and sharing. Kept publisher and non-endorsement notices. [Riot terms §3](https://www.riotgames.com/en/legal) |
| High | Uploads checked pixel count only after allocating a decoded bitmap | Bound the file size, match the declared MIME type to its header, read PNG/JPEG/WebP dimensions before decode and check the decoded result again. Added regression tests |
| Medium | Small homepage map previews downloaded full-size photos | Responsive source selection preserves large renditions for wider displays |
| Medium | League choice buttons exposed a shorter accessible name than their visible explanation | Each choice now exposes the opponent’s complementary assignment as its accessible description |
| Low | Export status feedback could print on a trailing League results page | Excluded transient export feedback from both printable sheets and added a print-media regression assertion |
| Low | Browser tests covered one engine and used approximate heights | Both supported test projects now exercise the seven exact release sizes and write separate screenshot evidence |

## Rendered journeys and accessibility

The review followed Home through team entry, map or rule selection, coin, veto or League selections, results and Match Center. The browser suite covers saved profiles and pools, uploads, missing photos, a 51-map pool, Turkish copy, long names, archives, direct hash entry, browser history, migration, interrupted saves and multiple tabs. CS2 reports planned maps and starting sides. League records only organizer-entered winners. Only CS2 accepts portable JSON imports.

Captured both Chromium and Firefox at 320 × 568, 390 × 844, 430 × 932, 768 × 1024, 1024 × 768, 1440 × 900 and 1920 × 1080. The Unslop review kept the condensed display type, shared navigation, gold actions, original coin and CS2 photographs. The League illustration, restrained side colors and written assignments carry through to its poster. Small screens stack actions and series records. The matrix checks page overflow and the game flows exercise scrolling and sticky controls. Keyboard checks cover the skip link, dialogs, cancellation, focus return and map confirmation. The coin is tested with reduced motion and during animation.

Additional Chromium checks covered the CS2 coin, veto arena, archived League sheet and multiple archived series. Axe ran on Home, CS2 setup, League setup, Maps, Match Center and Credits using WCAG A/AA rule tags. Browser testing also covered headings, button names, status feedback, native modal containment and Escape. No physical-device, assistive-technology user study or WCAG certification was performed. WebKit could not launch on this Kali host because Playwright requires libicu74, libxml2 and libjpeg-turbo8. Chromium generated the PDFs and verified clipboard contents. Firefox exercised print media, copy feedback and PNG/JSON downloads.

Screenshots are generated locally under `artifacts/nightshift/06/chromium/` and `firefox/`; CS2 screens are in each browser’s `cs2/` subdirectory. The `navigation/` directories contain Turkish Credits and empty Match Center. The summary sheets are in `artifacts/nightshift/06/review/`. The earlier documentation captures are preserved locally under `artifacts/release-v1-final/previous-documentation/`.

## Production measurements

| Cold homepage at 390 × 844, Chromium | Before | After |
| --- | ---: | ---: |
| Encoded resource bodies, excluding HTML | 597,716 B | 378,754 B |
| Resource requests in that sample | 12 | 11 |
| Three map shelf images | 160,384 B | 21,134 B |
| Entry JS, Vite gzip estimate | 142.31 kB | 142.69 kB |
| Entry CSS, Vite gzip estimate | 12.04 kB | 12.04 kB |

The 37% payload reduction comes from smaller map images and removal of publisher splash art. The measurements are localhost transfer sizes, not real-user timing. Setup, library, match center and game desks are route-split. Maps loads thumbnails on demand. Fonts are self-hosted and the coin uses CSS motion. The build contains 65 files totaling 2,230,795 bytes. No animation runtime or smooth-scrolling library was added.

## Security, storage and publication

The data review covered atomic localStorage writes, replay of decisions, cross-tab ownership, upload re-encoding, quota feedback and recovery backups. There is no IndexedDB store, API key or runtime service. React renders user names as text. CS2 exchange validates schema, map IDs, rules, history and bounded local images before restore. Workshop links are restricted to Steam item pages. Clipboard and downloads are user actions. A credential-pattern check of tracked sources and the built files found no matching private keys or common provider tokens. The clean lockfile install and npm advisory check reported zero known vulnerabilities.

The Pages workflow dispatches manually from main. CI has read-only repository access. Only the deployment job gets Pages write and OIDC permissions. The local artifact check compared every served file byte-for-byte with the build under the production subpath, verified the entry point and license files, archived the static build and found no symlinks. GitHub CLI authentication was present and the checkout had no remote. The reviewed workflow majors agree with the official releases. [Checkout v7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1) · [Setup Node v7.2.0](https://github.com/actions/setup-node/releases/tag/v7.2.0) · [Configure Pages v6.0.0](https://github.com/actions/configure-pages/releases/tag/v6.0.0) · [Upload Pages artifact v5.0.0](https://github.com/actions/upload-pages-artifact/releases/tag/v5.0.0) · [Deploy Pages v5.0.1](https://github.com/actions/deploy-pages/releases/tag/v5.0.1)

Publication requires the maintainer’s repository and Pages configuration, release authorization and decision on original-code licensing. Valve imagery is included on the documented noncommercial fan-work basis. Third-party rights remain with their owners. Browser data is local to each origin and profile. Devices, WebKit and a live Pages deployment remain outside the verified environments. [Third-party notices](../THIRD_PARTY_NOTICES.md)

## Final gate

Both CS2 and League passed the local release gate with no known critical or high application blocker. The final checkout used Node 24.18.0 and npm 11.16.0.

| Command | Actual result |
| --- | --- |
| `npm ci` and `npm audit --json` | Clean install from lockfile, zero reported advisories |
| `npm run catalog:check` | 51 entries, 18 verified photographs |
| `npm run lint` and `npm run typecheck` | Passed |
| `npm test` | 240 passed across seven files |
| `npm run build` | Passed with the production base |
| `npm run test:e2e -- --reporter=list` | 96 passed in 2.4 minutes, 48 in each browser |
| `git diff --check` and `git diff --cached --check` | Passed |

Final logs are in `artifacts/nightshift/06/`: `unit.log`, `build-final.log`, `release-browser.log` and `pages-manifest.json`. The sample League BO3 PDF fits on one page with full history. No remote repository or deployment was changed.
