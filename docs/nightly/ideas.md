# Enhancement ideas

The nightly loop's pool (see `playbook.md` step 2). **At most 12 open ideas**, enforced by
`scripts/nightly_check.mjs`. When the pool is full, a new idea has to beat the weakest one, which
is then dropped with a reason. Score = V × C ÷ E (V value 1–5, C confidence 1–5, E effort 1–3).
Once picked, an idea carries its **bet**: the sentence she would say after using it, plus a
predicted eval score.

Format: `- [ ] **title** — persona · hypothesis · V/C/E = score · added YYYY-MM-DD`

## Open

- [ ] **At the moment she saves, the only thing on screen about the weekend is the DEAD copy —
  and she banks $60 less** — veteran-charge-val · at 320x568 on a Saturday, scrolled to the
  bottom, `Add shift` sits at 354-403 with the inert echo *"It's a Saturday. Weekend night pays
  more."* directly beneath it, untappable; the eval saved from exactly there and the blob came
  back `shiftType:"night"` — **$673 banked where $733 was offered**, after the app had said the
  weekend pays more TWICE and given her nothing to act on at the point of decision. The one live
  control is three flicks back up · V5/C5/E2 = 12.5 · added 2026-12-16 (blind eval of §79, which
  scored 8 vs a predicted 8 and named this as the strongest thing it found). **§79 is what makes
  the fix safe and cheap:** the footer is no longer an overlay, so nothing sits under it and a
  CONTROL there can no longer steal a tap from anything — which is the precise reason the 12-15
  rule made the echo inert, and that reason is now gone. Making the echo the live `.wk-hint`
  itself retires the duplication below as well. **Check first:** it adds a tab stop to the
  footer, so §79 row J is the row to re-argue (it refuses one on focus-ORDER grounds, which is a
  different argument from tap-stealing and may still hold); offering the chip computes no second
  figure, so it stays display-only.

- [ ] **On a small phone on a Saturday the footer is 29% of the screen, and it spends it saying
  the same sentence twice** — veteran-charge-val · at 320x568 the Saturday footer is **165px** of
  a 568px screen, leaving a **357px** window for **1,349px** of sheet — **3.78 screens** of
  swiping, up from ~2.2 — and at the opening scroll only `Close` and the six SHIFT TYPE chips are
  fully drawn, with the in-flow hint itself clipped 10px at the bottom edge. At 390 both amber
  boxes are on screen at once (in-flow 328-372, echo 535-577), they open with the same three
  words, and **the one next to the money is the dead one** · V4/C5/E2 = 10 · added 2026-12-16
  (blind eval of §79; this is the price that held it to 8 rather than 9, and it is paid entirely
  on this persona's own case). The obvious fix is to drop the echo while the real hint is drawn
  in the scrollport, which needs the sheet to know what is on screen (an IntersectionObserver)
  and would re-point several §77 rows — measure that before designing. The idea above may dissolve
  this one: one live strip in the footer is one box, not two.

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

- [x] **The sheet and its pinned money card share one scrollport, so the strip always buries
  whatever is at its foot — and a tap on the figure writes a different figure** —
  veteran-charge-val · V5/C5/E3 = 8.3 · added 2026-12-15b, SHIPPED 2026-12-16. **Bet:** *"The
  number stopped sitting on top of my buttons, and tapping it doesn't change my shift any more."*
  **Predicted eval: 8.** The sheet is a flex column now: `.sheet-scroll` is the only overflow box
  and the money card is its SIBLING below it, so the footer begins exactly where the scrollport
  ends and nothing can be under it at any scroll. Measured before and after at both widths — the
  P1 reproduced with a real `mouse.click` (390: a tap inside the card took the hidden `On-call`
  chip, `+$864 / +$673` → `+$924 / +$719`; 320: the buried `8h` turned a 12-hour shift into an
  8-hour one, `+$576 / +$448`, with `4h` and `16h` giving `+$288 / +$224` and `+$1,152 / +$897`)
  and nine real taps across the card now move nothing at either width. **The idea's "~30 geometry
  rows" estimate was wrong — it was 14 sites across six sections**, and the churn was handled by
  resolving the scrollport once per reader rather than re-basing figures. Three rows changed
  meaning and each is argued in place rather than loosened: §67 row E (the card's RELEASE was a
  proxy for "she can reach Add shift"; it hit-tests the button now), §77's sticky-footer clause
  (the mechanism is structural now, not `position`), and §78 row G (the card has no slot in the
  scroll content to keep). §75 row D is the one real COST and says so in its own message. §79,
  twelve assertions, **nine measured breaks**, three of them CONTROLS.

- [x] _(2026-12-15b: the money card stopped burying the controls, eval 3 vs predicted 6 — §78; its
  residue is the item shipped above)_
- [x] _(2026-12-15: the weekend hint rides next to the figure, eval 6 vs predicted 7 — §77)_
- [x] _(2026-12-14b: the paycheck figure says part of it is an example, eval 7 vs predicted 7 — §76)_
- [x] _(2026-12-14: order the Add-a-shift sheet by how often she touches it, eval 5 vs predicted 7 — §75)_
- [x] _(2026-12-13b: the banner says what the examples look like, eval 7 vs predicted 6 — §74)_
- [x] _(2026-12-13: mark the starter schedule as examples, eval 7 vs predicted 7 — §73)_
- [x] _(2026-12-12b: the shift-row tap, eval 3 vs predicted 7 — detail in CLAUDE.md §72 and the scorecard)_
