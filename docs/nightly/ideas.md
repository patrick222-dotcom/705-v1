# Enhancement ideas

The nightly loop's pool (see `playbook.md` step 2). **At most 12 open ideas**, enforced by
`scripts/nightly_check.mjs`. When the pool is full, a new idea has to beat the weakest one, which
is then dropped with a reason. Score = V × C ÷ E (V value 1–5, C confidence 1–5, E effort 1–3).
Once picked, an idea carries its **bet**: the sentence she would say after using it, plus a
predicted eval score.

Format: `- [ ] **title** — persona · hypothesis · V/C/E = score · added YYYY-MM-DD`

## Open

- [ ] **On a small phone the unanswered footer is still 29% of the screen** — veteran-charge-val ·
  at 320x568 the Saturday footer is **165px** of a 568px screen, leaving a **357px** window for
  ~1,350px of sheet — **3.78 screens** of swiping, up from ~2.2 — and at the opening scroll only
  `Close` and the six SHIFT TYPE chips are fully drawn · V3/C5/E2 = 7.5 · added 2026-12-16, **cut
  back 2026-12-16b**: its sharper half is SHIPPED (§80). It read "it spends 29% of the screen
  saying the same sentence twice, and the one next to the money is the dead one" — there is one
  box now, it is live, and one tap on it drops the footer to 97px at 320 and 79px at 390
  (measured), so the cost is bounded by her answering it rather than by her scrolling past it.
  What is left is pure height while the offer is unanswered. Before designing an
  IntersectionObserver for it, price that bound: she now has a reason to answer the strip at the
  moment she sees it, which may make the remaining 165px rare enough to leave alone.

- [ ] **The start-time field is the first control below the readable window** —
  per-diem-priya · the column sheet (§79) made the fold mean pixels she can actually read (611 →
  532 at 390, 523 → 426 at 320), and STARTS' field at rel 600 crosses it; it was never readable
  before either — it sat 11px into a window whose last 65px the card painted over — so this is an
  honest accounting of a pre-existing gap, not a regression §79 introduced · V3/C5/E2 = 7.5 ·
  added 2026-12-16 (measured while building §79; §75 row D was re-stated for it and carries the
  figures in its own message). Reaching it needs ordering (§75's surface, eval 5) or a shorter
  card (§78's, eval 3) — or the footer earning its height back by taking the primary button into
  it, which §79 makes SAFE for the first time: nothing sits under the footer now, so a control
  there can no longer steal a tap from anything. That last one is the cheap version and it also
  retires "she scrolls 847px to save".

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

- [ ] **The saved row prints the contradiction with nothing flagging it AT REST** — per-diem-priya ·
  the residue of the item shipped 2026-12-17 (§81), which opened the Edit path: the offer is now
  live while she is correcting a row, but she has to tap `Edit` first to meet it, and the row
  sitting in her list still reads `7:00 AM · Night ×12h` with nothing on it saying the app
  disagrees · V3/C4/E2 = 6 · added 2026-12-15, **cut back 2026-12-17**: its sharper half shipped.
  Measured while building §81, on the build before it: reopening the day gave `button.wk-hint` =
  **null** and tapping `Edit` gave `null` too — the second of those is fixed. What is left is a
  badge or tag on the row itself, which is a different surface from the footer strip and needs its
  own design: the row is already carrying up to five tags (`Example`, `Editing below`, the OT and
  minimum tags, the bonus label) and a sixth competing for one `flex-wrap` line is how §73's
  day-sheet tag reflowed to two lines at 320. Display only if it names the chip and computes no
  second figure.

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

- [x] _(2026-12-17: correcting a logged shift gets the same weekend offer, eval ? vs predicted 7 —
  §81; **bet**: "I fixed the shift I'd typed wrong and it told me right there that the Saturday
  pays more — I didn't have to delete it and start over." Its residue is the item kept above)_
- [x] _(2026-12-16: the money card became the sheet's footer, eval 8 vs predicted 8 — §79)_
- [x] _(2026-12-15b: the money card stopped burying the controls, eval 3 vs predicted 6 — §78; its
  residue is the item shipped above)_
- [x] _(2026-12-15: the weekend hint rides next to the figure, eval 6 vs predicted 7 — §77)_
- [x] _(2026-12-14b: the paycheck figure says part of it is an example, eval 7 vs predicted 7 — §76)_
- [x] _(2026-12-14: order the Add-a-shift sheet by how often she touches it, eval 5 vs predicted 7 — §75)_
- [x] _(2026-12-13b: the banner says what the examples look like, eval 7 vs predicted 6 — §74)_
- [x] _(2026-12-13: mark the starter schedule as examples, eval 7 vs predicted 7 — §73)_
- [x] _(2026-12-12b: the shift-row tap, eval 3 vs predicted 7 — detail in CLAUDE.md §72 and the scorecard)_
