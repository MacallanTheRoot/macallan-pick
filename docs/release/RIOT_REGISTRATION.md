# Macallan Pick Riot registration brief

Prepared on 7 December 2026 for submission by the maintainer. The project records contain no registration ID, completed audit or approval. Both game policies require registration for player-facing products even when they use no documented API. The general policies also require a product audit and further audits for changes. [General policies](https://developer.riotgames.com/policies/general#product-registration) · [League of Legends policy](https://developer.riotgames.com/docs/lol#registration) · [VALORANT policy](https://developer.riotgames.com/docs/valorant#registration)

| Field | Proposed submission |
| --- | --- |
| Product name | Macallan Pick |
| Developer | [MacallanTheRoot](https://github.com/MacallanTheRoot) |
| Product description | A free, independent esports tournament preparation and administration utility for Counter-Strike 2, VALORANT and League of Legends. |
| Intended users | Tournament and scrim organizers, team staff and players preparing matches. One operator enters team and event details and records the actual choices. |
| Map veto and starting sides | Counter-Strike 2 and VALORANT support Quick Pick and BO1, BO3 and BO5 organizer-run vetoes. Organizers use reviewed pools, dated event presets or custom settings, then record CT/T or Attack/Defense where the selected rules require it. |
| League functionality | Quick Selection and First Selection record Blue/Red and First/Second Pick. Standard Draft and hard Fearless support BO1, BO3 and BO5 with explicit champion locks, disabled champions and manually entered game winners. The application has no in-game overlay or automatic picks. |
| Shared functionality | Team profiles, optional team and event logos, auditable coin results, clocks, opt-in sound, saved results, same-browser Broadcast Mode and result exports. |
| Local-only data | The browser stores names, settings, images and matches on its own origin. There are no accounts, telemetry or backend. User-initiated exports may include logos and names. Share fragments contain result information and can be read by anyone who receives them. |
| Actual Riot API usage | None. No API key, Riot Sign On, VALORANT account or match access, League Client API or Tournaments API. Public champion data and publisher images are acquired during reviewed catalog preparation or at build time. Production serves reviewed local copies from the site's own origin. |
| Data Dragon | League uses the official Ashe splash, Summoner's Rift icon and standard champion data and square portraits. Rosters are pinned to 16.23.1 and 16.20.1 for the reviewed Worlds preset. |
| VALORANT artwork | The game selector uses the Haven banner from Public Content Catalog 08.09. The map library, veto, broadcast and graphics use images from the official map gallery. Please confirm permissions for these uses. |
| Monetization | Free and noncommercial, with no advertising, subscriptions, payments or betting. The coin selects match priority or eligibility. |
| Proposed hosting URL | `https://macallantheroot.github.io/macallan-pick/` is proposed. Hosting has not been activated. |
| Proposed repository URL | `https://github.com/MacallanTheRoot/macallan-pick` is proposed. Public source distribution is gated by the review. |

The asset inventories identify owners, source URLs, versions and reviewed hashes. The planned source tree includes acquisition metadata for Riot assets. A local production build downloads them and produces a site containing the reviewed copies. The maintainer should ask explicitly about hosted copies, exported graphics, public screenshots and any proposed repository redistribution. [League assets](https://developer.riotgames.com/docs/lol#data-dragon) · [VALORANT assets](https://developer.riotgames.com/docs/valorant#assets) · [Map gallery](https://playvalorant.com/en-us/maps/) · [Asset inventories](../../THIRD_PARTY_NOTICES.md)

## Maintainer declaration for the initial release

The maintainer reports that a temporary website issue prevents Developer Portal registration. The maintainer also considers the game artwork acceptable for publication and has elected to proceed with registration unresolved. These are maintainer declarations. Registration and product audit remain pending, publisher endorsement is none, and monetization is none. The VALORANT gallery asset restriction is a separate publication gate. [Publication preflight](PUBLICATION_PREFLIGHT.md)

## Demonstration materials

Local screenshots use synthetic entrants, with desktop and mobile coverage under `artifacts/release-v1-final/`. The reviewer packet can include both Riot game home screens, VALORANT's veto and Attack/Defense, League First Selection and both draft modes, and Legal & Credits. See the [release report](RELEASE_V1_FINAL.md) for paths. The README's Classic coin capture contains original project artwork.

If Riot requires a testable URL, ask through the Developer Portal which restricted access or file-based review they accept before sharing the build. An acceptable approach could use a time-limited, access-controlled preview of this exact static build with synthetic data, reviewer-only access and any restrictions Riot specifies for the included artwork. Keep that access control at the preview host. The application requires no reviewer account, API key or player data. Begin with a reviewer-approved deck or video if Riot accepts it instead of a hosted prototype. [Developer Portal process](https://developer.riotgames.com/docs/portal) · [Riot fan-project policy](https://www.riotgames.com/en/legal)

## Maintainer submission

1. Register the integrated product through the owner account. Use the description above and disclose both Riot workflows and the absence of game API calls.
2. Provide the requested prototype or screenshots through an approved review channel. Ask whether the VALORANT gallery photography, the Public Content Catalog banner, Data Dragon presentation and nominal game references are acceptable for the described uses.
3. Record Riot's actual registration and audit status and any asset conditions. Resolve all outstanding conditions before public launch and update the product record when implementation changes.

No application or agreement has been submitted on the maintainer's behalf.
