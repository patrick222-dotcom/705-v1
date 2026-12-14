# Enhancement ideas

The nightly loop's pool (see `playbook.md` step 2). **At most 12 open ideas**, enforced by
`scripts/nightly_check.mjs`. When the pool is full, a new idea has to beat the weakest one, which
is then dropped with a reason. Score = V × C ÷ E (V value 1–5, C confidence 1–5, E effort 1–3).
Once picked, an idea carries its **bet**: the sentence she would say after using it, plus a
predicted eval score.

Format: `- [ ] **title** — persona · hypothesis · V/C/E = score · added YYYY-MM-DD`

## Open

- [ ] **The paycheck card never says part of the money is an example** — new-grad-nia · the hero
  reads `Projected take-home $4,036 · 72 hrs · 6 shifts` and *Your paycheck math* reads
  `Gross $5,184 → Take-home $4,036` with **four of those six shifts seeded**, and not one word on
  either card says so · V4/C5/E2 = 10 · added 2026-12-13b (blind eval of §74, its strongest
  finding). Her words: the careful marking *"stops exactly where her question starts"* — her stated
  goal is "what will I actually take home", and §73/§74 mark the calendar and the day sheet while
  the number she actually came for is unmarked. The amber banner does qualify it ("Starting
  schedule… a starting schedule from your answers"), so the gap is that the qualification is not ON
  the figure. **Check first:** a count or a label is display-only, but anything that computes an
  example-free figure is wage core and goes to a dedicated session — `periodPaycheck` would have to
  be called on a filtered shift set, which is exactly the line the hard lines draw.

- [ ] **Year view says nothing about examples, while the legend under it explains a fade** —
  new-grad-nia · December reads `92 hrs · $3,976 · 8 shifts` with six of them seeded and no hint,
  and all three legends render there although year view paints no cells · V2/C5/E2 = 5 · added
  2026-12-13 (blind eval of #264). Note before building: the two PRE-EXISTING legends have the
  same problem, so either gate all three on `calView!=='year'` or mark the month tiles — do not
  fix only the newest line and leave a worse inconsistency.

- [ ] **The weekend hint fires where she cannot see it** — per-diem-priya · the hint changes
  while she is in the STARTS field at the bottom of the sheet, ~236px above the viewport, and the
  money card she IS looking at still shows the old number · V4/C5/E2 = 10 · added 2026-12-11
  (blind eval of #257). Her words: *"the moment it fires I can't see it... I wish typing a start
  time just pinned the suggestion next to the figure I'm already staring at, instead of changing
  a line I have to scroll back up to find."* §67 pinned the `.preview` card to the bottom for
  exactly this reason and the hint did not get the same treatment. Note the overlap with the
  sheet-reorder idea below — if STARTS moves up, this may solve itself, so measure before
  building. Hit-test anything that overlays (§67 row H, the 12-09 rule).
  **Partly answered 2026-12-14:** the reorder shipped and STARTS went 744 → 576 with its field at
  600, inside the 611px opening window, so she no longer scrolls ~157px to reach it and the hint
  under SHIFT TYPE (~250) is on screen at the same scroll position. What is NOT measured is where
  the keyboard puts the view once the time input has focus, which is the thing the eval actually
  complained about — measure that before building anything, because the fix may now be nothing.

- [ ] **A percent-type differential can be created in Settings** — float-pool-frank · the pay math
  and the sanitizer already support it, but only `+$` and `×` are offered, and a stored one renders
  as `+$12` · V3/C4/E2 = 6 · added 2026-12-09 (12-04 persona pass). Check first: display only, or
  does any figure move? If one moves, it is wage core and goes to a dedicated session.
- [ ] **The import stepper can mark a synced shift as overtime** — swap-savvy-sam · on "only the
  shifts I mark as overtime", a picked-up shift from the feed can never be marked · V4/C3/E3 = 4 ·
  added 2026-12-09 (12-04 persona pass). Check first: marking sets a field the pay math reads, so
  confirm the nightly only offers a choice the Settings flow already offers.

## Shipped / dropped (newest first, max 30 lines)

- [x] **Order the Add-a-shift sheet by how often she touches each control** —
  veteran-charge-val · V4/C5/E2 = 10 · added 2026-12-10, SHIPPED 2026-12-14. **Bet:** *"Everything
  I set on a shift was right there when the sheet opened — I didn't have to scroll down to find
  the charge-pay chips."* **Predicted eval: 7.** MINIMUM PAY and MEAL BREAK moved below STARTS:
  HOURS 527 → 359, BONUS 608 → 440 (chips 632/684 → 464/516, all four on screen), STARTS 744 → 576,
  and `scrollHeight` 1,317 both ways — a reorder adds no height. The one byte of copy a pure
  reorder had to change is MINIMUM PAY's hint, which said "worked BELOW" about a HOURS section now
  above it. §75, **seven measured breaks**, every row covered. **It also retired a guard:** §69
  row E refused this exact trade and is GREEN under break 3 now, because HOURS has 168px of slack
  above it — the trade stopped existing rather than stopped being guarded.

- [x] **The banner that says "clear the sample" says what the examples LOOK like** —
  new-grad-nia · V3/C5/E1 = 15 · added 2026-12-13, SHIPPED 2026-12-13b. **Bet:** *"I knew which
  days were the app's examples before I even reached the calendar — the banner told me what to
  look for."* **Predicted eval: 6.** Measured before: the banner sits at 167-328 with the fold at
  664, the only line decoding the fade is at 1287, and NO faded cell is on screen with the banner.
  The clause carries the faded mark itself, gated on seeded SHIFTS (not faded days — break 8) and
  on month view. §74, **nine measured breaks**, every row covered. The idea's own framing was
  corrected by the measurement: the legend is 83px under the grid, not "1,325px down a 2,250px
  page", so the gap is banner-to-legend, not grid-to-legend.

- [x] **Mark the starter schedule as examples, on the calendar and in the day sheet** —
  new-grad-nia · V4/C5/E2 = 10 · added 2026-12-09, SHIPPED 2026-12-13. **Bet:** *"I can finally
  see which days are the app's examples and which are mine — so I cleared the samples without
  worrying it would take my real shifts."* **Predicted eval: 7.** Measured before: a seeded day
  and one she logged rendered BYTE-IDENTICALLY. Four surfaces — faded cell (zero layout), legend
  line, per-ROW tag in the day sheet, and the count in the confirm. `every` not `some`, and
  `[].every()` is `true`, so without the `hasShift` guard every blank day marks itself. §73,
  **thirteen measured breaks**, every row covered.

- [x] _(2026-12-12b: the shift-row tap, eval 3 vs predicted 7 — detail in CLAUDE.md §72 and the scorecard)_
