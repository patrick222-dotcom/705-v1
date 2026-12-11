# Enhancement ideas

The nightly loop's pool (see `playbook.md` step 2). **At most 12 open ideas**, enforced by
`scripts/nightly_check.mjs`. When the pool is full, a new idea has to beat the weakest one, which
is then dropped with a reason. Score = V × C ÷ E (V value 1–5, C confidence 1–5, E effort 1–3).
Once picked, an idea carries its **bet**: the sentence she would say after using it, plus a
predicted eval score.

Format: `- [ ] **title** — persona · hypothesis · V/C/E = score · added YYYY-MM-DD`

## Open

- [ ] **The weekend hint fires where she cannot see it** — per-diem-priya · the hint changes
  while she is in the STARTS field at the bottom of the sheet, ~236px above the viewport, and the
  money card she IS looking at still shows the old number · V4/C5/E2 = 10 · added 2026-12-11
  (blind eval of #257). Her words: *"the moment it fires I can't see it... I wish typing a start
  time just pinned the suggestion next to the figure I'm already staring at, instead of changing
  a line I have to scroll back up to find."* §67 pinned the `.preview` card to the bottom for
  exactly this reason and the hint did not get the same treatment. Note the overlap with the
  sheet-reorder idea below — if STARTS moves up, this may solve itself, so measure before
  building. Hit-test anything that overlays (§67 row H, the 12-09 rule).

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

- [x] **The weekend hint reads the START time, not just the lit chip** — per-diem-priya ·
  V3/C5/E1 = 15 · added 2026-12-09 (blind eval of §68), SHIPPED 2026-12-11 (#nightly).
  **Bet:** *"I typed my 7 a.m. start and it switched the suggestion from Weekend night to Weekend
  day — it knows a 7 a.m. Saturday is not a night shift."* **Predicted eval: 6** — the fix is
  correct and narrow, and it is only visible to someone who types a start time on a weekend.
  Measured before, on the iPhone 13 profile: Sat 2026-09-05, `Night` lit (the day-blind default
  `firstActiveShiftType` gives every sheet), start 07:00 → *"Tap to price this as Weekend night"*,
  +$16.50/hr, when the chip that shift earns is `Weekend day` at +$11.50. That is $5/hr too
  generous and it is clause K's MIRROR: K refuses a counterpart that pays less because it costs
  her money; this one cost her the number. The start hour is read through `inferShiftType` —
  reused, never restated — so the hint now agrees with the .ics classifier and the rotation
  painter instead of disagreeing with both. The sentence names the clock only when the start is
  what chose the chip. Display only: nothing is repriced until she taps, and a row holds that.
  Pinned by `tests/smoke.mjs` §68, **nine measured breaks**.

- [x] **Settings explains that a shift has one type, so two stub lines don't become two rows** —
  night-shift-nadia · V4/C4/E1 = 16 · added 2026-12-09, SHIPPED 2026-12-11 (#nightly) as a note
  under the SHIFT DIFFERENTIALS label. **Bet:** *"I was about to type my night line and my weekend
  line as two rows — it told me a shift only gets one, so I put the total on Weekend night
  instead."* **Predicted eval: 6.** Measured before: the section carried NO copy at all while
  OVERTIME directly below it carried three hints and PAY ITEMS above it carried one, and
  `hourlyRateCents` takes exactly one `diff`. The note names the rule and then prints her own
  combined row against the two she would otherwise add up, from her stored bytes through
  `diffRateLabel` — no figure is computed (Invariant 3), and the extracted core is byte-identical.
  Pinned by `tests/smoke.mjs` §71, fifteen measured breaks. **Blind eval 7/10 against a predicted
  6**, and it found the sentence HALF TRUE: the per-hour add-ons DO stack. Other half shipped the
  same night; detail in the 2026-12-11 scorecard row.

- [x] **Shift-type chips say what each one pays** — new-grad-nia · V4/C5/E1 = 20 · SHIPPED
  2026-12-10, eval **7** against a predicted 7. It cost ZERO height (`.chip-sel` had 22px of
  padding under a `min-height:44px` already doing the work). §70, ten breaks; detail in
  CLAUDE.md's §70 clause and the 2026-12-10b scorecard row.
