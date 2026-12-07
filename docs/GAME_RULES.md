# Game rules

## CS2 tournament rules

The Major-style presets implement the seven-map veto order in Valve’s Major Supplemental Rulebook, referenced by BLAST. The published procedure gives the higher seed its choice of Team A or B. Choosing a coin toss, a manual order or a different pool is a local tournament variation. BO5 uses the custom algorithm. [BLAST rulebook](https://blast.tv/major/rulebook) · [Valve rulebook, Map Pick-Ban](https://github.com/ValveSoftware/counter-strike_rules_and_regs/blob/main/major-supplemental-rulebook.md#map-pick-ban)

| Format | Generated Major-style sequence |
| --- | --- |
| BO1 | A bans twice, B bans three times, A bans once. B chooses its starting side on the remaining map. |
| BO3 | A ban, B ban, A pick with B choosing sides, B pick with A choosing sides, B ban, A ban. B chooses sides on the decider. |

## Generic custom pools

A pool must contain distinct IDs and at least one, three or five maps for the selected format. With one map in BO1, the engine assigns the decider immediately upon order assignment. With no excess maps in BO3 or BO5, it skips all bans.

1. In BO1, alternate bans from Team A until one map remains.
2. In longer formats, alternate up to two opening bans from A, capped by the excess above series length.
3. Alternate picks beginning with A until the series has one map slot left. The opponent chooses a starting side on each pick.
4. Resume alternating bans, using the next banning team after the preliminary bans, until exactly one available map remains. Assign it as the decider.
5. The custom decider setting assigns side choice to A or B, or designates a knife round. A custom side chooser can also defer to a knife round. The sheet identifies outstanding knife rounds.

The board records CT for one team and derives T for its opponent independently for every map. Local fixtures can use hostage 5v5 with the same side names. Wingman-only maps, Arms Race, Rush and unclassified custom entries require map-only mode. Dual-mode maps selected for 5v5 denote their full layout. The utility neither provisions maps on a server nor checks which Workshop files are installed.

Start roles are distinct from entrant identity. Heads is assigned to entrant 1 and tails to entrant 2 before flipping. One cryptographic random byte selects the face by parity. A committed local record precedes the optional CSS animation. The winner chooses A or B; the direct option instead names the first actor. Undo cannot reach the coin or role assignment. Client-controlled storage provides reload continuity, with no independent attestation.

In the custom direct-toss variation, the winning entrant gets the first **manual** action. An automatic decider can precede it, so a one-map series with Team B entitled to choose sides assigns the winner to veto role B. If the entire board resolves automatically, the winner occupies role A for the result sheet. The Major-style presets always retain role choice. The higher-seed method requires two distinct positive integer seeds.

## Completed vetoes and rematches

Completion records the planned series once the order and all manual decisions have been settled. A map pick identifies its selector. CT/T identify starting sides, and a knife-round designation leaves those sides for the players to settle. The app records no gameplay scores or map winners. A restored result replays the original decisions. A rematch reuses team and pool settings and begins a new order selection.

## League series on Summoner’s Rift

The selection desk records map side, champion draft priority and the organizer’s manual game result independently. The competitive map is Summoner’s Rift (map ID 11). The team with First Selection may choose Blue or Red, or First or Second Pick. The opponent chooses the remaining category. Choosing Red leaves Blue to the opponent but can still result in First Pick. This is the 2026 procedure described by Riot. [LoL Esports season announcement](https://lolesports.com/en-US/news/season-start-2026-lol-esports) · [Riot map constants](https://static.developer.riotgames.com/docs/lol/maps.json)

| Supported preset | Opening entitlement | Later games | Scope |
| --- | --- | --- | --- |
| Worlds 2026 semifinals and final | Local coin toss, one of the rulebook’s allowed methods | Previous game’s loser | BO5, semifinals November 7–8 and final November 14, 2026. Event Specific Ruleset v1.0 §§4.1.3, 4.1.4.1, 4.1.4.4.2, 4.1.4.6 and 4.4.1. [Worlds rulebook](https://cdn.sanity.io/files/dsfx7636/news_live/faa5ce974e58615911fbee931c6123e2785a8b46.pdf) |
| LEC 2026 Spring and Summer regular season | Organizer enters the league-assigned team for this fixture | Previous game’s loser | BO3. Spring allocation is made in advance. Summer reverses the Spring entitlement against the same opponent. Official Rulebook v3.1, May 18, 2026, §§6.3.2–4, 6.8.1 and 6.8.5. [LEC rulebook](https://cdn.sanity.io/files/dsfx7636/news_live/0f4dfef1847940147e991c54e9228f6dbe2787b6.pdf) |
| Custom organizer rules | Organizer, higher seed or local coin toss | Organizer by default, or explicitly choose previous loser or winner | BO1, BO3 or BO5. Choose independent priority or a house rule coupling Blue with First Pick. A seeded opener requires two distinct positive ranks. |

For official presets the organizer enters the officials’ resolved selections. Both rulebooks specify simultaneous private submissions. Their submission deadlines, confidential alternatives and referee adjudication remain with event officials. The local two-step record stores only the choices that apply. LEC’s Fearless Draft is identified in the preset. The draft arena enforces hard Fearless eligibility for the LEC preset and operator-configured event exclusions. [Worlds §4.1.4.5](https://cdn.sanity.io/files/dsfx7636/news_live/faa5ce974e58615911fbee931c6123e2785a8b46.pdf) · [LEC §§6.3.2, 6.8.2–6](https://cdn.sanity.io/files/dsfx7636/news_live/0f4dfef1847940147e991c54e9228f6dbe2787b6.pdf)

Other Worlds stages have different rules. Play-In Round 4 grants both choices to the specified qualifier for Game 1. Swiss uses regional seed with a tie procedure. Quarterfinals use Swiss record with draw order as a tiebreaker. The named Worlds preset is limited to semifinals and final. LEC Versus and LEC playoffs are also outside the regular-season preset. [Worlds §§4.1.4.2–4](https://cdn.sanity.io/files/dsfx7636/news_live/faa5ce974e58615911fbee931c6123e2785a8b46.pdf) · [LEC format announcement](https://lolesports.com/en-GB/news/lec-2026-format-update)

A game with complete selections is planned until an organizer records its winner. Tournament Draft also requires all ten champion bans and ten champion picks before the organizer can record a winner. One, two or three wins clinch BO1, BO3 or BO5 respectively. An undo removes one decision. Correcting a completed active series reopens its last game with confirmation. The opening coin stays locked across undo and reload. Archived series retain their team snapshots, rule edition, decisions and manually recorded outcomes.

### Quick Pick and Wingman

Quick Pick uses the custom sequence. The starter can be either named entrant or the winner of a secure draw. BO1 alternates bans until one map remains. BO3 and BO5 open with up to two bans, alternate picks, then ban down to the decider. On a picked map the opponent chooses CT/T. On the decider the second role chooses. With a single automatic decider, the selected starting entrant receives the first manual side choice. Mixed-mode selections use map selection only.

The reviewed Wingman pool contains eight 2v2 layouts. Shared levels keep independent layout IDs. Wingman uses the same custom sequence and starting-side assignments. These organizer rules describe the local veto. Valve's evidence establishes map eligibility.

## Organizer turn timing

The optional CS2 clock is an organizer option for both the Major-style and custom sequences. It defaults to Unlimited, with presets of 15, 30, 45, 60 and 90 seconds or an integer duration from 5 to 600 seconds. Bans, picks and starting-side choices can each use a different duration. A clock begins when a manual action becomes available. Pausing, resuming and resetting the current turn are organizer controls. Time expiry leaves the current choice open for the organizer.

Timers are configured explicitly by the organizer for each tournament. Quick Pick stays unlimited. For the Major-style sequence, the existing rule source continues to govern action order and side entitlement.


## VALORANT map veto

The desk uses official event presets for Champions Shanghai 2026, Game Changers Championship 2026 and the 2027 VCT Americas Kickoff NA Qualifier. BO1 alternates six bans and gives role A the remaining map’s side. BO3 alternates opening bans, two opposing-side picks and closing bans, then gives role A the decider side. BO5 alternates two bans and four opposing-side picks, then gives role B the decider side. The double-elimination grand final gives both bans to the upper-bracket entrant. The event determines who can choose veto roles. [Event scope, priority methods and rulebook editions](VALORANT_INTEGRATION.md#verified-rules)

The custom organizer preset supports BO1, BO3 and BO5, configurable bans and side entitlement, and named custom pools. Attack/Defense are per-map choices. Veto roles and the two complementary side assignments remain independent of team identity. The optional clock leaves the active decision available after expiry.

The League Tournament Draft order uses First Pick and Second Pick as roles, independently from Blue and Red Side. In hard Fearless, champions picked in earlier played games are unavailable to both teams. Standard bans stay within the current game. [Draft order and event scope](LEAGUE_COMPLETION.md#reviewed-rules)
