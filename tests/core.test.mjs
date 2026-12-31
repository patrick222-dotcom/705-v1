#!/usr/bin/env node
/* Node unit tests for the pure domain core, imported from the module scripts/extract_core.mjs
   generates out of index.html's @core regions. No browser, no network: this is the copy of the
   math the MCP gateway will import, so these tests are the gateway's wage probes.

   The first block repeats tests/smoke.mjs §1's wage probes on purpose — same inputs, same
   expected figures — so a divergence between the in-browser globals and the extracted module
   shows up as one suite green and the other red. The rest pin what only the module adds:
   periodPaycheck (the hero's figure) and keepRatioOf (the preview ratio).

   Usage: node tests/core.test.mjs
          CORE_MODULE=/path/to/copy.mjs node tests/core.test.mjs   # negative-test a mutated copy */
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const modPath = process.env.CORE_MODULE
  ? resolve(process.env.CORE_MODULE)
  : join(ROOT, 'supabase/functions/_shared/badgebudget-core.mjs');
const C = await import(pathToFileURL(modPath).href);

let pass = 0, fail = 0;
let ID_DIFFS, ID_TAX, ID_KEYS, ID_SH, WANT_ID;   // the deployed-build identity fixture, set where it is defined
const near = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
function ok(name, cond, detail = ''){
  if(cond){ pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name}${detail ? '  — ' + detail : ''}`); }
}

/* ---- the smoke §1 wage probes, against the extracted module ----------------------------- */
const flat5 = { type: 'flat', amount: 5 };
ok('wage: hourlyRate base', C.hourlyRate(50, null) === 50);
ok('wage: hourlyRate multiplier 1.5x', C.hourlyRate(50, { type: 'multiplier', amount: 1.5 }) === 75);
ok('wage: hourlyRate percent +10%', near(C.hourlyRate(50, { type: 'percent', amount: 10 }), 55));
ok('wage: hourlyRate flat +$5', C.hourlyRate(50, flat5) === 55);
ok('wage: shiftGross 12h @ $50', C.shiftGross(50, null, { hours: 12, bonusType: 'none' }) === 600);
ok('wage: shiftGross 12h @ $50 + $5 diff', C.shiftGross(50, flat5, { hours: 12, bonusType: 'none' }) === 660);
{
  const ot = C.shiftGross(50, flat5, { hours: 12, bonusType: 'none', isOvertime: true });
  ok('wage: OT pays 1.5x the DIFFERENTIAL-inclusive rate', ot === 990, `expected 990, got ${ot}`);
}
ok('wage: charge bonus $3/hr stacks', C.shiftGross(50, null, { hours: 12, bonusType: 'charge' }) === 636);
ok('wage: custom bonus is flat, not per-hour',
  C.shiftGross(50, null, { hours: 12, bonusType: 'custom', customBonus: '100' }) === 700);
{
  const n = C.computeNet(1000, { ficaType: 'standard', federalTaxRate: 12, stateTaxRate: 5,
    pretaxDeductions: 100, posttaxDeductions: 50, customWithholdings: [] });
  ok('wage: computeNet FICA on gross, income tax on gross-pretax',
    near(n.fica, 76.5) && near(n.fed, 108) && near(n.st, 45) && near(n.net, 620.5),
    `fica=${n.fica} fed=${n.fed} st=${n.st} net=${n.net}`);
}

/* ---- roundCents: commercial rounding, half AWAY FROM ZERO ----------------------------------
   Found 2026-12-02 by the mutation band at the foot of this file: `roundCents` carries an
   explicit negative branch -- `x < 0 ? -Math.round(-x) : Math.round(x)` -- and replacing the
   whole thing with a plain `Math.round(x)` left all 175 assertions GREEN, while swapping it for
   `Math.floor` or `Math.ceil` was caught by seven. So the branch was the one line of the cents
   helpers no fixture reached: every amount that reaches it in the probes above is positive.
   `Math.round` alone rounds -0.5 toward +Infinity (`Math.round(-0.5)` is -0, not -1), which is
   the "silently favour one direction on negative adjustments" the helper's own comment names.
   Asserted directly on the exported helper, because the shortest route to a negative cents
   figure through periodPaycheck is a contrived blob and the property is about the helper. */
ok('cents: roundCents is half away from zero, positive', C.roundCents(0.5) === 1 && C.roundCents(1.5) === 2,
  `${C.roundCents(0.5)}, ${C.roundCents(1.5)}`);
ok('cents: roundCents is half away from zero, NEGATIVE (Math.round alone gives -0 and -1)',
  C.roundCents(-0.5) === -1 && C.roundCents(-1.5) === -2, `${C.roundCents(-0.5)}, ${C.roundCents(-1.5)}`);
ok('cents: roundCents does not floor or ceil', C.roundCents(2.4) === 2 && C.roundCents(-2.4) === -2,
  `${C.roundCents(2.4)}, ${C.roundCents(-2.4)}`);
ok('cents: roundCents leaves whole cents alone, both signs',
  C.roundCents(7) === 7 && C.roundCents(-7) === -7 && C.roundCents(0) === 0);

/* ---- periodPaycheck: the hero figure, hoisted out of App's calc() on 2026-10-07 --------- */
const taxes = { ficaType: 'standard', ficaPct: '', federalTaxRate: 10, stateTaxRate: 0,
  pretaxDeductions: 0, posttaxDeductions: 0, customWithholdings: [] };
const diffs = { base: { type: 'dollar', amount: 0 }, night: { type: 'dollar', amount: 5 } };
const job = C.makeJob({ id: 'job-1', baseRate: 50, differentials: diffs });
const shift = (shiftType, hours = 12, extra = {}) => ({ id: Math.random(), shiftType, hours,
  bonusType: 'none', customBonus: 0, isOvertime: false, ...extra });
// A Mon–Sun week, 2026-10-05 .. 2026-10-11, inside one 14-day period.
const week = ['2026-10-05','2026-10-06','2026-10-07','2026-10-08','2026-10-09','2026-10-10','2026-10-11'];
{
  const p = C.periodPaycheck({
    shifts: { '2026-10-05': [shift('night')], '2026-10-07': [shift('night')],
              '2026-11-30': [shift('night')] },                    // outside the period: ignored
    dayEvents: { '2026-10-09': [{ kind: 'pto', hours: 8 }],
                 '2026-10-10': [{ kind: 'education', hours: 8 }] }, // not PTO: unpaid here
    dateKeys: week, baseRate: 50, differentials: diffs, taxInputs: taxes, job });
  // 2 × 12h × $55 = 1320, PTO 8h × $50 base (no differential) = 400 → gross 1720; 32h, no OT.
  // FICA 7.65% = 131.58, fed 10% = 172.00 → net 1416.42.
  ok('period: gross = in-period shifts at diff rate + PTO at base, out-of-period excluded',
    near(p.gross, 1720), `gross=${p.gross}`);
  ok('period: hours count shifts and PTO', p.hours === 32, `hours=${p.hours}`);
  ok('period: net matches computeNet on that gross', near(p.net, 1416.42) && near(p.fica, 131.58),
    `net=${p.net} fica=${p.fica}`);
  ok('period: carries the overtime record and work period', p.ot && p.ot.premiumCents === 0
    && p.otWorkPeriod === job.workPeriod, JSON.stringify(p.ot));
}
{
  // Four 12h base shifts in one FLSA week = 48h: 8h past 40 earn half the regular rate on top.
  const p = C.periodPaycheck({
    shifts: Object.fromEntries(week.slice(0, 4).map(k => [k, [shift('base')]])),
    dayEvents: {}, dateKeys: week, baseRate: 50, differentials: diffs, taxInputs: taxes, job });
  ok('period: 48h week adds the overtime premium (4×600 + 0.5×50×8 = 2600)',
    near(p.gross, 2600) && p.ot.premiumCents === 20000, `gross=${p.gross} premium=${p.ot.premiumCents}`);
}

/* ---- keepRatioOf: the preview ratio, hoisted out of App on 2026-10-07 --------------------- */
ok('keep: standard FICA + fed 10 + state 5 → 0.7735',
  near(C.keepRatioOf({ ...taxes, stateTaxRate: 5 }), 0.7735));
ok('keep: percent withholding counts, flat-dollar does not',
  near(C.keepRatioOf({ ...taxes, stateTaxRate: 5, customWithholdings: [
    { type: 'percent', amount: '2' }, { type: 'dollar', amount: '40' }] }), 0.7535));
ok('keep: never negative', C.keepRatioOf({ ...taxes, federalTaxRate: 120 }) === 0);

/* ---- sanitizeData: the gateway reads the same blob the app does --------------------------- */
{
  const d = C.sanitizeData({ shifts: { '2026-10-05': [shift('night')], bad: 'x' }, goals: 'nope' });
  ok('sanitize: keeps a valid shift day', Array.isArray(d.shifts && d.shifts['2026-10-05'])
    && d.shifts['2026-10-05'].length === 1);
  ok('sanitize: drops a non-date shift key', !(d.shifts && 'bad' in d.shifts));
}

/* ---- migrateDiffColor: a shift color she never picked follows the default ----------------
   2026-12-31. The glyph legibility pass moved four of DIFF_DEFAULTS' colors, and `color` is
   PERSISTED and user-editable, so the table alone reaches new users only -- every existing device
   keeps the hex in its own blob. This is the mechanism that carries them, and it is the one thing
   in that pass that WRITES to her data, so it is unit-tested here rather than left to the DOM.
   Two properties and they pull against each other: a value she never chose has to move, and a
   value she DID choose must never be touched. The list-per-key is what makes the first true for
   a device that skipped a pass; `indexOf` over that list is what keeps the second. */
{
  const mig = (k, color) => C.migrateDiffColor(k, { name: 'x', amount: 7, type: 'dollar', active: true, color });
  /* The four this pass moved: the 2026-10-03 default is superseded, so it follows. */
  for (const [k, was] of [['base', '#9A9082'], ['weekend-day', '#B65D45'],
                          ['holiday', '#D9A33C'], ['bonus-incentive', '#11A86B']]) {
    ok(`diff-color: a saved ${k} still on its superseded default follows to ${C.DIFF_DEFAULTS[k].color}`,
      mig(k, was).color === C.DIFF_DEFAULTS[k].color, `${was} -> ${mig(k, was).color}`);
  }
  /* The PRE-2026-10-03 hex is still in each list, so a device that skipped that pass lands on
     today's value in one step rather than on the 10-03 one. This is the clause a list buys and a
     single hex cannot: replace the list with only the newest entry and these four go red. */
  for (const [k, ancient] of [['base', '#8A93A6'], ['weekend-day', '#FF6B5C'],
                              ['holiday', '#F5A524'], ['night', '#5B4FE9']]) {
    ok(`diff-color: a device that skipped 2026-10-03 lands on today's ${k}, not on the 10-03 one`,
      mig(k, ancient).color === C.DIFF_DEFAULTS[k].color, `${ancient} -> ${mig(k, ancient).color}`);
  }
  /* CONTROL, and the reason the list may not hold the live default: a color she PICKED is hers. */
  ok('diff-color: CONTROL — a color she picked herself is left exactly as she set it',
    mig('holiday', '#123456').color === '#123456' && mig('base', '#FF00FF').color === '#FF00FF');
  /* CONTROL: the types that already cleared AA were not moved, so their saved value is a no-op. */
  ok('diff-color: CONTROL — night and weekend-eve kept their ink, so a saved copy is untouched',
    mig('night', '#34452A').color === '#34452A' && mig('weekend-eve', '#8C4A38').color === '#8C4A38');
  /* CONTROL, and this is hard line 4: nothing but `color` may move. */
  {
    const before = { name: 'Holiday', amount: 1.5, type: 'multiplier', active: false, color: '#D9A33C', odd: 9 };
    const after = C.migrateDiffColor('holiday', before);
    ok('diff-color: CONTROL — amount, type, active and any unknown field survive the migration',
      after.amount === 1.5 && after.type === 'multiplier' && after.active === false && after.odd === 9
      && before.color === '#D9A33C',
      JSON.stringify(after));
  }
  /* Case-insensitive, because Settings writes `<input type=color>`'s lowercase value back. */
  ok('diff-color: a lowercase saved hex still matches its superseded default',
    mig('holiday', '#d9a33c').color === C.DIFF_DEFAULTS.holiday.color);
  /* A key with no list and no `custom-` prefix is left alone, and `overtime` is deliberately one
     of them: it is excluded from the shift-type chips, so it never renders as text. */
  ok('diff-color: CONTROL — overtime has no superseded list, so its saved color is untouched',
    mig('overtime', '#11A86B').color === '#11A86B' && C.DIFF_DEFAULTS.overtime.color === '#11A86B');
  /* The custom-* branch is unchanged by the list rewrite; it keyed on one hex and still does. */
  ok('diff-color: a custom differential still on the old indigo follows to CUSTOM_DIFF_COLOR',
    C.migrateDiffColor('custom-1', { color: '#5B4FE9' }).color === C.CUSTOM_DIFF_COLOR);
  ok('diff-color: a row with no color string is returned unchanged',
    C.migrateDiffColor('holiday', { amount: 1 }).color === undefined
    && C.migrateDiffColor('holiday', null) === null);
  /* THE INVARIANT THE LISTS MUST KEEP: no key may list its own live default. A list that grows to
     contain it stops being a record of what was replaced, and the control above (a hand-picked
     color is hers) silently weakens for any nurse who picked today's value on purpose. */
  ok('diff-color: no key lists its own live default as superseded',
    Object.entries(C.PREV_DIFF_COLORS).every(([k, list]) => Array.isArray(list)
      && list.length > 0
      && !(C.DIFF_DEFAULTS[k] && list.map((x) => x.toUpperCase()).includes(C.DIFF_DEFAULTS[k].color.toUpperCase()))),
    JSON.stringify(C.PREV_DIFF_COLORS));
}

/* ---- onboarding v2: personas are starting values, and Healthcare IS today's defaults ------
   The literals below are the app's defaults as of 2026-10-10 (App's useState initializers and
   resetToDefaults, before they were pointed at the preset). Written out by hand on purpose: a
   test comparing the preset to DIFF_DEFAULTS or to itself could never fail. */
const TODAY_DEFAULTS = {
  baseRate: 65.15, federalTaxRate: 12, stateTaxRate: 2.5, pretaxDeductions: 0, pretaxHealth: 0, posttaxDeductions: 0,
  ficaType: 'standard', ficaPct: 7.65, workPeriod: '40', otMethod: 'regular-rate',
  mealBreakMins: 30, mealBreakMode: 'included',
  differentials: {
    'base':           { name: 'Day (regular)',   amount: 0,    type: 'dollar',     active: true,  color: '#6B665C' },
    'night':          { name: 'Night',           amount: 10,   type: 'dollar',     active: true,  color: '#34452A' },
    'weekday-eve':    { name: 'Weekday evening', amount: 3,    type: 'dollar',     active: false, color: '#6E665A' },
    'weekend-day':    { name: 'Weekend day',     amount: 11.5, type: 'dollar',     active: true,  color: '#6B3324' },
    'weekend-eve':    { name: 'Weekend night',   amount: 16.5, type: 'dollar',     active: true,  color: '#8C4A38' },
    'holiday':        { name: 'Holiday',         amount: 1.5,  type: 'multiplier', active: true,  color: '#8A5A05' },
    'overtime':       { name: 'Overtime (1.5×)', amount: 1.5,  type: 'multiplier', active: true,  color: '#11A86B' },
    'bonus-incentive':{ name: 'Bonus incentive', amount: 15,   type: 'dollar',     active: true,  color: '#0B5D3C' },
  },
};
{
  const H = C.PERSONA_PRESETS.healthcare;
  const payFields = Object.keys(TODAY_DEFAULTS);
  const picked = Object.fromEntries(payFields.map((k) => [k, H[k]]));
  ok('persona: the Healthcare preset equals today\'s defaults exactly (every pay input + every differential)',
    JSON.stringify(picked) === JSON.stringify(TODAY_DEFAULTS),
    payFields.filter((k) => JSON.stringify(H[k]) !== JSON.stringify(TODAY_DEFAULTS[k])).join(', '));
  ok('persona: the preset carries no field the pay math reads beyond those (no hidden rule)',
    Object.keys(H).filter((k) => !payFields.includes(k)).sort().join(',') === 'cards,extras,sampleMix',
    Object.keys(H).join(','));
  ok('persona: only Healthcare and Other hourly exist — no police or fire tiles yet',
    JSON.stringify(C.PERSONA_IDS) === '["healthcare","other"]' && Object.keys(C.PERSONA_PRESETS).length === 2);
  ok('persona: an unknown id falls back to Healthcare, never to undefined',
    C.personaPreset('police') === H && C.personaPreset(undefined) === H && C.personaPreset('other') === C.PERSONA_PRESETS.other);
  const O = C.PERSONA_PRESETS.other;
  ok('persona: Other hourly shares the user-level taxes (a persona never moves tax)',
    ['federalTaxRate', 'stateTaxRate', 'pretaxDeductions', 'pretaxHealth', 'posttaxDeductions', 'ficaType', 'ficaPct']
      .every((k) => O[k] === H[k]));
}

/* ---- seeding: today's sample fortnight is unchanged, and the funnel's shapes are input only --- */
const strip = (m) => JSON.stringify(Object.fromEntries(Object.entries(m).map(([k, a]) =>
  [k, a.map(({ id, ...rest }) => rest)])));
{
  const start = '2026-10-04';   // a Sunday, so the weekend inference is exercised
  const legacy = C.buildSampleShifts(start);
  // Hand-written: what the pre-2026-10-10 buildSampleShifts returned for this start.
  const expect = {};
  [[1, 'night'], [2, 'base'], [3, 'night'], [8, 'base'], [9, 'night'], [10, 'base']].forEach(([off, t]) => {
    const d = new Date(2026, 9, 4 + off);
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    expect[k] = [{ shiftType: t, hours: 12, bonusType: 'none', customBonus: 0, isOvertime: false, patternId: '__sample__' }];
  });
  ok('seed: buildSampleShifts(start) with no opts is exactly today\'s six 12h shifts', strip(legacy) === JSON.stringify(expect),
    strip(legacy).slice(0, 160));
  const sat = C.buildSampleShifts('2026-10-09');   // Friday start: days 1 and 9 are Saturdays
  ok('seed: the weekend inference still applies', sat['2026-10-10'][0].shiftType === 'weekend-day'
    && sat['2026-10-18'][0].shiftType === 'weekend-day', JSON.stringify(Object.values(sat).map((a) => a[0].shiftType)));
  const hc = C.buildSampleShifts(start, C.obSeedOpts(12, 'ft', C.PERSONA_PRESETS.healthcare.sampleMix, { diffs: true, holiday: true }));
  ok('seed: Healthcare · 12h · Full-time seeds today\'s fortnight, shift for shift', strip(hc) === strip(legacy));
  const hours = (m) => Object.values(m).reduce((a, arr) => a + arr.reduce((b, s) => b + s.hours, 0), 0);
  ok('seed: Full-time 3×12 is 72 hours a pay period, not 80', hours(hc) === 72, String(hours(hc)));
  const table = [];
  for (const st of C.WORK_STATUSES) for (const h of C.OB_SHIFT_LENGTHS) {
    const o = C.obSeedOpts(h, st, 'rotating', { diffs: true });
    table.push(`${st}${h}:${o.perWeek * h * 2}`);
  }
  ok('seed: hours per period across status × length match the spec table',
    table.join(' ') === 'ft8:80 ft10:80 ft12:72 pt8:48 pt10:40 pt12:48 prn8:16 prn10:20 prn12:24', table.join(' '));
  ok('seed: differentials off -> no seeded night or weekend shift (an inactive chip is still priced)',
    C.obSeedOpts(12, 'ft', 'rotating', { diffs: false }).mix === 'days'
      && Object.values(C.buildSampleShifts(start, C.obSeedOpts(12, 'ft', 'rotating', { diffs: false })))
        .every((a) => a[0].shiftType === 'base'));
  ok('seed: Other hourly seeds day shifts whatever its toggles say',
    C.obSeedOpts(8, 'pt', C.PERSONA_PRESETS.other.sampleMix, { diffs: true, evenings: true }).mix === 'days');

  /* No seeded fortnight carries overtime under the 40-hour week both presets use. */
  const days14 = Array.from({ length: 14 }, (_, i) => { const d = new Date(2026, 9, 4 + i);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  const withOt = [];
  for (const st of C.WORK_STATUSES) for (const h of C.OB_SHIFT_LENGTHS) {
    const sh = C.buildSampleShifts(start, C.obSeedOpts(h, st, 'rotating', { diffs: true }));
    const j = C.makeJob({ id: 'job-1', baseRate: 30, differentials: TODAY_DEFAULTS.differentials, workPeriod: '40' });
    const p = C.periodPaycheck({ shifts: sh, dayEvents: {}, dateKeys: days14, baseRate: 30,
      differentials: TODAY_DEFAULTS.differentials, taxInputs: taxes, job: j });
    if (p.ot.premiumCents !== 0) withOt.push(`${st}${h}`);
  }
  ok('seed: no status × length seeds overtime under the 40-hour week', withOt.length === 0, withOt.join(','));

  /* The Healthcare path's number is today's number: price the seeded fortnight once with the
     preset and once with the hand-written literals above. */
  const price = (src, sh) => {
    const j = C.makeJob({ id: 'job-1', baseRate: src.baseRate, differentials: src.differentials,
      workPeriod: src.workPeriod, otMethod: src.otMethod, mealBreakMins: src.mealBreakMins, mealBreakMode: src.mealBreakMode });
    return C.periodPaycheck({ shifts: sh, dayEvents: {}, dateKeys: days14, baseRate: src.baseRate,
      differentials: src.differentials, job: j, taxInputs: { ficaType: src.ficaType, ficaPct: src.ficaPct,
        federalTaxRate: src.federalTaxRate, stateTaxRate: src.stateTaxRate, pretaxDeductions: src.pretaxDeductions,
        posttaxDeductions: src.posttaxDeductions, customWithholdings: [] } });
  };
  const viaPreset = price(C.PERSONA_PRESETS.healthcare, hc), viaToday = price(TODAY_DEFAULTS, legacy);
  ok('seed: Healthcare preset + its seed prices to today\'s sample paycheck to the cent',
    JSON.stringify(viaPreset) === JSON.stringify(viaToday) && viaToday.net > 0, `${viaPreset.net} vs ${viaToday.net}`);
  const oth = C.buildSampleShifts(start, C.obSeedOpts(8, 'ft', 'days', {}));
  const pOther = price(C.PERSONA_PRESETS.other, oth);
  ok('seed: Other hourly full-time 8h prices to rate × 80 h before tax (its differentials cannot reach it)',
    near(pOther.gross, 25 * 80), String(pOther.gross));
}

/* ---- the pay screen's inputs ----------------------------------------------------------------- */
ok('pay: salary converts on a 2,080-hour year, to the cent',
  C.salaryToHourly(91234) === 43.86 && C.salaryToHourly('85000') === 40.87, `${C.salaryToHourly(91234)} ${C.salaryToHourly('85000')}`);
ok('pay: a blank, negative or junk salary is no rate at all',
  C.salaryToHourly('') === 0 && C.salaryToHourly(-5) === 0 && C.salaryToHourly('abc') === 0 && C.salaryToHourly(Infinity) === 0);
{
  const on = C.obExtrasOn(C.PERSONA_PRESETS.healthcare.differentials);
  const onO = C.obExtrasOn(C.PERSONA_PRESETS.other.differentials);
  ok('extras: Healthcare starts with differentials and holiday on (today\'s defaults)', on.diffs && on.holiday, JSON.stringify(on));
  ok('extras: Other hourly starts with evenings + holiday on, weekends off', onO.evenings && onO.holiday && !onO.weekend, JSON.stringify(onO));
  const partial = { ...C.DIFF_DEFAULTS, 'weekend-eve': { ...C.DIFF_DEFAULTS['weekend-eve'], active: false } };
  ok('extras: an extra is on only when every differential it governs is active', C.obExtrasOn(partial).diffs === false);
}

/* ---- the three new saved fields go through the sanitizer's whitelist ----------------------- */
{
  const good = C.sanitizeData({ persona: 'other', workStatus: 'prn', union: 'unsure' });
  ok('sanitize: keeps a whitelisted persona, work status and union answer',
    good.persona === 'other' && good.workStatus === 'prn' && good.union === 'unsure', JSON.stringify(good));
  const bad = C.sanitizeData({ persona: 'police', workStatus: 'FT', union: true });
  ok('sanitize: drops anything off the whitelist rather than coercing it',
    !('persona' in bad) && !('workStatus' in bad) && !('union' in bad), JSON.stringify(bad));
  const odd = C.sanitizeData({ persona: { toString: () => 'healthcare' }, workStatus: ['ft'], union: 'constructor' });
  ok('sanitize: an object, array or prototype key is not an answer',
    !('persona' in odd) && !('workStatus' in odd) && !('union' in odd));
  ok('sanitize: a blob without them stays without them (never defaults to Healthcare)',
    !('persona' in C.sanitizeData({ baseRate: 40 })));
}

/* ---- syncManualOnly: the manual-sync preference (2026-10-16) ------------------------------- */
{
  /* A strict === true, not a truthy coercion. Everything that is not a literal true has to read
     as "leave auto-sync on", because that is what every blob written before 2026-10-16 means --
     and the failure direction matters: reading a stale or hostile blob as manual-only would
     silently stop a nurse's schedule syncing with nothing on screen to say so. */
  ok('sanitize: a literal true is kept', C.sanitizeData({ syncManualOnly: true }).syncManualOnly === true);
  ok('sanitize: a blob that never heard of the field reads as auto-sync on',
    C.sanitizeData({ baseRate: 40 }).syncManualOnly === false);
  const truthy = ['true', 1, 'yes', {}, [], 'manual'].map((v) => C.sanitizeData({ syncManualOnly: v }).syncManualOnly);
  ok('sanitize: nothing truthy-but-not-true turns auto-sync off',
    truthy.every((x) => x === false), JSON.stringify(truthy));
  ok('sanitize: and false stays false', C.sanitizeData({ syncManualOnly: false }).syncManualOnly === false);
  /* It is a preference, never a pay input: the same blob must price identically either way. */
  const base = { baseRate: 44, federalTaxRate: 12, stateTaxRate: 3.07, ficaWithholdingType: 'standard' };
  const a = C.sanitizeData({ ...base, syncManualOnly: true });
  const b = C.sanitizeData({ ...base, syncManualOnly: false });
  const strip = (o) => JSON.stringify({ ...o, syncManualOnly: null });
  ok('sanitize: the preference moves nothing else in the blob', strip(a) === strip(b), strip(a));
}

/* ---- the funnel's analytics whitelist -------------------------------------------------------- */
{
  const E = C.obEventProps;
  ok('events: every enumerated answer passes, exactly as sent',
    Object.entries(C.OB_ANSWERS).every(([q, as]) => as.every((a) => JSON.stringify(E('ob_answer', { q, a })) === JSON.stringify({ q, a }))));
  ok('events: a numeric shift length is sent as its enumerated string', JSON.stringify(E('ob_answer', { q: 'shift', a: 12 })) === '{"q":"shift","a":"12"}');
  ok('events: a typed rate, salary or dollar figure is never an answer',
    E('ob_answer', { q: 'pay', a: '43.21' }) === null && E('ob_answer', { q: 'pay', a: 91234 }) === null
      && E('ob_answer', { q: 'rate', a: 'hourly' }) === null && E('ob_answer', { q: 'shift', a: '$12' }) === null);
  ok('events: prototype keys are not questions', E('ob_answer', { q: 'constructor', a: 'on' }) === null
    && E('ob_answer', { q: '__proto__', a: 'on' }) === null && E('ob_answer', { q: 'toString', a: 'on' }) === null);
  ok('events: extra keys are stripped, not forwarded',
    JSON.stringify(E('ob_answer', { q: 'status', a: 'ft', rate: 43.21 })) === '{"q":"status","a":"ft"}'
      && JSON.stringify(E('ob_view', { screen: 'pay', net: 1234 })) === '{"screen":"pay"}');
  ok('events: ob_view / ob_back only name one of the seven screens',
    C.OB_SCREENS.every((s) => E('ob_view', { screen: s }) && E('ob_back', { from: s }))
      && E('ob_view', { screen: 'done' }) === null && E('ob_back', { from: 'Pay' }) === null && E('ob_view', null) === null);
  ok('events: obEventProps refuses every other event name', E('setup_completed', { mode: 'rough' }) === null);
}

/* ---- the configurable work period (session 2, 2026-10-10) --------------------------------------
   docs/pay-rule-patterns.md (c) priced one fortnight of each common police schedule at $45/h with
   NO overtime actually worked, and found the two settings that existed both invent some. Those
   ten cells are pinned first, exactly as the doc printed them, because '40' and '8-80' were not
   supposed to move by a cent. Then the point of the session: under "only overtime I mark" and
   under the 14-day law-enforcement 7(k) period, all five schedules carry zero. */
{
  const S = '2026-10-04';   // a Sunday, like the doc's fortnight
  const K = (n, from = S) => Array.from({ length: n }, (_, i) => { const d = C.parseISODate(from);
    return C.keyOfDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i)); });
  const SCHED = {
    '8h 5-2':      [8, 8, 8, 8, 8, 0, 0, 8, 8, 8, 8, 8, 0, 0],
    '4/10':        [10, 10, 10, 10, 0, 0, 0, 10, 10, 10, 10, 0, 0, 0],
    '3/3 10.5h':   [10.5, 10.5, 10.5, 0, 0, 0, 10.5, 10.5, 10.5, 0, 0, 0, 10.5, 10.5],
    '12h + Kelly': [12, 12, 12, 12, 0, 0, 0, 12, 12, 8, 0, 0, 0, 0],
    '12h Pitman':  [0, 12, 12, 0, 0, 12, 12, 12, 0, 0, 12, 12, 0, 0],
  };
  const shiftsOf = (hrs, from = S, flagIdx = -1) => { const k = K(hrs.length, from); const o = {};
    hrs.forEach((h, i) => { if (h) o[k[i]] = [{ id: i, shiftType: 'base', hours: h, bonusType: 'none', customBonus: 0, isOvertime: i === flagIdx }]; });
    return o; };
  const noTax = { ficaType: 'standard', ficaPct: 7.65, federalTaxRate: 0, stateTaxRate: 0, pretaxDeductions: 0, posttaxDeductions: 0, customWithholdings: [] };
  const pay = (shifts, jobOpts, keys = K(14)) => C.periodPaycheck({ shifts, dayEvents: {}, dateKeys: keys, baseRate: 45,
    differentials: {}, taxInputs: noTax, job: C.makeJob({ id: 'job-1', baseRate: 45, differentials: {}, ...jobOpts }) });
  const pct = (p, hrs) => (p.ot.premiumCents / 100 / (hrs.reduce((a, b) => a + b, 0) * 45) * 100).toFixed(1);

  const DOC = { '8h 5-2': ['0.0', '0.0'], '4/10': ['0.0', '10.0'], '3/3 10.5h': ['2.4', '11.9'],
    '12h + Kelly': ['5.0', '15.0'], '12h Pitman': ['4.8', '16.7'] };
  const got = Object.entries(SCHED).map(([n, h]) => `${n}:${pct(pay(shiftsOf(h), { workPeriod: '40' }), h)}/${pct(pay(shiftsOf(h), { workPeriod: '8-80' }), h)}`);
  const want = Object.entries(DOC).map(([n, [a, b]]) => `${n}:${a}/${b}`);
  ok('work period: the two old settings still invent exactly the phantom overtime pay-rule-patterns (c) measured',
    got.join(' ') === want.join(' '), got.join(' '));

  /* None of the five reaches 8/80's PERIOD half -- its daily half always wins -- so pin that half
     on its own: eleven 8-hour days is 88 h with no day over 8. */
  const elevenEights = [8, 8, 8, 8, 8, 8, 0, 8, 8, 8, 8, 8, 0, 0];
  const e880 = pay(shiftsOf(elevenEights), { workPeriod: '8-80' });
  ok('work period: 8/80\'s 80-hour half still counts on its own (eleven 8 h days = 8 h over)',
    e880.ot.otHours === 8 && e880.ot.premiumCents === 18000, `${e880.ot.otHours} h ${e880.ot.premiumCents}c`);

  const zero = (opts) => Object.entries(SCHED).filter(([, h]) => pay(shiftsOf(h), opts).ot.premiumCents !== 0).map(([n]) => n);
  ok('work period: "only overtime I mark" adds zero on 12 h Pitman, 12 h + Kelly, 3/3 10.5 h, 4/10 and 8 h 5-2',
    zero({ workPeriod: 'flagged' }).length === 0, zero({ workPeriod: 'flagged' }).join(','));
  ok('work period: so does the 14-day law-enforcement 7(k) period, 86 hours in 14 days',
    zero({ workPeriod: 'custom', otPeriodHours: 86, otPeriodDays: 14 }).length === 0,
    zero({ workPeriod: 'custom', otPeriodHours: 86, otPeriodDays: 14 }).join(','));

  /* A threshold is a threshold: a 7-day 7(k) period (43 h) on the Pitman's 48-hour week is REAL
     overtime under that contract -- 5 h at half of $45 -- not a phantom. */
  const k7 = pay(shiftsOf(SCHED['12h Pitman']), { workPeriod: 'custom', otPeriodHours: 43, otPeriodDays: 7 });
  ok('work period: a custom period uses its own threshold (Pitman under 43 in 7 = 5 h, $112.50)',
    k7.ot.otHours === 5 && k7.ot.premiumCents === 11250, `${k7.ot.otHours} h, ${k7.ot.premiumCents}c`);
  ok('work period: periodPaycheck reports the rule it priced with',
    JSON.stringify(k7.otRule) === JSON.stringify({ id: 'custom', days: 7, hours: 43, daily: null, anchor: null }), JSON.stringify(k7.otRule));

  /* A hand-marked shift is still paid 1.5x inside shiftGross under 'flagged'. */
  const fl = pay(shiftsOf(SCHED['12h Pitman'], S, 1), { workPeriod: 'flagged' });
  ok('work period: under "flagged", a marked shift is still paid 1.5x and nothing else is added',
    fl.ot.premiumCents === 0 && Math.round(fl.gross * 100) === (72 * 4500 + 12 * 6750), `gross ${fl.gross}`);

  /* 28 days: the period straddles two paychecks. Pitman twice is 168 h, under 171; one extra
     12-hour tour on a day off makes it 180, so 9 h at half of $45 -- and it lands in the
     paycheck whose dates hold the period's LAST day, reaching back for the first fortnight's hours. */
  const p28 = [...SCHED['12h Pitman'], ...SCHED['12h Pitman']];
  const extra = p28.slice(); extra[14] = 12;
  const job28 = { workPeriod: 'custom', otPeriodHours: 171, otPeriodDays: 28, otPeriodStart: S };
  const k28 = K(28);
  const a1 = pay(shiftsOf(p28), job28, k28.slice(0, 14)), a2 = pay(shiftsOf(p28), job28, k28.slice(14));
  ok('work period: Pitman on 171 in 28 days has no overtime in either paycheck',
    a1.ot.premiumCents === 0 && a2.ot.premiumCents === 0);
  const b1 = pay(shiftsOf(extra), job28, k28.slice(0, 14)), b2 = pay(shiftsOf(extra), job28, k28.slice(14));
  ok('work period: an extra tour inside a 28-day period is 9 h of overtime, in the paycheck that closes it',
    b1.ot.premiumCents === 0 && b2.ot.otHours === 9 && b2.ot.premiumCents === 20250 && b2.ot.periods[0].hours === 180,
    `first ${b1.ot.premiumCents}c, second ${b2.ot.otHours} h ${b2.ot.premiumCents}c over ${b2.ot.periods.map((x) => x.hours)}`);
  /* The same period read from a start date one fortnight earlier: now it closes in the FIRST
     paycheck of these 28 days, and the second has an open period that contributes nothing yet. */
  const shifted = { ...job28, otPeriodStart: K(1, '2026-09-20')[0] };
  const c1 = pay(shiftsOf(extra), shifted, k28.slice(0, 14)), c2 = pay(shiftsOf(extra), shifted, k28.slice(14));
  ok('work period: the start date decides which paycheck a period lands in',
    c1.ot.periods.length === 1 && c2.ot.periods.length === 0 && c2.ot.premiumCents === 0,
    `${c1.ot.periods.length} / ${c2.ot.periods.length}`);

  /* Without a start date a period that divides the fortnight lines up with it, like the 40-hour
     week always has: 80 in 14 days with no daily rule is 8/80 minus its daily half. */
  const c80 = pay(shiftsOf(SCHED['12h Pitman']), { workPeriod: 'custom', otPeriodHours: 80, otPeriodDays: 14 });
  ok('work period: 80 in 14 days has no daily rule -- Pitman is 4 h over, not 8/80\'s 28',
    c80.ot.otHours === 4, String(c80.ot.otHours));

  /* Flagged is at least as generous as the 7(k) period in the case the session doc asked about:
     a 12-hour officer working one extra tour. Marked, it earns 0.5 x 12 h on top of straight time;
     under 86 in 14 it earns 0.5 x 10 h. So "only overtime I mark" can ship on its own. */
  const pit = SCHED['12h Pitman'].slice(); pit[0] = 12;
  const marked = pay(shiftsOf(pit, S, 0), { workPeriod: 'flagged' });
  const k14 = pay(shiftsOf(pit), { workPeriod: 'custom', otPeriodHours: 86, otPeriodDays: 14 });
  ok('work period: an extra tour marked as overtime pays at least what 86-in-14 would ($4,590 vs $4,545)',
    Math.round(marked.gross * 100) === 459000 && Math.round(k14.gross * 100) === 454500, `${marked.gross} vs ${k14.gross}`);

  /* Safe defaults: an incomplete custom period is the 40-hour week -- never "no overtime". */
  const rules = [
    C.workPeriodRule(C.makeJob({ workPeriod: 'custom' })),
    C.workPeriodRule(C.makeJob({ workPeriod: 'custom', otPeriodHours: 86, otPeriodDays: 6 })),
    C.workPeriodRule(C.makeJob({ workPeriod: 'custom', otPeriodHours: 86, otPeriodDays: 29 })),
    C.workPeriodRule(C.makeJob({ workPeriod: 'custom', otPeriodHours: 200, otPeriodDays: 7 })),
    C.workPeriodRule(C.makeJob({ workPeriod: 'bogus' })),
  ].map((r) => r && r.id);
  ok('work period: a custom period missing or out of range falls back to the 40-hour week',
    rules.join(',') === '40,40,40,40,40', rules.join(','));
  ok('work period: "flagged" is the only rule with no derived overtime', C.workPeriodRule(C.makeJob({ workPeriod: 'flagged' })) === null);
  ok('work period: a bad start date is ignored, not guessed at',
    C.workPeriodRule(C.makeJob({ workPeriod: 'custom', otPeriodHours: 86, otPeriodDays: 14, otPeriodStart: '2026-02-30' })).anchor === null);

  /* Stray custom numbers on a '40' or '8-80' blob change nothing: the old settings ignore them. */
  const stray = { otPeriodHours: 10, otPeriodDays: 7, otPeriodStart: '2026-10-07' };
  ok('work period: custom fields are inert unless the work period is custom',
    JSON.stringify(pay(shiftsOf(SCHED['12h Pitman']), { workPeriod: '40', ...stray })) === JSON.stringify(pay(shiftsOf(SCHED['12h Pitman']), { workPeriod: '40' }))
      && JSON.stringify(pay(shiftsOf(SCHED['12h Pitman']), { workPeriod: '8-80', ...stray })) === JSON.stringify(pay(shiftsOf(SCHED['12h Pitman']), { workPeriod: '8-80' })));

  /* The sanitizer: whitelisted, dropped (never coerced) when out of range. */
  const keep = C.sanitizeData({ workPeriod: 'custom', otPeriodHours: '171', otPeriodDays: 28, otPeriodStart: '2026-09-20' });
  ok('sanitize: keeps a custom work period and its three numbers',
    keep.workPeriod === 'custom' && keep.otPeriodHours === 171 && keep.otPeriodDays === 28 && keep.otPeriodStart === '2026-09-20', JSON.stringify(keep));
  const drop = C.sanitizeData({ workPeriod: '7k', otPeriodHours: -4, otPeriodDays: 14.5, otPeriodStart: '2026-13-01' });
  ok('sanitize: drops an unknown work period and out-of-range numbers',
    !('workPeriod' in drop) && !('otPeriodHours' in drop) && !('otPeriodDays' in drop) && !('otPeriodStart' in drop), JSON.stringify(drop));
  ok('sanitize: "flagged" survives the whitelist', C.sanitizeData({ workPeriod: 'flagged' }).workPeriod === 'flagged');
  ok('sanitize: a pre-jobs blob\'s migrated job carries the custom period',
    C.sanitizeData({ workPeriod: 'custom', otPeriodHours: 86, otPeriodDays: 14 }).jobs[0].otPeriodHours === 86);
}

/* ---- FICA on pre-tax health premiums (2026-10-11, docs/fica-health-premium-spec.md) ---------
   Section 125 health/dental/vision premiums skip Social Security and Medicare; 401(k)/403(b)/
   457(b) deferrals do not. pretaxDeductions stays the retirement bucket; pretaxHealth is new. */
{
  const t0 = { ficaType: 'standard', federalTaxRate: 0, stateTaxRate: 0, pretaxDeductions: 0,
    posttaxDeductions: 0, customWithholdings: [] };
  /* The California police stub, period 2024-11-11..24 (docs/pay-rule-patterns.md (g)): a
     Medicare-only department, so FICA is a custom 1.45%. The printed line is $138.53. */
  const ca = { ...t0, ficaType: 'percent', ficaPct: 1.45 };
  const stub = C.computeNet(9820.04, { ...ca, pretaxHealth: 266.03 });
  ok('fica: the California stub\'s Medicare to the cent — 1.45% × ($9,820.04 − $266.03) = $138.53',
    stub.fica === 138.53, `got ${stub.fica}`);
  const wrongBucket = C.computeNet(9820.04, { ...ca, pretaxDeductions: 266.03 });
  ok('fica: the same $266.03 in the retirement bucket stays FICA wages ($142.39, the old figure)',
    wrongBucket.fica === 142.39, `got ${wrongBucket.fica}`);

  const ret = C.computeNet(1000, { ...t0, federalTaxRate: 10, stateTaxRate: 5, pretaxDeductions: 100 });
  ok('fica: retirement money is still FICA-taxed (7.65% of $1,000), income tax on $900',
    ret.fica === 76.5 && ret.fed === 90 && ret.st === 45 && ret.net === 688.5,
    `fica=${ret.fica} fed=${ret.fed} st=${ret.st} net=${ret.net}`);
  const hl = C.computeNet(1000, { ...t0, federalTaxRate: 10, stateTaxRate: 5, pretaxHealth: 100 });
  ok('fica: a health premium skips both — FICA on $900 ($68.85), income tax on $900',
    hl.fica === 68.85 && hl.fed === 90 && hl.st === 45 && hl.net === 696.15 && hl.health === 100 && hl.pre === 0,
    `fica=${hl.fica} fed=${hl.fed} st=${hl.st} net=${hl.net} health=${hl.health}`);
  const both = C.computeNet(2000, { ...t0, federalTaxRate: 10, pretaxDeductions: 150, pretaxHealth: 200,
    customWithholdings: [{ type: 'percent', amount: 2 }] });
  /* FICA base 1,800; income-tax base 1,650: the two bases stay apart. */
  ok('fica: both buckets at once keep two bases — FICA on gross−health, income tax on gross−both',
    both.fica === 137.7 && both.fed === 165 && both.cw === 33 && both.pre === 150 && both.health === 200,
    `fica=${both.fica} fed=${both.fed} cw=${both.cw} pre=${both.pre} health=${both.health}`);
  ok('fica: a negative premium can never raise a base',
    JSON.stringify(C.computeNet(1000, { ...t0, pretaxHealth: -500 })) === JSON.stringify(C.computeNet(1000, t0)));

  /* An existing blob prices identically. Each literal is the pre-change computeNet output for the
     fixture, captured from the extracted module at 3532234 before any edit, written out by hand
     so the comparison cannot be against itself. The only new key is `health`, and it is 0. */
  const BEFORE = [
    [1000, { ficaType: 'standard', federalTaxRate: 12, stateTaxRate: 5, pretaxDeductions: 100, posttaxDeductions: 50, customWithholdings: [] },
      {"gross":1000,"nonTaxable":0,"total":1000,"fica":76.5,"fed":108,"st":45,"cw":0,"ded":379.5,"net":620.5,"pre":100,"post":50,"pct":62}],
    [1590.94, { ficaType:'standard', federalTaxRate:11, stateTaxRate:4.25, pretaxDeductions:95.5, posttaxDeductions:12.75, customWithholdings:[{type:'percent',amount:2.5},{type:'dollar',amount:33.33}] },
      {"gross":1590.94,"nonTaxable":0,"total":1590.94,"fica":121.71,"fed":164.5,"st":63.56,"cw":70.72,"ded":528.74,"net":1062.2,"pre":95.5,"post":12.75,"pct":67}],
    [2600, { ficaType:'percent', ficaPct:6.2, federalTaxRate:12, stateTaxRate:3, pretaxDeductions:200, posttaxDeductions:75, customWithholdings:[{type:'percent',amount:5}] },
      {"gross":2600,"nonTaxable":0,"total":2600,"fica":161.2,"fed":288,"st":72,"cw":120,"ded":916.2,"net":1683.8,"pre":200,"post":75,"pct":65}],
    [0, { ficaType:'standard', federalTaxRate:12, stateTaxRate:2.5, pretaxDeductions:260, posttaxDeductions:40, customWithholdings:[] },
      {"gross":0,"nonTaxable":0,"total":0,"fica":0,"fed":0,"st":0,"cw":0,"ded":300,"net":0,"pre":0,"post":0,"pct":0}],
    [{taxable:3096, nonTaxable:1442}, { ficaType:'standard', federalTaxRate:10, stateTaxRate:3, pretaxDeductions:150, posttaxDeductions:0, customWithholdings:[] },
      {"gross":3096,"nonTaxable":1442,"total":4538,"fica":236.84,"fed":294.6,"st":88.38,"cw":0,"ded":769.82,"net":3768.18,"pre":150,"post":0,"pct":83}],
  ];
  const moved = [];
  BEFORE.forEach(([g, t, want], i) => {
    // through the sanitizer too, as a saved blob would arrive: no pretaxHealth key at all
    const s = C.sanitizeData({ ...t, ficaWithholdingType: t.ficaType, ficaWithholdingPercent: t.ficaPct });
    const got = C.computeNet(g, { ...t, pretaxHealth: s.pretaxHealth });
    const extra = Object.keys(got).filter((k) => !(k in want));
    if (Object.keys(want).some((k) => got[k] !== want[k]) || extra.join() !== 'health' || got.health !== 0)
      moved.push(`#${i}: ${JSON.stringify(got)}`);
  });
  ok('fica: a blob saved before the field existed prices identically, key for key (5 fixtures)',
    moved.length === 0, moved.join(' | '));

  /* The Breakdown still sums when the deductions run past what gross can absorb. */
  /* $300 gross: FICA on $100 = $7.65, no income tax; $292.35 is left for the flat rows, so
     retirement shows $150, health is capped at $142.35 and post-tax at $0. */
  const cap = C.computeNet(300, { ...t0, federalTaxRate: 10, pretaxDeductions: 150, pretaxHealth: 200, posttaxDeductions: 100 });
  const rows = Math.round((cap.pre + cap.health + cap.post + cap.fica + cap.fed + cap.st + cap.cw + cap.net) * 100);
  ok('fica: capped rows (retirement, health, post-tax) + taxes + net = gross',
    rows === 30000 && cap.pre === 150 && cap.health === 142.35 && cap.post === 0 && cap.fica === 7.65, JSON.stringify(cap));

  /* The sanitizer: finite and >= 0 only. */
  const sv = (v) => C.sanitizeData({ pretaxHealth: v }).pretaxHealth;
  ok('sanitize: keeps a premium (number or numeric string)', sv(266.03) === 266.03 && sv('50') === 50 && sv(0) === 0);
  ok('sanitize: drops a negative, NaN, junk or infinite premium',
    [-5, NaN, 'abc', Infinity].every((v) => sv(v) === undefined), [-5, NaN, 'abc', Infinity].map(sv).join(','));
  ok('sanitize: a blob without the field carries no premium', !('pretaxHealth' in C.sanitizeData({ pretaxDeductions: 100 })));
  ok('fica: keepRatioOf stays rates-only — a premium does not move the preview ratio',
    C.keepRatioOf({ ...t0, federalTaxRate: 12, stateTaxRate: 3, pretaxHealth: 266 }) === C.keepRatioOf({ ...t0, federalTaxRate: 12, stateTaxRate: 3 }));
}

/* ---- pay events: per-shift multiplier + minimum hours (session 3, 2026-10-11) -------------
   docs/pay-events-spec.md. Every figure below is hand-computed in the comment beside it. */
{
  const ev = (hours, extra = {}) => ({ shiftType: 'base', hours, bonusType: 'none', customBonus: 0, isOvertime: false, ...extra });
  const g = (rate, s) => C.shiftGross(rate, null, s);
  // 1 h in court on a 3 h minimum at 1.5x, $45: 3 x 45 x 1.5 = 202.50 (logged at actual: 67.50)
  ok('events: court 1 h worked, 3 h minimum, 1.5x pays 3 h', g(45, ev(1, { isOvertime: true, minHours: 3, payEvent: 'court' })) === 202.5,
    String(g(45, ev(1, { isOvertime: true, minHours: 3, payEvent: 'court' }))));
  // Portland court, 5 h minimum (43.6.4): 5 x 45 x 1.5 = 337.50
  ok('events: Portland court, 5 h minimum', g(45, ev(1, { isOvertime: true, minHours: 5, payEvent: 'court' })) === 337.5);
  // Cleveland call-in, 4 h minimum (10 ¶14f), 2 h worked at $40: 4 x 40 x 1.5 = 240.00
  ok('events: Cleveland call-in, 4 h minimum, 2 h worked', g(40, ev(2, { isOvertime: true, minHours: 4, payEvent: 'callback' })) === 240);
  // Philadelphia court at 2.5x, 2 h minimum, 1 h worked, $44.52: 2 x 44.52 x 2.5 = 222.60
  ok('events: Philadelphia court at 2.5x', g(44.52, ev(1, { isOvertime: true, otMult: 2.5, minHours: 2, payEvent: 'court' })) === 222.6,
    String(g(44.52, ev(1, { isOvertime: true, otMult: 2.5, minHours: 2, payEvent: 'court' }))));
  // worked past the minimum: 5 h on a 3 h minimum pays the 5 h, 5 x 45 x 1.5 = 337.50
  ok('events: hours worked past the minimum are paid as worked', g(45, ev(5, { isOvertime: true, minHours: 3 })) === 337.5);
  // a minimum at straight time (not marked overtime): 4 x 40 = 160
  ok('events: a minimum at straight time', g(40, ev(1, { minHours: 4, payEvent: 'callback' })) === 160);
  // the multiplier alone: 12 h at 2x, $50 + $5 night = 12 x 55 x 2 = 1320
  ok('events: 2x on the differential-inclusive rate', C.shiftGross(50, flat5, { hours: 12, bonusType: 'none', isOvertime: true, otMult: 2 }) === 1320);
  // per-hour add-ons stay on hours worked: court 1 h on 3 h min + charge $3/h = 202.50 + 3 = 205.50
  ok('events: a per-hour add-on is paid on hours worked, not the minimum',
    g(45, ev(1, { isOvertime: true, minHours: 3, bonusType: 'charge' })) === 205.5);
  // otMult without isOvertime does nothing: 12 x 50 = 600
  ok('events: a multiplier on an unmarked shift is ignored', g(50, ev(12, { otMult: 2.5 })) === 600);
  // out-of-range multipliers read as 1.5 at price time, too (the draft is unsanitized)
  ok('events: an out-of-range multiplier prices as 1.5x', [1.2, 4.5, 'x', NaN, -2].every((m) => g(50, ev(12, { isOvertime: true, otMult: m })) === 900));
  ok('events: the top-up figure is the minimum beyond hours worked (202.50 - 67.50)',
    C.minimumTopUpCents(4500, null, ev(1, { isOvertime: true, minHours: 3 })) === 13500
    && C.minimumTopUpCents(4500, null, ev(5, { isOvertime: true, minHours: 3 })) === 0
    && C.minimumTopUpCents(4500, null, ev(1, { isOvertime: true })) === 0);

  /* (b) 29 CFR 778.221(b)'s own week: $12/h, overtime past 40, 8 h Mon-Fri, 1 h overtime Monday,
     then a call-back on Friday: 2 h worked on a 3 h minimum at time and one-half. "the 43 actual
     hours (not 44) are counted as working time". Pay: 480 + 18 + 54 = $552, no further premium. */
  const mon = ['2026-10-05','2026-10-06','2026-10-07','2026-10-08','2026-10-09','2026-10-10','2026-10-11'];
  const cfrWeek = (markMonday) => {
    const sh = {};
    mon.slice(0, 5).forEach((k) => { sh[k] = [ev(8)]; });
    sh[mon[0]].push(ev(1, { isOvertime: markMonday }));
    sh[mon[4]].push(ev(2, { isOvertime: true, minHours: 3, payEvent: 'callback' }));
    return sh;
  };
  const cfrJob = C.makeJob({ id: 'job-1', baseRate: 12, differentials: {}, workPeriod: '40' });
  const t0 = { ficaType: 'none', federalTaxRate: 0, stateTaxRate: 0, pretaxDeductions: 0, posttaxDeductions: 0, customWithholdings: [] };
  const run = (sh) => C.periodPaycheck({ shifts: sh, dayEvents: {}, dateKeys: mon, baseRate: 12, differentials: {}, taxInputs: t0, job: cfrJob });
  const a = run(cfrWeek(true));
  ok('events (b): 778.221(b) week — $552, 43 hours, no derived premium',
    a.gross === 552 && a.hours === 43 && a.ot.premiumCents === 0 && a.ot.otHours === 0, JSON.stringify([a.gross, a.hours, a.ot.premiumCents]));
  // 778.221(b): "plus an extra sum of $18 paid by reason of the provision for minimum call-back pay"
  ok('events (b): the call-back minimum shows as the regulation\'s $18 extra sum, on one shift',
    a.minTopUp.cents === 1800 && a.minTopUp.shifts === 1, JSON.stringify(a.minTopUp));
  /* Same week with Monday's extra hour left unmarked: 43 h worked, 2 marked, so 1 derived hour,
     at half the regular rate. The regular rate is 516 / 43 = $12.00 -> premium $6.00. Counting the
     unworked hour would make it 2 derived hours ($12); putting the $12 top-up in the regular rate
     would make it 528 / 43 / 2 = $6.14. */
  const b = run(cfrWeek(false));
  ok('events (b): with a derived hour, premium is exactly $6.00 at a $12.00 regular rate',
    b.ot.premiumCents === 600 && b.ot.otHours === 1 && b.ot.periods[0].regularRateCents === 1200,
    JSON.stringify([b.ot.premiumCents, b.ot.otHours, b.ot.periods[0] && b.ot.periods[0].regularRateCents]));

  /* (c) a 2.5x hour is never also given a derived premium: four 10 h days + one 12 h shift marked
     2.5x = 52 h under the 40-hour week. 40 x 45 + 12 x 45 x 2.5 = 1800 + 1350 = 3150, premium 0. */
  const cj = C.makeJob({ id: 'job-1', baseRate: 45, differentials: {}, workPeriod: '40' });
  const csh = {}; mon.slice(0, 4).forEach((k) => { csh[k] = [ev(10)]; }); csh[mon[4]] = [ev(12, { isOvertime: true, otMult: 2.5 })];
  const c = C.periodPaycheck({ shifts: csh, dayEvents: {}, dateKeys: mon, baseRate: 45, differentials: {}, taxInputs: t0, job: cj });
  ok('events (c): a 2.5x shift in a 52 h week adds no derived premium for its hours',
    c.gross === 3150 && c.ot.premiumCents === 0, JSON.stringify([c.gross, c.ot.premiumCents]));

  /* The sanitizer: shifts, templates and pattern cells. Out of range is DROPPED, never clamped. */
  const sh1 = (x) => C.sanitizeData({ shifts: { '2026-10-05': [{ ...ev(1), ...x }] } }).shifts['2026-10-05'][0];
  const k1 = sh1({ isOvertime: true, otMult: 2.5, minHours: '3', payEvent: 'court' });
  ok('sanitize events: keeps an in-range multiplier, minimum (string coerced) and kind',
    k1.otMult === 2.5 && k1.minHours === 3 && k1.payEvent === 'court', JSON.stringify(k1));
  ok('sanitize events: rounds to 2 dp', sh1({ isOvertime: true, otMult: 1.8749, minHours: 2.333 }).otMult === 1.87
    && sh1({ minHours: 2.333 }).minHours === 2.33);
  ok('sanitize events: drops a multiplier on an unmarked shift', !('otMult' in sh1({ isOvertime: false, otMult: 2 })));
  ok('sanitize events: drops a multiplier at or below 1.5, above 4, or junk',
    [1.5, 1.2, 0, 4.01, 'abc', NaN, Infinity, null].every((m) => !('otMult' in sh1({ isOvertime: true, otMult: m }))));
  ok('sanitize events: keeps 4x, the top of the range', sh1({ isOvertime: true, otMult: 4 }).otMult === 4);
  ok('sanitize events: drops a minimum at or below 0, above 24, or junk',
    [0, -3, 24.5, 'abc', NaN, Infinity].every((h) => !('minHours' in sh1({ minHours: h }))));
  ok('sanitize events: drops an unknown kind', ['police', 'Court', 1, null].every((k) => !('payEvent' in sh1({ payEvent: k }))));
  ok('sanitize events: a shift without the fields gains none',
    ['otMult', 'minHours', 'payEvent'].every((f) => !(f in sh1({ isOvertime: true }))));
  const tp = C.sanitizeData({ templates: [{ id: 't1', name: 'Court', shiftType: 'base', hours: 1, bonusType: 'none', isOvertime: true, otMult: 2.5, minHours: 3, payEvent: 'court' },
    { id: 't2', name: 'Bad', shiftType: 'base', hours: 1, bonusType: 'none', isOvertime: false, otMult: 2.5, minHours: 99, payEvent: 'x' }] }).templates;
  ok('sanitize events: templates carry the three fields, and drop bad ones',
    tp[0].otMult === 2.5 && tp[0].minHours === 3 && tp[0].payEvent === 'court'
    && !('otMult' in tp[1]) && !('minHours' in tp[1]) && !('payEvent' in tp[1]), JSON.stringify(tp));
  const pc = C.sanitizeData({ patterns: [{ id: 'p', name: 'x', anchor: '2026-10-05',
    cells: [{ kind: 'fixed', shiftType: 'base', hours: 1, isOvertime: true, otMult: 2.5, minHours: 2 }, null] }] }).patterns[0].cells[0];
  ok('sanitize events: pattern cells carry the multiplier and minimum', pc.otMult === 2.5 && pc.minHours === 2, JSON.stringify(pc));
  const cs = C.patternCellToShift(pc, new Date(2026, 9, 5), {});
  ok('events: a painted cell prices like its template (2 h x 44.52 x 2.5 = 222.60)', C.shiftGross(44.52, null, cs) === 222.6, JSON.stringify(cs));

  /* Identity: shifts without the fields price exactly as the pre-change module did. Literals
     captured from 81c1954's extracted core (the deployed build) by running the same fixtures. */
  const idDiffs = { base: { type: 'dollar', amount: 0 }, night: { type: 'dollar', amount: 5 }, pct: { type: 'percent', amount: 10 }, mult: { type: 'multiplier', amount: 1.25 } };
  const S = [
    { shiftType: 'night', hours: 12, bonusType: 'none', isOvertime: true },
    { shiftType: 'pct', hours: 8.5, bonusType: 'charge', isOvertime: true },
    { shiftType: 'mult', hours: 12, bonusType: 'custom', customBonus: '75', isOvertime: false, noMeal: true },
    { shiftType: 'base', hours: 1, bonusType: 'preceptor', isOvertime: true },
    { shiftType: 'night', hours: 16, bonusType: 'oncall', isOvertime: false },
  ];
  const meal = C.makeJob({ mealBreakMins: 30, mealBreakMode: 'deducted' });
  const gotS = JSON.stringify(S.map((x) => [C.shiftGross(47.13, idDiffs[x.shiftType], x), C.shiftGross(47.13, idDiffs[x.shiftType], x, meal)]));
  ok('events identity: five shifts without the fields, with and without a meal rule', gotS === '[[938.34,899.24],[686.5,646.12],[781.95,781.95],[72.7,36.35],[914.08,885.52]]', gotS);
  const idTax = { ficaType: 'standard', ficaPct: '', federalTaxRate: 12, stateTaxRate: 3.07, pretaxDeductions: 120, posttaxDeductions: 15, customWithholdings: [] };
  const idKeys = Array.from({ length: 14 }, (_, i) => `2026-10-${String(4 + i).padStart(2, '0')}`);
  const idSh = {}; idKeys.forEach((k, i) => { if (i % 7 !== 3) idSh[k] = [{ ...S[i % 5], id: i }]; });
  const WANT = { '40': [8374.08, 6354.57, 121, 3011, 1], '8-80': [8343.97, 6331.3, 121, 0, 0], flagged: [8343.97, 6331.3, 121, 0, 0], custom: [8343.97, 6331.3, 121, 0, 0] };
  const movedP = Object.keys(WANT).filter((wp) => {
    const j = C.makeJob({ baseRate: 47.13, differentials: idDiffs, workPeriod: wp, otPeriodDays: 14, otPeriodHours: 86, mealBreakMins: 30 });
    const r = C.periodPaycheck({ shifts: idSh, dayEvents: {}, dateKeys: idKeys, baseRate: 47.13, differentials: idDiffs, taxInputs: idTax, job: j });
    return JSON.stringify([r.gross, r.net, r.hours, r.ot.premiumCents, r.ot.otHours]) !== JSON.stringify(WANT[wp]) || r.minTopUp.cents !== 0;
  });
  ok('events identity: a fortnight without the fields, under all four work periods', movedP.length === 0, movedP.join(','));
  ID_DIFFS = idDiffs; ID_TAX = idTax; ID_KEYS = idKeys; ID_SH = idSh; WANT_ID = WANT;   // reused by the effective-dated-rates identity check
}

/* ---- effective-dated rates (2026-10-17, docs/effective-dated-rates-spec.md) ----------------
   A raise takes effect on a date; each shift is priced by the rate on its own date key. The
   figures below are worked by hand in the comments, not read back from the code under test. */
{
  const nt = { ficaType: 'none', ficaPct: '', federalTaxRate: 0, stateTaxRate: 0, pretaxDeductions: 0, posttaxDeductions: 0, customWithholdings: [] };
  const fort = Array.from({ length: 14 }, (_, i) => `2026-10-${String(4 + i).padStart(2, '0')}`); // Sun 10-04 .. Sat 10-17
  const sh = (shiftType = 'base', hours = 12, extra = {}) => ({ id: Math.random(), shiftType, hours, bonusType: 'none', customBonus: 0, isOvertime: false, ...extra });
  const dz = { base: { type: 'dollar', amount: 0 }, night: { type: 'dollar', amount: 5 } };
  const pp = (shifts, base, rateChanges, opts = {}) => C.periodPaycheck({ shifts, dayEvents: opts.dayEvents || {}, dateKeys: opts.keys || fort,
    baseRate: base, differentials: dz, taxInputs: nt,
    job: C.makeJob({ id: 'job-1', baseRate: base, differentials: dz, rateChanges, workPeriod: opts.wp || '40', otMethod: opts.method }) });

  /* A raise on day 8 of a 14-day period splits it exactly: 3 x 12 h at $48 + 3 x 12 h at $52. */
  const six = { '2026-10-05': [sh()], '2026-10-07': [sh()], '2026-10-09': [sh()],
                '2026-10-12': [sh()], '2026-10-14': [sh()], '2026-10-16': [sh()] };
  const split = pp(six, 48, [{ from: '2026-10-11', rate: 52 }]);
  ok('rates: a raise on day 8 splits the period exactly (1728 + 1872 = 3600)', split.gross === 3600 && split.ot.premiumCents === 0, `gross=${split.gross}`);
  ok('rates: periodPaycheck says which rate priced which shifts',
    JSON.stringify(split.rates) === JSON.stringify([{ rate: 48, from: null, shifts: 3, hours: 36 }, { rate: 52, from: '2026-10-11', shifts: 3, hours: 36 }]), JSON.stringify(split.rates));

  /* Worked shifts before the date keep the old rate: week 1 alone is 3 x 12 x 48 with or without it. */
  const wk1 = fort.slice(0, 7);
  ok('rates: shifts before the raise date keep the old rate (1728 either way)',
    pp(six, 48, [{ from: '2026-10-11', rate: 52 }], { keys: wk1 }).gross === 1728 && pp(six, 48, [], { keys: wk1 }).gross === 1728);
  ok('rates: the raise date itself is the first day at the new rate (12 x 52 = 624)',
    pp({ '2026-10-11': [sh()] }, 48, [{ from: '2026-10-11', rate: 52 }]).gross === 624);
  ok('rates: a shift is priced by the day it STARTS — an overnight from the 10th stays at $48 (12.5 x 48 = 600)',
    pp({ '2026-10-10': [sh('base', 12.5, { start: '19:00' })] }, 48, [{ from: '2026-10-11', rate: 52 }]).gross === 600);
  ok('rates: PTO is paid at the rate on its own date (8 x 52 = 416)',
    pp({}, 48, [{ from: '2026-10-11', rate: 52 }], { dayEvents: { '2026-10-12': [{ kind: 'pto', hours: 8 }], '2026-10-06': [{ kind: 'pto', hours: 8 }] } }).gross === 416 + 384);
  {
    const court = pp({ '2026-10-13': [sh('base', 1, { minHours: 3, payEvent: 'court' })] }, 48, [{ from: '2026-10-11', rate: 52 }]);
    ok('rates: a minimum tops up at the dated rate (3 x 52 = 156, of which 104 is the top-up)',
      court.gross === 156 && court.minTopUp.cents === 10400, `gross=${court.gross} top=${court.minTopUp.cents}`);
  }

  /* A workweek straddling a raise: 36 h at $45 (base 40 + night 5) then 12 h at $49 (44 + 5) = 48 h.
     Straight time 1620 + 588 = 2208. Regular rate 2208 / 48 = 46.00 (29 CFR 778.109 / 778.115's
     weighted average) -> premium 0.5 x 46 x 8 = 184. The base-plus-diff shortcut on the hours-
     weighted base (36 x 40 + 12 x 44) / 48 = 41 -> 0.5 x 41 x 8 = 164. */
  const wk = { '2026-10-05': [sh('night')], '2026-10-06': [sh('night')], '2026-10-07': [sh('night')], '2026-10-08': [sh('night')] };
  const rr = pp(wk, 40, [{ from: '2026-10-08', rate: 44 }], { keys: wk1 });
  ok('rates: a straddling week gets the weighted-average regular rate (premium 184, gross 2392)',
    rr.ot.premiumCents === 18400 && rr.gross === 2392 && rr.ot.periods[0].regularRateCents === 4600,
    `premium=${rr.ot.premiumCents} gross=${rr.gross} rr=${rr.ot.periods[0].regularRateCents}`);
  const bd = pp(wk, 40, [{ from: '2026-10-08', rate: 44 }], { keys: wk1, method: 'base-plus-diff' });
  ok('rates: base-plus-diff uses the hours-weighted base across the raise (premium 164)', bd.ot.premiumCents === 16400, `premium=${bd.ot.premiumCents}`);
  const bdNew = pp({ '2026-10-12': [sh()], '2026-10-13': [sh()], '2026-10-14': [sh()], '2026-10-15': [sh()] }, 40, [{ from: '2026-10-11', rate: 44 }],
    { keys: fort.slice(7), method: 'base-plus-diff' });
  ok('rates: base-plus-diff in a week wholly after the raise uses the NEW base (0.5 x 44 x 8 = 176)', bdNew.ot.premiumCents === 17600, `premium=${bdNew.ot.premiumCents}`);

  /* No list = identical. The fortnight fixture above, pinned to the deployed build's literals,
     under all four work periods: absent, empty, and a raise after the period all match WANT. */
  const variants = { absent: undefined, empty: [], later: [{ from: '2027-01-01', rate: 99 }] };
  const moved = [];
  Object.entries(variants).forEach(([nm, rc]) => Object.keys(WANT_ID).forEach((wp) => {
    const j = C.makeJob({ baseRate: 47.13, differentials: ID_DIFFS, workPeriod: wp, otPeriodDays: 14, otPeriodHours: 86, mealBreakMins: 30, rateChanges: rc });
    const r = C.periodPaycheck({ shifts: ID_SH, dayEvents: {}, dateKeys: ID_KEYS, baseRate: 47.13, differentials: ID_DIFFS, taxInputs: ID_TAX, job: j });
    if (JSON.stringify([r.gross, r.net, r.hours, r.ot.premiumCents, r.ot.otHours]) !== JSON.stringify(WANT_ID[wp]) || r.rates.length !== 1) moved.push(`${nm}/${wp}`);
  }));
  ok('rates identity: no list, an empty list, or a raise after the period price the fortnight exactly as deployed', moved.length === 0, moved.join(','));
  ok('rates identity: with no change rateOn hands back baseRate itself', C.rateOn(47.13, [], '2026-10-05') === 47.13 && C.rateOn(47.13, undefined, '2026-10-05') === 47.13);
  /* The base must come back as the same number, not a tidied one. A shift rounds its base to
     cents inside shiftGrossCents already, but PTO multiplies the dollar rate directly: 8 h x
     67.034424 = 536.275392 -> 536.28, where a base rounded to 67.03 on the way through prints 536.24. */
  ok('rates identity: a fractional base rate reaches PTO unrounded (536.28)',
    pp({}, 67.034424, [], { dayEvents: { '2026-10-06': [{ kind: 'pto', hours: 8 }] } }).gross === 536.28 && C.rateOn(67.034424, [], '2026-10-05') === 67.034424);

  /* Sanitizer bounds. */
  const rc = C.sanitizeRateChanges([
    { from: '2026-11-01', rate: 50 }, { from: '2026-10-25', rate: '52.123456' }, { from: '2026-11-01', rate: 51 },  // same date: later wins
    { from: '2026-02-30', rate: 50 }, { from: '10/25/2026', rate: 50 }, { from: '2026-12-01', rate: 0 },
    { from: '2026-12-02', rate: -5 }, { from: '2026-12-03', rate: 1001 }, { from: '2026-12-04', rate: 'abc' },
    { from: '2026-12-05', rate: null }, { from: '2026-12-06', rate: '' }, null, 'x', { from: '2026-12-07' }]);
  ok('rates sanitize: keeps real dates and 0 < rate <= 1000, drops the rest, sorts, later entry wins, 4 dp',
    JSON.stringify(rc) === JSON.stringify([{ from: '2026-10-25', rate: 52.1235 }, { from: '2026-11-01', rate: 51 }]), JSON.stringify(rc));
  const many = C.sanitizeRateChanges(Array.from({ length: 30 }, (_, i) => ({ from: `2027-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + Math.floor(i / 12)).padStart(2, '0')}`, rate: 40 + i })));
  ok('rates sanitize: at most 24, keeping the latest', many.length === 24 && many[23].from === '2027-12-02' && many[0].from === '2027-03-01', `${many.length} ${many[0].from}..${many[23].from}`);
  ok('rates sanitize: not an array -> empty', C.sanitizeRateChanges('x').length === 0 && C.sanitizeRateChanges(undefined).length === 0);
  const d0 = C.sanitizeData({ baseRate: 48 }), d1 = C.sanitizeData({ baseRate: 48, rateChanges: [] }),
        d2 = C.sanitizeData({ baseRate: 48, rateChanges: [{ from: '2026-10-25', rate: 52 }, { from: 'bad', rate: 1 }] });
  ok('rates sanitize: a blob without it, or with an empty list, gains no key', !('rateChanges' in d0) && !('rateChanges' in d1));
  ok('rates sanitize: a blob with it keeps the valid entries and mirrors them onto the job',
    JSON.stringify(d2.rateChanges) === '[{"from":"2026-10-25","rate":52}]' && JSON.stringify(d2.jobs[0].rateChanges) === JSON.stringify(d2.rateChanges));
  ok('rates: makeJob without the field carries an empty list', JSON.stringify(C.makeJob({ baseRate: 48 }).rateChanges) === '[]');
}

/* ---- dated pay items (2026-10-20, docs/dated-pay-items-spec.md) ---------------------------
   Money that lands in one particular check, as a list on the job. Figures worked by hand in the
   comments, not read back from the code under test. */
{
  const nt = { ficaType: 'none', ficaPct: '', federalTaxRate: 0, stateTaxRate: 0, pretaxDeductions: 0, posttaxDeductions: 0, customWithholdings: [] };
  const dz = { base: { type: 'dollar', amount: 0 }, night: { type: 'dollar', amount: 5 } };
  const addD = (k, n) => { const d = new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10) + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const keysFrom = (start, n = 14) => Array.from({ length: n }, (_, i) => addD(start, i));
  const sh = (shiftType = 'base', hours = 12) => ({ id: Math.random(), shiftType, hours, bonusType: 'none', customBonus: 0, isOvertime: false });
  const pp = (shifts, keys, payItems, opts = {}) => C.periodPaycheck({ shifts, dayEvents: opts.dayEvents || {}, dateKeys: keys,
    baseRate: opts.base || 40, differentials: dz, taxInputs: opts.tax || nt,
    job: C.makeJob({ id: 'job-1', baseRate: opts.base || 40, differentials: dz, rateChanges: opts.rateChanges, payItems, workPeriod: opts.wp || '40' }) });
  const item = (o) => ({ id: 'i' + Math.random(), label: 'Item', withholding: 'regular', ...o });

  /* 26 consecutive checks from Sun 2026-10-04 (ending Sat 2027-10-02), one 12 h shift at $40 in
     each (480). An item's amount is added to exactly as many checks as it occurs in that year. */
  const starts = Array.from({ length: 26 }, (_, i) => addD('2026-10-04', 14 * i));
  const yearShifts = {}; starts.forEach((s) => { yearShifts[addD(s, 1)] = [sh()]; });
  const year = (items) => starts.map((s) => pp(yearShifts, keysFrom(s), items).gross);
  const hit = (items, amt) => { const g = year(items); return { n: g.filter((x) => x === 480 + amt).length, rest: g.filter((x) => x === 480).length, sum: g.reduce((a, b) => a + b, 0) }; };
  const an = hit([item({ cadence: 'annual', date: '2026-12-10', amount: 1000 })], 1000);
  ok('items: an annual item lands in exactly one of 26 checks (25 x 480 + 1480)', an.n === 1 && an.rest === 25 && an.sum === 26 * 480 + 1000, JSON.stringify(an));
  ok('items: ...and it is the check whose 14 days hold its date (Nov 29 - Dec 12)',
    pp(yearShifts, keysFrom('2026-11-29'), [item({ cadence: 'annual', date: '2026-12-10', amount: 1000 })]).gross === 1480);
  const semi = hit([item({ cadence: 'semiannual', date: '2026-12-05', amount: 600 })], 600);
  ok('items: a semi-annual item lands in two of 26 checks (Dec 5 and Jun 5)', semi.n === 2 && semi.rest === 24 && semi.sum === 26 * 480 + 1200, JSON.stringify(semi));
  const mo = hit([item({ cadence: 'monthly', date: '2026-10-15', amount: 50 })], 50);
  ok('items: a monthly item pays 12 times in the year (Oct 15 .. Sep 15)', mo.sum === 26 * 480 + 600 && mo.n === 12, JSON.stringify(mo));
  const once = hit([item({ cadence: 'once', date: '2027-03-03', amount: 4510 })], 4510);
  ok('items: a one-off lands once (a $4,510 ratification lump)', once.n === 1 && once.sum === 26 * 480 + 4510, JSON.stringify(once));
  ok('items: a one-off outside the visible period moves nothing',
    JSON.stringify(pp(yearShifts, keysFrom('2026-10-04'), [item({ cadence: 'once', date: '2026-12-01', amount: 900 })]))
    === JSON.stringify(pp(yearShifts, keysFrom('2026-10-04'), undefined)));
  ok('items: nothing before the first date — an annual item dated 2027 pays nothing in 2026',
    pp(yearShifts, keysFrom('2026-11-29'), [item({ cadence: 'annual', date: '2027-12-10', amount: 1000 })]).gross === 480);

  /* When an item occurs. */
  const occ = (o, k) => C.payItemOccursOn(item(o), k);
  ok('items occur: monthly on the 31st lands on Feb 28, then Mar 31',
    occ({ cadence: 'monthly', date: '2027-01-31' }, '2027-02-28') && occ({ cadence: 'monthly', date: '2027-01-31' }, '2027-03-31')
    && !occ({ cadence: 'monthly', date: '2027-01-31' }, '2027-02-27') && !occ({ cadence: 'monthly', date: '2027-01-31' }, '2027-03-28'));
  ok('items occur: monthly on the 31st lands on Feb 29 in a leap year', occ({ cadence: 'monthly', date: '2028-01-31' }, '2028-02-29') && !occ({ cadence: 'monthly', date: '2028-01-31' }, '2028-02-28'));
  ok('items occur: semi-annual is every 6 months, not every 3', occ({ cadence: 'semiannual', date: '2026-06-05' }, '2026-12-05')
    && occ({ cadence: 'semiannual', date: '2026-06-05' }, '2027-06-05') && !occ({ cadence: 'semiannual', date: '2026-06-05' }, '2026-09-05'));
  ok('items occur: annual Feb 29 pays Feb 28 in other years', occ({ cadence: 'annual', date: '2028-02-29' }, '2029-02-28') && !occ({ cadence: 'annual', date: '2028-02-29' }, '2029-03-01'));
  ok('items occur: never before the first date, a one-off only on it', !occ({ cadence: 'monthly', date: '2026-10-15' }, '2026-09-15')
    && occ({ cadence: 'once', date: '2026-10-15' }, '2026-10-15') && !occ({ cadence: 'once', date: '2026-10-15' }, '2027-10-15'));

  /* Taxes (IRS Pub 15 s.7). One 12 h shift at $50 (600) + a $1,000 item = 1,600 of taxable wages,
     federal 12%, FICA standard. Regular: fed 1600 x 12% = 192, FICA 122.40, net 1285.60.
     Bonus (method 1a): fed 600 x 12% + 1000 x 22% = 72 + 220 = 292, net 1185.60 -- 100 less. */
  const tx = { ...nt, ficaType: 'standard', federalTaxRate: 12 };
  const one = { '2026-10-05': [sh()] }, wk = keysFrom('2026-10-04');
  const reg = pp(one, wk, [item({ cadence: 'once', date: '2026-10-08', amount: 1000 })], { base: 50, tax: tx });
  const bon = pp(one, wk, [item({ cadence: 'once', date: '2026-10-08', amount: 1000, withholding: 'bonus' })], { base: 50, tax: tx });
  ok('items tax: taxed like regular pay — fed 192, FICA 122.40, net 1285.60', reg.gross === 1600 && reg.fed === 192 && reg.fica === 122.4 && reg.net === 1285.6, JSON.stringify([reg.fed, reg.fica, reg.net]));
  ok('items tax: taxed as a bonus — 22% on the item, 12% on the rest (fed 292, net 1185.60)', bon.fed === 292 && bon.fica === 122.4 && bon.net === 1185.6 && bon.fedSupp === 220, JSON.stringify([bon.fed, bon.net, bon.fedSupp]));
  ok('items tax: no flat rate when nothing is withheld from regular pay (fed 0 stays 0)',
    pp(one, wk, [item({ cadence: 'once', date: '2026-10-08', amount: 1000, withholding: 'bonus' })], { base: 50, tax: { ...tx, federalTaxRate: 0 } }).fed === 0);
  /* Retirement 1,500 leaves an income-tax base of 100: only that 100 can be the item's, at 22% = 22. */
  const cap = pp(one, wk, [item({ cadence: 'once', date: '2026-10-08', amount: 1000, withholding: 'bonus' })], { base: 50, tax: { ...tx, pretaxDeductions: 1500 } });
  ok('items tax: the 22% applies only to the income-tax base the item adds (fed 22)', cap.fed === 22, `fed=${cap.fed}`);
  ok('items tax: an item is FICA wages (1600 x 7.65% = 122.40 either way)', reg.fica === bon.fica);
  ok('items tax: with no item the result carries no fedSupp and no items key', !('fedSupp' in pp(one, wk, [], { base: 50, tax: tx })) && !('items' in pp(one, wk, [], { base: 50, tax: tx })));

  /* The regular rate (29 CFR 778.209(a)). A 48 h week (4 x 12 nights at $45): premium 0.5 x 45 x 8 = 180.
     A $1,000 non-discretionary item in the same week must not touch it: it is apportioned over the
     weeks it was EARNED, not the one it lands in. Hours stay hours worked (778.218(a)). */
  const w48 = { '2026-10-05': [sh('night')], '2026-10-06': [sh('night')], '2026-10-07': [sh('night')], '2026-10-08': [sh('night')] };
  const k7 = keysFrom('2026-10-04', 7);
  const no = pp(w48, k7, []), yes = pp(w48, k7, [item({ cadence: 'once', date: '2026-10-07', amount: 1000 }), item({ cadence: 'once', date: '2026-10-09', hours: 40 })]);
  ok('items: never enter the overtime premium or the regular rate (premium 180, rr 45.00 with or without)',
    no.ot.premiumCents === 18000 && yes.ot.premiumCents === 18000 && yes.ot.periods[0].regularRateCents === 4500 && yes.ot.otHours === 8,
    `${no.ot.premiumCents} ${yes.ot.premiumCents} ${yes.ot.periods[0].regularRateCents}`);
  ok('items: add no hours worked (48 either way), only gross (2340 + 1000 + 40 x 40 = 4940)', yes.hours === 48 && no.hours === 48 && yes.gross === 4940, `${yes.hours} ${yes.gross}`);

  /* Rates (effective-dated). An hours item is paid at the rate on the day it occurs: 8 h before a
     raise from Oct 11 is 8 x 48 = 384; after it 8 x 52 = 416. A dollar item ignores the raise. */
  const rc = [{ from: '2026-10-11', rate: 52 }];
  ok('items: an hours item before the raise pays the old rate (8 x 48 = 384)', pp({}, wk, [item({ cadence: 'once', date: '2026-10-06', hours: 8 })], { base: 48, rateChanges: rc }).gross === 384);
  ok('items: an hours item after the raise pays the new rate (8 x 52 = 416), never the global baseRate',
    pp({}, wk, [item({ cadence: 'once', date: '2026-10-12', hours: 8 })], { base: 48, rateChanges: rc }).gross === 416);
  ok('items: a dollar item is its amount whatever the rate', pp({}, wk, [item({ cadence: 'once', date: '2026-10-12', amount: 250 })], { base: 48, rateChanges: rc }).gross === 250);
  ok('items: an hours item rounds once as a payroll line (8 h x $67.034424 -> 6703c x 8 = 536.24)', C.payItemCents(item({ hours: 8 }), '2026-10-12', 67.034424, []) === 53624);

  /* What the Breakdown reads: the item object (the math never reads its label), date, cents. */
  const two = pp({}, wk, [item({ id: 'a', label: 'Longevity', cadence: 'once', date: '2026-10-12', amount: 600 }), item({ id: 'b', label: 'Holiday', cadence: 'once', date: '2026-10-06', hours: 8 })], { base: 48, rateChanges: rc });
  ok('items: periodPaycheck lists each occurrence in date order with its cents, summing to itemCents',
    JSON.stringify(two.items.map((o) => [o.item.id, o.date, o.cents])) === '[["b","2026-10-06",38400],["a","2026-10-12",60000]]' && two.itemCents === 98400 && two.gross === 984,
    JSON.stringify(two.items.map((o) => [o.item.id, o.date, o.cents])));

  /* Sanitizer bounds: dropped, never clamped. */
  const base = { id: 'k', label: ' Longevity ', cadence: 'annual', date: '2026-06-05', amount: 600 };
  const s1 = (o) => C.sanitizePayItems([{ ...base, ...o }]);
  ok('items sanitize: keeps a valid item, trims the label, defaults withholding to bonus',
    JSON.stringify(s1({})) === '[{"id":"k","label":"Longevity","cadence":"annual","date":"2026-06-05","amount":600,"withholding":"bonus"}]', JSON.stringify(s1({})));
  ok('items sanitize: amount rounds to 2 dp; a numeric string is coerced', s1({ amount: '600.456' })[0].amount === 600.46);
  ok('items sanitize: drops amount <= 0, > 25,000, or junk',
    [0, -5, 25000.01, 'abc', NaN, Infinity].every((a) => s1({ amount: a }).length === 0) && s1({ amount: 25000 }).length === 1);
  ok('items sanitize: drops hours <= 0, > 400, or junk; keeps 400', [0, -1, 400.5, 'x'].every((h) => s1({ amount: undefined, hours: h }).length === 0)
    && s1({ amount: undefined, hours: 400 })[0].hours === 400 && !('amount' in s1({ amount: undefined, hours: 8 })[0]));
  ok('items sanitize: exactly one of amount / hours — both, or neither, is dropped', s1({ hours: 8 }).length === 0 && s1({ amount: undefined }).length === 0);
  ok('items sanitize: drops an unknown cadence, a bad date, an empty or over-long label, a bad withholding',
    s1({ cadence: 'weekly' }).length === 0 && s1({ date: '2026-02-30' }).length === 0 && s1({ date: '06/05/2026' }).length === 0
    && s1({ label: '   ' }).length === 0 && s1({ label: 'x'.repeat(81) }).length === 0 && s1({ withholding: '22' }).length === 0);
  ok('items sanitize: keeps both withholding values', s1({ withholding: 'regular' })[0].withholding === 'regular' && s1({ withholding: 'bonus' })[0].withholding === 'bonus');
  ok('items sanitize: a label over 40 is stored sliced', s1({ label: 'y'.repeat(60) })[0].label.length === 40);
  ok('items sanitize: at most 12, first entered kept; a duplicate id drops the later one; a missing id gets pi-<index>',
    C.sanitizePayItems(Array.from({ length: 15 }, (_, i) => ({ ...base, id: 'n' + i }))).length === 12
    && C.sanitizePayItems([base, { ...base, amount: 5 }]).length === 1 && C.sanitizePayItems([{ ...base, id: undefined }])[0].id === 'pi-0');
  ok('items sanitize: not an array -> empty', C.sanitizePayItems('x').length === 0 && C.sanitizePayItems(undefined).length === 0 && C.sanitizePayItems([null, 3, []]).length === 0);
  const d0 = C.sanitizeData({ baseRate: 48 }), d1 = C.sanitizeData({ baseRate: 48, payItems: [] }), d2 = C.sanitizeData({ baseRate: 48, payItems: [base, { bad: 1 }] });
  ok('items sanitize: a blob without the list, or with an empty one, gains no key', !('payItems' in d0) && !('payItems' in d1));
  ok('items sanitize: a blob with it keeps the valid items and mirrors them onto the job',
    (d2.payItems || []).length === 1 && JSON.stringify(d2.jobs[0].payItems) === JSON.stringify(d2.payItems));
  ok('items: makeJob without the field carries an empty list', JSON.stringify(C.makeJob({ baseRate: 48 }).payItems) === '[]');

  /* Identity against the DEPLOYED build. Literals captured on 2026-10-20 by running this fixture
     against `git show origin/claude/migrate-to-github-deploy-3F5RD:supabase/functions/_shared/badgebudget-core.mjs`
     (a103682, before this change): a fortnight with taxes, a health premium, percent and dollar
     withholdings, PTO, a raise mid-period, a call-back minimum and a 2x shift, under all four work
     periods. [gross, net, fed, fica, st, cw, hours, premiumCents]. No list, an empty one, and items
     that occur outside the fortnight must reproduce them exactly. */
  const idD = { base: { type: 'dollar', amount: 0 }, night: { type: 'dollar', amount: 5 }, pct: { type: 'percent', amount: 10 }, mult: { type: 'multiplier', amount: 1.25 } };
  const idT = { ficaType: 'standard', ficaPct: '', federalTaxRate: 12, stateTaxRate: 3.07, pretaxDeductions: 120, pretaxHealth: 85.5, posttaxDeductions: 15,
    customWithholdings: [{ name: 'LTD', amount: 1.1, type: 'percent' }, { name: 'Parking', amount: 20, type: 'dollar' }] };
  const idK = keysFrom('2026-11-01');
  const idS0 = [
    { shiftType: 'night', hours: 12, bonusType: 'none', isOvertime: false },
    { shiftType: 'pct', hours: 8.5, bonusType: 'charge', isOvertime: false },
    { shiftType: 'mult', hours: 12, bonusType: 'custom', customBonus: '75', isOvertime: false, noMeal: true },
    { shiftType: 'base', hours: 3, bonusType: 'none', minHours: 4, payEvent: 'callback' },
    { shiftType: 'night', hours: 12.5, bonusType: 'oncall', isOvertime: true, otMult: 2 },
  ];
  const idSh = {}; idK.forEach((k, i) => { if (i !== 2) idSh[k] = [{ ...idS0[i % 5], id: i }]; });
  const idDe = { '2026-11-03': [{ kind: 'pto', hours: 8 }] };
  const WANT = { '40': [9231.14, 6831.55, 1083.08, 699.64, 277.09, 119.28, 128.5, 45616], '8-80': [9219.97, 6823.04, 1081.74, 698.79, 276.74, 119.16, 128.5, 44499],
    flagged: [8774.98, 6484.05, 1028.34, 664.75, 263.08, 114.26, 128.5, 0], custom: [9047.72, 6691.82, 1061.07, 685.61, 271.46, 117.26, 128.5, 27274] };
  const variants = { absent: undefined, empty: [], later: [item({ cadence: 'once', date: '2026-12-01', amount: 900, withholding: 'bonus' })],
    earlier: [item({ cadence: 'once', date: '2026-10-30', hours: 8 })], 'not-yet': [item({ cadence: 'annual', date: '2027-11-05', amount: 700 })] };
  const moved = [];
  Object.entries(variants).forEach(([nm, pi]) => Object.keys(WANT).forEach((wp) => {
    const j = C.makeJob({ baseRate: 47.13, differentials: idD, workPeriod: wp, otPeriodDays: 14, otPeriodHours: 86, mealBreakMins: 30,
      rateChanges: [{ from: '2026-11-08', rate: 49.5 }], ...(pi === undefined ? {} : { payItems: pi }) });
    const r = C.periodPaycheck({ shifts: idSh, dayEvents: idDe, dateKeys: idK, baseRate: 47.13, differentials: idD, taxInputs: idT, job: j });
    if (JSON.stringify([r.gross, r.net, r.fed, r.fica, r.st, r.cw, r.hours, r.ot.premiumCents]) !== JSON.stringify(WANT[wp]) || 'items' in r || 'fedSupp' in r) moved.push(`${nm}/${wp}`);
  }));
  ok('items identity: no list, an empty one, or items outside the fortnight price exactly as the deployed build', moved.length === 0, moved.join(','));
  /* computeNet's federal line with no supplemental is the deployed expression: a plain number and
     a {taxable, nonTaxable:0} split with supplemental 0 give the same federal figure. */
  ok('items identity: computeNet with a zero supplemental equals the plain call',
    JSON.stringify(C.computeNet(1234.56, idT)) === JSON.stringify(C.computeNet({ taxable: 1234.56, nonTaxable: 0, supplemental: 0 }, idT)));
}

/* ---- mutation coverage: can the assertions above actually FAIL? (2026-12-02) ---------------
   Everything above answers "does the math still produce these figures?". None of it answers
   "would this suite notice if the math changed?", and those are different questions -- the
   2026-12-01 build closed the *type* slice of that gap in tests/smoke.mjs (an un-awaited
   Promise is truthy, so the row printed PASS forever), and its own closing note named the rest:
   mutation coverage on a chosen band, run as a script rather than by hand.

   This is that band, scoped to the one suite that matters most. Invariant 3's trailer reads
   `Detect: none` -- a wrong take-home figure throws no error -- and its blast radius is "every
   displayed dollar figure, i.e. the one thing the app is for". `tests/core.test.mjs` is the only
   mechanical check on it that CI runs. It has been mutation-tested exactly once, by hand, in the
   2026-10-11 wage-core session (23 mutations, noted in BACKLOG.md's Done log); nothing has
   re-run that since, and nothing could.

   How it works: each row patches ONE line of the generated core into a scratch copy and re-runs
   THIS FILE against it (`CORE_MODULE=<copy>`, the negative-test hook the header has documented
   since the module was extracted). `CORE_MUTATIONS=0` on the child stops the recursion. A
   mutation must make the child exit non-zero AND print at least one named FAIL, so a mutation
   that merely crashes the harness is not quietly counted as caught.

   Three properties make it falsifiable rather than decorative, and all three were measured:
     * every patch must match its anchor EXACTLY ONCE -- an anchor that has drifted is a
       FAILURE, never a skip, because a silently-skipped mutation is how a suite like this rots
       into a list of edits nobody applies any more;
     * the two CONTROL rows run through the same `runCore()` as the mutations and assert the
       opposite outcome -- an unmutated copy must come back GREEN with its full assertion count,
       and a comment-only edit must too. So a `runCore` neutered to "always caught" turns both
       controls red, and one neutered to "never caught" turns all the mutation rows red. Neither
       direction can pass unnoticed, which is the lesson from check_build.mjs's GREENS;
     * the set has a floor, so deleting mutations is visible.

   It lives inside this file rather than in a script of its own ON PURPOSE: CI runs this suite,
   and editing a workflow file is blocked for agent sessions, so a fourth orphan suite would sit
   outside the binding gate exactly like scripts/test_check_build.mjs has for twenty-seven
   nights. Same reasoning CLAUDE.md records for access_watch's classifier living in smoke §59.

   WHAT IT FOUND, and what it deliberately did not fix:
     * `roundCents`'s negative branch was unreached -- closed above, four assertions.
     * `workPeriodRule`'s 8/80 record returns `days:14, hours:80, daily:8` and the engine reads
       NONE of the three for an 8/80 job: `overtimePremiumCents` re-states the 80 as a literal in
       its own `is880` branch, the daily 8 as a literal `dayHours > 8`, and `workPeriodChunks`
       has a separate `workPeriod==='8-80'` branch that never looks at `rule.days`. The
       Breakdown's label is the hard-coded string `'8 in a day or 80 in the period'`. Measured:
       all four of those fields can be set to anything at all and this suite stays green --
       because they are dead data, not because the suite is blind. So the mutations below are on
       the LITERALS the engine really reads (all four caught), and the dead-field trap is filed
       in BACKLOG.md instead: anyone who "fixes" the 8/80 threshold in the obvious place changes
       nothing. Reading the rule instead of the literals is wage core, so it is not nightly work. */
if(process.env.CORE_MUTATIONS !== '0'){
  const { readFileSync: rfs, writeFileSync: wfs, mkdtempSync } = await import('node:fs');
  const { execFileSync } = await import('node:child_process');
  const { tmpdir } = await import('node:os');
  const SELF = fileURLToPath(import.meta.url);
  const coreSrc = rfs(modPath, 'utf8');
  const scratch = mkdtempSync(join(tmpdir(), 'core-mut-'));

  /* One child run against a given source. The mutations and the controls BOTH go through this,
     which is what makes a neutered version of it visible from either side. */
  const runCore = (label, source) => {
    const f = join(scratch, label.replace(/[^a-z0-9-]/gi, '_') + '.mjs');
    wfs(f, source);
    let code = 0, out = '';
    try {
      out = execFileSync(process.execPath, [SELF],
        { env: { ...process.env, CORE_MODULE: f, CORE_MUTATIONS: '0' }, encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) { code = e.status === undefined ? -1 : e.status; out = (e.stdout || '') + (e.stderr || ''); }
    const lines = out.split('\n');
    const fails = lines.filter(l => l.startsWith('FAIL  ')).map(l => l.slice(6));
    const tally = /==== core: (\d+) passed \/ (\d+) failed ====/.exec(out);
    return { code, fails, passed: tally ? Number(tally[1]) : -1, first: fails[0] || '' };
  };

  /* Each entry: [id, why it is a realistic edit, anchor, replacement]. The anchor is a whole
     expression wherever one fits, so a reformat is a drifted anchor (reported) and not a pass. */
  const MUTATIONS = [
    ['toCents-rounds-down', 'the cents helper floors instead of rounding',
      'const toCents   = d => Math.round((Number(d)||0) * 100);',
      'const toCents   = d => Math.floor((Number(d)||0) * 100);'],
    ['roundCents-plain-round', 'the negative branch dropped -- half toward +Infinity',
      'const roundCents = x => (x < 0 ? -Math.round(-x) : Math.round(x));',
      'const roundCents = x => Math.round(x);'],
    ['roundCents-floors', 'commercial rounding becomes a floor',
      'const roundCents = x => (x < 0 ? -Math.round(-x) : Math.round(x));',
      'const roundCents = x => Math.floor(x);'],
    ['supplemental-rate-25', 'IRS Pub 15 s.7 flat 22% becomes 25%',
      'const SUPPLEMENTAL_FED_RATE = 22;', 'const SUPPLEMENTAL_FED_RATE = 25;'],
    ['ot-premium-full-not-half', '29 CFR 778.115 half-time premium charged at full time',
      'roundCents(0.5 * premiumBase * unflagged)', 'roundCents(1 * premiumBase * unflagged)'],
    ['ot-premium-base-is-base-rate', 'the regular rate becomes the base rate -- the common shortcut that under-reports OT',
      'const regularRateCents = stCents / hours;', 'const regularRateCents = baseCents;'],
    ['ot-flagged-hours-charged-twice', 'a hand-flagged OT shift is paid 1.5x inside shiftGross AND charged a derived premium',
      'const unflagged = Math.max(0, otHours - flaggedHours);', 'const unflagged = Math.max(0, otHours);'],
    ['ot-880-period-threshold', "8/80's 80-hour half, as the engine really reads it",
      'Math.max(dailyExcess, Math.max(0, hours - 80))', 'Math.max(dailyExcess, Math.max(0, hours - 86))'],
    ['ot-880-thresholds-summed', 'an hour counted as overtime twice -- daily plus period instead of the larger',
      'Math.max(dailyExcess, Math.max(0, hours - 80))', '(dailyExcess + Math.max(0, hours - 80))'],
    ['ot-880-daily-floor', "8/80's 8-hour daily half, as the engine really reads it",
      'if(dayHours > 8) dailyExcess += dayHours - 8;', 'if(dayHours > 12) dailyExcess += dayHours - 12;'],
    ['ot-880-is-one-period', '8/80 stops being one fourteen-day period',
      "if(job && job.workPeriod==='8-80') return keys.length ? [keys] : [];",
      "if(job && job.workPeriod==='8-80') return [];"],
    ['ot-week-is-a-fortnight', 'the 40-hour workweek chunked as fourteen days',
      'for(let i=0;i<keys.length;i+=7) out.push(keys.slice(i,i+7));',
      'for(let i=0;i<keys.length;i+=14) out.push(keys.slice(i,i+14));'],
    ['ot-custom-falls-back-to-nothing', 'a corrupt custom period falls back to NO overtime instead of the 40-hour week',
      "  return { id:'40', days:7, hours:40, daily:null, anchor:null };\n}", '  return null;\n}'],
    ['minimum-hours-enter-the-regular-rate', '29 CFR 778.221(b): hours a minimum pays but she did not work',
      'shiftGrossCents(baseCents, diff, {...s, isOvertime:false, minHours:null}, meal);',
      'shiftGrossCents(baseCents, diff, {...s, isOvertime:false}, meal);'],
    ['minimum-pays-the-lesser', 'max(worked, minimum) becomes min(worked, minimum)',
      'const rateHours = Math.max(hours, minHoursOf(s));',
      'const rateHours = Math.min(hours, minHoursOf(s));'],
    ['ot-multiplier-floor-removed', 'a 1.2x "premium" accepted, which under-pays the week it is subtracted from',
      'm>1.5 && m<=OT_MULT_MAX', 'm>0 && m<=OT_MULT_MAX'],
    ['fica-takes-the-health-premium', 'the two pre-tax buckets collapsed back into one (the 2026-10-11 fix, reverted)',
      'const ficaBase = taxable - Math.min(health, Math.max(0, taxable));', 'const ficaBase = taxable;'],
    ['fica-standard-rate', 'the 7.65% FICA rate',
      'fica = roundCents(ficaBase*0.0765)', 'fica = roundCents(ficaBase*0.0665)'],
    ['supplemental-uncapped', 'the flat 22% applied past the income-tax base the item adds',
      'const suppBase = Math.min(supp, incomeTaxBase);', 'const suppBase = supp;'],
    ['nontaxable-lost-from-net', 'a stipend stops passing through to net',
      'const net = Math.max(0, taxable-ded) + nonTaxable;', 'const net = Math.max(0, taxable-ded);'],
    ['percent-differential-divisor', 'a +10% differential priced as +100%',
      "if(diff.type==='percent') return baseCents * (1 + amt/100);",
      "if(diff.type==='percent') return baseCents * (1 + amt/10);"],
    ['meal-deduction-adds-time', 'a deducted meal break adds half an hour instead of removing it',
      "if(meal.mealBreakMode==='deducted') return Math.max(0, s.noMeal===true ? h : h - m);",
      "if(meal.mealBreakMode==='deducted') return Math.max(0, s.noMeal===true ? h : h + m);"],
    ['raise-starts-a-day-late', 'the raise date itself priced at the old rate',
      'if(list[i].from <= dateKey)', 'if(list[i].from < dateKey)'],
    ['pay-item-ignores-the-raise', 'an hours-based pay item priced at the original rate',
      'if(item.hours!=null) return roundCents(toCents(rateOn(baseRate, rateChanges, dateKey)) * item.hours);',
      'if(item.hours!=null) return roundCents(toCents(baseRate) * item.hours);'],
  ];

  /* Anchors first, as one row: a drifted anchor is a FAILURE, because a mutation that silently
     stops applying is indistinguishable from one the suite catches. */
  const drifted = MUTATIONS.filter(([, , find]) => coreSrc.split(find).length - 1 !== 1)
    .map(([id, , find]) => `${id} (${coreSrc.split(find).length - 1}x)`);
  ok('mutation: every anchor still matches the generated core exactly once',
    drifted.length === 0 && MUTATIONS.length >= 20,
    drifted.length ? `drifted: ${drifted.join(', ')}` : `${MUTATIONS.length} mutations`);

  /* CONTROL, direction one: the unmutated copy must come back GREEN through runCore, with its
     whole assertion count. This is what a runCore stuck on "caught" fails. */
  {
    const r = runCore('CONTROL-unmutated', coreSrc);
    ok('mutation CONTROL: the unmutated core runs GREEN through the same runner',
      r.code === 0 && r.fails.length === 0 && r.passed >= 175,
      `exit=${r.code} fails=${r.fails.length} passed=${r.passed} ${r.first}`);
  }
  /* CONTROL, direction two: an edit that changes no behaviour must also come back green, so the
     rows below mean "this behaviour is pinned" and not "any edit at all turns the suite red". */
  {
    const anchor = '/* Dollar-in/dollar-out wrappers.';
    const r = runCore('CONTROL-comment', coreSrc.replace(anchor, '/* dollar in, dollar out.'));
    ok('mutation CONTROL: a comment-only edit runs GREEN -- the rows below are not "any edit fails"',
      coreSrc.split(anchor).length - 1 === 1 && r.code === 0 && r.fails.length === 0,
      `exit=${r.code} fails=${r.fails.length} ${r.first}`);
  }

  let caughtCount = 0;
  MUTATIONS.forEach(([id, why, find, repl]) => {
    if(coreSrc.split(find).length - 1 !== 1){
      ok(`mutation caught: ${id}`, false, `anchor drifted -- ${why}`);
      return;
    }
    const r = runCore(id, coreSrc.replace(find, repl));
    const caught = r.code !== 0 && r.fails.length >= 1;
    if(caught) caughtCount++;
    ok(`mutation caught: ${id}`, caught,
      caught ? '' : `NOT CAUGHT (${why}) -- exit=${r.code}, ${r.fails.length} named failures, ${r.passed} passed`);
  });
  ok('mutation: every mutation in the set was caught', caughtCount === MUTATIONS.length,
    `${caughtCount}/${MUTATIONS.length}`);
}

console.log(`\n==== core: ${pass} passed / ${fail} failed ====`);
process.exit(fail ? 1 : 0);
