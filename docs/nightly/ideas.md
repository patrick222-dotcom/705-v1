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

- [ ] **The weekend hint is silent when the honest correction would LOWER the number** —
  per-diem-priya · `weekendSuggestion` refuses a counterpart that pays less (§68 clause K, on
  purpose: advice that costs her money), so on a unit with a fat night differential it says nothing
  while the figure is too HIGH · V4/C5/E3 = 6.7 · added 2026-12-15 (blind eval of §77, verified on
  base — pre-existing, not a regression). Measured with Night +$20/hr, Weekend day +$5/hr, base $62,
  12h, Sat 7 AM start, Night lit (the app's own default): the sheet shows `$984 gross / $766
  take-home` where Weekend day is `$804 / $626` — **$140 take-home too high, 22% over**, on the one
  shift she is deciding whether to pick up. The app read her clock and knows. The mirror case is the
  same shape: with Weekend day lit and a 7 PM start, Weekend night pays more and the hint stays quiet
  because a weekend type is already lit (on default rates, $687 vs $733 = **$46 left on the table**).
  **§77 makes this more urgent, not less**: it promotes the sentence to 16px from the figure, so its
  ABSENCE now reads as "we checked, Night is right". **Check first — probably NOT a nightly:** saying
  "this is priced too high" means naming the lower figure, which is `periodPaycheck`/`shiftGross` on
  a different type and therefore Invariant 3. The nightly-safe fragment, if any, is a *typed*
  statement with no second figure — and clause K exists because the first §68 build offered a $140
  LOSS, so re-read that reasoning before touching it.

- [ ] **The nudge closes at save, and the saved row prints the contradiction** — per-diem-priya ·
  the hint is pre-save only, so a row reading `7:00 AM · Night ×12h` sits in her shift list with
  nothing flagging it, and the wrong take-home flows into the paycheck and the hero · V3/C5/E2 = 7.5 ·
  added 2026-12-15 (blind eval of §77, verified on base — pre-existing). Measured: type `07:00`, do
  not tap the hint, save. The day-sheet row reads `7:00 AM · Night ×12h`; reopening the day gives
  `button.wk-hint` = **null**; tapping **Edit** on that row gives `null` too; the cell's own label
  reads `"Sat Sep 05 2026, 1 shift, about $673 take-home"`. So the one-tap window closes forever at
  save, and the only surface that could flag it is the row that literally prints the contradiction
  side by side. **Note §72 shipped in-place correction**, so the Edit path is the natural home and
  the fix may be as small as letting `wkHint` survive into edit mode — measure that before designing
  anything. Display only if it offers the chip and computes no second figure.

- [ ] **A percent-type differential can be created in Settings** — float-pool-frank · the pay math
  and the sanitizer already support it, but only `+$` and `×` are offered, and a stored one renders
  as `+$12` · V3/C4/E2 = 6 · added 2026-12-09 (12-04 persona pass). Check first: display only, or
  does any figure move? If one moves, it is wage core and goes to a dedicated session.
- [ ] **The import stepper can mark a synced shift as overtime** — swap-savvy-sam · on "only the
  shifts I mark as overtime", a picked-up shift from the feed can never be marked · V4/C3/E3 = 4 ·
  added 2026-12-09 (12-04 persona pass). Check first: marking sets a field the pay math reads, so
  confirm the nightly only offers a choice the Settings flow already offers.

- [ ] **The paycheck figure admits a COUNT, and the money is far more lopsided than the count
  suggests** — new-grad-nia · "4 of these 6 shifts are examples" sounds like two thirds; clearing
  the sample took the figure from `$4,558 / 72 hrs / 6 shifts` to `$1,252 / 24 hrs / 2 shifts`, so
  **73%** of the number she was reading was the app's guess · V4/C5/E3 = 6.7 · added 2026-12-14b
  (blind eval of §76, its top ask). Her words: she wanted *"$3,306 of this $4,558 is the app's
  guess, $1,252 is yours"*, and today the only way to learn that is to tap **Clear it**, which has
  no undo. Two further findings share the root: the full breakdown's Take-home row sits 414px below
  the note and says nothing, and the overtime paragraph (*"Includes $713.00 of overtime — 20 hrs
  past 40 in a week"*) is **100% sample-generated** and stated as fact, which for a nurse fuzzy on
  overtime rules teaches a confident and fictional thing about her schedule. **Check first — this is
  almost certainly NOT a nightly:** an example-free figure is `periodPaycheck` on a filtered shift
  set, which moves a displayed dollar figure and is Invariant 3's dedicated session. The nightly-safe
  fragment, if any, is qualifying the overtime paragraph when the period holds seeded shifts, with no
  second figure computed.

## Shipped / dropped (newest first, max 30 lines)

- [x] **The weekend hint fires where she cannot see it** — per-diem-priya · V4/C5/E2 = 10 ·
  added 2026-12-11, SHIPPED 2026-12-15. **Bet:** *"I typed my start time and the app told me right
  there, next to the number, that a 7 AM Saturday prices as Weekend day — I didn't have to scroll
  up to find out."* **Predicted eval: 7.** The idea's own "the fix may now be nothing" note was
  **wrong, and measuring is what said so**: §75's reorder put STARTS at content 576 on a sheet with
  no hint, but the hint's own 44px pushes it to **660** on the day the hint applies, so focusing the
  field still scrolled the sheet to **380** and parked the sentence at viewport top **-52** — and
  typing `07:00` then changed its recommendation (Weekend night → Weekend day) entirely off screen
  while the pinned card still read `+$864 / +$673`. Fixed by moving the SAME node into §67's pinned
  footer (one sticky wrapper, never two sticky siblings). §77, **eleven measured breaks**, every
  substantive row covered, two CONTROLS. **The blind eval scored 6 and bought the design:** the
  first build pinned the hint itself, as a real `<button>`, and a pinned CONTROL over a scrolling
  column of controls steals their taps — at **320x568** it covered Court, Call-back and Report pay
  (the mis-tap moved `$864/$673` → `$882/$687`, verified here) and at 390 it covered Charge and
  Preceptor, where the unmodified build blocked nothing. The footer now holds an `aria-hidden`
  echo with no "tap" wording, the one control stays in flow, and row L sweeps both widths.

- [x] _(2026-12-14b: the paycheck figure says part of it is an example, eval 7 vs predicted 7 — §76)_
- [x] _(2026-12-14: order the Add-a-shift sheet by how often she touches it, eval 5 vs predicted 7 — §75)_
- [x] _(2026-12-13b: the banner says what the examples look like, eval 7 vs predicted 6 — §74)_
- [x] _(2026-12-13: mark the starter schedule as examples, eval 7 vs predicted 7 — §73)_
- [x] _(2026-12-12b: the shift-row tap, eval 3 vs predicted 7 — detail in CLAUDE.md §72 and the scorecard)_
