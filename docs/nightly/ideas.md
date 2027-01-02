# Enhancement ideas

The nightly loop's pool (see `playbook.md` step 2). **At most 12 open ideas**, enforced by
`scripts/nightly_check.mjs`. When the pool is full, a new idea has to beat the weakest one, which
is then dropped with a reason. Score = V × C ÷ E (V value 1–5, C confidence 1–5, E effort 1–3).
Once picked, an idea carries its **bet**: the sentence she would say after using it, plus a
predicted eval score.

Format: `- [ ] **title** — persona · hypothesis · V/C/E = score · added YYYY-MM-DD`

## Open

- [ ] **The breakdown does not contain the figure she tapped to reach it** — veteran-charge-val ·
  §110's blind eval, which opened "Your paycheck math" from the `Taxes & deductions –$191` pill and
  then measured what is in it: the phrase `Taxes & deductions` appears **nowhere** in the sheet and
  neither does the figure (`modal contains "191" = false`). There is no reconciling subtotal — the
  three rows it does show (`Federal income tax –$104`, `FICA –$66`, `State tax –$22`) sum to
  **$192** against a pill reading **–$191**, and across 16 seeds (base $48–$74 × 8h/12h) **7 of 16
  disagree by $1, in both directions** · V4/C5/E3 = 6.7 · added 2027-01-01. Its own sentence is the
  item: *"the first thing I do with an itemisation is add it."* **PRE-EXISTING and verified** —
  `HEAD~1`'s pill reads the identical `–$191` and its breakdown the identical rows — but §110 is
  what made it reachable in one gesture and explicitly paired the two by an aria-label, so the
  discrepancy moved from a memory test to a tap. **Almost certainly NOT a nightly**: the $1 is
  per-row rounding inside `computeNet`, and a subtotal line is a new displayed dollar figure, so
  both halves are Invariant 3's dedicated session. Note when it is built: the hero's own pill is
  rounded ONCE from gross − net (the 2026-10-03 fix, `council #2 / wage-math-00`) while the
  breakdown rounds each row, so the honest dose is probably to make the sheet's rows and its
  subtotal round the same way rather than to add a line on top of the current arithmetic.

- [ ] **The calendar's two NON-TEXT families are fainter still, and both were deliberately left** —
  veteran-charge-val · measured by §107's own family sweep (every text-bearing leaf on the first
  screen, both widths, 1,195 of them): `.cell .plus` — the `+` affordance in every empty day cell —
  is `#cfccc2` and renders at **1.50:1**, the faintest thing in the whole app, across **487
  instances**, and the three legend glyphs measure **2.25:1 (★), 3.04:1 (✦) and 4.48:1 (☀)** ·
  **V3/C5/E2 = 7.5** (was V2/C5/E2 = 5; re-scored 2026-12-30b on the blind eval's argument below) ·
  added 2026-12-30b.
  **§107 filed these rather than sweeping them in, and the reasoning is what to argue with, not the
  figures.** Neither family is a string that carries information: the `+` sits inside a cell whose
  own day number (`--ink`, 16.98:1) and aria-label already say everything, and the glyphs are
  colour-coded **by shift type**, so their ink IS the coding and a uniform darkening would delete
  the distinction it exists to carry. WCAG 1.4.3 exempts incidental and decorative text, so the
  honest reading is that these are a different class from a column key and a sentence.
  Two notes before taking it. (a) Darkening 487 glyphs changes the whole grid's **texture**, which
  is a design change and not a legibility one — price what the grid looks like with a 4.5:1 `+` in
  every empty cell before claiming it is one declaration. (b) The glyphs' real dose is probably
  **not** ink at all: a shape or a weight carries shift type without touching the hue, and §73's
  three honest fade states are the precedent for changing a glyph's treatment rather than its
  colour. If the answer is "leave both", say so in the pool with that reasoning so the next run
  disagrees with an argument instead of re-measuring 1.50:1 for a third time.
  **2026-12-30b: §107's own blind eval DID disagree, and its argument is better than mine — this is
  now its stated WISHED and the score goes up.** The glyph in a day cell is not decoration: it is
  **the only sighted channel that says what kind of shift a day holds**, since the cell otherwise
  shows a date and a dollar figure and nothing about the type. Measured independently by that eval
  on a seeded December, in the CELL rather than the legend: `★` Holiday **2.27:1 at 9.5px**
  ("effectively invisible"), `✦` Bonus **3.05:1**, `☀` Weekend day **4.53:1**, `☾` Night fine at
  6.66–10.34:1. For a **weekend-rotation charge nurse** — the one persona this app was built for —
  the mark that says *this Saturday is a weekend-day shift* sits at 4.53:1 and 9.5px. So "their ink
  IS the coding" is true and is not a reason to leave them at 2.27:1: hue can carry the type while
  luminance carries the legibility, which is a two-variable dose and the reason this is E2 and not
  E1. Re-scored **V3/C5/E2 = 7.5** on that reading. The `+` half of this item keeps its original
  reasoning and its 1.50:1.

  **2026-12-31b: the GLYPH half SHIPPED as §109, and the family was bigger than either read of it.**
  Re-measured before anything was written, keyed on each cell's own DATE rather than on the glyph
  character — which is what both earlier reads got wrong, because ☀ serves base AND weekend-day and
  ☾ serves night AND weekend-eve, so a read keyed on the character reports four types as two. A
  glyph is drawn for **six** shift types and **four** were under AA: holiday 2.27, bonus-incentive
  3.07, **base 3.14 — Day (regular), named by nobody and the commonest mark on the grid** — and
  weekend-day 4.53 in the cell but **4.48 in the legend**, whose card is a hair off-white. The dose
  removes a MISUSE rather than adding a token: `--clay`, `--wheat` and `--money` are FILL tokens and
  each already has an `-ink` sibling declared beside it for text on cream (`.cell .amt` has read
  `--money-ink` all along, two nodes from the glyph), so each failing glyph takes its token's ink and
  `base`'s orphan hex takes `--muted` (§107's own dose). Hue drift 5.0 / 0.0 / 1.1 / 0.1 degrees,
  which is what "hue carries the type, luminance carries the legibility" means as a measurement.
  **One row failed a correct build and took a decision with it**: `weekend-day` first took
  `--clay-press` because "inside each shared-glyph pair the day type stays lighter than the night
  type", and that names the DAY/NIGHT pairs, which do not share a character at all — luminance
  separates nothing inside the real pairs (base vs weekend-day measure 1.07 against each other at
  `--clay-press` and 1.73 at `--clay-ink`), so all four are uniformly the `-ink` sibling now.
  **bet**: "I can see at a glance which days are which kind of shift now — the holiday star and the
  plain-day sun used to be ghosts on that grid." Ask `none`. Predicted eval **6**.
  **The `+` half of this item is NOT closed and keeps its reasoning**, re-measured on its own real
  ground at **1.54:1 across 481 instances**: it is a different declaration with a different argument
  (it says *nothing here*, where a glyph says *what*), its cell already carries a 16.98:1 day number
  and an aria-label reading ", no shifts", and darkening 481 marks changes the grid's whole texture,
  which is a design change and not a legibility one.
  **Scored 5 against a predicted 6, and the eval FAILED the bet — rightly, on the half this band
  could not reach.** It confirmed every contrast figure off real screenshot pixels (3 of 6 under AA
  → 6 of 6 clear) and a zero-regression diff of 3,973 element rows, then said the sentence's first
  clause is still false: *"at the size these marks actually render it is close to imperceptible, it
  answers 'is there a mark' rather than 'which mark'."* Two findings were FIXED the same night
  (CLAUDE.md §109): the bonus glyph had become byte-identical to `.cell .amt` (ΔE 0.0 — the
  derivation rule's one blind spot, since `--money-ink` is already in that cell), and `--clay-ink`
  cost the ☀ pair 9 points of ΔE where `--clay-press` costs 0.9.
  **What is left is the eval's own wish and it is now this item's headline**: SIX shift types are
  drawn with THREE characters (☀ = base + weekend-day, ☾ = night + weekend-eve), so hue is asked
  to carry half the meaning at 9.5px, and the legend has **5 rows for 6 types** with no
  `Day (regular)` entry — so matching a plain-day ☀ against the legend reads "Weekend day", which
  is wrong, and is PRE-EXISTING on `HEAD~1`. The dose is a distinct shape (or filled-vs-outline on
  the shared pair) per type plus the missing legend row · **V3/C5/E2 = 7.5** · re-scored
  2026-12-31b. Note before building: §109 row J already pins that no two inks in one cell may be
  perceptually the same, and a shape change has to keep that true while the 44px-target and
  zero-height rules this loop keeps re-learning still apply to a glyph inside a fixed grid cell.

  **2027-01-01b: the LEGEND half SHIPPED as section 111, and re-driving it first corrected this
  item's own headline in three places.** (a) It is **four** characters, not three — ★ and ✦ are
  their own, and with the `●` fallback the grid can paint **five**. (b) The defect is a **WRONG
  answer, not a missing one**, which is why it outranked the shape half: `base` is Day (regular),
  the commonest mark on the grid, and the key's only ☀ row was `weekend-day`. (c) **Three** of the
  types the grid can draw had no row, not one: `weekday-eve` (switchable on in Settings) and every
  `custom-*` differential paint the unnamed `●`. Two further findings this item had not recorded:
  the key's labels were **literals**, so renaming `night` to "Nights (7p-7a)" reached the chip and
  the cell and never the key — and `bonus-incentive` read "Bonus" against its own stored name
  "Bonus incentive", which needs no rename to be wrong; and the cell's **aria-label names no type
  at all** (`"Sat Jan 02 2027, 1 shift, about $579 take-home"`), so section 109's note that a screen
  reader reaches the cell's own label is true of the count and the money and **false of the type**.
  The dose derives the key from the same expression the SHIFT TYPE chips read, union the types her
  saved shifts use — that union is load-bearing, because `active:false` means "don't offer me this"
  and she can switch Holiday off while ★ is still painted. Cost **zero at 390** (six rows, same two
  lines) and **+27px at 320**, ~1110px below the fold.
  **bet**: "I matched the plain sun on an ordinary day against the key and it finally says Day
  (regular) — the only sun down there used to be Weekend day, so I'd been reading my own everyday
  shifts as weekend ones." Ask `none`. Predicted eval **6**, because the family's last two doses
  scored 6 and 5 and nothing here changes the ~1.6mm mark section 109's eval called
  near-imperceptible: naming a mark she still struggles to tell apart helps, and only once she
  consults the key.
  **Scored 7 against a predicted 6 — beating the prediction — and the eval corrected the framing
  and found one new thing, both handled the same night.** Clauses 1 and 2 PASS (base cell
  `☀ rgb(107,102,92)` against key row 1 `☀ rgb(107,102,92) Day (regular)`, and HEAD~1's key holding
  exactly one ☀, rust, labelled Weekend day, in all five states it drove). **Clause 3 FAILED as
  stated and the correction is the useful part**: the two suns were never the same colour — grey
  hue 89.5 against rust hue 41.8, **ΔE76 39.5** — and tapping the day has always read
  `Day (regular)` on both builds, so the old key was **SILENT** about her everyday mark rather than
  **WRONG** about it. "I'd been reading them as weekend ones" over-claims a mis-read the colour
  already ruled out; the honest sentence is "the key had no answer for my commonest mark". Fixed in
  `index.html`, `tests/smoke.mjs` §111 and CLAUDE.md the same night rather than left standing.
  It also verified the rest does more than the bet claimed (honours a rename, drops a switched-off
  type, names a custom one, zero first-screen cost, no figure moved) and scored 7 because the
  payoff sits on a key **353px below the fold at 390 and 542px at 320** — at 320 the grid and the
  key cannot be on screen together, which is pre-existing and is the one thing that caps this item.

  **2027-01-02: the SHAPE half SHIPPED as section 112, and re-driving it corrected this item's own
  headline for the third run running.** Measured at both widths before anything was written, keyed
  on each cell's own DATE: the grid draws **NINE** types with **FOUR** characters, and the real
  defect was not the sun/moon pairs at all — it was the `●` family, a **THREE-WAY** collision
  (`weekday-eve` rgb(110,102,90) plus two customs that are `● rgb(95,108,69)` **twice**). Those are
  different classes: ☀ base/weekend-day sit **ΔE 39.5** apart and ☾ night/weekend-eve **41.6**,
  where two customs were the same character in the SAME ink. The dose derives the mark from the
  type's position among the fallback family — circle / triangle / square / diamond, SILHOUETTES
  rather than filled-vs-outline, because ☀-vs-☼ is the ~1.6mm discrimination section 109's eval
  called near-imperceptible and scored 5. `weekday-eve` sorts first, so it KEEPS today's ● and a
  nurse with no customs sees nothing change. **The sun/moon sharing is now a PINNED DECISION rather
  than an open defect** (§112 row J: they must still share a character and stay above §109 row J's
  ΔE floor of 20), because ☀/☾ carry day-vs-night across the weekday/weekend pairs on purpose —
  break 3 is the over-reach that gives all nine a unique character, and its figures are the
  argument: ΔE is UNCHANGED and only the sharing flips, so nothing grading colour could see it.
  **And the half nothing had dosed shipped with it**: the cell's own aria-label named **no type at
  all**, for any of the nine, at both widths — so a screen reader had no answer about *what kind*
  from the grid at any depth, and that closes the ΔE 0.0 case outright for that channel, because
  her two names differ where her two inks do not. ZERO cost, measured in a worktree.
  **bet**: "Two of my own differentials used to be the same dot in the same green on the calendar
  and in the key — now one's a triangle and one's a square, and the day itself tells me which."
  Ask `none`. Predicted eval **6**, because a nurse with no custom differentials sees nothing
  change at all and the rest of the payoff is a channel a pointer user never meets — which is
  exactly the shape §102 predicted 6 for and scored 4.

  **What stays OPEN is the `+` family and two residues, and the score drops on that measurement
  rather than to move a pick** — the mark-collision headline this item has carried since 2026-12-31b
  is CLOSED (§112 rows A and A2, in the cell and in the key, at both widths).
  (a) The **`+` half**, unchanged and keeping its original reasoning, re-measured 2026-12-31b on its
  own real ground at **1.54:1 across 481 instances**: a different declaration with a different
  argument (it says *nothing here*, where a glyph says *what*), its cell already carries a 16.98:1
  day number and an aria-label reading ", no shifts", and darkening 481 marks changes the grid's
  whole texture — a design change, not a legibility one. If the answer is "leave it", say so here
  with that reasoning rather than measuring 1.54:1 for a fourth time.
  (b) **The colour-less default is hard line 4's territory and is the real blocker on the rest.** A
  blob carrying no `color` at all falls back to `applyData`'s default `#9A9082` — the orphan hex
  §109 replaced on `base` at 3.14:1, and whose entry wrongly claims it appears nowhere in the file
  (it survives at thirteen sites, two of them glyph ink). That default writes to her persisted
  differential, so it needs a migration branch and a unit test, not a render tweak.
  (c) **Past four customs the fallback set WRAPS**, which §112 states rather than hides: a fifth
  custom draws `●` again, colliding with `weekday-eve`. Both are still NAMED in the key and in the
  cell's own label, so it is ambiguity about *which mark* and never about *which types exist* —
  worth a fifth character only if a real nurse turns up with five custom differentials, which none
  has · **V2/C5/E2 = 5** (was V3/C5/E2 = 7.5; re-scored 2027-01-02, because what is left is one
  deliberately-declined declaration, one hard-line-4 migration and a state nobody is in) ·
  re-stated 2027-01-02.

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
  **2026-12-30b: §107 moved two of this family's members and did NOT finish them, which is the
  sharpest evidence yet that the sheet's own alpha is what has to change.** Its blind eval read the
  two glass `.disclaimer` renders off real screenshot pixels, before and after: the breakdown
  modal's *"Estimates for planning. Always verify against your real paystub."* went **1.82 →
  4.16:1** and the feedback sheet's *"Please don't include passwords or sensitive personal info."*
  went **1.93 → 4.42:1** — so the darkest body ink this app owns (`--muted`, which clears AA
  comfortably at 5.65:1 on an opaque card) still lands UNDER the floor on glass. An ink alone
  cannot close this family; the dose is the sheet's background alpha or an opaque strip behind the
  text, and that is a change every one of the ~30 geometry rows across §67–§106 sits on top of.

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
- [x] _(2027-01-01 SHIPPED as §110: **the paycheck card's three figures are controls** — ask
  `none`, veteran-charge-val, predicted **7**, scored **7** — an exact prediction. 0 of 3 pills
  tapped before, 3 of 3 after, at both widths; §104's `::after` expander, zero cost to the band.
  Its eval confirmed every clause but called the middle one a PARTIAL: the sheet it opens does not
  contain the figure she tapped, which is now the pool item above. Two same-night fixes from it —
  row B measured the DECLARED box where §105 row A measures what the link ANSWERS for (at 320 the
  top pill owns 38 of its 44px, yielding 6px to the pill below, which opens the same card), and
  this band's own "zero layout cost" line was true of the band and false of the card, which grew
  8px for the seam guard.)_
- [x] _(2026-12-31 SHIPPED as §108: **the paycheck card's two controls look like controls** — ask
  `none`, veteran-charge-val, predicted **7**, scored **7** — an exact prediction. **bet**: "I can
  tell at a glance which line on that card I can tap — the breakdown link reads as a link now, not
  as another label." Clause 2 PASS, measured off a pixel diff against `HEAD~1` at both widths: a
  **1.0px** rule in two runs of exactly the two TEXT widths (144.3 and 41.7, not the 160.3/57.52
  padded bands), so it sits under the words and not across the tap band, at 5.15:1, with the whole
  diff being those three device rows. Clause 1 PASS among the card's eleven text leaves — the two
  underlined ones are the two tappable ones, no false positives — and FAIL of the card, which is the
  finding now at the head of this pool. Zero layout cost confirmed independently on the eval's own
  seed (docH 1921/1955 byte-identical), the 44px band 9/9, both controls open what they name 4/4.)_
- [x] _(2026-12-30b SHIPPED as §107: the calendar's weekday key and its estimates line are readable — scored 6 vs 6, an exact prediction; clause 1 PASS at both widths, clause 2 FAIL. The item named the sentence and the family sweep it demanded found the headline: `#A8A498` was an orphan hex at two declaration sites and the other was `.dow div`, 112 aria-hidden instances at 2.49:1. Full record in CLAUDE.md §107.)_
- [x] _(2026-12-30 DROPPED, weakest in a full pool: **the footer is 39% of a 320 screen** (3.3) — six doses priced and closed with figures (12-22b, 12-26b, 12-27b), §97 served its actual victim, and what is left is a sheet restructure on a trigger measured down to "320 + a weekend day + 3+ shifts on one day". A dedicated session by the 12-14 rule; dropped from the pool, not from the problem.)_
- [x] _(2026-12-30 SHIPPED as §106: the paycheck card's two controls are readable — scored 6 vs 5. Full record in CLAUDE.md §106.)_
- [x] _(2026-12-29b SHIPPED as §105: the two hero links take the tap her thumb lands on — scored 7 vs 7. Full record in CLAUDE.md §105.)_
- [x] _(2026-12-29 SHIPPED as §104: the pager takes the tap her thumb lands on — scored 7 vs 6. Full record in CLAUDE.md §104.)_
- [x] _(2026-12-28b SHIPPED as §103: FICA is spelled out where it is printed — scored 7 vs 7. Full record in CLAUDE.md §103.)_
- [x] _(2026-12-28 SHIPPED as §102: the way back lands her somewhere — scored 4 vs 7. Full record in CLAUDE.md §102.)_
- [x] _(2026-12-27b SHIPPED as §101: year view names the examples on its month rows and each view says whether its figures are gross or take — scored 6 vs 7. Full record in CLAUDE.md §101.)_
