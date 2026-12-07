# Macallan Pick initial publication preflight

**7 December 2026 · v1.0.0-rc.1 · Local candidate. Public release held at the asset gate.**

The maintainer authorized MIT licensing for original source and technical documentation, public GitHub publication, GitHub Pages deployment and an initial prerelease. The maintainer reports a temporary Developer Portal website issue, considers the bundled game artwork acceptable for the intended publication, and elected to proceed despite the pending registration. These are maintainer declarations. The project has no recorded publisher approval, completed audit or endorsement. Registration is pending and monetization is none. Riot requires player-facing products to register even without an official API. [Riot product policies](https://developer.riotgames.com/policies/general#product-registration) · [Riot registration brief](RIOT_REGISTRATION.md)

## Asset stop condition

Riot's fan-project policy expressly restricts unauthorized use of Riot IP, including maps, in games and apps. The candidate's build downloads 26 renditions from the official VALORANT map gallery and serves them as individual static files for app views and exports. `summit-360.webp` and `summit-900.webp` are specific examples. Riot introduced Summit in patch 13.00 and the project obtains these photographs from the public gallery. The documented Public Content Catalog 08.09 supplies the separate Haven banner. The recorded materials and Riot's media listings provide no authorization for shipping the Summit gallery photographs in the proposed app. The planned build containing these assets is held under the maintainer's express stop condition. [Riot fan-project policy, section 3](https://www.riotgames.com/en/legal) · [Riot developer assets](https://developer.riotgames.com/docs/valorant#assets) · [VALORANT Media](https://playvalorant.com/en-us/media/) · [Summit announcement](https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-13-00/) · [Gallery inventory](../valorant-map-assets.json)

Riot's fan policy also restricts using its marks as search tags. Review the proposed VALORANT and League of Legends repository topics with Riot before adding them. Valve's terms allow qualifying noncommercial fan works and separately restrict copying or distributing underlying content except where authorized. Confirm whether the Valve photos and emblems committed as discrete files qualify for source repository distribution. [Riot fan-project policy, section 5](https://www.riotgames.com/en/legal) · [Steam Subscriber Agreement, sections 2.D and 2.G](https://store.steampowered.com/subscriber_agreement/#2) · [Asset permissions](../../ASSET_LICENSES.md)

## GitHub and local provenance

The development and publication checkouts started clean at `75d7627` and `e64579c` respectively, with matching trees. The publication branch contains an independently created root and a release-preflight update, without the development commit graph. The final HEADs and matching tree are recorded in `artifacts/public-release/revisions.txt`.

GitHub CLI authenticated as `MacallanTheRoot`. The intended public repository, `https://github.com/MacallanTheRoot/macallan-pick`, returned no result to that account. Public creation, push, Issues and topics configuration, GitHub license detection, CI, Pages, and the prerelease remain pending. `https://macallantheroot.github.io/macallan-pick/` is the intended website. Local browser evidence is kept under `artifacts/public-release/`.

## Local verification

Node 24.18.0 and npm 11.16.0 completed `npm ci` from the checked-in lockfile. Catalog validation, lint, strict type checking, 332 unit tests, the production build and Actionlint passed. The standard MIT text matched the bundled text byte for byte and both the license and asset scope resolved under `/macallan-pick/`.

The complete Playwright suite passed all 262 tests, 131 in each browser. It exercised the two shooter vetoes, League First Selection and both draft modes, repeated coin results, package base paths, image loading, localization and the license links on Legal & Credits. A separate production-preview audit passed 96 browser and viewport combinations without unexpected browser requests or page errors. Legal & Credits was visually reviewed at 390, 768 and 1440 pixels in both browsers. The route and journey screenshots, classic coin capture, logs and raw coin diagnostic are under `artifacts/public-release/`.

The four original Blender models and the four GLBs match the previous release candidate. Khronos validation reported zero GLB errors and warnings. The fresh coin diagnostic recorded 50,353 heads and 49,647 tails in 100,000 draws. Its runs-test p-value was 0.8495 and its two-sided distribution-test p-value was 0.0258. The diagnostic describes one sample. The secure draw implementation is unchanged.

Vite still emits its large-chunk warning for the JavaScript entry and the lazy 3D scene. Browser verification uses a local production preview. Physical-device and live Pages verification remain outstanding.

## Draft prerelease notes

Macallan Pick v1.0.0-rc.1 brings Counter-Strike 2 and VALORANT Quick Pick, map veto and starting-side assignments together with League of Legends First Selection, Standard Draft and hard Fearless Draft. BO1, BO3 and BO5 workflows include game-specific lore identities, four cinematic 3D coin designs, optional tournament timers and same-browser Broadcast Mode. The Match Center retains local history, and operators can share results through supported PNG, JSON, text, print and read-only links.

The app is available in English and Turkish. User data is stored in the current browser profile. The original source code and technical documentation are licensed under MIT, and assets retain their own terms. Pools and champion data are dated snapshots, and event presets apply to their documented editions. The CSS coin handles unavailable WebGL. Riot registration and the product audit remain pending. Physical-device validation remains outstanding. [Asset permissions](../../ASSET_LICENSES.md)

## Resume publication

Obtain authorization for the gallery photographs in the intended public app and its exported results, or explicitly approve an asset-safe candidate using permitted replacements. Confirm the scope for Valve's separately tracked files, record Riot's registration and audit outcome when available, and reverify the exact release tree. Transfer the reviewed update through the independent publication checkout. If any excluded asset is present in that checkout's reachable commits, prepare a fresh clean export and retain the earlier workspace locally. [Publication procedure](../RELEASE_CHECKLIST.md)
