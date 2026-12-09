# Nightly scorecard

One row per night, appended by the loop (`playbook.md` step 8). This is the loop's heartbeat and
its memory of whether it is improving. **At most 60 rows**: past that, fold the oldest 30 into one
summary line under *Earlier*, keeping their average eval and the rules they produced.

`pred` is the eval score predicted when the idea was picked; `eval` is the blind subagent's score.
The gap between them is the loop's calibration.

| date | idea | persona | pred | eval | shipped | pulse | lesson |
|---|---|---|---|---|---|---|---|

## Earlier

_(none yet)_
