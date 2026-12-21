# Enhancement ideas

The nightly loop's pool (see `playbook.md` step 2). **At most 12 open ideas**, enforced by
`scripts/nightly_check.mjs`. When the pool is full, a new idea has to beat the weakest one, which
is then dropped with a reason. Score = V × C ÷ E (V value 1–5, C confidence 1–5, E effort 1–3).
Once picked, an idea carries its **bet**: the sentence she would say after using it, plus a
predicted eval score.

Format: `- [ ] **title** — persona · hypothesis · V/C/E = score · added YYYY-MM-DD`

## Open

- [ ] **`Remove` is an unconfirmed, irreversible delete 10px from `Edit`** — per-diem-priya ·
  §89 made every pixel of `Edit` safe and the seam is now +2px, which the blind eval verified in
  both directions and then called the smaller half: a 57x44 destructive control still sits 10px
  from a 40px safe one, so a 3px overshoot of `Remove`'s own box still destroys a logged shift,
  and §89 only moved the boundary rather than putting the destructive control somewhere a fast
  thumb cannot reach · V4/C5/E2 = 10 · added 2026-12-21b (blind eval of §89, its one stated wish).
  **The acknowledgement half already shipped** (rows L/M/N/P: both exits now say `Shift removed.`),
  so what is left is reach, not silence. Three doses, to be priced in this order rather than
  assumed: (a) a confirm on a synced shift only — the uid goes into `icsIgnored` and NurseGrid
  stops tracking it, which is the one removal with a consequence she cannot see, and it adds
  friction to nothing else; (b) move `Remove` out of the row into the edit sheet it already opens,
  so the destructive control is one deliberate tap deeper and the row carries one control; (c) real
  separation, which the 320 row can afford **13px** of and no more (measured — `space-between`
  leaves that much on a default label, and §89 break 8 showed `gap:24` wraps the label). **Note
  before building:** (b) is the honest one and the biggest; it is also the only one that changes a
  flow rather than a declaration, so re-drive §72's row-tap rows and §85's tag geometry first.

- [ ] **A pristine draft on a populated day is a figure with no reachable button** —
  per-diem-priya · the 2026-12-21 build banked the CONFIGURED draft, and the untouched one is the
  half it could not reach: at the opening scroll the card reads `Another shift here would add +$864
  gross · about +$673 take-home` over `Save day`, which persists one shift unchanged, and
  **re-tapping the already-lit `12h` or `Night` chip does not arm it** (heading and button
  byte-identical after both, measured) — so the exact default pickup, a second `Night ×12h`, is
  priced on screen and addable only through `+ Add to this day` at top **1228** against a 664px
  screen (**564px below it, 700px below the 475px scrollport**) and top **1270** against 568px
  (**702px / 856px**) · V3/C5/E3 = 5 · added 2026-12-21 (blind eval of the build above, which
  measured every figure here). **This was declined once on the night it shipped and the reason was
  too quick** — "a duplicate of the shift already there should cost a deliberate control, not the
  primary one" is still right about the TAP, and it is not an argument for the control being 564px
  away from the figure that invites it (the 12-16 rule: a guard's recorded reason can be good and
  still leave a half it does not cover). Note before building: arming the primary button on a
  re-tap of the lit chip is the cheap version and it is the WRONG one — `draftIsPristine` is what
  holds the 2026-10-15 phantom-hours report, so that edit reaches the guard rather than the route.
  The route is §82's footer budget, which §82 row E caps at 245px at 320 against the 222px it
  already uses.

- [ ] **The one-tap route out of the import questionnaire exists on card 1 only** —
  per-diem-priya · `See the summary` sits in the empty Back slot on the first question, so one
  habitual tap on the solid primary button destroys it · **V2/C4/E2 = 4, cut from 7.5 on
  2026-12-20b** · added 2026-12-19b (blind eval of §86, which
  verified it: on card 2 `document.querySelectorAll('.sheet button.ics-skip').length === 0`).
  **Re-priced 2026-12-20b and the headline claim is FALSE, measured at 320**: after a stray `Next`
  the route is **two** taps, not seven — `‹` on card 2 returns to card 1 and the jump is back
  (`skip:1`, `1 of 9 · 51 new`), driven end to end rather than read off the source. The recovery is
  non-obvious (a 44px `‹` glyph whose accessible name is `Back`), which is what keeps this open at
  all, but "seven more `Next` taps" was the whole of its value and it is not what the app does. The
  remaining ask is DISCOVERABILITY of the recovery, not its absence.
  **The gate is deliberate and its reason should be re-read rather than trusted** (the 12-16 rule):
  card 1's Back slot is empty, so the route costs that card no height and nothing new is ever
  adjacent to the primary button on cards 2..n — widening it means a THREE-control row in 276px at
  320 (Back 44 + skip 131 + Next 81), which is the measurement to take first. The eval's own words:
  *"'Didn't have to answer nine questions on a bus' holds only if she notices the smaller button
  first"* — `Next` is solid terracotta at `flex:1`, the jump is a 131px indigo outline.
  Cheaper alternatives to price against it: keep the route on every card but as the LAST element of
  the row, or let the summary be reached from the progress line rather than from a button.

- [ ] **`--muted` is under AA on every dialog in the app** — new-grad-nia · the sheet renders at
  about rgb(217,217,214) (`rgba(246,245,241,.88)` over the scrim), where `--muted:#6B665C` measures
  **4.03:1 at 320 and 4.24:1 at 390** and `--muted-2:#726D62` measures **3.64/3.83** — both under
  the 4.5:1 floor · V3/C4/E3 = 4 · added 2026-12-19b (blind eval of §86, measured off real
  screenshot pixels). §86 gave its own two strings a passing ink (`.plan-note`, 6.23:1) rather than
  restyle the token, because `--muted` is on every sheet, modal, confirm dialog and banner in the
  app and the ~30 geometry rows across §67–§86 are not what would catch a global restyle. Note
  before building: the CSS-declared cream flatters every ratio taken off it, so any measurement
  here must composite the sheet's own alpha — and ideally sample real pixels, since even a full
  ancestor composite misses `backdrop-filter` and reads ~0.7 of a ratio optimistic.

- [ ] **On a small phone the footer is now 39% of the screen** — veteran-charge-val · at 320x568
  the Saturday footer is **222px** of a 568px screen (was 165px), leaving a **300px** window for
  1,238px of sheet — **4.1 screens** of swiping — and at the opening scroll only `Close` and the
  six SHIFT TYPE chips are fully drawn · V3/C5/E2 = 7.5 · added 2026-12-16, **re-measured
  2026-12-17b**, when §82 moved the primary button in and made this worse on purpose. The trade
  was taken deliberately and is recorded in §82: those pixels were buying nothing and now they
  buy the one control she needs on every shift, which is why this is not filed as a regression.
  §80's half already shipped (one live box, not two, and answering it is one tap). What is left
  is pure height, and it is now **two** blocks of it — the offer and the figure — above a button
  that has to stay. The cheap version is collapsing the offer and the figure into one line once
  she has answered (`.wk-done` is 60px at 320 holding one sentence); the expensive one is an
  IntersectionObserver. Price the cheap one first, and note §82 row E caps this footer at 245px
  at 320, so anything added here now fails a row rather than quietly growing.
  **2026-12-17b, the blind eval of §82 named the victim and it is not BONUS, it is HOURS** —
  *"the moment I wanted 8h instead of the 12h default, the HOURS chips were completely undrawn at
  open"*, which for a per-diem is the most likely edit there is. Verified here rather than relayed,
  because the eval's own figures were off in both directions: at **320x568 the four HOURS chips are
  0% drawn** at the opening scroll with `elementFromPoint` returning `sheet sheet-col`, **138px of
  scroll away on a Saturday and 70px on a weekday** (not the 416px the eval reported, which looks
  like a document-coordinate read); at **390x664** they are **89% drawn on a Saturday and 100% on a
  weekday**, centre on the glass, each taking its own tap (`hit=hc`) — so "half-cut behind the
  footer at 390" overstates an 11% clip. **It is pre-existing at 320 and was worsened by 57px**:
  before §82 the same chips sat 81px (Sat) and 13px (Tue) from the glass and were already undrawn,
  so this is the third night that the 320 height budget has been the binding constraint and the
  first where the victim is the control §75's whole reorder existed to lift. Three doses have now
  been tried on this complaint (§75 reorder eval 5, §78 shrink eval 3, §79 un-overlap eval 8), so
  by the 12-14 rule the remaining dimension is **height**, not order — which is this item.
  One further eval finding, DECLINED with its reason rather than filed: *"tapping the $673 figure
  does nothing at all (it's inert — the hit test falls straight through to the sheet)"*. That is
  #246 on purpose and §79 rows D and E are what hold it — a card that takes a hit is a card that
  can swallow one, and at 320 it was measured turning a 12-hour shift into an 8-hour one. The real
  ask underneath it is detail about the number, which §78 moved into a sibling in flow; the rate
  half of it is now in `BACKLOG.md` under *Needs a dedicated session*, because it is wage core.

- [ ] **The start-time field is the first control below the readable window** —
  per-diem-priya · the column sheet (§79) made the fold mean pixels she can actually read (611 →
  532 at 390, 523 → 426 at 320), and STARTS' field at rel 600 crosses it; it was never readable
  before either — it sat 11px into a window whose last 65px the card painted over — so this is an
  honest accounting of a pre-existing gap, not a regression §79 introduced · V3/C5/E2 = 7.5 ·
  added 2026-12-16, **cut back 2026-12-17b**: its third option SHIPPED (§82). The footer took the
  primary button in, which retires "she scrolls 847px to save" outright — measured, the button was
  never on screen at the opening scroll at any width (rel 1224 of a 357-426px port at 320, rel 1174
  of a 480-532px port at 390; 705-930px of swiping) and is now there at scroll 0. What is LEFT is
  the headline, and the move made it **worse**, which is stated rather than hidden: the footer grew
  by that button's 57px, so the readable window is 300/369 at 320 and 423/475 at 390 and STARTS
  (rel 600-633) is further below it. Reaching it still needs ordering (§75's surface, eval 5) or a
  shorter card (§78's, eval 3), both of which scored low, so by the 12-14 rule the DIMENSION is
  probably still wrong — the untried one is making STARTS not need reaching (a default start time
  per shift type, which is display-only only if it computes no second figure).
  **2026-12-18: that option was read against the hard lines and it fails two of them, so it is
  parked rather than queued.** It writes a `start` she never typed into a SAVED shift — her row
  then reads `7:00 PM · Night ×12h` off the app's guess about her unit, which is hard line 4's
  shape (an invisible rewrite of her own data) and §72's whole lesson. And it is not display-only:
  `weekendSuggestion` resolves the offered chip through `inferShiftType(start)` since §68's
  clause-K mirror, so a filled start can change WHICH type the footer offers and therefore which
  figure the offer prints — hard line 2. A nightly-safe fragment may exist (offer the start as a
  tappable suggestion rather than writing it), but that is a new control, not this item.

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
  **2026-12-18b: the MIRROR half SHIPPED (§84), and it needed no new figure at all.** The gate that
  silenced it was `weekendCounterpart` returning null the moment a weekend chip was lit, and that
  gate's recorded reason was RETIREMENT — which `weekendSuggestion` already holds on its own, so
  it was refusing a case it was never written to refuse (the 12-16 rule, fourth night running).
  Re-measured here rather than relayed, and the item's own framing understated it: the realistic
  shape is not "Weekend day lit with a 7 PM start" arriving by accident, it is **the obvious chip
  on a Saturday** — she taps `Weekend day`, types her real 7:00 PM start, and the sheet reads
  `+$882 gross · about +$687 take-home` with the strip NULL, while `Weekend night` is both the
  chip the clock names and the one that pays, at `+$942 / +$733`. **$60 gross / $46 take-home per
  shift**, with the app holding both facts. A lit weekend chip is now answerable **by the clock
  alone** — with no start there is still no evidence and still silence, which is what keeps this
  from becoming a nag (§84 row C, and §68's own no-start controls are what fail if it widens).
  **bet**: "I'd picked Weekend day on a Saturday, then typed my 7 PM start, and it told me right
  there that Weekend night is the one that pays — I'd have left $46 on the table." Predicted eval
  **7**.
  **The item stays OPEN for its headline**, which is the half that is still Invariant 3: the
  correction that pays LESS stays silent (§84 row E is the measured control, Weekend night lit on
  a 7:00 AM Saturday), because saying "this is priced too high" means naming the lower figure.
  That is unchanged and deliberate.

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
  **2026-12-18: that fragment SHIPPED (§83).** The overtime paragraph now carries one clause off
  the same `periodSampleCount` the figure's clause, the calendar legend and the clear-the-sample
  confirm all read — derived, so an all-example paycheck says *"Those are example hours, not hours
  you logged"* and a mixed one says *"Your 4 example shifts count toward these hours too."* No
  money and no hours count of its own: how much of the premium the examples are responsible for
  is `periodPaycheck` on a filtered set, so **the item stays OPEN** for its headline ask (the
  $3,306-of-$4,558 split) and for the Take-home row 414px below, both of which are Invariant 3.
  **bet**: "It told me the overtime in this paycheck came off the example shifts, so I stopped
  believing I'd worked eight hours of overtime I don't remember." Predicted eval **7**, scored
  **5** — and the eval was right: the first build also spoke on a MIXED paycheck and that claim is
  false, measured (four of her own 12h shifts plus one 4h example in the next week printed the
  clause over `$288.00 / 8 hrs` that the example contributed *nothing* to). The clause now fires
  only on an all-example paycheck, where it is true by construction. **The mixed case is still
  open and is the item above**: naming how many of the overtime hours are examples needs the
  threshold arithmetic, so it is Invariant 3 and belongs to the same dedicated session as the
  $3,306-of-$4,558 split. Its two smaller findings are filed rather than fixed: the sample sentence
  now renders **five times** on one pay period (hero, "Where it goes", modal, plus this note twice),
  and the paragraph it sits under still reads *"paid at half your $72.00/hr regular rate on top of
  straight time"* — two terms a first-year nurse would have to google, directly above the plain
  sentence this build added.

- [ ] **The day sheet's shift row runs out of width at 320 on a long rename** —
  per-diem-priya · the row is two flex spans and the left one does not shrink below min-content:
  rename `weekend-eve` to a 42-character label and §85's tag wraps to three lines, the row grows
  **69px → 99px**, and the tag's right edge (200) crosses `Edit`'s left (192) · **V2/C5/E3 = 3.3,
  cut from 5 on 2026-12-21b** · added 2026-12-19 (blind eval of §85, which verified it).
  **The half that mattered SHIPPED tonight and the item's own framing of it was wrong twice over**
  (§89). It called the 6px `Edit`/`Remove` overlap a 320 problem and graded it cosmetic because it
  hit-tested `Edit`'s CENTRE, at 8% from its left and at its top-left. The overlap is
  **width-independent** — `gap:10` against two `-8px` margins — and the band it creates belonged to
  the DESTRUCTIVE control, so a real tap 4px inside `Edit`'s own box deleted the shift at both
  widths. What is left here is pure width debt on a long rename, and the obvious repairs
  (`minWidth:0` on the left span, `overflowWrap:'anywhere'` on the tag) still change wrap behaviour
  for every row and would need the ~30 geometry rows across §68–§89 re-read — which is why the
  effort went to 3.

- [ ] **The day sheet never says what the day she is looking at is already worth** —
  per-diem-priya · §88 stopped the footer card calling the draft "this shift", so a populated day
  now reads `Another shift here would add +$864 gross · about +$673 take-home` — honest, and still
  silent about the `+$942 / +$733` she actually has on that date · V4/C5/E3 = 6.7 · added
  2026-12-20b (the residue of the item §88 closed). **Almost certainly NOT a nightly**: a day total
  is `statOf`, a displayed dollar figure, so it is Invariant 3's dedicated session. Note when it is
  built: the calendar cell for that day ALREADY prints the figure (`.cell .amt`), so this is
  re-displaying an existing number rather than a new computation, which may make it the cheapest
  item in that session rather than the dearest.

## Shipped / dropped (newest first, max 30 lines)
- [x] _(2026-12-21b: a tap aimed at Edit can no longer delete the shift, §89 — **bet**: "I reached
  for Edit on my shift and the editor opened — it used to delete the shift, and I'd have had to
  re-type the whole thing." Predicted **6**. The pool item filed this as cosmetic layout debt and
  was wrong twice: the 6px `Edit`/`Remove` overlap is WIDTH-INDEPENDENT (`gap:10` against two
  `-8px` margins, identical at 320 and 390), and the band it creates belonged to the DESTRUCTIVE
  control, because `Remove` is later in document order. Measured before anything was written: 1 of
  the 11 pixels between the two words was `Edit`'s, `Edit`'s own 40px box was 33/41 safe, and a
  real tap 4px inside its right edge dropped the row with no `[role=status]` and no undo — then
  relabelled the primary button `Save day` → `Save changes`, the word that persisted it
  (`shifts:{}` plus the feed's uid in `icsIgnored`). `margin-left:0;padding-left:0` scoped to this
  row: the two 8px values cancel, so `Edit`'s box, `Remove`'s text and the row's height are
  byte-identical. Eight breaks; break 7 failed ZERO rows and is a finding about my own comment)_
- [x] _(2026-12-21: on a populated day the primary button banks the shift the card just priced,
  §88 — **bet**: "I set 16 hours on a day I'd already logged, tapped the button, and it actually
  added the shift, instead of closing and quietly throwing it away." Predicted **7**. The pool's
  top item at 8.3 and the repair §88's own blind eval asked for after scoring that build 3/10.
  Dose (a), the BUTTON, not (b) the route: measured first at both widths, a day holding one
  `7:00 PM · Weekend night ×12h` with `16h` tapped read `+$1,152 gross · about +$897 take-home`
  over `Save day`, and the tap wrote only the original 12h row — a PTO-only day wrote **nothing at
  all**. `commitDraft` now reads `draftPending || blank-day`, so a configured draft commits
  wherever she is, the save APPENDS (`[...listWithEdit(), draftShift()]`, never the old
  `[draftShift()]`, which would destroy the row she had), and the heading is derived from TWO
  facts — voice from `commitDraft`, "Another" from `list.length`. `draftPending` is what keeps
  "+ Add to this day" from banking a second copy, and `!editing` what keeps a correction from
  doubling its own row; both are measured breaks (2 and 4), each reding ONE row alone. Zero height
  cost, footer byte-identical at 154/136. The residue is thin and is deliberately NOT re-filed: a
  PRISTINE draft on a populated day still needs the ghost button, which is correct — a duplicate
  of the shift already there should cost a deliberate control, not the primary one)_
