# Enhancement ideas

The nightly loop's pool (see `playbook.md` step 2). **At most 12 open ideas**, enforced by
`scripts/nightly_check.mjs`. When the pool is full, a new idea has to beat the weakest one, which
is then dropped with a reason. Score = V × C ÷ E (V value 1–5, C confidence 1–5, E effort 1–3).
Once picked, an idea carries its **bet**: the sentence she would say after using it, plus a
predicted eval score.

Format: `- [ ] **title** — persona · hypothesis · V/C/E = score · added YYYY-MM-DD`

## Open

- [ ] **The tap she actually uses to remove a shift is still the unrecoverable one** —
  per-diem-priya · §91 made both BACK-OUT gestures safe, and the blind eval's own verdict names
  what is left: after `Save changes` a scan of every `button`/`a`/`[role=button]` on the page for
  /undo|restore|put back/ returns **`[]`**, and the feed uid is already in `icsIgnored`, so
  NurseGrid stops tracking that shift for good · V4/C5/E3 = 6.7 · added 2026-12-22b (blind eval of
  §91, measured). So recovery exists only for someone who reads the line that replaced their row
  and acts on it *before* committing — the muscle-memory tap has none. **The obvious dose is
  refused**: an Undo on the `✓ Shift removed.` toast cannot work, because §88 made `.toast`
  `pointer-events:none` after measuring it swallow a tap aimed at the sheet's primary button, so a
  control there would be drawn, labelled and inert (the §82 shape). What is left is a recovery
  surface that OUTLIVES the sheet — a removal buffer in `App` plus a non-toast affordance — which
  is state outliving a component and a new surface, so price the surface before the state. Note
  before building: `forgetRemovedIcsUids` has already written the uid by then, so any such undo
  has to un-write `icsIgnored` as well, which is a second data path and the reason this is E3.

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
  **2026-12-22b: the DOSE was priced and it cannot reach the victim, so this was passed over
  rather than attempted.** Re-driven at both widths before picking: at 320x568 the four HOURS
  chips sit at rel 416-461 against a port ending at **414** on a weekday and **346** on a Saturday
  — `drawnPct` **0** at both, `elementFromPoint` returning `sheet sheet-col` — so the gap to close
  is **92px** on a weekday and **161px** on a Saturday, against a whole footer of 154/222px that is
  otherwise the figure and the button. The item's own cheap version (collapse the offer and the
  figure once she has answered) is worth **60px** at most, and it is also the edit §80 measured as
  a hazard: retiring the strip drops the footer and slides `Add shift` onto the pixel her finger
  just left, which is why `.wk-done` holds the slot. At 390 the chips are **100% drawn on a
  weekday and 89% on a Saturday** and take their own tap, so this is **320-only**. What the map
  says instead: of the 415px above HOURS, the SHIFT TYPE grid is **181px** (148 at 390 — the chip
  names wrap) and the OVERTIME block between them is **84px**, so the reachable dimensions are the
  chip grid's own height or OVERTIME's position, not the footer. Four doses have now been priced on
  this one complaint (§75 reorder eval 5, §78 shrink eval 3, §79 un-overlap eval 8, and this one
  declined), so by the 12-14 rule name the dimension before the next attempt.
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

- [ ] **The way back is a 276x40 line of which only 57x44 does anything** — per-diem-priya · the
  sentence `.undo-t` is **219x16 at 320** against the pill's 57x44, so the dead text is still ~1.8x
  the live control, and a real `mouse.click` at the sentence's centre does **nothing** —
  `elementFromPoint` returns `SPAN.undo-t` · **V3/C2/E3 = 2, cut from 7.5 on 2026-12-24** · added
  2026-12-23b (blind eval of §93, measured). **Two measurements cut it, one of them the next
  eval's own verdict**: §94's blind eval drove the inert sentence and called it *"correct now
  rather than a defect"*, because `cursor` is `auto` on the sentence and `pointer` on the pill, so
  nothing invites the miss any more — and §94 widened the live control to 57x44, which is where
  most of the value was. This is the shape of the complaint that got the shift ROW itself made tappable
  (§72b: *"I tapped the shift row itself first and nothing happened at all"*), on the one control
  in this app that exists to repair a mistake. §89's ruling favours it — a recovery action is the
  one that SHOULD win a wide band — but note before building: the row is `role="status"`, so a
  handler on it must not make the announcement read as a control, and the pill's own `onClick`
  already calls `stopPropagation`, so a row handler needs the double-fire checked rather than
  assumed. Two smaller eval findings ride with it: a hurried double tap on the pill lands tap 2 on
  the RESTORED row's colour dot and flips the sheet into `Edit a shift` (benign, measured at all
  four configs), and nothing in the undo line aligns with the cards — the pill starts at x18 and
  the sentence at x67 where the row cards start at x22 and their bold label near x55.
  **2026-12-24: the naive dose was PRICED and it reds §93 row G in all four states, which is a guard
  and not a nuisance — so this item needs a different DOSE, not a bigger effort estimate.** Measured
  before anything was written: the pixel her finger is on when the row goes (`Remove`'s own centre,
  262,179 at 320 and 332,187 at 390) is **inside `.undo-t`'s box in every one of the four states**,
  so a live sentence means a 120ms double tap on `Remove` RESTORES the shift she just deleted — her
  deliberate removal silently undone, which is the gesture §90's own blind eval measured as real.
  §89's "let the recoverable one win" argues FOR it and the outcome argues against: nothing is lost
  either way, but the app appears to ignore her, where today that second tap costs nothing (§93 row
  G, which asserts exactly that). The obvious scoping is **fragile and was measured as such**:
  `.undo-t` at `flex:0 1 auto` shrinks the box to its glyphs and dodges that pixel on today's
  fixture (the text ends at x248.2 against a pixel at 262) — and a differential named ~8 characters
  longer puts the single line past it again, so the dodge depends on how she named her shift. What
  is left is a spatial dose (a live region that stops before the destructive column, which no CSS
  here can express) or a settle guard (the row inert for ~400ms after it mounts) — and that second
  one is a timing verdict that §93 row G's own ~300ms sequence would turn into a coin flip, the
  12-14b rule. Price the settle guard against a row that reads the GESTURE rather than the clock.

- [ ] **Restoring a shift drops her focus to `<body>`, in a 1,303px scroll column** —
  per-diem-priya · the pill she just activated is REMOVED from the DOM by its own success (the row
  comes back in its place), so a keyboard or switch user lands nowhere: measured by §94's blind
  eval, focus the pill (visible UA ring `1px auto rgb(16,16,16)`), press Enter, and
  `document.activeElement` is `BODY` · V2/C5/E2 = 5 · added 2026-12-24 (blind eval of §94). This is
  §81's shape one control over — there the confirmation REPLACED the button and the dose was
  `role="status"`; here the control genuinely goes away, so the dose is where focus LANDS, not an
  announcement, and the restored row's own `Edit` is the obvious candidate (§72b made the row
  tappable, so there is a real control at that spot). Note before building: the row is
  `role="status"` and §91 row S pins that the removal is announced, so moving focus must not
  interrupt or double-speak the announcement — and the one-removal and two-removal cases differ,
  since with two pills on screen the OTHER pill is still there to receive focus. The eval's
  cheaper sibling finding rides here rather than as its own item: the pill's `border-radius:999px`
  gives a 22px corner radius, so a tap 3px inside any corner misses (measured `(21,157.5)` →
  `DIV.sheet-scroll` at 320), leaving an actionable stadium of **2,092px² of the 2,508px² box
  (83.4%)** — still over the 1,936px² a 44x44 target is worth, so it is a nit and not a floor
  breach.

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
- [x] _(2026-12-24: the way back is a real target, §94 — **bet**: "The Undo is a proper button now,
  not a word I have to aim at." Predicted **5**. One declaration: the side padding §92 cut 11px → 5px
  under duress goes back, so the pill is **57x44** rather than 44.9x44 in all four states. What makes
  it legal is a property it does not itself contain — §93 put the pill FIRST on screen at x18, so the
  clearance from the destructive column (233.6 at 320) is carried by the ORDER, and break 3 is that
  pairing from the other end: 11px with `order:-1` dropped reds 33 rows, §94 row D among them at
  `clear=-40.4` with `danger-link` 12px below the pill's centre — §92's measured hazard restored
  exactly. The deferral's own stated cost is DISPROVED: 12px off the sentence's column changes
  nothing, row 40px and scroll content byte-identical (1388/1421/1303/1336) in all four states. The
  CEILING is measured rather than guessed and row C holds it as a budget — 24px of padding is the
  last free step, 28px gives the 320 wrapped sentence a third line and grows the row 40 → 48px, which
  slides every surviving row (§90's hazard). Six breaks, every row covered, three CONTROLS)_
- [x] _(2026-12-23b DROPPED at V4/C3/E3 = 4, tied weakest, to make room for the §93 eval's 7.5:
  "the import stepper can mark a synced shift as overtime". Open since 2026-12-09 and parked by its
  own note the whole time — marking sets a field the pay math reads, so the nightly can only offer a
  choice the Settings flow already offers, and nobody has established that it does. It is a real ask
  and it belongs to a wage-core session, not to this pool)_
- [x] _(2026-12-23b: the way back is in ONE place and out of the deleting column, §93 — **bet**:
  "The Undo is in the same spot every time now, and I stopped deleting the shift under it." Predicted
  **7**. All three halves of the item closed with one dose, which is what it had asked for: the pill
  leads the row (`lefts=[18,18,18,18]`, was 207/18/207/18 — a 189px jump decided by whether she had
  renamed a differential), `xCross` 18.6 → 0 at 320 with the band below its RIGHT edge no longer
  `danger-link`, and the fill no longer clips the sentence's descenders when the line wraps (hOver
  41 → -4). The variant §92 declined is the one that worked, because its reason was about DOM order
  and `order:-1` is paint order: `kids`, `compareDocumentPosition` and `innerText` are byte-identical
  and row E is what holds it, with break 3 — the button moved in the JSX — reding E alone. Costs
  nothing but the 320 wrapped row, 56 → 40px, and row G drives a real second tap at the pixel that
  removed the row to price it. Nine breaks; two failed zero rows and both were findings about which
  declaration carries this)_
