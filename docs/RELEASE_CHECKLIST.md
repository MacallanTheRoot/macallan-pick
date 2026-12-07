# Release checklist

Use Node 24, npm and the checked-in lockfile. Run the release checks in the preserved development repository. See the [technical release audit](release/RELEASE_V1_FINAL.md) for baseline evidence and the [publication preflight](release/PUBLICATION_PREFLIGHT.md) for the current gate status.

## Verify the candidate

```sh
git status --short --branch
npm ci
npm audit
npm run catalog:check
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium firefox
npm run test:e2e
git diff --check
```

- Finish and restore a CS2 veto. Check Cobblestone, Wingman, CT/T, broadcast, archive and PNG.
- Finish a VALORANT veto using a dated event rule and a custom pool. Check Attack/Defense, broadcast, timer, history and both exchange formats.
- Finish League First Selection, Standard and hard Fearless drafts. Check the later-game entitlement, withdrawn draft decisions, patch restoration and exported draft graphics.
- Check cross-game storage, legacy bookmarks, EN/TR, keyboard operation, downloaded PNG dimensions and readable layouts in Chromium and Firefox. Review private evidence under `artifacts/release-v1-final/`.
- Verify source dates, publisher inventories, matching hashes, visible Riot notices, third-party licenses and the footer link.
- Run `npm run preview -- --host localhost --port 4173 --strictPort` after the suite. Verify `/macallan-pick/` and the hash routes. A first build needs access to the reviewed artwork endpoints.

## Clear publication gates

1. Register the integrated product in the Riot Developer Portal and complete its audit. Record the status and conditions for the actual League and VALORANT workflows and versions. [Registration brief](release/RIOT_REGISTRATION.md)
2. Present the exact intended uses of the VALORANT public catalog banner, gallery photography and versioned Data Dragon assets, including static hosting, broadcast, screenshots and downloadable graphics. Confirm repository redistribution separately, including the standalone Valve map photographs and emblems. Obtain permission for any unresolved use or approve replacements and repeat verification. [Third-party notices](../THIRD_PARTY_NOTICES.md)
3. Verify the root MIT license and package metadata for original code and technical documentation. Keep the asset permissions and dependency notices alongside them. [Licensing decision](release/LICENSING.md)
4. Approve the exact export tree. Apply the checked branch and source-history procedure below. Confirm GitHub ownership, remote state and permissions. Publishing requires all gates to pass.

## Keep development history separate

The development repository is the working history. The independent publication repository carries the verified tree and a clean public history. The historical development commits include material excluded from distribution.

- Commit and review the complete source tree in development. Export that commit with `git archive` into a new empty directory. Omit caches, local logs, customer data, credentials and the development `.git` directory. Compare the export’s Git tree hash with the approved development tree hash.
- For a first publication, initialize an independent `main`, use the account’s verified noreply identity and commit the approved contents. Audit all reachable objects. Confirm the target owner and branch before configuring a remote. Preserve an existing remote only after verifying it belongs to the intended clean history. An unrelated remote history requires maintainer resolution.
- For subsequent updates, export the newly approved development commit to a fresh staging directory or transfer a reviewed binary Git diff between two matching source trees. Apply its reviewed file additions, updates and tracked deletions to a checkout of the latest public `main`. Preserve that checkout’s own Git metadata. Stage and verify the tree hash, audit the diff and commit on top of public `main`. Keep a local record of each development commit, public commit and matching tree hash.
- Push only from the clean publication checkout. Use a normal fast-forward push after reviewing workflow triggers. Verify the remote commit, tree, README, visibility, default branch and completed CI outcome. Keep the development repository’s remotes independent.

## Deploy to Pages with separate approval

GitHub pushes trigger CI with read-only contents permissions. Deployment uses a separate manual workflow. Once the asset gate is resolved and the approved branch is pushed, select **GitHub Actions** as the Pages source, dispatch **Deploy reviewed site** on the approved `main` commit and watch that run through completion. Verify the static subpath, home and game routes, Credits and a PNG download. Check the completed CI run and live Pages deployment before adding the operational URL to the README. The initial release version is the `v1.0.0-rc.1` prerelease.

## Coin acceptance

Validate the four GLBs with `python3 scripts/coins/validate_coins.py` and review the real canvas in supported Chromium and Firefox environments. Check repeated equal outcomes, the lightweight and reduced-motion paths, unavailable models, context loss, restored outcomes and both logo orientations. Use `npm run coin:audit` for a separate native Web Crypto diagnostic and retain the raw sample under the local artifacts directory. Check that standalone history is opt-in and separate from tournament records. Keep Blender review renders, browser recordings and MCP settings out of the source export.

Both `macallan-pick-public-v1` and `macallan-pick-public-coin-3d` predate the fairness and visual refinements. Use the independent final local export at `macallan-pick-public-v1-final` for review. The four public release gates above still apply. [Coin system](COIN_3D_SYSTEM.md) · [Fairness audit](COIN_FAIRNESS_AUDIT.md)
