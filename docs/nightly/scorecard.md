# Nightly scorecard

One row per night, appended by the loop (`playbook.md` step 8). This is the loop's heartbeat and
its memory of whether it is improving. **At most 60 rows**: past that, fold the oldest 30 into one
summary line under *Earlier*, keeping their average eval and the rules they produced.

`pred` is the eval score predicted when the idea was picked; `eval` is the blind subagent's score.
The gap between them is the loop's calibration.

| date | idea | persona | pred | eval | shipped | pulse | lesson |
|---|---|---|---|---|---|---|---|
| 2026-12-09 | Pin the "This shift adds" preview so it stays on screen while she chooses | per-diem-priya | 8 | 8 | yes — #245, + #246 for the tap fix | FRESH / TIGHT · 0 new feedback since 10-15 · last signed-in 11-19 | The blind eval found a blocked tap target that nine green assertions could not see: the pinned card covered the meal-break toggle, all four HOURS chips and the hours field. Hit-test what overlays; geometry rows pass while a thumb lands on the wrong thing. Also: 5 of the persona pass's 6 ideas landed in one component. |
| 2026-12-09b | The sheet lights a weekday type on a Saturday and never says so | per-diem-priya | 8 | **6** | yes — #247 + #248, **LIVE at `7296de6`** (the Pages artifact-metadata race hit twice; 3 runs) | FRESH / TIGHT · 0 new feedback since 10-15 · last signed-in 11-19 | A sibling guard can silently retire an older clause's only test, TWICE in one night: the seeded Holiday row looked like coverage and a widened map passed it 41/0 (the `active` check masked it), then the new pays-more clause took that same break from 2 red to **0 red** because Holiday's default +$20 beats every counterpart. Re-run every break after every change, not just the new ones. The eval also beat me on a design call I had argued myself into — gating the hint on "has she picked a type" reads respectful and silences the case worth most. |
| 2026-12-10 | BONUS becomes a chip row — the sheet's last native wheel | veteran-charge-val | 7 | **7** | yes — #250, **LIVE at `2595f70`** (deploy clean first try, no artifact race) | FRESH / TIGHT · 0 new feedback since 10-15 · last signed-in 11-19 · one fresh device bounced off the landing screen in 5s at 05:36 UTC | First exact prediction (7/7). The idea said "beside SHIFT TYPE" and measuring killed that half: the block costs 136px, so up there it puts BONUS on screen and pushes the HOURS chips from 551 to 687, below the fold — and a wrong `hours` misprices the whole shift where a missing charge differential is ~5% of it. Shipped the strict improvement instead (nothing visible today left the screen; BONUS 699 → 608) and filed the reorder that would need no trade. **The eval priced exactly what the trade cost** — *"not up with the shift type, I still had to scroll"* — which is the clearest signal yet that the follow-up is the other half of a build and not a nicety. It also found a gap the chips themselves created: printing `Charge +$3/hr` makes it obvious that those three amounts are the only rates on screen she cannot edit → wage core, `BACKLOG.md`. And a break that failed **zero** rows exposed one of my own assertions as unfalsifiable. |

## Earlier

_(none yet)_
