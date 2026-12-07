# Data sources

Reviewed 7 December 2026. Each pool carries a schema version, game, pool type, optional patch, effective date, verification date and source URLs. CS2 queue headers obtain their map lists from the reviewed catalog. Event overrides and other games carry their own map lists. The patch identifies the pool-changing patch where one is available.

| Pool | Evidence and limitations |
| --- | --- |
| CS2 Active Duty and Premier | Valve announced Cache replacing Overpass for Season 5. The complete seven-map membership was cross-checked against ProSettings. Separate headers track the two scopes. Valve used a season announcement, so patchVersion is null. [Valve announcement](https://store.steampowered.com/news/app/730/view/1836506165581825) · [Full membership](https://prosettings.net/blog/cs2-maps/) |
| VALORANT Competitive | Riot 13.08 rotated in Bind and Corrode. Full membership was checked against the rotation table and corroborated for 13.11. The snapshot retains the effective patch, 13.08. An event may adopt a rotation later. [Riot notes](https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-13-08/) · [Rotation table](https://wiki.playvalorant.com/en-us/Maps) · [December cross-check](https://valorantmaps.gg/rotation) |
| League standard | Riot’s constants distinguish the current Summoner’s Rift, ID 11, from historical variants. The how-to-play guide establishes the standard game context. The effective date marks adoption of this project baseline. It is independent of a client patch. [Riot constants](https://static.developer.riotgames.com/docs/lol/maps.json) · [Game guide](https://www.leagueoflegends.com/en-us/how-to-play/) |

The CS2 desk includes the separately reviewed 13-map Competitive snapshot described below. Tournament-specific pools require an event rulebook and identity. For example, BLAST specifies its own treatment of Active Duty. A catalog endpoint alone cannot verify an event rotation. [BLAST handbook](https://assets.blast.tv/rulebook/BLAST_Premier_Handbook_2026.pdf)

## Updating a snapshot

1. Identify the game, queue or event, dates and source rulebook. Record the complete membership and evidence for rotations. Check subsequent announcements before marking the data verified.
2. Prepare a candidate separately. For an event, set poolType to tournament and add a tournamentId. The browser discovers reviewed JSON files in src/data/snapshots and lists their event IDs. Parse it with validateSnapshot, including the expected game, pool and event ID. An absent source, empty list, duplicate ID, invalid date or mismatched identity fails validation.
3. Review the diff against the dated evidence. Commit the reviewed candidate and run tests before deployment. A failed fetch, validation or review leaves the previous committed file and published build intact.
4. A future sync job should fetch on a trusted runner, stage candidates and propose reviewed updates. Keep credentials on the runner. The static site serves only previously reviewed data.

Data Dragon supplies versioned League content and assets. Its catalog does not determine tournament eligibility. Riot’s official VALORANT map gallery supplies the standard-map photographs. Maps and rotations are verified independently. Asset sources and conditions are in the third-party notices.

## CS2 release catalog

The bundled catalog covers maps evidenced in CS2 official play, including former official community rotations. Workshop is an open catalog; organizers can add their own entries locally. Each row records a stable level identifier, display name, primary mode, tags, current/archived flag and supporting source URLs.

The original audit found 46 level and night-variant IDs. The library now exposes **51 selectable entries**, **27 current** and **24 archived**, after giving five shared-level Wingman layouts independent selection IDs. Current queue memberships overlap. There are seven Active Duty maps, 13 Competitive maps and eight Wingman maps (including full-map titles with Wingman layouts). The catalog includes five current or historical hostage entries, four Arms Race entries including both Shoots variants, and the Rush map Complex. Ancient (Night) is a separate casual variant. Fifteen archived entries were Competitive maps.

Start with the [official CS2 news index](https://www.counter-strike.net/news/CS2). Valve publishes the same announcements on Steam. The [November update](https://store.steampowered.com/news/app/730/view/1849827110421976) confirms Cobblestone and the removal of Boulder, Fachwerk and Shelter. The [July rotation](https://store.steampowered.com/news/app/730/view/1836506165581827) and the dated release links on each archived row establish actual CS2 play. [Night variants](https://store.steampowered.com/news/app/730/view/1808061939350650) · [Rush](https://store.steampowered.com/news/app/730/view/1844751498216926)

Cross-check live availability against the [pinned copy of Valve’s game modes](https://github.com/SteamTracking/GameTracking-CS2/blob/66514f5591c6e285d1167e3da7884447873e5d11/game/csgo/pak01_dir/gamemodes.txt), reading the active competitive and 2v2 templates and mode groups. Historical definitions elsewhere in the file are insufficient. The [pinned image index](https://github.com/MurkyYT/cs2-map-icons/blob/f187cf861fe87e08e4292349904ddebac905fa9a/data/available.json) supplies identifiers and candidate photographs. Its 51 entries also include lobby_mapveto and historical artwork for Canals, Dust, Lake and Sugarcane. Those five have no qualifying evidence in this review and are excluded.

For an update, stage additions and removals separately. Verify the introduction and any subsequent removal under the intended mode, inspect variant IDs, and review source changes alongside the Competitive and Active Duty snapshots. Verify every new image separately. Use the fallback when rights or image identity remain unclear. Run the catalog and series tests before committing. A failed fetch or partial review must leave the current bundled files intact. No automatic sync runs in the browser.

## Map library maintenance

The pinned 2v2 template lists Cobblestone, Inferno, Nuke, Overpass and Vertigo alongside three dedicated Wingman maps. Each shared layout has a project selection ID ending in `-wingman` and a separate `levelId` for the underlying game level. Full-map IDs remain valid for saved pools and matches. The Casual category uses the casual template, including Ancient (Night). Workshop links on all 28 current or former official community entries identify author pages. An archived entry can still have a Workshop listing. Local custom entries have unverified availability. The Warehouse vanity scene and legacy level definitions lack evidence for inclusion in a match pool. [Reviewed modes](https://github.com/SteamTracking/GameTracking-CS2/blob/66514f5591c6e285d1167e3da7884447873e5d11/game/csgo/pak01_dir/gamemodes.txt) · [Workshop collection](https://steamcommunity.com/sharedfiles/filedetails/?id=3485351862)

1. Run `npm run catalog:candidate` to stage recent official Steam announcements for app 730 under `artifacts/catalog/`. The command validates the checked-in inputs first, requires a nonempty response and creates a new candidate file. The browser never retrieves this feed.
2. Verify any new playable level, mode, official rotation and effective date against the release announcement and relevant game-mode template. Review the entire queue before updating a snapshot. Record the stable ID, sources, tags, availability and aliases in the catalog. Archive an existing ID when it leaves official play. A mode-specific layout points to its parent level.
3. Inspect the proposed photograph beside the primary source. Record the exact input URL and rights basis. A Workshop listing or extracted thumbnail establishes neither a redistribution grant nor identity of a modern remake. The Agency community port and the historical extracted Cobblestone image were unsuitable as evidence for official-release artwork. [Example author page](https://steamcommunity.com/sharedfiles/filedetails/?id=3121217565) · [ModDB port](https://www.moddb.com/games/counter-strike-2/addons/cs-agency)
4. Place a reviewed WebP under `public/maps/<id>.webp` and a 320-pixel-wide thumbnail under `public/maps/thumbs/<id>.webp`. The current thumbnails were resized with Pillow using `thumbnail((320, 320))` and WebP quality 70. Record imageOwner and imagePermission alongside imageSource. For a withheld image, record fallbackReason and leave those three image fields absent.
5. Run `npm run catalog:inventory`, inspect the inventory diff, then run `npm run catalog:check` and the test suite. Validation checks queue provenance and review dates, catalog memberships, stable references and both image directories. CI checks the reviewed bytes against the recorded hashes. A failed fetch or review leaves the bundled catalog in place.

## Portable pools

Version 1 pool JSON includes the CS2 game ID, pool name, ordered map IDs and the name, mode and optional Workshop URL of each referenced local map. Uploaded photos stay on the originating device. Strict schemas reject extra fields, unknown IDs, duplicate references, conflicting local definitions and unsupported versions. Imports add a saved pool only after validation. Organizers choose when to load it. Saved pools retain their existing workspace v2 representation. Map deletion is blocked for saved-pool references, and the active or completed match protects both editing and deletion.

## Match graphics and portable results

Nightshift 04 consumes the December 7 catalog snapshot. The 18 verified map photographs and their thumbnails are checked against the inventory hashes. Entries awaiting a suitable photograph use a labeled fallback in the sheet and PNG. The PNG includes a bundled-CS2-art credit. Built-in map artwork resolves only from the local catalog. User-supplied logos and map images travel in match files as bounded WebP data. Pool files retain their existing image-free exchange contract. The original-code license decision does not grant rights to publisher assets. [Third-party notices](../THIRD_PARTY_NOTICES.md)

## League rules and artwork review · December 7, 2026

Riot’s Competitive Operations library supplied the **2026 World Championship Event Specific Ruleset v1.0** and the **2026 LEC Season Official Rulebook v3.1**, last modified May 18. The local research copies, extracted text and library listing are under `artifacts/nightshift/05/evidence/`. Their SHA-256 digests are `3907cf8389be3a06ff895ce863fb02346d5c9eac9a025595a77793222aa35eab` (Worlds) and `86fe5f7f3255d514efbd08de8af52a4731864a586433d0231ad612eec2b9ee4d` (LEC). Each preset has a distinct stage and edition ID. Future editions need a fresh review before adding a preset. [Riot Competitive Operations library](https://competitiveops.riotgames.com/en-US/library) · [Rules, dates and clauses](GAME_RULES.md#league-series-on-summoners-rift)

At Nightshift 06, the League entry, arena and export used an original side-selection illustration after review of Riot’s app-use restrictions. The publisher artwork review below records the subsequent restoration. [Publisher notices](../THIRD_PARTY_NOTICES.md)

### December 7 matchmaking review

The November 17 notes explicitly add Cobblestone to Competitive, Casual, Wingman, Retakes and Deathmatch and remove Boulder, Fachwerk and Shelter from official matchmaking. November 18 and 23 changes fixed geometry and gameplay. The December 7 review found no subsequent queue rotation. The current Competitive and Wingman templates above confirm the complete 13 and eight selections respectively. The online Deathmatch template reuses the 13 Casual selections. Retakes uses the 11 defusal selections in that group. Both use Ancient (Night). [Valve release notes](https://store.steampowered.com/news/app/730/view/687522235410286587) · [November 23 follow-up](https://www.counter-strike.net/newsentry/694278269818635488)

CS2 queue snapshot files now supply dated provenance. The provider joins their headers to current catalog rows by queue, using the stable level or layout ID also used by the match engine. Existing matches and named pools retain their saved arrays. To refresh a named pool, load it in Maps, apply the reviewed preset, inspect the selection and choose Update.

## Publisher artwork review, 7 December 2026

The publisher inventory covers the two Steam covers and three locally prepared Riot images. Its companion map inventory covers each full-size photograph and thumbnail, with per-file hashes, and identifies withheld community and Wingman imagery. The repository’s two documentation screenshots are project interface captures. The CS2 capture depicts already inventoried Valve map imagery. [Publisher inventory](publisher-assets.json) · [CS2 map inventory](map-assets.json)

The general Developer Portal policy identifies Data Dragon and the Riot Press Kit for product use. The VALORANT documentation explicitly offers the Public Content Catalog for developers. Riot restricts use of Press Kit marks to cases necessary for a product’s core value. The English and Turkish fan policies describe a limited, revocable, nontransferable and nonsublicensable permission, with separate restrictions on apps and trademarks. We rely on the game-specific developer resources for the identified product uses. The policies do not establish a blanket right to distribute standalone asset packs. The public candidate therefore contains source locations and verification hashes. Product registration and audit remain separate. [General policy](https://developer.riotgames.com/policies/general) · [English fan policy](https://www.riotgames.com/en/legal) · [Turkish fan policy](https://www.riotgames.com/tr/yasal) · [Press Kit](https://www.riotgames.com/en/press)

| Historical file | Provenance and decision |
| --- | --- |
| rift.png | The historical blob and the Data Dragon 16.1.1 map 11 PNG have identical SHA-256 hashes. Prepare that exact PNG from Riot for in-product display. |
| lol.webp | Historical notices identify Data Dragon’s Ashe classic splash. The decoded historical WebP and current official JPEG have the same 1215 × 717 dimensions and channel RMS differences under 3.4 on a 0–255 scale, consistent with re-encoding. Prepare the verified official JPEG directly. |
| valorant.webp | The historical Haven splash came through the third-party VALORANT-API mirror. Its independent redistribution grant was unverified. Use the distinct official Haven list-view image identified by the map UUID in Riot’s Public Content Catalog. |
| jett.webp | The historical portrait came through the third-party VALORANT-API mirror. No independent redistribution grant was established. The postponed entry uses the verified map banner and has no Jett portrait. |

The historical notices in commit `e47ea7f` record the mirror URLs. The application does not contact those mirrors. The acquisition script verifies content before replacing a cached file. For the versioned ZIP it requests the stored member’s byte range and checks length and SHA-256. A changed CDN payload requires a new review. Raw Riot assets, including the byte-identical Rift icon, stay out of the clean public Git history. [League developer documentation](https://developer.riotgames.com/docs/lol) · [VALORANT developer documentation](https://developer.riotgames.com/docs/valorant)

## Lore identity sprint image verification

The existing development process on port 5175, a fresh Vite server on 5181 and preview under `/macallan-pick/` all served the same route structure. On each origin the browser decoded all 18 verified CS2 photographs and their 18 thumbnails. The audit captured no console errors or failed HTTP responses on the inspected routes. The reported single-level header matches source from before the game-centric changes. The screenshot’s historical process or cache state could not be established. The `#library` bookmark has historically opened the CS2 desk and now resolves to `#/cs2`. The existing `#pools` alias opens Maps.

The lore identity sprint ended with 18 verified photographs and 33 entries without verified photographs. The existing missing group includes community and layout-specific Wingman entries. Valve operation and map release material and the Steam Workshop were reviewed for additional sources. No reviewed source supplied a sufficient per-image provenance and permission basis for adding those files. If an approved rendition fails, the card tries the other local rendition. PNG export first tries the full-size photo. Fallbacks use original contours, the map name and a photo-unavailable label. [Inventory](map-assets.json) · [Steam terms](https://store.steampowered.com/subscriber_agreement/#2) · [Workshop FAQ](https://www.counter-strike.net/workshop/workshopfaq)

## Match-day asset review · December 7, 2026

The staged Steam announcement feed and Valve's news index showed no later queue changes after the November 17 Cobblestone update and its map fixes. The reviewed 51-entry snapshot remains in place. Competitive has 13 photographed maps. Premier and Active Duty each have seven. Wingman has three photographed entries out of eight.

The new Nuke B, Overpass B and Vertigo A previews are Valve game screenshots from the pinned index. They show the relevant playable bombsites. The layout-specific selection IDs remain distinct from the five-player maps. The inventory lists source, ownership, noncommercial fan-work basis, both WebP dimensions and content hashes. The three current community Wingman maps and Pool Day still require per-image rights review. The specific Inferno and Cobblestone Wingman views still require visual verification. Archived community photography is withheld pending the same rights and identification review. [Valve updates](https://www.counter-strike.net/news/CS2) · [Vertigo release notes](https://store.steampowered.com/news/posts/?appgroupname=Counter-Strike%3A+Global+Offensive&appids=10%2C80%2C240%2C730&enddate=1717019112&feed=steam_community_announcements) · [Layout references](https://www.hotspawn.com/counter-strike/guide/all-maps-in-cs2) · [Inventory](map-assets.json)

Tournament logo uploads accept the same decoded JPEG, PNG and WebP inputs as team logos. The browser re-encodes them as bounded raster WebP data. Match JSON imports check raster dimensions and decode the image before accepting it. Shared links include stage text and omit raster data. Original audio is synthesized from oscillator and gain envelopes at runtime.


## VALORANT integration review

The Competitive snapshot retains its 13.08 effective patch and was verified on 7 December 2026 through 13.11. Premier V26 Act 6 is an independent dated eligibility snapshot. Champions Shanghai, Game Changers Championship and NA Qualifier each have their own event ID, rulebook and pool. The standard library contains 13 Spike maps, including six rotated out of Competitive, plus 12 other-mode reference entries. The 13 standard maps have 26 verified Riot gallery renditions. [Map and rule evidence](VALORANT_INTEGRATION.md#map-and-asset-evidence) · [Asset inventory](valorant-map-assets.json)

Run `npm run catalog:check` for offline snapshot and manifest validation. `npm run artwork:prepare` verifies cached bytes or acquires missing renditions and checks their pinned hashes before writing. Keep historical event editions immutable so their matches continue to replay. A candidate retrieval failure leaves the existing data and image cache in place.

## League champion snapshots

The standard `en_US` and `tr_TR` Data Dragon summaries and square portrait hashes are pinned at 16.23.1 and 16.20.1. The candidate command retrieves only those localized summaries and individual portraits. Keep older versions available for match replay and exports. [Champion data and provenance](LEAGUE_COMPLETION.md#data-dragon-and-licensing)
