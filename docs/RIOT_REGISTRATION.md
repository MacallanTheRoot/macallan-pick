# Macallan Pick · Developer Portal registration brief

Prepared 7 December 2026 for maintainer review. Registration, audit and approval are unconfirmed. This brief is ready to copy into the Portal after the maintainer confirms the URLs and product scope.

| Field | Proposed submission |
| --- | --- |
| Product name | Macallan Pick |
| Description | A free, independent, bilingual browser utility for local esports organizers. It records CS2 and VALORANT map vetoes and starting sides, and League of Legends selections and champion drafts on a shared device. |
| Intended users and use | Teams and organizers preparing a match. An operator enters team identities, records choices and manually records League game outcomes. |
| Current functionality | League BO1, BO3 and BO5, independent First Selection, Standard and hard Fearless draft, organizer restrictions, locally recorded outcomes, saved series, read-only links and exports. CS2 map pools, veto, coin toss, side selection and result sharing. VALORANT supports dated Competitive and event pools, BO1/BO3/BO5 map veto, starting sides, game-scoped history, broadcast and result exports. |
| Website URL | Proposed https://macallantheroot.github.io/macallan-pick/ — unpublished. Supply an accessible review URL or a demonstration accepted by the Portal. |
| GitHub repository URL | Proposed https://github.com/MacallanTheRoot/macallan-pick — unpublished. Only the separately prepared clean source history is intended for review. |
| Monetization | Free, noncommercial, with no advertising, entry fees, purchases, subscriptions or paid features. |
| Riot API usage | No runtime Riot API calls, API keys, Riot Sign On, player lookup or League Client integration. Build-time downloads of versioned public Data Dragon champion summaries and square portraits and VALORANT art from the Public Content Catalog and official map gallery. |
| Data handling | No application backend or accounts. The browser stores team names, optional logos, settings and match history locally. An operator can export files and copy a result link containing names and selections in the fragment. Recipients can read shared information. |
| Distribution | Static web product. Official images are compiled into the product for display. The proposed public Git history contains retrieval metadata and excludes raw Riot art. |

## Maintainer actions

1. Sign in with the intended owner account, review the applicable terms personally and register the player-facing product. Both game documentation pages require registration even without API calls. Include the activated VALORANT map library and match workflows.
2. Provide an accessible demonstration or screenshots of the actual workflows and both notices. Explain the reviewed image uses and proposed public source distribution, including the official map gallery renditions and PNG exports. Include versioned champion portraits in the review of the League draft and export features. Seek clarification from Riot for any use outside the documented developer asset sets.
3. Submit the registration and requested materials, follow the Portal audit, record the actual status and address any Riot conditions before public rollout. Keep the product page current and submit later product changes for audit. No application ID, API key or approval is recorded here.
4. For GitHub, use the separately prepared source repository and the account’s verified GitHub noreply email for public commits. Keep the existing private working history local.

[Developer Portal](https://developer.riotgames.com/) · [General policies](https://developer.riotgames.com/policies/general) · [League registration](https://developer.riotgames.com/docs/lol#registration) · [VALORANT registration](https://developer.riotgames.com/docs/valorant#registration) · [API terms](https://developer.riotgames.com/terms)

The final clean candidate supersedes the historical publication workspaces. Its verification and remaining gates are recorded in the [release audit](RELEASE_V1_REPORT.md). Registration and asset review remain pending.
