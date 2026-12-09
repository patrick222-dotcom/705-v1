# Nightly scorecard

One row per night, appended by the loop (`playbook.md` step 8). This is the loop's heartbeat and
its memory of whether it is improving. **At most 60 rows**: past that, fold the oldest 30 into one
summary line under *Earlier*, keeping their average eval and the rules they produced.

`pred` is the eval score predicted when the idea was picked; `eval` is the blind subagent's score.
The gap between them is the loop's calibration.

| date | idea | persona | pred | eval | shipped | pulse | lesson |
|---|---|---|---|---|---|---|---|
| 2026-12-09 | Pin the "This shift adds" preview so it stays on screen while she chooses | per-diem-priya | 8 | 8 | yes — #245, + #246 for the tap fix | FRESH / TIGHT · 0 new feedback since 10-15 · last signed-in 11-19 | The blind eval found a blocked tap target that nine green assertions could not see: the pinned card covered the meal-break toggle, all four HOURS chips and the hours field. Hit-test what overlays; geometry rows pass while a thumb lands on the wrong thing. Also: 5 of the persona pass's 6 ideas landed in one component. |
| 2026-12-09b | The sheet lights a weekday type on a Saturday and never says so | per-diem-priya | 8 | PENDING | yes — #nightly | FRESH / TIGHT · 0 new feedback since 10-15 · last signed-in 11-19 | A clause that cannot be reached through the UI needs the rule tested directly too: the seeded Holiday row LOOKED like coverage, and a break widening the counterpart map passed it 41/0 because the `active` check masked it. `applyData` fixes the differentials' key order, so no seed can light Holiday with a weekend type still on. |

## Earlier

_(none yet)_
