# Enhancement ideas

The nightly loop's pool (see `playbook.md` step 2). **At most 12 open ideas**, enforced by
`scripts/nightly_check.mjs`. When the pool is full, a new idea has to beat the weakest one, which
is then dropped with a reason. Score = V × C ÷ E (V value 1–5, C confidence 1–5, E effort 1–3).
Once picked, an idea carries its **bet**: the sentence she would say after using it, plus a
predicted eval score.

Format: `- [ ] **title** — persona · hypothesis · V/C/E = score · added YYYY-MM-DD`

## Open

- [ ] **The Add-a-shift sheet lights a weekday type on a Saturday and never says so** —
  per-diem-priya · the sheet is the only day-aware surface that is day-blind, so a weekend pickup
  is priced as a weekday Night · V4/C5/E1 = 20 · added 2026-12-09 (12-09 persona pass). Measured:
  Sat Dec 12 and Tue Dec 15 both open on `Night` with an identical `+$673` preview; tapping
  `Weekend night` by hand is `+$733`. **Hint only** — changing the default `useState` seed moves a
  displayed figure and is wage core.
- [ ] **Shift-type chips say what each one pays ("Night · +$10.00/hr")** — new-grad-nia · the
  overtime chip one row down already carries its rule, so the shift-type chips are the odd ones
  out, and the amounts are shown exactly once in onboarding · V4/C5/E1 = 20 · added 2026-12-09
  (12-09 persona pass). Prints `differentials[k].amount` verbatim, the bytes Settings already
  prints.
- [ ] **BONUS becomes a chip row beside SHIFT TYPE** — veteran-charge-val · the two things a charge
  nurse sets on every shift are shift type and charge pay; one is the first control and the other
  is the sheet's only `<select>`, 699px down a 611px sheet · V4/C5/E1 = 20 · added 2026-12-09
  (12-09 persona pass). Measured: four weekend charge shifts = 16 taps, 8 as chips.
- [ ] **Settings explains that a shift has one type, so two stub lines don't become two rows** —
  night-shift-nadia · today a stub with two differential lines gets typed into two rows and one of
  them silently stops applying · V4/C4/E1 = 16 · added 2026-12-09 (from the 12-04 persona pass,
  `BACKLOG.md`). Verified 2026-12-09: `SHIFT DIFFERENTIALS` carries no copy at all while OVERTIME
  directly below it carries three hints, and `hourlyRateCents` takes exactly one differential.
- [ ] **Edit a logged shift in place, instead of Remove-and-retype** — veteran-charge-val ·
  correcting a shift costs a full re-entry and silently drops its `start` and `icsUid` · V5/C5/E2 =
  12.5 · added 2026-12-09 (12-09 persona pass). Measured: a Remove + re-add of the same shift lost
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

- [x] **Pin the "This shift adds" preview so it stays visible while she chooses** —
  per-diem-priya · V4/C5/E1 = 20 · added and SHIPPED 2026-12-09 (#nightly).
  **Bet:** *"I tapped Weekend night and watched it jump sixty dollars — I didn't have to go
  looking for the number."* **Predicted eval: 8.** Measured before: `.preview` opened at top 843
  in a 664px viewport, 179px below the fold, and a chip tap moved it +$673 → +$733 with the
  visible half of the screen unchanged.
