# Game identities

| Game | First suggestion | Second suggestion | Additional presets |
| --- | --- | --- | --- |
| CS2 | SAS, steel blue with a segmented patrol shield | Phoenix Connexion, bronze with angular wings | FBI, SWAT, SEAL Team 6, KSK, Gendarmerie Nationale, Elite Crew, The Professionals, Sabre, Guerrilla Warfare |
| League | Demacia, pale brass with a shield plate | Noxus, muted crimson with an iron-inspired angular mark | Piltover, Zaun, Ionia, Freljord, Shurima, Bilgewater, Shadow Isles |
| VALORANT | VALORANT Protocol, Alpha Earth | VALORANT Legion, Omega Earth | Static presentation while competitive tools are upcoming |

The shared registry in `src/features/games/identities.ts` stores IDs, titles, short names, categories, palette, emblem keys and per-profile sources. Region and faction group captions are localized. A selection copies editable branding into the existing team record. The team configuration holds the name, color, tag, seed, logo and optional profile ID and emblem. Picking another profile or restoring the default replaces branding while preserving the seed. A neutral entry starts with the localized Team 1 or Team 2 name. A user-uploaded logo takes visual precedence.

CS2 faction terminology follows the game usage. Valve’s operation pages establish the relationship to the agent collections. The community Counter-Strike reference groups the faction names and documents the CS2 defaults. The names in the utility refer to the game context. The project emblems are original geometric drawings. [Valve’s Shattered Web](https://www.counter-strike.net/shatteredweb?l=en) · [Valve’s Riptide](https://www.counter-strike.net/riptide) · [Faction terminology](https://counterstrike.fandom.com/wiki/Category:Factions) · [CS2 default models](https://counterstrike.fandom.com/wiki/Counter-Strike_2)

The League references are the nine relevant regional names in Riot’s Universe and map. The palette and drawing associated with each region are Macallan Pick’s design. [Riot Universe](https://universe.leagueoflegends.com/en_US/) · [Demacia](https://universe.leagueoflegends.com/en_US/region/demacia/) · [Noxus](https://universe.leagueoflegends.com/en_US/region/noxus/) · [Runeterra map](https://map.leagueoflegends.com/en_US)

VALORANT uses the independent lore references for the Protocol and Legion. Its token and emblems are project artwork. The game cover remains the previously reviewed Haven artwork. [Protocol](https://wiki.playvalorant.com/en-us/VALORANT_Protocol) · [Legion](https://wiki.playvalorant.com/en-us/VALORANT_Legion) · [Publisher artwork manifest](publisher-assets.json)

Coin faces belong to entrants A and B. The recorded toss determines entitlement under the selected procedure. Series replay determines map ownership and starting sides. Entrant identity is separate from CT/T, Attack/Defense, Blue/Red, draft priority and action state. An entrant using the SAS preset can start on T, and a Demacia entrant can start on Red Side.

The optional identity fields use the existing schemas and storage keys. A saved entrant retains its stored name, color and emblem values. Legacy entries without IDs use the existing fallbacks. Existing archives, match imports and drafts keep their labels and branding, including Alpha and Bravo. New suggestions apply to fresh configurations and explicit resets. Shared links retain their existing compact format.

## Match-day preferences

New matches can use the game-themed, Macallan Pick classic or team-emblem coin. The classic design uses the project mark and reverse geometry. The team design uses the stored entrant colors and renders compatible uploaded raster logos on their corresponding faces. The committed draw and the first-action rule are independent of this presentation choice. Settings offers system motion or reduced motion, both honoring operating-system motion reduction.

The CS2, League and VALORANT audio palettes use original synthesis. CS2 uses a metallic overtone, League uses softer pitched chimes, and VALORANT Settings previews a digital tone. VALORANT remains a reference workspace.

## Modeled coins

The original entrant emblems are struck into game-specific Blender models. Uploaded raster art, alternate emblems and team colors map to the assigned face without changing tournament roles. Macallan Classic preserves the original project marks. [Coin design reference](COIN_3D_SYSTEM.md)
