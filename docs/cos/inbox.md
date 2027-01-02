# Inbox

Where an idea or off-plan work lands until the chief of staff gives it an outcome: **attach** (to a
thread), **park** (one line, why), or **swap** (proposed to Pat as a thread replacement). One line
each. Format: `- YYYY-MM-DD · source · what · → outcome`. Source is `session <title>`, `commit <sha>`,
`pat`, or a seat name. An item with no outcome after 7 days is listed in the brief.

## Open

- 2027-01-02 · nightly · **Two of her own custom differentials were one mark in one ink on the
  calendar and in the key (ΔE 0.0), and the cell's own label named no shift type at all — for any of
  the nine types the grid can draw.** §112 derives a distinct mark per type from its position among
  the fallback family (● ▲ ■ ◆, silhouettes rather than filled-vs-outline) and names the type in the
  cell's aria-label from `d.name`, the same binding the key and the SHIFT TYPE chips read. Zero
  cost, display only, LIVE at `f0f179a`. Blind eval 7 against a predicted 6. **No decision needed.**
  Logged because two residues are design questions a seat may care about: the marks are POSITIONAL,
  so deleting a custom silently reshuffles the others' marks across her whole calendar (the
  identity-bound alternative collides ~1/3 of the time from creation, so the trade is recorded in
  CLAUDE.md §112 with figures rather than fixed), and the set WRAPS at five customs. → open

- 2027-01-01b · nightly · **The calendar key was a hardcoded list of five while the grid could draw
  eight marks, so the commonest one — Day (regular) — had no row and the only row with its character
  named a different type.** §111 derives the key from the same expression the SHIFT TYPE chips read,
  union the types her saved shifts use, labelled with her own differential names (which also ends a
  rename reaching the chip and the cell but never the key). Zero cost at 390, +27px at 320, display
  only. **No decision needed.** Logged because the residue is a design question a seat may care
  about: `addDiff` gives every custom differential the same colour and there is no glyph for them,
  so two custom types are one mark in one ink (ΔE 0.0) — the key now names both but cannot tell them
  apart, and the only fix is a distinct mark per shift type, which touches the palette.

- 2027-01-01 · nightly · **The suite's own fixtures expired at the year turn, and the deploy
  branch's CI was silently red all morning.** Nine calendar keys pinned to September 2026 across
  §§72/73/74/81/84/85 left the grid's moving window (it renders today−3mo..+12mo) when the month
  turned: **75 assertions red on the UNMODIFIED deploy tip** and §81 aborted the whole run on a null
  deref, so §§82-110 never ran. Nothing caught it because the expiry is triggered by the calendar,
  not by a commit — the last CI run was the night before, green. Fixed by deriving all nine from
  today in one place, plus a window guard in §72 that names the grid's extent. **No decision
  needed.** Logged because it is a standing risk class rather than a one-off: any check that runs
  only on push cannot see a time-triggered break, and this is its third instance (12-20, 12-30,
  today). Worth a seat's eye only if Pat wants CI on a daily schedule as well as on push — that is
  a workflow-file edit, which agent sessions here are blocked from making.

- 2026-12-31b · nightly · **Four of the six calendar shift-type glyphs were under AA, and the one
  nobody had named was Day (regular).** §109 took each failing glyph to the `-ink` sibling of the
  token it already was (holiday 2.27 → 5.92, bonus 3.07 → 7.94, base 3.14 → 5.71, weekend-day 4.53
  → 9.89), hue drift under 5 degrees, figures byte-identical. **No decision needed.** Logged here
  because the dose's other half writes to saved data: `migrateDiffColor` held one superseded colour
  per key, so a colour pass reached only devices still on the pre-2026-10-03 default and left every
  real device on the old ink — it is a list per key now, colour only, and a colour she picked
  herself is never touched (16 unit rows, 4 breaks). Worth a seat's eye only if Pat ever wants the
  shift palette re-tuned: that is now a two-file change (the table plus its superseded list).

- 2026-12-31 · nightly · **The loudest "press me" shapes on the paycheck card are inert, and
  tonight's blind eval is what named it.** §108 gave the card's two real controls an underline (an
  exact 7/7), and the eval then measured the other half: `Gross`, `Taxes & deductions –$191` and
  `Keep 78%` are filled 999px pills — this app's own button shape (`.btn-primary`, `.chip-sel`) —
  and a real click at each centre does nothing, 0 of 3, byte-identical on `HEAD~1`. **No decision
  needed** — it is filed in `ideas.md` at 7.5 and the loop can take it. It is logged here because
  the cheap dose (wire `Taxes & deductions` to the breakdown it itemises) turns three `<span>`s into
  controls on the FIRST SCREEN, which is a surface Pat has made calls about before, and the other
  dose is a visual restyle of that screen. → outcome pending

- 2026-12-30 · nightly · **A sibling band's fixture had silently stopped running 27 of its 51
  assertions, and only the FULL run could say so.** §99's day picker computed two Tue-Thu days from
  today and `break`ed at the month boundary, so on the last days of any month it resolved fewer than
  two and the band short-circuited to its own guard row — measured today (`["2026-12-31"]`) and
  confirmed byte-identical on the deploy tip, so it was the fixture and no build. Its five siblings
  (§§94–97, 102) all read `.cell[data-date]` off the rendered grid; §99 was the only one that did
  not. Fixed in this run's PR and negative-tested from both sides. **No decision needed** — it is
  logged because it is the second fixture-expiry class in ten days (the 12-20 one was a pinned date,
  this one a computed date) and a third would argue for a sweep of every date-dependent fixture in
  the suite rather than one more point fix. → outcome pending

- 2026-12-29b · nightly · **Two canary acceptance lines have been graded PASS on something weaker
  than they say, and only Pat can change them** (the loop may not edit `docs/personas/`).
  (a) `priya-pickup-worth` line 2, *"splits base pay from differential"*, has passed five
  consecutive runs on the Add-shift sheet's **rate menu** (`Night +$10.00/hr`, `Weekend night
  +$16.50/hr`), not on the shift's own figure: for a 12h weekend-night pickup at $62 base the sheet
  prints `$942` and `$733`, and `$744` (base), `$198` (differential) and `$62/hr` appear **nowhere**
  in it — she has to know her base rate and multiply. (b) `nia-why-less` line 3, *"the deductions
  add up to the gap"*, is **false in 33.6% of cases** by $1 (1,846 of 5,501 gross values modelled on
  the default tax setup; 2 of 5 seen in the browser), because `fmt` rounds each printed line
  independently. Both are long-standing and both are **wage core** to fix in the app (a dollar split
  is `shiftGross` by component; the $1 is `roundCents` across three lines), so the honest options are
  to sharpen the acceptance strings or to accept the lines as aspirational and let the canary keep
  reporting the gap. Needs Pat: he owns the exam.

- 2026-12-29 · nightly · **The pool's top score was partly an artefact of its own instrument, which
  re-driving it before building is what found.** The pager item (7.5) reported the pay-period arrows
  as `22.1 x 24 px` against the 44px floor, read off `getBoundingClientRect` — but
  `.period button::after{inset:-10px}` has always been there, so that figure is the border box and
  not the target. Measured by `elementFromPoint` at both widths: the real band is **42.13x44 at 390**,
  which MEETS the floor, and **39.16x44 at 320**, which does not — the gap is real, **320-only** and
  on the **x axis only**, 4.84px rather than 22. Shipped: that expander's one number, `-10px → -14px`,
  giving **50.13x52 / 47.16x52** at **zero layout cost** (pill, date label and docH byte-identical).
  14 is derived — exactly the gap to the pager pill's own edge, so it is the largest band that cannot
  reach anything outside the pager; at `-60px` it reaches the **avatar**, which CLAUDE.md says must
  never be unreachable. **Nothing for Pat to decide**: display only, one CSS value, extracted core
  byte-identical, smoke 2023 → 2040/0. Stated rather than hidden: the arrow GLYPH is unchanged, so
  this is invisible until a tap that used to miss lands — a visibly bigger arrow is a font-size
  change on a row whose label already wraps at 320, and stays in `ideas.md`. → needs outcome

- 2026-12-28 · nightly · **The pool's top score was a STALE HEADLINE, and the blind eval overturned
  the build's own premise — both are process findings worth more than tonight's feature.** The
  start-time item (7.5) claims STARTS is *"the first control below the readable window"*; re-driven,
  it sits at rel 586/618.5 and the first control below the window is **`Charge` at 25% drawn**,
  because §97's reorder moved BONUS down two nights ago and nothing re-read the sentence. Re-scored
  to 5, and both stale headers in the pool were carried up to their current scores, since a picker
  reads headers. Shipped instead: **an undo now lands her somewhere** — focus went to `BODY` in a
  1,303px column, and the restore was announced nowhere. **The eval scored it 4 against a predicted
  6 and FAILED the bet**, measuring the focus move as invisible to a sighted user and the half of
  the sentence that was true as already true the night before; both halves were fixed the same night
  (a 1.1s mark on the restored row, and a minimum nudge when the pill is clipped — the row had been
  coming back 20px hidden). **Nothing for Pat to decide**: display only, extracted core
  byte-identical, smoke 1992/0. Filed rather than fixed: the breakdown's three deduction rows do not
  always sum to the gap they explain (off by $1 on one of seven seeds, independent whole-dollar
  rounding) and nothing splits base pay from the differential in dollars — both Invariant 3, both in
  `BACKLOG.md`; the FICA acronym is never expanded, which IS nightly-safe and is now the pool's top
  score at 10. → park: no decision needed.
- 2026-12-27b · nightly · **The three top-scored pool items are one complaint, and tonight closed
  its LAST named dimension with figures — so the night's build came from the next tier and the
  closure is the other output.** Both 7.5 items end on *"what is left is the chip grid's own height
  or the footer"*, and the grid had never been measured: at 390 the SHIFT TYPE block has NO slack
  (every chip already at the 44px target floor) and at 320 the whole name-wrap is worth 32.6px
  against the 128px the BONUS chips need before they even start. With OVERTIME's 84px refused on
  12-26b and the footer's 60px on 12-22b, six doses are priced and closed; both items were re-scored
  off the measurement (E2→E3, plus V3→V2 on the footer) and what remains is a sheet restructure.
  Shipped instead: **year view now says what it is showing** — the month rows name the example
  shifts (§73's three honest states, words being the only channel on a view with no glyphs) and the
  three legends that decode a cell fade, plus the hint that said *Day amounts* over MONTH totals,
  stand down there. **Nothing for Pat to decide**: display only, a count of rows, extracted core
  byte-identical, and the page got shorter. Filed rather than fixed: the FAB owns the right ~40% of
  whichever year row sits at its height, chevron included (`BACKLOG.md`, the FAB P1's sixth
  confirmation, PRE-EXISTING). → park: no decision needed.

- 2026-12-25b · nightly · **The sixth dose on one complaint, and the first that reached every
  state — plus a hazard it made worse, filed rather than patched.** The HOURS chips had NEVER been
  drawn at the opening scroll on a 320px phone, in either mode (0% drawn, the tap landing on
  `sheet`), so they now sit FIRST in the form, above SHIFT TYPE: 100% drawn and taking their own tap
  in all seven driven states. The cheaper dose was refused as a measured row rather than as an
  argument (OVERTIME's 84px closes two states and leaves three at 0%). What it costs is SHIFT TYPE's
  last chip row at 320, and in the one state where it costs more the footer is already offering that
  chip with one tap. **Nothing for Pat to decide**: display and order only, one block moved, no
  expression changed, extracted core byte-identical. The eval's own finding — a 120ms double tap on
  `Edit` landing on a live control, which the deploy tip does in the same three of six cells, so the
  hazard is §96's scroll and only the magnitude is this build's ($9 → $1,347 of gross) — is
  `BACKLOG.md` → P2 and the pool's new 6.7, because the fix is a new mechanism and not a tail-end
  patch. → park: no decision needed.
  *(Both of tonight's commits carry `Thread: personas` and should have carried `Thread: none` —
  the day sheet's layout is not the beyond-nurses thread. The first was already merged when I
  noticed; this line is the correction the hook asks for.)*

- 2026-12-25 · nightly · **The dose fixed the complaint and CREATED a hazard, and the useful work
  was measuring the hazard against the build without it.** Tapping `Edit` moved nothing —
  `scrollTop` 0 before and after at every width, with the HOURS chips 92-262px past the port — so
  the editor now scrolls the edited row to the top of the sheet's scrollport. That pulls 97px of
  content up under the finger that asked for it, and a real second tap at the exact pixel landed on
  the NEXT row's `Edit` in three of four states, silently moving the form onto the other shift on
  that day. Verified inert on the previous build, so it was new, and closed with §72b's own gate
  (no row offers `Edit` while a row is being corrected). **Nothing for Pat to decide**: display and
  flow only, no figure moves, extracted core byte-identical. → park: no decision needed.

- 2026-12-24b · nightly · **The P1 the previous run filed was taken, and re-driving it before
  building corrected the filing in two ways.** The undo line held a CONSTANT (40px, the slot a
  ONE-LINE row leaves) where §90 claimed it held the removed row's slot, so a thumb that drifted
  6px on `Remove` could empty the day. Name length was filed as the trigger and is not the floor of
  it — at 320 a **Saturday on the app's own defaults** wraps the row to 69px and moved every
  survivor 24px with nothing renamed — and it is not monotone, so a dose tuned to one fixture would
  have been a fixture. `remove` now reads the row's own slot off the DOM and hands it in, floored
  at the 40 the CSS already declared. **Nothing for Pat to decide**: display-only, no figure moves,
  and the three rows that pinned the 40 were re-based to the measured slot rather than deleted.
  → park: no decision needed.

- 2026-12-24 · nightly · **The pool's mechanical top score was a SUBSET of a higher-value item,
  and pricing the bigger one first is what made the cheap one shippable.** V×C÷E ranks a cheap
  subset above the superset that would close both, so the superset was driven first and an
  EXISTING assertion (§93 row G) refused its dose in minutes — a measurement that cost nothing and
  saved a night. The subset then cost one declaration: the undo pill is 57x44 again rather than
  44.9x44, legal because of §93's paint order and not its own width (eval **8** against a predicted
  **5**, the loop's largest overshoot; the prediction was the honest one). **For Pat only as a
  priority call, nothing to decide today**: the eval found a PRE-EXISTING P1 verified
  byte-identical on the deploy tip — with a differential named 44 characters the undo line no
  longer holds the removed row's slot, the survivor's `Remove` slides up 52px, and a 120ms double
  tap with 6px of drift removes BOTH shifts. Recoverable (two Undo pills, and the X restores) and
  announced, filed with its figures rather than patched at the end of a run because it is her saved
  shifts. → park: no decision needed today.
- 2026-12-23b · nightly · **The fix was the variant the previous build had declined, and the
  refusal's reason was right about a different mechanism than the one available.** §92 refused
  "put the control first" because the undo row is `role="status"` and a screen reader would hear
  the offer before hearing what happened — true of DOM order, and `order:-1` is PAINT order, so
  the refusal never covered the dose that was on the table (eval 6 vs predicted 7; `Undo` now at
  x18 in all four states, `xCross` 18.6 → 0 at 320, the fill no longer clipping the sentence).
  The measurement lesson is this loop's own rule read back at it: §92's overshoot row swept one x
  down the pill's CENTRE and passed, while a real click 12px below its RIGHT edge hit
  `danger-link`. **For Pat only as a priority call, nothing to decide today**: the eval found a
  PRE-EXISTING P2 in §90's restore path — undoing two removals with the top pill first transposes
  her two rows and the transposition persists (display-only, no figure moves, no shift lost) — and
  it is filed rather than patched because it is the restore path for saved shifts. It also said,
  for the fourth time in six nights, that what she actually wants is to know which pickup pays
  most, which is Invariant 3's session and not the nightly's. → park: no decision needed today.
- 2026-12-23 · nightly · **A dose that made a control bigger moved its centre into the destructive
  column, and only a real gesture saw it.** §92 gave the undo control a visible boundary (eval 8
  vs predicted 7, the affordance half of a pool item closed). The pill is 8px wider than the bare
  word, which pushed its centre from x 228 to x 236 at 320 — past the surviving row's `Remove`
  column at 233.6 — so a real click 12px below the RECOVERY control emptied the day, where the
  same overshoot on the deploy tip opened the editor. Dosed back to 5px of padding (centre 230,
  3.6px clear) and pinned by §92 row H, with the previous build measured as the control. **The
  residue is for Pat only as a priority call**: the pill's right portion still overlaps that
  column and a long differential name makes its fill clip the sentence by 6px, and the two
  structural doses are refused on measurements (§87 row D / §89 row E forbid shrinking `Remove`;
  the slot-hold §90/§91 pin forbids more space below). The pool item is re-scored to **10** and
  promoted from muscle memory to safety — it is now the top of the pool, so the next run takes it
  unless Pat says otherwise. → park: no decision needed today.

- 2026-12-22 · session Persona feedback for the BadgeBudget nightly · Pat-approved draft PR: the
  blind eval grades against persona asks with pass/fail acceptance, plus 8 canaries; the playbook's
  Fixed section and its pinned hash change together, and the loop may not edit `docs/personas/`.
  Waits for Pat's merge. → no outcome yet

- 2026-12-22b · nightly · **Closing the day sheet was the one gesture that deleted a shift for
  good, and §90 had just taught that removals are recoverable.** Measured at both widths and for
  both gestures before anything was written: mid-sheet the blob still held the row with
  `icsIgnored:{}` and the undo line was on screen, and then the X *and* a scrim tap each wrote
  `shifts:{}` **and** the feed's uid into `icsIgnored` — so NurseGrid stops tracking that shift —
  under `✓ Shift removed.` with zero buttons. Its only recorded reason was its own age. The fix is
  §72's ruling applied rather than re-derived: a pending EDIT has been discarded on dismiss since
  that build, and both of its reasons now hold for a removal. A close banks what she ADDED and
  drops what she CHANGED, and it is never silent either way. **The top-scored pool item (the 320
  footer, 7.5) was passed over on a measurement**: the HOURS chips are 0% drawn there and the gap
  is 92–161px against a 60px dose that §80 already measured as a hazard. **Eval 7 against a
  predicted 7 — exact — and it falsified a claim §90 had recorded here**: the undo line's
  slot-hold is byte-identical only while the row fits one line; rename a differential and the
  survivor's `Remove` slides up 44–45px. No live hazard, so the over-claim was corrected rather
  than the code. §91, 15 assertions, 10 breaks, 4 CONTROLS; §89's row M inverted, not deleted.
  **Nothing for Pat to decide** — display/flow only, extracted core byte-identical, and the change
  only ever writes more of her rows. Two eval findings filed: the `Save changes` path is still
  unrecoverable, and `Undo` does not look like a control. → no outcome yet

- 2026-12-22 · nightly · **A removed shift now has a way back, and the first build of it re-created
  the hazard it was fixing.** §89 left the `Edit`/`Remove` seam at 2px, and what no separation can
  reach is overshooting `Remove`'s own 57x44 box — so the question became what the mis-tap costs:
  the row vanished with no status node, no toast and no undo control anywhere, and the exit wrote
  `shifts:{}` **and** the feed's uid into `icsIgnored`. The dose came from a measurement rather
  than from the item's own three options: `remove(id)` only filters the sheet's `list`, so nothing
  is written until she exits and a perfect recovery costs no friction on a deliberate delete (a
  confirm would tax the common case and still not undo a mis-tap). The restore returns the shift
  OBJECT, so `id`/`icsUid`/`templateId`/`jobId` survive and NurseGrid keeps tracking it. **The
  blind eval scored 7 against a predicted 7 and then found what my own seam rows could not**: I
  hoisted the undo lines to the top, which slid the surviving row's `Remove` onto the pixel just
  tapped, so a 120ms double tap deleted BOTH shifts. Fixed the same night — the line holds the
  row's whole slot (40+14 = 45+9), so neither neighbour moves a pixel — plus `role="status"`,
  since the removal was silent to a screen reader. §90, 45 assertions, 18 breaks.
  **Nothing for Pat to decide** — display only, extracted core byte-identical. Two eval findings
  filed, not fixed: the X and the scrim still commit a removal with no undo after (pre-existing,
  and this build makes it worse-shaped), and `Undo` has no fixed x to aim at. → no outcome yet

- 2026-12-21b · nightly · **A tap aimed at `Edit` on a saved shift deleted the shift, on every row,
  at both widths.** The day-sheet row is the only place in the app where two bleeding 44px controls
  sit side by side, and `Edit`/`Remove` overlapped by 6px (`gap:10` against two `-8px` margins, so
  width-independent). `Remove` paints later and won that band: of the 11 pixels between the two
  words exactly one was `Edit`'s, `Edit`'s own box was 33/41 safe, and a real tap 4px inside its
  right edge dropped the row with no toast and no undo — then relabelled the primary button
  `Save day` → `Save changes`, which persisted `shifts:{}` **and** wrote the feed's uid into
  `icsIgnored`, so NurseGrid stops tracking that shift for good. The 2026-12-19 blind eval had hit
  tested `Edit`'s centre and graded it cosmetic. One scoped declaration; the two 8px values cancel,
  so nothing visible moved and `Remove` keeps a 57x44 target (§89, 22 assertions, 8 breaks).
  **Nothing for Pat to decide** — display only, extracted core byte-identical. → no outcome yet

- 2026-12-21 · nightly · **On a day that already held a shift, the Add-a-shift sheet's primary
  button threw away whatever she had just configured, in silence.** Measured at both widths: a day
  holding one `7:00 PM · Weekend night ×12h`, tap `16h`, and the pinned card read `+$1,152 gross ·
  about +$897 take-home` over a button reading `Save day` — which closed the sheet having written
  only the original 12h row, no toast, nothing on screen saying so. A PTO-only day wrote nothing at
  all. The only control that honoured the card was the ghost "+ Add to this day", 753px (390) and
  937px (320) below the fold. The button banks it now, by APPENDING (the row she already had keeps
  its id, type, hours and start — asserted field by field), with the pristine-draft guards untouched
  so the 2026-10-15 phantom-hours shape is bit-for-bit as it was (§88, 8 new rows, 9 measured breaks,
  zero height cost). **Nothing for Pat to decide** — no wage-core expression moved, the extracted
  core byte-identical. → no outcome yet

- 2026-12-20b · nightly · **The Add-a-shift sheet's pinned money card promised an addition its own
  button refuses.** On any day already holding a shift the card read `This shift adds +$864 gross ·
  about +$673 take-home` — the blank draft, for a shift nobody logged, lower than the one she has
  ($942/$733) — directly above a button reading `Save day`, which discards that draft. Worse with
  the draft configured: it promised `+$1,152` while `Save day` still dropped it. The heading now
  reads the same `commitDraft` the button reads, so the two cannot disagree (§88, 26 assertions,
  11 breaks, zero height cost). **Nothing for Pat to decide** — display only, no figure moved, the
  extracted core byte-identical. The residue IS his call and is filed in `BACKLOG.md` → *Needs a
  dedicated session*: the sheet still never says what the day she is looking at is already worth,
  which is `statOf` and therefore Invariant 3. → no outcome yet

- 2026-12-20 · nightly · **A low tap on `Confirm` in the import stepper silently turned automatic
  calendar syncing off, at both widths, for 59 days.** The opt-out began at exactly `Confirm`'s
  bottom edge (gap 0px, its 6px of padding being hit area), so a real `mouse.click` 8px below the
  button filed `ics_autosync_pref {manual:true, src:'stepper'}` — and because that tap deliberately
  does not dismiss the sheet, `Confirm` still worked and nothing on screen contradicted her. Fixed
  with 14px of separation and 20 assertions (§87); the banner's copy of the control had the same
  0px seam and took the same fix. **Worth one minute of Pat's attention for one reason only**: the
  one real account's schedule has been frozen at `shifts:69` since 2026-10-20 with zero
  `ics_import_done` since 10-10, and a silently-off sync is one of the shapes that produces exactly
  that. It is **not** the explanation — her `events` show `ics_sync_done` on every visit including
  12-19, so automatic syncing is demonstrably still ON for her — so this is a hazard closed, not a
  mystery solved. → no outcome yet

- 2026-12-20 · nightly · §83's fixture expired at midnight and turned the suite red on a commit
  whose CI was green nine hours earlier: it pinned `payPeriodStart` to 2026-12-06 while the app
  renders the period containing TODAY. Repaired to a today-relative anchor read in the browser's
  timezone (the runner is UTC, the context is New York, so Node's "today" is tomorrow in the page
  for five hours of every night — precisely the window this loop runs in). No build was at fault
  and nothing shipped broken. → no outcome yet

- 2026-12-19b · nightly · **The one real account has now opened a 50-item import questionnaire
  three times running and walked away from it every time.** 11-15, 11-19 and 12-19 are identical in
  shape — `ics_sync_done` → `ics_sync_result {changes, nursegrid}` → `session_end` — staying **4s,
  41s and 5s**, with `shifts:69` unchanged across all three and **zero `ics_import_done` since
  2026-10-10**. The 12-19 feed carried 85 events and built `classify:51` in `cards:8`. **Pat's
  call, not mine:** this is the substitution half of the positioning (replace NurseGrid for
  schedule) failing in the field, and it has been failing for 34+ days with every check green —
  her BadgeBudget schedule is frozen while her NurseGrid one moves. Tonight shipped the cheap half
  (the first card now names the 51 entries behind the 9 questions, and one tap reaches the summary,
  which now names the pay types it would accept). Whether that is enough is unknown until she opens
  it again, which on this cadence is ~30 days away. The expensive half, if it is not, is that a
  50-item plan should probably not open as a questionnaire at all. → no outcome yet

- 2026-12-19 · nightly · **A shift she has already logged now says, at rest, that the app
  disagrees about its pay type.** The weekend offer has lived in the sheet's footer since §68 and
  structurally cannot reach a saved row — `list.length>0 && !editing` silences it on any populated
  day, and **that reason is still correct** (on such a day its tap re-types the blank draft and the
  only way to act on it stages a second shift, 24 paid hours on one Saturday). So this was the half
  that gate was never able to cover, not a bug in it. Measured before anything was written, both
  widths: a saved `Night ×12h` and a saved `7:00 AM · Night ×12h` Saturday rendered as exactly
  those strings while the differentials she typed say a weekend chip pays more. The row carries
  `Weekend night pays more` now, and tapping it opens the edit where the offer already lives.
  Display only; the extracted core is byte-identical. Blind eval **8 vs a predicted 7**.
  **Two things for Pat's eye.** (1) The eval's main finding is the FIFTH arrival of one wage-core
  question in four nights — the app says *"pays more"* and never *how much* — and in its words a
  confident direction with no figure *"makes it easier to leave on the table than a silent row
  did"*. Three surfaces (§81, §84, §85) and three independent evals now point at the same session.
  (2) Tonight's pick was the percent-type differential, and pricing it against the no-wage-core
  line BEFORE building found a **latent figure-corrupting path**: `differentialsFromStub` writes a
  dollar delta over whatever type a key carries and skips only `multiplier`, so the paystub reader
  would reprice a percent differential at `base × (1 + 7.44/100)`. Unreachable today only because
  nothing can create one; filed with that reason rather than built. #291.

- 2026-12-18b · nightly · **A lit weekend chip can now be told by the clock that it is the wrong
  half of the pair.** `weekendCounterpart` went silent the moment a weekend chip was lit, and that
  gate's recorded reason was *retirement* — a job `weekendSuggestion` already does — so it was
  refusing a case it was never written to refuse. Measured before anything was written: on a
  Saturday she taps `Weekend day` (the obvious chip, and the one its own label invites) and types
  her real 7:00 PM start; the sheet reads `+$882 gross · about +$687 take-home` and says nothing,
  while `Weekend night` is both the chip the clock names and the one that pays, at `+$942 / +$733`
  — **$60 gross / $46 take-home per shift**, with the app holding both facts. Display only; the
  extracted core is byte-identical. Blind eval **8 vs a predicted 7**. **The decision worth Pat's
  eye:** all three of that eval's findings are the same wage-core question asked three ways — the
  offer never says HOW much more (it measured the ceiling at **+$154 take-home from one tap**, and
  the card replaces the old figure rather than showing both), the app stays silent when it knows
  the figure is too HIGH (clause K, which exists because the first draft of this offer handed her a
  $140 loss), and nothing answers *"which type pays most"*. All three are now filed together in
  `BACKLOG.md` under *Needs a dedicated session*; the nightly has bounced off them four times and
  cannot ship any of them. #289.

- 2026-12-18 · nightly · **The breakdown's overtime paragraph stops presenting the starter
  schedule as her own history.** It read `Includes $288.00 of overtime — 8 hrs past 40 in a week,
  paid at half your $72.00/hr regular rate on top of straight time` on a paycheck where every one
  of those hours was seeded by the app. It now carries one clause, on an all-example paycheck only:
  *"All of this overtime comes from the example shifts, not from hours you logged."* Display only —
  the extracted core is byte-identical. **The decision worth Pat's eye:** the blind eval (5 vs a
  predicted 7) proved the first build's MIXED-paycheck sentence false — an example in the period
  that contributed zero overtime hours was told to her as contributing — so the mixed case is now
  silent, because naming how many of the overtime hours are examples needs the threshold
  arithmetic and is therefore Invariant 3. That lands in the same dedicated session as the
  $3,306-of-$4,558 split already queued in `BACKLOG.md`: the paycheck figure admits a COUNT of
  example shifts and never an AMOUNT, and clearing the sample is currently the only way to learn
  it (no undo). #287.

- 2026-12-17b · nightly · **The save button is now in the sheet's footer, where she already is.**
  The primary action of the Add-a-shift sheet (`Add shift` / `Save day` / `Save changes`) was the
  LAST thing in the scroll content, so measured before anything was written it was **never on
  screen at the scroll the sheet OPENS at, at any width, on any day** — rel 1224 of a 357-426px
  port at 320x568 and rel 1174 of a 480-532px port at 390x664, i.e. **705-930px of swiping** to
  the bottom of nine sections, on a shift where the defaults are already right and she taps one
  chip. Both of the pool's highest-scoring ideas converged here. §79 is what made it safe: the
  footer is a flex sibling below the scrollport, so nothing is painted under it. Same node moved,
  never a copy; it sits below the figure, which keeps the two footer controls non-adjacent so a
  tap aimed at the weekend offer cannot save and close the sheet at the old price. Display only,
  extracted core byte-identical. §82, twenty assertions, twelve measured breaks.
  **The cost is stated, not hidden:** the footer grew 57px and the readable window shrank by the
  same, so on a Saturday at 320 it is 222px of a 568px screen (39%, up from 29%) and the BONUS
  chips left the drawn window at 390 — one chip row, found by §75's own anti-vacuity floor, whose
  response was to raise its floor from two chips to four rather than re-base it. Both are filed
  in `docs/nightly/ideas.md`.
  **For the cabinet, and it is the FOURTH night running:** the binding constraint was again a
  reason recorded in a comment that a later change had retired (§77's "a pinned control steals
  taps" was true of an overlay; §79 removed the overlay). The 12-17 note called three a pattern;
  this is four, and the loop has now spent four nights' discovery budget re-deriving it. A dated
  premise on a guard would be cheap. → **attach: none.**

- 2026-12-17 · nightly · **Correcting a logged shift now gets the same weekend offer.** The
  Add-a-shift sheet's `list.length>0` gate silenced the weekend suggestion on any day already
  holding a shift, and its own comment gave the reason: *"There is no in-place row edit yet."*
  **§72 shipped that edit on 2026-12-12**, so the premise had run out five days earlier and the
  guard stayed. Measured on a saved `7:00 AM · Night ×12h` Saturday: tapping `Edit` offered
  nothing while the app had already read the clock, and the chip it would have offered moves the
  sheet's own figure `+$673 → +$687` on default rates (§77 records a unit where the same shape is
  worth $140). The gate is **scoped, not deleted** — adding a second shift to a populated day is
  still silent, because there the tap re-types a blank draft and acting on it stages a duplicate.
  Display only, extracted core byte-identical. §81, twenty assertions, nine measured breaks.
  **For the cabinet:** this is the THIRD night running where the binding constraint was a reason
  recorded in a comment that a later change had retired. Two nights ago that was filed as a
  lesson; it has now recurred twice since, so it is a pattern rather than an anecdote, and the
  cheap mechanism would be a dated premise on a guard rather than prose. → **attach: none.**

- 2026-12-16b · nightly · **The weekend offer is now the strip she can SEE at the moment she
  saves.** §77 put the suggestion in the footer beside the figure and its blind eval made that
  strip inert, keeping the one tappable copy in flow — correct for an OVERLAY, and §79 removed the
  overlay four hours earlier. Measured at the scroll she saves from: at **320x568** the live
  control sat at viewport y **-616**, six hundred pixels above her, while the dead copy sat right
  above the figure; at **390x664**, **-449**. Both widths saved `shiftType:"night"` — **$673
  banked where $733 was offered**, after the app had said the weekend pays more twice. One live
  `<button>` in the footer now; the figure beside it still hands its taps through. Display only,
  extracted core byte-identical. §80, fifteen assertions, eight measured breaks. **For the
  cabinet:** this is the second night running where the binding constraint was a *reason recorded
  in a comment* that a later structural change had already retired — the loop should re-read the
  premise of a guard it is about to work against, not just the guard. → **attach: none.**

- 2026-12-16 · nightly · **The money card is the Add-a-shift sheet's FOOTER now, so nothing is
  buried or mis-tapped.** This closes the limit the 12-15b line below filed for the cabinet, and
  it closes it the way that line said it would have to be closed. The P1 underneath was a real
  one: the card hands its taps through on purpose (#246), so a finger landing on the NUMBER landed
  on the hidden control beneath it — re-measured with a real `mouse.click`, a tap inside the card
  at 390 took `On-call` and moved `+$864 / +$673` to **`+$924 / +$719`**, and at 320 the buried
  `8h` turned a 12-hour shift into an **8-hour** one (`+$576 / +$448`, **-33%**), with nothing on
  screen saying why. `.sheet.sheet-col` is a flex column: `.sheet-scroll` is the only overflow box
  and the footer is its sibling below it, so the footer begins exactly where the scrollport ends
  and **nothing can be under it by construction**. Nine real taps across the card now move the
  figure at neither width. Display only — nothing re-priced, extracted core byte-identical. §79,
  twelve assertions, nine measured breaks. **For the cabinet:** the "~30 geometry rows" the last
  two entries both used to defer this was **14 sites across six sections** — the estimate, not the
  work, is what made it look like a dedicated session, and nobody had measured it. Its one cost is
  filed: the readable window shrinks by the footer's height, and the start-time field is the first
  control below it. → **attach: none.**

- 2026-12-15b · nightly · **The pinned money card stopped burying the controls under it.**
  §67 pinned the figure this sheet exists to produce and held a four-line card over the foot of a
  611px scrollport; measured at the opening scroll, that is **101px at 390** (**122px** with one
  goal set) painting over `Charge`/`Preceptor` at **98%** and `On-call`/`Custom` at **100%**, and
  **119/140px at 320** with **all four HOURS chips and the hours field 100% hidden** — the control
  §75's whole reorder existed to lift on screen. On a Saturday the footer also carries §77's echo:
  **159px**, seven controls at once. The two detail lines moved out into a sibling in flow, so the
  strip is **65px / 83px** and `Charge`, `Preceptor` and the Overtime toggle come clear. Display
  only — same expressions, nothing re-priced, core byte-identical. §78, eleven measured breaks.
  **For the cabinet, and it is a limit rather than an incident:** height has a floor. A bar pinned
  to a scrollport's foot covers whatever is at that foot, so at 320 the HOURS chips are still
  buried and at 390 two chips are still 87% covered, and neither ordering (§75, eval 5) nor
  shrinking (tonight) can clear them — only a sheet whose content is not under the bar, which is
  ~30 geometry rows repointed and is filed as the pool's top idea rather than taken in a night.
  → **attach: none.**

- 2026-12-15 · nightly · **The weekend suggestion now rides next to the figure it is about.**
  `weekendSuggestion` has read the start time since #257, and the one moment it had something new to
  say was the one moment she could not see it: on a Saturday with the hint live, focusing the
  start-time field scrolls the sheet to 380 and clips the sentence away at viewport top **-52**, and
  typing `07:00` then changes its recommendation (Weekend night → Weekend day) entirely off screen
  while the pinned card still reads `+$864 / +$673`. The same node moved into §67's pinned footer,
  never a second copy. Display only — same button, same `setType`, core byte-identical. §77, nine
  measured breaks. **One for the cabinet, and it is a rule rather than an incident:** the first
  build pinned the hint as a real `<button>`, and a pinned CONTROL over a scrolling column of
  controls steals their taps — measured at **320x568** it covered Court, Call-back and Report pay
  and the mis-tap re-priced the shift (`$864/$673` → `$882/$687`) with nothing saying why, and at
  390 it covered Charge and Preceptor, while the unmodified build blocked nothing at either width.
  The blind eval found it, this session verified it, and the fix shipped the same run: the pinned
  node is an inert `aria-hidden` echo carrying no "tap" wording, and the one control stays in flow.
  That is the second night running that a fix for one surface quietly cost a neighbouring
  guarantee (12-14 retired §69 row E), so the sweep is now a row and a playbook rule.
  → **attach: none.**

- 2026-12-14b · nightly · **The paycheck figure now says how much of it is an example.** §73 faded
  the seeded shifts on the calendar and §74 said above the fold what a fade means; the figure she
  actually came for said nothing. Measured with four of the period's six shifts seeded: the hero read
  `$3,276 · 64 hrs · 6 shifts`, "Where it goes" and the paycheck-math modal both read `Gross pay
  $4,208`, and the only two mentions of "example" on the page were in the dismissible banner at the
  top. One sentence built once and handed to all three, gated on the PAY PERIOD rather than the blob.
  Display only — counts of rows, core byte-identical. §76, nine measured breaks. **Two for the
  cabinet.** (a) The eval found the clause rendering at **2.70:1** against the 4.5:1 AA floor, because
  `--muted-2` is the cream cards' grey and the hero is dark; fixed the same night and now pinned by a
  contrast row, which is a question nothing in this repo had ever asked of a string. (b) **CI
  falsified a row this container called green** — a fold assertion read 652 here and 669 on the
  runner, because a 56-character sentence wraps on different font metrics; the row was replaced with a
  height budget, and the standing lesson is that a pixel threshold near the fold is not a guard.
  → **attach: none.**

- 2026-12-14 · nightly · **The Add-a-shift sheet is ordered by how often she touches it.**
  Measured on an iPhone 13: the sheet is 1,317px in a 611px window and the two sections a nurse
  touches on almost no shift sat above the three she sets on nearly every one — MINIMUM PAY (court /
  call-back / report) at rel 359 and MEAL BREAK at 443, while HOURS was at 527 and the BONUS chips
  at 632/684, below the fold. Both rare sections moved below STARTS: HOURS 359, BONUS 440 (chips
  464/516, all four on screen and hit-tested reachable behind the pinned money card), STARTS 744 →
  576. `scrollHeight` 1,317 either way — a reorder adds no height — and the extracted core is
  byte-identical. This is the ground §69 row E refused to buy by trading the HOURS chips away.
  §75, seven measured breaks. **One thing for the cabinet: tonight's build retired a NEIGHBOURING
  section's guard.** §69 row E is the row that refused this trade and it is green under break 3
  now, because HOURS has 168px of slack — the trade stopped existing rather than stopped being
  guarded, and nothing but running §69 under §75's own break would have said so. → **attach: none.**

- 2026-12-13b · nightly · **The banner now says what an example LOOKS like, before she meets one.**
  §73 taught the calendar to fade the starter schedule; nothing said what a fade meant anywhere she
  reads first. Measured on an iPhone 13: the banner asking her to "clear them once your real ones
  are in" is at 167-328 with the fold at 664, the only line decoding the fade is at 1287, and no
  faded cell is on screen with the banner — so the surface telling her to clear the sample never
  said which. One clause carrying the faded mark itself, gated on seeded SHIFTS rather than faded
  DAYS (a seeded shift sharing a day with one of hers fades the glyph but no cell, and the sentence
  is still true) and on month view. Display only; costs 44px and pushed nothing off the fold. §74,
  nine measured breaks. → park: shipped.

- 2026-12-13 · nightly · **The starter schedule now says it is a starter schedule.** Measured: a
  seeded example day and a day she logged herself rendered byte-identically on the calendar — same
  class, same `~$673`, same colors, same aria-label shape — while the banner right above them said
  "clear them once your real ones are in". So the one action the app asks of a new nurse was the
  one action the screen could not help her take. `SAMPLE_PATTERN_ID` had been on every seeded shift
  since sample mode shipped and was read by nothing in `Calendar`. Four surfaces: faded cell, a
  legend line that retires itself, a per-ROW tag in the day sheet (the only place a mixed day can
  be split), and the count in the clear-the-sample confirm. §73, thirteen measured breaks.
  → **attach: none.** One thing for the cabinet: **a row I wrote was a tautology and I only caught
  it by asking which break could turn it red** — comparing two calendar cells' sizes to prove the
  mark costs no height, when `aspect-ratio:1/1` in a fixed grid makes two cells equal by
  construction. That is the 12-12 unfalsifiable-geometry finding arriving one surface over, and the
  fix was to move the claim to where it can fail (the day-sheet row, where the tag shares a
  flex-wrap line) rather than to keep a green row. A control that no break turns red needed the
  same treatment.

- 2026-12-12b · nightly · **Tapping the shift row itself opens the correction.** The blind eval of
  #259 reached for the row before it found the `Edit` link and got nothing: measured, the row's
  description was a dead 233x41px span beside a 40x44px link — 5.4x the area, doing nothing, with
  no cursor cue. The whole row is the target now, and row taps stand down while she is correcting
  one, because re-tapping would reload stored values over her pending change with nothing on screen
  to say so. §72, five measured breaks. → **attach: none.** One thing for the cabinet: **two of
  tonight's five breaks found faults in my own ASSERTIONS rather than in the app**, and both were
  permanently green — one asserted a UI state the break cannot move (`editing` resolves through
  `list.find`, so a dangling `editingId` reads exactly like a correct build) and one read a focused
  `NumInput`, which displays `raw` rather than committed state. Both would have shipped as coverage.
  That is the third night running where a break failing ZERO rows was the real finding, so it is now
  a rule rather than an anecdote.

- 2026-12-12 · nightly · **A logged shift can be corrected in place.** The saved row in the day
  sheet carried exactly one button, `Remove`, so fixing a mis-tap meant retyping all four taps —
  and that re-entry drops the shift's `start` and writes its `icsUid` into `icsIgnored`, so the
  feed stops tracking it and a later move or cancellation in NurseGrid never reaches her while her
  copy keeps being priced. Courtney reported the symptom 2026-10-14; two persona passes and the
  blind eval of #250 re-found it. The row stays in `list` while she edits, so the correction never
  touches the removal path. #259 + #260, LIVE. Blind eval **6/10 against a predicted 8**.
  → **attach: none — two things for the next cabinet.** (1) **I shipped the hard line about her
  data in the dangerous direction and had to fix it the same night**: closing the sheet COMMITTED
  a pending correction, deliberately, on an argument carried over from the add path — while
  `Cancel edit` sat in the same sheet and ADD mode discards its draft on dismiss. A mis-tap on the
  X rewrote a saved shift and a paycheck figure with no tap that said so, and §72 had an assertion
  pinning it. Caught by the eval, not by me, not by 14 breaks, and not by the gate. Worth a look at
  whether "additive only" is doing enough work as a hard line when the additive thing is a *write
  path*. (2) The Pages **artifact-metadata race hit for the fifth time in nine days** (the tip was
  red on arrival; one `workflow_dispatch` cleared it). It is now routine enough that the nightly
  spends a step on it every other run — a standing fix, or an accepted cost, is a decision rather
  than a recurring surprise.

- 2026-12-11b · nightly · **The Add-a-shift sheet's weekend hint mapped from the lit chip and
  ignored the clock.** `firstActiveShiftType` lights `Night` on every sheet, so a Saturday with a
  7:00 AM start was offered `Weekend night` (+$16.50/hr) for a shift earning `Weekend day`
  (+$11.50) — $5/hr too generous, which is §68 clause K's mirror. The start hour is now read
  through `inferShiftType`, reused rather than restated, so the hint agrees with the .ics
  classifier and the rotation painter. Display only (Invariant 3); core byte-identical. #257,
  LIVE at `ade5a0d`. Blind eval **6/10 against a predicted 6**. → **attach: none — but two
  things for the next cabinet.** (1) The eval found a **P1 wage-core defect that is live in the
  IMPORT**: `inferShiftType` is `hh>=19`, so a NurseGrid event starting 18:45 pre-fills as
  `base` (+$0) instead of `Night` (+$10) — **$120 gross understated on a 12h shift**, since the
  import shipped, on the feature the positioning rests on. Filed under
  `## Needs a dedicated session`; how often it bites Courtney is **unknown** and is the first
  thing to query. (2) The pulse's "fresh devices" figure has been **bot traffic read as human**:
  7 of 7 over two nights were AhrefsBot, bitdiscovery and headless Chrome, and the 12-11 row
  recorded them as a landing-screen funnel signal. Rule added to the playbook; this is the
  device classifier in `BACKLOG.md` biting the loop's own pulse.

- 2026-12-11 · nightly · **The one thing a nurse has to know about SHIFT DIFFERENTIALS is the
  thing the rows cannot show: they do not stack.** `hourlyRateCents` takes exactly one `diff`, so
  a shift is priced at one row and never at two added together — but a paystub lists night and
  weekend as separate lines, so the mistake is to type them as two rows and expect a Saturday
  night to pay both. Measured before: the section carried **no copy at all**, while OVERTIME
  directly below it carried three hints and PAY ITEMS above it carried one. A note under the
  label now states the rule and then shows it in her own setup — *"A Weekend night shift pays
  +$16.50/hr on its own, not Night plus Weekend day"* — using the names she typed and the
  `amount`/`type` she stored, through `diffRateLabel`. Display only (Invariant 3): nothing is
  computed, the extracted core is byte-identical, and one assertion re-renders the identical
  differentials against DOUBLE the base rate and requires the text unchanged. The example is
  withheld when the combined row is switched off, because it would then describe a setup she
  does not have. **The blind eval scored it 7/10 and then found the sentence half true** — the
  rule holds for these rows and is false of the per-hour add-ons, because `shiftGrossCents` adds
  `perHrCents` on top of `hourlyRateCents`, and this persona's own pay is *"stacks night + weekend
  + charge"*. The other half shipped the same night: the note names the add-ons and says they DO
  stack, derived from `BONUS_LABEL` so a fourth one cannot make the sentence a lie.
  `tests/smoke.mjs` §71, 19 assertions, 15 measured breaks.
  Thread: none — Settings copy, not T1/T2/T3.
  **For Pat:** nothing to decide on the build. **#209** (the `terms.html` legal review) is still
  the only open PR and still waiting on you. · → outcome pending

- 2026-12-10b · nightly · **The control that carries the biggest per-hour difference was the
  only one that never named its rate.** One section below SHIFT TYPE, OVERTIME has said
  `pays 1.5× the hourly rate` since session 3; two below, BONUS has said `Charge +$3/hr` since
  last night. SHIFT TYPE rendered six bare names, and on today's defaults the gap between them
  is +$10.00/hr (Night) against +$16.50/hr (Weekend night) — her only route to those numbers was
  Settings. Each chip now carries its own rate under its name. Display only (Invariant 3):
  `diffRateLabel` prints the `amount` and `type` she stored, sits outside the `differentials`
  core region, and the extracted core is byte-identical — two assertions load-bearing on that,
  one rendering an 8% differential and one re-rendering the same differentials against double
  the base rate and requiring identical text. **It cost zero height**, which is the 12-10 rule
  applied rather than re-learned: `.chip-sel` wrapped 22px of padding around one 13px line under
  a `min-height:44px` already doing the work, so the second line came out of slack — scrollHeight
  1317 before and after, every section label at the identical rel, the BONUS chips §69 lifted
  still at 632. `tests/smoke.mjs` §70, 14 assertions, 10 measured breaks.
  Thread: none — Add-a-shift UI, not T1/T2/T3.
  **For Pat:** nothing to decide on the build. **#209** (the `terms.html` legal review) is now
  open **35 days** and is the T2 thread's only blocker. · → needs outcome

- 2026-12-10 · nightly · **The Add-a-shift sheet's last native wheel.** Measured on an
  iPhone 13: the sheet held exactly one `<select>` and it was `BONUS` — charge, preceptor,
  on-call, the per-hour add-ons a charge nurse sets on every shift — sitting at rel 699 in a
  611px scroll window, 88px past the bottom and below STARTS. So the one control she could not
  see was also the only one costing three interactions instead of one, and the only one whose
  three rates were invisible until opened; `BONUS_LABEL` already spells them out. Now a chip
  row, where every other control in that sheet already was. Display only (Invariant 3): the
  labels are `BONUS_LABEL`'s own bytes, `BONUS_CHIPS` sits outside the `differentials` core
  region and the extracted core is byte-identical. The idea said "beside SHIFT TYPE" and that
  half was **dropped on a measurement** — the block costs 136px, so up there it pushes the HOURS
  chips below the fold, and a wrong `hours` misprices the whole shift where a missing charge
  differential is ~5% of it. `tests/smoke.mjs` §69, 17 assertions, 10 measured breaks; one of
  them caught a row of my own that could never fail.
  Thread: none — Add-a-shift UI, not T1/T2/T3.
  **For Pat:** nothing to decide on the build. **#209** (the `terms.html` legal review) is now
  open **34 days** and is the T2 thread's only blocker; `docs/cos/brief.md` is dated 2026-11-01,
  39 days old. · → needs outcome

- 2026-12-09 · nightly · **The Add-a-shift sheet was the only day-aware surface that was
  day-blind.** `firstActiveShiftType` prefers 'night' and never sees the date, so the one surface
  handed a specific day opened a Saturday pickup lit on `Night`: measured on an iPhone 13, Sat
  Sep 5 and Tue Sep 1 both opened on `+$864 gross · about +$673 take-home` while that Saturday's
  `Weekend night` is `+$942` / `+$733`. $60 light on every weekend shift — and the previous
  commit had just pinned that figure to the screen, which makes a wrong one more visible, not
  less. `patternCellShiftType` and `inferShiftType` both already know the weekend mapping; only
  the sheet did not. Shipped as a tappable hint and never a new default: re-seeding the draft
  moves a displayed figure and `firstActiveShiftType` is named in Invariant 3, so the tap is hers.
  Six reasons to stay silent, each with a measured break; `tests/smoke.mjs` §68, 30 assertions,
  13 breaks, 3 GREENS. **The blind eval scored the first build 6/10 against a predicted 8** and
  bought three of those six: a counterpart paying LESS was still offered (a measured $140 loss on
  one unit's numbers), a day that already holds a shift was pointed at money the tap cannot move,
  and gating the offer on "has she picked a type" silenced the case worth most. Shipped as #247
  (LIVE at `1bdd6f6`) plus a follow-up PR carrying the fixes.
  Thread: none — Add-a-shift UI, not T1/T2/T3.
  **For Pat:** nothing to decide on the build. **#209** (the `terms.html` legal review) is now open
  **34 days**, and `docs/cos/brief.md` is over a month old. · → needs outcome

- 2026-12-09 · nightly · **The one number the Add-a-shift sheet exists to produce opened 179px
  below the fold.** Measured on an iPhone 13: the sheet is 611px tall over 1,272px of content in a
  664px viewport and `.preview` sat at top 843, so tapping a shift-type chip moved it +$673 →
  +$733 with the visible half of the screen unchanged — the line promises "compare pickups at a
  glance" from a position that cannot be glanced at. One scoped CSS rule pins it to the sheet's
  scrollport while its own slot is off-screen and releases it at the foot, so it is a follower and
  not a bar over the primary button. Display only (Invariant 3): it re-positions figures the app
  already computed and touches no arithmetic. Found by the 12-09 persona pass (per-diem-priya);
  five of that pass's six ideas landed in this one component, which is the signal worth keeping.
  Thread: none — Add-a-shift UI, not T1/T2/T3.
  **For Pat:** nothing to decide on the build. **#209** (the `terms.html` legal review) is now open
  **33 days**, and `docs/cos/brief.md` is over a month old. · → needs outcome

- 2026-12-09 · pat · **The nightly becomes a self-improving enhancement flow** ("no one uses this, so let's have fun with it"): `docs/nightly/playbook.md` replaces the groom-and-queue loop, one user-visible enhancement a night, a blind eval and a retro that edits its own rules within a hash-pinned contract. The nightly CoS pass and CABINET MISSED are dropped from the loop. · → **park**: off-thread by design (not T1/T2/T3); the scorecard is where it reports.

- 2026-12-08 · nightly · **A hidden calendar entry had no way back, and nothing in the app said
  how many there were.** Four places add a uid to the ignore set — the import stepper's two
  "not a shift" answers, the long-review sheet, and deleting a synced shift — and nothing but
  *Clear all data* ever removed one. The case that makes it a defect: correcting a mis-coded synced
  shift means Remove + re-add by hand, which hides the feed's version of it **forever**, so her
  hand-typed copy keeps being priced while the real shift moves, changes length or is cancelled with
  none of it reaching her. Settings → DATA now names the count and offers one button to let them be
  offered again; nothing lands on her calendar until she confirms it in the stepper, and the copy
  says so, including the part where a shift she already re-added by hand would come back as a second
  copy. A count and not a list because a uid is all that is stored. Thread: none — calendar sync,
  not T1/T2/T3.
  **For Pat:** nothing to decide on the build. The same two of his are still stacking, both one
  visit: **#209** (the `terms.html` legal review) has been open **32 days** and its branch is the
  one the nightly prompt still names, and `docs/cos/brief.md` is **36.8 days** old against an 8-day
  switch — CABINET MISSED has now fired twenty-nine nights running with nothing in the gate behind
  it. Standing ask unchanged: gate the build on an over-age brief, or retire the dead-man's-switch
  claim.

- 2026-12-07 · nightly · **A traded shift kept the pay type she picked, and the confirm card did
  not say so.** When the feed moves a shift to another day the planner re-applies her `shiftType`
  verbatim — the right default, since nothing should silently re-price logged work — but a weekend
  shift traded onto a weekday then stays priced at the weekend differential, and the before → after
  line named date, hours and start only. So the one field the move does *not* touch was the one
  field nothing mentioned. One line on the confirm card now names the kept type and asks her to
  check it fits the new day. Display only; **re-pricing** a moved shift is Invariant 3 and a
  dedicated wage-core session, which the persona pass had already split out. Thread: none — calendar
  sync, not T1/T2/T3.
  **For Pat:** nothing to decide on the build. Two things of his are stacking up though, both one
  visit: **#209** (the `terms.html` legal review) has been open **31 days** and its branch is the
  one the nightly prompt still names, and `docs/cos/brief.md` is **35.8 days** old against an 8-day
  switch — so CABINET MISSED has fired twenty-eight nights in a row with nothing in the gate behind
  it. The standing ask is still to either gate the build on an over-age brief or retire the
  dead-man's-switch claim.

- 2026-12-06 · nightly · **The sheet that exists to answer "where did my money go" was showing two
  of its biggest lines as facts the app cannot know.** Federal and State income tax rendered in the
  same shape as FICA and as her own deductions, off a flat 12% / 2.5% that comes from the persona
  preset rather than from her — and the only disclosure was the hero's **dismissible** estimate
  banner. Each row now names its own rate and says the real withholding will differ, which is the
  overtime note's argument (name the rate and a gap against her stub becomes diagnosable) applied to
  the two rows that had none. Copy only, no figure moves, wage core untouched. Thread: none — same
  class as 12-04/12-05, a `T3 personas` finding only in that the persona pass surfaced it.
  **For Pat:** nothing to decide on the build. One groom read is worth his eye though — the eight
  devices that hit the app yesterday all carry **ordinary Chrome user-agents**, so the "every
  visitor is a self-identifying crawler" line from the last two nights is not a property of the
  traffic, and a UA deny-list would count all eight as activations. The two standing asks are
  unchanged and both still his: the brief is 34.8 days old against an 8-day switch (thirty-fourth
  filing), and #209 has been open 30.3 days, which is also why `now.md` still reads
  "Updated 2026-11-02".

- 2026-12-05 · nightly · **A "Not now" that muted the only door to a repair sheet, with no recovery
  in the app at all.** Top item of the band the 12-04 persona pass replenished. `setShowLongReview`
  has one call site — the 20+ hour card — and "Not now" wrote a flag the card read, so one tap made
  the sheet unreachable; `clearAll` never touched that key, so the persona's assumed recovery
  (*Clear all data*) did not exist. It now parks the **uids she waved off**, which is the re-sync
  banner's own *"not this, never stop asking"* rule applied one surface over, with the old flag
  migrated so an upgrading device is not re-nagged. Thread: none — it is a `T3 personas` finding
  only in the sense that the persona pass surfaced it; the work is calendar-sync correctness.
  **For Pat:** nothing to decide. The two standing asks are unchanged and both still his — the
  brief is 33.8 days old against an 8-day switch (thirty-third filing), and #209 has been open 29.3
  days, which is also why `now.md` still reads "Updated 2026-11-02".

- 2026-12-04 · nightly · **The persona pass the last two runs kept deferring, and the one
  regression it found.** `## Queue` was functionally empty, so six personas ran as subagents and
  came back with 17 findings, 14 of them NEW — the queue is replenished for the first time since
  2026-10-14. Built the only one that is a regression rather than a wish: onboarding v2 (#167)
  dropped the taxes screen and replaced the differentials screen, and **two shipped plain-language
  glosses went with them** — `FICA` was printed to a first-year nurse with no expansion anywhere in
  the app, and screen 6 asked her to switch on "differentials" without defining the word. Both
  re-homed to where the jargon is actually shown, pinned by `tests/smoke.mjs` §64 (nine assertions,
  five measured breaks). → **no thread**: not T3 `personas`, which is the persona *presets*
  (Healthcare / Law enforcement / Fire & EMS), a different thing from the Reddit persona testers.
  **The standing item for the committee:** copy has no regression guard by default. These two were
  lost for 55 days with `BACKLOG.md` recording them as served, and the only reason the pin exists
  now is that a persona happened to look. Worth deciding whether shipped copy gets a DOM assertion
  as a rule, the way §26 did for the NurseGrid labels.

- 2026-12-03 · nightly · **The caps on THIS directory were two marker-family regexes, and the
  thread cap and the SessionStart hook kept two different definitions of what a thread is.**
  Measured before anything was written: a seat queue normalized from `1. ` to `- ` and grown to
  **nine** items left the gate printing `All 21 mechanical checks passed`, because the cap matched
  one marker family and a bullet list counted **zero** — the cap gone, not loosened. `## Needs Pat`
  renumbered the other way did the same at seven decisions. The two halves of this directory
  already disagree (decisions bulleted, seat queues numbered), so normalizing either one deletes a
  cap silently. And a fourth **real** thread parked under `## Parked` was invisible to the cap
  while the hook, which scans the whole file, printed *"The 4 live threads"* into every session —
  the cap reporting a 3-thread committee that the hook announced as 4. Wrong the other way too: a
  `### How to read this` note under `## Threads` turned the gate RED claiming `4 threads (cap 3)`,
  and T3's em-dash written as a plain hyphen left the cap green while the hook **silently dropped
  `personas`** from every session's context — the exact failure the hook exists to prevent. Fixed:
  one `threadsIn()` shared by both readers, structural item counting, two new clauses, an
  anti-vacuity floor, and the gate now prints what it resolved (`3/3 threads …, 10 seat-queue
  items …, brief 33/40 lines`) instead of the caps read back. No cap was being exceeded. 16 breaks
  + 10 GREENS in `tests/smoke.mjs` §63 (in CI) and 3 wiring rows in the meta-test; measured both
  ways. **One thing this did NOT touch and should be read as a finding:** every cap here is about
  **size**, none about **age** — a 33-line brief from 2026-11-01 passes all thirteen, which is why
  CABINET MISSED has fired twenty-four nights running off a notify line and nothing else. Changing
  that is the committee's charter, so it stays Pat's. · → needs a seat: chief of staff (the caps
  are its own files); the age-vs-size gap is the open decision Pat has been asked thirty-one times.

- 2026-12-02 · nightly · **The wage-math suite had never been asked whether its own assertions can
  FAIL, and the one time anything asked was by hand on 2026-10-11.** A mutation band at the foot of
  `tests/core.test.mjs` now patches one line of the generated core into a scratch copy, re-runs the
  suite against it and requires the break to be caught — 24 of them, 1.7s, inside the suite CI runs
  because a fourth orphan suite would sit outside the binding gate. Chosen as the band with the
  worst blast radius in the repo: Invariant 3 carries `Detect: none` and this is its only
  mechanical check in CI. **It found one hole and one trap.** The hole: `roundCents`'s negative
  branch was unreached — a plain `Math.round(x)` left all 175 assertions green — closed with four
  assertions, and reverting them turns exactly that one mutation red. The trap needs Pat or a
  dedicated wage-core session: **`workPeriodRule`'s 8/80 record is dead data**, the engine
  re-states `80`, `8` and the fortnight as literals in three other places and the Breakdown's
  label is a hard-coded string, so anyone who "fixes" the 8/80 threshold in the obvious place sees
  a green suite and ships nothing. Filed as a P1 in `BACKLOG.md`. · → needs a seat: CTO (quality)
  for the band, and the 8/80 trap is Invariant 3 work, so Pat's tier.

- 2026-12-01 · nightly · **`ok()` accepted any truthy value, so one missing `await` buys an
  assertion that can never fail — in the suite that is CI's binding gate.** Thirteenth consecutive
  night of this repo's recurring defect, and the first aimed at a **suite** rather than a script,
  because last night's own closing note said where to aim: §58's roll-call asks whether a section
  RAN and whether it RECORDED anything, and a permanently-green assertion did both. Measured both
  ways: a realistic missing-`await` assertion FAILS with the guard and prints **PASS** with it
  removed. No live defect — an instrumented full run found 1,012 of 1,012 conditions already
  boolean and all 959 call sites parsed with none suspect, so nothing was refactored. Five breaks,
  one GREEN, two independent halves (twelve pure rows for the classifier, one arithmetic row
  proving `ok()` consults it). 1,012 → **1,027** assertions. → **no seat**: test-harness
  hardening, CTO's files only (`tests/`), no decision for Pat. What it leaves open is honest and
  unscoped: the rest of "an assertion that cannot fail" is *logic* vacuity, this repo has five
  recorded instances and every one was caught by a human re-reading a draft; the tractable next
  step is mutation coverage on a chosen band, and 61 sections is not one night.

- 2026-11-30 · nightly · **The `@scrubpay` .ics sentinel was the last substring-shaped check in
  the gate, and it was wrong in both directions** — a count of one UID prefix plus one spelling of
  the import drop. Three measured edits left the gate printing `All 21 mechanical checks passed`,
  the sharpest being the export's `@scrubpay` **suffix** changed to `@badgebudget`: the import
  matches on the suffix, so every event this app has ever exported would re-import as a duplicate,
  and a brand find/replace is exactly what the 2026-09-04 rename kept these strings from. Three
  behaviour-identical edits turned it red, two of them accusing a correct file of the defect.
  Both halves derived now; fifteen breaks, seven GREENS, measured both ways. No live defect —
  `tests/smoke.mjs` §52 already covered two of the three off the real bytes, so the gate here is
  defence in depth. → **no seat**: gate hardening, CTO's files only (`scripts/`), no decision for
  Pat. The standing ask is unchanged and still his: the meta-test (now **236** assertions) is not
  in CI, because editing a workflow file is blocked for agent sessions.

- 2026-11-29 · nightly · **The ops console's `noindex`, `service_role` and `unlinked` gate clauses
  were whole-file substrings with ZERO deliberate breaks between them** — 77 days since `ops.html`
  joined the publish set, and every `[8] ops.html …` row in the meta-test belonged to the fourth
  clause (the HTML-sink walk). Three measured edits left the gate printing `All 21 mechanical
  checks passed`, and the first is a **breach** rather than a weakened layer: the anon key swapped
  for a real-shaped `service_role` JWT, which bypasses RLS entirely, so view-source on a page
  served from badgebudget.com reads and writes every row of `user_data`. The clause could never
  have caught one — a Supabase service key is a JWT and the literal `service_role` lives
  base64-encoded inside its payload, appearing nowhere in the file. Also green: the robots meta
  **commented out** (read as live verbatim), and an `sb_secret_…` key, which is not a JWT at all.
  Four behaviour-neutral edits turned it red, two of them writing the rule down in the file the
  rule is about. Derived now: noindex read from a real tag with comments stripped, every credential
  classified by decoding its `role` claim (unclassifiable **throws**), and `unlinked` keeping both
  the tag half and the string-literal half. No live defect. 13 breaks, 4 GREENS, measured both
  ways. **Eleventh consecutive night of this repo's recurring defect, in an eleventh file.**
  · → park: shipped; belongs to no live thread.

- 2026-11-28 · nightly · **The publish-set gate check read the five `cp` lines and never the step
  that UPLOADS them.** `path: '_site'` on the Pages upload step changed to `path: '.'` serves the
  ENTIRE repository from badgebudget.com — `BACKLOG.md`, `CLAUDE.md`, `docs/cos/`,
  `supabase/migrations/`, `scripts/ops_gate_probe.sql` — with all five `cp` lines untouched and the
  gate printing `All 21 mechanical checks passed`. Nothing else here can see it: no suite drives
  `deploy.yml`, and `deploy_watch.mjs` hashes the five known files, so it reads `LIVE` while the
  whole repo is served beside them. Seven of eleven measured edits passed the old clause; two
  behaviour-neutral ones turned it red, one printing *"CNAME dropped from the publish set"* about a
  line that copies CNAME, and both also broke the sibling link check because it held a **second
  copy** of the same regex. Derived now: every command in the staging script is classified
  (`cp` publishes, `mkdir _site` does not, anything else throws), each copy must land at the top
  level of `_site`, the set must be exactly five, and the uploaded `path:` must be that directory.
  No live defect. 11 breaks, 6 GREENS, falsifiable both ways and both measured. **Tenth
  consecutive night of this repo's recurring defect, in a tenth file — and the first night a
  candidate was rejected on a measurement**: Invariant 6's `[6]` check is wrong in both directions
  too, but `tests/smoke.mjs` §52 was run against a patched copy and caught all five of its breaks,
  so claiming a production hole there would have been over-claiming.
  · → park: shipped; belongs to no live thread.

- 2026-11-27 · nightly · **The gate check guarding "the harness cannot write to production" was
  two unanchored regexes plus two literal call-site matches — and it is the one property in this
  repo whose violation has ALREADY shipped.** From 2026-09-07 to 09-16 every CI run inserted real
  rows into production `events` (291, 251 carrying Playwright's impossible `iPhone OS 15_0` +
  `Version/18.0` pair), and every activation figure since is still recorded as inflated by that
  cohort. Measured before the rewrite, seven edits that put the suite back on the real project
  were green: `neutralizeSupabase` neutered to `return html;` (one line, restores the defect
  verbatim), the host swap dropped, **the neutral host repointed at the real project** (green
  because `/\.invalid'/` matched the `EXPECTED_NETWORK` list 100 lines down), the scratch page
  written **before** it is neutralised, `buildOpsScratch`'s call left as a **comment**, and either
  self-guard removed. Red on two renames that change nothing. Five derived properties plus three
  anti-vacuity floors now: the
  neutraliser is found by **what it does** (a `*.supabase.co` → `.invalid` swap), that swap must be
  reachable, both self-guards must throw, and the pages are derived from the **writes** so a third
  scratch page is covered the day it lands. First `sourceType:'module'` parse in the gate (3 → 4
  parses, 24 → 25 walks). No live defect: both pages are neutralised today. 10 breaks (9 net), 3
  GREENS, falsifiable both ways and both measured. Ninth consecutive night of this repo's
  recurring defect, in a ninth file.
  · → park: shipped; belongs to no live thread.
- 2026-11-26 · nightly · **The unload-telemetry gate check was four unanchored regexes printing
  four property-words, and it was wrong in BOTH directions: seven of eight realistic breaks left
  the gate green, all three behaviour-neutral edits turned it red** — the subject is the only
  channel that reports a visit ENDING, and one of its four mechanisms (`keepalive`) also carries
  her **data**. Measured before the rewrite: `endSession` never *called* from the unload flush,
  `return;` at its top, **either** keepalive sender losing the flag alone (they shared one regex,
  and the `user_data` half is the 2026-10-03 `AbortError` restored on her data), `viaBeacon`
  ignored with the pinned call site intact, the `ob_step` guard comparing `n > 0` (142 rows in
  production say that stage fires), and the `pagehide` listeners never registered at all — all
  green. Red on renaming a local `uid`, hoisting the `-1` ref sentinel to a constant, and
  annotating `flushClientErrors(uid, /* viaBeacon */ true)` — which produced a failure reading
  "the error buffer no longer flushes on unload" about a line that still flushes it. Six derived
  clauses now, one shared walk; anything unresolvable throws. No live defect: all four mechanisms
  are intact today, so this is a regression guard, not a fix. 18 breaks, 3 GREENS, falsifiable
  both ways and both measured (neuter: 0 of 19 breaks still red, 21/21 greens green; restore the
  old regexes: clean page still green, exactly the 3 new GREENS red). Eighth consecutive night of
  this repo's recurring defect, in an eighth file.
  · → park: shipped; belongs to no live thread.
- 2026-11-25 · nightly · **Invariant 1's gate check was five substrings printing four
  property-words, and it was wrong in BOTH directions: seven realistic app-breaking edits left
  the gate green, three behaviour-neutral edits turned it red** — the invariant with
  `Detect: none` and a blast radius of every WebKit device, iPhone Chrome included. Measured
  before the rewrite: `withTimeout` neutered to the identity function (one line, removes the
  WebKit race from every call site at once), `return;` atop the watchdog callback (restores the
  infinite spinner verbatim), `createClient` unguarded with the guard left as a **comment**,
  `__logClientError` no-opped, `__bootError` assignments removed, the watchdog bumped to 30s with
  an unrelated 8s timer elsewhere, and the getSession race dropped at the call site — all green.
  Red on hoisting either timeout to a named constant and on `window.supabase?.createClient`.
  Both inline scripts are parsed now; `withTimeout` must BE a race, and the watchdog is
  identified by the error screen it writes rather than by its delay. No live defect: all three
  mechanisms are intact today, so this is a regression guard, not a fix. 22 breaks (one per
  `must()`), 3 GREENS, falsifiable both ways (neuter the check: 0 breaks still red, 21/21 greens
  green). One new row caught a vacuous assertion of its own before it shipped — second time in
  three nights. Seventh consecutive night of this repo's recurring defect, in a seventh file.
  · → park: shipped; belongs to no live thread.
- 2026-11-24 · nightly · **Invariant 9's gate check was one unanchored `includes()` printing
  `present`; five realistic `deploy.yml` edits that stop EVERY deploy left the gate green** —
  the branch line commented out, `branches:` turned into `branches-ignore:` (the one that fails
  *open*), `push:` turned into `pull_request:`, a `paths:` filter, and the `on:` block gutted to
  `workflow_dispatch:` with the name surviving in a job `if:`. All measured before the rewrite.
  The `on:` and `concurrency:` blocks are parsed now, and a fourth clause holds
  `cancel-in-progress: true` — the structural fix for the 72-hour nine-commit October stall that
  CLAUDE.md calls a standing property of this deploy path and that **nothing in this repo had
  ever read** (`grep -rn cancel-in-progress scripts/ tests/` → nothing). No live defect: the
  workflow is correct today, so this is a regression guard, not a fix. 16 breaks (15 new), 8
  GREENS, falsifiable both ways (neuter the check: 0 breaks still red, 8/8 greens green). Sixth consecutive night of this repo's recurring defect, in a sixth
  file. · → park: shipped; belongs to no live thread.
- 2026-11-23 · nightly · **the 8-minute gate meta-test was blamed on a 1MB file copy; it was 15
  redundant Babel transforms, and one had been printing a wrong number for eight nights** — last
  night named the symlink fix as owner-free work, so this run measured it first: the file copy is
  **6 ms** per break (0.1% of the run) while the gate subprocess is **6,018 ms**. Cause was ten
  AST walks each running their own `Babel.transform(…, presets:['react'])` on the same 512KB
  script, 15 times. The walks were also reading 69% synthesized nodes, and a plugin visitor
  double-fires inside JSX attributes, so Invariant 5's check printed `45 sites` against a true
  **35**. One shared AST per source; sites keyed on node offset. Gate 6.03s → 2.65s, meta-test
  ~8min → 4m7s, 100 → 104 assertions. No live defect in any invariant.
  Belongs to no live thread; the gate-hardening band this is the seventeenth of has no seat.
  Worth a decision: this band has now run seventeen nights because `## Queue` holds nothing
  unblocked that does not need Pat.

- 2026-11-22 · nightly · **Invariant 4's gate check was one unanchored regex printing the word
  `present`** — the only invariant here with a live production signal, and it earned that signal
  by breaking cloud sync for every signed-in user for 47 silent days. Its check read one known
  line; the invariant names **two** write paths to `user_data`. Six realistic 23505-forever edits
  were measured against the old clause and **six** left the gate green (two of them covered at
  runtime by smoke §33, four by nothing at all), while two behaviour-neutral formatting edits
  turned it **red** — it pinned the payload's property order and the options object's spacing.
  The write-site set is derived now, 12 breaks + 3 GREENS, falsifiable both ways. No live defect.
  Belongs to no live thread; the gate-hardening band this is the sixteenth of has no seat.

- 2026-11-21 · nightly · **every HTML-injection sink in the ops console except one spelling passed
  the gate** — `ops.html` renders rows typed by the public into a feedback box, and the clause
  standing for its own header (*"NOTHING HERE IS TRUSTED TO BE SAFE TO RENDER AS HTML"*) was a
  regex for `.innerHTML =`. Six realistic edits were measured against it and **all six** left the
  gate green, including `n.innerHTML += text` — one character past the regex, and the likeliest
  edit on an inbox page. The blast radius is not defence-in-depth: `is_ops_admin()` decides who
  may read the rows, not what a row may do once read, and `ops.html` is same-origin *on purpose*,
  so injected script runs in the origin holding `user_data` and the auth token, in front of the
  two admins, from a string anyone on the internet can insert. Replaced with a parsed walk (four
  detectors, two anti-vacuity floors), eight breaks, **two new GREENS**, no live sink found. ·
  **two for the chief of staff:** (a) **fifteenth consecutive night** on the one repo-wide shape —
  a printed claim that covers less than it says — and the second in a row where the claim was a
  *word* rather than a number, which is the cheaper kind to let stand; (b) the GREENS earned
  themselves tonight rather than being carried: the repair anyone would reach for here (widen the
  regex) is **green on the clean baseline**, so the two new GREENS are the only rows in the suite
  that catch it. That is now twice in three nights that the false-positive direction, not the
  break direction, was the load-bearing half. · → _no outcome yet_

- 2026-11-20 · nightly · **the publish set ships six SRI-pinned scripts and the gate counted
  five** — `ops.html` loads supabase-js with its own `integrity` attribute, a second copy of the
  app's pin on the same origin, and nothing read it. Three of four measured edits left the gate
  green, including **deleting the attribute outright**, which is the one that fails open: a third
  party's JavaScript then executes unverified in the origin that holds `user_data` and the auth
  session. Gated as identity against `index.html`'s row (url + hash), five breaks, a third GREEN,
  no bad hash found. **Also tonight, and the bigger item for the committee:** Courtney's second
  load landed 11-19 18:13 and gave the first production reading of #219's sync-plan counts —
  feed **107**, plan **50**, **7 cards**. Every judgement in the repo about how heavy that sheet
  is was made off the feed count and was off by one to two orders of magnitude. She spent 41
  seconds on a seven-tap sheet and imported nothing, for the fourth load running, and still has
  not taken either sync opt-out. That is a product question, not a nightly one — belongs with T3
  or a dedicated session.

- 2026-11-19 · nightly · **the gate printed the word `self-contained` for `privacy.html`, and the
  word was a regex over two attribute spellings of one scheme** — that property is the whole
  reason the page ships with **no CSP at all**, and it backs the URL on the Google OAuth consent
  screen. Four realistic edits were measured against the old clause and all four left the gate
  printing `All 21 mechanical checks passed`: a `@font-face` webfont through CSS `url()`, an
  `@import` of a third-party stylesheet, a **single-quoted** `<script src='https://plausible.io/…'>`
  — an analytics script on the privacy notice, with no CSP to block it — and a protocol-relative
  tracking pixel. It now walks the content: every attribute the browser fetches (any quoting, any
  scheme; `<a href>` exempt, because a link is a navigation), every `url()`/`@import` in its CSS,
  no `<script>`/`<iframe>`/`<object>`/`<embed>` tag at all, and an anti-vacuity floor. No remote
  reference was found, so it is a regression guard. · **three for the chief of staff:** (a)
  **thirteenth consecutive night** on the one repo-wide shape — a printed claim that covers less
  than it says — and tonight's instance had no number in it at all, just a word, which is the
  cheaper kind to let stand; (b) the meta-test gained its **first two GREENS**: assertions that an
  ordinary edit must leave the gate *green*, because a false positive gets a check **weakened** by
  whoever meets it, and the first is justified on a measurement (a walk that counts `<a href>` as
  a fetch passes today's clean page, so the clean baseline cannot see it) — worth copying to the
  other suites; (c) **CABINET MISSED fires for the tenth night** with the brief at **18.3 days**
  against an 8-day switch, `docs/cos/now.md` still says *Updated 2026-11-02* — **seventeen
  days** — and the queue has had no unblocked build item that does not need Pat for **thirteen**
  nights, three blockers still being one-line workflow edits waiting on one visit. · → outcome
  pending

- 2026-11-18 · nightly · **the worker check now covers the bytes production serves, not just the
  ones in the repo** — last night's §62 proved the *committed* `pdf.worker.min.js` is npm's pinned
  build and stated plainly that it never fetches badgebudget.com; the live half was **one hand-run
  `curl`, one night, nothing re-checking it**. `deploy_watch.mjs` had excluded that file since it
  was written, behind a scope line reading *"a megabyte, and it has never changed"* — the same
  sentence as "nothing has read a byte of the copy real users execute". It is the fourth hashed
  file now, so the chain **npm's build = the committed file = what production serves** is closed
  at both ends on every nightly. Measured live: 1,087,212 bytes, identical, no bad byte. A second
  finding fell out: every file was hashed from `await res.text()`, so the comparison was of a
  **re-encoding of a decode** of the response (live worker 1,087,212 bytes vs 1,087,181
  characters; index.html 579,910 vs 578,622) — all four read as bytes now, and the risk that
  removes is a false `UNKNOWN_BUILD`, never a false `LIVE`. 23 assertions in a suite CI runs
  (98 → 121), eight measured breaks. · **three for the chief of staff:** (a) **twelfth
  consecutive night** on the one repo-wide shape — a printed word that counts less than it claims
  — and tonight's was *last night's own deferral*, which is the queue working rather than a new
  coincidence; (b) the queue has had **no unblocked build item that does not need Pat for twelve
  nights**, and three of the blockers are still **one-line workflow edits waiting on one visit**
  (the gate meta-test, the dashboard-snapshot suite, #209's `cp terms.html _site/`); (c)
  **CABINET MISSED fires for the ninth night** with the brief at **16.8 days** against an 8-day
  switch, and `docs/cos/now.md` still says *Updated 2026-11-02* — **sixteen days**, un-updated
  for the thirteenth night because #209 rewrites T2's whole block. · → outcome pending

- 2026-11-17 · nightly · **the last script in this app that ran with no integrity check of any
  kind now has one** — the gate printed `worker agrees` for `pdf.worker.min.js`, and "agrees" was
  **two substrings read out of 1,087,212 bytes**: pdf.js's own version guard and the literal
  `"3.11.174"`. Nothing in this repo had compared the shipped worker to the build its pin names.
  `pdfjs-dist` ships a **same-version** `legacy/build/` worker that carries both strings, differs
  by **46,448 bytes**, and leaves the gate printing `All 21 mechanical checks passed` — measured,
  not argued, and it passes §10's real-PDF drive too because the legacy worker *works*.
  `tests/smoke.mjs` §62, ten assertions, six measured breaks, four of which leave the gate green.
  No bad byte was found: this is a regression guard like §54, not a fix. · **three for the chief
  of staff:** (a) **eleventh consecutive night** on the one repo-wide shape — a printed number or
  word that counts less than it claims — and tonight it was the *same* `[2]` check band §60
  corrected 48 hours earlier, one file over, which is the strongest argument yet that this is a
  systematic property of how checks get written here rather than a run of coincidences; (b) the
  queue has had **no unblocked build item that does not need Pat for eleven nights** — every one
  of those nights has been filled by this audit search, which is productive but is not the plan,
  and three of the blockers are **one-line workflow edits waiting on one visit** (the gate
  meta-test, the dashboard-snapshot suite, #209's `cp terms.html _site/`); (c) **CABINET MISSED
  fires for the eighth night** with the brief at **15.8 days** against an 8-day switch, and
  `docs/cos/now.md` still says *Updated 2026-11-02* — the one page Pat is meant to read is
  **fifteen days stale**, un-updated for the twelfth night because #209 rewrites T2's whole block.
  · → outcome pending

- 2026-11-16 · nightly · **the FIRST item here with a live-user trigger, not a file audit — needs
  Pat's eyes more than the chief of staff's** — **Courtney loaded the app at 2026-11-15 23:23 UTC,
  26 days after her last visit, and was gone in 4 seconds.** Cold load, the stepper opened on a
  feed that found changes (`ics_sync_done {events:109}`), `session_end {secs:4, shifts:69}`, zero
  imports. Two things make it the first load worth reading rather than counting: (a) it is her
  **first ever load of a build carrying either sync opt-out switch** (banner 10-21, stepper
  10-22), so `ics_autosync_pref`'s zero rows have stopped being fully expected; (b) the first
  proxy call did **not** `422` this time, which is evidence against the HTML-interstitial
  hypothesis the P2 has been waiting on. · tonight's build is the thing that makes the next such
  load readable: `ics_sync_done` reported the size of the **feed** and six places in the repo read
  it as the size of the **plan**, which a 2026-10-10 `ics_import_done {shown:6, skipped:46}`
  against `events:127` disproves outright — 52 items, not 127. The row now carries
  `pending`/`cards`/`classify`/`updates`/`removals` (`tests/smoke.mjs` §61, 17 assertions, eight
  measured breaks). · **three for the chief of staff:** (a) **tenth consecutive night** on the
  same repo-wide shape — a printed number counting something other than what it is read as — and
  this is the first time that shape cost a *product* judgement rather than a test claim, which is
  the argument for naming it as a pattern; (b) resist the temptation to redesign the cold-load
  door off one 4-second visit — the number that would justify it does not exist for her yet;
  (c) **CABINET MISSED fires for the seventh night** (`brief.md` 15.0 days) and `now.md` is
  fourteen days stale because #209 rewrites T2's block — the fourteenth filing of the same
  decision: gate the build on an over-age brief, or retire the claim. · → **open**

- 2026-11-15 · nightly · **belongs to no thread — park or file as a standing CTO item** —
  Invariant 2's gate counted five `integrity` ATTRIBUTES and printed `5/5 pinned + hashed`;
  nothing had ever read a byte of those five CDN files, and the smoke suite strips every
  `integrity` attribute by construction. A hash copied from the wrong row is a total silent
  outage — the script never runs, the watchdog screen shows, and `Detect: none`. Now
  `tests/smoke.mjs` §60: four of five pins verified against the bytes npm ships, the fifth
  exempt with its exemption asserted (jsDelivr generates `supabase.min.js`). 23 assertions,
  twelve measured breaks. **Ninth consecutive night of the same repo-wide shape** — a true
  sentence with no mechanism under it, and a printed number that was counting something else.

- 2026-11-14 · nightly · **belongs to no thread — park or file as a standing CTO item** —
  Invariant 5's gate was a hardcoded list of six key literals printing `6/6 intact`; the app uses
  **eight**. The set is now derived by an AST walk (eight clauses, seven new breaks, measured both
  directions; suite 55 → 62). The two keys it found are cosmetic dismissal flags — the finding is
  that the gate could not have found them. **One real load-bearing catch inside it:** the `::` in
  `nursingWagePlannerData::<uid>` had never been checked, and a changed separator orphans every
  signed-in user's failed-save backup. · **two things for the chief of staff:** (a) this is the
  **fourth consecutive night** on the same class of defect — a true sentence with no mechanism
  under it (11-11 publish set, 11-12 suite roster, 11-13 RLS clause, tonight the key list) — which
  is worth naming as a pattern rather than fixing one file at a time; (b) **CABINET MISSED fires
  for the fifth night** (`brief.md` 13.0 days) and `now.md` is twelve days stale because #209
  rewrites T2's block — the twelfth filing of the same decision: gate the build on an over-age
  brief, or retire the claim. · → **open**

- 2026-11-13 · nightly · **attaches to T2 `legitimacy`** — Invariant 13's RLS clause had no
  mechanism and, by its own `Verify` line, no reproducible check at all (`rls_audit.js` is not in
  git). It decides whether the iCal feed URL — a bearer credential — is readable by the public
  anon key in `index.html`, and a leak there is silent by construction. New
  `scripts/access_watch.mjs` reads the production catalog and grades 16 rules across
  `ical_subscriptions`, `user_data`, `events`, `feedback`, `ops_admins` and the five `ops_*`
  functions; classifier is `tests/smoke.mjs` §59 (27 assertions, eight measured breaks), put in
  the suite CI runs rather than a fourth orphan suite. **First run: TIGHT, 16/16 — the clause
  holds, which nothing in this repo had ever established.** · **three things for the chief of
  staff:** (a) one real finding to route — `anon` holds **TRUNCATE** on `user_data` and the swap
  tables, and TRUNCATE escapes RLS, so the only control today is that PostgREST has no route to
  it; the fix is a one-line revoke but it is production DDL and needs a dedicated session (Risk
  seat); (b) **CABINET MISSED fires for the fourth night** (`brief.md` 11.6 days) and the
  dead-man's-switch decision is now **eleven** nights unanswered — tonight's build is the third
  consecutive instance of the same class, a true sentence with no mechanism under it, so the
  pattern is the finding; (c) PR #209 is **7.3 days** open and has blocked `docs/cos/now.md` for
  an **eighth** night — the one page Pat reads still says "Updated 2026-11-02".

- 2026-11-12 · nightly · belongs to no live thread (T1/T2/T3) — a test-coverage fix of the same
  class as the last two nights, one suite over: `tests/smoke.mjs` ended with
  `==== smoke: 922 passed / 0 failed ====` and **nothing had ever compared that number to what was
  supposed to run**, so a deleted `if (want(n))` guard, a renumbered section, or a `SMOKE_ONLY`
  leaked into the environment all exit 0 with whole sections never run. That is the hole
  `check_build.mjs` closed for itself on 2026-10-27, still open in the suite CI actually binds on.
  New section 58: a hand-declared roster of 57 sections, run outside `want()`, failing if a section
  never ran, if a section ran and asserted **nothing**, or if the roster and the file's own guards
  disagree either way. Suite 922 → 935, six measured breaks. · **two things for the chief of
  staff:** (a) **CABINET MISSED fires for the third night** (`brief.md` 10.8 days) and the
  dead-man's-switch decision has now been filed unanswered **ten** nights — which tonight's build
  makes concrete rather than rhetorical: a mechanism that only prints a line is the exact defect
  just fixed in two suites, and this one is still open; (b) PR #209 is **6.3 days** open, its CI is
  **red on purpose** since last night's check named `terms.html`, and it has blocked
  `docs/cos/now.md` for a **seventh** consecutive night — the one page Pat reads still says
  "Updated 2026-11-02", ten days stale, because a PR needing two one-line owner edits is sitting
  unmerged.

- 2026-11-11 · nightly · touches T2 but is not T2 work — a deploy-correctness gate: Invariant 8
  asserted the publish set is *exactly* five files and never that those five are **enough**, so a
  published page could link to a file `deploy.yml` never copies. New `check_build.mjs` check 21
  (roster 20 → 21, meta-test 51 → 55, four measured breaks), and the `[8]` tag — shared by two
  checks since 2026-09-13 with *neither* break pinning a label — is pinned now. · **two things for
  the chief of staff:** (a) **PR #209's CI is now red, correctly**: it adds a Settings link to
  `terms.html`, copies the file into the harness tree, and never adds it to the publish set, so
  merging it as it stands ships a 404 on a legal page. The fix is two lines, both Pat's tier (`cp
  terms.html _site/` in the workflow, which agents cannot edit, plus `'terms.html'` in the gate's
  `expected`), and that makes **three** one-line workflow edits now waiting on one visit from him —
  the other two being the gate meta-test and the dashboard-inventory suite; (b) **CABINET MISSED
  fires for the second night** (`brief.md` 9.8 days) and #209 has blocked `docs/cos/now.md` for a
  **sixth** consecutive night — the one page Pat reads still says "Updated 2026-11-02", nine days
  stale. Nine nights of filing the same dead-man's-switch decision unanswered is the answer to
  whether a notify line is a mechanism.

- 2026-11-10 · nightly · belongs to no live thread (T1/T2/T3) — a gate-coverage fix: last night's
  event-inventory rewrite shipped its regress guard in `scripts/test_dashboard_snapshot.mjs`, a
  suite **CI does not run**, so "simplify this back to a grep" would have been caught by nothing on
  a PR. Moved behind `check_build.mjs` as check 20 (roster 19 → 20, meta-test 46 → 51, five
  measured breaks). Found and closed a pre-existing hole on the way: `events` is now a shared tag
  and its two older breaks had no label pin, so a break failing the *wrong* row counted as a win —
  the exact defect the 10-30 run fixed for the `[2]` band, quietly reappeared. · **two things for
  the chief of staff:** (a) **CABINET MISSED fires tonight** — `brief.md` is 8.8 days old, the
  first firing since the 11-01 cabinet, and the decision it was meant to force (*gate the build on
  an over-age brief, or retire the dead-man's-switch claim*) has now been filed unanswered eight
  nights running; a notify line that has never once changed anyone's behaviour is not a mechanism;
  (b) PR #209 is **4.3 days** open and has blocked `docs/cos/now.md` for a **fifth** consecutive
  night — the one page Pat reads says "Updated 2026-11-02", eight days stale, because a mergeable
  PR is sitting unmerged. Saying so four times has not merged it.

- 2026-11-09 · nightly · belongs to no live thread (T1/T2/T3) — an observability fix with a
  doc correction attached: the ops dashboard's event inventory was a grep that could not see four
  of the app's `track()` shapes, so `dead_events` — *which shipped feature has nobody touched* —
  **structurally could not name the telemetry of the raise (#187) or dated pay items (#191)**, the
  two newest money features, both of which have zero rows. Four firing names (`ob_view`,
  `ob_answer`, `ob_back`, `session_end`) were also outside the list. Now an AST walk; 63 names, was
  55; new suite `scripts/test_dashboard_snapshot.mjs` 44/0, nine breaks measured. · **two things
  for the chief of staff:** (a) this closes a claim BACKLOG.md carried for **six nights** — that
  the raise shipped with no telemetry — which was false from the start and survived because it was
  checked with the same grep whose blind spot was the subject; worth one line in the brief on
  re-checking a premise, not just an overlap; (b) PR #209's review has now blocked
  `docs/cos/now.md` from being updated for **four consecutive nights** (it still says "Updated
  2026-11-02"), so the one page Pat reads is seven days stale because a mergeable PR is sitting
  unmerged — that is a decision, not a chore.

- 2026-11-06 · nightly (second run of the day) · belongs to no live thread (T1/T2/T3) — a tooling
  honesty fix: `deploy_watch.mjs` named a commit it could not know for **eight consecutive
  nights** (`privacy.html`/`ops.html` reported as "serving" a drifting 2026-10-08/09 commit, for
  files unchanged since 2026-09-24), because containers here clone **shallow** and a shallow
  boundary commit looks to `git log` like the commit that added every file in its tree. Verdict
  was always right; the attribution never was. Shipped tonight, `scripts/test_deploy_watch.mjs`
  98/0, seven breaks measured. · **two things for the chief of staff:** (a) PR #209's open review
  was nearly force-pushed over by the loop's shared working branch — tonight dodged it with a
  per-session branch, but the standing rule is Pat's call; (b) eight nights of a known-false
  figure being re-explained in prose rather than fixed is the same shape as the CABINET MISSED
  line under-reporting for thirteen — worth one decision covering both.

- 2026-11-03 · nightly · belongs to no live thread (T1/T2/T3) — an observability fix: since #191
  crossed Babel's 500,000-byte inline-script threshold on 2026-11-01, **every load filed a
  `client_error` row** carrying a benign Babel formatting note, which is the only channel that
  fires on a real fault (Invariant 4's 23505s, Invariant 2's blocked CDN script). Shipped tonight,
  filtered at the mirror, `tests/smoke.mjs` §57. · **for the CTO seat if it wants a standing
  item:** a feature-sized commit silently broke the fault channel and nothing but a groom's
  fifteen-night flat reading caught it — worth deciding whether that reading should be a check
  rather than a habit.

## Parked

- 2026-10-12 · cos · status page with a phone capture box (artifact + `db`) · → park: build after
  the first cabinet proves the brief is worth reading; until then capture is `/cos <idea>`.
- 2026-10-12 · cos · gate check that a diff inside `@core` regions is number-moving unless the
  equality check is green · → attach: CTO queue item 1 (failure mode 6 in the pre-mortem).

Outcomes given at the 2026-11-01 cabinet:

- 2026-11-01 · session BadgeBudget nightly · harness must test the pins the app ships (#205) ·
  → park: shipped. Its second point — nine nights with no buildable `## Queue` item — → attach: D4.
- 2026-10-31 · session BadgeBudget nightly · pdf.js worker must match its pin (#204) · → park:
  shipped. Its question (should an over-age brief fail the gate?) → closed: no — the switch fired
  correctly every night; the cause was the cabinet routine's missing push access (brief, red flag 2).
- 2026-10-30 · session BadgeBudget nightly · CSP must cover every loaded host (#203) · → park: shipped.
- 2026-10-29 · session BadgeBudget nightly · .ics parser keeps no titles, gated (#202) · → park: shipped.
- 2026-10-28 · session BadgeBudget nightly · URL paths redacted from `client_error` (#201) · → park:
  shipped; spot-checked live at the 11-01 cabinet.
- 2026-10-27 · session BadgeBudget nightly · the gate's own roster + meta-test (#200) · → park:
  shipped; the one-line `ci.yml` addition still waits on Pat (agents cannot edit workflows).
- 2026-10-26 · session BadgeBudget nightly · Invariant 13 feed-URL guard (#199) · → park: shipped.
- 2026-10-25 · session BadgeBudget nightly · discover Chromium instead of pinning it (#198) · → park: shipped.
- 2026-10-24 · session BadgeBudget nightly · .ics round-trip test, §52 · → park: shipped.
- 2026-10-23 · session BadgeBudget nightly · 320pt wordmark P3 withdrawn, assertion restored · → park: done.
- 2026-10-22 · session BadgeBudget nightly · manual-sync opt-out on the import stepper · → attach:
  brief red flag 1 — `ics_autosync_pref` has 0 rows ever; she went quiet 10-20.
- 2026-10-21 · session BadgeBudget nightly · manual-sync opt-out on the re-sync banner · → attach:
  brief red flag 1, same evidence.
- 2026-10-20 · session BadgeBudget nightly · §30 font-dependent assertion replaced · → park:
  superseded by 10-23.
- 2026-10-19 · session BadgeBudget nightly · `deploy_watch` fetches before judging · → park: shipped.
- 2026-10-18 · session BadgeBudget nightly · empty-day save fix, §48 · → park: shipped; device
  classifier stays in `BACKLOG.md`.
- 2026-10-17 · session Courtney's raise · effective-dated rates · → attach: T3; merged as #187 (D2).
- 2026-10-17 · session BadgeBudget nightly · paystub empty-parse counted · → park: shipped.
- 2026-10-16 · session BadgeBudget nightly · manual-sync switch in Settings · → park: shipped.
- 2026-10-15 · session BadgeBudget nightly · deleted synced shift remembers its uid · → park: shipped.
- 2026-10-14 · session BadgeBudget nightly · paystub photo refusal · → park: shipped; her two
  wording notes are in `BACKLOG.md` → Queue.
- 2026-10-13 · session BadgeBudget nightly · paystub worker failed 3× on a real phone · → park: no
  `paystub_failed` row since 10-13 (query at 11-01 cabinet); reopen on the next one.
