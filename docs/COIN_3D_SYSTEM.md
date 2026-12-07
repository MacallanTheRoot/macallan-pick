# Cinematic 3D coin

The CS2, VALORANT and League presentations use one shared native Web Crypto draw. A tournament writes its result before beginning playback. The renderer receives the face as immutable input. Winner announcements and rule entitlements use the committed face. Standalone tosses receive a new lifecycle ID for each accepted click, including consecutive identical results. An optional, game-scoped standalone history records reported results locally. It is off by default and can be cleared separately from tournament records. [Coin fairness audit](COIN_FAIRNESS_AUDIT.md)

## Models and source

| Design | Editable scene and runtime delivery | Design details |
| --- | --- | --- |
| Tactical Challenge Coin | [CS2 Blender](../design/coins/cs2.blend) · [GLB](../public/coins/cs2.glb) | Gunmetal, swept steel brushing, precision reeds, brass indices and distinct SAS and Phoenix-inspired relief. |
| Radianite Token | [VALORANT Blender](../design/coins/valorant.blend) · [GLB](../public/coins/valorant.glb) | Eight alloy facets, segmented machining and coral enamel around distinct Protocol and Legion relief. |
| Runeterra Medallion | [League Blender](../design/coins/league.blend) · [GLB](../public/coins/league.glb) | Patinated antique brass, heraldic ornament, blue and garnet enamel on opposing faces. |
| Macallan Classic | [Classic Blender](../design/coins/classic.blend) · [GLB](../public/coins/classic.glb) | Dark brushed metal with sparse brass marks and distinct front and reverse brand relief. Available in each game. |

The closed mesh is built around a centered origin. In glTF coordinates, the front normal is +Z and the back normal is −Z. Each body has bevels, relief geometry, edge detail, UVs and a packed 256 × 256 tangent-space normal map baked from an analytic machining pattern. The asset pipeline and preview commands are documented alongside the [editable scenes](../design/coins/README.md). The model files are integrated original project artwork. [Third-party notices](../THIRD_PARTY_NOTICES.md)

| Model | GLB bytes | Triangles | Exported vertices | Embedded normal-map bytes |
| --- | ---: | ---: | ---: | ---: |
| CS2 | 840,588 | 9,124 | 14,824 | 55,482 |
| VALORANT | 729,156 | 8,020 | 12,848 | 48,710 |
| League | 846,244 | 8,736 | 14,006 | 103,189 |
| Classic | 728,920 | 7,984 | 12,698 | 55,482 |

The selected model's texture is embedded at 256 × 256 pixels. The exporter provides explicit tangent data for all normal-mapped primitives. The project validator checks their type and count, along with modeled face orientation and the one-megabyte delivery budget. Khronos glTF Validator reported zero errors and zero warnings on each model. Both browser engines rendered the normal maps and relief. [glTF Validator](https://github.com/KhronosGroup/glTF-Validator)

Game and team designs can place a validated logo or the selected original emblem and team color on an independently oriented face. The overlay uses a small local canvas texture with aspect-fit padding. The reverse plane faces outward so it reads left to right when Tails wins. The classic option preserves both original brand faces. Short engraved indices distinguish the two modeled faces, and the existing DOM labels identify the team assigned to each.

## Timeline and fallback

The 3.06-second presentation launches at 270 ms, follows a ballistic arc, contacts the surface at 1,650 ms, finishes the small bounce at 1,990 ms, settles by 2,720 ms and reveals the winner at 3,060 ms. After contact a damped precession gradually brings the coin to rest. The cylinder's support distance keeps its lowest edge above the visible floor, and an analytic contact shadow anchors the coin. Small camera changes follow the launch and reveal. The toss ID controls cosmetic variation only. The final quaternion targets the committed face in absolute model coordinates. Historic results open directly in that pose.

The shared CoinArena places assigned teams beside the coin on desktop and pairs the panels above it on mobile. The accessible action, winner and competition-specific entitlement remain in the DOM. The CSS coin covers lightweight mode, loading, context creation failure, missing GLBs and context loss. A toss committed before the model is ready defers canvas work until after reveal. Reduced motion reveals promptly and a changed motion preference can settle an in-progress toss. Stored or restored results never replay sound. The existing synthesized audio is opt-in and follows the defined timeline cues. The timing regression test uses a deterministic audio endpoint alongside the controlled browser clock.

Only an opened coin screen loads the WebGL chunk and only its selected model. Chromium and Firefox verified the production path under `/macallan-pick/`. The canvas caps pixel ratio at 1.35, invalidates while moving and settles into demand rendering. Models, face textures, reflection targets, listeners, animation callbacks and timers are released on unmount or replacement.

## Measurements

The production entry is 516.40 kB minified and 159.70 kB gzip, compared with 159.36 kB gzip at the baseline. The lazy WebGL chunk is 971.27 kB minified and 258.30 kB gzip, compared with 258.14 kB gzip at the baseline. Vite reports a minified-size advisory for both. The model and 3D code stayed off unrelated routes. Thirty repeated Chromium tosses per standalone utility held its tracked resource counts steady and made one model request per utility. Navigation released each context. [Coin fairness audit](COIN_FAIRNESS_AUDIT.md)

At 1,024 × 820 with video capture disabled, route-to-rendered-ready wall time ranged from 0.95 to 3.06 seconds in Chromium and 0.75 to 1.39 seconds in Firefox. The timed routes include League's series setup and Classic's settings interaction. Chromium SwiftShader median frame intervals were 28.9–35.6 ms with 52.9–83.2 ms 95th percentiles. Headed Firefox on Mesa llvmpipe measured a 17 ms median and an 18 ms 95th percentile across the four models. Each scene drew zero frames in the 400 ms idle windows before and after the toss. These are local software-rendering observations. Physical-device GPU load was outside the measurement. The raw records are in `artifacts/coin-polish/after/performance-*-isolated.json`.

## Quality gate

Catalog checks, ESLint, TypeScript and the production build passed. Vitest passed 332 tests. The complete Playwright suite passed 260 tests in Chromium and Firefox at `/macallan-pick/`. The separate headed Firefox run passed 14 focused checks for real WebGL, repeated outcomes, both logo orientations and League entitlement. The native 100,000-draw diagnostic is recorded separately from the mandatory tests. [Reproduction and evidence](COIN_3D_TOOLCHAIN.md) · [Fairness audit](COIN_FAIRNESS_AUDIT.md)

## Evidence and publication

The before-and-after evidence is under `artifacts/coin-polish/`. Each Blender set has 20 front, back, edge, three-quarter and material previews. The final 192 browser captures cover ready, launch, mid-flight, landing, wobble and reveal in Chromium and Firefox at 320, 390, 768 and 1440 CSS pixels. The fallbacks folder contains four additional 390-pixel Turkish captures for WebGL disabled, GLB failure, context loss and reduced motion. Both browsers have four recordings. Chromium clips use real-time playback and Firefox clips contain actual rendered frames sampled with the controlled clock.

Both earlier publication candidates are stale and retained separately. A fresh review candidate is prepared at `~/Downloads/projects/macallan-pick-public-coin-polish` with a single local commit. The outstanding Riot registration, audit, VALORANT gallery review and original-code licensing decisions still apply. [Release checklist](RELEASE_CHECKLIST.md) · [Toolchain evidence](COIN_3D_TOOLCHAIN.md)
