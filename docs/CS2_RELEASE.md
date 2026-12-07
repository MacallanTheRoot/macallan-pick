# CS2 release checklist

## Verify a local candidate

From the repository root, use Node 24 and the checked-in lockfile.

```sh
npm ci
git diff --check
npm run catalog:check
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium firefox
npm run test:e2e
```

Playwright starts the production preview at `http://localhost:4173/macallan-pick/`. For a manual review, stop any previous preview and run:

```sh
npm run preview -- --host localhost --port 4173 --strictPort
```

| Gate | Evidence |
| --- | --- |
| First visit, resume and mobile navigation | Complete BO3 journeys at 320, 390, 430, 768, 1024, 1440 and 1920 pixels, English/Turkish reload, keyboard and reduced motion |
| Rules and tournament sessions | BO1 and BO5 on mobile and desktop, custom roles and sides, single-map automatic decider, full 51-map pool |
| Match management | Separate draft and current veto, confirmed replacement, immutable archive, imported result, rematch and confirmed deletion |
| Sharing | 1920 × 1080 PNG generated with the browser offline after the sheet loads, validated JSON round trips, clipboard and print layout |
| Durable local data | Legacy sheet migration, active v2 migration, invalid or future records, storage denial, failed writes and competing tabs |
| Assets | Inventory validation for full and thumbnail WebP files, publisher credits, withheld-image fallbacks and local uploaded image checks |

The CS2 experience sprint report records the current candidate. Inspect the screenshots and browser logs under `artifacts/cs2-experience/`. The production suite runs in Chromium and Firefox. Publication requires a maintainer decision on the pending original-code license, a configured GitHub repository, GitHub Pages set to **GitHub Actions**, and authorization for the candidate on main. Review dated pool evidence again if Valve changes a rotation before release. Commercial reuse of publisher art requires separate rights review. [Third-party notices](../THIRD_PARTY_NOTICES.md)

## Publish an approved commit

Run these only after the reviewed commit is available on the authorized GitHub repository's main branch. From its configured checkout, compare the remote main hash with the approved local commit, dispatch the manual workflow and watch that dispatch through deployment.

```sh
git rev-parse HEAD
git ls-remote origin refs/heads/main
gh workflow run deploy.yml --ref main
gh run list --workflow deploy.yml --event workflow_dispatch --branch main --limit 5
gh run watch RUN_ID --exit-status
```

Replace RUN_ID with the listed dispatch for the approved SHA. The workflow runs CI, builds the Pages artifact and deploys through the github-pages environment. After publication, open the Pages URL ending in `/macallan-pick/`, create a test veto and download its PNG. The local release gate does not perform these publication steps.
