# Coin fairness audit

## Findings

The reported A–B–A–B pattern was not reproduced as a forced outcome at baseline `b2392eb`. I exercised both standalone coin utilities with Playwright MCP against a saved copy of the baseline Pages build. The browser used native Web Crypto and programmatically advanced only presentation time. CS2 produced `BBBABBBBAAAAAABBBABBBABABAABBB`. VALORANT produced `AAABBAAAAABABAABABBAABBABABAAA`. Both contain repeated results and naturally alternating stretches. League has tournament opening tosses in Quick Selection and Tournament Draft, with no standalone coin utility. The maintainer’s original click stream was unavailable for replay.

The baseline had three independently unbiased implementations. CS2 and League tournament paths used odd byte parity for Heads. The CS2 standalone and VALORANT paths used even 32-bit indices for Heads. All were stateless. A near-immediate second standalone action was rejected by the synchronous motion guard. The animation used an attempt counter for cosmetic spin and accepted an already-drawn target. Settled rotations were absolute. The CSS fallback always began at Heads even when the previous toss ended at Tails, so a repeated toss could jump visually at launch. The VALORANT tournament path sampled the RNG before the write checked the editor lease. League had a similar draw-before-write order. These were distinct issues and do not explain or prove forced alternation. No production code includes the browser-test RNG overrides.

## Draw and reveal flow

| Path | State authority | Heads / Tails entitlement |
| --- | --- | --- |
| CS2 Quick Pick and Tournament | Shared draw inside the current-match write, then `recordFlip` | A / B. The existing preset determines direct first action or choice of position. |
| VALORANT Quick Pick and Tournament | Shared draw inside the current-match write, then `recordCoin` | A / B. The selected edition determines veto role assignment or role choice. |
| League Quick Selection and Tournament Draft | Shared draw inside the active-series write, then `advance` records a coin event | A / B. The winner receives First Selection entitlement under the applicable rule. |
| CS2 and VALORANT standalone | Shared draw, then local component result | A / B. No match record is written. |

The single production function draws one unsigned byte from Web Crypto, with odd mapped to Heads and even to Tails. Both parities have 128 inputs. A missing or failing Web Crypto provider raises a localized error and produces neither a result nor an animation. No preference, browser input, face history or animation state is passed into the draw. Tournament writes use the existing current-record and editor guards before accepting a draw and persist it before starting presentation. A failed persistent write cannot produce an announced winner. Historic stored face strings are interpreted exactly as before.

Each successful interaction increments an in-memory toss ID. The ID identifies presentation callbacks and drives cosmetic variation only. Normal motion hides the result until settlement. Reduced motion still allocates an ID and announces the result. Cleanup cancels timers, and expired callbacks are ignored. The renderer measures which model face points toward the camera from the applied quaternion. That measurement is diagnostic. The winner and entitlement derive from the authoritative face. The CSS fallback starts from the prior settled orientation and uses the same committed target. No user-settable seed, query parameter or storage field overrides production randomness.

## Native 100,000-draw diagnostic

Run `npm run coin:audit` to create the default local report. For a separate observation, supply a new output path with `npm run coin:audit -- path.json`. The command runs one fixed-size sample using the exact TypeScript production function and native Node 24 Web Crypto. It refuses to overwrite an existing report. No statistical thresholds run in the test suite.

| Measure | Observed |
| --- | --- |
| Heads / Tails | 50,009 / 49,991 (50.009% / 49.991%) |
| AA / AB / BA / BB transitions | 25,008 / 25,001 / 25,000 / 24,990 |
| Same / alternating adjacent draws | 49.9985% / 50.0015% |
| Longest Heads / Tails / alternating streak | 14 / 15 / 17 tosses |
| Wald–Wolfowitz runs test | 50,002 runs, expected 50,000.998, z = 0.00317, two-sided p = 0.99747 |
| Lag-one Pearson autocorrelation | −0.00003003 |
| 95% Wilson interval for Heads | 49.6991% to 50.3189% |
| Two-sided binomial distribution check | Continuity-corrected normal approximation, z = 0.05376, p = 0.95713 |

These observations are compatible with independent fair draws. They cannot prove cryptographic security, absolute fairness or resistance to modification of the local browser. The raw report and browser diagnostics are kept in `artifacts/coin-polish/fairness-audit/`.

## Revised build browser diagnostic

The production build independently accepted 30 consecutive real standalone clicks per game under `/macallan-pick/`. The harness observed the byte returned by the native browser call, advanced presentation time, and compared it with the calculated camera-facing normal, the DOM winner and the toss ID. It returned the original native bytes unchanged.

| Utility | Sequence | Same-result transitions |
| --- | --- | ---: |
| CS2 | `ABABAABABABBBBBBBABBBBBBBBBAAB` | 16 of 29 |
| VALORANT | `BAAAAAAAAAABBBAAABBBABAABAAAAAB` | 19 of 29 |

Every result agreed with the winning face and announcement, and every utility performed exactly 30 draws. Chromium's WebGL API counters were steady after the first toss across each game. CS2 had 99 buffers, eight textures and 39 framebuffers, and VALORANT had 89, eight and 39. Each utility made one GLB request and released its WebGL context on navigation. The raw diagnostic stores one record per click in `artifacts/coin-polish/fairness-audit/refined-browser.json`. League uses an opening tournament toss and has no standalone utility. Both outcomes for League First Selection are covered by deterministic regression tests.

Playwright MCP repeated the native-draw verification on the final production build. CS2 produced `AABBAAABBAAABBBAAAAABAAAABBBBA` and VALORANT produced `ABABAABABAAAAAAABBBABBBABAABAA`. All 60 observed draws agreed with the actual face, announced winner and lifecycle ID. The per-toss record is `artifacts/coin-polish/fairness-audit/mcp-refined-browser.json`.

## Regression coverage

The deterministic browser tests inject bytes in the test harness and verify `AAAAAA`, `BBBBBB`, `ABABAB`, `BABABA`, `AABBAB` and `BBAABA`. They check one draw per accepted click, new IDs for identical outcomes, the actual 3D facing normal or CSS transform, winner text and League entitlement after the toss and reload. The existing tests retain tournament role selection, read-only state, failed assets, context loss, duplicated clicks, navigation, timer behavior and both languages. Standalone history is disabled by default and stored by game when enabled. It never supplies the draw input and can be cleared without editing a tournament record.
