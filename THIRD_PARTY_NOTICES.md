# Third-party notices

Original Macallan Pick source code and technical documentation are licensed under MIT. The Macallan Pick branding and logo, original Blender coin artwork and original team emblems have separate terms. Publisher IP, other third-party artwork, icons, fonts, component code and external skills retain their own terms. [MIT license](LICENSE) · [Asset permissions](ASSET_LICENSES.md)

## Publisher artwork

This free, noncommercial fan utility uses resized WebP images and CSS crops. These images remain the property of their respective publishers.

| Local asset | Owner and original |
| --- | --- |
| arena.webp | Valve, CS2 gameplay [Steam screenshot](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/730/ss_2254a50f27951fb9028bc00b93a7f2ed7aac1e13.1920x1080.jpg?t=1793054556) |
| cs2.webp | Valve, CS2 team image [Steam screenshot](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/730/4ef95eed5fcd98c576bf13e024bc6c845b622132/ss_4ef95eed5fcd98c576bf13e024bc6c845b622132.1920x1080.jpg?t=1793054556) |

The integrated compositions use Valve game content on the basis of its noncommercial fan-art terms. Public redistribution of the separate source images and emblems still requires maintainer confirmation. [Steam Subscriber Agreement §2.D](https://store.steampowered.com/subscriber_agreement/)

## Riot Games artwork

Macallan Pick was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project. The separate Riot Developer Portal boilerplate is visible in the app and reproduced in English in Legal & Credits. [Riot Developer Portal policies](https://developer.riotgames.com/policies/general)

The League entry uses the official Ashe classic splash. The setup and side-selection views use the Summoner’s Rift map icon. Both come from Data Dragon. The game selector’s VALORANT entry uses the Haven list-view banner from Riot’s Public Content Catalog 08.09. The exported League graphic retains the original Macallan Pick selection illustration.

The source repository carries acquisition instructions and hashes. The local build includes the reviewed images within the product. Riot retains the rights. Macallan Pick grants no independent license to redistribute these images. Product registration and audit are pending maintainer action. [Developer policies](https://developer.riotgames.com/policies/general) · [League assets](https://developer.riotgames.com/docs/lol#data-dragon) · [VALORANT assets](https://developer.riotgames.com/docs/valorant#assets) · [English fan policy](https://www.riotgames.com/en/legal) · [Turkish fan policy](https://www.riotgames.com/tr/yasal) · [Exact sources and hashes](docs/publisher-assets.json)

### League champion portraits

The League library, draft arena, broadcast and result graphics use Riot’s standard Data Dragon square champion portraits for versions 16.23.1 and 16.20.1. Their snapshot inventories record the locale data endpoints, source version, portrait filename, dimensions and SHA-256. The distribution uses them in the integrated noncommercial fan utility. Riot Games retains ownership and product registration and audit remain pending for publication. [Data Dragon documentation](https://developer.riotgames.com/docs/lol#data-dragon) · [Current snapshot](src/data/champions/16.23.1.json) · [Worlds snapshot](src/data/champions/16.20.1.json)

### VALORANT map photography

The local VALORANT library, veto desk, broadcast and PNG use scenes from Riot’s official map gallery. The inventory records the original images and 26 optimized WebP renditions, with dimensions, dates and hashes. Build-time retrieval writes to the ignored publisher-art directory. Public gallery access and attribution do not establish permission for these app uses. Product registration and audit remain pending. The maintainer considers the artwork acceptable for the intended publication. Riot’s fan policy expressly restricts unauthorized app use of Riot IP. The Summit gallery photography and other gallery renditions are separate from the documented Public Content Catalog. Public app display and distribution require a confirmed authorization or permitted replacements. [Riot map gallery](https://playvalorant.com/en-us/maps/) · [Riot fan policy](https://www.riotgames.com/en/legal) · [VALORANT asset inventory](docs/valorant-map-assets.json)

## Code, icons and fonts

The Input source derives from the shadcn/ui new-york-v4 registry. License text ships in public/licenses/shadcn-ui.txt. Lucide icons ship with public/licenses/Lucide.txt. Barlow Condensed and IBM Plex Mono are distributed through Fontsource under SIL OFL 1.1. Their notices ship alongside the built site in licenses/. Vite also emits a bundled dependency license inventory.

External shadcn, Unslop and GSAP skill files were consulted locally and retain their upstream licenses. Skill files are outside the distribution. No React Bits component or animation library is bundled.

## CS2 map photographs

The 20 local WebP map previews in public/maps derive from Valve game imagery indexed by [MurkyYT/cs2-map-icons at the reviewed revision](https://github.com/MurkyYT/cs2-map-icons/tree/f187cf861fe87e08e4292349904ddebac905fa9a). Each catalog record with an imageSource identifies the precise input file. The local filename is its level ID followed by .webp. The provider attributes the game assets to Valve and its indexing service confers no independent license on them.

Valve's announcement supplies the Cobblestone photograph, showing the snowy courtyard in the CS2 Cobblestone remake. The gallery uses a resized poster frame from the announcement’s first video. [The Cobbled Road to Singapore](https://store.steampowered.com/news/app/730/view/1849827110421973)

Full and thumbnail WebP renditions use the same noncommercial fan-work basis described above. The inventory records the precise source, owner, permissions, local filenames and verification hashes. Twenty-eight community entries retain a fallback pending permission for the specific photograph. Three shared-level Wingman cards use Valve game images of the playable bombsite (Nuke B, Overpass B and Vertigo A). The crops depict those areas in CS2 without illustrating the Wingman boundaries. Inferno and Cobblestone Wingman retain a fallback pending a verified view of their playable area. Author Workshop pages are available from the map details. Uploaded photographs stay local during pool-file sharing. The 13 Competitive map emblems come from the same pinned Valve asset index and use the same noncommercial fan-work basis. Original fallback geometry and the coin treatment are project artwork. [Asset inventory](docs/map-assets.json)

## Entrant identity artwork

Faction and region names are references to their game settings. All new entrant emblems, map placeholders and coin ornament are original Macallan Pick geometry. No real-world agency seal or esports team logo is supplied. Publisher artwork continues to follow the earlier manifest. [Identity sources](docs/GAME_IDENTITIES.md)

## Match-day sounds and uploads

The optional sounds are original Macallan Pick oscillator and gain envelopes. All shipped sounds are synthesized on the device. User-uploaded tournament logos, team logos and photos remain the uploader's responsibility and carry no rights grant from Macallan Pick.

## Documentation captures

The README capture shows the original Macallan Pick interface and Classic coin artwork. Publisher-art workflow captures and QA session logs stay in ignored local artifacts. Public distribution of captures containing publisher imagery requires review of that use. [Release audit](docs/release/RELEASE_V1_FINAL.md)

## Original coin geometry

The Blender models, raised marks and generated machining normal maps are original Macallan Pick artwork with rights reserved. The original software that renders the coins is covered by MIT. They contain no publisher logos, official faction art or sampled sound. The Vite dependency inventory includes the Three.js MIT notice and lists React Three Fiber as MIT. The full React Three Fiber notice ships separately in `licenses/React-Three-Fiber.txt`, since the installed package does not include the license text. [React Three Fiber v9.8.2 license](https://github.com/pmndrs/react-three-fiber/blob/v9.8.2/LICENSE) Blender, the Blender MCP addon and reviewed local skills are development tools outside the web distribution. [Editable files](design/coins/README.md) · [Toolchain](docs/COIN_3D_TOOLCHAIN.md)
