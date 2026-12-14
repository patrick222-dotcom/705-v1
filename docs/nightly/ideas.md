# Enhancement ideas

The nightly loop's pool (see `playbook.md` step 2). **At most 12 open ideas**, enforced by
`scripts/nightly_check.mjs`. When the pool is full, a new idea has to beat the weakest one, which
is then dropped with a reason. Score = V × C ÷ E (V value 1–5, C confidence 1–5, E effort 1–3).
Once picked, an idea carries its **bet**: the sentence she would say after using it, plus a
predicted eval score.

Format: `- [ ] **title** — persona · hypothesis · V/C/E = score · added YYYY-MM-DD`

## Open

- [ ] **The pinned money card paints over the controls below it, and a tap on the figure
  silently changes pay** — veteran-charge-val · it occupies viewport 539–640 of a 664px screen, so
  the sheet has 486px of readable space, not 611; the BONUS chips sit at 517–561 and 569–613,
  clipped and fully hidden · V4/C5/E2 = 10 · added 2026-12-14 (blind eval of §75, which scored the
  build 5 against a predicted 7 and named this as the reason). Two halves, one root cause.
  (a) **Occlusion:** §75 moved the HOURS chips clear of the card (604 → 436–481, now pinned by its
  row A2) and BONUS into its place. It is NOT fixable by ordering, measured: above the card there
  are 486px, a weekend day's SHIFT TYPE block plus hint consumes 302, and the two chip blocks need
  211 together — moving BONUS up swaps the victim exactly as §69 row E says (HOURS → 632–677,
  behind the card). (b) **Tap-through:** the card is `pointer-events:none` (#246, so it costs no
  tap), so a finger on the dollar figure reaches the hidden chip behind it — the eval tapped
  (107,599), visually inside the card on the take-home line, and the figure went +$864/+$673 →
  +$900/+$701 with nothing saying why. Her words: *"I was tapping the number to see more about it
  and it edited the shift instead."* The fix both halves point at is the card's own height: one
  compact line while pinned, expanding at its slot. **Check first:** the card prints `periodPaycheck`
  figures, so re-laying it out is display-only, but anything that CHANGES a figure is wage core.
  Re-check §67's eleven rows (position, release at the foot, scoping, single node, hit test) and
  §75 row A2.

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

- [x] **The paycheck card never says part of the money is an example** — new-grad-nia ·
  V4/C5/E2 = 10 · added 2026-12-13b, SHIPPED 2026-12-14b. **Bet:** *"The take-home figure finally
  admitted how much of it was the app's guess — four of those six shifts weren't mine."*
  **Predicted eval: 7.** Measured before: with four of the period's six shifts seeded the hero read
  `$3,276 · 64 hrs · 6 shifts`, "Where it goes" read `Gross $4,208`, the "Your paycheck math" modal
  the same, and the only two occurrences of the word "example" on the page were in the banner at the
  top, which names the SCHEDULE. One sentence built once in `App` and handed to all three, so the
  count on the figure and the count in the breakdown cannot drift (row B asserts that identity).
  Gated on the PAY PERIOD, never on the blob — `hasSampleShifts` passes every other row and fails
  exactly the period control. §76, **eight measured breaks**, every substantive row covered.
  Display only: counts of rows, core byte-identical, +23px on the hero and the same four blocks
  above the fold either way.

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
