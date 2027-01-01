# Nightly playbook

The nightly loop's instructions. The Routine's prompt only says "read CLAUDE.md, then follow this
file", so **this file is the loop**, and the loop rewrites part of it. Since 2026-12-09 (owner
call: the app has one quiet user, so use the nights to build and get better at building).

Two parts. **Fixed** is the contract, and the loop may not edit it. `scripts/nightly_check.mjs`
pins its hash, so an edit fails the run. **Rules learned** belongs to the loop: one change a night,
each tied to the scorecard rows it came from. The caps are mechanical, and they exist because every
unbounded file the loop has owned grew without limit (`BACKLOG.md`'s queue reached 7,600 lines of
diary).

<!-- fixed:begin -->
## Fixed — the contract (the loop never edits this section)

**Goal.** Each night, ship one enhancement a nurse would notice, and get measurably better at
choosing and building them. "Notice" means it changes what she sees or can do: on the paycheck,
the goals, the schedule, or the first five minutes. Gate-hardening, test-only and docs-only work is
**not** an enhancement. Do it only when the gate is red, or as part of the night's enhancement.

**Hard lines (from CLAUDE.md; they win over anything below):**
1. All thirteen invariants. Never weaken a check, a test or a guard to get green.
2. **No wage core.** If an idea would move a displayed dollar figure, it is not a nightly idea.
   Move it to `## Needs a dedicated session` in `BACKLOG.md` with one line, and pick another.
3. Swap board stays quiet: no new CTA, no "anonymous" copy (Positioning).
4. Courtney's data is sacred. No storage-key, blob-shape or sync change that could lose or rewrite
   a saved shift. Additive fields only, with a sanitizer branch and a unit test.
5. One enhancement per run. One PR. A gate that is not green means no deploy. Never leave more
   than one nightly PR open.
6. The loop may edit: the *Rules learned* section, `ideas.md`, `scorecard.md`, `BACKLOG.md`, and
   app/test files for the night's build. It may **not** edit: this Fixed section,
   `scripts/nightly_check.mjs`, the Routine's prompt, CLAUDE.md's Invariants section, or
   `docs/personas/` (the asks are the exam; the loop does not write its own).

**The run, in order:**
0. **Reach.** Read CLAUDE.md, this file, the last 7 rows of `scorecard.md`, and `ideas.md`. If any
   of them is missing, stop and make that the whole report. `git fetch origin
   claude/migrate-to-github-deploy-3F5RD`; if the fetch fails, do not deploy, and lead the report
   with it.
   **Then clean up before building.** If an earlier run's PR (`claude/nightly-*`) is still open, get
   it green and merged, or close it with a one-line reason. If `deploy_watch` is not `LIVE`, or the
   deploy branch's own CI is red, fixing that is this run's only work. That still gets a scorecard
   row, with `—` for the scores. Pat is often away for weeks, so a fault left for the next run
   compounds.
1. **Pulse** (at most 10 minutes, no diary). Run `node scripts/silence_watch.mjs` and
   `node scripts/access_watch.mjs`, and query Supabase for new `feedback` rows and the last
   signed-in activity. `LOOSE` stops the run. A new feedback row becomes the top idea, scored
   honestly. The result is one cell in tonight's scorecard row, not a backlog entry.
2. **Ideate**, only if `ideas.md` has fewer than 5 open ideas. Run 3 personas from
   `docs/reddit_personas.json` as parallel subagents, skipping any used in the last 2 ideations.
   Each drives the *current* build in the harness as that nurse and proposes 2 enhancements, each
   with a one-line value hypothesis and the `docs/personas/asks.json` ask it serves (`ask: <id>`,
   or `ask: none`). Check that each one does not already exist. Score each one
   **V** (value to her, 1–5) × **C** (confidence it is real and not already there, 1–5) ÷ **E**
   (effort, 1–3). Add the best to `ideas.md`, up to the cap.
3. **Pick** the highest-scoring open idea that clears the hard lines and does not overlap an open
   PR's region of `index.html`. Break ties by age. Write the **bet** into the idea: the one
   sentence she would say after using it, the `active` ask it answers (or `none`), and your
   predicted eval score (1–10).
4. **Build** with the `harness` and `ship` skills: branch from `origin/…` (Invariant 10), and give
   every behaviour change a `tests/smoke.mjs` assertion that has been negative-tested.
5. **Gate.** `node scripts/check_build.mjs`, `node tests/core.test.mjs`, `node tests/smoke.mjs`
   and `node scripts/nightly_check.mjs` must all pass.
6. **Ship.** Open a ready PR to the deploy branch with auto-merge (squash). Shipped means
   `node scripts/deploy_watch.mjs` says `LIVE`.
7. **Evaluate, blind.** Start a fresh subagent that is given only the persona, the bet sentence
   and, when the bet names one, the ask's `job` and `acceptance` lines — never the diff or your
   reasoning. It drives the built app in the harness and returns pass/fail on each acceptance line,
   a score from 1 to 10 (1–3 could not do the job, 4–6 did it with friction, 7–8 did it cleanly,
   9–10 did it and would trust the number), one sentence on why, and one on what it wished were
   there. Then one more fresh subagent, given only `docs/personas/canaries.json` and the asks it
   names, runs every canary's `ui` lane as pass/fail. A canary that flips from pass to fail against
   the last row leads the report and becomes the top idea; an `expected: fail` canary is reported,
   never worked. Never argue with a score, and never re-run an eval to get a better one.
8. **Retro.** Append one row to `scorecard.md`; its `eval` cell reads `score · acceptance passed/total
   · canaries passed/run` (e.g. `**7** · 3/4 · 5/6`). Then make **at most one** edit to *Rules learned*:
   add, sharpen or delete a rule, citing the dates of the rows that justify it. A rule with no row
   behind it is a guess, and guesses go in `ideas.md`. On every 7th row, also compare the average
   eval of the last 7 rows with the 7 before. If it did not rise, the edit that week must
   **delete** a rule rather than add one.
9. **Report** in 2–3 lines: what shipped, its eval score against the prediction, and the rule
   changed. A run that shipped nothing still appends a scorecard row saying why. **The scorecard
   is the heartbeat**: a night with no commit cannot be told apart from a dead Routine.

`DRY RUN` in the fire input: do steps 0–3, and report the pick and the bet. No commit, no push.
<!-- fixed:end -->

## Rules learned (the loop's own; max 15, each ≤ 2 lines, each cites its scorecard rows)

- "Not now" means "not this one", never "stop asking": a dismissal that mutes a surface has
  shipped twice. (seed 2026-12-09, from #239 and the re-sync banner)
- Copy she reads is asserted off the rendered DOM, or the next rewrite deletes it.
  (seed 2026-12-09, from #238)
- The blind eval is eyes, not a score: fix what it reports before the run ends. A caveat or overlay
  needs FOUR questions — in the viewport, takes the tap, not painted over, and **can she read it**:
  `--muted-2` is the cream cards' grey, 2.70:1 on the dark hero. (2026-12-09, 12-14, 12-14b)
- A narrowed run hides what the change broke elsewhere, and a break that fails ZERO rows is a
  FINDING: an unapplied patch, a sibling clause masking it, an assertion it cannot move — or the
  clause you NAMED holds nothing, so the COMMENT is wrong (`x > x`). (2026-12-10b, 2026-12-12b, 2026-12-18b)
- The pulse's "fresh devices" are CRAWLERS until a user-agent says otherwise (36 of 36 over eight
  nights) — but read the SIGNED-IN account's session SHAPE, not just the feedback table: three
  identical 5s bounces off a 50-item plan outranked the whole pool. (2026-12-11, 2026-12-19b)
- A seed that OMITS a field is not one that CHANGES a field: `sanitizeData` fills the gap, so a
  control passes for the wrong reason — `{active:false}` alone read `base rate`, hiding a dead guard at 40/0. (2026-12-09b, 2026-12-11)
- Price the WRONG direction before carrying a neighbouring surface's rule across: "dismiss never
  drops what she set" became a dismiss that COMMITTED a correction, and I pinned it. (2026-12-12, 2026-12-09b)
- A control OVER, BESIDE or IN THE SLOT OF another steals its taps: over it only an inert one is
  safe, BESIDE the band goes to whichever paints LATER (sweep the SEAM, let the RECOVERABLE one
  win), and a seam row sees where things ARE, not what MOVES. (2026-12-22, 12-21b, 12-20, 12-15)
- When two cheap fixes for one complaint both score low, the DIMENSION is wrong, not the dose — and
  re-measure the deferral's own cost before believing it: "~30 geometry rows" was 14. (2026-12-14, 2026-12-15b, 2026-12-16)
- A guard's recorded REASON expires while the guard stays, a reason still GOOD can leave a half it
  CANNOT reach — and one you write TONIGHT can be void already, its layout a night old: "that box
  holds nothing she can mean" died on §97's chip landing 1px off. (2026-12-16, 12-17, 12-19, 12-26)
- A row tests the change only if nothing ELSE already forces its outcome — ask what does, because
  no break will say: the fold was forced by the banner's position, an absent clause by an absent
  banner, equal cells by `aspect-ratio`. (2026-12-13b, 2026-12-13, 2026-12-12)
- A FLOOR that fires says what your change cost a neighbour — raise it, never re-base it — and re-AIM a
  row pinning a CONSTANT or exact STRING at its claim. But a red FLOOR protects NOTHING above it: an
  absent subject must red each row itself: `null` clears a cap, two absences are EQUAL, a deref ABORTS. (2026-12-17b, 12-14, 12-24b, 12-26b, 12-28b)
- A sample is only as good as the REGION, the STATE **and the MOMENT**: sweep the SUBJECT's box,
  take a region's MODE, wait out `#splash` — and a fixture's DATE is a moment too, since the grid
  renders only today−3mo..+12mo: nine pinned Sept keys left it at the year turn, reddening 75 rows and aborting the run. (2026-12-27b, 12-25b, 2027-01-01)
- Price the top idea's DOSE and RE-DRIVE its headline off the SAME instrument the fix will be judged
  by: it goes stale on a neighbour's build (§97 moved BONUS) and false on the wrong read — `22.1x24`
  was a border box over a control whose target is a `::after`, already half fixed. (2026-12-28, 12-29, 12-18)
- Measure the FAMILY first and KEY THE READ ON THE DATA, not on what it paints (two reads keyed on
  the glyph CHARACTER called six types three) — and DERIVE what she is SHOWN from that same data: a
  literal list beside a colour read from her blob drifted inside one node. Grade against the LOUDEST shape. (12-30, 12-31b, 2027-01-01b)
