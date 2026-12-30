# Enhancement ideas

The nightly loop's pool (see `playbook.md` step 2). **At most 12 open ideas**, enforced by
`scripts/nightly_check.mjs`. When the pool is full, a new idea has to beat the weakest one, which
is then dropped with a reason. Score = V × C ÷ E (V value 1–5, C confidence 1–5, E effort 1–3).
Once picked, an idea carries its **bet**: the sentence she would say after using it, plus a
predicted eval score.

Format: `- [ ] **title** — persona · hypothesis · V/C/E = score · added YYYY-MM-DD`

## Open

- [ ] **On the paycheck card a control and a label are typographically identical** —
  veteran-charge-val · §106 gave `See the full breakdown ›` and `Share ›` the card's own secondary
  ink, which closed the AA gap and left them **the same 12.5px, the same weight 600 and now the
  same colour as `Projected take-home`** — so after two nights of work on these two links the only
  thing on the card that says "this is a control and that is a label" is the `›` · V3/C5/E1 = 15 ·
  added 2026-12-30 (measured by §106 and stated in its own comment rather than left for the eval).
  **Read the body before taking this on the score, exactly as its predecessor asked**: E=1 is doing
  most of the work again, and the honest V is that this is the *visible* half of the pairing §105
  and §106 each fixed one side of (the target, then the ink) — a nurse perceives an affordance
  where she does not perceive 0.67 of a contrast ratio. The dose is DERIVED and already in the app:
  `text-decoration:underline` is this app's own pattern for a quiet text control — `.sheet
  button.opt` and `.sync-banner button.opt` both carry it, and the boot watchdog's *Copy error log*
  button is **`#9A9DAB` + underline on a dark ground**, which is byte-for-byte the combination this
  would ship. Three notes before building: an underline costs **zero layout** (it paints inside the
  box, so §105's 44px band and the hero's height are untouched — verify, do not assume); there is a
  council row asserting these are *"inline links, not cards"*, and an underline is MORE inline-link,
  so check that row rather than trusting this sentence; and `.hero .more:hover{color:#cfd2db}` is
  the only other affordance these links have and it never fires on a phone, so the resting state is
  the only state touch has.

- [ ] **§97's reorder moved the `Charge` chip off the opening screen, at BOTH widths** —
  veteran-charge-val · measured by the 2026-12-26 canary run, incidentally and not by any canary's
  own assertion: on the Add-a-shift sheet the `Charge` chip sits at **y517-561 against a scrollport
  ending at y528**, so `elementFromPoint` at its centre returns `sheet sheet-col` and a tap there
  does nothing until she scrolls · **V3/C5/E3 = 5** (header carried up 2026-12-28b from the 12-27b
  re-score in the body, which a picker reading headers could not see) · added 2026-12-26. `val-log-fast` still PASSES
  (3 taps, with one scroll between them — a scroll is not a tap), so this is friction rather than a
  failure, and it is the OTHER SIDE of §97's measured trade: HOURS went above SHIFT TYPE, which
  pushed BONUS down. §69 put BONUS where it is on a measurement and §69 row E refuses a reorder that
  simply swaps victims, so **price which control pays before dosing** — and note this is the same
  320-height complaint family five doses have already failed on, except that this one is at 390 too.
  Charge is the differential Val sets on nearly every shift, which is why it is V3 and not V2.
  **2026-12-27b: the LAST dimension this item named was PRICED and it is closed, with figures.**
  Both 7.5 items end on "what is left is the chip grid's own height (220.5px at 320) or the footer",
  and the grid had never been measured. Driven at both widths, add mode, weekday and Sunday, before
  picking: at **390 the SHIFT TYPE block is 188px and there is NO slack in it** -- all six chips are
  44px, which is the tap-target floor §87 row D and §89 row E hold, and 3 rows x 44 + 2 gaps of 8
  is 148 of the 188, the rest being the 12px label and a 16px margin. At **320 it is 220.5px**
  because four of the six chips wrap their NAME to a second line (44 / 60.3 / 60.3 per row), so
  un-wrapping every name is worth **32.6px** -- against the **128px** the BONUS chips need at 320
  before they even start and 172px to be whole (`Charge` top 542, `On-call` top 594, port ending at
  414 on a weekday and 345.8 on a Sunday, `drawnPct` 0 and `elementFromPoint` returning `sheet` or
  null in all four of its states; at 390 `Charge` is 25% on a weekday and 0% on a Sunday).
  So the grid cannot pay either: there is nothing to give at 390 and a tenth of what is needed at
  320. With OVERTIME's 84px refused on 12-26b and the footer's 60px refused on 12-22b, **every
  dimension this complaint has is now measured and closed at nightly size**, and the remaining dose
  is a sheet restructure (a collapsed section, a second scroll region, or a different interaction
  model). **E goes 2 → 3 on that measurement, not to justify a pick** -- it was added at E2 on the
  assumption a reorder would do it, and the reorder is now measured as impossible. V3/C5/E3 = 5.
  Six doses priced on one complaint; by the 12-14 rule this belongs to a dedicated session.
  **2026-12-26b: the DOSE was priced and every reorder of it swaps a bigger victim, so this was
  passed over rather than attempted.** Re-driven at both widths, in both modes, on a weekday and a
  Sunday before picking: `Charge` is **25% drawn at 390/weekday** (517.1-561.1 against a port ending
  at 528, `elementFromPoint` at its centre returning `sheet`) and **0% in the other six states**;
  `On-call` and `Custom (per shift)` are 0% in all seven. The map above it is HOURS 81px, SHIFT TYPE
  188px (220.5 at 320), OVERTIME 84px — so the only two blocks that can pay are the ones §97 and §69
  already settled. Moving OVERTIME below BONUS buys **84px**, which closes 390/weekday and leaves
  **320 at 0% in all four of its states** (the chips need 128px there before they even start, 172px
  to be whole) — the same shape §97 measured as its own break 2 and refused. And it costs the
  OVERTIME toggle its only two drawn states, for a control that pays **1.5× the whole shift** where
  a missing charge differential is ~5% of it, which is §69 row E's refusal exactly. Moving BONUS
  above SHIFT TYPE buys 304.5px and takes the everyday Day/Night pair off screen at 320. So the
  dimension named by the 12-14 rule is **not order**: what is left is the chip grid's own height
  (220.5px at 320 for six two-line chips, which is §70's rate line) or the footer, and both are the
  other pool item. V stays 3; what changed is that the cheap dose is now closed with figures rather
  than open.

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
  **2026-12-28: the ROUTE was priced against that cap and does not fit, so this was passed over
  rather than attempted.** It is the OLDEST item at the pool's top score, so it was priced before
  anything else was built. A control in the footer costs ~52px (a 44px target plus its margin),
  and the footer measures **154px at 320 on a weekday and 222.3px on a Sunday** — so a Sunday at
  320 lands at **274px against §82 row E's 245px cap**, and going green would mean re-basing a
  FLOOR, which is the one thing the 12-17b rule forbids. The other honest dose is the BUTTON
  (a populated day whose primary action banks the configured draft), and `commitDraft`'s sibling
  clause is the 2026-10-15 phantom-hours fix, so that is hard line 4's territory and not display
  only. Both remaining doses are therefore out of nightly reach; the headline stands and the
  figures are unchanged.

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
  **2026-12-30: the DARK cards have their own instance of this and it rides here rather than as a
  thirteenth item**, measured while §106 was pricing the hero's controls: `#7E8290` is the sub-line
  ink on a `--hero` ground (`.takehome .s` — *"estimated take-home"* under the figure in "Where it
  goes" — and the onboarding sample card's own caption) and it renders at **3.63:1**, further under
  AA than either token above. Note for whoever takes this: the dark cards are the EASY half, because
  §106 proved the composite is exact there (fully opaque, no `backdrop-filter` in the chain, modes
  byte-identical to the declared values) — it is the glass sheets that need real pixels. The
  in-family candidate is the same `#9A9DAB` §106 used, which is 5.15:1 on that ground.

- [ ] **On a small phone the footer is now 39% of the screen** — veteran-charge-val · at 320x568
  the Saturday footer is **222px** of a 568px screen (was 165px), leaving a **300px** window for
  1,238px of sheet — **4.1 screens** of swiping — and at the opening scroll only `Close` and the
  six SHIFT TYPE chips are fully drawn · **V2/C5/E3 = 3.3** (was V3/C5/E2 = 7.5; re-scored
  2026-12-27b, carried up here 2026-12-28 so the score a picker reads is the current one) ·
  added 2026-12-16, **re-measured 2026-12-17b**, when §82 moved the primary button in and made this worse on purpose. The trade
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
  **2026-12-25b: the VICTIM is served and the item stays open for its headline.** §97 took the one
  dimension this note named and never priced -- not OVERTIME's 84px, which was measured and refused
  as a dose (it closes both 390 states and leaves 320 at 0% in three), but HOURS **above** SHIFT
  TYPE, worth 272px at 390 and 304.5px at 320. All four HOURS chips are now 100% drawn and take
  their own tap in all seven driven states, at both widths, in both modes, on a weekday and on a
  Sunday. So *"the four HOURS chips sit at 416-461 against a port ending at 414"* is closed, and the
  **footer's own height is not**: it is still 154px on a weekday and 222.3px on a Sunday at 320, 27%
  and 39% of the screen, and what pays for HOURS now is SHIFT TYPE's last chip row rather than the
  footer. The remaining dimensions are unchanged (the chip grid's own 220.5px at 320, or the
  footer), and the 12-14 rule still applies: five doses, so name the dimension before a sixth.
  **2026-12-27b: the chip grid, the one dimension left on this list, was measured and cannot pay**
  -- no slack at all at 390 (every chip already at the 44px floor) and 32.6px of name-wrap at 320
  against the 128px needed; figures in the Charge-chip item above. With that, the footer item's
  own remaining trigger is the narrow one §97's eval established -- **320 + a weekend day + 3 or
  more shifts on that day**, i.e. 36 hours logged on one date -- so **V goes 3 → 2 and E goes
  2 → 3** (the dose is an IntersectionObserver or a sheet restructure, both measured, neither
  nightly). V2/C5/E3 = 3.3. This is bookkeeping off a measurement, not a re-score to move a pick:
  the headline sentence is still true and still worth fixing, in a session that may restructure
  the sheet.
  **bet** (2026-12-25b, picked): "I tapped Edit on the Sunday shift and the hours chips were right
  there — I didn't have to go hunting for them." Ask `val-fix-mistake`. Predicted eval **7**.
  **The trigger for what is left is now EXACT, measured by §97's own eval and re-driven here**: at
  390 there is no ceiling within four shifts on the day; at 320 on a weekday it holds to three; at
  **320 on a weekend day it holds to TWO** (slack 132.3px at one row, **36.3px** at two, and at
  three the HOURS chip is 0% drawn with `wk-hint` at its centre). So this item is now "320 + a
  weekend day + 3 or more shifts", which is 36 hours logged on one day and uncommon — price that
  before dosing the footer a fifth time.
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
  honest accounting of a pre-existing gap, not a regression §79 introduced · **V3/C5/E3 = 5**
  (was V3/C5/E2 = 7.5; re-scored 2026-12-28 on the stale-headline measurement below) ·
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
  **2026-12-28: the HEADLINE is STALE, and the score drops on that measurement rather than to move
  a pick.** It was the pool's top mechanical score (7.5), so it was priced first and its own
  sentence re-driven at both widths in ADD mode on a weekday, reading every control in the port:
  STARTS' field sits at rel **586 at 390** and **618.5 at 320**, and it is **not** the first
  control below the readable window. §97 put HOURS above SHIFT TYPE, which pushed BONUS down, so
  at 390 the first control below the window is **`Charge` at 25% drawn** (rel 450,
  `elementFromPoint` at its centre returning `sheet`), with `Preceptor`, `On-call` and `Custom
  (per shift)` behind it at 0%; at 320 it is `Holiday`/`Bonus incentive` at **93%**, followed by
  the whole OVERTIME and BONUS blocks at 0%. So the accurate statement of this headline is the
  §97 Charge-chip item above, which already carries it with figures and is measured as impossible
  at nightly size. What remains that is this item's OWN is the field's position alone, with both
  of its doses measured-and-refused (ordering — §75, eval 5; height — §78, eval 3) and the third
  parked on hard lines 2 and 4. **V stays 3, E goes 2 → 3**: the dose is a sheet restructure or a
  new control, neither of them nightly. V3/C5/E3 = 5.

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
  **2026-12-28 SHIPPED as §102.** Re-driven at both widths before anything was written, and the
  headline reproduced exactly: focus the pill, press Enter, `document.activeElement` is **BODY**,
  in a **1,303px** column at 390 and **1,353px** at 320. The two-removal case is the sharper one
  and this item predicted it backwards — a second pill really is still on screen to receive focus,
  and focus went to BODY anyway, so "the OTHER pill is still there" is not a case that behaves
  differently; it is the same defect with a tempting wrong answer beside it (break 5 is that
  one-line answer and reds row D alone). The dose is the ROW, not its `Edit`: §96's gate takes
  `Edit` off every row while one is being corrected, so that candidate is absent in a real state,
  and its name is a verb where she needs confirmation. `role="status"` was considered and REFUSED
  on this item's own note — focus IS the announcement, and a sentence on top of it is the
  double-speak §81 warned about (row H is that CONTROL; break 8 adds the sentence and reds it
  alone). The restore was also announced NOWHERE before tonight, which this item did not record:
  `[role=status]` came back EMPTY after a one-removal restore. The sibling corner-radius nit is
  NOT closed and stays filed here.
  **bet**: "I hit Undo and it put me straight on the shift that came back — I didn't have to find
  my place again in a page that long." Ask `none`. Predicted eval **6**, because a pointer user
  sees nothing change: the whole payoff is for keyboard, switch control and VoiceOver.
  **Scored 4 against that 6, and the eval FAILED the bet** -- rightly: it diffed the rendered DOM
  between the builds, found the whole delta to be `tabindex="-1"` plus the focus call, and measured
  the focused row's resolved style as **identical to the row beside it**. Its own sentence is what
  the item was missing: *"on a day with three rows reading `7:00 AM · Day (regular) ×8h` I still
  cannot tell which one came back."* It also measured that the half of the bet that IS true
  (*"didn't have to find my place"*) was already true last night, because the undo line holds the
  slot. Both halves were fixed the same night -- a 1.1s mark on the restored row, and a minimum
  nudge when the pill is clipped at the port's edge (it had been bringing the row back **20px
  hidden**). The focus half of this item is CLOSED; the sibling corner-radius nit stays filed.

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

- [ ] **Year view names the examples and never says what an example IS** — new-grad-nia · §101
  put `8 shifts · 6 examples` on the month rows, and the only sentence in the app that defines the
  word (`Your 12 example shifts look faded on the calendar — the shifts you add don't.`) sits at
  **y264** and is scrolled off by the time a December row is in view — measured by §101's blind
  eval, which reached the December row at y302 with the banner nowhere in the viewport · V2/C5/E2 =
  5 · added 2026-12-27b. Two notes before building: the definition it would borrow is about a
  **fade**, and year view paints no cells to fade, so the year-view wording has to stand on its own
  (§101's whole premise); and the n=1 form of the existing banner reads awkwardly (`Your 1 example
  shift looks faded…`) where the paycheck clause handles n=1 gracefully, so fix that spelling in
  the same pass rather than leaving two voices.

- [ ] **The sentence names a day that is a third of a screen below the fold when she came through
  "+ Log a shift"** — per-diem-priya · the FAB opens TODAY's sheet from scrollTop 0, so after a
  remove + save the toast says *"Tap the day again to undo"* and today's cell is at **y1003.4 at 390
  (339px below the fold, `elementFromPoint` → `DIV.card`)** and **y1042 at 320 (474px below)**,
  needing **671px / 758px** of scrolling — the recovery survives, "right there to tap" does not ·
  V2/C5/E2 = 5 · added 2026-12-27 (blind eval of §100, measured end to end). §100 closed the
  calendar door (0% overlap in 7 placements × 2 widths) and deliberately left this one, and the
  reason is still good: the dose is a page scroll under a finger that has just left the primary
  button, which is §98's measured hazard one surface over. Note before building: the honest variants
  are a scroll that is SAFE (nothing live lands where her finger just was — §98's shield is in the
  sheet, not the page) or a sentence that does not promise a tap it cannot place. Do not reach for
  a control in the toast: `.toast` is `pointer-events:none` and §89 rows Q and R are what hold that.

## Shipped / dropped (newest first, max 30 lines)
- [x] _(2026-12-30 SHIPPED as §106: **the paycheck card's two controls are readable** — ask
  `none`, veteran-charge-val, predicted **5**, scored **SCORE**.
  **bet**: "On that dark card I could finally read 'See the full breakdown' — it used to be dimmer
  than the labels around it, and it's the thing I tap right after the number." Predicted eval
  **5**, and the reason for a 5 rather than a 7 is stated up front: 4.48 → 5.15:1 is 0.67 of a
  ratio on 12.5px text, which a sighted user does not perceive in isolation, so the payoff is real
  and small. §102 predicted 6 and scored 4 for a change a sighted user could not see at all; §105
  scored 7 for an imperceptible one, but there the eval could measure a thumb grid going 4/15 →
  15/15, and there is no equivalent number here. The pool headline reproduced
  EXACTLY off real screenshot pixels (4.48:1, ink and ground byte-identical to the declared
  values), and re-driving it found the finding the 0.02 was hiding: walking every text-bearing leaf
  in `.hero` put the two things she can TAP at **4.48:1** against a faintest LABEL of **5.15:1**,
  the figure at 7.23 and the chips at 7.81 — the only two controls on the card were **the faintest
  text on it**. Dose: `#9A9DAB`, the app's one ink for quiet text on a `--hero` ground, already at
  five label sites, so it REMOVES a one-off rather than adding a token. Two of the seven breaks
  disproved comments of my own — dimming the labels reds B as well as C, and lightening `--hero` is
  **backwards** (2.88:1, because the ink is light on dark) — and the FLOOR was measured from both
  sides, with A/A2/B/C/E all green on a card that paints no links at all. Full record in CLAUDE.md
  §106.)_
- [x] _(2026-12-29b SHIPPED as §105: the two hero links take the tap her thumb lands on — scored 7 vs 7. Full record in CLAUDE.md §105.)_
- [x] _(2026-12-29 SHIPPED as §104: the pager takes the tap her thumb lands on — scored 7 vs 6. Full record in CLAUDE.md §104.)_
- [x] _(2026-12-28b SHIPPED as §103: FICA is spelled out where it is printed — scored 7 vs 7. Full record in CLAUDE.md §103.)_
- [x] _(2026-12-28 SHIPPED as §102: the way back lands her somewhere — scored 4 vs 7. Full record in CLAUDE.md §102.)_
- [x] _(2026-12-27b SHIPPED as §101: year view names the examples on its month rows and each view says whether its figures are gross or take — scored 6 vs 7. Full record in CLAUDE.md §101.)_
