<picture><img src="public/mark.svg" width="56" height="56" alt="Macallan Pick logo"></picture>

# Macallan Pick

**Pick your maps. Choose your side. Play.**

A free and independent esports tournament utility for Counter-Strike 2, VALORANT and League of Legends. Set up a series, run a map veto or champion draft, record starting sides and hand off the result. The interface is available in English and Turkish.

| Game | Match workflow |
| --- | --- |
| **Counter-Strike 2** | Quick Pick and BO1, BO3 or BO5 vetoes. Use Competitive, Premier, Wingman or custom pools, including Cobblestone where applicable. Record CT/T assignments or the preset's decider rule. |
| **VALORANT** | Quick Pick, BO1, BO3 and BO5 vetoes, the reviewed Competitive rotation, dated VCT event presets, custom pools and Attack/Defense assignments. |
| **League of Legends** | Quick Selection and independent First Selection for map side and draft order. Run Standard or hard Fearless Draft in BO1, BO3 or BO5, record results and carry the series forward. |

Tournament setup supports team profiles, event branding, optional turn clocks and keyboard controls. Each game has a Match Center, a Broadcast Mode for a second tab on the same browser and result handoffs such as PNG, JSON, text, print or read-only links where supported.

## Cinematic coin toss

Four original Blender models cover the three games and the Classic coin. The animation presents an already selected result, and the winner is also announced in text. Settings provide a lightweight CSS coin and respect reduced motion. Sounds are optional. [Coin controls and designs](docs/COIN_3D_SYSTEM.md)

![The Classic coin in the running Macallan Pick coin tool](docs/screenshots/coin.webp)

## Stack and architecture

The static application uses TypeScript, React, Vite, Tailwind CSS, shadcn/ui primitives, Zustand, Zod, i18next and Three.js with React Three Fiber. Vitest covers the rules and Playwright exercises the production build.

Pure game rules and replay engines live in `src/features/games/` and `src/features/veto/`. Each game owns its match workspace and views. Persisted records and imports are validated at application boundaries. Hash routing supports direct links on a static host, and route modules and the 3D coin scene load on demand. [Architecture](docs/ARCHITECTURE.md) · [Rules and formats](docs/GAME_RULES.md) · [Match file formats](docs/MATCH_FILES.md)

## Run locally

Use Node.js 24 and npm with the checked-in lockfile.

```sh
npm ci
npm run dev
```

The first development or production build retrieves reviewed artwork from the sources in the asset inventories and verifies its hashes. Later builds can reuse the ignored `artifacts/publisher-art/` cache. Production browsers load these assets from the application's origin. [Asset sources and terms](THIRD_PARTY_NOTICES.md)

## Verify and build

```sh
npm run catalog:check
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium firefox
npm run test:e2e
npm run coin:audit -- "artifacts/coin-audit-$(date +%s).json"
```

Use `npm run preview -- --host localhost --port 4173 --strictPort` to view the build at [http://localhost:4173/macallan-pick/](http://localhost:4173/macallan-pick/). The host serves `dist/` at `/macallan-pick/`. Direct links use the hash for routes, for example `/macallan-pick/#/league`.

CI validates the source and tests a production build. Once publication and deployment are authorized, a maintainer can configure GitHub Pages to use GitHub Actions and manually dispatch **Deploy reviewed site** from `main`. [Release checklist](docs/RELEASE_CHECKLIST.md)

## Privacy and limitations

- Workspaces, settings, history and uploaded images live in the current browser profile. Clearing site data clears these records. Export JSON for a portable copy.
- There are no accounts, telemetry, live game feeds or remote rooms. The operator records match decisions and League game results.
- A shared result link contains names and choices in the URL fragment. Anyone with the link can read them. Uploaded image bytes stay out of read-only links and may be present in exported files.
- Pools and champion catalogs are dated snapshots. Event presets apply to the named edition and custom rules are organizer-defined. Check the current rulebook and enter event-specific champion restrictions before running a tournament.
- Timers signal expiry and leave the decision to the operator. Some maps use original fallback art, and the CSS coin handles unavailable WebGL.

## Legal & Credits

The MIT license covers original Macallan Pick source code and technical documentation. The brand, logo, Blender coin artwork and original team emblems have separate terms. Riot and Valve IP, other third-party artwork, fonts and dependencies remain subject to their respective terms. [MIT license](LICENSE) · [Asset permissions](ASSET_LICENSES.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

Macallan Pick is an independent, noncommercial project. Riot Games does not endorse or sponsor it. Riot Developer Portal registration and the product audit remain pending. Open **Legal & Credits** in the app for the publisher notices and exact asset sources. [Release and publication status](docs/release/PUBLICATION_PREFLIGHT.md)

### Türkçe

Macallan Pick, Counter-Strike 2, VALORANT ve League of Legends için ücretsiz bir turnuva aracıdır. Arayüzü **TR** düğmesiyle Türkçe kullanabilirsiniz. Maçlar ve takım ayarları tarayıcıda saklanır. Yedek almak için sonuçları JSON olarak dışa aktarabilirsiniz.

[Dev by macallantheroot](https://github.com/MacallanTheRoot)
