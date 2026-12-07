# Working on Macallan Pick

Use Node 24, npm and the checked-in lockfile. Keep changes scoped to the requested phase and preserve existing user files. Run lint, strict type checking, unit tests and the production build before handoff. Run the Playwright suite after UI changes and inspect screenshots at 390, 768 and 1440 pixels. The suite also checks 320 pixels.

Keep the veto engine free of React, storage and network access. Add game rules under features/games and keep League draft choices separate from shooter veto. Place application copy in both locale files. Preserve official names. Use real, attributed publisher assets within the permissions listed in THIRD_PARTY_NOTICES.md.

Review source evidence before changing a pool. Add an event identity for tournament overrides and use dated metadata. Preserve the last reviewed snapshot when validation or verification fails. Include no secrets in frontend configuration. Local artifacts belong under artifacts/. Deployment requires a separate release decision.
