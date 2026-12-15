# Enhancement ideas

The nightly loop's pool (see `playbook.md` step 2). **At most 12 open ideas**, enforced by
`scripts/nightly_check.mjs`. When the pool is full, a new idea has to beat the weakest one, which
is then dropped with a reason. Score = V × C ÷ E (V value 1–5, C confidence 1–5, E effort 1–3).
Once picked, an idea carries its **bet**: the sentence she would say after using it, plus a
predicted eval score.

Format: `- [ ] **title** — persona · hypothesis · V/C/E = score · added YYYY-MM-DD`

## Open

- [ ] **The sheet and its pinned money card share one scrollport, so the strip always buries
  whatever is at its foot — and a tap on the figure writes a different figure** —
  veteran-charge-val · §78 cut the strip from 122px to 65px and the HOURS chips are STILL 100%
  under it at 320x568 (they end at 506, it starts at 461), with `On-call`/`Custom` 87% under it at
  390; a real tap inside the card then moves `+$864 / +$673` to **`+$924 / +$719`** at 390 and to
  **`+$576 / +$448`** at 320, because a hidden `8h` chip takes it · V5/C5/E3 = 8.3 · added
  2026-12-15b (blind eval of §78, which scored the build **3** against a predicted 6 and named
  this as the reason; both figures re-measured here with `mouse.click`, not relayed). A bar pinned to a scrollport's foot covers whatever is at
  that foot, so neither ordering (§75, eval 5) nor shrinking (§78) can clear it — only taking the
  content out from under it. **Check first — this is NOT the cheap kind of display-only:** it
  means `.sheet` becomes a flex column with its own inner scroll region, and ~30 geometry rows
  across §67–§78 read `.sheet`'s own `scrollTop`, so they would all need repointing, which is the
  exact churn that hides a regression. What it buys: nothing can be hidden OR mis-tapped behind
  the card at any scroll, and the primary button could move into the footer so she never scrolls
  to save.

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

- [x] **The pinned money card paints over the controls below it, and a tap on the figure silently
  changes pay** — veteran-charge-val · V4/C5/E2 = 10 · added 2026-12-14, SHIPPED 2026-12-15b.
  **Bet:** *"The money card stopped sitting on top of the buttons I was about to tap — I can see
  the sheet I'm filling in."* **Predicted eval: 6**, and low on purpose: the measurement says this
  is a PARTIAL fix. The two detail lines moved out of the pinned card into a sibling in flow, so
  the strip is 101/122px → **65px** at 390 and 119/140px → **83px** at 320, which clears `Charge`
  and `Preceptor` at 390 and the Overtime toggle at 320 — and leaves the HOURS chips buried at 320
  and `On-call`/`Custom` 87% covered at 390, because height has a floor. **The idea's own framing
  was half right and the measurement is what said so:** it named the card's height as what both
  halves point at, and height clears some of it and cannot clear the rest. The occlusion residue
  is re-filed above; the tap-through half is reduced with it (a smaller card covers fewer
  controls) and is not eliminated, because `pointer-events:none` is still right (#246, and the
  12-15 rule). §78, thirteen assertions, eleven measured breaks, three CONTROLS.
  **Blind eval: 3 against a predicted 6**, the worst gap since 12-12b, and it earned it — a
  partial fix on the dimension that was never the binding one. It re-found the mis-tap on BOTH
  phones (verified here: 320 turns a 12h shift into an 8h one from a tap on the number), found
  `Charge +$3/hr` — Val's every-shift chip — buried on a Saturday at 390, and found a 320-only
  rendering fault §77 left behind. All three are in `BACKLOG.md`; the first is the P1 that makes
  the item above the pool's top at V5.

- [x] _(2026-12-15: the weekend hint rides next to the figure, eval 6 vs predicted 7 — §77)_
- [x] _(2026-12-14b: the paycheck figure says part of it is an example, eval 7 vs predicted 7 — §76)_
- [x] _(2026-12-14: order the Add-a-shift sheet by how often she touches it, eval 5 vs predicted 7 — §75)_
- [x] _(2026-12-13b: the banner says what the examples look like, eval 7 vs predicted 6 — §74)_
- [x] _(2026-12-13: mark the starter schedule as examples, eval 7 vs predicted 7 — §73)_
- [x] _(2026-12-12b: the shift-row tap, eval 3 vs predicted 7 — detail in CLAUDE.md §72 and the scorecard)_
