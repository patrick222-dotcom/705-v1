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

- [ ] **A percent-type differential can be created in Settings** — float-pool-frank · the pay math
  and the sanitizer already support it, but only `+$` and `×` are offered, and a stored one renders
  as `+$12` · V3/C4/E2 = 6 · added 2026-12-09 (12-04 persona pass). Check first: display only, or
  does any figure move? If one moves, it is wage core and goes to a dedicated session.
- [ ] **The import stepper can mark a synced shift as overtime** — swap-savvy-sam · on "only the
  shifts I mark as overtime", a picked-up shift from the feed can never be marked · V4/C3/E3 = 4 ·
  added 2026-12-09 (12-04 persona pass). Check first: marking sets a field the pay math reads, so
  confirm the nightly only offers a choice the Settings flow already offers.

## Shipped / dropped (newest first, max 30 lines)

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

- [x] **Tapping the shift row itself opens the correction** — veteran-charge-val · V3/C5/E1 = 15 ·
  added 2026-12-12 (blind eval of #259), SHIPPED 2026-12-12b. **Bet:** *"I tapped the shift and it
  opened right up — I didn't have to hunt for the little Edit link."* **Predicted eval: 7.**
  Measured before: the row's description was a dead 233x41px span beside a 40x44px `Edit`, with
  `cursor:auto`. Row taps stand down while she is correcting a row, because re-tapping would
  reload stored values over her pending change and the sheet looks identical either way. The
  scroll half of the idea was measured and DECLINED — `HOURS` is 25px below the fold on Edit, not
  102px, and the money card is already pinned. §72, **five breaks**, two of which found faults in
  my own assertions. **Eval 3 against a predicted 7** — it reported a data-loss bug as live; the
  finding was real but PRE-EXISTING and unreachable by a finger (436 cells covered), and the fix
  is `key={sheetDate}` in #263. Full detail in CLAUDE.md §72 and the 12-12b scorecard row.
