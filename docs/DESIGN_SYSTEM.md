# Tournament desk

Keep the original wordmark, Barlow Condensed display type, IBM Plex Mono metadata, carbon surfaces and warm ivory text. Brass identifies the primary action. Team colors identify entrants, while CT blue and T amber identify map-local starting sides. The team emblem survives role reassignment.

The library gives CS2 one photographic entry point. The other titles appear in compact scheduling rows. The working screens replace the entry image with opposing team panels, a photographic map grid and an ordered event log. Selected, banned and picked maps carry text or shape indicators alongside color. Missing photographs have a labeled fallback.

Use native labels, selects and buttons, the existing shadcn Input, pressed states for map selection, visible focus, and a native modal dialog for destructive resets. Mobile keeps a compact acting-team bar and a jump to pool controls. The coin’s CSS transform runs only after persistence and ends immediately for reduced-motion users. Print removes controls and preserves the match record.

The Unslop review uses actual local screenshots of the game library, setup, pool builder, coin, live veto, side choice and result. Review at 320, 390, 768, 1440 and 1920 pixels after layout changes.

## Player journey

Use system sans-serif for instructions, form controls and navigation. Reserve condensed display type for headings and mono for compact technical values. Give each stage a named primary action. At narrow widths the progress strip shows the current stage name and step numbers, and assistive technology retains every stage name. Keep setup actions within thumb reach and account for the device safe area.

On Home, show the entrant names, series cards, pool photographs and starting method together. An active match takes priority with a resume action. Show the other titles as availability rows with the Riot disclosure beside them. Use a separate credits page for full notices and attribution. On setup, give names and series length priority. Keep emblems, seeds and the detailed sequence behind tournament options. Review the six supported widths, including 1024 pixels.

## Tournament arena

Opposing entrant panels carry the team name, emblem, tag and color. The active turn uses a plain action label at the board and in its confirmation region beside the board on desktop or directly beneath the selected row on mobile. Keep map photography recognizable after a ban. Show map order and ownership in the series list, with a numbered overlay on selected cards. Side choices show both teams’ assignments before selection.

The coin has a brass wordmark face, a silver reverse and an engraved rim. Its brief CSS rotation is the only staged moment. Reduced motion presents the committed face immediately. The mobile board uses two columns, collapsible history and a confirmation control within thumb reach.

## Match center and result sheet

The center gives each match its state, local date where known, two entrant identities, format and pool size. Completed cards add the ordered maps. The primary link opens the draft, active board or result. An import preview explains what will be created before committing it. The history disclosure keeps the mobile result focused on the numbered map photographs and side assignments.

The 1920 × 1080 sharing graphic uses the original mark, entrant panels, a single row of numbered map cards, ownership, per-map sides and developer credit. Wrap long labels, reserve a labeled image fallback and draw local images directly to canvas. The standalone graphic is independent of viewport and browser controls.

## League selection desk

The Unslop review retained the shared wordmark and navigation. The entry, setup and series sheet share an original paired Blue/Red selection mark. On mobile it becomes a compact figure beside the map name. Blue and Red accents label sides. Entrant colors remain attached to teams through swaps.

First Selection presents the relevant choices with the opponent’s complementary assignment inside each button. A separate per-game sheet shows the resolved side and pick order, the entitlement and the manually recorded winner. The tournament graphic pairs the team score with a per-game table and carries Riot’s fan-project notice. The review covered setup, selection and results at 390, 768 and 1440 pixels, with a 320-pixel overflow check.

## Game selector and themed workspaces

The Unslop review found that the former home led directly into CS2 setup, put the two other titles below map tools, and used a shared Match Center for different record types. The selector now gives each game a photographic entry, a title and an availability label. On desktop the three photographs form a horizontal strip. At narrow widths they become horizontal rows, leaving room for full game names.

The wordmark and language controls stay in the same position across workspaces. The primary navigation selects a game. The second row selects a page and exposes its current state to assistive technology. The mobile header gives each row its own space. The broadcast view retains its presentation layout.

The document’s `data-game` sets inherited palette variables in `src/platform.css` before each routed view paints. Canvas, surface, elevation, text, border, accent, primary action and focus are shared roles. CS2 uses graphite and warm amber, VALORANT uses slate and coral, and League uses deep blue and brass. Picked, banned and pending states retain independent tokens. Team colors and starting sides remain attached to their existing game components. Neutral routes retain the Macallan wordmark colors.

The CS2 cover, Ashe, Haven and the Rift illustration come from the existing publisher inventory. All navigation and legal notices use the existing locale system. The screenshot review found the mobile League setup title obscured the map. The final narrow layout reserves a map illustration beside the heading and keeps the description below. Browser evidence lives under `artifacts/game-centric-redesign/{chromium,firefox}/platform/` and the active CS2 captures under each browser’s `cs2/` directory.

The redesign passed catalog validation (51 entries and 18 verified photographs), ESLint, TypeScript, 261 unit tests, the production build and 134 Chromium/Firefox tests at the Pages base. Compared with the preceding legal-compliance build, the main JavaScript bundle went from 148.42 to 145.71 kB gzip and the main stylesheet from 14.82 to 15.64 kB gzip. These are bundle measurements. Image transfer varies by route and cache state.

## Entrant and coin presentation

The Unslop review focused on two low-information areas visible in the previous screenshots. Generic team initials offered little recognition during a toss, and the striped map placeholders looked like empty cards. The team editor pairs a readable name field with a grouped profile selector. The coin carries that entrant’s project emblem or uploaded logo. CS2 uses steel and bronze, League uses brass edging and deep blue, and the static VALORANT token uses angular slate and coral. The animation and timing are shared. The name stays in real text alongside the coin.

The map placeholder uses a single original contour silhouette with explicit copy. Approved images continue to supply the map board’s main color and detail. Gameplay colors remain separate from team branding and the main action. Narrow layouts give long names and multiword translations room to wrap. [Identity and emblem references](GAME_IDENTITIES.md)

The screenshot matrix under `artifacts/lore-identity/` preserves the earlier renders and the updated Chromium and Firefox runs at 320, 390, 430, 768, 1024, 1440 and 1920 pixels. The mobile follow-up uses a wrapping team name field and stacks long-name branding details. Both changes were checked against the Turkish Quick Pick layout.

The final check passed 261 unit tests and 156 Playwright tests. Catalog validation confirmed 51 entries and 18 verified photographs. Lint, strict type checking and the production build passed. The gzip entry bundle grew from 145.71 to 149.67 kB, and the main stylesheet from 15.64 to 16.18 kB.

## Match-day surfaces

Map cards lead with a consistent photographic crop. The name and one short metadata line sit below it. Selected cards retain the check mark and pressed state. The live arena labels pending selections, bans, picks and the decider. Original linework and the photo-unavailable label identify withheld artwork. The library's separate star toggles a favorite without changing selection.

The tournament clock sits with the current action. Use tabular numerals, a short progress bar and a readable pause or expiration label. Live regions announce changes of state. Seconds update inside the clock. Tournament settings, shortcut help and global preferences use native dialogs or disclosure elements with labeled controls. At narrow widths the setup buttons follow the form in document flow.

The 1080p CS2 graphic uses an event masthead, opposing team emblems and a photographic map sequence. BO1 gives the decider one large crop and its own side-assignment panel. Broadcast keeps the map order, turn and branding visible without editable controls. League uses its own theme, team colors, Summoner's Rift art and recorded selection terminology.

## Coin interaction

The coin is the only moving focal point during a toss. The three games keep their original neutral surfaces and restrained palette. The camera follows the toss once and then rests, with quiet reflections and a contact shadow. Controls, Heads and Tails assignments and the winner remain readable in HTML. [Coin design reference](COIN_3D_SYSTEM.md)
