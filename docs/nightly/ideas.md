# Enhancement ideas

The nightly loop's pool (see `playbook.md` step 2). **At most 12 open ideas**, enforced by
`scripts/nightly_check.mjs`. When the pool is full, a new idea has to beat the weakest one, which
is then dropped with a reason. Score = V × C ÷ E (V value 1–5, C confidence 1–5, E effort 1–3).
Once picked, an idea carries its **bet**: the sentence she would say after using it, plus a
predicted eval score.

Format: `- [ ] **title** — persona · hypothesis · V/C/E = score · added YYYY-MM-DD`

## Open

- [ ] **Order the Add-a-shift sheet by how often she touches each control** —
  veteran-charge-val · the sheet is 1317px in a 611px window and two RARE sections sit above the
  universal ones: MINIMUM PAY (court/call-back) and MEAL BREAK are at rel 359 and 443 while HOURS
  is at 527 and BONUS at 608 · V4/C5/E2 = 10 · added 2026-12-10 (measured while shipping §69).
  This is what would put BONUS above the fold for free instead of trading HOURS for it — §69's
  row E exists because that trade was refused. Move the two rare sections below STARTS and
  everything a nurse sets on every shift fits above the fold. Pure JSX order, no state; re-check
  §67's hit-test rows, which read controls at a scroll position. **The blind eval of #250 priced
  the trade the same night**, scoring 7/10 and saying in as many words that BONUS *"is not up with
  the shift type"* and *"I still had to scroll to find it"* — so this is the remaining half of
  that build, not a nicety. C 4 → 5.

- [ ] **The weekend hint should read the START time, not just the lit chip** — per-diem-priya ·
  a 7:00 AM Saturday with the default `Night` lit is offered *Weekend night*, which is the wrong
  weekend differential for a day shift · V3/C5/E1 = 15 · added 2026-12-09 (blind eval of §68).
  Measured: Saturday, start 07:00, type untouched → the hint says "price this as Weekend night",
  inflating 12h by the weekend-night-over-weekend-day gap. `inferShiftType` already does this from
  the start hour (`>=19 or <5` → night) and is the function to reuse. Hint copy only; the chip the
  tap lights is still one she can change.

- [ ] **Settings explains that a shift has one type, so two stub lines don't become two rows** —
  night-shift-nadia · today a stub with two differential lines gets typed into two rows and one of
  them silently stops applying · V4/C4/E1 = 16 · added 2026-12-09 (from the 12-04 persona pass,
  `BACKLOG.md`). Verified 2026-12-09: `SHIFT DIFFERENTIALS` carries no copy at all while OVERTIME
  directly below it carries three hints, and `hourlyRateCents` takes exactly one differential.
- [ ] **Edit a logged shift in place, instead of Remove-and-retype** — veteran-charge-val ·
  correcting a shift costs a full re-entry and silently drops its `start` and `icsUid` · V5/C5/E2 =
  12.5 · added 2026-12-09 (12-09 persona pass). **Independently re-found 2026-12-10** by the blind
  eval of #250, unprompted and from the other end: *"to fix a mis-tap I have to delete the shift
  and redo all four taps"* — the saved row shows `Weekend night ×12h / Charge +$3/hr` and offers
  only **Remove**. Two of three persona passes now land on it; it is the highest-V open idea. Measured: a Remove + re-add of the same shift lost
  `start:'07:00'` and wrote the uid into `icsIgnored`, so the feed stops tracking it. Must not route
  through the removal path.
- [ ] **Mark the starter schedule as examples, on the calendar and in the day sheet** —
  new-grad-nia · a seeded sample day and a real logged day render identically (`☾ ~$411`), so she
  neither trusts the schedule nor dares clear it · V4/C5/E2 = 10 · added 2026-12-09 (12-09 persona
  pass). `SAMPLE_PATTERN_ID` is already on the shift and is read by nothing in `Calendar`.
- [ ] **A percent-type differential can be created in Settings** — float-pool-frank · the pay math
  and the sanitizer already support it, but only `+$` and `×` are offered, and a stored one renders
  as `+$12` · V3/C4/E2 = 6 · added 2026-12-09 (12-04 persona pass). Check first: display only, or
  does any figure move? If one moves, it is wage core and goes to a dedicated session.
- [ ] **The import stepper can mark a synced shift as overtime** — swap-savvy-sam · on "only the
  shifts I mark as overtime", a picked-up shift from the feed can never be marked · V4/C3/E3 = 4 ·
  added 2026-12-09 (12-04 persona pass). Check first: marking sets a field the pay math reads, so
  confirm the nightly only offers a choice the Settings flow already offers.

## Shipped / dropped (newest first, max 30 lines)

- [x] **Shift-type chips say what each one pays** — new-grad-nia · V4/C5/E1 = 20 · added
  2026-12-09, SHIPPED 2026-12-10 (#nightly) as a second line under each chip's name.
  **Bet:** *"I could see what each type pays right on the chip — I picked Weekend night without
  going to Settings to remember which one was the big one."* **Predicted eval: 7.**
  Measured before: the six chips rendered bare names while OVERTIME one section below said
  `pays 1.5× the hourly rate` and BONUS two below said `Charge +$3/hr`. **It cost zero height**
  — `.chip-sel` wrapped 22px of padding around one 13px line under a `min-height:44px` that was
  already doing the work, so dropping the padding to 6px paid for the second line out of slack:
  scrollHeight 1317 before and after, every section label at the identical rel, chips 44px both
  ways, HOURS still at 551. Pinned by `tests/smoke.mjs` §70, ten measured breaks.

- [x] **BONUS becomes a chip row beside SHIFT TYPE** — veteran-charge-val · V4/C5/E1 = 20 ·
  added 2026-12-09, SHIPPED 2026-12-10 (#nightly) as a chip row after HOURS, **not** beside
  SHIFT TYPE. **Bet:** *"Charge pay is up with the shift type now — one tap and I'm done, instead
  of scrolling to the bottom and poking at a wheel."* **Predicted eval: 7.** Measured before: the
  sheet held exactly one `<select>`, at rel 699 in a 611px window. The "beside SHIFT TYPE" half
  was dropped on a measurement, not a preference — the block costs 136px, so above HOURS it puts
  BONUS on screen at 275 and pushes the HOURS chips from 551 to 687, below the fold. Pinned by
  `tests/smoke.mjs` §69, whose row E fails on exactly that variant.

- [x] **The Add-a-shift sheet lights a weekday type on a Saturday and never says so** —
  per-diem-priya · V4/C5/E1 = 20 · added and SHIPPED 2026-12-09 (#nightly).
  **Bet:** *"It told me it was a Saturday, I tapped once, and the number went up sixty dollars."*
  **Predicted eval: 8.** Measured before: Sat Sep 5 and Tue Sep 1 both opened on `Night` with an
  identical `+$864 gross · about +$673 take-home`; the Saturday is `+$942` / `+$733`. Shipped as a
  tappable hint, not a new default — re-seeding the draft is wage core (`firstActiveShiftType`).

- [x] **Pin the "This shift adds" preview so it stays visible while she chooses** —
  per-diem-priya · V4/C5/E1 = 20 · added and SHIPPED 2026-12-09 (#nightly).
  **Bet:** *"I tapped Weekend night and watched it jump sixty dollars — I didn't have to go
  looking for the number."* **Predicted eval: 8.** Measured before: `.preview` opened at top 843
  in a 664px viewport, 179px below the fold, and a chip tap moved it +$673 → +$733 with the
  visible half of the screen unchanged.
