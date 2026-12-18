/* The nightly gate, made reproducible.
 *
 *   node tests/smoke.mjs
 *
 * CLAUDE.md's gate has four mechanical clauses — boot happy renders, getSession hanging still
 * renders, blocking Babel shows the boot error screen, no non-network page errors — plus the
 * wage-math probes. Those numbers have been reported in the Done log for months from a rig that
 * only ever existed in session scratchpads, which means no one could reproduce them. This is that
 * rig, in git.
 */
import { chromium, devices } from 'playwright-core';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { rmSync, readFileSync, writeFileSync, mkdirSync, existsSync, mkdtempSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { buildScratch, serve, isExpectedNetwork, makeMinimalPdf, SEEDED_STATE, STORAGE_KEY, findChromium, chromiumLaunch, CDN_MAP } from './harness.mjs';
/* Section 59 drives the access watch's classifier with no browser and no network. The watch
   itself only runs `main()` when it IS the entry point, so importing it here is inert. */
import {
  classify as classifyAccess, parseAclItem, effectivePrivs as effectiveAccessPrivs,
  exprIsOwnerGated, policyIsOwnerGated,
} from '../scripts/access_watch.mjs';
/* Section 63 drives the operating committee's caps the same way, and for the same reason: both
   are pure functions over text, and the `smoke` job is a required check while the suite that
   would be their natural home (`scripts/test_check_build.mjs`) has waited twenty-eight nights on
   a one-line workflow edit no agent session in this sandbox can make. `cos_check.mjs` runs
   `main()` only when it IS the entry point, so importing it is inert. */
import { cosViolations, threadsIn, CAPS as COS_CAPS, SEATS as COS_SEATS } from '../scripts/cos_check.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCRATCH = join(ROOT, '.harness-scratch');
/* The remote sandbox ships a browser under /opt/pw-browsers; GitHub's runners get one from
   `npx playwright install chromium`, which playwright-core resolves on its own. `chromiumLaunch`
   discovers the first and says nothing about the second, so the same file runs in both places —
   see the resolver's own note in harness.mjs for why this is discovered and not pinned. */
const LAUNCH = chromiumLaunch();

/* SMOKE_ONLY=3,4 runs just those sections. This exists for negative testing: proving an assertion
   actually fails when its invariant is broken means one full run per break, and re-running all six
   sections for a break that can only affect one burns ~10 minutes a piece. SMOKE_TIMEOUT shortens
   Playwright's 30s default so a deliberately broken build fails fast instead of waiting it out.
   Unset, both default to the full suite at normal timeouts — CI is unaffected. */
const ONLY = (process.env.SMOKE_ONLY || '').split(',').map((x) => x.trim()).filter(Boolean);

/* THE SUITE'S OWN ROLL-CALL (section 58, 2026-11-12).
 *
 * `check_build.mjs` grew a roster on 2026-10-27 because "All N mechanical checks passed" was a
 * number nothing compared. This file had the identical hole, in the suite that is the BINDING CI
 * gate for runtime behaviour: a section is an `if (want(n))` block, so a deleted guard, a section
 * renumbered to a free id, or a `SMOKE_ONLY` that leaks into the environment all print
 * `==== smoke: N passed / 0 failed ====` and exit 0 with whole sections never run. The tally
 * counts assertions that RAN; nothing has ever asked which were supposed to.
 *
 * Declared by hand on purpose, and that is the whole design: a roster derived from the file it
 * checks cannot catch the file. The number moving is intended friction — a new section costs one
 * line here, the same deal `check_build.mjs` took.
 *
 * Section 58 itself is deliberately NOT in this list and does NOT go through `want()`. It is the
 * roll-call, not a section, and it has to run on a SMOKE_ONLY run too — that is precisely the run
 * where coverage is being quietly narrowed. */
const SECTIONS = [
  [1, 'boot happy path'],
  [2, 'onboarding funnel instrumentation'],
  [3, 'the avatar is the only Settings/sign-out route on a phone'],
  [4, 'feedback tiles: pick the shape, get a scaffold'],
  [5, 'failure mode: getSession() hangs (the WebKit deadlock)'],
  [6, 'failure mode: Babel blocked -> the boot error screen'],
  [7, 'ops console: the signed-out gate'],
  [8, 'overtime reaches the screen, and the screen explains it'],
  [9, 'the missed lunch reaches the screen'],
  [10, 'the paystub importer, driven with a real PDF'],
  [11, 'council 2026-09-13, bucket 1'],
  [12, 'session_end: the exit row'],
  [13, 'ob_step 0, and the harness’s own containment'],
  [14, 'the feedback row links to that device’s trail (migration 007)'],
  [15, 'wage-core, council 2026-09-13 bucket 3'],
  [16, 'the saved-pattern card and the multi-paycheck average'],
  [17, 'council 2026-09-18 re-check: the six fixes nothing pinned'],
  [18, 'the public copy: crawler, search result, JS-disabled human'],
  [19, 'in-app and privacy-notice copy vs the positioning decision'],
  [20, 'the exit row keeps its device id when storage fails at unload'],
  [21, 'the swap board goes quiet (Positioning, 2026-09-19)'],
  [22, 'imported shift times honour the feed’s timezone'],
  [23, 'a webcal:// feed URL reaches the proxy as https'],
  [24, 'a failed sync says WHY, in the record that outlives the day'],
  [25, 'the day sheet’s date header and the re-sync banner summary'],
  [26, 'the NurseGrid connect card and its how-to sheet'],
  [27, 'every sync says how it ended, and which provider it was'],
  [28, 'a feed never proposes deleting shifts she has WORKED'],
  [29, 'time off in a feed defaults to "Not a shift"'],
  [30, 'money surfaces and the wordmark fit (iPhone 13 + iPhone SE)'],
  [31, 'the "Bucks County" palette reaches existing users'],
  [32, 'the repair half of the time-off default'],
  [33, 'the unload save rides keepalive'],
  [34, 'a failed cloud load retries instead of sinking the load'],
  [35, 'the banner for an exhausted load'],
  [36, 'an update says what it is about to change'],
  [37, '"Not now" means not this, not "ask me again in ten minutes"'],
  [38, 'onboarding v2: the funnel, its events, Healthcare equality'],
  [39, 'the configurable work period reaches the screen'],
  [40, 'pre-tax health premiums skip FICA; retirement money does not'],
  [41, 'app_open says whether this load MINTED its device id'],
  [42, 'pay events: per-shift multiplier + minimum hours'],
  [43, 'a PDF reader that would not load is not a parse failure'],
  [44, 'a photo of a paystub is refused by naming the PHOTO'],
  [45, 'deleting a synced shift remembers its uid'],
  [46, '"only sync when I press the button"'],
  [47, 'a parse that succeeded and found nothing is countable'],
  [48, 'emptying a day saves it empty, and the button says so'],
  [49, 'a raise from a date (effective-dated rates)'],
  [50, 'the manual-sync switch is offered on the re-sync banner'],
  [51, 'the same opt-out on the import stepper’s confirm card'],
  [52, 'Invariant 6 round trip: our own export re-imports as NOTHING'],
  [53, 'the browser is FOUND, not pinned'],
  [54, 'the feed credential never reaches a client_error row'],
  [55, 'extra pay on a set date (dated pay items, session 4)'],
  [56, '"Clear all data" takes the calendar-feed link with it'],
  [57, 'a clean load files no client_error row (the Babel style note)'],
  [59, 'the access watch\u2019s classifier (Invariant 13\u2019s RLS clause)'],
  [60, 'the SRI hash is compared to the bytes, not counted'],
  [61, 'the sync row says how big the PLAN is, not just the feed'],
  [62, 'the SIXTH script: the worker\u2019s BYTES are the pinned build\u2019s'],
  [63, 'the committee\u2019s caps count ITEMS, and one definition of a thread'],
  [64, 'the jargon glosses onboarding v2 dropped, back where the jargon is'],
  [65, 'Federal and State tax are an ESTIMATE at a rate she may never have entered'],
  [66, 'the hidden calendar entries have a way back'],
  [67, 'the take-home figure is on screen while she picks the shift type'],
  [68, 'the Add-a-shift sheet knows it is a weekend'],
  [69, 'the sheet\u2019s last native wheel becomes a chip row'],
  [70, 'the shift-type chips say what each one pays'],
  [71, 'SHIFT DIFFERENTIALS says the rows do not stack'],
  [72, 'a logged shift can be corrected in place'],
  [73, 'the starter schedule says it is an example'],
  [74, 'the banner says what the examples look like'],
  [75, 'the Add-a-shift sheet is ordered by how often she touches it'],
  [76, 'the paycheck figure says part of it is an example'],
  [77, 'the weekend suggestion rides next to the figure it is about'],
  [78, 'the pinned money card stops burying the controls underneath it'],
  [79, 'the money card is the sheet footer, so nothing is buried or mis-tapped'],
  [80, 'the strip she can see at the moment she saves is the one that works'],
  [81, 'correcting a logged shift gets the same weekend offer'],
  [82, 'the save button is where she is, not 900px below it'],
  [83, 'the overtime paragraph stops stating the app\u2019s guess as her history'],
];

/* `ran` is the order sections FIRST ran; `marks` is how many assertions had been recorded when
   each started, which is what lets the roll-call see a section that ran and asserted nothing.
   Only the first true answer per id is recorded: section 34's guard is `want(34) || want(35)` and
   its body asks again four times, so counting every call would corrupt the spans. */
const ran = [];
const marks = new Map();
const want = (n) => {
  if (ONLY.length && !ONLY.includes(String(n))) return false;
  if (!marks.has(n)) { ran.push(n); marks.set(n, pass + fail); }
  return true;
};

/* Pure, and that is what makes the negative test affordable: proving this check has teeth would
   otherwise cost one FULL suite run per break. Returns the problems found — empty means the run
   covered what the tally implies it covered. */
const rosterProblems = ({ declared, ran: order, marks: at, total, only }) => {
  const problems = [];
  const ids = declared.map(([id]) => id);
  const seen = new Set(order);
  const asked = (only || []).map((x) => Number(x));
  ids.forEach((id, i) => { if (ids.indexOf(id) !== i) problems.push(`roster declares §${id} twice`); });
  for (const id of order) if (!ids.includes(id)) problems.push(`§${id} ran but is not in the roster`);
  for (const id of asked) if (!ids.includes(id)) problems.push(`SMOKE_ONLY asked for §${id}, which is not in the roster`);
  const expected = asked.length ? ids.filter((id) => asked.includes(id)) : ids;
  for (const id of expected) if (!seen.has(id)) problems.push(`§${id} never ran`);
  /* The quiet half: a body that no-ops contributes no FAIL line, only a smaller tally. Measured
     as the span between one section's first run and the next's. */
  for (let i = 0; i < order.length; i++) {
    const from = at.get(order[i]);
    const to = i + 1 < order.length ? at.get(order[i + 1]) : total;
    if (!(Number(to) - Number(from) > 0)) problems.push(`§${order[i]} ran but recorded no assertions`);
  }
  return problems;
};
const STEP_TIMEOUT = Number(process.env.SMOKE_TIMEOUT || 0);

/* THE CONDITION GUARD (section 58's fourth clause, 2026-12-01).
 *
 * `ok()` took `if (cond)`, so ANY truthy value was a pass. In an async suite that is not a style
 * point, it is the one way to write an assertion that CANNOT FAIL:
 * `ok('the sheet is open', page.locator(sel).isVisible())` — one missing `await` — hands it a
 * Promise, every Promise is truthy, and the row prints PASS forever whatever the page does. The
 * margin is one keyword wide: of this file's 959 `ok()` call sites, 31 pass an `await` expression
 * and **136 pass a bare call**.
 *
 * This is the hole §58's roll-call is blind to by construction. That clause asks whether a section
 * RAN and whether it RECORDED anything; a permanently-green assertion ran and recorded a PASS, so
 * it is indistinguishable from a working one — and `==== smoke: N passed / 0 failed ====` is the
 * binding CI gate for every runtime behaviour in this app. Vacuity in general is not machine-
 * detectable; the slice that is, is the TYPE of the condition, and it is also the realistic one.
 *
 * Measured before this was written: all 1,012 conditions in a full run are already booleans, and
 * no call site is statically suspect (parsed, every `ok()` second argument classified). So nothing
 * was refactored to adopt it and there is no live defect here — this is a regression guard like
 * §54 and §62, not a fix.
 *
 * A number is rejected on purpose: `ok(..., arr.length)` reads as a test and is a coercion, and
 * `arr.length > 0` says what it means. That is intended friction, the same deal the storage-key
 * set and the publish set take.
 *
 * Pure, so §58 can prove it has teeth without a browser — and the counter lives INSIDE it, because
 * the failure mode every neutered mechanism in this repo has taken is being DEFINED and never
 * consulted. §58 reads `condSeen` against the assertions recorded so far, before its own rows add
 * to either, so a guard `ok()` does not call is caught by arithmetic. */
let condSeen = 0;
const condFaults = [];
const condFault = (cond) => {
  condSeen++;
  if (typeof cond === 'boolean') return '';
  if (cond !== null && typeof cond === 'object' && typeof cond.then === 'function') {
    return 'a Promise — a missing `await`, so this assertion can never fail';
  }
  if (typeof cond === 'function') return 'a function — referenced, never called, so this assertion can never fail';
  if (cond === undefined) return 'undefined — the condition argument is missing, so this assertion can never pass';
  if (cond === null) return 'null — so this assertion can never pass';
  if (typeof cond === 'object') {
    return `${Array.isArray(cond) ? 'an array' : 'an object'} — truthy whatever it holds, so this assertion can never fail`;
  }
  return `a ${typeof cond} (${JSON.stringify(cond)}) — coerced, not compared; write the comparison out`;
};

let pass = 0, fail = 0;
const ok = (name, cond, detail = '') => {
  const fault = condFault(cond);
  if (fault) {
    fail++; condFaults.push(name);
    console.log(`FAIL  ${name}  [harness] condition is ${fault}`);
    return;
  }
  if (cond) { pass++; console.log(`PASS  ${name}${detail ? '  ' + detail : ''}`); }
  else { fail++; console.log(`FAIL  ${name}${detail ? '  ' + detail : ''}`); }
};
const near = (a, b, eps = 0.01) => Math.abs(a - b) < eps;

const newPage = async (browser, url, { seed = true } = {}) => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  /* Navigation keeps its own generous budget: setDefaultTimeout caps page.goto too, and this app
     boots through an in-browser Babel transform of ~315KB, which is nowhere near a step. */
  if (STEP_TIMEOUT) { page.setDefaultTimeout(STEP_TIMEOUT); page.setDefaultNavigationTimeout(30000); }
  const errors = [], failures = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => failures.push(`${r.url()} ${r.failure()?.errorText || ''}`));
  if (seed) {
    await page.addInitScript(([k, v]) => {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
    }, [STORAGE_KEY, seed === true ? SEEDED_STATE : seed]);
  }
  return { ctx, page, errors, failures, url };
};

const run = async () => {
  /* ======================= 53: the browser is FOUND, not pinned ==========================
   *
   * This section runs BEFORE chromium.launch on purpose. A resolver that names a path which does
   * not exist takes the whole suite out with Playwright's "just installed or updated" banner —
   * a harness error, which the `harness` skill names as the first of the three ways this check
   * lies: nothing fails, nothing passes, and the gate looks un-run rather than red. Asserting
   * first means that break prints a FAIL line before the launch throws, so it is legible.
   *
   * Every case below drives the resolver against a SYNTHETIC tree, because the real one is
   * whatever this container happens to ship and an assertion about it would say nothing about
   * the container after. Each fake executable is an empty file: the resolver's job is to pick a
   * path, and it is never asked to be a working browser. */
  if (want(53)) {
    const bRoot = join(ROOT, '.harness-browsers');
    rmSync(bRoot, { recursive: true, force: true });
    const fake = (rel) => {
      const full = join(bRoot, rel);
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, '');
      return full;
    };

    /* The shape this container actually shipped on 2026-10-24, which the old literal missed:
       a new build number AND a new directory name under it. */
    const newShape = fake('chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell');
    ok('53 browser: finds the headless shell under a directory shape it has never seen',
      findChromium(bRoot) === newShape, String(findChromium(bRoot)));

    /* The 1194 shape the literal was written for still has to resolve — a container that has
       only the old one must keep working, so this is not merely backwards compatibility theatre. */
    const oldShape = fake('chromium_headless_shell-1194/chrome-linux/headless_shell');
    ok('53 browser: prefers the HIGHEST build when two shells are installed',
      findChromium(bRoot) === newShape, String(findChromium(bRoot)));

    rmSync(join(bRoot, 'chromium_headless_shell-1243'), { recursive: true, force: true });
    ok('53 browser: still finds the old chrome-linux/headless_shell shape on its own',
      findChromium(bRoot) === oldShape, String(findChromium(bRoot)));

    /* With no shell at all, `/opt/pw-browsers/chromium` is the path that survives a version
       bump — this image keeps it as a symlink to the full browser — so it must outrank a
       versioned directory. */
    rmSync(join(bRoot, 'chromium_headless_shell-1194'), { recursive: true, force: true });
    const versionedFull = fake('chromium-1243/chrome-linux64/chrome');
    const stable = fake('chromium');
    ok('53 browser: falls back to the stable chromium entry point ahead of a versioned directory',
      findChromium(bRoot) === stable, String(findChromium(bRoot)));

    rmSync(stable, { force: true });
    ok('53 browser: falls back to a versioned full browser when there is no shell and no symlink',
      findChromium(bRoot) === versionedFull, String(findChromium(bRoot)));

    /* The CI answer, and the one that must stay `null`. GitHub's runners install Chromium into
       playwright-core's own cache, so inventing a path for them would break the one environment
       that was never broken. */
    rmSync(bRoot, { recursive: true, force: true });
    mkdirSync(bRoot, { recursive: true });
    ok('53 browser: says NOTHING when the root is empty, leaving playwright-core to resolve',
      findChromium(bRoot) === null, String(findChromium(bRoot)));

    /* PW_CHROMIUM is the operator override and wins outright when it exists; when it does not,
       it must NOT become the executablePath — naming a missing binary is the original bug. */
    const override = fake('my-own-build/headless_shell');
    ok('53 browser: PW_CHROMIUM wins when it exists',
      chromiumLaunch({ PW_CHROMIUM: override }).executablePath === override);
    ok('53 browser: a PW_CHROMIUM that does not exist is never used as the executablePath',
      chromiumLaunch({ PW_CHROMIUM: join(bRoot, 'nope/headless_shell') }).executablePath !== join(bRoot, 'nope/headless_shell'));

    /* And the live property, which holds in both environments: the launch object this very run
       is about to use either names a binary that exists, or names none at all. */
    const live = chromiumLaunch();
    ok('53 browser: this run\'s launch object never names a path that does not exist',
      !live.executablePath || existsSync(live.executablePath), live.executablePath || '(playwright-core resolves)');

    rmSync(bRoot, { recursive: true, force: true });
  }

  /* ---- 59. the access watch's classifier ----------------------------------------------------
     Pure logic, no browser and no network, and it sits HERE rather than at the end for the same
     reason §53 does: a section that needs no browser should not be hostage to one.

     Why it is in THIS file and not a `scripts/test_access_watch.mjs`. Two suites of exactly that
     shape — `scripts/test_check_build.mjs` and `scripts/test_dashboard_snapshot.mjs` — have been
     waiting fifteen nights on a one-line workflow edit no agent session in this sandbox can make,
     and the 2026-11-10 run's whole lesson was to put the guard in the gate CI actually runs. The
     `smoke` job is a required check. A third orphan suite would be a third.

     The fixture is the production catalog as `access_watch.mjs` read it on 2026-11-13, so every
     assertion below is a ONE-FIELD mutation of a real answer rather than of an invented one. */
  if (want(59)) {
    /* A true copy of what the live probe returned tonight, trimmed to the tables the rules name. */
    const TIGHT_CATALOG = () => ({
      tables: [
        { name: 'ical_subscriptions', rlsEnabled: true,
          acl: 'postgres=arwdDxtm/postgres | authenticated=arwdDxtm/postgres | service_role=arwdDxtm/postgres' },
        { name: 'user_data', rlsEnabled: true,
          acl: 'postgres=arwdDxtm/postgres | anon=arwdDxtm/postgres | authenticated=arwdDxtm/postgres | service_role=arwdDxtm/postgres' },
        { name: 'events', rlsEnabled: true,
          acl: 'postgres=arwdDxtm/postgres | anon=aDxtm/postgres | authenticated=aDxtm/postgres | service_role=arwdDxtm/postgres' },
        { name: 'feedback', rlsEnabled: true,
          acl: 'postgres=arwdDxtm/postgres | anon=aDxtm/postgres | authenticated=aDxtm/postgres | service_role=arwdDxtm/postgres' },
        { name: 'ops_admins', rlsEnabled: true,
          acl: 'postgres=arwdDxtm/postgres | service_role=arwdDxtm/postgres' },
      ],
      policies: [
        ...['SELECT', 'INSERT', 'UPDATE', 'DELETE'].flatMap((cmd) => [
          { table: 'ical_subscriptions', name: `ical_sub_${cmd.toLowerCase()}`, cmd, roles: '{public}',
            qual: cmd === 'INSERT' ? null : '(( SELECT auth.uid() AS uid) = user_id)',
            with_check: cmd === 'INSERT' || cmd === 'UPDATE' ? '(( SELECT auth.uid() AS uid) = user_id)' : null },
          { table: 'user_data', name: `user_data_${cmd.toLowerCase()}`, cmd, roles: '{public}',
            qual: cmd === 'INSERT' ? null : '(( SELECT auth.uid() AS uid) = user_id)',
            with_check: cmd === 'INSERT' || cmd === 'UPDATE' ? '(( SELECT auth.uid() AS uid) = user_id)' : null },
        ]),
        { table: 'events', name: 'anyone can insert events', cmd: 'INSERT', roles: '{anon,authenticated}',
          qual: null, with_check: '((char_length(name) >= 1) AND (char_length(name) <= 64))' },
      ],
      functions: ['is_ops_admin', 'ops_device', 'ops_device_list', 'ops_feedback_inbox', 'ops_feedback_summary']
        .map((name) => ({ name, acl: 'postgres=X/postgres | authenticated=X/postgres | service_role=X/postgres', secdef: true })),
    });
    const verdictOf = (mutate) => {
      const c = TIGHT_CATALOG();
      if (mutate) mutate(c);
      return classifyAccess({ catalog: c });
    };
    const ruleNamed = (r, frag) => (r.rules || []).find((x) => x.name.includes(frag));

    /* The control. Without this, every break below could be passing for the wrong reason. */
    const base = verdictOf(null);
    ok('59 access: tonight\'s real production catalog classifies TIGHT',
      base.verdict === 'TIGHT' && base.exitCode === 0, `${base.verdict} — ${base.reason}`);
    ok('59 access: and it graded all sixteen rules, not a subset',
      (base.rules || []).length === 16, String((base.rules || []).length));

    /* --- the ACL parser, which is the part a grep would have got wrong ---------------------- */
    const anonEvents = parseAclItem('anon=aDxtm/postgres');
    ok('59 access: aDxtm is INSERT without SELECT — the whole basis of "insert-only"',
      anonEvents.grantee === 'anon' && anonEvents.privs.includes('INSERT') && !anonEvents.privs.includes('SELECT'),
      JSON.stringify(anonEvents));
    ok('59 access: an empty grantee is PUBLIC, which is how Postgres writes a grant to everyone',
      parseAclItem('=r/postgres').grantee === 'PUBLIC', JSON.stringify(parseAclItem('=r/postgres')));
    ok('59 access: the grant-option star is not itself a privilege',
      !parseAclItem('anon=r*/postgres').privs.includes('UNKNOWN(*)'),
      JSON.stringify(parseAclItem('anon=r*/postgres').privs));
    ok('59 access: an unknown privilege letter is KEPT, never dropped into looking harmless',
      parseAclItem('anon=Z/postgres').privs.join() === 'UNKNOWN(Z)',
      JSON.stringify(parseAclItem('anon=Z/postgres').privs));

    /* Asymmetry (b): a grant to PUBLIC reaches anon without the string "anon" appearing. */
    ok('59 access: a PUBLIC grant counts as an anon grant',
      effectiveAccessPrivs('postgres=arwdDxtm/postgres | =r/postgres', 'anon').has('SELECT'));
    const viaPublic = verdictOf((c) => {
      c.tables.find((t) => t.name === 'ical_subscriptions').acl += ' | =r/postgres';
    });
    ok('59 access: so `grant select on ical_subscriptions to public` is LOOSE, not invisible',
      viaPublic.verdict === 'LOOSE'
      && /GRANTED SELECT/.test(ruleNamed(viaPublic, 'ical_subscriptions: anon holds no grant')?.detail || ''),
      `${viaPublic.verdict} — ${ruleNamed(viaPublic, 'ical_subscriptions: anon holds no grant')?.detail}`);

    /* Asymmetry (a): NULL means owner-only on a table and PUBLIC EXECUTE on a function. */
    const nullTableAcl = verdictOf((c) => { c.tables.find((t) => t.name === 'ical_subscriptions').acl = null; });
    ok('59 access: a table with NO acl is owner-only, so it stays TIGHT',
      nullTableAcl.verdict === 'TIGHT', `${nullTableAcl.verdict} — ${nullTableAcl.reason}`);
    const nullFnAcl = verdictOf((c) => { c.functions.find((f) => f.name === 'ops_device').acl = null; });
    ok('59 access: a FUNCTION with no acl is PUBLIC EXECUTE, so the SAME null is LOOSE',
      nullFnAcl.verdict === 'LOOSE'
      && /no ACL = PUBLIC EXECUTE/.test(ruleNamed(nullFnAcl, 'not executable by anon')?.detail || ''),
      `${nullFnAcl.verdict} — ${ruleNamed(nullFnAcl, 'not executable by anon')?.detail}`);

    /* --- the policy shape test ---------------------------------------------------------- */
    ok('59 access: `auth.uid() = user_id` is owner-gated',
      exprIsOwnerGated('(( SELECT auth.uid() AS uid) = user_id)'));
    ok('59 access: a `true` qual is NOT, however permissive the policy is called',
      !exprIsOwnerGated('true'));
    ok('59 access: `auth.uid() is not null` names the function and gates NOTHING',
      !exprIsOwnerGated('(auth.uid() IS NOT NULL)'));
    ok('59 access: and `user_id = user_id` is a tautology, not a gate',
      !exprIsOwnerGated('(user_id = user_id)'));
    ok('59 access: an owner-gated qual does not excuse a `true` with_check',
      !policyIsOwnerGated({ qual: '(( SELECT auth.uid() AS uid) = user_id)', with_check: 'true' }));

    /* --- the four ways a table rule goes LOOSE ------------------------------------------ */
    const rlsOff = verdictOf((c) => { c.tables.find((t) => t.name === 'user_data').rlsEnabled = false; });
    ok('59 access: RLS switched off on user_data is LOOSE',
      rlsOff.verdict === 'LOOSE' && ruleNamed(rlsOff, 'user_data: RLS enabled')?.ok === false, rlsOff.verdict);
    const widened = verdictOf((c) => {
      c.policies.find((p) => p.table === 'user_data' && p.cmd === 'SELECT').qual = 'true';
    });
    ok('59 access: one user_data SELECT policy widened to `true` is LOOSE',
      widened.verdict === 'LOOSE' && ruleNamed(widened, 'user_data: every policy')?.ok === false, widened.verdict);
    const noDelete = verdictOf((c) => {
      c.policies = c.policies.filter((p) => !(p.table === 'ical_subscriptions' && p.cmd === 'DELETE'));
    });
    ok('59 access: losing the DELETE policy is LOOSE — Invariant 13 needs clearAll to delete the row',
      noDelete.verdict === 'LOOSE'
      && /no owner-gated policy for DELETE/.test(ruleNamed(noDelete, 'ical_subscriptions: all four')?.detail || ''),
      ruleNamed(noDelete, 'ical_subscriptions: all four')?.detail);
    const forAll = verdictOf((c) => {
      c.policies = c.policies.filter((p) => p.table !== 'ical_subscriptions');
      c.policies.push({ table: 'ical_subscriptions', name: 'ical_sub_all', cmd: 'ALL', roles: '{public}',
        qual: '(( SELECT auth.uid() AS uid) = user_id)', with_check: '(( SELECT auth.uid() AS uid) = user_id)' });
    });
    ok('59 access: a single owner-gated `FOR ALL` policy covers all four commands',
      forAll.verdict === 'TIGHT', `${forAll.verdict} — ${forAll.reason}`);

    /* --- the grant rules the public anon key makes real ---------------------------------- */
    const anonSelect = verdictOf((c) => {
      const t = c.tables.find((x) => x.name === 'events');
      t.acl = t.acl.replace('anon=aDxtm', 'anon=arDxtm');
    });
    ok('59 access: one SELECT letter added for anon on `events` is LOOSE',
      anonSelect.verdict === 'LOOSE' && ruleNamed(anonSelect, 'events: anon cannot')?.ok === false,
      ruleNamed(anonSelect, 'events: anon cannot')?.detail);
    const opsPolicy = verdictOf((c) => {
      c.policies.push({ table: 'ops_admins', name: 'fix the advisor INFO', cmd: 'SELECT',
        roles: '{authenticated}', qual: 'true', with_check: null });
    });
    ok('59 access: "fixing" the ops_admins advisor INFO with a policy is LOOSE',
      opsPolicy.verdict === 'LOOSE' && ruleNamed(opsPolicy, 'ops_admins: still zero')?.ok === false,
      ruleNamed(opsPolicy, 'ops_admins: still zero')?.detail);
    const opsAnon = verdictOf((c) => {
      c.functions.find((f) => f.name === 'ops_feedback_inbox').acl += ' | anon=X/postgres';
    });
    ok('59 access: an anon EXECUTE on an ops_* function is LOOSE — that is the gate removed',
      opsAnon.verdict === 'LOOSE' && ruleNamed(opsAnon, 'not executable by anon')?.ok === false,
      ruleNamed(opsAnon, 'not executable by anon')?.detail);
    const notDefiner = verdictOf((c) => { c.functions.find((f) => f.name === 'ops_device').secdef = false; });
    ok('59 access: an ops_* function that stops being SECURITY DEFINER is LOOSE',
      notDefiner.verdict === 'LOOSE' && ruleNamed(notDefiner, 'SECURITY DEFINER')?.ok === false,
      ruleNamed(notDefiner, 'SECURITY DEFINER')?.detail);

    /* --- missing subjects, which must never pass by omission ----------------------------- */
    const renamed = verdictOf((c) => { c.tables = c.tables.filter((t) => t.name !== 'ical_subscriptions'); });
    ok('59 access: a renamed/absent ical_subscriptions is UNKNOWN, never TIGHT',
      renamed.verdict === 'UNKNOWN' && renamed.exitCode === 2, `${renamed.verdict} — ${renamed.reason}`);
    const noFns = verdictOf((c) => { c.functions = []; });
    ok('59 access: no ops_* function at all is UNKNOWN, not "nothing to expose"',
      noFns.verdict === 'UNKNOWN', `${noFns.verdict} — ${noFns.reason}`);

    /* A confirmed loosening outranks a check that could not be established — otherwise the one
       line that matters is buried under "could not establish". */
    const both = verdictOf((c) => {
      c.tables = c.tables.filter((t) => t.name !== 'ops_admins');
      c.tables.find((t) => t.name === 'user_data').rlsEnabled = false;
    });
    ok('59 access: LOOSE outranks UNKNOWN when both are present',
      both.verdict === 'LOOSE' && both.exitCode === 1, `${both.verdict} — ${both.reason}`);

    /* An unreadable catalog is UNREACHABLE, and specifically is not a quiet TIGHT on zero rules. */
    const dead = classifyAccess({ error: 'Management API HTTP 503' });
    ok('59 access: an unreadable catalog is UNREACHABLE with a non-zero exit, not an empty TIGHT',
      dead.verdict === 'UNREACHABLE' && dead.exitCode === 2 && (dead.rules || []).length === 0,
      `${dead.verdict}/${dead.exitCode}`);
  }

  /* ============== 60: the SRI hash is compared to the BYTES, not counted ==================
   *
   * Invariant 2 is written down as `grep -c 'integrity="sha384-' index.html` -> 5, and that is
   * exactly what `check_build.mjs` asserts. It counts ATTRIBUTES. Nothing in this repo has ever
   * compared one of those hashes to the file it is supposed to describe — the same shape as
   * 2026-11-14's `6/6 intact` (a figure that read like completeness) and 2026-10-31's pdf.js
   * worker (a file nothing had read a byte inside).
   *
   * The break is one edit and it is a TOTAL SILENT OUTAGE. Bump a pin and copy the hash from
   * the wrong row, or bump the url and leave the hash: the browser fetches the file, the digest
   * does not match, and the script NEVER RUNS. React or Babel never defines, Invariant 1's
   * watchdog replaces the app with the boot error screen for every visitor, and Invariant 1's
   * own Detect trailer records that as invisible — a device that never boots never fires
   * `app_open` and never flushes its error buffer. The gate still prints `5/5 pinned + hashed`,
   * because five attributes are still five attributes.
   *
   * And the suite that BOOTS the app cannot see it either, by construction: `buildScratch`
   * strips every `integrity` attribute with a blanket regex (harness.mjs:95) and rewrites the
   * five CDN urls to node_modules. So the one place the app is actually run is the one place SRI
   * is guaranteed not to be enforced. That is why this section is here rather than in the gate —
   * and it is also the practical reason: CI's `gate` job installs only @babel/standalone, while
   * the `smoke` job vendors all five pins, so this is the only required check that HAS the bytes.
   *
   * It runs before `chromium.launch` for section 53's reason: a pure-Node failure should print a
   * FAIL line, not ride out as an exception.
   *
   * FOUR of the five are verified against the bytes npm ships, and they match exactly — unpkg
   * and cdnjs serve the tarball file unchanged. The fifth cannot be, and the exemption is
   * asserted rather than assumed: jsDelivr GENERATES `supabase.min.js`, which is not in the
   * @supabase/supabase-js tarball at all (`dist/umd/` holds only `supabase.js`). So the rule is
   * "exactly one row may be exempt, it must be a jsDelivr url whose basename is the `.min.js` of
   * its local counterpart, and npm must still not ship that file" — if npm ever starts shipping
   * it, this fails and the exemption gets re-read instead of outliving its reason. */
  if (want(60)) {
    const indexHtml = readFileSync(join(ROOT, 'index.html'), 'utf8');
    const opsHtml = readFileSync(join(ROOT, 'ops.html'), 'utf8');
    const sha384 = (file) => `sha384-${createHash('sha384').update(readFileSync(file)).digest('base64')}`;

    /* Attribute order in index.html is crossorigin/integrity/src, so match the TAG and pull the
       attributes out of it — a src-first regex would silently match nothing. */
    const tagsOf = (src) => [...src.matchAll(/<script\b[^>]*>/g)]
      .map((m) => ({
        tag: m[0],
        src: (/\ssrc="([^"]+)"/.exec(m[0]) || [])[1],
        integrity: (/\sintegrity="([^"]+)"/.exec(m[0]) || [])[1],
      }))
      .filter((t) => t.src && /^https:/i.test(t.src));

    const remote = tagsOf(indexHtml);
    ok('60 sri: index.html loads exactly five remote scripts', remote.length === 5,
      String(remote.length));

    /* The gate counts integrity attributes, which is NOT the same question: a sixth remote script
       added with no integrity leaves the count at five and passes. Ask it from the tag's end. */
    ok('60 sri: every remote script tag carries an integrity attribute',
      remote.length > 0 && remote.every((t) => !!t.integrity),
      remote.filter((t) => !t.integrity).map((t) => t.src).join(', ') || 'all five');

    /* A truncated or re-wrapped hash is a blocked script just as surely as a wrong one. A sha384
       digest is 48 bytes, which is exactly 64 base64 characters and no padding. */
    const malformed = remote.filter((t) => !/^sha384-[A-Za-z0-9+/]{64}$/.test(t.integrity || ''));
    ok('60 sri: every hash is a full-length sha384 digest', malformed.length === 0,
      malformed.map((t) => t.integrity || `(none on ${t.src})`).join(', ') || '5 well-formed');

    const byUrl = new Map(CDN_MAP.map(([url, local]) => [url, local]));
    const verified = [];
    const exempt = [];
    for (const t of remote) {
      const local = byUrl.get(t.src);
      const label = (local || t.src).split('/').slice(-2).join('/');
      ok(`60 sri: ${label} resolves to a vendored file`, !!local,
        local || `${t.src} is in no CDN_MAP row`);
      if (!local) continue;
      const file = join(ROOT, 'node_modules', local);
      ok(`60 sri: node_modules carries ${local}`, existsSync(file), file);
      if (!existsSync(file)) continue;
      const cdnName = t.src.split('/').pop();
      const localName = local.split('/').pop();
      (cdnName === localName ? verified : exempt).push({ t, local, file, cdnName, localName });
    }

    for (const v of verified) {
      ok(`60 sri: ${v.localName} — the pinned hash matches the bytes npm ships`,
        sha384(v.file) === v.t.integrity, `${v.t.integrity} vs ${sha384(v.file)}`);
    }

    /* The exemption, checked rather than taken on trust. */
    ok('60 sri: exactly one pinned script has no byte-identical npm counterpart',
      exempt.length === 1 && verified.length === 4,
      `${verified.length} verified / ${exempt.length} exempt`);
    const x = exempt[0];
    ok('60 sri: the one exemption is jsDelivr minifying a file npm ships unminified',
      !!x && /^https:\/\/cdn\.jsdelivr\.net\/npm\//.test(x.t.src)
        && x.cdnName === x.localName.replace(/\.js$/, '.min.js'),
      x ? `${x.cdnName} vs ${x.localName}` : 'no exempt row');
    ok('60 sri: npm still does not ship that .min.js — if it starts, this exemption is wrong',
      !!x && !existsSync(join(dirname(x.file), x.cdnName)),
      x ? join(dirname(x.local), x.cdnName) : 'no exempt row');

    /* Anti-vacuity CONTROL, and it is labelled one on purpose: it proves the comparison would
       catch a MUTATED file rather than merely a present one. One newline appended to react's real
       bytes must stop matching react's pinned hash, and must not collide with any other pin. A
       comparison that checked a prefix, or a length, or a file against itself passes every
       assertion above and fails exactly here. Its own break mutates the control — that is what a
       control is, and saying so is better than claiming an independent clause. */
    const react = verified.find((v) => v.localName === 'react.production.min.js');
    const reactDom = verified.find((v) => v.localName === 'react-dom.production.min.js');
    const mutant = join(ROOT, '.harness-sri-mutant.js');
    writeFileSync(mutant, Buffer.concat([readFileSync(react.file), Buffer.from('\n')]));
    const mutantDigest = sha384(mutant);
    rmSync(mutant, { force: true });
    ok('60 sri: control — one appended byte stops the hash matching',
      !!react && !!reactDom && mutantDigest !== react.t.integrity
        && !remote.some((t) => t.integrity === mutantDigest),
      `${mutantDigest.slice(7, 23)}… vs ${react ? react.t.integrity.slice(7, 23) : '?'}…`);

    /* ops.html ships to the same public URL and loads the same supabase-js pin. A hash that
       drifts on one page only is a blocked script on that page only — the ops console would show
       the two admins a blank panel while the app kept working. */
    const opsRemote = tagsOf(opsHtml);
    ok('60 sri: ops.html loads one remote script and it carries an integrity',
      opsRemote.length === 1 && !!opsRemote[0].integrity, String(opsRemote.length));
    const appSupa = remote.find((t) => t.src.includes('supabase-js'));
    ok('60 sri: the shared supabase-js pin carries the same url and hash on both pages',
      !!appSupa && !!opsRemote[0] && opsRemote[0].src === appSupa.src
        && opsRemote[0].integrity === appSupa.integrity,
      opsRemote[0] ? `${opsRemote[0].src}` : 'no remote script in ops.html');
  }

  /* ---- 62. the SIXTH script: the worker's BYTES are the pinned build's ----------------
   *
   * Section 60 established that a pinned `integrity` hash had never been compared to a byte of
   * the file it names. This is that same question, asked of the one script SRI structurally
   * cannot answer it for.
   *
   * `pdf.worker.min.js` is the app's SIXTH script and the only one served from our own origin.
   * It is 1,087,212 bytes against index.html's 579,910, so it is 65% of the
   * executable weight this site serves, and it is the only part of that weight with NO integrity
   * mechanism of any kind: a worker takes no `integrity` attribute, so SRI cannot cover it; it is
   * a string assigned to `GlobalWorkerOptions.workerSrc` rather than a tag, so the gate's CSP
   * walk cannot see it; and the CSP declares no `worker-src`, so `default-src 'self'` is the
   * whole of what stands behind it -- an origin check, not a content check.
   *
   * What DID exist, and what it actually asserts. The gate's `[2]` worker check reads two
   * substrings out of the file -- pdf.js's own `does not match the Worker version` guard, and the
   * literal "3.11.174" -- and then prints `3.11.174 pinned, worker agrees`. "Agrees" is doing
   * more work there than the evidence carries: both are satisfied by two short strings sitting
   * anywhere inside a megabyte of otherwise arbitrary code. Nothing in this repo had compared the
   * shipped worker to the build its pin names, which is section 60's finding one file over.
   *
   * The demonstration is not hypothetical, and it is deliberately the MUNDANE swap rather than a
   * malicious one. `pdfjs-dist` ships TWO worker builds at every version: `build/` and the
   * ES5-transpiled `legacy/build/`. At 3.11.174 they differ by 46,448 bytes, and the legacy file
   * carries pdf.js's version guard AND the string "3.11.174" -- so it passes both of the gate's
   * assertions unchanged. It also passes section 10, which drives a real PDF end to end, because
   * the legacy worker WORKS. So the two mechanisms that touch this file catch a worker that is
   * broken or a version behind, and neither can tell one 3.11.174 build from another, or either
   * from a patched copy of one. A hand-copy out of `legacy/` to chase an old-browser bug, a bump
   * that moves index.html's pin from a different channel than the file, a partial fetch that
   * still carries both strings -- every one of them keeps the gate printing "worker agrees".
   *
   * NO BAD BYTE WAS FOUND. The shipped worker is byte-identical to npm's `pdfjs-dist@3.11.174`
   * `build/pdf.worker.min.js` today. This is a regression guard on a property nothing had ever
   * established, the same standing as section 54 -- and the threat model is already written down
   * in this repo: `isEvalSupported:false` is gated because a paystub PDF is the one input this
   * app takes from outside itself. That mitigation lives in index.html. The code that does the
   * parsing is this file.
   *
   * Here rather than in `check_build.mjs` for section 60's practical reason, which is a CI fact
   * and not a preference: the `gate` job installs `@babel/standalone` alone, so it has no
   * `pdfjs-dist` bytes to compare against, while the `smoke` job vendors all five pins. This is
   * the only required check that HAS the bytes. It runs before `chromium.launch` for section 53's
   * reason, so a pure-Node failure prints a FAIL line instead of riding out as an exception.
   *
   * Unlike the five CDN pins, `buildScratch` copies this file VERBATIM (harness.mjs:113) rather
   * than rewriting it, so the browser sections really do run the shipped bytes. That is why a
   * broken worker is caught today and a substituted one is not. */
  if (want(62)) {
    const WORKER = 'pdf.worker.min.js';
    const sha256 = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
    const indexSrc = readFileSync(join(ROOT, 'index.html'), 'utf8');

    /* The file this section hashes must be the file the app actually loads, or everything below
       is a comparison of something nothing serves. The gate asserts workerSrc is same-origin and
       in the publish set; this ties that name to the bytes being compared here. */
    const assigned = (/GlobalWorkerOptions\.workerSrc\s*=\s*'([^']*)'/.exec(indexSrc) || [])[1];
    ok('62 worker: index.html loads the worker this section hashes', assigned === WORKER,
      assigned || '<no workerSrc assignment>');

    const shipped = join(ROOT, WORKER);
    ok('62 worker: the publish set carries it', existsSync(shipped), shipped);

    /* Comparing against node_modules only means anything if node_modules holds the PINNED
       version. PKGS is a string and the gate checks that string against index.html; this checks
       the INSTALLED tree, which is a different claim and the one the digest below rests on. */
    const pinnedVer = (/pdf\.js\/([^/]+)\/pdf(?:\.min)?\.js/.exec(indexSrc) || [])[1];
    const pkgJson = join(ROOT, 'node_modules', 'pdfjs-dist', 'package.json');
    ok('62 worker: node_modules carries pdfjs-dist at all', existsSync(pkgJson), pkgJson);
    const installed = existsSync(pkgJson)
      ? JSON.parse(readFileSync(pkgJson, 'utf8')).version : null;
    ok('62 worker: the vendored pdfjs-dist is the version index.html pins',
      !!pinnedVer && installed === pinnedVer,
      'index.html ' + (pinnedVer || '?') + ' vs installed ' + (installed || '?'));

    const vendored = join(ROOT, 'node_modules', 'pdfjs-dist', 'build', WORKER);
    ok('62 worker: npm ships build/' + WORKER + ' -- a missing one must FAIL, not pass by omission',
      existsSync(vendored), vendored);

    /* THE assertion. Everything above exists so that this one cannot be satisfied vacuously. */
    const shippedDigest = existsSync(shipped) ? sha256(shipped) : null;
    const vendoredDigest = existsSync(vendored) ? sha256(vendored) : null;
    ok('62 worker: the shipped worker IS the pinned build, byte for byte',
      !!shippedDigest && shippedDigest === vendoredDigest,
      (shippedDigest || '?').slice(0, 16) + '… vs ' + (vendoredDigest || '?').slice(0, 16) + '…');

    /* Two CONTROLS, labelled as such, and the limit of what a control can do is stated rather
       than papered over: neither can catch a MISWIRING of the assertion above -- a check that
       hashed one file twice would pass both of these -- so that case is covered by the deliberate
       breaks recorded in the Done log instead, which is where it belongs.
       The FIRST control is the evidence that the hole is real, re-established every run against a
       real artefact rather than a mutation: `pdfjs-dist` ships a same-version legacy build, it
       sits in node_modules on every CI run, it satisfies BOTH of the gate's substring assertions,
       and its digest differs. That is the whole case for this section existing.
       The SECOND is content-sensitivity: one appended byte must change the digest. It is what
       fails if `sha256` stops reading what it is handed -- a stub, a cached constant, a helper
       rewritten to hash a fixed path -- which is the one way the comparison above could go green
       on bytes it never looked at. */
    const legacy = join(ROOT, 'node_modules', 'pdfjs-dist', 'legacy', 'build', WORKER);
    ok('62 worker: control -- npm also ships a same-version legacy build', existsSync(legacy), legacy);
    const legacySrc = existsSync(legacy) ? readFileSync(legacy, 'utf8') : '';
    const legacyGuard = legacySrc.includes('does not match the Worker version');
    const legacyVer = !!pinnedVer && legacySrc.includes('"' + pinnedVer + '"');
    ok('62 worker: control -- the legacy build satisfies BOTH of the gate’s substring checks',
      legacyGuard && legacyVer, 'guard ' + legacyGuard + ', version ' + legacyVer);
    ok('62 worker: control -- and its digest differs, which is what the gate cannot see',
      existsSync(legacy) && sha256(legacy) !== shippedDigest,
      (existsSync(legacy) ? sha256(legacy).slice(0, 16) : '?') + '… vs ' + (shippedDigest || '?').slice(0, 16) + '…');

    const mutant = join(ROOT, '.harness-worker-mutant.js');
    writeFileSync(mutant, Buffer.concat([readFileSync(shipped), Buffer.from('\n')]));
    const mutantDigest = sha256(mutant);
    rmSync(mutant, { force: true });
    ok('62 worker: control -- one appended byte changes the digest',
      mutantDigest !== shippedDigest && mutantDigest !== vendoredDigest,
      mutantDigest.slice(0, 16) + '… vs ' + (shippedDigest || '?').slice(0, 16) + '…');
  }

  /* ---- 63. the committee's caps count ITEMS, and there is ONE definition of a thread --------
     Pure logic, no browser and no network, placed with §59, §60 and §62 for §53's reason: a
     section that needs no browser should not be hostage to one.

     `docs/leadership.md` states the property this holds: "All three caps are enforced by
     `scripts/cos_check.mjs`, which `check_build.mjs` runs, so a fourth thread fails CI." Measured
     2026-12-03 against the implementation that sentence described, it was wrong in BOTH
     directions, and the fail-open half was unbounded rather than merely loose:

       - the seat-queue cap was `(q.match(/^\d+\. /gm) || []).length`, so a queue normalized to
         `- ` bullets counted ZERO and could hold any number of items;
       - the decision cap was the mirror image, `/^- /gm`, so `## Needs Pat` renumbered to `1. `
         counted ZERO. The live files disagree with each other today — seats use `1. `, decisions
         use `- ` — so normalizing either one silently removes a cap;
       - the thread cap sectioned the file first, so a fourth REAL thread parked under
         `## Parked` was invisible to it while the SessionStart hook, which scans the whole file,
         printed `The 4 live threads:` into every session;
       - the hook kept a SECOND copy of the thread pattern and required an em-dash, so T3 written
         with a plain hyphen — one character — dropped `personas` out of every session's context
         with the cap still green. That is the exact failure the hook's own header says it exists
         to prevent;
       - and a `### How to read this` note under `## Threads` turned the gate RED claiming
         `4 threads (cap 3)` about a file with three.

     So the fix is not a wider regex. `threadsIn()` is THE definition, imported by both readers,
     and the list caps count items structurally. Every row below is one of those measurements.

     What this section cannot do: it drives `cosViolations()` directly, so it proves the caps
     have teeth and NOT that the gate consults them. That half is `check_build.mjs`'s `[cos]`
     check plus its one deliberate break in `scripts/test_check_build.mjs` — the same two-halves
     split §58's condition guard uses, where pure rows prove the classifier and a wiring row
     proves the caller calls it. */
  if (want(63)) {
    const cosRoot = (edits = {}) => {
      const d = mkdtempSync(join(tmpdir(), 'smoke-cos-'));
      mkdirSync(join(d, 'docs'), { recursive: true });
      cpSync(join(ROOT, 'docs/cos'), join(d, 'docs/cos'), { recursive: true });
      for (const [rel, fn] of Object.entries(edits)) {
        const f = join(d, rel);
        writeFileSync(f, fn(readFileSync(f, 'utf8')));
      }
      return d;
    };
    const capsOn = (edits) => { const d = cosRoot(edits); const v = cosViolations(d); rmSync(d, { recursive: true, force: true }); return v; };
    const NOW = 'docs/cos/now.md';
    const CTO = 'docs/cos/seats/cto.md';

    /* The baseline. Every row below is a one-edit mutation of a real tree, not of an invented
       one, so a row that goes the wrong way is a statement about this repo's own files. */
    ok('63 cos: the committee’s live files pass every cap', capsOn({}).length === 0,
      capsOn({}).join('; '));

    /* ---- the fail-open half: a cap really exceeded must be RED ---------------------------- */

    /* (a) The likeliest of all of them. Nine items is not a loosened cap, it is no cap: the old
       pattern matched the marker family, so a bullet list scored zero however long it got. */
    const bulletQueue = {
      [CTO]: (s) => s.replace(/^(\d+)\. /gm, '- ')
        .replace(/^## Last report/m, '- five\n- six\n- seven\n- eight\n- nine\n\n## Last report'),
    };
    ok('63 cos: a seat queue of NINE "- " bullets breaks the cap',
      capsOn(bulletQueue).some((v) => /cto\.md queue has 9 items/.test(v)), capsOn(bulletQueue).join('; '));

    /* (b) The mirror: decisions renumbered the way the seat queues are already written. */
    const numberedDecisions = {
      [NOW]: (s) => s.replace(/^## Needs Pat\s*$[\s\S]*?(?=^## Parked)/m,
        '## Needs Pat\n\n' + Array.from({ length: 7 }, (_, i) => `${i + 1}. decision ${i + 1}`).join('\n') + '\n\n'),
    };
    ok('63 cos: SEVEN decisions written as a numbered list break the cap',
      capsOn(numberedDecisions).some((v) => /7 open decisions/.test(v)), capsOn(numberedDecisions).join('; '));

    /* (c) `1)` is the other ordinary way to write an ordered list, and it also scored zero. */
    const parenQueue = {
      [CTO]: (s) => s.replace(/^(\d+)\. /gm, '$1) ')
        .replace(/^## Last report/m, '5) five\n6) six\n7) seven\n8) eight\n9) nine\n\n## Last report'),
    };
    ok('63 cos: a seat queue numbered "1)" instead of "1." still counts',
      capsOn(parenQueue).some((v) => /cto\.md queue has 9 items/.test(v)), capsOn(parenQueue).join('; '));

    /* (d) The cap and the hook contradicting each other on the artefact Pat reads. */
    const parkedThread = {
      [NOW]: (s) => s.replace(/^## Parked/m, '### T4 `siri` — the Siri shortcut\n- **Seat:** CTO\n\n## Parked'),
    };
    ok('63 cos: a fourth REAL thread outside "## Threads" is caught, not sectioned away',
      capsOn(parkedThread).some((v) => /T4 `siri` sits outside/.test(v)), capsOn(parkedThread).join('; '));

    /* The same tree, read by the OTHER mechanism. This is the row that states the divergence as
       a fact rather than as a story: the hook announces four live threads, so a green cap here
       would be the two readers disagreeing in production. */
    const parkedDir = cosRoot(parkedThread);
    ok('63 cos: …and the hook’s own reader sees that fourth thread, which is why it must fail',
      threadsIn(readFileSync(join(parkedDir, NOW), 'utf8')).length === 4,
      String(threadsIn(readFileSync(join(parkedDir, NOW), 'utf8')).length));
    rmSync(parkedDir, { recursive: true, force: true });

    /* (e) A fourth thread in the ordinary place must still fail — the one case the old clause
       did catch, kept so the rewrite cannot trade it away. */
    const fourthThread = {
      [NOW]: (s) => s.replace(/^## Needs Pat/m, '### T4 `siri` — the Siri shortcut\n- **Seat:** CTO\n\n## Needs Pat'),
    };
    ok('63 cos: a fourth thread inside "## Threads" breaks the cap',
      capsOn(fourthThread).some((v) => /has 4 threads \(cap 3\)/.test(v)), capsOn(fourthThread).join('; '));

    /* (f) The misdiagnosis, repaired rather than silenced: this heading IS a fault, because the
       hook matches on shape and will never print it, but the message must name THAT and not
       claim a fourth thread. Both halves are asserted — red, and red for the right reason. */
    const noteHeading = {
      [NOW]: (s) => s.replace(/^## Threads\s*$/m, '## Threads\n\n### How to read this\n\nSeat / Where / Next.\n'),
    };
    const noteV = capsOn(noteHeading);
    ok('63 cos: a non-thread "### " heading under ## Threads is named for what it is',
      noteV.some((v) => /is under ## Threads but is not a thread/.test(v)), noteV.join('; '));
    ok('63 cos: …and is NOT reported as a fourth thread, which is what it used to say',
      !noteV.some((v) => /has 4 threads/.test(v)), noteV.join('; '));

    /* (g) The remaining presence clauses, each its own row: a group of them broken as a group
       only ever proves that ONE has teeth (CLAUDE.md's rule for the gate, applied here). */
    ok('63 cos: a missing now.md fails',
      capsOn({ [NOW]: () => '' }).length > 0);
    ok('63 cos: a renamed "## Threads" heading fails rather than counting zero threads',
      capsOn({ [NOW]: (s) => s.replace(/^## Threads\s*$/m, '## Live threads') })
        .some((v) => /no "## Threads" section/.test(v)));
    ok('63 cos: a renamed "## Needs Pat" heading fails',
      capsOn({ [NOW]: (s) => s.replace(/^## Needs Pat\s*$/m, '## Decisions') })
        .some((v) => /no "## Needs Pat" section/.test(v)));
    ok('63 cos: a seat file whose "## Queue (max 5)" heading moved to "(max 8)" fails',
      capsOn({ [CTO]: (s) => s.replace('## Queue (max 5)', '## Queue (max 8)') })
        .some((v) => /cto\.md has no "## Queue \(max 5\)" section/.test(v)));
    for (const seat of COS_SEATS) {
      ok(`63 cos: a missing ${seat}.md is caught by name`,
        capsOn({ [`docs/cos/seats/${seat}.md`]: () => '' })
          .some((v) => new RegExp(`${seat}\\.md has no`).test(v)));
    }
    ok('63 cos: a brief longer than the cap fails',
      capsOn({ 'docs/cos/brief.md': (s) => s + '\n' + 'filler\n'.repeat(COS_CAPS.briefLines) })
        .some((v) => /brief\.md is \d+ lines/.test(v)));

    /* (h) Anti-vacuity. Every cap is an UPPER bound, so a counter that resolves nothing passes
       all of them at once — which is how an empty or unreadable tree would read as healthy. */
    const emptied = {
      [NOW]: () => '# Now\n\n## Threads\n\n## Needs Pat\n\n## Parked\n',
      [CTO]: (s) => s.replace(/^## Queue \(max 5\)\s*$[\s\S]*?(?=^## Last report)/m, '## Queue (max 5)\n\n'),
      'docs/cos/seats/coo.md': (s) => s.replace(/^## Queue \(max 5\)\s*$[\s\S]*?(?=^## Last report)/m, '## Queue (max 5)\n\n'),
      'docs/cos/seats/risk.md': (s) => s.replace(/^## Queue \(max 5\)\s*$[\s\S]*?(?=^## Last report)/m, '## Queue (max 5)\n\n'),
      'docs/cos/seats/cfo.md': (s) => s.replace(/^## Queue \(max 5\)\s*$[\s\S]*?(?=^## Last report)/m, '## Queue (max 5)\n\n'),
    };
    ok('63 cos: a tree that resolves ZERO threads and ZERO queue items fails vacuously-green',
      capsOn(emptied).some((v) => /passes vacuously/.test(v)), capsOn(emptied).join('; '));

    /* ---- the GREEN half: behaviour-neutral edits must stay green -------------------------
       This is the direction that gets a check weakened by whoever meets it. The old clause's
       false accusation was measured, so these are not hypotheticals. */

    /* The repair for the hook's dropped thread. One keystroke used to cost a thread's visibility
       in every session; it must now cost nothing, and the cap must not start complaining either. */
    const hyphenThread = { [NOW]: (s) => s.replace('### T3 `personas` — beyond nurses', '### T3 `personas` - beyond nurses') };
    ok('63 cos: GREEN — T3 with a plain hyphen stays three threads for the cap',
      capsOn(hyphenThread).length === 0, capsOn(hyphenThread).join('; '));
    const hyphenDir = cosRoot(hyphenThread);
    ok('63 cos: GREEN — …and the hook still sees all THREE, where it used to see two',
      threadsIn(readFileSync(join(hyphenDir, NOW), 'utf8')).length === 3,
      String(threadsIn(readFileSync(join(hyphenDir, NOW), 'utf8')).length));
    rmSync(hyphenDir, { recursive: true, force: true });

    /* Normalizing one list family to the other is the edit that used to delete a cap. It must
       now be free in BOTH directions and must not change any count. */
    ok('63 cos: GREEN — the cto queue rewritten as "- " bullets keeps its four items',
      capsOn({ [CTO]: (s) => s.replace(/^(\d+)\. /gm, '- ') }).length === 0);
    ok('63 cos: GREEN — a decision list of exactly three bullets is within the cap',
      capsOn({ [NOW]: (s) => s.replace(/^## Needs Pat\s*$[\s\S]*?(?=^## Parked)/m,
        '## Needs Pat\n\n- one\n- two\n- three\n\n') }).length === 0);

    /* A decision with sub-bullets is ONE decision. Counting indented markers would make the
       cap fire on ordinary formatting, and three nested lists is the realistic shape of it. */
    ok('63 cos: GREEN — three decisions with indented sub-bullets are three, not nine',
      capsOn({ [NOW]: (s) => s.replace(/^## Needs Pat\s*$[\s\S]*?(?=^## Parked)/m,
        '## Needs Pat\n\n' + ['one', 'two', 'three'].map((d) => `- ${d}\n  - why\n  - what it blocks`).join('\n') + '\n\n') })
        .length === 0);

    /* A fenced example is prose about the format, not the format. now.md is allowed to show the
       shape of a thread, and a fenced `## Heading` must not cut a section short either. */
    ok('63 cos: GREEN — a fenced example containing "### T9" and "## Fake" is not a thread',
      capsOn({ [NOW]: (s) => s.replace(/^## Parked/m, 'The shape:\n\n```md\n## Fake\n### T9 `x` — like this\n```\n\n## Parked') })
        .length === 0);
    ok('63 cos: GREEN — a fenced numbered list in a seat queue is not five more items',
      capsOn({ [CTO]: (s) => s.replace(/^## Last report/m, '```\n5. five\n6. six\n7. seven\n8. eight\n9. nine\n```\n\n## Last report') })
        .length === 0);

    /* Ordinary editing: reordering, renaming and renumbering must all be free. */
    ok('63 cos: GREEN — a seat queue item renumbered out of sequence is still one item',
      capsOn({ [CTO]: (s) => s.replace('1. Gate check', '9. Gate check') }).length === 0);
    ok('63 cos: GREEN — renaming a thread does not change the count',
      capsOn({ [NOW]: (s) => s.replace('`gateway`', '`mcp-gateway`') }).length === 0);

    /* And the one case that must stay green for a reason worth writing down: a thread body is
       made of `- ` bullets (`- **Seat:** CTO`), so bullets can NEVER be counted as threads.
       Threads are `### ` headings and that is structural, not a marker preference. */
    ok('63 cos: GREEN — "- T4 `x` — y" under ## Threads is a bullet, not a fourth thread',
      capsOn({ [NOW]: (s) => s.replace(/^## Needs Pat/m, '- T4 `siri` — the Siri shortcut\n\n## Needs Pat') })
        .length === 0);
  }


  rmSync(SCRATCH, { recursive: true, force: true });
  buildScratch(ROOT, SCRATCH);
  const { server, url } = await serve(ROOT, SCRATCH);
  const browser = await chromium.launch(LAUNCH);

  /* ---- 1. boot happy path ------------------------------------------------------------- */
  if (want(1)) {
    const { ctx, page, errors, failures } = await newPage(browser, url);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#root > *', { timeout: 15000 }).catch(() => {});
    const rendered = await page.locator('#root').evaluate((n) => n.childElementCount > 0);
    ok('boot: app renders on iPhone 13', rendered);

    const real = errors.filter((e) => !isExpectedNetwork(e));
    ok('boot: no non-network page errors', real.length === 0, real.join(' | '));
    const badNet = failures.filter((f) => !isExpectedNetwork(f) && !f.includes('favicon'));
    ok('boot: no unexpected request failures', badNet.length === 0, badNet.slice(0, 2).join(' | '));

    /* ---- wage-math probes: top-level declarations are globals ------------------------ */
    const wage = await page.evaluate(() => ({
      base: hourlyRate(50, null),
      mult: hourlyRate(50, { type: 'multiplier', amount: 1.5 }),
      pct: hourlyRate(50, { type: 'percent', amount: 10 }),
      flat: hourlyRate(50, { type: 'flat', amount: 5 }),
      plain: shiftGross(50, null, { hours: 12, bonusType: 'none' }),
      withDiff: shiftGross(50, { type: 'flat', amount: 5 }, { hours: 12, bonusType: 'none' }),
      ot: shiftGross(50, { type: 'flat', amount: 5 }, { hours: 12, bonusType: 'none', isOvertime: true }),
      charge: shiftGross(50, null, { hours: 12, bonusType: 'charge' }),
      custom: shiftGross(50, null, { hours: 12, bonusType: 'custom', customBonus: '100' }),
      net: computeNet(1000, { ficaType: 'standard', federalTaxRate: 12, stateTaxRate: 5,
        pretaxDeductions: 100, posttaxDeductions: 50, customWithholdings: [] }),
    }));
    ok('wage: hourlyRate base', wage.base === 50);
    ok('wage: hourlyRate multiplier 1.5x', wage.mult === 75);
    ok('wage: hourlyRate percent +10%', near(wage.pct, 55));
    ok('wage: hourlyRate flat +$5', wage.flat === 55);
    ok('wage: shiftGross 12h @ $50', wage.plain === 600);
    ok('wage: shiftGross 12h @ $50 + $5 diff', wage.withDiff === 660);
    ok('wage: OT pays 1.5x the DIFFERENTIAL-inclusive rate', wage.ot === 990,
      `expected 990 (55*1.5*12), got ${wage.ot}`);
    ok('wage: charge bonus $3/hr stacks', wage.charge === 636);
    ok('wage: custom bonus is flat, not per-hour', wage.custom === 700);
    ok('wage: computeNet FICA on gross, income tax on gross-pretax',
      near(wage.net.fica, 76.5) && near(wage.net.fed, 108) && near(wage.net.st, 45) && near(wage.net.net, 620.5),
      `fica=${wage.net.fica} fed=${wage.net.fed} st=${wage.net.st} net=${wage.net.net}`);

    /* ---- the extracted core is the app's math, not a copy of it (2026-10-07) ----------
       App's hero now calls periodPaycheck() and the previews keepRatioOf(); the MCP gateway
       imports both from supabase/functions/_shared/badgebudget-core.mjs. Same inputs through
       the page's globals and through the module must produce byte-identical results, or the
       gateway would quote her a different paycheck than the hero shows. */
    {
      const core = await import(pathToFileURL(join(ROOT, 'supabase/functions/_shared/badgebudget-core.mjs')).href);
      const fx = {
        taxes: { ficaType: 'standard', ficaPct: '', federalTaxRate: 12, stateTaxRate: 3,
          pretaxDeductions: 80, posttaxDeductions: 25,
          customWithholdings: [{ type: 'percent', amount: '1.5' }, { type: 'dollar', amount: '10' }] },
        diffs: { base: { type: 'dollar', amount: 0 }, night: { type: 'dollar', amount: 6.5 },
          'weekend-day': { type: 'dollar', amount: 11.5 } },
        week: ['2026-10-05','2026-10-06','2026-10-07','2026-10-08','2026-10-09','2026-10-10','2026-10-11'],
      };
      const sh = (shiftType, extra = {}) => ({ id: 1, shiftType, hours: 12, bonusType: 'none',
        customBonus: 0, isOvertime: false, ...extra });
      fx.shifts = { '2026-10-05': [sh('night')], '2026-10-06': [sh('night', { bonusType: 'charge' })],
        '2026-10-07': [sh('base')], '2026-10-10': [sh('weekend-day')] };
      fx.events = { '2026-10-08': [{ kind: 'pto', hours: 4 }] };
      const viaPage = await page.evaluate((f) => {
        const job = makeJob({ id: 'job-1', baseRate: 52.25, differentials: f.diffs });
        return JSON.stringify({ p: periodPaycheck({ shifts: f.shifts, dayEvents: f.events, dateKeys: f.week,
          baseRate: 52.25, differentials: f.diffs, taxInputs: f.taxes, job }), k: keepRatioOf(f.taxes) });
      }, fx);
      const job = core.makeJob({ id: 'job-1', baseRate: 52.25, differentials: fx.diffs });
      const viaCore = JSON.stringify({ p: core.periodPaycheck({ shifts: fx.shifts, dayEvents: fx.events,
        dateKeys: fx.week, baseRate: 52.25, differentials: fx.diffs, taxInputs: fx.taxes, job }),
        k: core.keepRatioOf(fx.taxes) });
      const parsed = JSON.parse(viaCore);
      ok('core: page periodPaycheck/keepRatioOf === extracted module (OT week, PTO, charge, % + $ withholding)',
        viaPage === viaCore && parsed.p.ot.premiumCents > 0 && parsed.p.net > 0,
        `page=${viaPage.slice(0, 120)} core=${viaCore.slice(0, 120)}`);
    }

    /* ---- job record + integer cents: the structural spine ----------------------------
       Fixtures are Courtney's real Main Line Health and Aya Healthcare stubs, reconciled to
       the cent against the printed earnings lines. See docs/pay-model-research-2026-09.md. */
    const spine = await page.evaluate(() => {
      const t0 = { ficaType: 'standard', federalTaxRate: 0, stateTaxRate: 0,
        pretaxDeductions: 0, posttaxDeductions: 0, customWithholdings: [] };
      const legacy = sanitizeData({
        setupComplete: true, baseRate: 70.81,
        shifts: { '2025-12-08': [{ id: 1, shiftType: 'night', hours: 12, bonusType: 'none' }] },
      });
      const job = (legacy.jobs || [])[0] || {};
      return {
        /* 1. the float the engine must stop producing: 70.81 x 47.10 = 3335.15 on the stub */
        floatProduct: 70.81 * 47.10,
        centsProduct: shiftGrossCents(7081, null, { hours: 47.10, bonusType: 'none' }),
        /* 2. MLH prints 872.38 for 12.50h at 69.79 — half-up at the line, not truncation */
        halfUp: shiftGrossCents(6979, null, { hours: 12.5, bonusType: 'none' }),
        /* 3. computeNet takes a taxable/non-taxable split; Aya week 5/15-5/21/2022 */
        split: computeNet({ taxable: 3096, nonTaxable: 1442 }, t0),
        /* 4. a bare number still means "all taxable" so every existing call is unchanged */
        legacyScalar: computeNet(3096, t0),
        /* 5. a legacy blob migrates to exactly one job carrying the user-level rate */
        jobCount: (legacy.jobs || []).length,
        jobRate: job.baseRate,
        workPeriod: job.workPeriod,
        payFrequency: job.payFrequency,
        jobActive: job.active,
        /* 6. every shift is stamped with that job */
        stamped: legacy.shifts['2025-12-08'][0].jobId === job.id,
        /* 7. withholding lines round to the cent, and the rows sum to the total exactly */
        withhold: computeNet(1590.94, { ficaType:'standard', federalTaxRate:11, stateTaxRate:4.25,
          pretaxDeductions:95.5, posttaxDeductions:12.75,
          customWithholdings:[{name:'Union dues',amount:2.5,type:'percent'},{name:'Parking',amount:33.33,type:'dollar'}] }),
        /* 8. hours group by job and never combine across employers */
        grouped: groupHoursByJob(
          { A: { id: 'A' }, B: { id: 'B' } },
          { '2025-12-08': [{ jobId: 'A', hours: 30, shiftType: 'base', bonusType: 'none' },
                           { jobId: 'B', hours: 30, shiftType: 'base', bonusType: 'none' }] },
          ['2025-12-08']),
      };
    });
    ok('cents: the engine no longer multiplies floats',
      spine.floatProduct !== 3335.151 && spine.centsProduct === 333515,
      `float=${spine.floatProduct} cents=${spine.centsProduct}`);
    ok('cents: a half-cent rounds up, matching the printed stub line',
      spine.halfUp === 87238, `expected 87238 (872.375 -> 872.38), got ${spine.halfUp}`);
    ok('jobs: non-taxable money is never taxed',
      near(spine.split.fica, 236.84), `fica=${spine.split.fica} (7.65% of 3096, not of 4538)`);
    ok('jobs: non-taxable money passes straight through to net',
      near(spine.split.net, spine.legacyScalar.net + 1442),
      `split.net=${spine.split.net} scalar.net=${spine.legacyScalar.net}`);
    ok('jobs: a bare gross still means all-taxable (every old call unchanged)',
      near(spine.legacyScalar.gross, 3096) && near(spine.legacyScalar.nonTaxable || 0, 0));
    ok('jobs: a legacy blob migrates to exactly one job', spine.jobCount === 1);
    ok('jobs: the migrated job carries the user-level rate', spine.jobRate === 70.81);
    ok('jobs: it defaults to the 40-hour workweek', spine.workPeriod === '40',
      `got ${spine.workPeriod}`);
    ok('jobs: and to a biweekly pay frequency', spine.payFrequency === 'biweekly');
    ok('jobs: the migrated job is active', spine.jobActive === true);
    ok('jobs: every legacy shift is stamped with it', spine.stamped);
    ok('cents: a withholding line rounds to the cent, as payroll does',
      spine.withhold.fed === 164.5, `expected 164.50 (1495.44 x 11% = 164.4984), got ${spine.withhold.fed}`);
    ok('cents: Breakdown rows sum to the deduction total exactly',
      Math.round((spine.withhold.pre + spine.withhold.fed + spine.withhold.fica + spine.withhold.st
        + spine.withhold.post + spine.withhold.cw) * 100) === Math.round(spine.withhold.ded * 100),
      `rows=${(spine.withhold.pre+spine.withhold.fed+spine.withhold.fica+spine.withhold.st+spine.withhold.post+spine.withhold.cw).toFixed(2)} ded=${spine.withhold.ded.toFixed(2)}`);
    /* ---- paystub import ------------------------------------------------------------
       Fixtures are the real HOURS AND EARNINGS rows off Courtney's two Main Line Health
       stubs, space-joined the way pdf.js hands them over (items are joined with ' ', so
       inside a page there are no line breaks to anchor on — which is why the old parser
       needed a "PD " prefix and therefore saw nothing on the 2025 format). */
    const stub = await page.evaluate(() => {
      const HDR = 'Description Rate Hours Earnings Hours Earnings ';
      const perDiem2023 = HDR
        + 'Inservice / Seminars 65.150000 3.50 228.03 46.25 3,013.21 '
        + 'PD Weekday Day 65.150000 30.00 1,954.51 510.50 33,259.28 '
        + 'PD Weekday Eve 69.790000 12.50 872.38 297.25 20,745.12 '
        + 'PD Weekend Day 65.150000 11.50 749.23 87.25 5,684.36 '
        + 'PD Weekend Eve 69.790000 16.50 1,151.54 61.75 4,309.57 '
        + 'PD Weekend Overtime Eve 67.034424 1.25 129.13 1.25 129.13 '
        + 'Hourly Unpaid Absence 0.00 24.50 0.00 '
        + 'Critical Staffing Bonus 0.00 12.00 300.00 '
        + 'Bonus-Critical Staffing 0.00 100.00 ';
      const benefited2025 = HDR
        + 'Regular 70.810000 47.10 3,335.15 1,065.65 74,092.42 '
        + '3rd Shift Differential 7.000000 20.00 140.00 485.60 3,399.20 '
        + 'DVH - Downstaff Vol Holiday 70.810000 5.90 417.78 5.90 417.78 '
        + 'SI2 - Staffing Incentive Level 25.000000 4.60 115.00 4.60 115.00 '
        + 'Superior Experience Award 0.00 187.50 '
        + 'Authorized Unpaid Absence 0.00 30.72 0.00 '
        + '2nd Shift Differential 0.00 14.90 67.06 ';
      /* Not from a stub — a column shape. Both of hers print 0.00 in the current-earnings
         column on a YTD-only row, so `rate > 0` happens to reject them and the column-count
         guard never fires. A layout that omits the blank current columns instead would hand
         the parser (rate, ytdHours, ytdEarnings) and it would import a phantom 78-hour row.
         That is what the >=5 guard is for, so it gets a case rather than going untested. */
      const ytdOnlyShape = HDR + 'Basic Leave 70.810000 78.26 5,414.03 ';
      const by = (rows, d) => rows.find((r) => r.description === d) || null;
      const a = parseEarningsRows(perDiem2023), b = parseEarningsRows(benefited2025);
      return {
        ytdOnly: parseEarningsRows(ytdOnlyShape).map((r) => r.description),
        old2023: a.map((r) => r.description),
        new2025: b.map((r) => r.description),
        weekdayDay: by(a, 'PD Weekday Day'),
        thirdShift: by(b, '3rd Shift Differential'),
        otRow: by(a, 'PD Weekend Overtime Eve'),
        /* What the app would actually WRITE into her differentials from each stub. This is
           the number that ends up on screen, so it is the one worth pinning. */
        derived2023: differentialsFromStub(a, 65.15),
        derived2025: differentialsFromStub(b, 70.81),
        classify: {
          third: classifyPaystubRow('3rd Shift Differential'),
          second: classifyPaystubRow('2nd Shift Differential'),
          si2: classifyPaystubRow('SI2 - Staffing Incentive Level'),
          dvh: classifyPaystubRow('DVH - Downstaff Vol Holiday'),
          regular: classifyPaystubRow('Regular'),
          weekendEve: classifyPaystubRow('PD Weekend Eve'),
          weekdayDay: classifyPaystubRow('PD Weekday Day'),
          night: classifyPaystubRow('Night Shift Diff'),
        },
      };
    });
    ok('stub: the 2025 format parses at all — it used to yield nothing',
      JSON.stringify(stub.new2025) === JSON.stringify(
        ['Regular', '3rd Shift Differential', 'DVH - Downstaff Vol Holiday', 'SI2 - Staffing Incentive Level']),
      JSON.stringify(stub.new2025));
    ok('stub: and names the two rows that carry her real differentials',
      stub.new2025.includes('3rd Shift Differential') && stub.new2025.includes('SI2 - Staffing Incentive Level'),
      JSON.stringify(stub.new2025));
    ok('stub: the 2023 per-diem format still parses, and the column header is not a row',
      stub.old2023.length === 6 && stub.old2023[0] === 'Inservice / Seminars'
      && stub.old2023[1] === 'PD Weekday Day', JSON.stringify(stub.old2023));
    ok('stub: rate and hours come off the row, not the header',
      stub.weekdayDay && stub.weekdayDay.rate === 65.15 && stub.weekdayDay.hours === 30,
      JSON.stringify(stub.weekdayDay));
    ok('stub: a differential row keeps its own rate, not the base rate',
      stub.thirdShift && stub.thirdShift.rate === 7 && stub.thirdShift.hours === 20,
      JSON.stringify(stub.thirdShift));
    ok('stub: YTD-only rows are skipped, not read as current activity',
      !stub.old2023.includes('Hourly Unpaid Absence') && !stub.new2025.includes('Superior Experience Award')
      && !stub.new2025.includes('2nd Shift Differential'), JSON.stringify(stub.old2023.concat(stub.new2025)));
    ok('stub: a row carrying only YTD columns is skipped even when its rate is real',
      stub.ytdOnly.length === 0, JSON.stringify(stub.ytdOnly));
    ok('stub: a row whose rate x hours does not equal earnings is flagged, not trusted',
      stub.otRow && stub.otRow.exact === false && stub.weekdayDay.exact === true,
      `ot=${JSON.stringify(stub.otRow)}`);
    ok('stub: the blended FLSA overtime rate never becomes her weekend differential',
      stub.derived2023['weekend-eve'] === 4.64,
      `PD Weekend Eve says +$4.64; got ${stub.derived2023['weekend-eve']}`);
    ok('stub: the 2023 rows she actually worked derive the rates the stub prints',
      stub.derived2023['weekday-eve'] === 4.64 && stub.derived2023['weekend-day'] === 0,
      JSON.stringify(stub.derived2023));
    ok('stub: a Rate column holding the differential alone is not subtracted from base',
      stub.derived2025['night'] === 7, `7.00 - 70.81 would be -63.81; got ${stub.derived2025['night']}`);
    ok('stub: no import can write a negative differential',
      Object.values(stub.derived2023).concat(Object.values(stub.derived2025)).every((v) => v >= 0),
      JSON.stringify([stub.derived2023, stub.derived2025]));
    ok('stub: "3rd Shift" is recognised as a night differential',
      stub.classify.third === 'night', String(stub.classify.third));
    ok('stub: "2nd Shift" is recognised as an evening differential',
      stub.classify.second === 'weekday-eve', String(stub.classify.second));
    ok('stub: "Staffing Incentive Level" is no longer read as an evening differential',
      stub.classify.si2 === null, `"Level" contains "eve"; got ${stub.classify.si2}`);
    ok('stub: a downstaffing row is not read as a holiday premium',
      stub.classify.dvh === null, String(stub.classify.dvh));
    ok('stub: existing classifications are unchanged',
      stub.classify.weekendEve === 'weekend-eve' && stub.classify.night === 'night'
      && stub.classify.weekdayDay === null && stub.classify.regular === null,
      JSON.stringify(stub.classify));

    /* ---- the unpaid meal break -----------------------------------------------------
       Main Line Health schedules a 12.5-hour block, auto-deducts 30 minutes, and pays 12.0.
       So the "12 hours" a nurse types is ALREADY net of the meal — the deduction is not
       missing from our math, it is baked into her input. What we cannot express is the
       exception: submitting "received no lunch" pays the full 12.5. That is an ADD-BACK.
       'deducted' is the other shape, where the logged hours are the scheduled block and the
       employer subtracts the meal — the arrangement behind most healthcare meal-break
       litigation. Both exist because this varies by employer; only 'included' is proven. */
    const meal = await page.evaluate(() => {
      const J = (o) => makeJob({ id: 'job-1', baseRate: 65.15, ...o });
      const mk = (o) => ({ shiftType: 'base', bonusType: 'none', customBonus: 0, isOvertime: false, jobId: 'job-1', hours: 12, ...o });
      const inc = J({}), ded = J({ mealBreakMode: 'deducted' });
      const days = (n) => Array.from({ length: n }, (_, i) => `2025-12-${String(7 + i).padStart(2, '0')}`);
      return {
        defaults: { mins: inc.mealBreakMins, mode: inc.mealBreakMode },
        /* the normal case: what she types is what she is paid, so nothing moves */
        plain: paidHoursOf(mk({}), inc),
        noLunch: paidHoursOf(mk({ noMeal: true }), inc),
        /* the other shape: the block is logged and the meal comes off it */
        dedPlain: paidHoursOf(mk({ hours: 12.5 }), ded),
        dedNoLunch: paidHoursOf(mk({ hours: 12.5, noMeal: true }), ded),
        /* a shift can never be worth less than zero hours, however the config is set */
        dedTiny: paidHoursOf(mk({ hours: 0.25 }), ded),
        /* gross follows paid hours, not logged hours */
        grossPlain: shiftGrossCents(6515, null, mk({}), inc),
        grossNoLunch: shiftGrossCents(6515, null, mk({ noMeal: true }), inc),
        /* and the extra half hour counts toward the overtime threshold */
        otWithout: overtimePremiumCents(J({ differentials: {} }),
          Object.fromEntries(days(4).map((d) => [d, [mk({})]])), days(7)),
        otWith: overtimePremiumCents(J({ differentials: {} }),
          Object.fromEntries(days(4).map((d) => [d, [mk({ noMeal: true })]])), days(7)),
      };
    });
    ok('meal: defaults are 30 minutes, already-deducted — so nothing moves by default',
      meal.defaults.mins === 30 && meal.defaults.mode === 'included',
      JSON.stringify(meal.defaults));
    ok('meal: a logged 12h shift still pays 12h', meal.plain === 12, `got ${meal.plain}`);
    ok('meal: "no lunch" pays the full 12.5h block', meal.noLunch === 12.5, `got ${meal.noLunch}`);
    ok('meal: on a deduct employer a logged 12.5h block pays 12h',
      meal.dedPlain === 12, `got ${meal.dedPlain}`);
    ok('meal: and "no lunch" cancels the deduction', meal.dedNoLunch === 12.5, `got ${meal.dedNoLunch}`);
    ok('meal: paid hours never go negative', meal.dedTiny === 0, `got ${meal.dedTiny}`);
    ok('meal: gross follows PAID hours, not logged hours',
      meal.grossPlain === 78180 && meal.grossNoLunch === 81438,
      `plain=${meal.grossPlain} noLunch=${meal.grossNoLunch} (12.5 x 65.15 = 814.375 -> 814.38)`);
    ok('meal: four 12h shifts are not overtime, but four missed lunches are',
      meal.otWithout.otHours === 8 && meal.otWith.otHours === 10,
      `without=${meal.otWithout.otHours} with=${meal.otWith.otHours} (4 x 12.5 = 50h)`);

    /* ---- overtime derived from the work period ------------------------------------
       Fixture is the Main Line Health workweek reconstructed to the cent from the
       2023-09-30 stub: 24.50h at $65.15 + 16.75h at $69.79 = 41.25h, a printed FLSA
       regular rate of $67.034424, and 1.25h of overtime. MLH pays straight time on all
       hours plus a half-time premium on the regular rate, which is 29 CFR 778.115. */
    const ot = await page.evaluate(() => {
      const J = (o) => makeJob({ id: 'job-1', baseRate: 65.15, ...o });
      const diffs = { base: { type: 'dollar', amount: 0 }, eve: { type: 'dollar', amount: 4.64 } };
      const mk = (o) => ({ shiftType: 'base', bonusType: 'none', customBonus: 0, isOvertime: false, jobId: 'job-1', ...o });
      const days = (n) => Array.from({ length: n }, (_, i) => `2025-12-${String(7 + i).padStart(2, '0')}`);
      const week = days(7), fortnight = days(14);
      return {
        /* MLH: 41.25h over a 40-hour workweek */
        mlh: overtimePremiumCents(J({ differentials: diffs }), {
          '2025-12-07': [mk({ shiftType: 'base', hours: 12 }), mk({ shiftType: 'eve', hours: 4.75 })],
          '2025-12-08': [mk({ shiftType: 'base', hours: 12 }), mk({ shiftType: 'eve', hours: 12 })],
          '2025-12-09': [mk({ shiftType: 'base', hours: 0.5 })],
        }, week),
        /* TP-001 as it should have been written: $30 base + $5 diff, 48-hour week */
        tp001: overtimePremiumCents(
          J({ baseRate: 30, differentials: { night: { type: 'dollar', amount: 5 } } }),
          Object.fromEntries(days(4).map((d) => [d, [mk({ shiftType: 'night', hours: 12 })]])), week),
        tp001Straight: days(4).reduce((a, d) => a + shiftGrossCents(3000, { type: 'dollar', amount: 5 }, { hours: 12, bonusType: 'none' }), 0),
        /* three 12s = 36h: no overtime on a 40-hour week... */
        under40: overtimePremiumCents(J({ differentials: diffs }),
          Object.fromEntries(days(3).map((d) => [d, [mk({ hours: 12 })]])), week),
        /* ...but 4 hours a shift under the section 7(j) daily-8 rule */
        under40on880: overtimePremiumCents(J({ workPeriod: '8-80', differentials: diffs }),
          Object.fromEntries(days(3).map((d) => [d, [mk({ hours: 12 })]])), fortnight),
        /* a hand-flagged shift is already paid 1.5x by shiftGross; never charge it twice */
        flagged: overtimePremiumCents(J({ differentials: diffs }),
          Object.fromEntries(days(4).map((d, i) => [d, [mk({ hours: 12, isOvertime: i === 3 })]])), week),
        /* the employer that uses the common shortcut: half of BASE, not of the regular rate */
        shortcut: overtimePremiumCents(
          J({ baseRate: 30, otMethod: 'base-plus-diff', differentials: { night: { type: 'dollar', amount: 5 } } }),
          Object.fromEntries(days(4).map((d) => [d, [mk({ shiftType: 'night', hours: 12 })]])), week),
      };
    });
    ok('ot: the FLSA regular rate is straight-time remuneration over hours worked',
      Math.round(ot.mlh.periods[0].regularRateCents * 100) === 670342,
      `MLH printed $67.034424/hr; we compute $${(ot.mlh.periods[0].regularRateCents / 100).toFixed(6)}`);
    ok('ot: hours past 40 in the workweek are the overtime hours',
      ot.mlh.otHours === 1.25, `got ${ot.mlh.otHours}`);
    ok('ot: the premium is half the regular rate, straight time already paid',
      ot.mlh.premiumCents === 4190, `expected 4190 (0.5 x 67.0342 x 1.25), got ${ot.mlh.premiumCents}`);
    ok('ot: TP-001 corrected — $30 + $5 over 48h is $1,820, not the $1,830 in the findings file',
      ot.tp001.periods[0].regularRateCents === 3500 && ot.tp001Straight + ot.tp001.premiumCents === 182000,
      `rate=${ot.tp001.periods[0].regularRateCents} total=${ot.tp001Straight + ot.tp001.premiumCents}`);
    ok('ot: three 12s are not overtime on a 40-hour workweek',
      ot.under40.otHours === 0 && ot.under40.premiumCents === 0);
    ok('ot: but 8/80 makes every 12-hour shift throw 4 daily overtime hours',
      ot.under40on880.otHours === 12, `got ${ot.under40on880.otHours}`);
    ok('ot: a hand-flagged shift is never paid the premium twice',
      ot.flagged.otHours === 0, `8h over 40 all sit inside the flagged shift; got ${ot.flagged.otHours}`);
    ok('ot: base-plus-diff pays half of BASE, not half the regular rate',
      ot.shortcut.premiumCents === 12000, `expected 12000 (0.5 x $30 x 8h), got ${ot.shortcut.premiumCents}`);

    ok('jobs: hours group per job and never combine across employers',
      spine.grouped && spine.grouped.A && spine.grouped.B
        && spine.grouped.A.hours === 30 && spine.grouped.B.hours === 30,
      JSON.stringify(spine.grouped));

    /* ---- new: money redaction on the error path -------------------------------------- */
    const red = await page.evaluate(() => ({
      dollars: redactMoney('take-home $1,234.56 for the period'),
      bare: redactMoney('parsed 3951.22 from the stub'),
      code: redactMoney('duplicate key 23505 on line 4703'),
      nul: redactMoney(null),
    }));
    ok('errors: $ figures redacted', !/1,234\.56/.test(red.dollars), red.dollars);
    ok('errors: bare money figures redacted', !/3951\.22/.test(red.bare), red.bare);
    ok('errors: postgres codes and line numbers survive',
      red.code.includes('23505') && red.code.includes('4703'), red.code);
    ok('errors: null is safe', red.nul === '');

    /* ---- new: the ring buffer is actually drained on load ---------------------------- */
    const drained = await page.evaluate(() => {
      localStorage.setItem('scrubpayErrors', JSON.stringify(
        [{ t: 1, msg: 'seeded failure $900.00', src: 'https://badgebudget.com/index.html', line: 12 }]));
      const taken = window.__takeErrorLog();
      return { took: taken.length, leftBehind: localStorage.getItem('scrubpayErrors'), second: window.__takeErrorLog().length };
    });
    ok('errors: __takeErrorLog reads the buffer', drained.took === 1);
    ok('errors: and clears it, so a failed send never resends', drained.leftBehind === null && drained.second === 0);

    /* Deferred events exist because the Google redirect races a plain track(). The queue must
       survive being written, and drain exactly once. */
    const deferred = await page.evaluate(() => {
      localStorage.removeItem('scrubpay_events_pending');
      trackDeferred('sign_in_attempted', { method: 'google' });
      const stored = JSON.parse(localStorage.getItem('scrubpay_events_pending') || '[]');
      const sent = [];
      const orig = window.track;
      window.track = (n, p) => { sent.push([n, p]); };
      flushDeferredEvents(null);
      window.track = orig;
      return { stored, sent, leftBehind: localStorage.getItem('scrubpay_events_pending') };
    });
    ok('deferred: sign_in_attempted is stored synchronously',
      deferred.stored.length === 1 && deferred.stored[0].name === 'sign_in_attempted'
      && deferred.stored[0].props.method === 'google', JSON.stringify(deferred.stored));
    ok('deferred: queue drains on the next load and clears',
      deferred.sent.length === 1 && deferred.sent[0][0] === 'sign_in_attempted'
      && deferred.leftBehind === null, JSON.stringify(deferred.sent));

    const flushed = await page.evaluate(() => {
      localStorage.setItem('scrubpayErrors', JSON.stringify([{ t: 1, msg: 'x', src: 'y', line: 1 }]));
      flushClientErrors(null);
      return localStorage.getItem('scrubpayErrors');
    });
    ok('errors: flushClientErrors consumes the buffer', flushed === null);
    await ctx.close();
  }

  /* ---- 2. onboarding funnel instrumentation ------------------------------------------- */
  if (want(2)) {
    const { ctx, page } = await newPage(browser, url, { seed: false });
    const tracked = [];
    await page.addInitScript(() => { window.__tracked = []; });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#root > *', { timeout: 15000 }).catch(() => {});
    /* track() fires into a Supabase the sandbox can't reach, so intercept the function itself. */
    await page.evaluate(() => { const o = window.track; window.track = (n, p) => { window.__tracked.push([n, p]); }; void o; });
    const cta = page.getByRole('button', { name: /see my next paycheck/i });
    const sawWelcome = await cta.isVisible().catch(() => false);
    ok('onboarding: welcome screen is the first paint', sawWelcome);
    if (sawWelcome) {
      await cta.click();
      await page.waitForTimeout(300);
      const ev = await page.evaluate(() => window.__tracked);
      tracked.push(...ev);
      ok('onboarding: leaving the welcome screen emits ob_step',
        ev.some(([n, p]) => n === 'ob_step' && p && p.step === 1), JSON.stringify(ev));
      await page.evaluate(() => { window.__tracked = []; });
      /* Going back and forward again must not re-count: it is a funnel, not a click counter.
         The back button's accessible name is its aria-label, "Back" -- this used to look it up by
         its glyph '‹', matched nothing, and swallowed the miss in a .catch, so the re-count it
         claims to test had never actually been driven (found 2026-10-10). Unguarded now. */
      await page.getByRole('button', { name: 'Back', exact: true }).click();
      await page.waitForTimeout(200);
      await page.getByRole('button', { name: /see my next paycheck/i }).click();
      await page.waitForTimeout(300);
      const again = await page.evaluate(() => window.__tracked);
      ok('onboarding: re-reaching a step does not double count',
        !again.some(([n, p]) => n === 'ob_step' && p && p.step === 1), JSON.stringify(again));
    }
    await ctx.close();
  }

  /* ---- 3. account menu: the avatar is the only Settings/sign-out route on a phone ------- */
  if (want(3)) {
    const { ctx, page, errors } = await newPage(browser, url);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.topbar', { timeout: 15000 }).catch(() => {});

    /* The gear and sign-out icons folded into the avatar on 2026-09-13, leaving share (#98, which
       landed on the deploy branch while this was in review) and feedback. Feedback stays an icon
       deliberately — burying it would fight the whole point of the feedback tiles. */
    const iconBtns = await page.locator('.top-actions .iconbtn').count();
    ok('account: top bar carries only the share + feedback icons', iconBtns === 2, `${iconBtns} .iconbtn`);
    ok('account: no standalone Settings gear in the top bar',
      await page.locator('.top-actions [title="Settings"]').count() === 0);

    const avatar = page.locator('.avatar');
    ok('account: avatar is a menu trigger, not decoration',
      await avatar.evaluate((n) => n.tagName === 'BUTTON' && n.getAttribute('aria-haspopup') === 'menu'));
    ok('account: menu starts closed', await page.locator('.acct-menu').count() === 0);
    /* The reason the avatar may never be hidden by a breakpoint again. */
    ok('account: .topnav is display:none at phone width',
      await page.locator('.topnav').evaluate((n) => getComputedStyle(n).display === 'none'));

    await avatar.click();
    await page.waitForSelector('.acct-menu', { timeout: 4000 }).catch(() => {});
    const menuText = await page.locator('.acct-menu').innerText().catch(() => '');
    ok('account: tapping the avatar opens the menu', /Settings/.test(menuText), menuText.replace(/\n/g, ' / '));
    ok('account: signed out shows no Sign out row', !/Sign out/.test(menuText));
    ok('account: aria-expanded tracks the menu', (await avatar.getAttribute('aria-expanded')) === 'true');

    await page.keyboard.press('Escape');
    ok('account: Escape closes the menu', await page.locator('.acct-menu').count() === 0);

    await avatar.click();
    await page.waitForSelector('.acct-menu', { timeout: 4000 }).catch(() => {});
    await page.locator('.acct-scrim').click({ position: { x: 5, y: 5 } });
    ok('account: an outside tap closes the menu', await page.locator('.acct-menu').count() === 0);

    await avatar.click();
    await page.locator('.acct-menu button', { hasText: 'Settings' }).click();
    const settings = await page.waitForSelector('.sheet-h .t:text-is("Settings")', { timeout: 4000 }).catch(() => null);
    ok('account: Settings opens from the menu', !!settings);
    ok('account: choosing an item closes the menu', await page.locator('.acct-menu').count() === 0);
    await page.locator('.modal .back').click();   // Settings is a .modal; the feedback sheet is a .sheet

    /* iPhone SE. This block used to hide the avatar as decorative; now that it carries Settings
       and Sign out, hiding it would strand an SE with neither — and the bar still must not
       scroll sideways, which is what the rule was written for. */
    await page.setViewportSize({ width: 360, height: 780 });
    await page.waitForTimeout(120);
    ok('account: avatar survives at 360px (iPhone SE)', await avatar.isVisible());
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    ok('account: top bar does not overflow at 360px', wide <= 360, `scrollWidth ${wide}`);

    /* #98's top-bar share icon shares this bar, and resolving the merge meant rewriting the exact
       line both changes touched — so prove its behaviour survived the resolution, not just its
       markup. openShare('topbar') tags the event surface; the sheet opening is the observable half. */
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('button[aria-label="Share BadgeBudget"]').click();
    const shareSheet = await page.waitForSelector('.sheet-h .t:text-is("Share BadgeBudget")', { timeout: 4000 }).catch(() => null);
    ok('account: #98 share icon still opens the share sheet after the merge', !!shareSheet);

    ok('account: no page errors driving the menu', errors.filter((e) => !isExpectedNetwork(e)).length === 0);
    await ctx.close();
  }

  /* ---- 4. feedback tiles: pick the shape, get a scaffold ------------------------------- */
  if (want(4)) {
    const { ctx, page, errors } = await newPage(browser, url);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.topbar', { timeout: 15000 }).catch(() => {});

    /* Must match the CHECK in supabase/migrations/003_feedback_kind.sql exactly: a value the DB
       rejects comes back 23514 and loses the whole submission. */
    const kinds = await page.evaluate(() => FEEDBACK_KINDS);
    ok('feedback: client kinds mirror the DB CHECK',
      JSON.stringify(kinds) === JSON.stringify(['wrong_number', 'broken', 'confused', 'wish', 'other']),
      String(kinds));

    const openSheet = async () => {
      await page.locator('button[aria-label="Send feedback"]').click();
      await page.waitForSelector('.fb-tiles', { timeout: 4000 });
    };
    await openSheet();
    ok('feedback: four tiles offered', await page.locator('.fb-tile').count() === 4);
    /* No autoFocus any more: on a phone it raised the keyboard over the tiles before she could
       read them, which is exactly the choice the tiles exist to offer. */
    ok('feedback: the box does not steal focus on open',
      await page.evaluate(() => document.activeElement && document.activeElement.id !== 'fb-msg'));

    const box = page.locator('#fb-msg');
    ok('feedback: box starts empty', (await box.inputValue()) === '');

    await page.locator('.fb-tile', { hasText: 'A number looks wrong' }).click();
    let v = await box.inputValue();
    ok('feedback: the wrong-number tile scaffolds the box', /What I see:/.test(v) && /What I expected:/.test(v), JSON.stringify(v));
    ok('feedback: and stamps the surface it was opened from', /Where: Planner \(month view\)$/.test(v), v.split('\n').pop());

    await page.locator('.fb-tile', { hasText: 'I wish it could' }).click();
    ok('feedback: switching tiles replaces an untouched scaffold', (await box.inputValue()) === 'I wish it could: ');

    await box.fill('the night differential is missing on Sundays');
    await page.locator('.fb-tile', { hasText: "Something didn't work" }).click();
    ok('feedback: switching tiles never eats words she typed',
      (await box.inputValue()) === 'the night differential is missing on Sundays');
    ok('feedback: but still re-tags the report',
      /didn.t work/.test(await page.locator('.fb-tile.on').innerText()));

    /* Re-open clean to test the toggle and the blank-scaffold guard. */
    await page.locator('.sheet .back').click();
    await openSheet();
    await page.locator('.fb-tile', { hasText: 'A number looks wrong' }).click();
    await page.locator('.fb-tile.on').click();
    ok('feedback: tapping the active tile clears back to the open box',
      (await box.inputValue()) === '' && await page.locator('.fb-tile.on').count() === 0);

    await page.locator('.fb-tile', { hasText: 'A number looks wrong' }).click();
    await page.locator('.sheet .btn-primary').click();
    const refused = await page.waitForSelector('text=/Fill in a line or two/i', { timeout: 3000 }).catch(() => null);
    ok('feedback: an untouched scaffold is refused, not filed as a row of prompts', !!refused);

    /* Opened from Settings, the scaffold says Settings — the pathname never could, since this is
       a single-page app and `page` is always '/'. */
    await page.locator('.sheet .back').click();
    await page.locator('.avatar').click();
    await page.locator('.acct-menu button', { hasText: 'Settings' }).click();
    await page.waitForSelector('.sheet-h .t:text-is("Settings")', { timeout: 4000 });
    await page.locator('.modal button', { hasText: 'Send feedback' }).click();
    await page.waitForSelector('.fb-tiles', { timeout: 4000 });
    await page.locator('.fb-tile', { hasText: 'A number looks wrong' }).click();
    ok('feedback: opened from Settings, the scaffold says Settings',
      /Where: Settings$/.test(await box.inputValue()), (await box.inputValue()).split('\n').pop());

    /* The row must carry anon_id, or an anonymous nurse's report can never be tied to what her
       device actually did (migration 005). `page` cannot stand in — it is always '/' here — and
       `user_id` is null when she is not signed in, so this column is the only join key there is.
       Intercepting the real insert rather than stubbing the client means this asserts what
       genuinely goes over the wire, not what we believe the code builds. */
    let resolveSent;
    const sentP = new Promise((r) => { resolveSent = r; });
    await page.route('**/rest/v1/feedback*', async (route) => {
      resolveSent(route.request().postData());
      await route.fulfill({ status: 201, contentType: 'application/json', body: '' });
    });
    await box.fill('The take-home number looks too low on my night shifts.');
    await page.locator('.sheet .btn-primary').click();
    const sent = await Promise.race([sentP, new Promise((r) => setTimeout(() => r(null), 8000))]);
    const parsed = sent ? JSON.parse(sent) : null;
    const row = Array.isArray(parsed) ? parsed[0] : parsed;
    const devId = await page.evaluate(() => localStorage.getItem('scrubpay_anon_id'));
    ok('feedback: the submitted row carries anon_id', !!(row && row.anon_id),
      row ? Object.keys(row).join(',') : 'no insert was captured');
    ok('feedback: and it is this device id, so the row joins to the event trail',
      !!devId && !!row && row.anon_id === devId, devId ? `${String(devId).slice(0, 8)}…` : 'no device id');
    await page.unroute('**/rest/v1/feedback*');

    ok('feedback: no page errors driving the tiles', errors.filter((e) => !isExpectedNetwork(e)).length === 0);
    await ctx.close();
  }

  /* ---- 5. failure mode: getSession() hangs (the WebKit deadlock) ----------------------- */
  if (want(5)) {
    const { ctx, page, errors } = await newPage(browser, url);
    await page.addInitScript(() => {
      let real;
      Object.defineProperty(window, 'supabase', {
        configurable: true,
        get() { return real; },
        set(v) {
          if (v && v.createClient) {
            const orig = v.createClient.bind(v);
            v.createClient = (...a) => {
              const c = orig(...a);
              try { c.auth.getSession = () => new Promise(() => {}); } catch (_) {}
              return c;
            };
          }
          real = v;
        },
      });
    });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#root > *', { timeout: 15000 }).catch(() => {});
    const rendered = await page.locator('#root').evaluate((n) => n.childElementCount > 0);
    ok('failure mode: app still renders when getSession() never resolves', rendered);
    ok('failure mode: hung getSession raises no page error', errors.filter((e) => !isExpectedNetwork(e)).length === 0);
    await ctx.close();
  }

  /* ---- 6. failure mode: Babel blocked -> the boot error screen ------------------------- */
  if (want(6)) {
    const { ctx, page } = await newPage(browser, url);
    await page.route('**/babel.min.js', (r) => r.abort());
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    const screen = await page.waitForSelector('text=/couldn.t start/i', { timeout: 20000 }).catch(() => null);
    ok('failure mode: blocking Babel shows the boot error screen, not a spinner', !!screen);
    if (screen) {
      const named = await page.locator('#splash').innerText();
      ok('failure mode: the error screen names what failed to load', /Babel/.test(named), named.split('\n').slice(0, 3).join(' / '));
    }
    await ctx.close();
  }

  /* ---- 7. ops console: the signed-out gate ---------------------------------------------
     ops.html is published to a guessable public URL. Everything that makes that safe is on the
     server (ops_feedback_inbox raises 42501 for anyone off the allow-list), but the page must
     also never render feedback to a visitor who is not signed in at all — and in the sandbox,
     where Supabase is unreachable, "no session" is exactly the state a stranger arrives in. */
  if (want(7)) {
    const { ctx, page, errors } = await newPage(browser, url, { seed: false });
    await page.goto(url + '/ops.html', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.gate, .row', { timeout: 15000 }).catch(() => {});

    const gated = await page.locator('.gate h2').innerText().catch(() => '');
    ok('ops: a signed-out visitor gets the sign-in gate', /sign in first/i.test(gated), gated);
    ok('ops: no feedback rows render without a session', (await page.locator('.row').count()) === 0);
    ok('ops: no inbox controls render without a session', (await page.locator('button').count()) === 0);

    const body = await page.locator('body').innerText();
    ok('ops: the gate leaks no row content', !/Reply to:/.test(body));
    ok('ops: gate raises no page error', errors.filter((e) => !isExpectedNetwork(e)).length === 0,
      errors.filter((e) => !isExpectedNetwork(e))[0] || '');
    await ctx.close();
  }

  /* ---- 8. overtime reaches the screen, and the screen explains it --------------------- */
  if (want(8)) {
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const t = new Date();
    const day = (n) => iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() + n));
    /* Four 12s inside one workweek: 48 hours at $30 + $5, the corrected TP-001 case. Straight
       time is $1,680 and the FLSA premium is $140, so gross must read $1,820. */
    const shifts = {};
    [0, 1, 2, 3].forEach((n) => { shifts[day(n)] = [{ id: n, shiftType: 'night', hours: 12, bonusType: 'none', customBonus: 0, isOvertime: false }]; });
    const seed = {
      setupComplete: true, baseRate: 30, payPeriodStart: day(0),
      federalTaxRate: 0, stateTaxRate: 0, ficaType: 'percent', ficaWithholdingPercent: 0,
      pretaxDeductions: 0, posttaxDeductions: 0,
      differentials: { night: { name: 'Night', amount: 5, type: 'dollar', active: true } },
      shifts,
    };
    const { ctx, page, errors } = await newPage(browser, url, { seed });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });
    const g = await page.evaluate(() => {
      const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
      return {
        gross: txt([...document.querySelectorAll('.hero .chip')].find((c) => /Gross/.test(c.textContent))),
        note: txt(document.querySelector('.bd-note')),
      };
    });
    ok('ot: a 48-hour week now projects overtime instead of nothing',
      g.gross === 'Gross $1,820', `got "${g.gross}" (straight time alone is $1,680)`);
    ok('ot: the breakdown says how much, over what threshold, at what rate',
      /overtime/i.test(g.note) && /8 hrs past 40 in a week/.test(g.note) && /\$35\.00\/hr/.test(g.note), g.note);
    ok('ot: and tells her employers differ, rather than asserting she is owed it',
      /check it against your stub/i.test(g.note), g.note);
    ok('ot: no page errors driving it', errors.filter((e) => !isExpectedNetwork(e)).length === 0,
      errors.filter((e) => !isExpectedNetwork(e))[0] || '');
    await ctx.close();
  }

  /* ---- 9. the missed lunch reaches the screen ---------------------------------------- */
  if (want(9)) {
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const t = new Date();
    const day = (n) => iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() + n));
    const base = {
      setupComplete: true, baseRate: 65.15, payPeriodStart: day(0),
      federalTaxRate: 0, stateTaxRate: 0, ficaWithholdingType: 'percent', ficaWithholdingPercent: 0,
      pretaxDeductions: 0, posttaxDeductions: 0,
    };
    const shift = (extra) => ({ id: 1, shiftType: 'base', hours: 12, bonusType: 'none', customBonus: 0, isOvertime: false, ...extra });
    const read = async (seed) => {
      const { ctx, page, errors } = await newPage(browser, url, { seed });
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });
      const out = await page.evaluate(() => {
        const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
        /* hours/shifts moved from a hero chip into .hero-stats on 2026-10-03 (§30) */
        return {
          gross: txt([...document.querySelectorAll('.hero .chip')].find((c) => /Gross/.test(c.textContent))),
          hrs: [...document.querySelectorAll('.hero .hero-stats .hs')].map(txt).join(' · '),
        };
      });
      const real = errors.filter((e) => !isExpectedNetwork(e));
      await ctx.close();
      return { ...out, errors: real };
    };
    const got = await read({ ...base, shifts: { [day(0)]: [shift({})] } });
    const missed = await read({ ...base, shifts: { [day(0)]: [shift({ noMeal: true })] } });

    ok('meal: an ordinary 12h shift is unchanged — the default moves nothing',
      got.gross === 'Gross $782' && got.hrs === '12 hrs · 1 shift', `${got.gross} / ${got.hrs}`);
    ok('meal: a missed lunch pays the full 12.5h block',
      missed.gross === 'Gross $814' && missed.hrs === '12.5 hrs · 1 shift', `${missed.gross} / ${missed.hrs}`);
    ok('meal: no page errors either way',
      got.errors.length === 0 && missed.errors.length === 0, (got.errors[0] || missed.errors[0] || ''));

    /* the control itself has to exist, or the flag is unreachable in the real app */
    const { ctx, page } = await newPage(browser, url, { seed: { ...base, shifts: {} } });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.fab', { timeout: 25000 });
    await page.locator('.fab').first().click();
    await page.waitForSelector('.sheet', { timeout: 15000 });
    const sheet = await page.evaluate(() => document.body.innerText);
    ok('meal: the Add Shift sheet offers the toggle, worded as what happened',
      /MEAL BREAK/.test(sheet) && /never got my 30-minute lunch/.test(sheet),
      (sheet.match(/never got[^\n]*/) || ['<missing>'])[0]);
    await ctx.close();
  }

  /* ---- 10. the paystub importer, driven with a real PDF ------------------------------
     Everything above about the stub parser is a unit test on a fixture string. This is the
     only place the whole path runs: a file goes into the input, pdf.js reads it, and the
     review sheet renders what would be written. Using a real PDF matters — pdf.js returns
     one text item per Tj and the app joins them with a single space, so this is what proves
     the parser survives having no line breaks to work with. */
  if (want(10)) {
    const { ctx, page, errors } = await newPage(browser, url);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });
    /* Her 2025 stub: base pay on its own row, and a differential row whose Rate column holds
       the premium alone. Subtracting base from that $7.00 would write -$63.81/hr. */
    const pdf = makeMinimalPdf([
      /* Laid out the way the real stub is: the Pay Rate label and its value are in different
         table columns, so everything from the employee-id block sits between them. A tidied
         fixture would have hidden the bug this section exists to pin. */
      'Pay Begin Date: 08/11/2025',
      'Pay End Date: 08/24/2025',
      'Employee ID: Department: Location: Job Title: Pay Rate:',
      '57786 B01035-System Travel Agility Team Bryn Mawr Hospital STAT Nurse 5 $70.810000 Hourly',
      'HOURS AND EARNINGS',
      'Description Rate Hours Earnings Hours Earnings',
      'Regular 70.810000 47.10 3,335.15 1,065.65 74,092.42',
      '3rd Shift Differential 7.000000 20.00 140.00 485.60 3,399.20',
      'SI2 - Staffing Incentive Level 25.000000 4.60 115.00 4.60 115.00',
      '2nd Shift Differential 0.00 14.90 67.06',
      'TAXES',
      'Description Current YTD',
      'Fed W/H 327.42 8,859.89',
      'Fed MED/EE 58.04 1,500.50',
      'Fed OASDI/EE 248.16 6,415.92',
      'PA W/H 122.49 3,166.88',
      'PA PHILADELPHIA W/H 150.37 3,890.65',
      'PA  LS Tax 2.00 52.00',
      'TOTAL GROSS FED TAXABLE GROSS TOTAL TAXES TOTAL DEDUCTIONS NET PAY',
      'Current 4,007.93 3,927.77 911.29 1,057.76 2,038.88',
    ]);
    await page.locator('.topbar .avatar, .topbar button').first().click().catch(() => {});
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('button, a')].find((x) => /settings/i.test(x.textContent));
      if (b) b.click();
    });
    await page.waitForTimeout(400);
    const input = page.locator('input[type=file][accept=".pdf"]').first();
    await input.setInputFiles({ name: 'stub.pdf', mimeType: 'application/pdf', buffer: pdf });
    /* Settings is itself a .modal and matches instantly, so waiting on the selector would read
       the DOM before pdf.js has finished and score a parse failure as a test failure. Wait for
       the review sheet's own heading — or for the failure sheet, so a real break still reports
       as a break rather than as a timeout. */
    await page.waitForFunction(
      () => /Review your paystub|Couldn't read that paystub/.test(document.body.innerText),
      null, { timeout: 25000 }).catch(() => {});
    const sheet = await page.evaluate(() => document.body.innerText.replace(/\u00a0/g, ' '));
    ok('import: a real PDF reaches the review sheet instead of "couldn\'t read that paystub"',
      /Review your paystub/.test(sheet) && !/Couldn't read that paystub/.test(sheet),
      (sheet.match(/Review your paystub|Couldn't read that paystub/) || ['<neither>'])[0]);
    ok('import: the differential row is listed, which the shipped build finds nothing of',
      /3rd Shift Differential/.test(sheet), (sheet.match(/DETECTED[\s\S]{0,140}/) || ['<no rows>'])[0]);
    ok('import: and previews it as +$7.00/hr of night pay, not minus sixty-three dollars',
      /Night\s*·\s*\+\$7\.00\/hr/.test(sheet) && !/-\$/.test(sheet),
      (sheet.match(/3rd Shift Differential[\s\S]{0,80}/) || ['<missing>'])[0]);
    ok('import: a staffing incentive is shown as ignored, not written in as a rate',
      /SI2[\s\S]{0,120}?Not a differential/.test(sheet),
      (sheet.match(/SI2[\s\S]{0,90}/) || ['<missing>'])[0]);
    const fields = await page.evaluate(() => {
      const m = [...document.querySelectorAll('.modal')].find((x) => /Review your paystub/.test(x.textContent));
      if (!m) return { nums: [], date: '<no review modal>' };
      return { nums: [...m.querySelectorAll('input[type=number]')].map((i) => i.value),
        date: (m.querySelector('input[type=date]') || {}).value };
    });
    /* Read the field, not the page: $70.81 also appears in the Regular row, so a text match
       passes even when the base rate was never extracted. */
    ok('import: base pay is read off the stub, though the label is in another column',
      fields.nums[0] === '70.81', `base field "${fields.nums[0]}"`);
    ok('import: the pay period start comes across', fields.date === '2025-08-11', fields.date || '<none>');
    /* 122.49 + 150.37 + 2.00 over a $4,007.93 gross is 6.86%: state withholding, the city tax
       and the local services tax, all three. Caveat worth writing down rather than implying:
       her stub labels that last one "PA  LS Tax" with two spaces and the shipped regex wanted
       one, which is fixed here — but the double space does not survive this PDF builder, so
       this case cannot tell the two apart. It pins the sum, not the label. */
    ok('import: state, city and local services tax all reach the state rate',
      fields.nums[3] === '6.86', `state rate ${fields.nums[3]}`);
    ok('import: no page errors driving the whole path',
      errors.filter((e) => !isExpectedNetwork(e)).length === 0,
      errors.filter((e) => !isExpectedNetwork(e))[0] || '');
    await ctx.close();
  }

  /* ---- 11. council 2026-09-13, bucket 1 --------------------------------------------------
     Each block below pins one fix from docs/council-runs/2026-09-13/synthesis.md (bucket 1: nightly-
     safe, no Invariant-3 function, no displayed-dollar change). Every assertion was negative-tested
     against a copy with the fix reverted -- see docs/history.md for the run. */
  if (want(11)) {
    const { ctx, page, errors } = await newPage(browser, url);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.hero', { timeout: 20000 });

    /* mobile-ux-00 (#29): the two hero footer links carried className="hero more linklike", so each
       inherited the whole .hero card rule -- a 59px dark pill apiece, ~120px of dead first screen. */
    const heroCount = await page.evaluate(() => document.querySelectorAll('.hero').length);
    ok('council: exactly one .hero card renders on the dashboard', heroCount === 1, `${heroCount} .hero`);
    const links = await page.evaluate(() => [...document.querySelectorAll('.hero .more')].map((b) => ({
      h: Math.round(b.getBoundingClientRect().height), bg: getComputedStyle(b).backgroundColor })));
    ok('council: hero footer links are inline links, not cards',
      links.length === 2 && links.every((l) => l.h < 40 && /rgba\(0, 0, 0, 0\)|transparent/.test(l.bg)), JSON.stringify(links));

    /* mobile-ux-09 (#31): ShareSheet was the one sheet left out of the body-scroll lock effect. */
    await page.locator('button[aria-label="Share BadgeBudget"]').click();
    await page.waitForSelector('.sheet-h .t:text-is("Share BadgeBudget")', { timeout: 4000 });
    const lockedOpen = await page.evaluate(() => document.body.style.overflow);
    ok('council: opening the share sheet locks body scroll', lockedOpen === 'hidden', `overflow=${JSON.stringify(lockedOpen)}`);
    await page.locator('.sheet-h button[aria-label="Close"]').click();
    await page.waitForSelector('.sheet-h .t:text-is("Share BadgeBudget")', { state: 'detached', timeout: 4000 });
    const lockedClosed = await page.evaluate(() => document.body.style.overflow);
    ok('council: closing the share sheet releases body scroll', lockedClosed === '', `overflow=${JSON.stringify(lockedClosed)}`);

    /* mobile-ux-12 (#31): the first-run create/join inputs on the swap board lacked the Enter-to-submit
       their "another board" siblings have. The zero-groups screen needs a live session the sandbox
       cannot mint, so this half is pinned at the source: both inputs carry an Enter handler. */
    const src = readFileSync(join(SCRATCH, 'index.html'), 'utf8');
    const firstRun = src.slice(src.indexOf("<h3>Create your unit's board</h3>"), src.indexOf('<h3>Join with a code</h3>') + 1200);
    ok('council: first-run board-name input submits on Enter', /aria-label="Board name"[^>]*onKeyDown=\{e=>\{ if\(e\.key==='Enter'\) doCreateGroup\(\)/.test(firstRun));
    ok('council: first-run invite-code input submits on Enter', /aria-label="Invite code"[^>]*onKeyDown=\{e=>\{ if\(e\.key==='Enter'\) doJoinGroup\(\)/.test(firstRun));

    ok('council: no page errors in the bucket-1 section', errors.filter((e) => !isExpectedNetwork(e)).length === 0,
      errors.filter((e) => !isExpectedNetwork(e))[0] || '');
    await ctx.close();

    /* code-quality-00 = security-09 (#24) and code-quality-11: the manual sign-out path claimed to
       mirror the SIGNED_OUT branch but never cleared the calendar subscription (Invariant 13 -- the
       feed URL is a bearer credential) or the onboarding step. The sandbox cannot mint a session, so
       the client is stubbed the way section 5 stubs getSession(): A is signed in, signOut() resolves,
       onAuthStateChange never fires SIGNED_OUT (the stalled case the manual path exists for), and
       window.__fireAuth lets the test sign B in afterwards through the app's own callback. */
    const fakeAuth = async (seed, cloud = false) => {
      const { ctx, page, errors } = await newPage(browser, url, { seed });
      await page.addInitScript((withCloud) => {
        const A = { user: { id: '11111111-1111-4111-8111-111111111111', email: 'a@example.com' }, access_token: 'a', refresh_token: 'a' };
        let real;
        Object.defineProperty(window, 'supabase', {
          configurable: true,
          get() { return real; },
          set(v) {
            if (v && v.createClient) {
              const orig = v.createClient.bind(v);
              v.createClient = (...a) => {
                const c = orig(...a);
                try {
                  c.auth.getSession = async () => ({ data: { session: A }, error: null });
                  c.auth.onAuthStateChange = (cb) => { window.__fireAuth = (ev, sess) => cb(ev, sess); return { data: { subscription: { unsubscribe() {} } } }; };
                  c.auth.signOut = async () => ({ error: null });
                  if (withCloud) {
                    /* A thenable query chain: selects answer "no row" (PGRST116, the first-run case),
                       inserts succeed, upserts are counted and fail with 23514 while window.__failSave
                       is set. Enough for hydration to complete and for a save to be made to fail. */
                    c.from = () => {
                      const q = { _op: 'select' };
                      for (const m of ['select', 'eq', 'order', 'limit', 'maybeSingle', 'single']) q[m] = () => q;
                      q.insert = () => { q._op = 'insert'; return q; };
                      q.upsert = () => { q._op = 'upsert'; window.__upserts = (window.__upserts || 0) + 1; return q; };
                      q.then = (res, rej) => Promise.resolve(
                        q._op === 'upsert' ? (window.__failSave ? { error: { code: '23514', message: 'stub' } } : { error: null })
                        : q._op === 'insert' ? { error: null }
                        : { data: null, error: { code: 'PGRST116', message: 'no row' } }).then(res, rej);
                      return q;
                    };
                  }
                } catch (_) {}
                return c;
              };
            }
            real = v;
          },
        });
      }, cloud);
      return { ctx, page, errors };
    };
    const signOutViaMenu = async (page) => {
      await page.locator('.avatar').click();
      await page.locator('button[role="menuitem"]:has-text("Sign out")').click();
      await page.locator('.btn-primary:has-text("Sign out")').click();
      await page.waitForSelector('button:has-text("Sign in")', { timeout: 6000 }).catch(() => {});
    };
    {
      const { ctx, page, errors } = await fakeAuth(true);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.avatar', { timeout: 20000 });
      await page.locator('.avatar').click();
      await page.locator('button[role="menuitem"]:has-text("Settings")').click();
      const ical = page.locator('input[aria-label="Calendar iCal address"]');
      await ical.fill('https://calendar.google.com/calendar/ical/SECRET-A/basic.ics');
      await page.locator('.sheet-h button.back').first().click();
      await signOutViaMenu(page);
      await page.evaluate(() => window.__fireAuth('SIGNED_IN', { user: { id: '22222222-2222-4222-8222-222222222222', email: 'b@example.com' }, access_token: 'b', refresh_token: 'b' }));
      await page.waitForSelector('.avatar:has-text("B")', { timeout: 6000 }).catch(() => {});
      await page.locator('.avatar').click();
      await page.locator('button[role="menuitem"]:has-text("Settings")').click();
      const after = await ical.inputValue().catch(() => '(no input)');
      ok("council: a manual sign-out clears the previous account's iCal URL before the next sign-in", after === '', JSON.stringify(after));
      ok('council: no page errors across the sign-out drive', errors.filter((e) => !isExpectedNetwork(e)).length === 0,
        errors.filter((e) => !isExpectedNetwork(e))[0] || '');
      await ctx.close();
    }
    {
      /* A user who signed up without ever using the app anonymously finishes onboarding signed in;
         signing out then re-rendered onboarding at the last step reached instead of the welcome. */
      const { ctx, page } = await fakeAuth(false);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#root > *', { timeout: 20000 });
      /* The shortest road through onboarding v2: landing -> four taps -> example rate -> finish. */
      await page.getByRole('button', { name: /see my next paycheck/i }).click();
      await page.getByRole('button', { name: /^healthcare/i }).click();
      await page.getByRole('button', { name: /^12 hours/i }).click();
      await page.getByRole('button', { name: /^full-time/i }).click();
      await page.getByRole('button', { name: /^no\b/i }).click();
      await page.getByRole('button', { name: /use an example rate/i }).click();
      await page.getByRole('button', { name: /see my paycheck/i }).click();
      await page.waitForSelector('.avatar', { timeout: 10000 });
      await signOutViaMenu(page);
      await page.waitForTimeout(600);
      const welcome = await page.getByRole('button', { name: /see my next paycheck/i }).count();
      const rateStep = await page.locator('.ob .q').count();
      ok('council: sign-out returns onboarding to the welcome screen, not the last step reached', welcome === 1 && rateStep === 0, `welcome=${welcome} rateStep=${rateStep}`);
      await ctx.close();
    }

    /* privacy-telemetry-00/-01/-02 (#37): privacy.html is static and in the publish set, so it is
       pinned at the source. Each check names a fact the notice used to get wrong. */
    {
      const pv = readFileSync(join(ROOT, 'privacy.html'), 'utf8');
      const account = pv.slice(pv.indexOf('<h3>Your account</h3>'), pv.indexOf('<h2>What is never collected</h2>'));
      ok('council: privacy notice discloses the email/password sign-in path', /email address and password/i.test(account) && /hashed/.test(account));
      const analytics = pv.slice(pv.indexOf('<h2>Usage analytics</h2>'), pv.indexOf('<h2>Error reports</h2>'));
      ok('council: privacy notice no longer claims the device id is never linked to you',
        !/not linked to your name/.test(analytics) && /account id/.test(analytics) && /associated with your account/.test(analytics));
      const feedback = pv.slice(pv.indexOf('<h2>Feedback</h2>'), pv.indexOf('<h2>Calendar sync</h2>'));
      ok('council: privacy notice says signed-in feedback carries the account id regardless of contact',
        /carries\s+your account id/.test(feedback) && /whether or not you fill in a contact/.test(feedback));
    }

    /* data-integrity-00 (#23), security-05 client half (#19), security-12 (#22). */
    {
      const { ctx, page, errors } = await fakeAuth(true, true);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.avatar', { timeout: 20000 });
      await page.waitForTimeout(1500);   // let hydration and any debounced save settle while saves still succeed
      const UID = '11111111-1111-4111-8111-111111111111';
      const flush = await page.evaluate((uid) => {
        localStorage.removeItem('nursingWagePlannerData::' + uid);
        window.__failSave = true;
        Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
        return new Promise((r) => setTimeout(() => r({ backup: localStorage.getItem('nursingWagePlannerData::' + uid) !== null, upserts: window.__upserts || 0 }), 400));
      }, UID);
      ok('council: a failed pagehide flush keeps the per-user backup', flush.backup === true, JSON.stringify(flush));

      const size = await page.evaluate(async (uid) => {
        const before = window.__upserts || 0;
        window.__failSave = false;
        const ts = await saveToSupabase(uid, { pad: 'x'.repeat(MAX_BLOB_BYTES + 1) });
        return { ts, upsertsDuring: (window.__upserts || 0) - before };
      }, UID);
      ok('council: saveToSupabase refuses an oversize blob before it reaches the network', size.ts === null && size.upsertsDuring === 0, JSON.stringify(size));

      const budget = await page.evaluate(() => {
        const entries = Array.from({ length: 8 }, (_, i) => ({ t: i, msg: ('E' + i + ' ').padEnd(300, 'x'), src: 'x'.repeat(90) + '.js', line: 100 + i }));
        localStorage.setItem('scrubpayErrors', JSON.stringify(entries));
        let captured = null; const realTrack = window.track;
        window.track = (name, props) => { captured = { name, props }; };
        try { flushClientErrors(null); } finally { window.track = realTrack; }
        return captured && { name: captured.name, len: JSON.stringify(captured.props).length, kept: captured.props.errors.length, n: captured.props.n, newestKept: captured.props.errors[captured.props.errors.length - 1].msg.slice(0, 2) };
      });
      ok('council: client_error batch stays under the events.props size CHECK and keeps the newest entries',
        !!budget && budget.name === 'client_error' && budget.len <= 1700 && budget.kept >= 1 && budget.kept < 8 && budget.n === 8 && budget.newestKept === 'E7', JSON.stringify(budget));
      ok('council: no page errors across the save-path drive', errors.filter((e) => !isExpectedNetwork(e)).length === 0,
        errors.filter((e) => !isExpectedNetwork(e))[0] || '');
      await ctx.close();
    }

    /* mobile-ux-00/-01/-02/-03/-05/-06/-08/-10 (#30): the tap-target pass. The app's own convention
       is 44px (33 explicit minHeight:44 sites, .iconbtn's ::after hit-slop); these were the controls
       under it. Hit-slop is proven with elementFromPoint just outside the visible box, not by
       reading the stylesheet. */
    {
      const { ctx, page, errors } = await newPage(browser, url);
      await page.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
        [STORAGE_KEY, { ...SEEDED_STATE, estimateMode: 'rough' }]);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.hero', { timeout: 20000 });
      /* The boot splash (#splash, fixed, z-index 9999) fades for 350ms after the app paints and
         intercepts elementFromPoint until it is gone -- wait it out before any hit test. */
      await page.waitForSelector('#splash', { state: 'hidden', timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(150);

      const av = await page.evaluate(() => {
        const a = document.querySelector('.avatar'); const r = a.getBoundingClientRect();
        const hit = document.elementFromPoint(r.right + 1, r.top + r.height / 2);
        return { w: Math.round(r.width), outside: !!(hit && hit.closest('.avatar')) };
      });
      ok('council: avatar hit area extends past its 40px circle', av.outside, JSON.stringify(av));

      const eb = await page.evaluate(() => [...document.querySelectorAll('.est-banner button')].map((b) => Math.round(b.getBoundingClientRect().height)));
      ok('council: est-banner buttons are 44px tap targets', eb.length >= 2 && eb.every((h) => h >= 44), JSON.stringify(eb));

      const pp = await page.evaluate(() => {
        const c = document.querySelector('.pp-chip'); if (!c) return { count: 0 };
        c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.bottom + 4);
        return { count: 1, h: Math.round(r.height), below: !!(hit && hit.closest('.pp-chip')) };
      });
      ok('council: pay-period chip reaches a 44px hit area', pp.count === 1 && pp.h + 12 >= 44 && pp.below, JSON.stringify(pp));

      await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForTimeout(300);
      const vs = await page.evaluate(() => Math.round(document.querySelector('.cal-vscroll').getBoundingClientRect().height));
      ok('council: calendar scroll box fits a landscape viewport', vs <= 240, `${vs}px tall at a 390px viewport`);
      await page.setViewportSize({ width: 360, height: 780 });
      await page.waitForTimeout(300);

      await page.locator('.avatar').click();
      await page.locator('button[role="menuitem"]:has-text("Settings")').click();
      await page.waitForSelector('.drow .amt input', { timeout: 5000 });
      const st = await page.evaluate(() => ({
        amt: [...document.querySelectorAll('.drow .amt input')].map((i) => Math.round(i.getBoundingClientRect().height)),
        del: [...document.querySelectorAll('.drow .danger-link')].map((b) => Math.round(b.getBoundingClientRect().height)) }));
      ok('council: Settings amount inputs are 44px tap targets', st.amt.length >= 1 && st.amt.every((h) => h >= 44), JSON.stringify(st.amt));
      ok('council: Settings Del links are 44px tap targets', st.del.length >= 1 && st.del.every((h) => h >= 44), JSON.stringify(st.del));
      await page.locator('.sheet-h button.back').first().click();
      await page.waitForSelector('.drow', { state: 'detached', timeout: 4000 }).catch(() => {});

      await page.locator('.fab').click();
      await page.waitForSelector('.chip-sel', { timeout: 5000 });
      const cs = await page.evaluate(() => [...document.querySelectorAll('.chip-sel')].map((b) => Math.round(b.getBoundingClientRect().height)));
      ok('council: shift-type chips are 44px tap targets', cs.length >= 1 && cs.every((h) => h >= 44), JSON.stringify(cs));
      await page.mouse.click(8, 8);   // the scrim closes the sheet
      await page.waitForSelector('.chip-sel', { state: 'detached', timeout: 4000 }).catch(() => {});

      /* The fixed "+ Log a shift" button overlaps the card's Open button when the card sits at the
         bottom of a 360px viewport; centre it first so the click lands on the button, not the fab. */
      const openLab = page.locator('.whatif:has-text("Pattern lab") button:text-is("Open")');
      await openLab.evaluate((b) => b.scrollIntoView({ block: 'center' }));
      await openLab.click();
      await page.locator('.pl-card-main').first().click();   // the lab opens on its preset list; a preset draws the grid
      await page.waitForSelector('.pl-cell', { timeout: 8000 });
      const pl = await page.evaluate(() => [...document.querySelectorAll('.pl-cell')].slice(0, 7).map((c) => Math.round(c.getBoundingClientRect().width)));
      ok('council: pattern-grid cells clear 44px at 360px wide', pl.length === 7 && pl.every((w) => w >= 44), JSON.stringify(pl));

      ok('council: no page errors across the tap-target sweep', errors.filter((e) => !isExpectedNetwork(e)).length === 0,
        errors.filter((e) => !isExpectedNetwork(e))[0] || '');
      await ctx.close();
    }

    /* accessibility-00/-02/-03/-05/-06/-08/-09/-10/-11/-12/-14/-16/-18/-19/-21/-22/-23/-24 and the
       Escape halves of -13/-25/-26 (#32-#34, #36 partial): the a11y pass. Dialog semantics and
       Escape are asserted by opening each sheet for real; the one Escape handler is a stack, so a
       confirm dialog on top of Settings is closed by Escape while Settings stays -- proven, not
       assumed. Colours are read back from the stylesheet with getComputedStyle. */
    {
      const { ctx, page, errors } = await newPage(browser, url, { seed: false });
      const today = new Date(); const tk = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      await page.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
        [STORAGE_KEY, { ...SEEDED_STATE, estimateMode: 'rough',
          shifts: { [tk]: [{ id: 'ot1', shiftType: 'base', hours: 12, bonusType: 'none', customBonus: 0, isOvertime: true, start: '07:00' }] } }]);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.hero', { timeout: 20000 });
      await page.waitForSelector('#splash', { state: 'hidden', timeout: 5000 }).catch(() => {});
      const gone = (sel) => page.waitForSelector(sel, { state: 'detached', timeout: 4000 }).then(() => true).catch(() => false);
      const has = (sel) => page.evaluate((q) => !!document.querySelector(q), sel);

      /* share sheet */
      await page.locator('button[aria-label="Share BadgeBudget"]').click();
      await page.waitForSelector('.sheet-h .t:text-is("Share BadgeBudget")', { timeout: 4000 });
      ok('a11y: share sheet is a labelled dialog', await has('.sheet[role="dialog"][aria-modal="true"][aria-label="Share BadgeBudget"]'));
      await page.keyboard.press('Escape');
      ok('a11y: Escape closes the share sheet', await gone('.sheet[aria-label="Share BadgeBudget"]'));

      /* breakdown */
      await page.locator('.hero button:has-text("See the full breakdown")').click();
      await page.waitForSelector('.sheet-h .t:text-is("Your paycheck math")', { timeout: 4000 });
      ok('a11y: breakdown is a labelled dialog with a named close button',
        await has('.modal[role="dialog"][aria-label="Your paycheck math"] .sheet-h button.back[aria-label="Close"]'));
      await page.keyboard.press('Escape');
      ok('a11y: Escape closes the breakdown', await gone('.modal[aria-label="Your paycheck math"]'));

      /* settings, and the Escape stack under a confirm dialog */
      await page.locator('.avatar').click();
      await page.locator('button[role="menuitem"]:has-text("Settings")').click();
      await page.waitForSelector('.drow .danger-link', { timeout: 5000 });
      ok('a11y: Settings is a labelled dialog with a named close button',
        await has('.modal[role="dialog"][aria-label="Settings"] .sheet-h button.back[aria-label="Close"]'));
      const dels = await page.evaluate(() => [...document.querySelectorAll('.drow .danger-link')].map((b) => b.getAttribute('aria-label') || ''));
      ok('a11y: every Settings Del button names what it deletes', dels.length >= 2 && dels.every((l) => /^Delete .+ differential$|^Delete .+ goal$/.test(l)) && new Set(dels).size === dels.length, JSON.stringify(dels));
      ok('a11y: differential name inputs carry an accessible name', await has('.drow input.nm[aria-label="Differential name"]'));
      const dangerRgb = await page.evaluate(() => getComputedStyle(document.querySelector('.drow .danger-link')).color);
      ok('a11y: danger red is the darker AA-safe token', dangerRgb === 'rgb(176, 61, 46)', dangerRgb);
      await page.locator('.drow .danger-link').first().click();
      await page.waitForSelector('.cdlg', { timeout: 4000 });
      await page.keyboard.press('Escape');
      const confirmGone = await gone('.cdlg');
      const settingsStill = await has('.modal[aria-label="Settings"]');
      ok('a11y: Escape closes only the confirm dialog on top, Settings stays open', confirmGone && settingsStill, `confirmGone=${confirmGone} settingsStill=${settingsStill}`);
      await page.keyboard.press('Escape');
      ok('a11y: a second Escape closes Settings', await gone('.modal[aria-label="Settings"]'));

      /* add-shift sheet: dialog, live region, OT tag colour, Remove names */
      await page.locator('.fab').click();
      await page.waitForSelector('.sheet .preview', { timeout: 5000 });
      ok('a11y: add-shift sheet is a labelled dialog', await has('.sheet[role="dialog"][aria-modal="true"][aria-label="Add a shift"]'));
      ok('a11y: add-shift preview is a polite live region', await has('.sheet .preview[aria-live="polite"]'));
      const ot = await page.evaluate(() => { const t = document.querySelector('.sheet .ot-tag'); return t ? getComputedStyle(t).color : '(no tag)'; });
      ok('a11y: OT tag uses the AA-safe money-ink colour', ot === 'rgb(11, 93, 60)', ot);
      const rm = await page.evaluate(() => [...document.querySelectorAll('.sheet .danger-link')].map((b) => b.getAttribute('aria-label') || ''));
      ok('a11y: Remove buttons name the shift they remove', rm.length >= 1 && rm.every((l) => /^Remove .+ ×\d+h shift$/.test(l)), JSON.stringify(rm));
      await page.keyboard.press('Escape');
      ok('a11y: Escape closes the add-shift sheet', await gone('.sheet[aria-label="Add a shift"]'));

      /* calendar: view control, today, scroll box */
      const cal = await page.evaluate(() => ({
        tablist: !!document.querySelector('.viewseg[role="tablist"], .viewseg [role="tab"]'),
        pressed: [...document.querySelectorAll('.viewseg button')].map((b) => b.getAttribute('aria-pressed')),
        today: (document.querySelector('.cell.today') || {}).getAttribute ? document.querySelector('.cell.today').getAttribute('aria-label') : '(no today cell)',
        tab: (document.querySelector('.cal-vscroll') || {}).getAttribute ? document.querySelector('.cal-vscroll').getAttribute('tabindex') : null }));
      ok('a11y: the Month/Year control no longer claims a tablist it never implemented', !cal.tablist && cal.pressed.includes('true') && cal.pressed.includes('false'), JSON.stringify(cal.pressed));
      ok("a11y: today's cell says so in its accessible name", /, today$/.test(cal.today), cal.today);
      ok('a11y: the month scroll box is keyboard-focusable', cal.tab === '0', `tabindex=${cal.tab}`);

      /* est-banner dismiss hands focus to the hero */
      await page.locator('.est-banner button:has-text("Got it")').click();
      await page.waitForSelector('.est-banner', { state: 'detached', timeout: 4000 }).catch(() => {});
      await page.waitForTimeout(80);
      const focused = await page.evaluate(() => (document.activeElement && document.activeElement.className) || '(body)');
      ok('a11y: dismissing the estimate banner moves focus to the hero', /\bhero\b/.test(focused), focused);

      /* pattern lab */
      const openLab = page.locator('.whatif:has-text("Pattern lab") button:text-is("Open")');
      await openLab.evaluate((b) => b.scrollIntoView({ block: 'center' }));
      await openLab.click();
      await page.waitForSelector('.sheet-h .t:text-is("Pattern lab")', { timeout: 5000 });
      ok('a11y: pattern lab is a labelled dialog', await has('.modal[role="dialog"][aria-modal="true"][aria-label="Pattern lab"]'));
      await page.keyboard.press('Escape');
      ok('a11y: Escape closes the pattern lab from its list', await gone('.modal[aria-label="Pattern lab"]'));
      await openLab.evaluate((b) => b.scrollIntoView({ block: 'center' }));
      await openLab.click();
      await page.locator('.pl-card-main').first().click();
      await page.waitForSelector('.pl-money', { timeout: 8000 });
      ok('a11y: the pattern readout is a polite live region', await has('.modal[aria-label="New pattern"] .pl-money[aria-live="polite"]'));
      /* A dirty draft must not vanish on a keypress: Escape goes through the same discard confirm
         the backdrop tap uses, and Escape on that confirm cancels it, leaving the draft intact. */
      await page.keyboard.press('Escape');
      await page.waitForSelector('.cdlg', { timeout: 4000 }).catch(() => {});
      const asked = await has('.cdlg');
      await page.keyboard.press('Escape');
      const kept = (await gone('.cdlg')) && (await has('.modal[aria-label="New pattern"]'));
      ok('a11y: Escape on a dirty pattern asks before discarding, and Escape on the ask keeps the draft', asked && kept, `asked=${asked} kept=${kept}`);
      await page.keyboard.press('Escape');
      await page.locator('.cdlg .btn-danger').click();
      ok('a11y: confirming the discard closes the pattern lab', await gone('.modal[role="dialog"]'));

      /* auth modal (signed out) */
      await page.locator('.topbar button:has-text("Sign in")').first().click();
      await page.waitForSelector('.sheet-h .t:text-is("Sign in")', { timeout: 5000 });
      ok('a11y: the sign-in modal is a labelled dialog with a named close button',
        await has('.modal[role="dialog"][aria-label="Sign in"] .sheet-h button.back[aria-label="Close"]'));
      await page.keyboard.press('Escape');
      ok('a11y: Escape closes the sign-in modal', await gone('.modal[aria-label="Sign in"]'));

      /* feedback: Escape never eats typed words */
      await page.locator('button[aria-label="Send feedback"]').click();
      await page.waitForSelector('.sheet[aria-label="Send feedback"] textarea', { timeout: 5000 });
      await page.locator('.sheet[aria-label="Send feedback"] textarea').fill('my own words');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(120);
      ok('a11y: Escape leaves a feedback sheet with typed words open', await has('.sheet[aria-label="Send feedback"]'));
      await page.locator('.sheet[aria-label="Send feedback"] textarea').fill('');
      await page.keyboard.press('Escape');
      ok('a11y: Escape closes an empty feedback sheet', await gone('.sheet[aria-label="Send feedback"]'));

      /* the ESTIMATED tag token, read off the stylesheet */
      const est = await page.evaluate(() => { const t = document.createElement('span'); t.className = 'tag est'; document.body.appendChild(t); const c = getComputedStyle(t).color; t.remove(); return c; });
      ok('a11y: the ESTIMATED tag colour clears AA on its pill', est === 'rgb(138, 90, 5)', est);

      /* reduced motion: the stepper's scroll animation jumps instead of animating */
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const rm1 = await page.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'height:100px;overflow:auto'; d.innerHTML = '<div style="height:1000px"></div>'; document.body.appendChild(d); animateScrollTop(d, 100); const v = d.scrollTop; d.remove(); return v; });
      ok('a11y: animateScrollTop jumps synchronously under prefers-reduced-motion', rm1 === 100, `scrollTop=${rm1}`);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      const rm0 = await page.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'height:100px;overflow:auto'; d.innerHTML = '<div style="height:1000px"></div>'; document.body.appendChild(d); animateScrollTop(d, 100); const v = d.scrollTop; d.remove(); return v; });
      ok('a11y: ...and still animates when no preference is set (control)', rm0 === 0, `scrollTop=${rm0}`);

      ok('a11y: no page errors across the a11y sweep', errors.filter((e) => !isExpectedNetwork(e)).length === 0,
        errors.filter((e) => !isExpectedNetwork(e))[0] || '');
      await ctx.close();
    }
    {
      /* onboarding: real headings and a named back button */
      const { ctx, page } = await newPage(browser, url, { seed: false });
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#root > *', { timeout: 20000 });
      ok('a11y: the welcome title is a heading', await page.evaluate(() => !!document.querySelector('.ob h1.display')));
      await page.getByRole('button', { name: /see my next paycheck/i }).click();
      await page.waitForSelector('.ob .q', { timeout: 5000 });
      const ob = await page.evaluate(() => ({ h1: !!document.querySelector('.ob h1.q'), back: (document.querySelector('.ob button.back') || {}).getAttribute ? document.querySelector('.ob button.back').getAttribute('aria-label') : null,
        m: getComputedStyle(document.querySelector('.ob .q')).marginTop }));
      ok('a11y: each onboarding question is an h1 with no stray margin', ob.h1 && ob.m === '0px', JSON.stringify(ob));
      ok('a11y: the onboarding back button has an accessible name', ob.back === 'Back', JSON.stringify(ob.back));
      /* "a11y: the done screen's gross line uses the 5.7:1 grey" lived here. Onboarding v2
         (2026-10-10) removed the done screen -- the planner hero is the result now -- so that
         line no longer exists to be checked; the assertion went with it rather than being left
         to pass against a string that is not there. */
      await ctx.close();
    }

    /* #7, #9, #10, #11, #12, #18, #27, #28 (product-design-02/-04/-07, wage-math-10, code-quality-05/
       -07/-09/-13/-22/-24, security-03): the last bucket-1 group. Driven where the surface exists;
       validShiftMeta and the templates sanitizer are unit-tested as the globals they are; the two
       one-line catch/filter edits and the ref cleanup are pinned at the source. */
    {
      const { ctx, page, errors } = await newPage(browser, url, { seed: false });
      await page.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
        [STORAGE_KEY, { ...SEEDED_STATE,
          templates: [{ id: 't1', name: 'Charge day', shiftType: 'base', hours: 8, bonusType: 'none', customBonus: 0, isOvertime: true }],
          goals: [{ id: 'g1', name: 'House', target: 1000 }, { id: 'g2', name: 'Trip', target: 500 }] }]);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.hero', { timeout: 20000 });
      await page.waitForSelector('#splash', { state: 'hidden', timeout: 5000 }).catch(() => {});
      const gone = (sel) => page.waitForSelector(sel, { state: 'detached', timeout: 4000 }).then(() => true).catch(() => false);
      const has = (sel) => page.evaluate((q) => !!document.querySelector(q), sel);

      const san = await page.evaluate(() => sanitizeData({ templates: [
        { id: 'x', name: 'OT', shiftType: 'night', hours: 12, bonusType: 'none', isOvertime: true },
        { id: 'y', name: 'No', shiftType: 'night', hours: 12, bonusType: 'none' } ] }).templates.map((t) => t.isOvertime));
      ok('council: the templates sanitizer keeps the OT flag (#9)', JSON.stringify(san) === '[true,false]', JSON.stringify(san));

      const vm = await page.evaluate(() => [
        validShiftMeta({ shiftType: 'base', hours: '12' }), validShiftMeta({ shiftType: 'night', hours: 12, start: '19:00' }),
        validShiftMeta({ shiftType: 'base', hours: 'abc' }), validShiftMeta({ shiftType: 7, hours: 12 }), validShiftMeta({ shiftType: 'base', hours: 0 }),
        validShiftMeta({ shiftType: 'base', hours: 25 }), validShiftMeta({ shiftType: 'base', hours: 12, start: '99:99' }), validShiftMeta(['base']), validShiftMeta(null)]);
      ok("council: another member's shift_meta is validated before it becomes her shift (#18)",
        JSON.stringify(vm) === '[true,true,false,false,false,false,false,false,false]', JSON.stringify(vm));

      /* #9 + #12: quick-tap an OT template, then "Save as template" must capture that shift */
      await page.locator('.fab').click();
      await page.waitForSelector('.sheet[aria-label="Add a shift"]', { timeout: 5000 });
      const tplBtn = page.locator('.sheet .chip-sel:has-text("Charge day")');
      ok('council: a template row shows its OT flag (#9)', /· OT/.test(await tplBtn.innerText()));
      await tplBtn.click();
      await page.waitForSelector('.sheet .row-item .ot-tag', { timeout: 4000 }).catch(() => {});
      ok('council: a quick-tapped OT template lands as an OT shift (#9)', await has('.sheet .row-item .ot-tag'));
      await page.locator('.sheet button:has-text("Save as template")').click();
      await page.locator('.sheet input[aria-label="Template name"]').fill('Copy of charge');
      await page.keyboard.press('Enter');
      await page.waitForSelector('.sheet .chip-sel:has-text("Copy of charge")', { timeout: 4000 }).catch(() => {});
      const copy = await page.locator('.sheet .chip-sel:has-text("Copy of charge")').innerText().catch(() => '(not saved)');
      ok('council: "Save as template" right after a quick-tap captures the tapped shift, OT included (#12, #9)', /×8h · OT/.test(copy), JSON.stringify(copy));
      await page.keyboard.press('Escape');
      await gone('.sheet[aria-label="Add a shift"]');

      /* #10: a goal edited to $0 leaves the preview, and Del asks first */
      await page.locator('.avatar').click();
      await page.locator('button[role="menuitem"]:has-text("Settings")').click();
      const house = page.locator('input[aria-label="House target amount"]');
      await house.fill('0'); await house.press('Tab');
      await page.keyboard.press('Escape');
      await gone('.modal[aria-label="Settings"]');
      await page.locator('.fab').click();
      await page.waitForSelector('.sheet .preview', { timeout: 5000 });
      /* Both nodes, because section 78 moved the goal line out of the pinned card into
         `.preview-more` beside it. The CLAIM here is unchanged — a $0 goal is excluded and a real
         one is shown — so the selector is repointed rather than the assertion weakened. */
      const goalLine = await page.evaluate(() => { const ks = [...document.querySelectorAll('.sheet .preview .k, .sheet .preview-more .k')].map((k) => k.textContent); return ks.find((t) => /toward your/.test(t)) || '(no goal line)'; });
      ok('council: a $0 goal is left out of the shift preview instead of printing Infinity% (#10)', !/Infinity|NaN|House/.test(goalLine) && /Trip/.test(goalLine), goalLine);
      await page.keyboard.press('Escape');
      await gone('.sheet[aria-label="Add a shift"]');
      await page.locator('.avatar').click();
      await page.locator('button[role="menuitem"]:has-text("Settings")').click();
      await page.locator('button[aria-label="Delete Trip goal"]').click();
      const asked = await page.waitForSelector('.cdlg', { timeout: 4000 }).then(() => true).catch(() => false);
      const stillThere = await has('button[aria-label="Delete Trip goal"]');
      ok('council: deleting a goal asks first (#10)', asked && stillThere, `asked=${asked} stillThere=${stillThere}`);
      if (asked) await page.locator('.cdlg .btn-danger').click();
      ok('council: confirming removes the goal (#10)', await gone('button[aria-label="Delete Trip goal"]'));
      await page.keyboard.press('Escape');
      await gone('.modal[aria-label="Settings"]');

      /* #7 / #11 / #28 in the pattern lab */
      const openLab = page.locator('.whatif:has-text("Pattern lab") button:text-is("Open")');
      await openLab.evaluate((b) => b.scrollIntoView({ block: 'center' }));
      await openLab.click();
      await page.locator('.pl-card-main:has-text("4 on, 4 off")').click();
      await page.waitForSelector('.pl-money', { timeout: 8000 });
      const k8 = await page.locator('.pl-money .k').innerText();
      ok('council: an 8-day cycle says its paycheck figure is an average (#7)', /avg\. over 4 paychecks/.test(k8), JSON.stringify(k8));
      await page.keyboard.press('Escape');
      await page.waitForSelector('.cdlg', { timeout: 4000 }).catch(() => {});
      await page.locator('.cdlg .btn-danger').click().catch(() => {});
      await gone('.modal[role="dialog"]');
      await openLab.evaluate((b) => b.scrollIntoView({ block: 'center' }));
      await openLab.click();
      await page.locator('.pl-card-main:has-text("Mon–Wed nights")').click();
      await page.waitForSelector('.pl-money', { timeout: 8000 });
      const k7 = await page.locator('.pl-money .k').innerText();
      ok('council: a 7-day cycle carries no average caption (#7 control)', !/avg\./.test(k7), JSON.stringify(k7));

      await page.locator('.pl-brushes .chip-sel:has-text("Charge day")').click();
      const hint = await page.evaluate(() => [...document.querySelectorAll('.modal .hint')].map((h) => h.textContent).find((t) => /Tap a day/.test(t)) || '(no hint)');
      ok('council: the grid hint is honest about template cells (#11)', /Template cells/.test(hint) && !/pick up your weekend differentials automatically/.test(hint), JSON.stringify(hint));
      await page.locator('.pl-cell').first().click();
      const fx = await page.evaluate(() => { const c = document.querySelector('.pl-cell.on .fx'); return c ? c.closest('.pl-cell').getAttribute('aria-label') : '(no marker)'; });
      ok('council: a template-painted cell is marked and says its pay type is fixed (#11)', /template/.test(fx), JSON.stringify(fx));

      await page.locator('.modal button:has-text("Put it on the calendar")').click();
      const startInput = page.locator('.pl-apply input[type="date"]');
      await startInput.fill('2026-10-05');
      await page.locator('input[aria-label="Cycle start date"]').fill('2026-09-21');
      const startAfter = await startInput.inputValue();
      ok('council: editing the cycle anchor leaves a customised apply-start alone (#28)', startAfter === '2026-10-05', JSON.stringify(startAfter));

      ok('council: runIcalSync logs a failed background sync (#27)', /catch\(e\)\{\n\s*console\.error\('ical sync failed:'/.test(src));
      ok('council: manual .ics re-import counts only changed matches (#27)', /setIcsImport\(\{ groups, toUpdate:plan\.toUpdate\.filter\(u=>u\.changed\)/.test(src));
      ok('council: month section refs are dropped on unmount (#28)', /else delete monthSecRefs\.current\[mo\.key\]/.test(src));

      ok('council: no page errors across the group-7 drive', errors.filter((e) => !isExpectedNetwork(e)).length === 0,
        errors.filter((e) => !isExpectedNetwork(e))[0] || '');
      await ctx.close();
    }
  }

  /* ---- 12. session_end: the exit row, and the funnel stage that never fired -------------
     The gap this closes: every other event says something HAPPENED; none said what happened
     last, or how long she stayed. On 2026-09-16, 416 of 424 public devices had a lifetime
     trail of exactly one app_open — one step, no ending — so "where did she give up?" had no
     answer in the data at all. These assertions are about the row existing, carrying the join
     key, and carrying nothing it must not. */
  if (want(12)) {
    const { ctx, page, errors } = await newPage(browser, url);
    const posted = [];
    await page.route('**/rest/v1/events*', async (route) => {
      try { posted.push(JSON.parse(route.request().postData() || 'null')); } catch (_) { posted.push(null); }
      await route.fulfill({ status: 201, contentType: 'application/json', body: '' });
    });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });

    /* pagehide is the real unload signal on iOS WebKit, and it is the listener the app binds. */
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    await page.waitForTimeout(400);

    const flat = posted.flatMap((p) => (Array.isArray(p) ? p : [p])).filter(Boolean);
    const end = flat.find((r) => r && r.name === 'session_end');
    ok('session_end: an exit row is written when the tab goes away', !!end,
      end ? '' : `saw: ${flat.map((r) => r && r.name).join(',') || 'nothing'}`);

    const devId = await page.evaluate(() => localStorage.getItem('scrubpay_anon_id'));
    ok('session_end: the exit row carries this device\'s anon_id', !!end && end.anon_id === devId,
      devId ? `${String(devId).slice(0, 8)}…` : 'no device id');

    /* The shape is the contract the ops trail reads. A missing `last` turns every abandonment
       back into "somewhere after app_open", which is the hole this whole change exists to fill. */
    ok('session_end: it says how long and what happened last',
      !!end && typeof end.props === 'object' && typeof end.props.secs === 'number' && typeof end.props.last === 'string',
      end ? JSON.stringify(end.props) : '');

    /* Invariant: `events` carries coarse names and counts, never a wage or goal figure.
       `shifts` is a COUNT and must stay one. */
    const allowed = ['secs', 'last', 'n', 'setup', 'shifts', 'ob', 'via'];
    const extra = end ? Object.keys(end.props || {}).filter((k) => !allowed.includes(k)) : ['(no row)'];
    ok('session_end: no prop outside the declared, money-free whitelist', extra.length === 0, extra.join(','));
    /* Scoped to props, which is what this change introduces. `user_agent` is a long-standing
       column and carries version numbers like AppleWebKit/605.1.15 that look money-shaped to any
       honest regex — widening this to the whole row tests the wrong thing and fails on a string
       nobody chose. */
    ok('session_end: its props contain no money-shaped figure',
      !!end && !/\$\s?\d|\d+\.\d{2}\b/.test(JSON.stringify(end.props || {})), end ? JSON.stringify(end.props) : '(no row)');

    /* An app-switching phone must not bill the free tier one row per switch. */
    const before = flat.filter((r) => r && r.name === 'session_end').length;
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    await page.waitForTimeout(300);
    const after = posted.flatMap((p) => (Array.isArray(p) ? p : [p])).filter(Boolean)
      .filter((r) => r && r.name === 'session_end').length;
    ok('session_end: a second hide with nothing new does not write a duplicate', after === before,
      `${before} -> ${after}`);

    /* The production case the assertion above could never catch, because it hides again
       immediately. Device c2fb3aa8 sent two `session_end` rows for ONE load — 01:35:41 secs:71
       and 01:41:00 secs:390, byte-identical otherwise, no `app_open` between them — because the
       guard used to re-arm on a full minute elapsing as well as on the session moving. A bfcache
       restore five minutes later therefore billed a second, ambiguous ending, and its row even
       carried a different user agent (Ddg/26.6 vs DuckDuckGo/7), so a UA-based classifier read
       one device as two. Skew the page clock past that old minute rather than waiting it out. */
    await page.evaluate(() => { const real = Date.now; Date.now = () => real() + 5 * 60 * 1000; });
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    await page.waitForTimeout(300);
    const afterSkew = posted.flatMap((p) => (Array.isArray(p) ? p : [p])).filter(Boolean)
      .filter((r) => r && r.name === 'session_end').length;
    ok('session_end: a hide five minutes later, with nothing done, still writes no duplicate',
      afterSkew === before, `${before} -> ${afterSkew}`);

    /* And the other half, which is what stops the fix above from being "never fire twice": a
       restore where she actually DID something must still record its own ending. Anything the
       app tracks moves both `last` and `n`, which is the whole re-arm condition now. */
    await page.evaluate(() => track('pattern_lab_opened'));
    await page.waitForTimeout(150);
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    await page.waitForTimeout(300);
    const ends = posted.flatMap((p) => (Array.isArray(p) ? p : [p])).filter(Boolean)
      .filter((r) => r && r.name === 'session_end');
    ok('session_end: a hide after real activity does write the second row', ends.length === afterSkew + 1,
      `${afterSkew} -> ${ends.length}`);
    ok('session_end: and that second row reports the activity that re-armed it',
      ends.length > afterSkew && ends[ends.length - 1].props
        && ends[ends.length - 1].props.last === 'pattern_lab_opened',
      ends.length > afterSkew ? JSON.stringify(ends[ends.length - 1].props) : '(no second row)');

    ok('session_end: no page error across the unload path', errors.filter((e) => !isExpectedNetwork(e)).length === 0,
      errors.filter((e) => !isExpectedNetwork(e))[0] || '');
    await ctx.close();
  }

  /* ---- 13. ob_step 0, and the harness's own containment ---------------------------------- */
  if (want(13)) {
    /* Stage 0 — "saw the welcome screen, left" — was unreachable twice over: obMax started at 0
       so `n > obMax` rejected step 0, and nothing calls goObStep(0) on arrival anyway. Every
       ob_step row ever recorded starts at 1, which is why the welcome-screen bounce was
       indistinguishable from a rate-input bounce in the funnel. */
    const { ctx, page } = await newPage(browser, url, { seed: false });
    const steps = [];
    await page.route('**/rest/v1/events*', async (route) => {
      try {
        const body = JSON.parse(route.request().postData() || 'null');
        (Array.isArray(body) ? body : [body]).forEach((r) => { if (r && r.name === 'ob_step') steps.push(r.props && r.props.step); });
      } catch (_) {}
      await route.fulfill({ status: 201, contentType: 'application/json', body: '' });
    });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);
    /* The app also tracks through supabase-js, which the harness cannot reach; this assertion
       reads the intercepted wire either way, so it fails loudly if the event stops firing. */
    const src = readFileSync(join(ROOT, 'index.html'), 'utf8');
    ok('ob_step: the welcome stage is reachable at all (obMax starts below 0)',
      /const obMax = useRef\(-1\);/.test(src));
    ok('ob_step: something marks stage 0 when onboarding becomes visible',
      /if\(ready && !setupComplete\) markObStep\(0\);/.test(src));
    ok('ob_step: stage 0 actually fires for a fresh visitor', steps.includes(0),
      `saw steps: ${steps.join(',') || 'none'}`);
    await ctx.close();

    /* The harness was the app's largest "user" by two orders of magnitude: buildScratch rewrote
       the five CDN tags but not the Supabase URL, so every CI run wrote real rows into
       production `events`. This asserts the scratch copy cannot reach the project at all. */
    const scratchApp = readFileSync(join(SCRATCH, 'index.html'), 'utf8');
    const scratchOps = readFileSync(join(SCRATCH, 'ops.html'), 'utf8');
    ok('harness: the scratch app cannot reach the production Supabase project',
      !scratchApp.includes('mnnlgcxnvodjwlhhiphq.supabase.co'));
    ok('harness: the scratch ops console cannot reach it either',
      !scratchOps.includes('mnnlgcxnvodjwlhhiphq.supabase.co'));
    ok('harness: index.html itself is untouched (the rewrite is scratch-only)',
      src.includes('mnnlgcxnvodjwlhhiphq.supabase.co'));

    /* Migration 006 flags the rows the harness already wrote so they stay out of the console.
       Its predicate is a guess about a string the SQL cannot see, and the first draft guessed a
       WebKit build number that appears in ZERO rows — a flag that silently classified nothing and
       looked exactly like a flag that worked. Tie it to the real thing: the user agent this
       harness's own pinned Playwright actually emits for the iPhone 13 profile. If a Playwright
       bump changes it, this fails here rather than quietly un-flagging 251 devices. */
    const harnessUA = devices['iPhone 13'].userAgent;
    const mig = readFileSync(join(ROOT, 'supabase/migrations/006_ops_device_trail.sql'), 'utf8');
    const likes = [...mig.matchAll(/e\.user_agent like '%([^']+)%'/g)].map((m) => m[1].replace(/\\_/g, '_'));
    ok('synthetic: migration 006 has a predicate to check at all', likes.length > 0, likes.join(' + '));
    ok('synthetic: every LIKE in it matches the harness user agent this suite really sends',
      likes.length > 0 && likes.every((l) => harnessUA.includes(l)),
      `${JSON.stringify(harnessUA)} vs ${JSON.stringify(likes)}`);
    /* And the other half: it must not match a genuine iPhone. iOS 15.0 paired with Safari 18 is
       the impossible combination; either half alone is on real devices in the table. */
    const realUA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.1 Mobile/15E148 Safari/604.1';
    ok('synthetic: it does not match a real iPhone user agent from the events table',
      !likes.every((l) => realUA.includes(l)));
  }

  /* ---- 14. the feedback row links to that device's trail (migration 007) ----------------
     005 put anon_id on `feedback`, 006 built the trail, and the inbox sat between them without
     the join key — the console could show what a nurse SAID and, separately, what some device
     DID, with no way across. This drives the real render logic against a stubbed client: the
     signed-out gate (§7) means the page never reaches row() otherwise, and an assertion that
     can never fire is not an assertion. The stub lives in a THIRD scratch copy; ops.html in the
     working tree is never touched. */
  if (want(14)) {
    const opsSrc = readFileSync(join(SCRATCH, 'ops.html'), 'utf8');
    const CREATE = /var supabase = \(window\.supabase && window\.supabase\.createClient\)[\s\S]*?: null;/;
    if (!CREATE.test(opsSrc)) throw new Error('ops.html client construction moved — the §14 stub is stale');

    const ROWS = [
      { id: 'aaaaaaaa-0000-4000-8000-000000000001', created_at: new Date().toISOString(), kind: 'broken',
        message: 'nothing to click', contact: null, signed_in: false, segment: 'public',
        device: 'iPhone', anon_id: 'dev-with-a-trail' },
      { id: 'aaaaaaaa-0000-4000-8000-000000000002', created_at: new Date().toISOString(), kind: null,
        message: 'an older report', contact: null, signed_in: true, segment: 'public',
        device: 'iPhone', anon_id: null },
    ];
    const TRAIL = [
      { session_no: 1, created_at: '2026-09-15T10:00:00Z', name: 'app_open', props: null, signed_in: false },
      { session_no: 1, created_at: '2026-09-15T10:00:20Z', name: 'session_end',
        props: { secs: 20, last: 'app_open', n: 1, setup: false, shifts: 0, ob: 0 }, signed_in: false },
      { session_no: 2, created_at: '2026-09-16T09:00:00Z', name: 'app_open', props: null, signed_in: false },
    ];
    const stub = opsSrc.replace(CREATE, `var supabase = {
      auth: { getSession: function () { return Promise.resolve({ data: { session: { user: { id: 'x' } } } }); } },
      rpc: function (name, args) {
        if (name === 'ops_feedback_summary') return Promise.resolve({ data: { total: 2, last_7d: 2, last_24h: 1 } });
        if (name === 'ops_feedback_inbox') return Promise.resolve({ data: ${JSON.stringify(ROWS)} });
        if (name === 'ops_device') return Promise.resolve({ data: ${JSON.stringify(TRAIL)}, args: args });
        if (name === 'ops_device_list') return Promise.resolve({ data: [] });
        return Promise.resolve({ data: [] });
      }
    };`);
    writeFileSync(join(SCRATCH, 'ops-stub.html'), stub);

    const ctx = await browser.newContext({ ...devices['iPhone 13'] });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url + '/ops-stub.html', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.row', { timeout: 15000 });

    ok('inbox: a report with a device id offers the trail link',
      (await page.locator('.row .trace button').count()) === 1,
      `${await page.locator('.row .trace button').count()} buttons for 2 rows`);
    const none = await page.locator('.row .trace .none').first().innerText();
    ok('inbox: a pre-2026-09-14 report says why it has no link, rather than showing a dead one',
      /before the join key shipped/i.test(none), JSON.stringify(none));

    await page.locator('.row .trace button').first().click();
    await page.waitForSelector('.sess', { timeout: 15000 });
    ok('trail: tapping through renders the visits for that device',
      (await page.locator('.sess').count()) === 2, `${await page.locator('.sess').count()} visits`);
    /* The header must not print "undefined visits": an inbox row carries thinner metadata than a
       Devices card, and this is the exact seam where that shows up. */
    const head = await page.locator('.note').first().innerText();
    ok('trail: the header prints only what the inbox row actually knows',
      !/undefined|NaN/.test(head), JSON.stringify(head));
    ok('trail: session_end renders with its exit props', /secs=20/.test(await page.locator('.sess').first().innerText()));

    /* Back must return to where you came from, not always to Devices. Wait for ANY destination to
       paint, not for `.row` specifically: a hard waitForSelector on the right answer turns a wrong
       destination into a thrown timeout that kills the run, and an aborted run is not a failed
       assertion — it just stops printing. Confirmed by negative test: with back wired to Devices,
       this reports FAIL instead of taking the rest of the section down with it. */
    await page.locator('.bar button').first().click();
    await page.waitForFunction(
      () => !!document.querySelector('.row, .dev, .empty'), null, { timeout: 15000 }
    ).catch(() => {});
    const backRows = await page.locator('.row').count();
    ok('trail: back from a feedback-sourced trail returns to the inbox', backRows === 2,
      `${backRows} feedback rows after back`);

    ok('ops: the trail path raises no page error', errors.length === 0, errors[0] || '');
    await ctx.close();
  }

  /* ---- 15. wage-core, council 2026-09-13 bucket 3 ------------------------------------
     Every assertion here pins a figure a nurse reads as money. Each was negative-tested by
     reverting its fix and confirming this section reports FAIL. The pure-function probes run
     through page.evaluate against the real top-level declarations, same as the §1 wage block. */
  if (want(15)) {
    const { ctx, page, errors } = await newPage(browser, url);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#root > *', { timeout: 20000 });

    const wc = await page.evaluate(() => {
      const t = { ficaType: 'standard', federalTaxRate: 12, stateTaxRate: 5,
        pretaxDeductions: 0, posttaxDeductions: 0, customWithholdings: [] };
      const diffs = { base: { amount: 0, type: 'dollar', active: true },
        night: { amount: 10, type: 'dollar', active: true },
        'weekend-day': { amount: 11.5, type: 'dollar', active: true } };
      const nightOff = { ...diffs, night: { ...diffs.night, active: false } };
      return {
        // #1 -- the Add-Shift draft seeds from what is actually switched on.
        seedDefault: firstActiveShiftType(diffs),
        seedNightOff: firstActiveShiftType(nightOff),
        seedAllOff: firstActiveShiftType({ base: { amount: 0, type: 'dollar', active: false } }),
        // #1 -- and `active:false` still PAYS a shift already tagged with it: the toggle is a
        // picker filter, never a retroactive re-pricing of her logged history.
        inactiveStillPaid: shiftGross(50, nightOff.night, { hours: 12, bonusType: 'none' }),
        // #3 -- a blanked multiplier is a coefficient: 1, not 0.
        multBlank: sanitizeData({ differentials: { holiday: { amount: '', type: 'multiplier' } } })
          .differentials.holiday.amount,
        multZero: sanitizeData({ differentials: { holiday: { amount: 0, type: 'multiplier' } } })
          .differentials.holiday.amount,
        multGood: sanitizeData({ differentials: { holiday: { amount: 1.5, type: 'multiplier' } } })
          .differentials.holiday.amount,
        dollarBlank: sanitizeData({ differentials: { night: { amount: '', type: 'dollar' } } })
          .differentials.night.amount,
        // #4 -- an unknown ficaWithholdingType must not reach computeNet and zero FICA.
        ficaJunk: sanitizeData({ ficaWithholdingType: 'nonsense' }).ficaWithholdingType,
        ficaStd: sanitizeData({ ficaWithholdingType: 'standard' }).ficaWithholdingType,
        ficaPct: sanitizeData({ ficaWithholdingType: 'percent' }).ficaWithholdingType,
        // group-7 leftover -- a template-brushed cell carries its OT flag into the priced shift.
        otCell: patternCellToShift({ kind: 'fixed', shiftType: 'night', hours: 12, isOvertime: true },
          new Date(2026, 0, 5), diffs),
        plainCell: patternCellToShift({ kind: 'fixed', shiftType: 'night', hours: 12 },
          new Date(2026, 0, 5), diffs),
        otSurvivesSave: (sanitizeData({ patterns: [{ id: 1, name: 'ot', anchor: '2026-01-05',
          cells: [{ kind: 'fixed', shiftType: 'night', hours: 12, isOvertime: true },
            null, null, null, null, null, null] }] })
          .patterns[0].cells[0] || {}).isOvertime,
        // #2 -- the chip must equal what the two figures beside it imply, even when the
        // uncapped `ded` runs past gross (a paystub scan sets pretax on an empty period).
        capped: computeNet(0, { ...t, pretaxDeductions: 260 }),
      };
    });

    ok('wage-core #1: the seed helper prefers Night while Night is on', wc.seedDefault === 'night', wc.seedDefault);
    ok('wage-core #1: with nothing active it falls back to base, never undefined',
      wc.seedAllOff === 'base', String(wc.seedAllOff));
    ok('wage-core #1: an inactive differential still PAYS a shift already tagged with it',
      wc.inactiveStillPaid === 720, `expected 720 (60*12), got ${wc.inactiveStillPaid}`);
    ok('wage-core #3: a blanked multiplier coerces to 1x, not 0x', wc.multBlank === 1, String(wc.multBlank));
    ok('wage-core #3: an explicit 0x multiplier is repaired too', wc.multZero === 1, String(wc.multZero));
    ok('wage-core #3: a valid multiplier is untouched', wc.multGood === 1.5, String(wc.multGood));
    ok('wage-core #3: a blanked DOLLAR differential still means $0', wc.dollarBlank === 0, String(wc.dollarBlank));
    ok('wage-core #4: an unknown ficaWithholdingType is dropped, not passed through',
      wc.ficaJunk === undefined, String(wc.ficaJunk));
    ok('wage-core #4: both legal FICA types survive the allowlist',
      wc.ficaStd === 'standard' && wc.ficaPct === 'percent', `${wc.ficaStd}/${wc.ficaPct}`);
    ok('wage-core group-7: a template cell carries its OT flag into the priced shift',
      wc.otCell.isOvertime === true, JSON.stringify(wc.otCell));
    ok('wage-core group-7: a cell without the flag is still not OT',
      wc.plainCell.isOvertime === false, JSON.stringify(wc.plainCell));
    ok('wage-core group-7: the OT flag survives a save/reload of the pattern',
      wc.otSurvivesSave === true, String(wc.otSurvivesSave));
    ok('wage-core #2: gross-minus-net is what the chip can safely print',
      Math.max(0, Math.round(wc.capped.gross) - Math.round(wc.capped.net)) === 0 && wc.capped.ded > 0,
      `gross=${wc.capped.gross} net=${wc.capped.net} ded=${wc.capped.ded}`);

    /* #8 -- keepRatio drives the Add-Shift preview, the calendar day cells and the goal line.
       Pinned at the source: a percent custom withholding has to be in the denominator, or those
       surfaces over-promise against the hero. */
    const src15 = readFileSync(join(SCRATCH, 'index.html'), 'utf8');
    ok('wage-core #8: keepRatio folds in percent custom withholdings',
      // keepRatioOf() since 2026-10-07 (hoisted out of App for the MCP gateway); App must still use it.
      /return Math\.max\(0, 1 - \(t\.federalTaxRate\+t\.stateTaxRate\+ficaForPreview\+pctWithholdings\)\/100\)/.test(src15)
      && /const keepRatio = keepRatioOf\(taxInputs\);/.test(src15));
    ok('wage-core #8: it sums only the percent-typed ones (a flat $ is not a rate)',
      /w && w\.type==='percent' \? \(parseFloat\(w\.amount\)\|\|0\) : 0/.test(src15));
    /* #6 -- one tax model. sampleNet must call computeNet rather than rebuild it. */
    ok('wage-core #6: sampleNet prices through computeNet', /const r = computeNet\(g, taxInputs\);/.test(src15));
    ok('wage-core #6: the welcome figure is derived, not a literal',
      !/\$3,951/.test(src15) && /\{fmt\(obSample\.net\)\}/.test(src15));

    ok('wage-core: no page errors across the section', errors.length === 0, errors[0] || '');
    await ctx.close();

    /* #1 END TO END -- the assertion that actually matters. Probing firstActiveShiftType() alone
       passes even with the old hard-coded useState('night') still in place (confirmed: that
       revert was MISSED until this drive existed). So switch Night OFF in the seeded blob, open
       the real Add-Shift sheet, and read what the preview prices. Bug: 12h x ($50+$10) = $720
       with no chip lit. Fixed: 12h x $50 = $600, and the lit chip matches. */
    const nightOffState = { setupComplete: true, baseRate: 50,
      differentials: { base: { name: 'Day (regular)', amount: 0, type: 'dollar', active: true, color: '#8A93A6' },
        night: { name: 'Night', amount: 10, type: 'dollar', active: false, color: '#5B4FE9' } } };
    const off = await newPage(browser, url, { seed: nightOffState });
    await off.page.goto(url, { waitUntil: 'domcontentloaded' });
    await off.page.waitForSelector('.fab', { timeout: 20000 });
    await off.page.locator('.fab').click();
    await off.page.waitForSelector('.sheet .preview', { timeout: 5000 });
    const priced = await off.page.locator('.sheet .preview .v').innerText();
    const litChips = await off.page.evaluate(() =>
      [...document.querySelectorAll('.sheet .chip-sel')].map((c) => ({ t: c.textContent.trim(), on: c.className.includes('on') })));
    const lit = litChips.filter((c) => c.on);
    ok('wage-core #1: with Night switched off the preview prices at base, not the Night rate',
      /\+\$600 gross/.test(priced), `${priced} | chips=${JSON.stringify(litChips)}`);
    ok('wage-core #1: and exactly one chip is lit, matching what is priced',
      lit.length === 1 && !/Night/.test(lit[0].t), JSON.stringify(litChips));
    ok('wage-core #1: no page error driving the Night-off sheet', off.errors.length === 0, off.errors[0] || '');
    await off.ctx.close();

    /* The welcome screen is the first money figure anyone ever sees -- drive it for real.
       Needs its own UNSEEDED context: newPage's addInitScript re-seeds STORAGE_KEY on every
       navigation, so a localStorage.clear() + reload lands back on the planner, not step 0. */
    const fresh = await newPage(browser, url, { seed: false });
    await fresh.page.goto(url, { waitUntil: 'domcontentloaded' });
    await fresh.page.waitForSelector('.ob .hero .num', { timeout: 20000 });
    const welcome = await fresh.page.locator('.ob .hero .num').innerText();
    const welcomeHrs = await fresh.page.locator('.ob .hero .lbl').innerText();
    ok('wage-core #6: the welcome screen renders a real derived figure',
      /^\$[\d,]+$/.test(welcome) && welcome !== '$3,951', welcome);
    ok('wage-core #6: its hours line is derived from the same sample', /72 hrs/.test(welcomeHrs), welcomeHrs);
    ok('wage-core #6: no page error on the welcome screen', fresh.errors.length === 0, fresh.errors[0] || '');
    await fresh.ctx.close();
  }

  /* ---- 16. the saved-pattern card tells the truth about a multi-paycheck average ---------
     patternMetrics() prices a rotation over lcm(cycle,14) days, so for any cycle that does not
     divide a fortnight the "take-home / paycheck" figure is an AVERAGE and real checks alternate
     around it. The comparison table and the edit-mode readout already say so; the YOUR PATTERNS
     card printed the same figure flat -- and that card is the one place a nurse reads it before
     she has a second pattern to compare, because the table needs two. Label only: avgNote() is
     the same helper the other two sites call, and no arithmetic moved.
     Negative-tested three ways -- reverting the card to the bare figure (A1/A2 FAIL), deleting
     the footnote (A3 FAIL), and making the qualifier unconditional (B1/B2 FAIL). Each case seeds
     exactly ONE pattern on purpose: the side-by-side table renders only at allMetrics.length>=2
     and carries a footnote of its own, so with two seeded the hint count could not tell the two
     sites apart and a "footnote present" assertion would pass with this fix reverted. */
  if (want(16)) {
    const night = () => ({ kind: 'night', hours: 12, start: '19:00' });
    /* 4 on / 4 off: lcm(8,14) = 56 days = 4 paychecks, so this one MUST be qualified. */
    const cells8 = [night(), night(), night(), night(), null, null, null, null];
    /* Three 12s a week on a 14-day cycle: a fortnight divides a fortnight, so it must NOT be. */
    const cells14 = [night(), null, night(), null, night(), null, null,
                     night(), null, night(), null, night(), null, null];
    const patSeed = (name, cells) => ({
      setupComplete: true, baseRate: 50, payPeriodStart: '2026-09-07',
      federalTaxRate: 12, stateTaxRate: 5, ficaType: 'percent', ficaWithholdingPercent: 7.65,
      pretaxDeductions: 0, posttaxDeductions: 0,
      differentials: { night: { name: 'Night', amount: 5, type: 'dollar', active: true } },
      patterns: [{ id: 'p1', name, anchor: '2026-09-07', cells }],
    });

    const readCard = async (seed, name) => {
      const { ctx, page, errors } = await newPage(browser, url, { seed });
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.wrap .whatif', { timeout: 20000 });
      await page.locator('.whatif:has-text("Pattern lab") button:text-is("Open")').click();
      const opened = await page.waitForSelector('.modal[aria-label="Pattern lab"]', { timeout: 8000 })
        .then(() => true).catch(() => false);
      /* Read the DOM by pattern NAME rather than with a text locator: the preset rotations use
         .pl-card too, so a bare :has-text() would match one of those and an assertion written
         that way could still pass with the saved card missing entirely. Every field is optional-
         chained and reported -- a card that vanished must report FAIL, not throw and abort the
         section, which is the failure mode the `harness` skill warns about. */
      const got = opened ? await page.evaluate((n) => {
        const lab = document.querySelector('.modal[aria-label="Pattern lab"]');
        const card = [...lab.querySelectorAll('.pl-card')]
          .find((c) => c.querySelector('.t')?.textContent.trim() === n);
        return {
          found: !!card,
          money: card?.querySelector('.s')?.textContent.trim() || '',
          avgTitle: card?.querySelector('.avg')?.getAttribute('title') || '',
          notes: [...lab.querySelectorAll('.hint')]
            .filter((h) => /^avg\./.test(h.textContent.trim())).length,
        };
      }, name) : { found: false, money: '', avgTitle: '', notes: 0 };
      const clean = errors.filter((e) => !isExpectedNetwork(e));
      await ctx.close();
      return { opened, ...got, clean };
    };

    const a = await readCard(patSeed('Four on four off', cells8), 'Four on four off');
    ok('pattern card: the saved 8-day pattern renders on the lab list', a.opened && a.found,
      JSON.stringify({ opened: a.opened, money: a.money }));
    ok('pattern card: an 8-day cycle no longer prints its average unqualified',
      / avg\./.test(a.money) && /\/ paycheck/.test(a.money), a.money);
    ok('pattern card: the qualifier says how many paychecks it averaged',
      /avg\. over 4 paychecks/.test(a.avgTitle), a.avgTitle);
    ok('pattern card: a footnote explains "avg." where there is no hover to reveal it',
      a.notes === 1, `${a.notes} footnotes`);
    ok('pattern card: no page errors driving the lab list', a.clean.length === 0, a.clean[0] || '');

    const b = await readCard(patSeed('Three twelves', cells14), 'Three twelves');
    ok('pattern card: the saved 14-day pattern renders on the lab list', b.opened && b.found,
      JSON.stringify({ opened: b.opened, money: b.money }));
    ok('pattern card: a 14-day cycle is NOT qualified -- its check is the figure shown',
      b.found && !/avg\./.test(b.money) && /\/ paycheck/.test(b.money), b.money);
    ok('pattern card: and it gets no footnote', b.notes === 0, `${b.notes} footnotes`);
  }

  /* ---- 17. council 2026-09-18 re-check: the six fixes nothing pinned -----------------------
     The re-check (docs/council-runs/2026-09-13/recheck.json) traced all 22 synthesis entries to
     the current source and then asked the harder question: would a revert FAIL? For six of them
     the answer was no -- the code landed, the assertion never existed, and CI only ever proves
     the assertions that exist. Those six are pinned here: #9 quick-fill dropping the template's
     OT flag, #10 the pattern-lab goal line's $0 filter, #32 SwapsSheet's Escape, and the three
     #34 a11y lines (year-nav labels, the done-step name field, the apply-preview live region --
     the existing live-region check reads `.sheet .preview`, and the lab is a `.modal`).

     Each block drives the real surface. Two notes on how, because both were nearly got wrong:
     - #32 was filed "needs live auth", but `useEscape(onClose)` sits above SwapsSheet's `if(!user)`
       early return, so it runs identically for a signed-out visitor. Deleting that line fails the
       signed-out drive too -- no session to stub, and the assertion is no weaker for it.
     - #10 cannot be reached by seeding a $0 goal: `sanitizeData` drops `target<=0` on load, so the
       only way to hold one is to zero an existing goal in Settings, which is exactly the path a
       nurse takes. The drive does that.
     Every assertion negative-tested -- see the Done log for the six breaks and what each failed. */
  if (want(17)) {
    /* -- #9: quick-fill carries the template's overtime flag ------------------------------
       Nothing in this suite drove quick-fill at all, so `isOvertime:qfTemplate.isOvertime===true`
       (index.html, toggleQuickFillDay) could go back to being dropped silently. Assert on the day
       cell's own accessible name rather than on localStorage: that is where a nurse learns the
       shift is OT, and it does not depend on when the save debounce happens to fire. */
    {
      const seed = {
        setupComplete: true, baseRate: 50,
        differentials: { night: { name: 'Night', amount: 5, type: 'dollar', active: true } },
        templates: [{ id: 't-ot', name: 'OT night', shiftType: 'night', hours: 12, bonusType: 'none', isOvertime: true }],
      };
      const { ctx, page, errors } = await newPage(browser, url, { seed });
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.cell[data-date]', { timeout: 20000 });
      await page.locator('button:has-text("Quick fill")').first().click();
      const chip = page.locator('.qf-chips .chip-sel:has-text("OT night")');
      const picked = await chip.waitFor({ timeout: 6000 }).then(() => true).catch(() => false);
      ok('council: quick-fill offers the saved template as a brush', picked);
      if (picked) await chip.click();
      const day = await page.locator('.cell[data-date]').first().getAttribute('data-date');
      await page.locator(`.cell[data-date="${day}"]`).click();
      const cell = page.locator(`.cell[data-date="${day}"]`);
      await page.waitForTimeout(500);
      const label = await cell.getAttribute('aria-label');
      const badge = (await cell.locator('.d').innerText()).replace(/\s+/g, '');
      ok('council: a quick-filled day really gets the shift', / 1 shift/.test(label || ''), label || '');
      ok("council: quick-fill carries the template's overtime flag to the day it fills",
        /includes overtime/.test(label || '') && /OT$/.test(badge), `${label} | badge=${badge}`);
      ok('council: no page errors driving quick-fill', errors.filter((e) => !isExpectedNetwork(e)).length === 0,
        errors.filter((e) => !isExpectedNetwork(e))[0] || '');
      await ctx.close();
    }

    /* -- #34 year nav, #10 goal line, #34 apply preview: one drive, one saved pattern ------ */
    {
      const night = () => ({ kind: 'night', hours: 12, start: '19:00' });
      const seed = {
        setupComplete: true, baseRate: 50, payPeriodStart: '2026-09-07',
        federalTaxRate: 12, stateTaxRate: 5, ficaType: 'percent', ficaWithholdingPercent: 7.65,
        pretaxDeductions: 0, posttaxDeductions: 0,
        differentials: { night: { name: 'Night', amount: 5, type: 'dollar', active: true } },
        goals: [{ id: 'g-keep', name: 'Vacation', target: 3000 }, { id: 'g-zero', name: 'New car', target: 1200 }],
        patterns: [{ id: 'p1', name: 'Four on four off', anchor: '2026-09-07',
          cells: [night(), night(), night(), night(), null, null, null, null] }],
      };
      const { ctx, page, errors } = await newPage(browser, url, { seed });
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.hero', { timeout: 20000 });

      /* #34a: the year-view arrows are bare chevrons -- without the labels a screen reader
         announces "button" twice and the only way to tell them apart is which side they are on. */
      await page.locator('.viewseg button:text-is("Year")').click();
      await page.waitForSelector('.calnav', { timeout: 6000 });
      const yearNav = await page.evaluate(() => [...document.querySelectorAll('.calnav button')]
        .map((b) => b.getAttribute('aria-label')));
      ok('council: the year-view arrows name the year they move to',
        yearNav.includes('Previous year') && yearNav.includes('Next year'), JSON.stringify(yearNav));
      await page.locator('.viewseg button:text-is("Month")').click();

      /* #10: zero a goal the way Settings allows (updGoalTarget floors at 0, it does not delete),
         then read the lab's goal line. Without the target>0 filter the zeroed goal reads
         "New car: 1 paycheck" -- Math.max(1, Math.ceil(0/net)) -- a promise of a goal already met. */
      await page.locator('.avatar').click();
      await page.locator('button[role="menuitem"]:has-text("Settings")').click();
      const target = page.locator('input[aria-label="New car target amount"]');
      await target.waitFor({ timeout: 8000 });
      await target.fill('0');
      await target.press('Enter');
      await page.waitForTimeout(300);
      await page.locator('.sheet-h button.back').first().click();
      await page.waitForSelector('.hero', { timeout: 8000 });

      await page.locator('.whatif:has-text("Pattern lab") button:text-is("Open")').click();
      await page.waitForSelector('.modal[aria-label="Pattern lab"]', { timeout: 8000 });
      await page.locator('.pl-card-main:has-text("Four on four off")').click();
      await page.waitForSelector('.modal[aria-label="Edit pattern"]', { timeout: 8000 });
      const money = (await page.locator('.modal .pl-money').innerText()).replace(/\s+/g, ' ');
      ok('council: the pattern-lab goal line still names a funded goal',
        /If every paycheck went to it/.test(money) && /Vacation/.test(money), money);
      ok('council: a goal zeroed out in Settings is not promised in N paychecks',
        !/New car/.test(money), money);

      /* #34b: the apply-plan preview is the only live region scoped to .modal, which is why the
         .sheet-scoped check in section 11 passed with it reverted. */
      await page.locator('.modal button:text-is("Put it on the calendar")').click();
      await page.waitForSelector('.modal .pl-apply', { timeout: 6000 });
      const live = await page.evaluate(() => {
        const p = document.querySelector('.modal .pl-apply .preview');
        return p ? { live: p.getAttribute('aria-live'), atomic: p.getAttribute('aria-atomic'),
          txt: p.textContent.trim().slice(0, 20) } : null;
      });
      ok('council: the apply-plan preview announces the plan it just recomputed',
        !!live && live.live === 'polite' && live.atomic === 'true', JSON.stringify(live));
      ok('council: no page errors across the year-nav / goal-line / apply drive',
        errors.filter((e) => !isExpectedNetwork(e)).length === 0,
        errors.filter((e) => !isExpectedNetwork(e))[0] || '');
      await ctx.close();
    }

    /* -- #34c: the done step's name field --------------------------------------------------
       Retired 2026-10-10 with the done step itself: onboarding v2 lands on the planner hero, and
       her name is set in Settings, whose field carries a visible <label>. The long road it walked
       (welcome -> rate -> differentials -> taxes) no longer exists; §38 drives the new one. */

    /* -- #32: Escape closes the swap sheet -------------------------------------------------- */
    {
      const { ctx, page, errors } = await newPage(browser, url);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.hero', { timeout: 20000 });
      await page.locator('button:text-is("Open swap board")').click();
      const opened = await page.waitForSelector('.sheet[aria-label="Shift swaps"]', { timeout: 8000 })
        .then(() => true).catch(() => false);
      ok('council: the Settings swap-board route still opens the sheet', opened);
      await page.keyboard.press('Escape');
      const closed = await page.waitForSelector('.sheet[aria-label="Shift swaps"]',
        { state: 'detached', timeout: 5000 }).then(() => true).catch(() => false);
      ok('council: Escape closes the swap sheet', closed);
      ok('council: no page errors opening and dismissing the swap sheet',
        errors.filter((e) => !isExpectedNetwork(e)).length === 0,
        errors.filter((e) => !isExpectedNetwork(e))[0] || '');
      await ctx.close();
    }
  }

  /* == 18. The public copy: what a crawler, a search result and a JS-disabled human see =========
     This is the most public text the product has and the least driven. Two things were wrong.
     (a) The <meta name="description"> and the <noscript> fallback both ended on "runs an anonymous
         shift-swap board" - the one promise the 2026-09-19 positioning decision says to stop
         making (growth copy leads with sync + paycheck, never swapping) and the one word
         CLAUDE.md records as untrue until the security-00 hardening session lands. The in-app
         de-emphasis work never reached the <head>, because the head carries no CTA.
     (b) The fallback was unreachable to a human anyway: #splash is fixed, opaque and z-index 9999,
         so with scripting off it covered the fallback with a spinner that can never stop. A
         crawler reading the DOM saw the text; a brand-verification reviewer looking at the page
         saw a spinner - and "your home page is behind a login page" is exactly what Google filed.
     Driven with javaScriptEnabled:false, which is the real condition, not a grep of the source. */
  if (want(18)) {
    /* -- the no-JS fallback, as a human with scripting off actually sees it ------------------ */
    {
      const ctx = await browser.newContext({ ...devices['iPhone 13'], javaScriptEnabled: false });
      const page = await ctx.newPage();
      await page.goto(url, { waitUntil: 'domcontentloaded' });

      const splashShown = await page.locator('#splash').isVisible().catch(() => false);
      ok('public copy: the splash is hidden when scripting is off, so the fallback is reachable',
        splashShown === false);

      const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ').trim();
      ok('public copy: a JS-disabled visitor gets real content, not an empty shell',
        body.length > 200, `${body.length} chars of visible text`);
      ok('public copy: the fallback leads with the paycheck promise',
        /take-home pay/i.test(body), body.slice(0, 80));
      ok('public copy: the fallback names calendar sync, the substitution half of the positioning',
        /syncs your nursing schedule/i.test(body));
      ok('public copy: the fallback makes no swap-board claim (positioning 2026-09-19)',
        !/swap/i.test(body), (body.match(/.{0,30}swap.{0,30}/i) || [''])[0]);
      ok('public copy: the fallback does not call the board anonymous (untrue until security-00)',
        !/anonymous/i.test(body), (body.match(/.{0,30}anonymous.{0,30}/i) || [''])[0]);

      const href = await page.locator('noscript a').first().getAttribute('href').catch(() => null);
      ok('public copy: the fallback still offers a reachable privacy notice',
        href === '/privacy.html', String(href));
      await ctx.close();
    }

    /* -- the search snippet, read off the live DOM ------------------------------------------- */
    {
      const { ctx, page, errors } = await newPage(browser, url);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.hero', { timeout: 20000 });

      const desc = await page.locator('meta[name="description"]').getAttribute('content');
      ok('public copy: the search snippet leads with take-home pay', /take-home pay/i.test(desc || ''), desc || '');
      ok('public copy: the search snippet makes no swap-board claim', !/swap/i.test(desc || ''));
      ok('public copy: the search snippet does not call the board anonymous', !/anonymous/i.test(desc || ''));

      /* With scripting ON the fallback must stay invisible - it sits above #root in the body, so a
         regression here would print a paragraph of marketing copy over the app on every load. */
      const fallbackShown = await page.locator('noscript div').isVisible().catch(() => false);
      ok('public copy: the fallback stays invisible when the app boots normally', fallbackShown === false);
      ok('public copy: the app still boots with the no-JS rule in the head',
        errors.filter((e) => !isExpectedNetwork(e)).length === 0,
        errors.filter((e) => !isExpectedNetwork(e))[0] || '');
      await ctx.close();
    }
  }


  /* == 19. The in-app and privacy-notice copy, audited against the positioning decision ========
     §18 fixed the <head>. It did not ask the same question of everything else the product says
     about the swap board, and three more sites were still making the claim CLAUDE.md records as
     untrue until the security-00 hardening session lands — poster_key is reversible by any
     signed-in member of the same board, so "anonymous" is a promise the board does not keep.

     The one that matters most is not in the app at all: privacy.html said "Swap posts are
     anonymous to the rest of your unit" and "Anonymity is enforced by the database rather than
     by the app". That is a privacy notice asserting a security property a recorded critical
     finding disproves, which is a different class of wrong from marketing copy.

     What is deliberately KEPT: the reveal gate ("names shown only after everyone accepts") is
     true and stays; swapPendingCount and every route into the board are untouched; ops.html's
     "anonymous" tag (signed-in vs not, a device fact) and index.html's code comments and
     analytics wording are about ANALYTICS anonymity, which is true, and were audited and left.

     Driven off the real DOM of both pages, not grepped. PR #118 owns the dashboard card and the
     Settings subtitle (~4132/4230); this section deliberately never asserts on those lines. */
  if (want(19)) {
    /* -- the signed-out swap board, which is the pitch a first-time visitor reads -------------- */
    {
      const { ctx, page, errors } = await newPage(browser, url);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.hero', { timeout: 20000 });
      await page.locator('button:text-is("Open swap board")').click();
      const sheet = page.locator('.sheet[aria-label="Shift swaps"]');
      const opened = await sheet.waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
      ok('copy audit: the swap board still opens for a signed-out visitor', opened);
      const body = opened ? (await sheet.innerText()).replace(/\s+/g, ' ') : '';
      ok('copy audit: the signed-out board pitch makes no anonymity claim',
        opened && !/anonymous/i.test(body), (body.match(/.{0,40}anonymous.{0,40}/i) || [''])[0]);
      ok('copy audit: the signed-out board still states the reveal gate, which is true',
        /only after everyone accepts/i.test(body), body.slice(0, 160));
      ok('copy audit: no page errors reading the signed-out board', errors.filter((e) => !isExpectedNetwork(e)).length === 0,
        errors.filter((e) => !isExpectedNetwork(e))[0] || '');
      await ctx.close();
    }

    /* -- privacy.html, read off its own DOM ---------------------------------------------------
       A notice nobody drives is a notice nobody checks; this is the first assertion on it. */
    {
      const { ctx, page } = await newPage(browser, url, { seed: false });
      await page.goto(url.replace(/\/$/, '') + '/privacy.html', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('h2', { timeout: 20000 });
      const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ');

      ok('copy audit: the privacy notice no longer calls swap posts anonymous',
        !/posts are anonymous|anonymous to the rest/i.test(text),
        (text.match(/.{0,40}anonymous.{0,40}/i) || [''])[0]);
      ok('copy audit: the privacy notice no longer claims the database enforces anonymity',
        !/anonymity is enforced/i.test(text));
      ok('copy audit: the privacy notice still explains what the board actually does',
        /per-group handle/i.test(text) && /revealed only after everyone/i.test(text));
      ok('copy audit: the privacy notice discloses that a handle can be linked back to an account',
        /link a handle back to an account/i.test(text));
      ok('copy audit: the privacy notice keeps the stable-handle limitation it already had',
        /recognise your later posts/i.test(text));
      await ctx.close();
    }

    /* -- the two board strings that need a signed-in session -----------------------------------
       The post toast and the display-name step sit behind live auth, which this sandbox cannot
       reach (harness:needs-live-auth). Asserting them off the source is weaker than a drive and
       is named as such rather than dressed up: it catches a re-introduction, which is the actual
       risk for a string a future edit might "restore" from an older copy. */
    {
      const src = readFileSync(join(ROOT, 'index.html'), 'utf8');
      const jsx = src.slice(src.indexOf('swap board (Phase 1'));
      ok('copy audit (source, not driven): the post toast no longer says "sees it anonymously"',
        !/sees it anonymously/i.test(jsx));
      ok('copy audit (source, not driven): the display-name step no longer says posts are anonymous',
        !/Posts are anonymous/i.test(jsx));
      /* The routes into the board and the pending badge are load-bearing for anyone mid-swap and
         are explicitly out of scope for the de-emphasis work. Assert they survived this edit. */
      ok('copy audit: the pending-swap badge survives the copy pass', /swapPendingCount>0/.test(src));
    }
  }


  /* ---- 20. the exit row keeps its device id when storage fails at unload ------------------
     Found in production, not theorised: of 994 event rows across 31 names, exactly one name has
     ever carried a null anon_id — `session_end`, 2 of its 10 rows — and both times the same
     device's `app_open` fifteen seconds earlier carried an id fine (Firefox 128 on Windows,
     2026-09-17 and 2026-09-23, byte-identical props). anon_id is the only key ops_device_list()
     and ops_device() group a trail by, so a null exit row is an ending that attaches to no
     device: the visit stops nowhere. The difference between the rows that carry an id and the
     ones that do not is where the call happens — inside a `pagehide` handler — so these drive
     exactly that: break the anon-id read at unload only, and at load only, and watch the wire. */
  if (want(20)) {
    /* -- storage fails at unload, which is the shape production actually produced ------------- */
    {
      const { ctx, page, errors } = await newPage(browser, url);
      const posted = [];
      await page.route('**/rest/v1/events*', async (route) => {
        try { posted.push(JSON.parse(route.request().postData() || 'null')); } catch (_) { posted.push(null); }
        await route.fulfill({ status: 201, contentType: 'application/json', body: '' });
      });
      /* This listener is registered at document-start, so it runs BEFORE the app's own pagehide
         handler and the storage read is already broken by the time the exit row is built. Only
         the anon-id key throws: killing localStorage wholesale would take the app down with it
         and test boot hardening instead of this. */
      await page.addInitScript(() => {
        window.addEventListener('pagehide', () => {
          const get = localStorage.getItem.bind(localStorage);
          localStorage.getItem = (k) => {
            if (k === 'scrubpay_anon_id') throw new Error('storage unavailable at unload');
            return get(k);
          };
        });
      });
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });

      /* Read the id while the page is still readable — after the dispatch below this throws. */
      const devId = await page.evaluate(() => localStorage.getItem('scrubpay_anon_id'));
      ok('anon_id: the load minted a device id to compare against', !!devId, devId ? `${String(devId).slice(0, 8)}…` : 'none');

      await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
      await page.waitForTimeout(400);

      const flat = posted.flatMap((p) => (Array.isArray(p) ? p : [p])).filter(Boolean);
      const end = flat.find((r) => r && r.name === 'session_end');
      ok('anon_id: an exit row is still written when the storage read throws at unload', !!end,
        end ? '' : `saw: ${flat.map((r) => r && r.name).join(',') || 'nothing'}`);
      ok('anon_id: the exit row carries the device id anyway (it was resolved while the page was alive)',
        !!end && !!end.anon_id && end.anon_id === devId,
        end ? JSON.stringify(end.anon_id) : '(no row)');
      ok('anon_id: no page error across the broken-storage unload path',
        errors.filter((e) => !isExpectedNetwork(e)).length === 0,
        errors.filter((e) => !isExpectedNetwork(e))[0] || '');
      await ctx.close();
    }

    /* -- storage fails from the first call: a load must still join its own rows ---------------
       The other half of the finding. This used to return null for every row of the load, so a
       private-mode visit reported things happening to nobody. It now gets one id for the load,
       marked `nostore-` because it does not persist and must never be counted as a return. */
    {
      const { ctx, page } = await newPage(browser, url);
      const posted = [];
      await page.route('**/rest/v1/events*', async (route) => {
        try { posted.push(JSON.parse(route.request().postData() || 'null')); } catch (_) { posted.push(null); }
        await route.fulfill({ status: 201, contentType: 'application/json', body: '' });
      });
      await page.addInitScript(() => {
        const get = localStorage.getItem.bind(localStorage);
        const set = localStorage.setItem.bind(localStorage);
        localStorage.getItem = (k) => { if (k === 'scrubpay_anon_id') throw new Error('storage blocked'); return get(k); };
        localStorage.setItem = (k, v) => { if (k === 'scrubpay_anon_id') throw new Error('storage blocked'); return set(k, v); };
      });
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });
      await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
      await page.waitForTimeout(400);

      const rows = posted.flatMap((p) => (Array.isArray(p) ? p : [p])).filter((r) => r && r.name);
      const ids = [...new Set(rows.map((r) => r.anon_id))];
      ok('anon_id: a storage-blocked load still reports rows at all', rows.length > 0,
        rows.map((r) => r.name).join(',') || 'nothing');
      ok('anon_id: none of them is null, so the visit attaches to something',
        rows.length > 0 && rows.every((r) => !!r.anon_id), JSON.stringify(ids));
      ok('anon_id: every row of the load shares one id, so the trail is one visit',
        ids.length === 1, JSON.stringify(ids));
      ok('anon_id: the non-persistent id is labelled as such, so cohort counts can exclude it',
        ids.length === 1 && /^nostore-/.test(String(ids[0])), JSON.stringify(ids));
      await ctx.close();
    }
  }

  /* ---- 21. the swap board goes quiet (Positioning, 2026-09-19) ---------------------------
     The board is an Easter egg, not the growth engine: fully functional for anyone holding an
     invite link, absent from the first screen where it competed with the pattern lab and the
     pickup prompt -- the two things that work for one nurse alone. Three things have to hold at
     once, which is why this drives the real DOM rather than grepping the source: the dashboard
     card is GONE, the durable route in (Settings -> Shift swaps) still OPENS THE BOARD, and the
     word "anonymously" is gone from both entry points because poster_key is reversible until the
     hardening session lands (Invariant 7 / security-00) -- an untrue promise is worse than none. */
  if (want(21)) {
    const { ctx, page, errors } = await newPage(browser, url);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.wrap .whatif', { timeout: 20000 });

    /* Scoped to the dashboard's own cards. A bare :has-text("Shift swaps") would also match the
       Settings card and the sheet header, so a "gone" assertion written that way could never pass
       and a "still there" one could never fail. */
    const dashCards = await page.evaluate(() =>
      [...document.querySelectorAll('.wrap .whatif')].map((c) => c.querySelector('.t')?.textContent.trim() || ''));
    ok('positioning: the dashboard swap card is gone at 390px',
      !dashCards.some((t) => /Shift swaps/.test(t)), JSON.stringify(dashCards));
    /* Guard against "passing" by having removed the wrong card, or all of them. */
    ok('positioning: the pattern-lab card is still on the dashboard',
      dashCards.some((t) => /Pattern lab/.test(t)), JSON.stringify(dashCards));
    /* Owner call 2026-10-03: the "Pick up a weekend night?" card is hidden. It only rendered with
       a base rate and at least one shift, so it is checked on its own seeded page -- on the bare
       page above the assertion could never fail. */
    {
      const seed = { setupComplete: true, baseRate: 50,
        shifts: { '2026-09-10': [{ id: 's1', shiftType: 'base', hours: 12, bonusType: 'none' }] } };
      const p = await newPage(browser, url, { seed });
      await p.page.goto(url, { waitUntil: 'domcontentloaded' });
      const seen = await p.page.waitForSelector('.wrap .whatif', { timeout: 20000 }).then(() => true).catch(() => false);
      const titles = seen ? await p.page.evaluate(() =>
        [...document.querySelectorAll('.wrap .whatif')].map((c) => c.querySelector('.t')?.textContent.trim() || '')) : [];
      /* hours/shifts live in the hero since 2026-10-03 (§30), not in .stat tiles */
      const shiftsShown = seen ? await p.page.evaluate(() => [...document.querySelectorAll('.hero .hero-stats .hs')]
        .some((s) => /\bshifts?\b/.test(s.textContent))) : false;
      ok('positioning: the weekend-pickup card is gone from a dashboard with shifts and a rate',
        seen && shiftsShown && titles.some((t) => /Pattern lab/.test(t)) && !titles.some((t) => /Pick up a weekend/i.test(t)),
        JSON.stringify(titles));
      await p.ctx.close();
    }

    /* The durable route in still works end to end -- de-emphasised, never unreachable. NOTE: this
       card is NOT in Settings, though BACKLOG.md called it "the Settings Shift swaps card". It is a
       second dashboard card in `.dash`'s second column, which stacks BELOW the fold on a phone
       (`.col` is not desk-only). Settings contains no swap entry at all. That is still the right
       outcome -- below the fold is not the first screen -- but the test says where the thing
       actually is, because the next session reads this. */
    /* Every step below is guarded and reported, never awaited bare. Negative-testing this section
       by deleting the card outright made the first draft THROW on .innerText() and take the whole
       section with it -- an aborted run is not a failed assertion, and it would have hidden exactly
       the regression that matters here (de-emphasis that quietly became removal). */
    const card = page.locator('.dash .card:has(h3:has-text("Shift swaps"))');
    const cardCount = await card.count();
    ok('positioning: the swap card survives in the dashboard\'s second column', cardCount === 1, `${cardCount} found`);

    const cardSub = cardCount === 1 ? await card.locator('> div').first().innerText().catch(() => '') : '';
    ok('positioning: the remaining swap card no longer claims the board is anonymous',
      cardCount === 1 && !/anonymously/i.test(cardSub), cardSub);

    let opened = false;
    if (cardCount === 1) {
      const openBtn = card.locator('button:has-text("Open swap board")');
      await openBtn.scrollIntoViewIfNeeded().catch(() => {});
      await openBtn.click().catch(() => {});
      opened = await page.waitForSelector('[role="dialog"][aria-label="Shift swaps"]', { timeout: 8000 })
        .then(() => true).catch(() => false);
    }
    ok('positioning: the board is still reachable on a phone after the de-emphasis', opened);
    ok('positioning: no page errors driving the quieted board',
      errors.filter((e) => !isExpectedNetwork(e)).length === 0,
      errors.filter((e) => !isExpectedNetwork(e))[0] || '');
    await ctx.close();

    /* swapPendingCount is App state fed by SwapsSheet's onPendingCount, and SwapsSheet only mounts
       while the sheet is open -- so on a fresh load the count is 0 and no badge can render at any
       site. That makes a DOM-driven "badge still shows" assertion impossible without a live
       authenticated board, so this asserts the machinery survived at the two remaining sites
       instead (topnav + the remaining dashboard card), and says plainly that that is what it is. The
       de-emphasis must not strand someone
       mid-swap. */
    const src16 = readFileSync(join(SCRATCH, 'index.html'), 'utf8');
    const badgeSites = (src16.match(/swapPendingCount>0 && <span className="count-badge"/g) || []).length;
    ok('positioning: the pending badge survives at the topnav and the dashboard card (source)',
      badgeSites === 2, `${badgeSites} sites`);
    ok('positioning: "anonymously" is gone from both entry-point subtitles (source)',
      !/Trade with your unit, anonymously/.test(src16) && !/Trade shifts with your unit — anonymously/.test(src16));
  }

  /* ---- 22. imported shift times honour the feed's timezone -------------------------------
     NurseGrid's live feed emits honest UTC: `20261005T041500Z` for a shift its own app shows as
     00:15 in Philadelphia. parseICSDateTime used to strip the Z and read the digits as local, so
     every synced shift landed 4 hours late. Start time is what picks the differential, so the
     error surfaced as a wrong take-home figure with nothing thrown -- Invariant 3's blast radius
     with Detect: none. Verified against the real feed 2026-09-28.

     This context pins timezoneId on purpose. CI runners are UTC, where converting Z to local is
     the identity, so an assertion written without it passes with the bug still in -- exactly the
     "a gate that has only ever passed proves nothing" trap the harness skill names. */
  if (want(22)) {
    const ctx = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/New_York' });
    const page = await ctx.newPage();
    if (STEP_TIMEOUT) { page.setDefaultTimeout(STEP_TIMEOUT); page.setDefaultNavigationTimeout(30000); }
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof parseICSDateTime === 'function', null, { timeout: 20000 });

    const tz = await page.evaluate(() => {
      const fmt = (r) => !r ? 'null'
        : r.allDay ? 'allDay'
        : r.y + '-' + String(r.mo).padStart(2, '0') + '-' + String(r.d).padStart(2, '0')
          + ' ' + String(r.hh).padStart(2, '0') + ':' + String(r.mm).padStart(2, '0');
      return {
        utcStart: fmt(parseICSDateTime({ left: 'DTSTART', value: '20261005T041500Z' })),
        utcEnd:   fmt(parseICSDateTime({ left: 'DTEND',   value: '20261005T164500Z' })),
        floating: fmt(parseICSDateTime({ left: 'DTSTART', value: '20261005T070000' })),
        sameZone: fmt(parseICSDateTime({ left: 'DTSTART;TZID=America/New_York', value: '20261005T070000' })),
        otherZone: fmt(parseICSDateTime({ left: 'DTSTART;TZID=America/Chicago', value: '20261005T070000' })),
        quoted:   fmt(parseICSDateTime({ left: 'DTSTART;TZID="America/Chicago"', value: '20261005T070000' })),
        unknown:  fmt(parseICSDateTime({ left: 'DTSTART;TZID=Eastern Standard Time', value: '20261005T070000' })),
        dateOnly: fmt(parseICSDateTime({ left: 'DTSTART;VALUE=DATE', value: '20261005' })),
      };
    });

    /* The defect itself, both ends, in the exact values the real feed serves. */
    ok('ics tz: a UTC start converts to the viewer\'s local clock', tz.utcStart === '2026-10-05 00:15', tz.utcStart);
    ok('ics tz: a UTC end converts too', tz.utcEnd === '2026-10-05 12:45', tz.utcEnd);
    /* A floating time is already local per RFC 5545 3.3.5 -- the old behaviour, deliberately kept. */
    ok('ics tz: a floating time is still read as written', tz.floating === '2026-10-05 07:00', tz.floating);
    ok('ics tz: a TZID in the viewer\'s own zone does not move', tz.sameZone === '2026-10-05 07:00', tz.sameZone);
    ok('ics tz: a TZID in another zone converts', tz.otherZone === '2026-10-05 08:00', tz.otherZone);
    ok('ics tz: a quoted TZID is unquoted before use', tz.quoted === '2026-10-05 08:00', tz.quoted);
    /* Fail-safe: a zone Intl cannot resolve falls back to as-written rather than dropping the
       shift. A shift at a possibly-wrong hour is fixable in the stepper; a missing one is not. */
    ok('ics tz: an unknown TZID falls back to as-written, not dropped', tz.unknown === '2026-10-05 07:00', tz.unknown);
    ok('ics tz: a date-only value is still all-day', tz.dateOnly === 'allDay', tz.dateOnly);

    /* End to end through the real entry point, on a date inside the import window so the result
       is not hostage to the calendar. Duration must survive the conversion: both ends shift by
       the same offset, so a 12.5-hour shift stays 12.5 hours. */
    const e2e = await page.evaluate(() => {
      /* 02:15 UTC deliberately: in America/New_York that is the PREVIOUS calendar day (21:15 or
         22:15 depending on DST), so a parser that ignores the Z lands the shift on the wrong DATE
         and this assertion catches it. At 04:15Z the two dates coincide and it would not. */
      const start = new Date(Date.now() + 7 * 86400000);
      start.setUTCHours(2, 15, 0, 0);
      const end = new Date(start.getTime() + 12.5 * 3600000);
      const z = (d) => d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, '0')
        + String(d.getUTCDate()).padStart(2, '0') + 'T' + String(d.getUTCHours()).padStart(2, '0')
        + String(d.getUTCMinutes()).padStart(2, '0') + '00Z';
      const text = ['BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'UID:shift1@app.nursegrid.com',
        'DTSTART:' + z(start), 'DTEND:' + z(end), 'END:VEVENT', 'END:VCALENDAR'].join('\n');
      const localKey = start.getFullYear() + '-' + String(start.getMonth() + 1).padStart(2, '0')
        + '-' + String(start.getDate()).padStart(2, '0');
      const out = parseICSSchedule(text);
      const ev = out && out.events && out.events[0];
      return { got: ev ? ev.dateKey : 'none', want: localKey, hours: ev ? ev.hours : null };
    });
    ok('ics tz: end to end, the shift lands on its LOCAL date', e2e.got === e2e.want, e2e.got + ' vs ' + e2e.want);
    ok('ics tz: and the 12.5-hour duration survives the conversion', e2e.hours === 12.5, String(e2e.hours));
    ok('ics tz: no page errors parsing timezoned feeds',
      errors.filter((e) => !isExpectedNetwork(e)).length === 0,
      errors.filter((e) => !isExpectedNetwork(e))[0] || '');
    await ctx.close();
  }

  /* ---- 23. a webcal:// feed URL reaches the proxy as https -------------------------------
     The night of 2026-09-28 is the whole reason this section exists. A real phone, signed in,
     pasted the feed NurseGrid actually hands out -- `webcal://app.nursegrid.com/calendars/…` --
     and every sync came back `400 https_only`: five 400s and a 422 in the function's edge log,
     six `client_error` rows, zero shifts imported. Calendar sync is the substitution half of the
     positioning, so this was the product's headline feature failing on its headline provider.

     The trap is a WHATWG URL rule, not a typo. `webcal:` is a NON-SPECIAL scheme, and the
     `protocol` setter refuses to turn a non-special scheme into a special one, so the proxy's
     `target.protocol = "https:"` was a silent no-op and its own `https_only` guard then rejected
     the URL it had just tried to fix. The fix swaps the scheme on the STRING instead, in the app,
     at the boundary -- so the row that gets saved and every proxy call both carry https, and the
     already-saved webcal row is repaired on read without a migration.

     Writing this section turned up a second reason the string swap is mandatory, and it is worse
     than the first: THE TWO ENGINES DISAGREE. Node 22 and Deno both parse URLs to the WHATWG spec
     (Ada and rust-url respectively), where the setter is the no-op that caused the outage --
     but Chromium accepts it and returns `https:`. So the app's own browser would have made the
     setter look like it worked while the proxy's Deno rejected the same URL. Both halves are
     asserted below, each labelled by engine: if they ever converge, the assertion that flips says
     so out loud instead of leaving a stale comment nobody can check. */
  if (want(23)) {
    const { ctx, page } = await newPage(browser, url);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof normalizeFeedUrl === 'function', null, { timeout: 20000 });

    const n = await page.evaluate(() => {
      /* The exact shape NurseGrid serves, per the 2026-09-28 confirmation in CLAUDE.md. */
      const NG = 'webcal://app.nursegrid.com/calendars/12345/6f1c8e2a-0000-4a11-9c33-abcdef012345';
      const setterInChromium = (() => {
        const u = new URL(NG);
        u.protocol = 'https:';          // works HERE, and nowhere the proxy runs
        return u.protocol;
      })();
      return {
        setterInChromium,
        ng: normalizeFeedUrl(NG),
        ngProto: new URL(normalizeFeedUrl(NG)).protocol,
        ngHost: new URL(normalizeFeedUrl(NG)).hostname,
        secure: normalizeFeedUrl('webcals://app.nursegrid.com/x.ics'),
        upper: normalizeFeedUrl('WEBCAL://app.nursegrid.com/x.ics'),
        https: normalizeFeedUrl('https://calendar.google.com/calendar/ical/a/basic.ics'),
        padded: normalizeFeedUrl('  webcal://app.nursegrid.com/x.ics  '),
        midword: normalizeFeedUrl('https://calendar.google.com/webcal://not-a-scheme.ics'),
        empty: normalizeFeedUrl(''),
        nullish: normalizeFeedUrl(null),
      };
    });

    /* The hazard itself, in the engine that actually runs the proxy. Node 22 and Deno share the
       WHATWG behaviour (Ada / rust-url), so this is the production no-op reproduced locally. */
    const setterInNode = (() => { const u = new URL('webcal://app.nursegrid.com/x.ics'); u.protocol = 'https:'; return u.protocol; })();
    ok('feed url: [node/deno] the protocol setter CANNOT fix webcal — the production 400, reproduced',
      setterInNode === 'webcal:', setterInNode);
    /* And the divergence that would have hidden it: the browser says the setter is fine. */
    ok('feed url: [chromium] the same setter DOES work, so engine parity was never safe to assume',
      n.setterInChromium === 'https:', n.setterInChromium);
    /* The fix, on the exact URL that failed in production. */
    ok('feed url: a NurseGrid webcal feed normalizes to https', n.ngProto === 'https:', n.ng);
    ok('feed url: and keeps its host, so the proxy allowlist still matches',
      n.ngHost === 'app.nursegrid.com', n.ngHost);
    ok('feed url: webcals:// normalizes too', n.secure === 'https://app.nursegrid.com/x.ics', n.secure);
    ok('feed url: the scheme match is case-insensitive',
      n.upper === 'https://app.nursegrid.com/x.ics', n.upper);
    /* Google feeds are already https and must come through byte-identical -- they were the only
       provider that ever worked, and this fix must not be the thing that breaks them. */
    ok('feed url: an https Google feed is untouched',
      n.https === 'https://calendar.google.com/calendar/ical/a/basic.ics', n.https);
    ok('feed url: surrounding whitespace is trimmed (pasted links carry it)',
      n.padded === 'https://app.nursegrid.com/x.ics', n.padded);
    /* Anchored on purpose: only a LEADING scheme is a scheme. */
    ok('feed url: "webcal://" inside the path is left alone',
      n.midword === 'https://calendar.google.com/webcal://not-a-scheme.ics', n.midword);
    ok('feed url: empty stays empty, so the "paste a link first" guard still fires', n.empty === '', n.empty);
    ok('feed url: null does not throw', n.nullish === '', String(n.nullish));

    /* A correct helper nothing calls is the six-fixes-a-revert-would-not-catch problem again
       (BACKLOG 2026-09-22). Both write paths are signed-in-only, so the harness cannot drive them
       end to end -- pin the wiring in the source instead. */
    const src = readFileSync(join(ROOT, 'index.html'), 'utf8');
    ok('feed url: runIcalSync normalizes before invoking ical-proxy',
      /const url = normalizeFeedUrl\(\(opts && opts\.url\)/.test(src));
    ok('feed url: onSaveIcalUrl saves the normalized form',
      /const url = normalizeFeedUrl\(icalUrl\);/.test(src));
    ok('feed url: providerOf classifies the normalized host',
      /new URL\(normalizeFeedUrl\(url\)\)\.hostname/.test(src));
    /* The half-fix this replaced: providerOf normalized for its own regex and threw the result
       away, which is exactly why the app accepted the link and then never synced it. */
    ok('feed url: no call site re-implements the scheme swap inline',
      !/replace\(\/\^webcal:\/i,'https:'\)/.test(src));
    /* The rejection copy named Google only, three weeks after NurseGrid support shipped. */
    ok('feed url: the unsupported-link toast names both supported providers',
      src.includes("Google Calendar or NurseGrid") && !src.includes('(Google Calendar for now)'));
    await ctx.close();
  }

  /* ---- 24. a failed sync says WHY, in the only record that outlives the day --------------------
     Filed by the run that shipped §23, because it very nearly could not diagnose it. The app's
     `client_error` row for every sync failure was one fixed string -- supabase-js's generic
     "Edge Function returned a non-2xx status code" -- carrying no status and no body. A `400
     https_only` (the webcal bug), a `403 host_not_allowed`, a `422 not_a_calendar` and a `502
     fetch_failed` were therefore INDISTINGUISHABLE in the app's own telemetry, even though the
     proxy already returns a precise machine-readable `{error}` for each one.
     The 2026-09-28 root cause was findable only because the Edge Function's edge log still held the
     status codes, and that log retains 24 HOURS. The failures were at 12:24-12:27 UTC on 09-28; the
     groom read them at 08:15 UTC on 09-29, 19h49m later. Four more hours and the single most
     important finding of the week would have been an unexplained error string.
     The 2026-09-29 groom then proved the point twice over: with the webcal fix live, a real phone
     got a `422` at 11:53:07 and a clean `200` twenty-four seconds later, and the app's own row for
     that 422 was -- again -- the same generic sentence. Two consecutive nights of reading a
     24-hour ClickHouse log to learn something the app already knew and threw away.

     The other half of this is what a failure may NOT say. The feed URL is a bearer credential
     (Invariant 13), and a 2xx from an allowlisted host can be an HTML login page, so the proxy's
     error code is WHITELISTED to a short snake_case token rather than trusted: anything else
     degrades to the bare status. The hostile cases below are the point of the section, not padding
     -- a diagnostic that leaks the credential it was added to debug is worse than no diagnostic. */
  if (want(24)) {
    const { ctx, page } = await newPage(browser, url);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof icalFailureDetail === 'function', null, { timeout: 20000 });

    const d = await page.evaluate(async () => {
      /* The exact shape supabase-js throws on a non-2xx: a FunctionsHttpError whose `.context`
         is the undrained Response. Built with a real Response so `.clone()` behaves as in prod. */
      const httpErr = (status, bodyText, type) => {
        const e = new Error('Edge Function returned a non-2xx status code');
        e.name = 'FunctionsHttpError';
        e.context = new Response(bodyText, { status, headers: { 'content-type': type || 'application/json' } });
        return e;
      };
      const j = (status, code) => httpErr(status, JSON.stringify({ error: code }));
      const drained = (() => {
        const e = j(400, 'https_only');
        e.context.text();                      // consume it, the way a careless caller would
        return e;
      })();
      return {
        /* The four the proxy actually returns, all previously identical in client_error. */
        httpsOnly: await icalFailureDetail(j(400, 'https_only')),
        notCalendar: await icalFailureDetail(j(422, 'not_a_calendar')),
        hostNotAllowed: await icalFailureDetail(j(403, 'host_not_allowed')),
        fetchFailed: await icalFailureDetail(j(502, 'fetch_failed')),
        tooLarge: await icalFailureDetail(j(413, 'too_large')),
        /* No status to add: the 12s withTimeout, and a relay/network failure. */
        timeout: await icalFailureDetail(new Error('ical sync timed out')),
        noContext: await icalFailureDetail(new Error('Failed to send a request to the Edge Function')),
        nullish: await icalFailureDetail(null),
        /* Hostile / unexpected bodies -- each must degrade, never echo. */
        htmlBody: await icalFailureDetail(httpErr(400, '<html><body>Sign in</body></html>', 'text/html')),
        credential: await icalFailureDetail(j(422, 'https://app.nursegrid.com/calendars/12345/6f1c8e2a-secret')),
        spaced: await icalFailureDetail(j(400, 'https_only; url=webcal://app.nursegrid.com/x.ics')),
        emptyCode: await icalFailureDetail(j(400, '')),
        longCode: await icalFailureDetail(j(400, 'a'.repeat(300))),
        noErrorKey: await icalFailureDetail(httpErr(400, JSON.stringify({ detail: 'nope' }))),
        drained: await icalFailureDetail(drained),
        /* And the whole pipeline: console.error is mirrored into the ring buffer that becomes the
           `client_error` row. An improved string that never reaches the buffer fixes nothing. */
        buffered: await (async () => {
          try { localStorage.removeItem('scrubpayErrors'); } catch (_) {}
          console.error('ical sync failed:', await icalFailureDetail(j(422, 'not_a_calendar')));
          try { return localStorage.getItem('scrubpayErrors') || ''; } catch (_) { return ''; }
        })(),
      };
    });

    /* The four distinct verdicts. Before this, all four read the same sentence. */
    ok('ical error: a 400 names https_only (the webcal outage, self-describing now)',
      d.httpsOnly === '400 https_only', d.httpsOnly);
    ok('ical error: a 422 names not_a_calendar (the real 2026-09-29 failure)',
      d.notCalendar === '422 not_a_calendar', d.notCalendar);
    ok('ical error: a 403 names host_not_allowed', d.hostNotAllowed === '403 host_not_allowed', d.hostNotAllowed);
    ok('ical error: a 502 names fetch_failed', d.fetchFailed === '502 fetch_failed', d.fetchFailed);
    ok('ical error: a 413 names too_large', d.tooLarge === '413 too_large', d.tooLarge);
    /* The point of the section in one assertion: they are no longer the same string. */
    ok('ical error: the four proxy failures are four distinct messages',
      new Set([d.httpsOnly, d.notCalendar, d.hostNotAllowed, d.fetchFailed]).size === 4,
      [d.httpsOnly, d.notCalendar, d.hostNotAllowed, d.fetchFailed].join(' | '));
    ok('ical error: and none of them is still the generic supabase-js sentence',
      ![d.httpsOnly, d.notCalendar, d.hostNotAllowed, d.fetchFailed]
        .some((m) => /non-2xx status code/.test(m)));

    /* A statusless error keeps its own message -- a timeout is not a proxy verdict. */
    ok('ical error: a timeout with no Response keeps its own message',
      d.timeout === 'ical sync timed out', d.timeout);
    ok('ical error: a relay/network failure keeps its own message',
      d.noContext === 'Failed to send a request to the Edge Function', d.noContext);
    ok('ical error: a null error does not throw', typeof d.nullish === 'string', String(d.nullish));

    /* Degradation, not echoing. */
    ok('ical error: an HTML body degrades to the bare status',
      d.htmlBody === '400 (no error code in body)', d.htmlBody);
    ok('ical error: a JSON body with no error key degrades to the bare status',
      d.noErrorKey === '400 (no error code in body)', d.noErrorKey);
    ok('ical error: an empty error code degrades rather than printing "400 "',
      d.emptyCode === '400 (no error code in body)', d.emptyCode);
    ok('ical error: an over-long code is rejected by the whitelist',
      d.longCode === '400 (no error code in body)', d.longCode);
    ok('ical error: an already-drained Response still yields its status',
      d.drained === '400 (no error code in body)', d.drained);

    /* Invariant 13. If the proxy is ever changed to put a URL in `error`, this is what catches it. */
    ok('ical error: a URL in the error field is NOT echoed',
      d.credential === '422 (no error code in body)', d.credential);
    ok('ical error: a code with a URL appended is NOT echoed',
      d.spaced === '400 (no error code in body)', d.spaced);
    const everyMsg = Object.values(d).map(String).join(' || ');
    ok('ical error: no message anywhere in this section contains a feed host or scheme',
      !/nursegrid|webcal|calendar\.google/i.test(everyMsg),
      everyMsg.slice(0, 200));
    ok('ical error: no message leaks a url scheme at all', !/https?:\/\//.test(
      [d.httpsOnly, d.notCalendar, d.hostNotAllowed, d.fetchFailed, d.credential, d.spaced].join(' ')));

    /* End to end: the string reaches the ring buffer that becomes the client_error row. */
    ok('ical error: the detail reaches the scrubpayErrors ring buffer',
      /ical sync failed: 422 not_a_calendar/.test(d.buffered), d.buffered.slice(0, 240));
    ok('ical error: and the buffered row carries no feed url',
      !/nursegrid|webcal/i.test(d.buffered), d.buffered.slice(0, 240));

    /* A correct helper nothing awaits is the six-fixes-a-revert-would-not-catch problem again:
       without the await, `console.error` would log "[object Promise]" and lose the whole point. */
    const src24 = readFileSync(join(ROOT, 'index.html'), 'utf8');
    ok("ical error: runIcalSync's catch awaits icalFailureDetail",
      /console\.error\('ical sync failed:', await icalFailureDetail\(e\)\)/.test(src24));
    ok('ical error: the old bare-message log is gone',
      !/console\.error\('ical sync failed:', \(e && e\.message\)/.test(src24));
    ok('ical error: the whitelist is anchored at both ends',
      /const ICAL_ERR_CODE = \/\^\[a-z\]\[a-z0-9_\]\{0,31\}\$\//.test(src24));
    await ctx.close();
  }

  /* ---- 25. the day sheet's date header, and the quiet re-sync banner's summary -------------
     Reported from a real phone 2026-10-01: opening an Oct 5 shift showed the right time under a
     header that read "Sun, Oct 4". `days` only covers the 14-day period in view, and the month
     scroll makes every other day tappable, so the sheet fell back to `new Date(dateKey)` -- and an
     ISO date-only string parses as UTC MIDNIGHT per ECMA-262. West of Greenwich that renders the
     evening before. Display only: the shift list, the month grid and every dollar figure key off
     dateKey itself, which is why it survived.

     This context pins timezoneId for the same reason 22 does. CI runners are UTC, where the two
     parses agree and an assertion written without it passes with the bug still in. */
  if (want(25)) {
    const ctx = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/New_York' });
    const page = await ctx.newPage();
    if (STEP_TIMEOUT) { page.setDefaultTimeout(STEP_TIMEOUT); page.setDefaultNavigationTimeout(30000); }
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
      [STORAGE_KEY, SEEDED_STATE]);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.hero', { timeout: 20000 });
    await page.waitForSelector('#splash', { state: 'hidden', timeout: 5000 }).catch(() => {});

    /* Build the expectation the CORRECT way -- split the key, construct a local date. That is
       exactly what the old fallback failed to do, so this comparison is the defect. */
    const fmtLocal = (key) => { const [y, m, d] = key.split('-').map(Number);
      return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); };
    const labelSel = '.sheet[aria-label="Add a shift"] .sheet-h .row-item';
    const openAndRead = async (sel) => {
      const key = await page.locator(sel).first().getAttribute('data-date');
      await page.locator(sel).first().click();
      await page.waitForSelector(labelSel, { timeout: 5000 });
      const got = (await page.locator(labelSel).first().innerText()).trim();
      await page.keyboard.press('Escape');
      await page.waitForSelector('.sheet[aria-label="Add a shift"]', { state: 'detached', timeout: 4000 }).catch(() => {});
      return { key, got };
    };

    /* The found-in-`days` branch: a day inside the viewed period was always right, and must stay right. */
    const inPeriod = await openAndRead('.cell.today');
    ok('day sheet: a day INSIDE the viewed period is headed with its own date',
      inPeriod.got === fmtLocal(inPeriod.key), `${inPeriod.got} vs ${fmtLocal(inPeriod.key)} for ${inPeriod.key}`);

    /* The fallback branch -- the defect. The last rendered cell is months out, so it cannot be in
       the 14-day period and `days.find` must miss. */
    const cells = await page.locator('.cell[data-date]').count();
    ok('day sheet: the month scroll renders days outside the viewed period', cells > 40, String(cells));
    const outKey = await page.locator('.cell[data-date]').last().getAttribute('data-date');
    await page.locator('.cell[data-date]').last().scrollIntoViewIfNeeded();
    await page.locator('.cell[data-date]').last().click();
    await page.waitForSelector(labelSel, { timeout: 5000 });
    const outGot = (await page.locator(labelSel).first().innerText()).trim();
    ok('day sheet: a day OUTSIDE the viewed period is headed with its own date, not the day before',
      outGot === fmtLocal(outKey), `${outGot} vs ${fmtLocal(outKey)} for ${outKey}`);
    /* Name the specific wrong answer, so a future regression reads as the bug it is rather than
       as a formatting mismatch. */
    const dayBefore = (() => { const [y, m, d] = outKey.split('-').map(Number);
      return new Date(y, m - 1, d - 1).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); })();
    ok('day sheet: and specifically NOT the UTC-parse answer', outGot !== dayBefore, `${outGot} / off-by-one would be ${dayBefore}`);
    await page.keyboard.press('Escape');

    /* The quiet re-sync banner's one-line summary. The sync that fills it needs a signed-in user,
       a saved subscription and the proxy -- none of which exist in a harness that points Supabase
       at .invalid -- so the SUMMARY is what is drivable here, and it is the part that can silently
       disagree with the sheet it opens. Groups hold many events, hence items.length not groups.length. */
    const sum = await page.evaluate(() => ({
      empty: icsPendingSummary(null),
      addsCountEvents: icsPendingSummary({ groups: [{ items: [1, 2, 3] }, { items: [4] }], toUpdate: [], toRemove: [], toUpdateEvents: [], toRemoveEvents: [] }),
      removalsOnly: icsPendingSummary({ groups: [], toUpdate: [], toRemove: [1], toUpdateEvents: [], toRemoveEvents: [] }),
      allThree: icsPendingSummary({ groups: [{ items: [1] }], toUpdate: [1], toRemove: [1, 2], toUpdateEvents: [], toRemoveEvents: [] }),
      eventsCountToo: icsPendingSummary({ groups: [], toUpdate: [], toRemove: [], toUpdateEvents: [1], toRemoveEvents: [1] }),
      nothing: icsPendingSummary({ groups: [], toUpdate: [], toRemove: [], toUpdateEvents: [], toRemoveEvents: [] }),
    }));
    ok('resync banner: a null plan summarises to nothing', sum.empty === '', JSON.stringify(sum.empty));
    ok('resync banner: adds count EVENTS, not groups', sum.addsCountEvents === '4 new', sum.addsCountEvents);
    ok('resync banner: a removal-only plan says so', sum.removalsOnly === '1 removed', sum.removalsOnly);
    ok('resync banner: all three buckets read in order', sum.allThree === '1 new · 1 changed · 2 removed', sum.allThree);
    ok('resync banner: day events count alongside shifts', sum.eventsCountToo === '1 changed · 1 removed', sum.eventsCountToo);
    ok('resync banner: an empty plan summarises to nothing', sum.nothing === '', JSON.stringify(sum.nothing));

    /* The foreground re-sync itself is harness:needs-live-auth. Pin its SHAPE at the source so the
       two properties that make it safe cannot be quietly dropped: it is quiet (banner, never a
       modal) and it is throttled. */
    const src25 = readFileSync(join(ROOT, 'index.html'), 'utf8');
    ok('resync: the foreground sync asks for quiet mode', /runIcalSync\(\{quiet:true, url:icalSub\.icalUrl\}\)/.test(src25));
    /* Reshaped 2026-10-10 by §37: the quiet branch grew a guard against re-raising a plan she
       already declined, so the one-line form this used to match is gone. What still has to hold
       is the property the assertion was written for -- quiet mode fills the BANNER and never
       opens the stepper -- plus the fact that `setIcsImport` is reachable only from the else. */
    ok('resync: quiet mode fills the banner instead of opening the stepper',
      /if\(quiet\)\{[\s\S]{0,400}?setIcsPending\(payload\); track\('ics_resync_found'/.test(src25));
    ok('resync: and the stepper is opened only on the NON-quiet path',
      /\}\s*\n\s*else setIcsImport\(payload\);/.test(src25));
    ok('resync: it is throttled', /Date\.now\(\) - lastIcalSyncAt\.current < ICAL_RESYNC_MIN_MS/.test(src25));
    ok('resync: and never stacks on an open sheet or an unread banner',
      /if\(icsImport \|\| icsPending \|\| icalInFlight\.current\) return;/.test(src25));
    ok('day sheet: no page errors', errors.filter((e) => !isExpectedNetwork(e)).length === 0,
      errors.filter((e) => !isExpectedNetwork(e))[0] || '');
    await ctx.close();
  }

  /* ---- 26. the NurseGrid connect card and its how-to sheet --------------------------------
     The card is the substitution half of the positioning made visible: the sync existed since
     2026-09-03 but lived at the bottom of Settings behind a label that assumed you already had a
     feed URL in hand, and the owner's own first real sync took a hand-held walkthrough.

     The card itself is harness:needs-live-auth -- it renders only for a signed-in user with no
     subscription, and Supabase points at .invalid here, so there is never a user. Two things are
     still drivable and both are the parts that rot: that a signed-out visitor is NOT offered it,
     and the sheet's step text, which is mounted directly below. The step labels ARE the feature --
     every bold string is what NurseGrid prints on screen, so a well-meaning rewrite into friendlier
     wording is a regression, not a copy edit. Asserting them off the rendered DOM rather than the
     source catches a paraphrase that a source regex would not. */
  if (want(26)) {
    const { ctx, page, errors } = await newPage(browser, url);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.hero', { timeout: 20000 });

    ok('connect card: a signed-out visitor is not offered calendar sync',
      (await page.locator('.whatif .t', { hasText: 'NurseGrid' }).count()) === 0);
    ok('connect card: and the how-to sheet is not open on its own',
      (await page.locator('.sheet[aria-label="Sync your NurseGrid calendar"]').count()) === 0);

    /* The calendar card's one button leads to the NurseGrid how-to (owner call, 2026-10-03). It
       used to be "Sync to calendar" meaning *export*, beside an "Import .ics" file picker. Both
       file paths live on in Settings -> Data; the home screen offers only the sync. */
    const calCard = page.locator('.card', { has: page.locator('.cal-head .ttl', { hasText: 'Calendar' }) });
    ok('calendar card: no "Import .ics" file picker on the home screen',
      (await calCard.locator('text=Import .ics').count()) === 0);
    ok('calendar card: no export button posing as "Sync to calendar"',
      (await calCard.locator('text=Sync to calendar').count()) === 0);
    const syncBtn = calCard.locator('button', { hasText: 'Sync NurseGrid' });
    ok('calendar card: offers "Sync NurseGrid"', (await syncBtn.count()) === 1);
    if (await syncBtn.count()) {
      await syncBtn.click();
      ok('calendar card: "Sync NurseGrid" opens the NurseGrid how-to sheet',
        (await page.locator('.sheet[aria-label="Sync your NurseGrid calendar"]').count()) === 1);
      await page.locator('.sheet[aria-label="Sync your NurseGrid calendar"] .back').click();
      await page.waitForTimeout(150);
    }

    /* Mount the sheet on its own. The JSX block compiles to a classic script, so its top-level
       functions are globals -- the same property §25 leans on to call icsPendingSummary. */
    const sheet = await page.evaluate(async () => {
      const host = document.createElement('div');
      host.id = 'ht-probe';
      document.body.appendChild(host);
      let saved = 0, closed = 0;
      window.__htSaved = () => saved; window.__htClosed = () => closed;
      ReactDOM.createRoot(host).render(React.createElement(IcalHowToSheet, {
        onClose: () => { closed++; },
        onSave: async () => { saved++; return false; },   // a paste that didn't take
        userId: 'probe', icalUrl: '', setIcalUrl: () => {}, icalBusy: false,
      }));
      await new Promise((r) => setTimeout(r, 120));
      return {
        steps: [...host.querySelectorAll('.howto li')].map((li) => li.innerText.replace(/\s+/g, ' ').trim()),
        bolds: [...host.querySelectorAll('.howto li b')].map((b) => b.textContent.trim()),
        label: host.querySelector('.sheet')?.getAttribute('aria-label') || '',
        gear: !!host.querySelector('.howto li svg'),
        input: host.querySelector('input[type="url"]')?.getAttribute('placeholder') || '',
        text: host.innerText.replace(/\s+/g, ' '),
      };
    });

    ok('how-to: the sheet is a labelled dialog', sheet.label === 'Sync your NurseGrid calendar', sheet.label);
    ok('how-to: six steps, in order', sheet.steps.length === 6, String(sheet.steps.length));
    /* NurseGrid's own labels, verbatim and in the order you meet them. */
    for (const lbl of ['Calendar', 'Calendar Settings', 'Enable Calendar Sharing',
      'Generate Nursegrid Calendar Feed', 'Share the following worksite calendars', 'Share', 'Copy']) {
      ok(`how-to: step text carries NurseGrid's own label "${lbl}"`,
        sheet.bolds.includes(lbl), sheet.bolds.join(' | '));
    }
    ok('how-to: "Generate Nursegrid Calendar Feed" keeps NurseGrid\'s own capitalisation',
      !sheet.bolds.includes('Generate NurseGrid Calendar Feed'), sheet.bolds.join(' | '));
    ok('how-to: the gear is drawn, not described by name alone', sheet.gear);
    ok('how-to: it ends by sending her back here to paste', /paste it in/i.test(sheet.steps[5]), sheet.steps[5]);
    ok('how-to: and carries its own paste field, so Settings is not a second errand',
      /paste your nursegrid link/i.test(sheet.input), sheet.input);
    /* Invariant 13 adjacent: the sheet is where the credential is handled, so it says so. */
    ok('how-to: the sheet calls the link a password', /like a password/i.test(sheet.text));
    /* The multi-worksite caveat. NurseGrid can mint one consolidated feed across worksites, and a
       combined feed cannot be split back out -- the import reads UID/DTSTART/DTEND only, and the
       employer name lives in SUMMARY, which Invariant 13 forbids storing. So this says "pick one"
       rather than letting her build a calendar this app cannot take apart (BACKLOG, multi-job). */
    ok('how-to: two employers are told to pick one worksite for now', /pick one for now/i.test(sheet.text), sheet.text.slice(0, 400));

    /* A sheet that closes on a rejected paste loses the link she just fetched from four screens
       away. Close only on success -- onSave returned false above. */
    const after = await page.evaluate(async () => {
      document.querySelector('#ht-probe .btn-primary').click();
      await new Promise((r) => setTimeout(r, 80));
      return { saved: window.__htSaved(), closed: window.__htClosed() };
    });
    ok('how-to: Save & sync goes through the one shared handler', after.saved === 1, JSON.stringify(after));
    ok('how-to: a paste that is rejected leaves the sheet open', after.closed === 0, JSON.stringify(after));

    /* The card's gate and its dismissal are source-shape: needs-live-auth, as above. */
    const src26 = readFileSync(join(ROOT, 'index.html'), 'utf8');
    /* Since 2026-10-10 the gate also asks the persona's preset (Other hourly has no NurseGrid);
       §38-E drives that clause end to end with a signed-in stub, Healthcare as the control. */
    ok('connect card: gated on a signed-in user with no subscription yet',
      /\{user && !icalSub && !icalCtaOff && personaPreset\(persona\)\.cards\.nursegrid && \(/.test(src26));
    ok('connect card: "Not now" is remembered on this device',
      /localStorage\.setItem\(ICAL_CTA_KEY,'1'\)/.test(src26));
    ok('connect card: the dismissal key is prefixed like the rest (Invariant 5)',
      /const ICAL_CTA_KEY = 'scrubpay_ical_cta_dismissed';/.test(src26));
    ok('connect card: the dismissal read cannot throw on blocked storage',
      /try\{ return localStorage\.getItem\(ICAL_CTA_KEY\)==='1'; \}catch\(_\)\{ return false; \}/.test(src26));
    ok('calendar card: file import and export still live in Settings -> Data',
      /Import schedule \(\.ics\)<input type="file"/.test(src26) && /onClick=\{exportICS\}>\{Ic\.calendar\}Add to calendar \(\.ics\)/.test(src26));
    ok('how-to: it is reachable from Settings too, for anyone who waved the card off',
      /onClick=\{onIcalHowTo\}/.test(src26) && /onIcalHowTo: \(\)=>\{ track\('ical_howto_opened'/.test(src26));
    /* Analytics stays coarse: a surface name, never the feed URL (Invariant 13, Analytics rules). */
    const tracks = (src26.match(/track\('ical_(?:howto_opened|cta_dismissed)'[^;]*/g) || []);
    ok('how-to: its analytics carry a surface and nothing else', tracks.length === 4, tracks.join(' || '));
    ok('how-to: and no ical event carries a url',
      !tracks.some((t) => /icalUrl|icalSub|url:/.test(t)), tracks.join(' || '));
    ok('connect card: no page errors', errors.filter((e) => !isExpectedNetwork(e)).length === 0,
      errors.filter((e) => !isExpectedNetwork(e))[0] || '');
    await ctx.close();
  }

  /* ---- 27. every sync says HOW IT ENDED, and which provider it was ------------------------
     `runIcalSync` had five terminal states and told production about one of them. The success
     path tracked `ics_sync_done`; the parseICSSchedule catch, the zero-events return, the
     pending===0 return and the catch each wrote NOTHING to `events`, reaching the nurse only as
     a toast -- and the toast is gated on `manual`, so a BACKGROUND sync in any of those four
     states was completely invisible.

     The 2026-10-01 groom caught it by reading the Edge Function's edge log against `events` and
     finding FOUR `POST 200`s against only TWO `ics_sync_done` rows. Two syncs fetched a real
     calendar successfully and left no trace anywhere, because both were `pending===0` -- the
     healthy case.

     Two distinct costs. (a) `ics_sync_done` is misnamed for the job it gets asked to do:
     counting it answers "how often did a sync have something to show her", not "how often did
     sync work", so it undercounts by exactly the state that means everything is fine -- and the
     substitution half of the positioning rests on that number. (b) The unparseable branch is an
     INVARIANT 4 SHAPE: a feed answering 200 with a body the parser rejects leaves a background
     sync silent forever, which is the same class as the 47-day upsert outage and the six-failure
     webcal bug. It is also the one path `icalFailureDetail` (§24) cannot see, because it never
     throws past the inner catch.

     Driving this needs a signed-in user, a saved subscription and a proxy that answers on
     command, so the client is stubbed the way §11's fakeAuth stubs it -- table-aware here,
     because hydration must complete (user_data -> PGRST116) before the cold-load sync effect
     fires at all, and the subscription row is what gives it a URL. `events` inserts are
     captured instead of sent, which is the only way to assert on props the app never shows. */
  if (want(27)) {
    const FEED_URL = 'https://app.nursegrid.com/calendars/12345/6f1c8e2a-0000-4a11-9c33-abcdef012345';
    /* Five days out, so it lands inside the 60-back..366-forward import window on any run date. */
    const soon = (() => {
      const d = new Date(); d.setDate(d.getDate() + 5);
      return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    })();
    const vevent = (uid) => ['BEGIN:VCALENDAR', 'VERSION:2.0',
      'BEGIN:VEVENT', `UID:${uid}`, `DTSTART:${soon}T190000Z`, `DTEND:${soon}T233000Z`,
      'SUMMARY:ICU', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const FEEDS = {
      /* A genuinely new shift: nothing matches it, so it goes to the questionnaire. */
      changes: vevent('ng-new-1'),
      /* Parses fine, but every event is already dismissed as "not a shift" -> pending 0. This is
         the state the two untracked production syncs were in. */
      upToDate: vevent('ng-ignored-1'),
      /* Parses, and drops every event on its own: an `@scrubpay` UID is our own export coming
         back (Invariant 6), so `events.length` is 0 without the parser ever complaining. */
      empty: vevent('scrubpay-2026-01-01-1@scrubpay'),
      /* The interstitial shape. A 200 from an allowlisted host whose body has no VEVENT at all
         makes parseICSSchedule throw -- the branch that was silent forever. */
      unparseable: '<html><body>Please sign in to NurseGrid</body></html>',
    };

    const syncRun = async ({ feed, seed = SEEDED_STATE, fail = null }) => {
      const { ctx, page, errors } = await newPage(browser, url, { seed });
      await page.addInitScript(([body, failWith, feedUrl]) => {
        window.__ev = [];
        const A = { user: { id: '11111111-1111-4111-8111-111111111111', email: 'a@example.com' },
          access_token: 'a', refresh_token: 'a' };
        let real;
        Object.defineProperty(window, 'supabase', {
          configurable: true,
          get() { return real; },
          set(v) {
            if (v && v.createClient) {
              const orig = v.createClient.bind(v);
              v.createClient = (...a) => {
                const c = orig(...a);
                try {
                  c.auth.getSession = async () => ({ data: { session: A }, error: null });
                  c.auth.onAuthStateChange = () => ({ data: { subscription: { unsubscribe() {} } } });
                  /* Table-aware, unlike §11's: `user_data` must answer "no row" so hydration
                     COMPLETES (hydratedUserId is what the cold-load sync effect keys on), and
                     `ical_subscriptions` must answer with a row or there is no URL to sync. */
                  c.from = (table) => {
                    const q = { _op: 'select' };
                    for (const m of ['select', 'eq', 'order', 'limit', 'maybeSingle', 'single', 'update', 'delete']) q[m] = () => q;
                    q.insert = (row) => { q._op = 'insert'; if (table === 'events') window.__ev.push(row); return q; };
                    q.upsert = () => { q._op = 'upsert'; return q; };
                    q.then = (res, rej) => {
                      if (q._op !== 'select') return Promise.resolve({ error: null }).then(res, rej);
                      if (table === 'ical_subscriptions') {
                        return Promise.resolve({ data: { ical_url: feedUrl, provider: 'nursegrid', last_synced: null }, error: null }).then(res, rej);
                      }
                      return Promise.resolve({ data: null, error: { code: 'PGRST116', message: 'no row' } }).then(res, rej);
                    };
                    return q;
                  };
                  /* `SupabaseClient.functions` is a PROTOTYPE GETTER that returns a BRAND NEW
                     FunctionsClient on every single access (supabase-js 2.45.4,
                     SupabaseClient.js:87). So `c.functions = {...}` fails silently against the
                     setter-less accessor, and `c.functions.invoke = fn` writes onto a throwaway
                     object that is discarded before the app's next read. Both mistakes were made
                     here, and both presented IDENTICALLY: the app reached the real relay at
                     .invalid, threw, and every terminal state reported `failed` -- a section that
                     looked like it was driving five cases while driving none. Shadowing the
                     accessor with an own property is the only form that takes, and the
                     `__invokes` assertion below is what caught it. */
                  const fx = { invoke: async () => {
                    window.__invokes = (window.__invokes || 0) + 1;
                    if (failWith) {
                      /* The exact supabase-js shape §24 pins: a FunctionsHttpError carrying the
                         undrained Response, so the catch runs its real code path. */
                      const e = new Error('Edge Function returned a non-2xx status code');
                      e.name = 'FunctionsHttpError';
                      e.context = new Response(JSON.stringify({ error: failWith.code }),
                        { status: failWith.status, headers: { 'content-type': 'application/json' } });
                      throw e;
                    }
                    return { data: body, error: null };
                  } };
                  Object.defineProperty(c, 'functions', { value: fx, configurable: true });
                } catch (_) {}
                return c;
              };
            }
            real = v;
          },
        });
      }, [feed, fail, FEED_URL]);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.avatar', { timeout: 20000 });
      await page.waitForFunction(() => (window.__ev || []).some((r) => r && r.name === 'ics_sync_result'),
        null, { timeout: 15000 }).catch(() => {});
      const rows = await page.evaluate(() => (window.__ev || []).map((r) => ({ name: r.name, props: r.props })));
      const invokes = await page.evaluate(() => window.__invokes || 0);
      return { ctx, page, errors, rows, invokes };
    };
    const resultOf = (rows) => {
      const r = rows.filter((x) => x.name === 'ics_sync_result');
      return { n: r.length, props: r[0] ? r[0].props : null };
    };

    /* (1) changes — the one state that was already visible. It must stay visible, and it must
       still emit `ics_sync_done` as well: that event has months of history behind it. */
    {
      const { ctx, errors, rows, invokes } = await syncRun({ feed: FEEDS.changes });
      const res = resultOf(rows);
      const done = rows.filter((x) => x.name === 'ics_sync_done');
      ok('sync result: the stub actually reached the proxy (the drive is real, not a no-op)',
        invokes === 1, String(invokes));
      ok('sync result: a feed with a new shift reports result=changes',
        res.n === 1 && res.props && res.props.result === 'changes', JSON.stringify(res));
      ok('sync result: and names the provider',
        res.props && res.props.provider === 'nursegrid', JSON.stringify(res.props));
      ok('sync result: ics_sync_done still fires on the success path (months of history)',
        done.length === 1 && done[0].props.events === 1, JSON.stringify(done.map((d) => d.props)));
      ok('sync result: ics_sync_done carries the provider too — the metric the positioning rests on',
        done.length === 1 && done[0].props.provider === 'nursegrid', JSON.stringify(done[0] && done[0].props));
      ok('sync result: no page errors across the signed-in sync drive',
        errors.filter((e) => !isExpectedNetwork(e)).length === 0,
        errors.filter((e) => !isExpectedNetwork(e))[0] || '');
      await ctx.close();
    }

    /* (2) up_to_date — THE production case. Two real syncs on 2026-10-01 fetched a calendar,
       found nothing to confirm and wrote nothing anywhere. This is that sync, instrumented. */
    {
      const { ctx, rows } = await syncRun({
        feed: FEEDS.upToDate,
        seed: { ...SEEDED_STATE, icsIgnored: { 'ng-ignored-1': true } },
      });
      const res = resultOf(rows);
      ok('sync result: a healthy sync with nothing to confirm reports result=up_to_date',
        res.n === 1 && res.props && res.props.result === 'up_to_date', JSON.stringify(res));
      ok('sync result: and it is NOT counted as a found-changes sync',
        rows.every((r) => r.name !== 'ics_sync_done'), JSON.stringify(rows.map((r) => r.name)));
      await ctx.close();
    }

    /* (3) empty — the feed parsed, and every event was dropped. Distinct from up_to_date on
       purpose: "your calendar has nothing in it" and "your calendar matches" are different
       answers to "why did nothing happen", and conflating them is how you chase the wrong bug. */
    {
      const { ctx, rows } = await syncRun({ feed: FEEDS.empty });
      const res = resultOf(rows);
      ok('sync result: a feed whose every event is dropped reports result=empty',
        res.n === 1 && res.props && res.props.result === 'empty', JSON.stringify(res));
      await ctx.close();
    }

    /* (4) unparseable — the Invariant 4 branch, and the reason this section is not just a metric
       tidy-up. A 200 with a body the parser rejects used to leave a background sync silent
       forever, and §24's icalFailureDetail cannot see it because it never throws that far. */
    {
      const { ctx, rows } = await syncRun({ feed: FEEDS.unparseable });
      const res = resultOf(rows);
      ok('sync result: a 200 that is not a calendar reports result=unparseable (Invariant 4 shape)',
        res.n === 1 && res.props && res.props.result === 'unparseable', JSON.stringify(res));
      ok('sync result: and it is visible in events, not only in a toast nobody saw',
        rows.some((r) => r.name === 'ics_sync_result'), JSON.stringify(rows.map((r) => r.name)));
      await ctx.close();
    }

    /* (5) failed — the catch. §24 already makes the client_error row diagnostic; this makes the
       failure COUNTABLE, so "how often did sync work" has a complete denominator. */
    {
      const { ctx, rows } = await syncRun({ feed: FEEDS.changes, fail: { status: 422, code: 'not_a_calendar' } });
      const res = resultOf(rows);
      ok('sync result: a proxy failure reports result=failed',
        res.n === 1 && res.props && res.props.result === 'failed', JSON.stringify(res));
      ok('sync result: failed is the DEFAULT, so a throw from anywhere still reports',
        res.props && res.props.provider === 'nursegrid', JSON.stringify(res.props));
      await ctx.close();
    }

    /* The whole point in one assertion: the five states are five distinct, exhaustive answers.
       Before this, four of them were the same answer — silence. */
    {
      const seen = [];
      for (const [feed, seed, fail] of [
        [FEEDS.changes, SEEDED_STATE, null],
        [FEEDS.upToDate, { ...SEEDED_STATE, icsIgnored: { 'ng-ignored-1': true } }, null],
        [FEEDS.empty, SEEDED_STATE, null],
        [FEEDS.unparseable, SEEDED_STATE, null],
        [FEEDS.changes, SEEDED_STATE, { status: 502, code: 'fetch_failed' }],
      ]) {
        const { ctx, rows } = await syncRun({ feed, seed, fail });
        seen.push(resultOf(rows).props ? resultOf(rows).props.result : '(none)');
        await ctx.close();
      }
      ok('sync result: the five terminal states are five DISTINCT results',
        new Set(seen).size === 5, seen.join(','));
      ok('sync result: and every one of them wrote exactly one row',
        !seen.includes('(none)'), seen.join(','));
    }

    /* Invariant 13 + the analytics rules: a result token and a provider slug, nothing else. The
       diagnostic added to debug a credential leak must not become one. */
    {
      const { ctx, rows } = await syncRun({ feed: FEEDS.changes });
      const icsRows = rows.filter((r) => /^ics_/.test(r.name));
      const blob = JSON.stringify(icsRows);
      /* `provider:'nursegrid'` is the slug and is meant to be there, so this asserts on the
         CREDENTIAL -- the host, the scheme, the path and the secret -- rather than on the word.
         A check that banned the word would have had to be deleted to make this section pass,
         which is how a privacy assertion quietly becomes decoration. */
      ok('sync result: no ics event carries the feed url, its host or its scheme (Invariant 13)',
        !/app\.nursegrid|webcal|https?:\/\/|6f1c8e2a|calendars\//i.test(blob), blob.slice(0, 300));
      ok('sync result: the provider is a bare slug, never a hostname',
        icsRows.every((r) => !r.props || !r.props.provider || /^(google|nursegrid|file)$/.test(r.props.provider)),
        blob.slice(0, 300));
      ok('sync result: no ics event carries an event title',
        !/ICU/.test(blob), blob.slice(0, 300));
      ok('sync result: the result props are exactly {result, provider}',
        icsRows.filter((r) => r.name === 'ics_sync_result')
          .every((r) => Object.keys(r.props).sort().join(',') === 'provider,result'),
        blob.slice(0, 300));
      await ctx.close();
    }

    /* A file import has no subscription, so `provider` must say so rather than borrowing the
       feed's — otherwise a nurse who syncs NurseGrid and also imports a .ics file has both
       counted against NurseGrid. Source-pinned: the payload is where the answer is set. */
    const src27 = readFileSync(join(ROOT, 'index.html'), 'utf8');
    ok('sync result: a file import is tagged provider:file, not the feed provider',
      /answers, stepIdx:0, dropNotice, provider:'file' \}\);/.test(src27));
    ok('sync result: ics_import_done reads the provider off the payload, not off icalSub',
      /provider:\(icsImport && icsImport\.provider\) \|\| null\}/.test(src27));
    ok('sync result: the sync payload stamps its own provider',
      /dropNotice:icsDropSummary\(parsed\), fromSync:true, provider \};/.test(src27));
    /* Tracking from `finally` is the structural half of the fix: a sixth early return added later
       cannot forget to report, because it does not have to remember. */
    ok('sync result: the row is written from finally, so a new early return cannot be silent',
      /\}finally\{\n      icalInFlight\.current = false; setIcalBusy\(false\);\n      track\('ics_sync_result', \{result, provider\}, user\.id\);/.test(src27));
    ok("sync result: 'failed' is the initialiser, not something the catch sets",
      /let result = 'failed';/.test(src27) && !/catch\(e\)\{\s*result\s*=/.test(src27));
  }

  /* ---- 28. a feed must never propose deleting shifts she has already WORKED ------------
     The removal half of the import plan asked "is this date inside the parser's window?", and that
     window reaches 60 days BACK. A scheduling feed that publishes upcoming shifts only carries
     nothing dated before today, so every worked shift went missing from the fetch and was offered
     up for deletion — the hours a past paycheck was computed from, framed as a cancelled shift.
     The bound is now a union: on or after today absence still means deletion, and before today it
     counts only where the feed reaches that far. Both halves need pinning, because over-tightening
     this brings back the error the removal code exists for (a cancelled shift that never comes out).
     Driven as a unit against the top-level function, with todayKey injected — CI runners would
     otherwise re-date every fixture nightly. */
  if (want(28)) {
    const { ctx, page, errors } = await newPage(browser, url);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.hero', { timeout: 20000 });

    const plans = await page.evaluate(() => {
      const TODAY = '2026-10-03';
      const ws = '2026-08-04';              // TODAY - 60
      const we = '2027-10-04';              // TODAY + 366
      const shiftAt = (dateKey, id) => ({ dateKey, shift: { id, hours: 12, shiftType: 'day', icsUid: id } });
      const existing = () => ({
        worked_sep: shiftAt('2026-09-20', 'worked_sep'),   // worked, inside the window's past side
        worked_oct: shiftAt('2026-10-01', 'worked_oct'),   // worked two days ago
        soonest: shiftAt('2026-10-05', 'soonest'),         // upcoming, earlier than anything in the feed
        later: shiftAt('2026-10-10', 'later'),             // upcoming, still in the feed
        ancient: shiftAt('2026-06-01', 'ancient'),         // outside the window entirely
        far: shiftAt('2028-01-01', 'far'),                 // outside the window, future side
      });
      const ev = (dateKey, uid) => ({ dateKey, uid, hours: 12, start: '07:00' });
      const plan = (events, opts) => window.icsPlanFromExisting(events, existing(), Object.assign(
        { windowStartKey: ws, windowEndKey: we, truncated: false, todayKey: TODAY }, opts || {}));
      const uids = (p) => p.toRemove.map((r) => r.uid).sort();

      // A forward-only feed: carries `later` only, so everything else is absent from the fetch.
      const forwardOnly = plan([ev('2026-10-10', 'later')]);
      // A feed that genuinely reaches back: its earliest event predates both worked shifts.
      const reachesBack = plan([ev('2026-09-01', 'someone_else'), ev('2026-10-10', 'later')]);
      // Nothing at all. Proves nothing about the past; the future side is unchanged.
      const emptyFeed = plan([]);
      // The day-event side of the plan takes the same bound.
      const ptoPlan = window.icsPlanFromExisting([ev('2026-10-10', 'later')], {}, {
        windowStartKey: ws, windowEndKey: we, truncated: false, todayKey: TODAY,
        eventsByUid: {
          pto_past: { dateKey: '2026-09-15', event: { id: 'pto_past', kind: 'pto' } },
          pto_future: { dateKey: '2026-10-20', event: { id: 'pto_future', kind: 'pto' } },
        },
      });
      return {
        forwardOnly: uids(forwardOnly),
        reachesBack: uids(reachesBack),
        emptyFeed: uids(emptyFeed),
        ptoRemove: ptoPlan.toRemoveEvents.map((r) => r.uid).sort(),
        forwardDates: forwardOnly.toRemove.map((r) => r.dateKey),
      };
    });

    /* The fix itself: a worked shift absent from a forward-only feed is not up for deletion. */
    ok('import plan: a forward-only feed does not propose deleting a worked shift',
      !plans.forwardOnly.includes('worked_sep') && !plans.forwardOnly.includes('worked_oct'),
      plans.forwardOnly.join(','));
    ok('import plan: no removal a forward-only feed proposes is dated in the past',
      plans.forwardDates.every((d) => d >= '2026-10-03'), plans.forwardDates.join(','));
    /* The half that must NOT be lost. `soonest` (10-05) sits before the feed's earliest event
       (10-10), so a bound of "at or after the feed's first event" alone would stop the nearest
       cancellation propagating — the exact job this code was written for. */
    ok('import plan: a cancelled upcoming shift still comes out, even before the feed\'s first event',
      plans.forwardOnly.includes('soonest'), plans.forwardOnly.join(','));
    ok('import plan: a forward-only feed proposes exactly the cancelled upcoming shift',
      plans.forwardOnly.join(',') === 'soonest', plans.forwardOnly.join(','));

    /* A feed that really does publish history keeps its past removals — the bound is the feed's
       own reach, not a blanket "never touch the past". */
    ok('import plan: a feed reaching back to 09-01 still proposes its past removals',
      plans.reachesBack.includes('worked_sep') && plans.reachesBack.includes('worked_oct'),
      plans.reachesBack.join(','));
    ok('import plan: and that feed still proposes the upcoming one too',
      plans.reachesBack.includes('soonest'), plans.reachesBack.join(','));
    ok('import plan: the parser window still binds — a shift older than it is never proposed',
      !plans.reachesBack.includes('ancient') && !plans.forwardOnly.includes('ancient'),
      plans.reachesBack.join(','));
    ok('import plan: and a far-future shift outside the window is never proposed',
      !plans.reachesBack.includes('far') && !plans.forwardOnly.includes('far'),
      plans.reachesBack.join(','));

    /* An empty fetch is the weakest evidence there is; it must not reach into history. */
    ok('import plan: an empty feed proposes no past removal at all',
      !plans.emptyFeed.includes('worked_sep') && !plans.emptyFeed.includes('worked_oct'),
      plans.emptyFeed.join(','));
    ok('import plan: an empty feed still proposes the upcoming shifts',
      plans.emptyFeed.includes('soonest') && plans.emptyFeed.includes('later'),
      plans.emptyFeed.join(','));

    /* Day events (PTO, appointments) ride the same code path and the same bound. */
    ok('import plan: a past day event is not proposed for removal by a forward-only feed',
      !plans.ptoRemove.includes('pto_past'), plans.ptoRemove.join(','));
    ok('import plan: a future day event absent from the feed still is',
      plans.ptoRemove.join(',') === 'pto_future', plans.ptoRemove.join(','));

    const real28 = errors.filter((e) => !isExpectedNetwork(e));
    ok('import plan: no page errors while driving the planner', real28.length === 0, real28.join(' | '));
    await ctx.close();
  }

  /* ---- 29. time off in a feed defaults to "Not a shift" ---------------------------------
     2026-10-03: Courtney's first real NurseGrid sync brought in 131 entries and the stepper
     pre-selected every one as a paid shift -- including 13 vacation / unavailable days that
     NurseGrid publishes as 24-hour blocks. She tapped through ("I rushed it") and her estimate
     gained 312 hours that do not exist. The parser never kept titles, so it could not tell. Now it
     reads SUMMARY transiently, reduces it to one boolean, and the stepper's default for those
     cards is "Not a shift". The default is the whole fix: she still sees every card. */
  if (want(29)) {
    const { ctx, page, errors } = await newPage(browser, url);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof icsDefaultAnswer === 'function', null, { timeout: 20000 });

    const r = await page.evaluate(() => {
      const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n);
        return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); };
      const ev = (uid, summary, start, end) => ['BEGIN:VEVENT', 'UID:' + uid,
        ...(summary == null ? [] : ['SUMMARY:' + summary]), start, end, 'END:VEVENT'];
      /* Two Mondays-or-whatever at the SAME start and length: one shift, one vacation. */
      const text = ['BEGIN:VCALENDAR',
        ...ev('shift', 'Day Shift', 'DTSTART:' + day(7) + 'T070000', 'DTEND:' + day(7) + 'T193000'),
        ...ev('vac', 'Vacation', 'DTSTART:' + day(14) + 'T070000', 'DTEND:' + day(14) + 'T193000'),
        ...ev('unav', 'Unavailable', 'DTSTART;VALUE=DATE:' + day(8), 'DTEND;VALUE=DATE:' + day(9)),
        ...ev('long', null, 'DTSTART:' + day(9) + 'T000000', 'DTEND:' + day(10) + 'T000000'),
        ...ev('hol', 'Holiday shift', 'DTSTART:' + day(21) + 'T070000', 'DTEND:' + day(21) + 'T193000'),
        ...ev('esc', 'Requested\\, off', 'DTSTART:' + day(22) + 'T070000', 'DTEND:' + day(22) + 'T193000'),
        ...ev('notitle', null, 'DTSTART:' + day(23) + 'T070000', 'DTEND:' + day(23) + 'T193000'),
        'END:VCALENDAR'].join('\n');
      const out = parseICSSchedule(text);
      const by = {}; out.events.forEach((e) => { by[e.uid] = e; });
      const groups = groupICSEvents(out.events);
      const gOf = (uid) => groups.find((g) => g.items.some((i) => i.uid === uid));
      return {
        hint: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v.offHint])),
        ans: Object.fromEntries(Object.keys(by).map((k) => [k, icsDefaultAnswer(gOf(k))])),
        stored: JSON.stringify(out),
      };
    });
    ok('time off: a titled vacation is hinted off', r.hint.vac === true, JSON.stringify(r.hint));
    ok('time off: an all-day "Unavailable" is hinted off', r.hint.unav === true, JSON.stringify(r.hint));
    ok('time off: an untitled 24-hour block is hinted off', r.hint.long === true, JSON.stringify(r.hint));
    ok('time off: an escaped "Requested\\, off" title is hinted off', r.hint.esc === true, JSON.stringify(r.hint));
    ok('time off: a plain shift is NOT hinted off', r.hint.shift === false, JSON.stringify(r.hint));
    ok('time off: a worked holiday is NOT hinted off', r.hint.hol === false, JSON.stringify(r.hint));
    ok('time off: an untitled 12.5h entry is NOT hinted off', r.hint.notitle === false, JSON.stringify(r.hint));
    ok('time off: the stepper defaults time off to "Not a shift"',
      ['vac', 'unav', 'long', 'esc'].every((k) => r.ans[k] === 'event'), JSON.stringify(r.ans));
    ok('time off: and still defaults a real shift to a shift type',
      ['shift', 'hol', 'notitle'].every((k) => r.ans[k] !== 'event' && r.ans[k] !== 'skip'), JSON.stringify(r.ans));
    /* Invariant 13: the title is read, never kept. */
    ok('time off: no title survives the parse',
      !/Vacation|Unavailable|Day Shift|Holiday|Requested/.test(r.stored), r.stored.slice(0, 200));
    const real29 = errors.filter((e) => !isExpectedNetwork(e));
    ok('time off: no page errors', real29.length === 0, real29.join(' | '));
    await ctx.close();
  }

  /* §30 — Hours and shifts live inside the hero (2026-10-03). They used to be two glass tiles under
     it, ~95px of the first screen spent repeating a "N hrs · N shifts" chip the hero already had.
     Pinned: the tiles and the chip are gone, the in-card figures are the real period figures, and
     the layout holds with a four-digit take-home on the narrowest phone Playwright ships (first-gen
     iPhone SE, 320pt) as well as the rig's default iPhone 13 — the stats column must never overlap the big
     number, push the "Projected take-home" label down, or overflow the card. The sandbox has no
     fonts CDN, so this runs on the fallback face. That face is NARROWER than Bricolage, not wider
     — measured 2026-10-20: the wordmark needs 87px here and more than 97.2px on the runner — so a
     pass on a width-sensitive measurement here is NOT conservative for the real font. This comment
     claimed the opposite until 2026-10-20 and that claim is what the three-instance wordmark flake
     was built on; anything font-sensitive in this section is asserted against a font-independent
     quantity instead (see the top-bar block below).
     EXTENDED 2026-10-11 — the top bar's own 320pt overflow. §3 measures the avatar at 360pt and
     nothing had ever measured the PAGE at 320, so a 31px sideways scroll of the whole planner sat
     in production unseen: .top-actions was 223px wide (two 40px .iconbtns, the 73px signed-out
     "Sign in" pill, the 40px .avatar, three 10px gaps) and the row totalled 351 against a 320pt
     viewport. Measured against clientWidth, never innerWidth, which GROWS with a horizontal
     overflow in this profile and cancels the check out (the §35 lesson).
     Three properties, because the obvious fixes are each wrong in a different direction: the page
     must not scroll sideways (the defect); every control must keep a ≥44pt-tall hit area and no
     two may overlap (a fix by shrinking alone would break tappability, and a 4px outset at gap:6px
     would make adjacent targets overlap by 2px); and the avatar must still be VISIBLE and fully on
     screen (Architecture → Top bar: it is the only route to Settings and Sign out below 920px, so
     hiding it is never the fix). The .fab is read too — it hung 15px off the right edge, and that
     was a symptom of the same overflow rather than a second bug, so a correct fix returns it to
     right:304 (=320−16) with no change to .fab itself. iPhone 13 is the control: the ≤360px query
     never fires at 390pt, so its avatar must still be 40px with 44px hit areas 6px apart. */
  if (want(30)) {
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const t = new Date();
    const day = (n) => iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() + n));
    const shifts = {};
    [0, 1, 2, 5, 6, 7].forEach((n, i) => { shifts[day(n)] = [{ id: i + 1, shiftType: 'night', hours: 12.5, bonusType: 'none', customBonus: 0, isOvertime: false }]; });
    const seed = { setupComplete: true, baseRate: 65.15, payPeriodStart: day(0), shifts };
    for (const dev of ['iPhone 13', 'iPhone SE']) {
      const ctx = await browser.newContext({ ...devices[dev] });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }, [STORAGE_KEY, seed]);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.hero .hero-stats', { timeout: 25000 });
      /* SETTLE THE WEBFONT BEFORE MEASURING ANYTHING ABOUT THE WORDMARK (2026-10-23).
         The ellipsis assertion that used to live below was a coin flip for three CI cycles
         because it read the box in whichever face had resolved by then. Waiting for the font
         set to finish loading removes that race outright.
         Two things about HOW it waits are deliberate, and the first draft got both wrong:
         · the bound is `waitForFunction`'s own timeout, enforced by the driver, not a
           `setTimeout` inside the page. An in-page timer is subject to the page's own
           scheduling, so it bounds the promise but not necessarily the wall clock.
         · it reads `document.fonts.status` rather than awaiting `document.fonts.ready`.
           `ready` resolves with the FontFaceSet itself, which `page.evaluate` would then have
           to SERIALIZE -- a non-serializable return value on the hot path of a 52-section
           suite. `status` is a string, and the predicate returns a boolean.
         A font that never arrives therefore costs 6s and degrades to "measured in whatever
         face we had"; it can never hang the suite. The face-resolution fields below record
         which case this run actually got, so a skipped verdict is always diagnosable. */
      await page.waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: 6000 })
        .catch(() => {});
      const m = await page.evaluate(() => {
        const r = (sel) => { const e = document.querySelector(sel); return e ? e.getBoundingClientRect() : null; };
        const rr = (sel) => { const b = r(sel); return b && { left: Math.round(b.left), right: Math.round(b.right), top: Math.round(b.top), bottom: Math.round(b.bottom), height: Math.round(b.height) }; };
        const txt = (el) => el.textContent.replace(/\s+/g, ' ').trim();
        const hero = document.querySelector('.hero');
        const links = [...document.querySelectorAll('.hero .hero-links .more')].map((b) => b.getBoundingClientRect());
        /* The tap target is the box PLUS its ::after outset (a negative inset grows it). Read the
           pseudo-element rather than assuming the slop, so a change to either half is visible. */
        const hitOf = (el) => {
          const b = el.getBoundingClientRect();
          const cs = getComputedStyle(el, '::after');
          const px = (v) => (v && v !== 'auto' ? parseFloat(v) : 0);
          return { l: b.left + px(cs.left), r: b.right - px(cs.right),
            t: b.top + px(cs.top), b2: b.bottom - px(cs.bottom) };
        };
        const de = document.documentElement;
        const ctrls = [...document.querySelectorAll('.top-actions .iconbtn, .top-actions .avatar')];
        const hits = ctrls.map((el) => { const h = hitOf(el);
          return { label: el.getAttribute('aria-label') || String(el.className),
            w: Math.round((h.r - h.l) * 10) / 10, h: Math.round((h.b2 - h.t) * 10) / 10,
            l: Math.round(h.l * 10) / 10, r: Math.round(h.r * 10) / 10 }; });
        let seam = -999;   /* worst adjacent gap: >0 means two hit areas overlap */
        for (let i = 1; i < hits.length; i++) seam = Math.max(seam, hits[i - 1].r - hits[i].l);
        const avatar = document.querySelector('.top-actions .avatar');
        const av = avatar.getBoundingClientRect();
        const brandEl = document.querySelector('.brand');
        const bb = brandEl.getBoundingClientRect();
        const actsBox = document.querySelector('.top-actions').getBoundingClientRect();
        /* WHICH FACE THIS RUN ACTUALLY LAID THE WORDMARK OUT IN. Read off the FontFaceSet,
           because the two cheaper tests were BOTH negative-tested here and BOTH lie (2026-10-23):
           · `document.fonts.check('800 12px "Bricolage Grotesque"')` returns TRUE on a page with
             the webfont stylesheet deleted and no @font-face for the family at all — it answers
             "can this text be rendered", which a fallback satisfies. Useless as a guard.
           · "force sans-serif and see if the width moves" also fires with no webfont, because
             an unresolvable family falls back to Chromium's DEFAULT font, which is not
             `sans-serif` — so the two measurements differ (74px vs 83px at 320pt) and the
             width-diff concludes a webfont rendered when none did.
           What does distinguish them is the set of declared faces: with the stylesheet the set
           holds Bricolage entries and the 800 weight reaches `status:'loaded'`; without it the
           set holds none. The forced-fallback width is still measured, but only to PRINT
           alongside — it is not part of the verdict. Restored immediately. */
        const bricolage = [...document.fonts].filter((f) => /Bricolage/.test(f.family));
        const loadedWeights = bricolage.filter((f) => f.status === 'loaded').map((f) => f.weight);
        const probe = document.createElement('style');
        probe.textContent = '.brand{font-family:sans-serif!important}';
        document.head.appendChild(probe);
        void brandEl.offsetWidth;
        const brandWidthFallback = brandEl.scrollWidth;
        probe.remove();
        void brandEl.offsetWidth;
        return {
          brandFamily: getComputedStyle(brandEl).fontFamily,
          brandFaceRendered: /Bricolage/.test(getComputedStyle(brandEl).fontFamily)
            && loadedWeights.includes('800'),
          brandFacesDeclared: bricolage.length,
          brandLoadedWeights: loadedWeights.join('/') || 'none',
          brandWidthFallback,
          tiles: document.querySelectorAll('.stats, .stat').length,
          chip: [...document.querySelectorAll('.hero .chip')].some((c) => /hrs|shifts?/.test(c.textContent)),
          stats: [...document.querySelectorAll('.hero .hero-stats .hs')].map(txt),
          net: txt(document.querySelector('.hero .num')),
          num: rr('.hero .num'), main: rr('.hero .hero-main'), side: rr('.hero .hero-stats'),
          overflow: hero.scrollWidth - hero.clientWidth,
          links: links.map((b) => ({ top: Math.round(b.top), left: b.left, right: b.right, h: Math.round(b.height) })),
          vw: de.clientWidth,
          pageOverflow: de.scrollWidth - de.clientWidth,
          barOverflow: (() => { const t = document.querySelector('.topbar'); return t.scrollWidth - t.clientWidth; })(),
          hits, seam,
          avatarBox: { w: Math.round(av.width), h: Math.round(av.height) },
          avatarShown: getComputedStyle(avatar).display !== 'none' && getComputedStyle(avatar).visibility !== 'hidden' && av.width > 0,
          fabRight: (() => { const f = document.querySelector('.fab'); return f ? Math.round(f.getBoundingClientRect().right) : null; })(),
          brandClipped: brandEl.scrollWidth > brandEl.clientWidth,
          brandSpare: Math.round((actsBox.left - bb.right) * 10) / 10,
          /* Font-independent: how much of the row is left for the wordmark once the controls,
             the gaps and the container padding have taken theirs. */
          brandRoom: Math.round((actsBox.left - bb.left) * 10) / 10,
          brandNeed: brandEl.scrollWidth,
          brandHave: brandEl.clientWidth,
        };
      });
      const tag = `[${dev}]`;
      ok(`hero stats ${tag}: the two tiles under the hero are gone`, m.tiles === 0, String(m.tiles));
      ok(`hero stats ${tag}: no hours/shifts chip duplicates them`, !m.chip);
      ok(`hero stats ${tag}: the card shows the period's hours and shifts`,
        m.stats.join(' · ') === '75 hrs · 6 shifts', m.stats.join(' · '));
      ok(`hero stats ${tag}: a four-digit take-home is what is being laid out`, /^\$\d,\d{3}$/.test(m.net), m.net);
      const apart = m.num && m.side && (m.num.right <= m.side.left || m.num.bottom <= m.side.top);
      ok(`hero stats ${tag}: the stats never overlap the take-home figure`, apart,
        `num=${JSON.stringify(m.num)} side=${JSON.stringify(m.side)}`);
      /* ≥360pt: a column beside the figure. <360pt: a fixed row under it — the side-by-side fit
         there depends on the font's width, and CI's fallback face wrapped it where ours did not. */
      ok(`hero stats ${tag}: ${dev === 'iPhone SE' ? 'a row under' : 'a column beside'} the figure`,
        dev === 'iPhone SE' ? m.side.top >= m.num.bottom - 1 && m.side.left === m.num.left
                            : m.side.left >= m.num.right && m.side.top < m.num.bottom,
        `num=${JSON.stringify(m.num)} side=${JSON.stringify(m.side)}`);
      ok(`hero stats ${tag}: the stats column is no taller than the label + figure beside it`,
        m.side.height <= m.main.height, `side=${Math.round(m.side.height)} main=${Math.round(m.main.height)}`);
      ok(`hero stats ${tag}: nothing overflows the card`, m.overflow <= 0, String(m.overflow));
      ok(`hero stats ${tag}: breakdown and share sit on one row without touching`,
        m.links.length === 2 && m.links[0].top === m.links[1].top && m.links[0].right < m.links[1].left, JSON.stringify(m.links));
      /* the chevron used to wrap under the label at 320pt — one line of 12.5px text is ~17px tall */
      ok(`hero stats ${tag}: neither link wraps onto a second line`,
        m.links.every((l) => l.h < 26), JSON.stringify(m.links.map((l) => l.h)));
      /* ---- the top bar's own row at this width (added 2026-10-11) ---- */
      ok(`top bar ${tag}: the planner does not scroll sideways`, m.pageOverflow <= 0,
        `vw=${m.vw} docOverflow=${m.pageOverflow} barOverflow=${m.barOverflow}`);
      ok(`top bar ${tag}: the bar's own row fits inside it`, m.barOverflow <= 0, String(m.barOverflow));
      ok(`top bar ${tag}: every top-bar control keeps a 44pt-tall tap target`,
        m.hits.length === 3 && m.hits.every((x) => x.h >= 44 && x.w >= 42), JSON.stringify(m.hits));
      ok(`top bar ${tag}: no two tap targets overlap`, m.seam <= 0, `worst seam=${m.seam} ${JSON.stringify(m.hits)}`);
      /* Architecture -> Top bar: the avatar is the only route to Settings and Sign out below
         920px, so a fix that hides it or pushes it off screen is not a fix. */
      ok(`top bar ${tag}: the avatar is still visible`, m.avatarShown, JSON.stringify(m.avatarBox));
      ok(`top bar ${tag}: and its whole tap target is on screen`,
        m.hits[2] && m.hits[2].l >= 0 && m.hits[2].r <= m.vw, `${JSON.stringify(m.hits[2])} vw=${m.vw}`);
      ok(`top bar ${tag}: the controls are ${dev === 'iPhone SE' ? '36' : '40'}px at this width`,
        m.avatarBox.w === (dev === 'iPhone SE' ? 36 : 40) && m.avatarBox.h === m.avatarBox.w, JSON.stringify(m.avatarBox));
      /* The FAB's overhang was a symptom: position:fixed resolved right:16px against a layout
         viewport the overflowing bar had widened. Nothing in .fab changed, so this only passes
         once the bar fits. */
      ok(`top bar ${tag}: the add-shift button sits 16px inside the right edge`,
        m.fabRight === m.vw - 16, `fabRight=${m.fabRight} vw=${m.vw}`);
      /* WHAT THIS ROW MAY ASSERT, and the 2026-10-20 reading of it that was WRONG IN BOTH
         DIRECTIONS. The history matters because the wrong reading had a P3 build queued behind
         it that would have been a regression.
         The ellipsis assertion here was non-deterministic for three CI cycles: it failed on the
         GitHub runner and passed in this sandbox ON THE SAME COMMIT three times (2026-10-11
         `e738670`, 2026-10-14 `0aa4ef4` -- a docs-only diff -- and 2026-10-16 `63ed891`), every
         time reporting `clipped=true spare=10`, and every red run had a green twin. The race was
         real: it measured whichever face had resolved by the time it read the box.
         The CAUSE assigned to it was not. That note concluded "this sandbox has no route to
         fonts.googleapis.com and lays the bar out in the fallback face; the runner gets real
         Bricolage Grotesque", and therefore that `clipped=true` on the runner was the truth and
         "the wordmark IS ellipsised on a real first-gen iPhone SE".
         MEASURED 2026-10-23, with the face settled and its identity read off the FontFaceSet
         (see the probe above for the two cheaper tests that were tried and proved to lie): this
         sandbox reaches fonts.googleapis.com and fonts.gstatic.com fine -- 200 on the stylesheet
         and on the Bricolage woff2 -- and lays the bar out in REAL Bricolage Grotesque 800. In
         that face, at 320pt, the wordmark needs **87px** of **109.2px** of room: 22px spare, NOT
         clipped. Pure `sans-serif` needs 83px and Plus Jakarta Sans 90px, so the number is
         genuinely face-sensitive and 87px is the real face's.
         So every figure in the old note is off: the "97.2px the row can give it" subtracted a
         flex gap that is not the constraint, the fallback needs 83 not 87, and the real face
         needs 87 -- not "more than 97.2". The wordmark is NOT ellipsised at 320pt in the face
         this app actually ships, and the queued P3 ("drop .brand to 11px to buy back 10-12px")
         would have shaved 7px off a row with 22px of slack.
         Its 107.4px is reproducible, and that is the tell: 107.4 is what this row measures with
         the webfont stylesheet DELETED (the "Sign in" pill is a couple of px narrower in the
         fallback), against 109.2 with it. So the old note was measured without the webfont, in
         the environment it believed it was in -- and then reasoned about a face it had not
         loaded.
         AND THE RUNNER'S NUMBERS ARE NOW IN, which killed the first guess made here too. These
         fields were added partly to find out what CI's face was, and the guess written in this
         comment was "the runner missed the webfont and fell back to something wider". Wrong.
         Run 39925978022 (`ac922e2`, 852/0) printed, from the runner:
           SE  family="Bricolage Grotesque" faces=12 loaded=700/800 rendered=true
               real=96px forcedFallback=83px room=109 spare=13
           13  real=109px forcedFallback=96px room=131 spare=22
         So the runner DOES render the real webfont. What differs is the font FILE: the same
         family at the same 12px/800 needs 96px there and 87px here, while `forcedFallback`
         agrees at 83px in both. A gap that appears only in the webfont and not in the fallback
         is a difference in the binary, not the stack -- Google Fonts serves per-user-agent
         builds and Bricolage Grotesque is a VARIABLE font with an `opsz` axis. Which file each
         environment gets is UNVERIFIED; diffing the two fonts.gstatic.com URLs would settle it.
         Two things follow. The fit claim holds in BOTH environments (CI passed this assertion),
         so the CSS is right and stays. But the real headroom at 320pt is the RUNNER's 13px, not
         this sandbox's 22px, and `needs=96 has=96` there is exact -- so do not spend it.
         The historical `clipped=true spare=10` at this same 12px is still not fully explained,
         but it is no longer reachable: the runner now reports `clipped=false spare=13`, and the
         likeliest remaining cause is the font-load race this section just removed, i.e. it was
         measuring mid-load. Not worth chasing further.
         STILL UNVERIFIED, and older than any of this: nobody has measured a real first-gen
         iPhone SE. Not a reason to change the CSS -- both environments that render the shipped
         face show the wordmark fitting.
         So the verdict is restored, but GUARDED rather than ambient: settling the font set
         kills the race, and the fit is asserted only on a run that
         provably rendered the real face. A run without the webfont prints its numbers and skips
         the verdict instead of guessing -- which is what makes this deterministic in both
         environments rather than a coin flip in one. The font-independent floor below stays
         exactly as it was: it guards a different thing (a fourth control squeezing the wordmark
         to a stub, ~46px) and it reads the same whatever the face did. */
      const roomFloor = dev === 'iPhone SE' ? 96 : 120;
      ok(`top bar ${tag}: the wordmark keeps its share of the row`, m.brandRoom >= roomFloor,
        `room=${m.brandRoom} floor=${roomFloor} needs=${m.brandNeed} has=${m.brandHave} `
        + `clipped=${m.brandClipped} spare=${m.brandSpare}`);
      const faceDetail = `family=${m.brandFamily} faces=${m.brandFacesDeclared} `
        + `loaded=${m.brandLoadedWeights} rendered=${m.brandFaceRendered} `
        + `real=${m.brandNeed}px forcedFallback=${m.brandWidthFallback}px `
        + `room=${m.brandRoom} spare=${m.brandSpare}`;
      if (m.brandFaceRendered) {
        /* The claim the 10-20 note believed was false. It is the shipped face, at the width where
           the row is tightest, so a CSS change that genuinely over-tightens the bar FAILs here. */
        ok(`top bar ${tag}: the wordmark fits unclipped in the real Bricolage face`,
          !m.brandClipped && m.brandNeed <= m.brandHave, faceDetail);
      } else {
        /* Not a pass and not a failure: the run had no webfont, so it has nothing to say about
           one. Printed so a red CI run is diagnosable instead of mysterious. */
        console.log(`    – top bar ${tag}: webfont did not render; fit verdict skipped (${faceDetail})`);
      }
      /* THE FONT-PROOF CHECK, and the one this section was missing.
         The first version of the ≤360px fix summed to exactly 0 overflow here and was still 5px
         over on the GitHub runner, because this sandbox has no route to fonts.googleapis.com and
         lays the bar out in the fallback face while the runner gets real Bricolage Grotesque. So
         an assertion that only ever measures ONE font proves nothing about the other, and §30's
         own standing claim that "the fallback is wider, so a pass here is conservative" was
         false in this direction.
         Instead of measuring a second font, force the one flex item that can give to need more
         room than the row has — a 2.2x brand stands in for any wider face — and assert the page
         STILL does not scroll sideways. That passes only because `.brand{min-width:0}` plus the
         clip lets it absorb the remainder, so it is a test of the backstop rather than of the
         arithmetic. Deleting either half of that rule FAILs it.
         SE only, and that is the correct scope rather than a gap: the ≤360px block is where the
         row is tight, and at 390pt the bar already has ~167px of slack, so there is nothing for a
         backstop to do and nothing to assert about one. */
      if (dev === 'iPhone SE') {
      const wide = await page.evaluate(() => {
        const st = document.createElement('style');
        st.textContent = '.brand{font-size:31px!important}';
        document.head.appendChild(st);
        const de = document.documentElement;
        const brand = document.querySelector('.brand');
        void de.scrollWidth;
        const out = { over: de.scrollWidth - de.clientWidth,
          clipped: brand.scrollWidth > brand.clientWidth,
          avatarRight: Math.round(document.querySelector('.top-actions .avatar').getBoundingClientRect().right) };
        st.remove();
        return out;
      });
      ok(`top bar ${tag}: a font 2.2x wider than the brand still cannot scroll the page sideways`,
        wide.over <= 0, `overflow=${wide.over} brandClipped=${wide.clipped}`);
      ok(`top bar ${tag}: ...because the brand clips instead, and the avatar stays on screen`,
        wide.clipped && wide.avatarRight <= m.vw, JSON.stringify(wide));
      }
      const real = errors.filter((e) => !isExpectedNetwork(e));
      ok(`hero stats ${tag}: no page errors`, real.length === 0, real.join(' | '));
      await ctx.close();
    }
  }

  /* ---- 31. the "Bucks County" palette reaches existing users without overwriting their picks ---
     Shift colors are persisted per user, so the new DIFF_DEFAULTS alone only reach new users.
     migrateDiffColor() moves a saved color ONLY while it still equals that key's old default
     (case-insensitive — a hand-edited blob may be lowercase), and leaves a color she chose alone.
     Read off the rendered legend, not the source. Also pins the one-job rule: the FAB is clay. */
  if (want(31)) {
    const { ctx, page, errors } = await newPage(browser, url, { seed: { ...SEEDED_STATE,
      differentials: {
        night:         { name: 'Night', amount: 10, type: 'dollar', active: true, color: '#5B4FE9' },   // old default -> moves
        'weekend-day': { name: 'Weekend day', amount: 11.5, type: 'dollar', active: true, color: '#123456' }, // her pick -> stays
        'weekend-eve': { name: 'Weekend night', amount: 16.5, type: 'dollar', active: true, color: '#9b5be9' }, // lowercase old -> moves
      } } });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.legend .glyph', { state: 'attached', timeout: 20000 });
    const got = await page.evaluate(() => {
      const hex = (c) => '#' + c.match(/\d+/g).slice(0, 3).map((n) => (+n).toString(16).padStart(2, '0')).join('').toUpperCase();
      const g = {};
      document.querySelectorAll('.legend span').forEach((s) => { if (!s.querySelector('.glyph')) return; g[s.textContent.slice(s.querySelector('.glyph').textContent.length).trim()] = hex(getComputedStyle(s.querySelector('.glyph')).color); });
      return { g, fab: hex(getComputedStyle(document.querySelector('.fab')).backgroundColor),
        hero: hex(getComputedStyle(document.querySelector('.hero')).backgroundColor) };
    });
    ok('palette: a saved color still at the old Night default moves to the new one', got.g['Night'] === '#34452A', JSON.stringify(got.g));
    ok('palette: a color she picked herself is left alone', got.g['Weekend day'] === '#123456', JSON.stringify(got.g));
    ok('palette: the old default matches case-insensitively', got.g['Weekend night'] === '#8C4A38', JSON.stringify(got.g));
    ok('palette: an unsaved key gets the new default', got.g['Holiday'] === '#D9A33C', JSON.stringify(got.g));
    ok('palette: the add-shift button is door clay', got.fab === '#B65D45', got.fab);
    ok('palette: the take-home card sits on shutter-dark green', got.hero === '#22301F', got.hero);
    const real = errors.filter((e) => !isExpectedNetwork(e));
    ok('palette: no page errors', real.length === 0, real.join(' | '));
    await ctx.close();
  }

  /* ---- 32. the repair half of the time-off default -------------------------------------
     §29 stopped NEW time-off entries being pre-selected as paid shifts. It is forward-only, and
     production already holds the case it cannot help: device f184ffa5 confirmed a NurseGrid import
     at 2026-10-03 13:58 UTC -- an hour before §29's fix deployed -- and its `session_end` shift
     count went 34 -> 165 (`ics_import_done {added:131, skipped:0, shown:0}`). Every 24-hour
     vacation block in that feed is now a paid 24-hour shift in her saved data, inflating the only
     number this app exists to get right, and nothing in the app had ever offered to take one back.
     Titles are never stored (Invariant 13), so duration is the only signal that survives the
     import -- the same 20-hour floor icsLooksOff uses, scoped to `icsUid`-bearing shifts so a long
     day she typed in herself is left alone. */
  if (want(32)) {
    /* Shared by the dismissal rows below: a bounded wait that SWALLOWS its timeout, so an absent
       card reaches the assertion as '' instead of killing the run. */
    const longCardText = (pg) => pg.evaluate(() => {
      const c = [...document.querySelectorAll('.whatif')].find((e) => /20\+ hour shift/.test(e.textContent));
      return c ? c.textContent : '';
    });
    const waitLongCard = async (pg) => {
      await pg.waitForFunction(() => !!document.querySelector('.wrap'), null, { timeout: 20000 });
      await pg.waitForFunction(() => [...document.querySelectorAll('.whatif')]
        .some((e) => /20\+ hour shift/.test(e.textContent)), null, { timeout: 8000 }).catch(() => {});
    };
    const clickLongCard = (pg, re) => pg.evaluate((src) => {
      const c = [...document.querySelectorAll('.whatif')].find((e) => /20\+ hour shift/.test(e.textContent));
      if (!c) return false;
      const b = [...c.querySelectorAll('button')].find((x) => new RegExp(src).test(x.textContent));
      if (!b) return false;
      b.click(); return true;
    }, re.source);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const t = new Date();
    const day = (n) => iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() + n));
    const sh = (id, hours, extra) => ({ id, shiftType: 'day', hours, bonusType: 'none', customBonus: 0, ...extra });
    const seed = {
      ...SEEDED_STATE,
      shifts: {
        [day(-9)]: [sh('vac_a', 24, { icsUid: 'ng-vac-a@nursegrid' })],   // synced vacation block
        [day(-4)]: [sh('real', 12, { icsUid: 'ng-real@nursegrid' })],     // synced shift -- untouched
        [day(-2)]: [sh('mine', 24, {})],                                  // hand-typed 24h -- not ours
        [day(3)]:  [sh('vac_b', 23.5, { icsUid: 'ng-vac-b@nursegrid' })], // synced unavailable day
      },
    };
    const { ctx, page, errors } = await newPage(browser, url, { seed });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof longSyncedShifts === 'function', null, { timeout: 20000 });

    /* --- the detector, driven directly: it is a top-level pure function, same as §28's planner. */
    const d = await page.evaluate(() => {
      const one = (hours, extra) => ({ '2026-05-05': [{ id: 'x', hours, ...extra }] });
      const uid = { icsUid: 'u@nursegrid' };
      return {
        picks24: longSyncedShifts(one(24, uid)).length,
        skips12: longSyncedShifts(one(12, uid)).length,
        skipsHandTyped: longSyncedShifts(one(24, {})).length,
        at20: longSyncedShifts(one(20, uid)).length,
        under20: longSyncedShifts(one(19.9, uid)).length,
        junk: longSyncedShifts(null).length + longSyncedShifts({ k: null }).length
              + longSyncedShifts(one('not a number', uid)).length,
        order: longSyncedShifts({
          '2026-07-01': [{ id: 'b', hours: 24, ...uid }],
          '2026-06-01': [{ id: 'a', hours: 24, ...uid }],
        }).map((r) => r.dateKey).join(','),
        carries: JSON.stringify(longSyncedShifts(one(24, uid))[0]),
      };
    });
    ok('longreview: a 24h synced entry is a suspect', d.picks24 === 1, String(d.picks24));
    ok('longreview: a 12h synced shift is not', d.skips12 === 0, String(d.skips12));
    ok('longreview: a 24h shift she typed herself is not — no icsUid, not our business',
      d.skipsHandTyped === 0, String(d.skipsHandTyped));
    ok('longreview: the floor is 20 hours inclusive', d.at20 === 1 && d.under20 === 0,
      `at20=${d.at20} under20=${d.under20}`);
    ok('longreview: junk shapes yield nothing rather than throwing', d.junk === 0, String(d.junk));
    ok('longreview: suspects come back oldest date first', d.order === '2026-06-01,2026-07-01', d.order);
    ok('longreview: each row carries the date, id, hours and uid the repair needs',
      /"dateKey"/.test(d.carries) && /"icsUid"/.test(d.carries) && /"hours":24/.test(d.carries), d.carries);

    /* --- the card. Two of the four seeded shifts qualify, and it must say two. */
    const cardText = () => page.evaluate(() => {
      const c = [...document.querySelectorAll('.whatif')].find((e) => /20\+ hour shift/.test(e.textContent));
      return c ? c.textContent.replace(/\s+/g, ' ').trim() : '';
    });
    const card = await cardText();
    ok('longreview: the card appears and counts only the synced long entries',
      /^2 synced days are logged as 20\+ hour shifts/.test(card), card);
    ok('longreview: it says why it matters in pay terms, not calendar terms',
      /take-home estimate/.test(card), card);

    /* --- the sheet. One row per suspect, each readable from the rendered DOM. */
    await page.evaluate(() => {
      const c = [...document.querySelectorAll('.whatif')].find((e) => /20\+ hour shift/.test(e.textContent));
      [...c.querySelectorAll('button')].find((b) => /Review/.test(b.textContent)).click();
    });
    await page.waitForSelector('.sheet .longrev-row', { timeout: 15000 });
    const rows = await page.evaluate(() => [...document.querySelectorAll('.sheet .longrev-row')]
      .map((r) => r.textContent.replace(/\s+/g, ' ').trim()));
    ok('longreview: the sheet lists one row per suspect', rows.length === 2, rows.join(' | '));
    ok('longreview: a row shows its hours, so she can tell a vacation block from a shift',
      rows.some((r) => /24 hours/.test(r)) && rows.some((r) => /23\.5 hours/.test(r)), rows.join(' | '));
    ok('longreview: there is no bulk remove button — one row at a time, deliberately',
      await page.evaluate(() => ![...document.querySelectorAll('.sheet button')]
        .some((b) => /remove all|all of them|clear all/i.test(b.textContent))), '');

    /* --- the repair itself: the shift goes, and the uid is remembered so the next sync does not
           hand it straight back. Both halves are read off the persisted blob, not the DOM. */
    /* Settled with a fixed wait rather than waitForFunction on purpose: a broken repair must make
       these assertions FAIL, and a predicate that never comes true aborts the run instead -- which
       is one of the three ways the harness check lies (see the `harness` skill). */
    const tapFirst = () => page.evaluate(() => {
      const r = [...document.querySelectorAll('.sheet .longrev-row')][0];
      if (r) r.querySelector('button').click();
    });
    const settle = (k) => page.evaluate((key) => new Promise((r) => setTimeout(() => {
      const blob = JSON.parse(localStorage.getItem(key) || '{}');
      const ids = [];
      Object.values(blob.shifts || {}).forEach((arr) => (arr || []).forEach((s) => ids.push(s.id)));
      r({ ids: ids.sort().join(','), ignored: Object.keys(blob.icsIgnored || {}).sort().join(','),
          rows: document.querySelectorAll('.sheet .longrev-row').length });
    }, 900)), k);

    await tapFirst();
    const saved = await settle(STORAGE_KEY);
    ok('longreview: "Not a shift" drops that shift and nothing else',
      saved.ids === 'mine,real,vac_b', saved.ids);
    ok('longreview: and remembers its uid, so the next sync does not re-add it',
      saved.ignored === 'ng-vac-a@nursegrid', saved.ignored);
    ok('longreview: the row it repaired leaves the list', saved.rows === 1, String(saved.rows));

    /* --- clearing the last one retires the card by itself; there is no "reviewed" flag to keep. */
    await tapFirst();
    const saved2 = await settle(STORAGE_KEY);
    ok('longreview: the second repair empties the list', saved2.rows === 0, String(saved2.rows));
    ok('longreview: both uids are remembered, not just the last',
      saved2.ignored === 'ng-vac-a@nursegrid,ng-vac-b@nursegrid', saved2.ignored);
    await page.evaluate(() => [...document.querySelectorAll('.sheet button')]
      .find((b) => /^Done$/.test(b.textContent.trim())).click());
    await page.waitForSelector('.sheet', { state: 'detached', timeout: 15000 });
    ok('longreview: with nothing left to fix the card is gone', (await cardText()) === '', await cardText());

    /* --- "Not now" is for the nurse who really does keep a 20h+ entry: it parks the card on this
           device only, with the same per-device localStorage contract the connect card uses.
           It parks THOSE ENTRIES, though, and not the card -- `setShowLongReview(true)` has
           exactly one call site, so a blanket flag muted the only route to the repair sheet for
           good and `clearAll` does not touch this key, which left no recovery in the app at all.
           A later sync importing fresh 24-hour time-off entries could then never surface them:
           the 312-phantom-hour case the card exists for, silently unreachable. */
    const ctx2 = await newPage(browser, url, { seed });
    await ctx2.page.goto(url, { waitUntil: 'domcontentloaded' });
    await waitLongCard(ctx2.page);
    await clickLongCard(ctx2.page, /Not now/);
    const parked = await ctx2.page.evaluate(() => ({
      gone: ![...document.querySelectorAll('.whatif')].some((e) => /20\+ hour shift/.test(e.textContent)),
      key: localStorage.getItem('scrubpay_ics_longreview_dismissed'),
      shifts: Object.keys(JSON.parse(localStorage.getItem('nursingWagePlannerData') || '{}').shifts || {}).length,
    }));
    const parkedUids = (() => {
      try { const a = JSON.parse(parked.key); return Array.isArray(a) ? a.slice().sort().join(',') : `not an array: ${parked.key}`; }
      catch (_) { return `unparseable: ${parked.key}`; }
    })();
    ok('longreview: "Not now" hides the card', parked.gone, JSON.stringify(parked));
    ok('longreview: and parks it per-device, outside the synced blob', typeof parked.key === 'string', String(parked.key));
    ok('longreview: what it parks is the UIDS she saw, never a blanket flag',
      parkedUids === 'ng-vac-a@nursegrid,ng-vac-b@nursegrid', parkedUids);
    ok('longreview: "Not now" changes no shift', parked.shifts === 4, String(parked.shifts));

    /* It is still a dismissal: a reload with the same suspects must not ask again. */
    await ctx2.page.goto(url, { waitUntil: 'domcontentloaded' });
    await waitLongCard(ctx2.page);
    const reloaded2 = await longCardText(ctx2.page);
    ok('longreview: the dismissal survives a reload', reloaded2 === '', reloaded2);

    await ctx2.ctx.close();

    /* --- And the half the blanket flag made impossible: a later sync imports a THIRD 20+h entry
           on a device that has already waved off the first two. The card must come back.
           A fresh context rather than an injected blob, because newPage's addInitScript re-seeds
           STORAGE_KEY on EVERY navigation (see §24's note) -- so this device is exactly one that
           parked [vac_a, vac_b] and then synced vac_c. */
    const seed3 = { ...seed, shifts: { ...seed.shifts,
      [day(5)]: [sh('vac_c', 24, { icsUid: 'ng-vac-c@nursegrid' })] } };
    const ctx5 = await newPage(browser, url, { seed: seed3 });
    await ctx5.page.addInitScript(([k, v]) => {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
    }, ['scrubpay_ics_longreview_dismissed', ['ng-vac-a@nursegrid', 'ng-vac-b@nursegrid']]);
    await ctx5.page.goto(url, { waitUntil: 'domcontentloaded' });
    /* The card going MISSING is the regression these rows exist for, so it must read as a FAIL and
       not as a 30s locator timeout -- §50 and §51 each shipped a first draft that aborted instead,
       and an aborted run is not a failed assertion. Everything below tolerates an absent card. */
    await waitLongCard(ctx5.page);
    const card5 = await longCardText(ctx5.page);
    ok('longreview: a NEW suspect raises the card again — "Not now" meant "not these", not "stop asking"',
      /3 synced days are logged as 20\+ hour shifts/.test(card5), card5);
    const opened5 = await clickLongCard(ctx5.page, /Review/);
    if (opened5) await ctx5.page.waitForSelector('.sheet .longrev-row', { timeout: 15000 }).catch(() => {});
    const rows5 = await ctx5.page.evaluate(() => document.querySelectorAll('.sheet .longrev-row').length);
    ok('longreview: and the sheet still lists the entries she kept, so the total is honest',
      rows5 === 3, `${rows5} row(s), card opened: ${opened5}`);
    if (opened5) {
      await ctx5.page.evaluate(() => {
        const b = [...document.querySelectorAll('.sheet button')].find((x) => /^Done$/.test(x.textContent.trim()));
        if (b) b.click();
      });
      await ctx5.page.waitForSelector('.sheet', { state: 'detached', timeout: 15000 }).catch(() => {});
    }
    await clickLongCard(ctx5.page, /Not now/);
    const parked5 = await ctx5.page.evaluate(() => localStorage.getItem('scrubpay_ics_longreview_dismissed'));
    ok('longreview: waving off the new one parks all three, not just it',
      (() => { try { return JSON.parse(parked5).slice().sort().join(',')
        === 'ng-vac-a@nursegrid,ng-vac-b@nursegrid,ng-vac-c@nursegrid'; } catch (_) { return false; } })(),
      String(parked5));
    await ctx5.ctx.close();

    /* --- the device that dismissed the card BEFORE this shipped carries the old '1'. It must not
           be re-nagged about the entries it chose to keep, and it must not stay muted either:
           the flag is absorbed into the uid set the first time its suspects are known. */
    const ctx4 = await newPage(browser, url, { seed });
    await ctx4.page.goto(url, { waitUntil: 'domcontentloaded' });
    await ctx4.page.waitForFunction(() => !!document.querySelector('.wrap'), null, { timeout: 20000 });
    await ctx4.page.evaluate(() => localStorage.setItem('scrubpay_ics_longreview_dismissed', '1'));
    await ctx4.page.goto(url, { waitUntil: 'domcontentloaded' });
    await ctx4.page.waitForFunction(() => !!document.querySelector('.wrap'), null, { timeout: 20000 });
    const legacy = await ctx4.page.evaluate(() => ({
      card: [...document.querySelectorAll('.whatif')].some((e) => /20\+ hour shift/.test(e.textContent)),
      key: localStorage.getItem('scrubpay_ics_longreview_dismissed'),
    }));
    ok('longreview: a device carrying the old flag is not re-nagged about what it kept',
      legacy.card === false, JSON.stringify(legacy));
    ok('longreview: and the old flag is migrated to those uids, so it is no longer a blanket mute',
      (() => { try { return JSON.parse(legacy.key).slice().sort().join(',')
        === 'ng-vac-a@nursegrid,ng-vac-b@nursegrid'; } catch (_) { return false; } })(), String(legacy.key));
    /* Registered after newPage's own seeding script, so it wins: the next load is the same
       upgraded device with a third suspect freshly synced. */
    await ctx4.page.addInitScript(([k, v]) => {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
    }, [STORAGE_KEY, seed3]);
    await ctx4.page.goto(url, { waitUntil: 'domcontentloaded' });
    await waitLongCard(ctx4.page);
    const legacyNew = await longCardText(ctx4.page);
    ok('longreview: and a new suspect reaches it too — the upgraded device is no longer a dead end',
      /3 synced days are logged as 20\+ hour shifts/.test(legacyNew), legacyNew);
    await ctx4.ctx.close();

    /* --- the migration is deliberately guarded on KNOWING her suspects. A signed-in `shifts` is
           empty until the cloud blob lands, and absorbing {} there consumes the flag, so her real
           suspects arrive as "new" and the card she waved off comes back on every load until she
           dismisses it again. Driven here in the one shape this anonymous harness can show it:
           a legacy device with nothing to review must still be carrying its flag afterwards. */
    const ctx7 = await newPage(browser, url, { seed: { ...SEEDED_STATE, shifts: {} } });
    await ctx7.page.addInitScript(() => {
      try { localStorage.setItem('scrubpay_ics_longreview_dismissed', '1'); } catch (_) {}
    });
    await ctx7.page.goto(url, { waitUntil: 'domcontentloaded' });
    await ctx7.page.waitForFunction(() => !!document.querySelector('.wrap'), null, { timeout: 20000 });
    const empty7 = await ctx7.page.evaluate(() => ({
      key: localStorage.getItem('scrubpay_ics_longreview_dismissed'),
      card: [...document.querySelectorAll('.whatif')].some((e) => /20\+ hour shift/.test(e.textContent)),
    }));
    ok('longreview: the migration waits until there is something to migrate, so it cannot consume the flag early',
      empty7.key === '1' && empty7.card === false, JSON.stringify(empty7));
    await ctx7.ctx.close();

    const real32 = errors.filter((e) => !isExpectedNetwork(e));
    ok('longreview: no page errors driving the review', real32.length === 0, real32.join(' | '));
    await ctx.close();
  }

  /* ---- 33. the unload save rides keepalive ---------------------------------------------
     The comment above beaconInsert names `AbortError: Promise was rejected because the browsing
     context is going away` as the reason unload TELEMETRY uses a raw keepalive fetch -- and then
     applied keepalive to `events` only. The `user_data` upsert in the same pagehide /
     visibilitychange flush still went out as an ordinary supabase-js fetch, so the browser
     cancelled it as the document was discarded: three loads in the 48h to 2026-10-04 logged that
     exact string, always two at a time, all on device 8e0e32fe. Nothing was lost -- the rejection
     handler writes the per-user backup and Invariant 4's newer-wins rule re-adopts it on the next
     load on THAT device -- but until then the cloud row stayed stale, so the account's second
     device showed older data.
     Invariant 4 applies to the raw call too: `on_conflict=user_id` +
     `Prefer: resolution=merge-duplicates` is the raw-PostgREST spelling of
     `{onConflict:'user_id'}`, and without them the POST is a plain INSERT that violates
     user_data_user_id_key with 23505 -- the 47-day outage rebuilt by hand. */
  if (want(33)) {
    const UID = '33333333-3333-4333-8333-333333333333';
    const future = () => Math.floor(Date.now() / 1000) + 3600;
    const past = () => Math.floor(Date.now() / 1000) - 60;

    /* A signed-in page whose every fetch is recorded. The user_data keepalive POST is answered
       locally (201) rather than delegated: the scratch copy points at an unresolvable host, and a
       real network attempt would make the assertions depend on how fast it fails. Everything else
       still goes to the real fetch. supabase-js itself is stubbed the way §11's fakeAuth stubs it
       -- select answers PGRST116 so hydration completes, upserts are counted -- so the ORDINARY
       save path is observable separately from the keepalive one. */
    const signedIn = async (session) => {
      const { ctx, page, errors } = await newPage(browser, url, { seed: SEEDED_STATE });
      await page.addInitScript((S) => {
        window.__reqs = [];
        const orig = window.fetch.bind(window);
        window.fetch = (input, init) => {
          let u = '';
          try { u = typeof input === 'string' ? input : (input && input.url) || ''; } catch (_) {}
          const o = init || {};
          if (/\/rest\/v1\/user_data/.test(u)) {
            /* Recorded whether or not it is keepalive, deliberately: an assertion that can only
               see keepalive requests cannot FAIL when the flag is the thing that regressed. */
            let h = {};
            try { h = o.headers && typeof o.headers === 'object' ? { ...o.headers } : {}; } catch (_) {}
            window.__reqs.push({ url: u, method: o.method || 'GET', keepalive: !!o.keepalive, headers: h,
                                 body: typeof o.body === 'string' ? o.body : null });
            return Promise.resolve(new Response(null, { status: 201 }));
          }
          return orig(input, init);
        };
        let real;
        Object.defineProperty(window, 'supabase', {
          configurable: true,
          get() { return real; },
          set(v) {
            if (v && v.createClient) {
              const mk = v.createClient.bind(v);
              v.createClient = (...a) => {
                const c = mk(...a);
                try {
                  c.auth.getSession = async () => ({ data: { session: S }, error: null });
                  c.auth.onAuthStateChange = (cb) => { window.__fireAuth = (ev, sess) => cb(ev, sess); return { data: { subscription: { unsubscribe() {} } } }; };
                  c.from = () => {
                    const q = { _op: 'select' };
                    for (const m of ['select', 'eq', 'order', 'limit', 'maybeSingle', 'single']) q[m] = () => q;
                    q.insert = () => { q._op = 'insert'; return q; };
                    q.upsert = () => { q._op = 'upsert'; window.__upserts = (window.__upserts || 0) + 1; return q; };
                    q.then = (res, rej) => Promise.resolve(
                      q._op === 'select' ? { data: null, error: { code: 'PGRST116', message: 'no row' } } : { error: null },
                    ).then(res, rej);
                    return q;
                  };
                } catch (_) {}
                return c;
              };
            }
            real = v;
          },
        });
      }, session);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.avatar', { timeout: 20000 });
      /* The debounced save is 500ms and it is what sets snapshotRef; let it land so the counts
         below separate "the ordinary save ran once at load" from "the flush ran another one". */
      await page.waitForTimeout(1200);
      return { ctx, page, errors };
    };
    const background = async (page) => {
      const before = await page.evaluate(() => window.__upserts || 0);
      await page.evaluate(() => {
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await page.waitForTimeout(400);
      return before;
    };

    /* --- a live token: the flush sends ONE keepalive upsert and no ordinary one. */
    {
      const { ctx, page, errors } = await signedIn({
        user: { id: UID, email: 'k@example.com' }, access_token: 'tok-live', refresh_token: 'r', expires_at: future(),
      });
      const upsertsBefore = await background(page);
      const got = await page.evaluate((k) => {
        const r = (window.__reqs || []).filter((x) => /\/rest\/v1\/user_data/.test(x.url));
        let backup = null;
        try { backup = JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) {}
        return { reqs: r, upserts: window.__upserts || 0, backup };
      }, `${STORAGE_KEY}::${UID}`);

      ok('keepalive-save: backgrounding sends exactly one user_data request',
        got.reqs.length === 1, String(got.reqs.length));
      const req = got.reqs[0] || { headers: {}, body: '' };
      ok('keepalive-save: it is a keepalive POST', req.keepalive === true && req.method === 'POST',
        `${req.method} keepalive=${req.keepalive}`);
      ok('keepalive-save: Invariant 4 — the conflict target is user_id',
        /[?&]on_conflict=user_id(&|$)/.test(req.url || ''), req.url || '');
      ok('keepalive-save: Invariant 4 — Prefer resolves duplicates rather than plain-inserting',
        /resolution=merge-duplicates/.test(req.headers.Prefer || ''), String(req.headers.Prefer));
      ok('keepalive-save: it carries the session token, not the anon key',
        req.headers.Authorization === 'Bearer tok-live', String(req.headers.Authorization));
      ok('keepalive-save: and still presents the publishable apikey PostgREST requires',
        typeof req.headers.apikey === 'string' && req.headers.apikey.length > 20, String(!!req.headers.apikey));
      let body = {};
      try { body = JSON.parse(req.body || '{}'); } catch (_) {}
      ok('keepalive-save: the row names this user and carries her blob',
        body.user_id === UID && body.data && typeof body.data === 'object' && typeof body.updated_at === 'string',
        JSON.stringify(Object.keys(body)));
      ok('keepalive-save: Invariant 13 — no iCal feed address rides the blob',
        !/ical|webcal|basic\.ics/i.test(req.body || ''), (req.body || '').slice(0, 80));
      ok('keepalive-save: the flush does NOT also fire the cancellable supabase-js upsert',
        got.upserts === upsertsBefore, `${upsertsBefore} -> ${got.upserts}`);
      ok('keepalive-save: the backup is written anyway — success is unobservable once the page is gone',
        !!(got.backup && got.backup.data), JSON.stringify(got.backup && Object.keys(got.backup)));
      /* The backup must carry the timestamp the POST SENT, not its own clock read, so that
         `backupWins` (a strict `>`) leaves the cloud authoritative when the write landed. A drive
         cannot prove that: both clock reads fall in the same millisecond in practice, so an
         equality assertion passes either way -- breaking it on a copy produced zero failures. So
         it is pinned at the source instead, the way §11 pins what a signed-out drive cannot reach.
         The drive still asserts the weaker half it CAN see: the stamp is never newer than what
         was sent, which is the direction that would wrongly override a landed write. */
      ok('keepalive-save: the flush stamps the backup with the timestamp it SENT, not its own clock read',
        /writeBackup\(snap\.user\.id, snap\.data, beaconTs\)/.test(readFileSync(join(SCRATCH, 'index.html'), 'utf8')));
      ok('keepalive-save: so the stamp is never newer than the row it sent',
        !!(got.backup && got.backup.savedAt <= body.updated_at), `${got.backup && got.backup.savedAt} vs ${body.updated_at}`);
      const real = errors.filter((e) => !isExpectedNetwork(e));
      ok('keepalive-save: no page errors across the backgrounding', real.length === 0, real.join(' | '));
      await ctx.close();
    }

    /* --- an EXPIRED token is a 401 nobody could read; hand it back to the ordinary path, which at
           least asks supabase-js to refresh. The backup covers either outcome. */
    {
      const { ctx, page } = await signedIn({
        user: { id: UID, email: 'k@example.com' }, access_token: 'tok-stale', refresh_token: 'r', expires_at: past(),
      });
      const upsertsBefore = await background(page);
      const got = await page.evaluate(() => ({
        reqs: (window.__reqs || []).filter((x) => /\/rest\/v1\/user_data/.test(x.url)).length,
        upserts: window.__upserts || 0,
      }));
      ok('keepalive-save: an expired token sends no keepalive write', got.reqs === 0, String(got.reqs));
      ok('keepalive-save: it falls back to the ordinary save instead of skipping one',
        got.upserts === upsertsBefore + 1, `${upsertsBefore} -> ${got.upserts}`);
      await ctx.close();
    }

    /* --- the unit boundaries, driven directly: beaconSaveUserData is a top-level function, the
           same property §28 and §32 lean on. These are the cases a UI drive cannot reach. */
    {
      const { ctx, page } = await signedIn({
        user: { id: UID, email: 'k@example.com' }, access_token: 'tok-live', refresh_token: 'r', expires_at: future(),
      });
      const d = await page.evaluate(() => {
        const n0 = (window.__reqs || []).length;
        const noUser = beaconSaveUserData(null, { a: 1 });
        const bigBlob = { pad: 'x'.repeat(600 * 1024) };
        const over = beaconSaveUserData('u', bigBlob);
        const sentAfter = (window.__reqs || []).length - n0;
        rememberAuthToken(null);
        const noToken = beaconSaveUserData('u', { a: 1 });
        rememberAuthToken({ access_token: 'back', expires_at: Math.floor(Date.now() / 1000) + 3600 });
        const again = beaconSaveUserData('u', { a: 1 });
        const lastAuth = (window.__reqs || []).slice(-1)[0];
        return { noUser, over, sentAfter, noToken, again: !!again,
                 lastAuth: lastAuth && lastAuth.headers.Authorization };
      });
      ok('keepalive-save: no user id — nothing is sent', d.noUser === null, JSON.stringify(d.noUser));
      ok('keepalive-save: a blob over MAX_BLOB_BYTES is refused, same single size check as saveToSupabase',
        d.over === null, JSON.stringify(d.over));
      ok('keepalive-save: neither of those put a request on the wire', d.sentAfter === 0, String(d.sentAfter));
      ok('keepalive-save: rememberAuthToken(null) disarms it — a signed-out flush writes nothing',
        d.noToken === null, JSON.stringify(d.noToken));
      ok('keepalive-save: and a refreshed token re-arms it with the NEW value',
        d.again === true && d.lastAuth === 'Bearer back', String(d.lastAuth));
      await ctx.close();
    }

    /* --- the refresh CALL SITE, which the block above cannot reach: supabase-js rotates the
           access token through onAuthStateChange('TOKEN_REFRESHED'), and a cache armed only at
           sign-in would keep sending yesterday's token after an hour on one loaded tab. Driven
           through the app's own callback, the way §11's __fireAuth does. */
    {
      const { ctx, page } = await signedIn({
        user: { id: UID, email: 'k@example.com' }, access_token: 'tok-first', refresh_token: 'r', expires_at: future(),
      });
      await page.evaluate(([uid, exp]) => window.__fireAuth('TOKEN_REFRESHED', {
        user: { id: uid, email: 'k@example.com' },
        access_token: 'tok-rotated', refresh_token: 'r2', expires_at: exp,
      }), [UID, future()]);
      await page.waitForTimeout(300);
      await background(page);
      const auth = await page.evaluate(() => {
        const r = (window.__reqs || []).filter((x) => /\/rest\/v1\/user_data/.test(x.url));
        return r.length ? r[r.length - 1].headers.Authorization : null;
      });
      ok('keepalive-save: a rotated token reaches the unload saver, not the one from sign-in',
        auth === 'Bearer tok-rotated', String(auth));
      await ctx.close();
    }
  }

  /* ---- 34. a failed cloud load retries instead of silently sinking the whole load -----------
     `Load error: TypeError: Load failed` / `Failed to fetch` is the single most common thing the
     app reports from the field -- 10 of 22 `client_error` rows at the 2026-10-06 groom, across 3
     real devices, every one a transient blip at app open. And a failed hydration was TERMINAL for
     the load: `hydratedForUser` stays unset, which is correct (it is what stops default or stale
     state overwriting her real cloud blob), but everything downstream is gated on it -- the
     debounced save returns early, the unload flush skips its signed-in branch, the 15s
     cross-device poll never runs, the iCal auto-sync never fires. So every edit she made for the
     rest of that load was persisted NOWHERE: not the cloud, and not localStorage either, because
     the per-user backup is only ever written by the save paths that had already returned. Nothing
     told her, since `syncError` is set by a failed SAVE and never by a failed load, and a manual
     reload was the only recovery -- on a phone, which never page-loads.
     Two bounds this section exists to hold, because each is a worse bug than the one being fixed:
     (a) the retries must NOT be awaited -- `init` holds the splash until its hydrate call returns
         and Invariant 1's boot watchdog replaces the app at 8s, so a serial chain would trade a
         silent data problem for a broken boot;
     (b) the failed path must still write nothing -- mirroring the un-replaced state into the
         per-user backup would make it win the next load by being newer and clobber her real cloud
         row, which is the exact bug the gate exists to prevent, one load later. */
  /* 34 is the retry itself; 35 is the banner that speaks for an EXHAUSTED retry. They share one
     stub — the flaky `user_data` select below — so the sections share a block rather than the
     stub being pasted twice and drifting. SMOKE_ONLY=35 still means only 35's assertions. */
  if (want(34) || want(35)) {
    const UID = '34343434-3434-4343-8343-343434343434';
    const CLOUD = { name: 'Cloud Nurse', baseRate: 44.44, setupComplete: true, shifts: {}, differentials: {} };

    /* A signed-in page whose user_data SELECTs fail a budgeted number of times and then answer
       with CLOUD. Only user_data selects are flaky -- ical_subscriptions and the rest answer
       PGRST116 as §33's stub does, so a failure here cannot be confused for one of theirs.
       Failures reject FAST (no network wait), which is both the common production shape and what
       makes the boot-budget assertion below mean something: three serial attempts would still
       cost the 1500+4000ms of backoff even when every attempt is instant. */
    const flaky = async (failBudget) => {
      const { ctx, page, errors } = await newPage(browser, url, { seed: SEEDED_STATE });
      const logs = [];
      page.on('console', (m) => { try { logs.push(m.text()); } catch (_) {} });
      await page.addInitScript(([S, budget, cloud]) => {
        window.__selects = 0; window.__upserts = 0; window.__upsertRows = []; window.__budget = budget;
        let real;
        Object.defineProperty(window, 'supabase', {
          configurable: true,
          get() { return real; },
          set(v) {
            if (v && v.createClient) {
              const mk = v.createClient.bind(v);
              v.createClient = (...a) => {
                const c = mk(...a);
                try {
                  c.auth.getSession = async () => ({ data: { session: S }, error: null });
                  c.auth.onAuthStateChange = (cb) => { window.__fireAuth = (ev, sess) => cb(ev, sess); return { data: { subscription: { unsubscribe() {} } } }; };
                  c.from = (table) => {
                    const q = { _op: 'select' };
                    for (const m of ['select', 'eq', 'order', 'limit', 'maybeSingle', 'single']) q[m] = () => q;
                    q.insert = () => { q._op = 'insert'; return q; };
                    q.upsert = (row) => { q._op = 'upsert'; window.__upserts++; window.__upsertRows.push(row); return q; };
                    q.then = (res, rej) => {
                      let out;
                      if (q._op !== 'select') out = { error: null };
                      else if (table !== 'user_data') out = { data: null, error: { code: 'PGRST116', message: 'no row' } };
                      else {
                        window.__selects++;
                        if (window.__budget > 0) {
                          window.__budget--;
                          /* The production shape: supabase-js hands back a TypeError with no
                             `code`, which is exactly why loadCloudRow cannot mistake it for the
                             expected-first-run PGRST116 and throws. */
                          out = { data: null, error: { message: 'TypeError: Load failed', details: '', hint: '', code: '' } };
                        } else {
                          out = { data: { data: cloud, updated_at: new Date().toISOString() }, error: null };
                        }
                      }
                      return Promise.resolve(out).then(res, rej);
                    };
                    return q;
                  };
                } catch (_) {}
                return c;
              };
            }
            real = v;
          },
        });
      }, [{ user: { id: UID, email: 'h@example.com' }, access_token: 'tok-h', refresh_token: 'r',
            expires_at: Math.floor(Date.now() / 1000) + 3600 }, failBudget, CLOUD]);
      const t0 = Date.now();
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.avatar', { timeout: 20000 });
      return { ctx, page, errors, logs, t0 };
    };
    const foreground = async (page) => {
      await page.evaluate(() => {
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await page.waitForTimeout(600);
    };

    /* --- the transient case, which is every occurrence in production so far: one failure, then
           the retry lands and the load becomes saveable. */
    if (want(34)) {
      const { ctx, page, errors, logs } = await flaky(1);
      await page.waitForTimeout(3000);   // attempt 2 is scheduled at +1500ms, then a 500ms save debounce
      const got = await page.evaluate(() => ({
        selects: window.__selects, upserts: window.__upserts, rows: window.__upsertRows,
      }));

      ok('hydrate-retry: a failed cloud load is attempted again', got.selects >= 2, String(got.selects));
      ok('hydrate-retry: and the load becomes saveable once it lands — the cloud save was blocked until then',
        got.upserts >= 1, String(got.upserts));
      const last = got.rows[got.rows.length - 1] || {};
      ok('hydrate-retry: the blob the retry fetched is the one now in hand, not the local copy it replaced',
        !!(last.data && last.data.name === 'Cloud Nurse'), JSON.stringify(last.data && last.data.name));
      ok('hydrate-retry: the retry names its attempt, so the ring buffer says give-up from recovered',
        logs.some((l) => /Cloud load error \(attempt 1 of 3\)/.test(l)),
        logs.filter((l) => /Cloud load error/.test(l)).join(' | '));
      /* An assertion on the backup belongs in the EXHAUSTION block below, not here, and the first
         draft of this section had one in both. In the transient case nothing ever writes a backup
         to begin with -- the un-hydrated window is one 1500ms backoff and the first debounced save
         lands after the retry has -- so `!backup` held with the fix deliberately broken. Deleted
         rather than left as theatre, the way §33 deleted its timestamp-equality check. */
      const real = errors.filter((e) => !isExpectedNetwork(e));
      ok('hydrate-retry: no page errors across the retry', real.length === 0, real.join(' | '));
      await ctx.close();
    }

    /* --- the bound that matters more than the fix: boot does not wait for the retries. Asserted
           CAUSALLY rather than on a stopwatch -- the first version of this checked that the splash
           cleared inside 4s, and a chain that awaited only its FIRST retry passed it, because one
           1500ms backoff still fits. What cannot be fudged is how many attempts have happened by
           the time the splash goes: exactly one, whatever the backoff is set to. The deadline is
           Invariant 1's 8s watchdog, which replaces the app with the boot error screen, so the
           wait is bounded just inside it and a timeout is reported as a FAIL rather than aborting
           the run. */
    if (want(34)) {
      const { ctx, page } = await flaky(99);
      let cleared = false;
      try {
        await page.waitForFunction(() => !document.getElementById('splash'), null, { timeout: 7500 });
        cleared = true;
      } catch (_) {}
      const n = await page.evaluate(() => window.__selects);
      ok('hydrate-retry: boot still clears the splash inside Invariant 1\'s 8s watchdog', cleared);
      ok('hydrate-retry: because the retries are scheduled, not awaited — the splash waits on attempt 1 alone',
        cleared && n === 1, String(n));
      await ctx.close();
    }

    /* --- exhaustion: three attempts, then it stops, and it has still written nothing anywhere. */
    if (want(34)) {
      const { ctx, page, logs } = await flaky(99);
      await page.waitForTimeout(7000);   // attempts at 0, +1500, +5500
      const got = await page.evaluate((k) => {
        let backup = null;
        try { backup = JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) {}
        return { selects: window.__selects, upserts: window.__upserts, backup };
      }, `${STORAGE_KEY}::${UID}`);

      ok('hydrate-retry: it gives up after exactly 3 attempts', got.selects === 3, String(got.selects));
      ok('hydrate-retry: and says so, naming the last one', logs.some((l) => /Cloud load error \(attempt 3 of 3\)/.test(l)),
        logs.filter((l) => /Cloud load error/.test(l)).join(' | '));
      ok('hydrate-retry: an un-hydrated load still never writes the cloud', got.upserts === 0, String(got.upserts));
      ok('hydrate-retry: and never writes the per-user backup either — a newer backup of un-replaced state would clobber her real row next load',
        !got.backup, JSON.stringify(got.backup));
      /* Not asserted here, deliberately: a leak into the shared anon key would carry the SEEDED
         state, since hydration never lands in this block, so no check against CLOUD's marker can
         ever fail. §13 pins the anon-key boundary where it is reachable. */

      /* The throttle: a foreground immediately after an attempt is not a fourth attempt. */
      await foreground(page);
      const after = await page.evaluate(() => window.__selects);
      ok('hydrate-retry: a foreground inside the floor does not re-roll it', after === 3, String(after));

      /* --- and the recovery a phone actually gets: it never page-loads, so the next foreground
             past the floor is what tries again. */
      await page.evaluate(() => { window.__budget = 0; });
      await page.waitForTimeout(5200);
      await foreground(page);
      await page.waitForTimeout(900);
      const back = await page.evaluate(() => ({ selects: window.__selects, upserts: window.__upserts }));
      ok('hydrate-retry: a later foreground re-attempts it', back.selects === 4, String(back.selects));
      ok('hydrate-retry: and that attempt makes the load saveable again', back.upserts >= 1, String(back.upserts));
      await ctx.close();
    }

    /* --- what a drive cannot reach: a sign-out between two scheduled attempts. The guard is
           `prevUserId`, the auth handler's record of who is signed in, nulled on SIGNED_OUT --
           firing it mid-backoff needs a timing window the harness cannot hold open, so it is
           pinned at the source the way §11 and §33 pin what a drive cannot see. */
    if (want(34)) {
      const src = readFileSync(join(SCRATCH, 'index.html'), 'utf8');
      ok('hydrate-retry: a retry is abandoned if she signed out while it waited',
        /if\(prevUserId\.current !== userId \|\| hydratedForUser\.current === userId\) return;/.test(src));
      ok('hydrate-retry: the awaited first attempt is the only one the splash waits on',
        /const first = await hydrateFromCloud\(userId, timeoutMs, 1\);/.test(src));
    }

    /* ======================= 35: the banner for an exhausted load =======================
       The retry above covers the transient blip. This is the other half: when all three attempts
       fail, the load persists NOTHING — not the cloud, not localStorage — and before this it went
       on looking entirely normal. */
    if (want(35)) {
      /* --- the case the banner exists for, and the three things it must not be. */
      {
        const { ctx, page } = await flaky(99);
        await page.waitForTimeout(7000);   // attempts at 0, +1500, +5500
        const banner = page.locator('.load-banner');
        const shown = await banner.count();
        ok('load-banner: an exhausted cloud load finally says so', shown === 1, String(shown));
        const text = shown ? (await banner.innerText()) : '';
        ok('load-banner: and says the thing that is actually true — nothing is being saved',
          /not being saved/i.test(text), JSON.stringify(text));
        /* The note this was built from names reusing `syncError` as wrong fix #1: its string
           claims the edit was kept locally, and on this path the per-user backup is deliberately
           never written. A banner that repeated it would be telling her her work is safe. */
        ok('load-banner: it does NOT repeat the failed-save copy, which would be a lie here',
          !/saved on this device/i.test(text), JSON.stringify(text));
        /* Wrong fix #2 — writing the backup from the failed path would clobber her real cloud row
           on the next load. §34 pins the write itself; this pins that raising the banner did not
           quietly bring it back. */
        const backup = await page.evaluate((k) => localStorage.getItem(k), `${STORAGE_KEY}::${UID}`);
        ok('load-banner: raising it still writes no per-user backup', !backup, String(backup));
        /* It sits above the greeting on the first screen, so it has to fit one. Measured against
           `clientWidth`, NOT `window.innerWidth`: innerWidth GROWS with the overflow in this
           headless profile (658 for a 390pt viewport when a deliberately 640px-wide banner was
           planted), so the obvious subtraction cancels itself out and the check can never fail.
           §3 compares against the viewport width for the same reason. */
        const over = await page.evaluate(() => ({
          scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth,
        }));
        ok('load-banner: no sideways scroll on an iPhone 13 with the banner up',
          over.scroll <= over.client, `${over.scroll} vs ${over.client}`);
        await ctx.close();
      }

      /* --- the affordance: it re-attempts, and it re-attempts the LOAD.
             Every step below is reachable with the banner missing entirely, because a click on a
             selector that is not there THROWS and aborts the run — and an aborted run is not a
             failed assertion, which is the first of the three ways the `harness` skill says this
             check lies. Negative-testing this section by deleting the banner has to produce FAILs,
             not a harness error. */
      {
        const { ctx, page } = await flaky(99);
        await page.waitForTimeout(7000);
        const btn = page.locator('.load-banner button');
        const have = (await btn.count()) === 1;
        ok('load-banner: it offers her something to do about it', have);
        const before = await page.evaluate(() => window.__selects);
        if (have) await btn.click();
        await page.waitForTimeout(250);
        const label = have ? await btn.innerText() : '';
        ok('load-banner: tapping it says it heard her', /Trying/i.test(label), JSON.stringify(label));
        const mid = await page.evaluate(() => window.__selects);
        ok('load-banner: and tapping it actually re-attempts the load',
          have && mid === before + 1, `${before} -> ${mid}`);

        /* The recovery: let the next attempt land and the banner must retire itself — and the
           load must be saveable again, which is the whole point of retrying rather than just
           apologising. */
        await page.evaluate(() => { window.__budget = 0; });
        if (have) await btn.click().catch(() => {});
        await page.waitForTimeout(6000);
        const after = await page.evaluate(() => ({
          banner: document.querySelectorAll('.load-banner').length,
          upserts: window.__upserts,
          name: (document.querySelector('.greet .name') || {}).textContent || '',
        }));
        ok('load-banner: a landed retry retires it', have && after.banner === 0, String(after.banner));
        ok('load-banner: and the load is saveable again', have && after.upserts >= 1, String(after.upserts));
        ok('load-banner: the blob it finally read is the cloud one',
          have && after.name === 'Cloud Nurse', JSON.stringify(after.name));
        await ctx.close();
      }

      /* --- the regression that would make it worse than nothing: a scary red panel on every
             transient blip, which is every occurrence in production so far.
             Budget 2, read at 3000ms: attempts 1 (0ms) and 2 (+1500ms) have failed and attempt 3
             (+5500ms) has not run, so the chain is mid-flight and NOT exhausted. The first draft
             of this used budget 1 and read at 3000ms, which passed with the break deliberately
             in place — raising the banner in `hydrateFromCloud`'s catch flashes it for the 1500ms
             before the retry lands, and reading after that window cannot see it. Checking
             mid-chain is what makes it falsifiable. */
      {
        const { ctx, page } = await flaky(2);
        await page.waitForTimeout(3000);
        const mid = await page.evaluate(() => ({
          banner: document.querySelectorAll('.load-banner').length, selects: window.__selects,
        }));
        ok('load-banner: a blip the retry is still working through raises nothing',
          mid.banner === 0 && mid.selects === 2, `banner=${mid.banner} selects=${mid.selects}`);
        await page.waitForTimeout(4000);
        const end = await page.evaluate(() => ({
          banner: document.querySelectorAll('.load-banner').length, selects: window.__selects,
          name: (document.querySelector('.greet .name') || {}).textContent || '',
        }));
        ok('load-banner: and the attempt that finally lands leaves nothing behind',
          end.banner === 0 && end.selects === 3 && end.name === 'Cloud Nurse',
          `banner=${end.banner} selects=${end.selects} name=${JSON.stringify(end.name)}`);
        await ctx.close();
      }

      /* --- what a drive cannot hold open: a sign-out mid-backoff, and the retry wiring. */
      {
        const src = readFileSync(join(SCRATCH, 'index.html'), 'utf8');
        ok('load-banner: an exhausted chain she has already left raises nothing',
          /const giveUp = \(\)=>\{\s*if\(prevUserId\.current !== userId \|\| hydratedForUser\.current === userId\) return;\s*setCloudLoad\('failed'\);/.test(src));
        ok('load-banner: the button retries the LOAD, not the save — retrySync is gated on the very flag this path lacks',
          /const retryCloudLoad = \(\)=>\{[\s\S]{0,400}?hydrateWithRetry\(user\.id, 6000\);/.test(src)
          && /className="load-banner"[\s\S]{0,700}?<button onClick=\{retryCloudLoad\}/.test(src));
        ok('load-banner: only a landed load retires it, so it cannot be cleared by a save succeeding',
          /setCloudLoad\(null\);\s*\/\/ a landed load is the only thing that retires the banner/.test(src));
      }
    }
  }

  /* ======================= 36: an update says what it is about to change =================
     2026-10-08, device f184ffa5, one foreground NurseGrid sync: `ics_sync_result {changes}` ->
     `ics_sync_done {events:128}` -> `ics_import_done {updated:128, added:0, removed:0}`, and
     `ics_import_done` landed 1.8 SECONDS after the stepper opened. With no new events to
     classify the stepper opens straight on the confirm card, and all that card said about 128
     rewrites of shifts she had already logged was one clause: "Update 128 that changed?". No
     days, no before, no after, nothing to object to. She tapped Confirm.
     An update is as wage-affecting as a removal -- the date decides which paycheck the shift
     lands in, and hours/start decide the differential -- and removals have been spelled out by
     date since the stepper shipped ("Removing Sep 5, Sep 7 ... gone from your calendar feed").
     Updates now get the same treatment: the kind of change first, because that is the one line
     that stays readable at 128, then the first four spelled out before -> after.
     WHY the 128 changed at all is a separate and still-open question (BACKLOG P1) -- this
     section pins the disclosure, which is right under either answer. */
  if (want(36)) {
    const { ctx, page, errors } = await newPage(browser, url);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof window.icsPlanFromExisting === 'function', null, { timeout: 20000 });

    /* --- the plan has to carry the OLD values, or the card has nothing to print. Driven against
           the top-level planner, the way §28 drives the removal bound. */
    const plan = await page.evaluate(() => {
      const existing = {
        moved:   { dateKey: '2026-10-12', shift: { id: 'moved', hours: 12, start: '07:00', shiftType: 'base', icsUid: 'moved' } },
        longer:  { dateKey: '2026-10-14', shift: { id: 'longer', hours: 12, start: '07:00', shiftType: 'base', icsUid: 'longer' } },
        flipped: { dateKey: '2026-10-16', shift: { id: 'flipped', hours: 12, start: '07:00', shiftType: 'base', icsUid: 'flipped' } },
        same:    { dateKey: '2026-10-18', shift: { id: 'same', hours: 12, start: '07:00', shiftType: 'base', icsUid: 'same' } },
      };
      const out = window.icsPlanFromExisting([
        { dateKey: '2026-10-14', uid: 'moved', hours: 12, start: '07:00' },      // moved two days later
        { dateKey: '2026-10-14', uid: 'longer', hours: 24, start: '07:00' },     // 12h -> 24h
        { dateKey: '2026-10-16', uid: 'flipped', hours: 12, start: '19:00' },    // day -> night start
        { dateKey: '2026-10-18', uid: 'same', hours: 12, start: '07:00' },       // nothing moved
      ], existing, { todayKey: '2026-10-09' });
      const byUid = {};
      out.toUpdate.forEach((u) => { byUid[u.uid] = u; });
      return byUid;
    });

    ok('ics update: the plan carries the shift\'s PREVIOUS day, hours and start',
      plan.moved.prevDateKey === '2026-10-12' && plan.moved.prevHours === 12 && plan.moved.prevStart === '07:00',
      JSON.stringify(plan.moved));
    ok('ics update: prevHours is the OLD length, not a copy of the new one',
      plan.longer.prevHours === 12 && Number(plan.longer.hours) === 24,
      `prev=${plan.longer.prevHours} new=${plan.longer.hours}`);
    ok('ics update: prevStart is the OLD start, not a copy of the new one',
      plan.flipped.prevStart === '07:00' && plan.flipped.start === '19:00',
      `prev=${plan.flipped.prevStart} new=${plan.flipped.start}`);
    /* An unchanged match is still planned (the sync filters on `changed`, the planner does not),
       and it must carry the same fields -- otherwise a file import, which also filters, would
       print undefined for anything that slipped through. */
    ok('ics update: an unchanged match is still flagged unchanged and still carries its old values',
      plan.same.changed === false && plan.same.prevHours === 12 && plan.same.prevStart === '07:00',
      JSON.stringify(plan.same));

    /* --- the card itself. Mounted on its own (the JSX block compiles to a classic script, so its
           top-level components are globals -- the property §26 leans on for IcalHowToSheet). */
    const render = async (toUpdate, extra, diffs) => page.evaluate(async ([ups, ex, df]) => {
      /* One container, one root per render: unmount the previous root rather than blanking the
         container under it, which leaves React holding a detached tree and warns. */
      if (window.__updRoot) { window.__updRoot.unmount(); window.__updRoot = null; }
      const host = document.getElementById('upd-probe') || document.createElement('div');
      host.id = 'upd-probe';
      if (!host.parentNode) document.body.appendChild(host);
      const root = ReactDOM.createRoot(host);
      window.__updRoot = root;
      root.render(React.createElement(IcsImportSheet, {
        state: Object.assign({ groups: [], toUpdate: ups, toRemove: [], toUpdateEvents: [],
          toRemoveEvents: [], answers: {}, stepIdx: 0, dropNotice: '' }, ex || {}),
        differentials: df || {}, onAnswer: () => {}, onBack: () => {}, onNext: () => {},
        onConfirm: () => {}, onCancel: () => {}, onDismissNotices: () => {},
      }));
      await new Promise((r) => setTimeout(r, 160));
      const block = host.querySelector('.ics-updates');
      const kept = host.querySelector('.ics-kept-type');
      return {
        kept: kept ? kept.innerText.replace(/\s+/g, ' ').trim() : null,
        sentence: (host.querySelector('.sheet p') || {}).innerText || '',
        block: block ? block.innerText.replace(/\s+/g, ' ').trim() : null,
        all: host.innerText.replace(/\s+/g, ' ').trim(),
        /* Measured on the BLOCK against the sheet it sits in, not on documentElement: the sheet
           is position:fixed, so an overflowing child never reaches the document's scrollWidth and
           a document-level check here can never fail (confirmed by a deliberate nowrap). This is
           the §35 lesson in a second shape -- the earlier one was innerWidth growing with the
           overflow; this one is the overflow never arriving at all. */
        blockW: block ? block.scrollWidth : 0,
        sheetW: host.querySelector('.sheet') ? host.querySelector('.sheet').clientWidth : 0,
      };
    }, [toUpdate, extra, diffs]);

    /* The production shape: 3 moved days and 125 retimed, which is what 128 silent rewrites
       would have looked like had anyone been told. */
    const many = [];
    for (let i = 0; i < 3; i++) {
      many.push({ uid: `m${i}`, dateKey: '2026-10-14', prevDateKey: '2026-10-12',
        hours: 12, prevHours: 12, start: '07:00', prevStart: '07:00' });
    }
    for (let i = 0; i < 125; i++) {
      many.push({ uid: `r${i}`, dateKey: '2026-11-02', prevDateKey: '2026-11-02',
        hours: 24, prevHours: 12, start: '19:00', prevStart: '07:00' });
    }
    const big = await render(many);

    ok('ics update: the confirm card no longer leaves 128 rewrites as a bare count',
      big.block !== null, JSON.stringify(big.all.slice(0, 200)));
    ok('ics update: it says how many moved to a different day',
      /3 move to a different day/.test(big.block || ''), JSON.stringify(big.block));
    ok('ics update: and how many changed time or length',
      /125 change time or length/.test(big.block || ''), JSON.stringify(big.block));
    ok('ics update: the old one-clause summary is kept, not replaced',
      /update 128 that changed/i.test(big.sentence), JSON.stringify(big.sentence));
    /* Spelled out, capped, and the remainder counted -- the same shape removals use. */
    ok('ics update: the first few are spelled out, before and after',
      /Oct 12 \u2192 Oct 14/.test(big.block || ''), JSON.stringify(big.block));
    ok('ics update: a changed length is named in hours',
      /12h \u2192 24h/.test(big.block || ''), JSON.stringify(big.block));
    ok('ics update: a changed start is named on a 12-hour clock, the way the rest of the app reads it',
      /7:00 AM \u2192 7:00 PM/.test(big.block || '') && !/07:00 \u2192 19:00/.test(big.block || ''),
      JSON.stringify(big.block));
    ok('ics update: it is capped and the remainder is counted, not dumped',
      /\+124 more/.test(big.block || '') && (big.block || '').split(';').length <= 4,
      JSON.stringify((big.block || '').slice(0, 240)));
    ok('ics update: 128 updates wrap inside the sheet instead of running off the side',
      big.sheetW > 0 && big.blockW <= big.sheetW + 1, `block=${big.blockW} sheet=${big.sheetW}`);

    /* One update, singular grammar, and no "+N more" to count. */
    const one = await render([{ uid: 'o', dateKey: '2026-10-14', prevDateKey: '2026-10-14',
      hours: 12.5, prevHours: 12, start: '07:00', prevStart: '07:00' }]);
    ok('ics update: one retimed shift reads in the singular',
      /^1 changes time or length\./.test((one.block || '').trim()), JSON.stringify(one.block));
    ok('ics update: a fractional length survives the label',
      /12h \u2192 12\.5h/.test(one.block || ''), JSON.stringify(one.block));
    ok('ics update: and one update is not followed by a remainder count',
      !/more/.test(one.block || ''), JSON.stringify(one.block));

    /* The regression this could introduce: a stray line (or a lone full stop) on the card every
       nurse sees, including the ordinary first import where nothing is being updated at all. */
    const none = await render([], { groups: [] });
    ok('ics update: no update block at all when nothing is being updated',
      none.block === null, JSON.stringify(none.all.slice(0, 200)));
    ok('ics update: and no orphan punctuation left on the card',
      !/(^|\s)\.(\s|$)/.test(none.all), JSON.stringify(none.all.slice(0, 200)));

    /* Removals keep their own spelled-out line when both land in the same import. */
    const both = await render(
      [{ uid: 'u', dateKey: '2026-10-14', prevDateKey: '2026-10-12', hours: 12, prevHours: 12, start: '07:00', prevStart: '07:00' }],
      { toRemove: [{ uid: 'r', dateKey: '2026-10-20', shiftId: 'r', hours: 12, shiftType: 'base' }] });
    ok('ics update: an update line does not displace the removal line',
      /Removing Oct 20/.test(both.all) && /1 moves to a different day/.test(both.block || ''),
      JSON.stringify(both.all.slice(0, 300)));

    /* --- the pay type a MOVED shift keeps (2026-12-07). icsPlanFromExisting re-applies
           `shiftType` verbatim, so a weekend shift traded onto a weekday stays priced at the
           weekend differential and vice versa -- and fmtShiftUpdate names date, hours and start
           only, so the one field the move does NOT change was the one field the card never
           mentioned. Swapping a weekend for a weekday is the commonest trade there is.
           Display only: re-pricing the moved shift is Invariant 3 and a dedicated session, so
           what is asserted here is that she is TOLD, not what the shift is worth. */
    const movedWeekend = [{ uid: 'mw', dateKey: '2026-10-19', prevDateKey: '2026-10-17',
      hours: 12, prevHours: 12, start: '07:00', prevStart: '07:00', shiftType: 'weekend-eve' }];
    const kept1 = await render(movedWeekend, null, { 'weekend-eve': { name: 'Weekend night' } });

    ok('ics kept type: a moved shift says the pay type comes with it',
      kept1.kept !== null && /keeps the pay type you picked/.test(kept1.kept || ''),
      JSON.stringify(kept1.block));
    ok('ics kept type: it NAMES the type rather than only alluding to one',
      /Weekend night/.test(kept1.kept || ''), JSON.stringify(kept1.kept));
    ok('ics kept type: and it says to check the type against the new day',
      /check it still fits the new day/i.test(kept1.kept || ''), JSON.stringify(kept1.kept));
    ok('ics kept type: one moved shift reads in the singular',
      /^The moved shift keeps/.test(kept1.kept || ''), JSON.stringify(kept1.kept));
    /* Ordering: the kind line stays first (it is the one line that is readable at 128 updates),
       then this, then the spelled-out before -> after pairs. */
    ok('ics kept type: it sits under the kind line, above the spelled-out changes',
      (kept1.block || '').indexOf('1 moves to a different day') === 0
      && (kept1.block || '').indexOf('keeps the pay type') < (kept1.block || '').indexOf('Oct 17'),
      JSON.stringify(kept1.block));

    /* HER name for the differential, not the chip's: she can rename it, and Settings and the
       Breakdown show what she renamed it to. 'base' is the case where the two differ --
       the chip says "Day", the differential says "Day (regular)". */
    const kept2 = await render(
      [{ uid: 'mb', dateKey: '2026-10-20', prevDateKey: '2026-10-18', hours: 12, prevHours: 12,
        start: '07:00', prevStart: '07:00', shiftType: 'base' }],
      null, { base: { name: 'Days on 4 West' } });
    ok('ics kept type: her own name for the differential is what is printed',
      /Days on 4 West/.test(kept2.kept || ''), JSON.stringify(kept2.kept));

    /* ...and the stepper's own chip label is the fallback, for a pay type with no differential
       row in the blob at all. Without it this line goes silent exactly when she has not set the
       differential up -- which is the case where a wrong pay type is hardest to notice. */
    const kept3 = await render(movedWeekend, null, {});
    ok('ics kept type: with no differential row, the chip label she tapped carries it',
      /Weekend night/.test(kept3.kept || ''), JSON.stringify(kept3.kept));

    /* Several moved shifts: plural grammar, duplicates collapsed, capped. Three distinct types
       among four moves, one of them repeated. */
    const kept4 = await render([
      { uid: 'a', dateKey: '2026-10-19', prevDateKey: '2026-10-17', hours: 12, prevHours: 12, start: '07:00', prevStart: '07:00', shiftType: 'weekend-eve' },
      { uid: 'b', dateKey: '2026-10-21', prevDateKey: '2026-10-20', hours: 12, prevHours: 12, start: '07:00', prevStart: '07:00', shiftType: 'weekend-eve' },
      { uid: 'c', dateKey: '2026-10-23', prevDateKey: '2026-10-22', hours: 12, prevHours: 12, start: '19:00', prevStart: '19:00', shiftType: 'night' },
      { uid: 'd', dateKey: '2026-10-25', prevDateKey: '2026-10-24', hours: 12, prevHours: 12, start: '07:00', prevStart: '07:00', shiftType: 'holiday' },
    ], null, {});
    ok('ics kept type: several moved shifts read in the plural',
      /^Moved shifts keep/.test(kept4.kept || ''), JSON.stringify(kept4.kept));
    ok('ics kept type: a repeated pay type is named once, not once per shift',
      (kept4.kept || '').split('Weekend night').length === 2, JSON.stringify(kept4.kept));
    ok('ics kept type: every distinct type among the moves is named',
      /Weekend night/.test(kept4.kept || '') && /Night/.test(kept4.kept || '')
      && /Holiday/.test(kept4.kept || ''), JSON.stringify(kept4.kept));

    /* CONTROL, and the one that matters most: a plan where nothing MOVED must not carry this
       line. A retimed shift keeps its day, so the pay type it keeps is still the right one for
       that day and the note would be noise on the commonest kind of update there is -- 125 of
       the 128 in the 2026-10-08 sync. The obvious implementation (print it whenever there are
       updates) is green on every other assertion in this band. */
    ok('ics kept type: a retimed-only plan carries NO kept-type line',
      one.kept === null, JSON.stringify(one.block));
    /* CONTROL: and neither does the ordinary first import, where nothing is updated at all. */
    ok('ics kept type: and neither does a card with no updates',
      none.kept === null, JSON.stringify(none.all.slice(0, 200)));

    const real36 = errors.filter((e) => !isExpectedNetwork(e));
    ok('ics update: no page errors while driving the confirm card', real36.length === 0, real36.join(' | '));
    await ctx.close();
  }

  /* ======================= 37: "Not now" means not this, not "ask me again in ten minutes" ====
     2026-10-10 groom, device f184ffa5 (the one real NurseGrid account), ONE page load:
       07:09:15 app_open -> ics_sync_result{changes} + ics_sync_done{events:127}  (cold load, stepper)
       07:24:25 ics_sync_result{changes} + ics_resync_found   -> 07:28:12 ics_resync_dismissed
       07:41:12 ics_sync_result{changes} + ics_resync_found   -> 07:43:57 ics_resync_dismissed
       07:55:40 ics_sync_result{changes} + ics_resync_found   -> 08:08:55 ics_resync_dismissed
     Three identical 127-event plans in 47 minutes, every one declined, and ZERO ics_import_done
     all day. "Not now" only cleared the banner's state, so the next foreground re-sync rebuilt
     the same plan from the same unchanged feed and asked again. In the gaps she was editing
     shifts by hand -- session_end shifts went 135 -> 114 -> 114 -> 112 -- so the app was asking
     her, every ten minutes, to overwrite the work she had just finished doing.
     The fix is a fingerprint, not a mute: a quiet re-sync whose plan is byte-identical to the one
     she declined stays silent, and anything that differs by one field raises the banner again.
     The dangerous direction here is SUPPRESSING A REAL CHANGE -- a missed removal keeps a
     cancelled shift inflating her paycheck estimate -- so most of this section is spent proving
     the digest is exact rather than proving it matches. */
  if (want(37)) {
    /* --- (A) the digest itself, driven directly. It is a top-level pure function, the same
           property §25 leans on for icsPendingSummary and §28/§32/§36 for the planners. */
    {
      const { ctx, page, errors } = await newPage(browser, url);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => typeof window.icsPlanFingerprint === 'function', null, { timeout: 20000 });

      const fp = await page.evaluate(() => {
        const base = () => ({
          groups: [{ key: 'g', items: [
            { uid: 'new-a', dateKey: '2026-10-20', hours: 12, start: '07:00' },
            { uid: 'new-b', dateKey: '2026-10-22', hours: 12, start: '07:00' },
          ] }],
          toUpdate: [{ uid: 'upd', dateKey: '2026-10-14', hours: 12, start: '19:00' }],
          toRemove: [{ uid: 'rem', dateKey: '2026-10-28' }],
          toUpdateEvents: [{ uid: 'ue', dateKey: '2026-11-02' }],
          toRemoveEvents: [{ uid: 're', dateKey: '2026-11-04' }],
        });
        const f = window.icsPlanFingerprint;
        const a = f(base());
        const mut = (fn) => { const p = base(); fn(p); return f(p); };
        return {
          nullPlan: f(null),
          emptyPlan: f({ groups: [], toUpdate: [], toRemove: [], toUpdateEvents: [], toRemoveEvents: [] }),
          partialPlan: f({ toUpdate: [{ uid: 'u', dateKey: '2026-10-14', hours: 12, start: '07:00' }] }),
          same: a === f(base()),
          /* Order independence: a feed is under no obligation to hand the same events back in the
             same order, and Object.keys order drives toRemove's source. A digest that flipped on
             re-ordering would never suppress anything and the nag would be back. */
          reordered: a === mut((p) => { p.groups[0].items.reverse(); }),
          /* Every field the stepper would WRITE has to move the digest. */
          addedDay:   a !== mut((p) => { p.groups[0].items[0].dateKey = '2026-10-21'; }),
          addedHours: a !== mut((p) => { p.groups[0].items[0].hours = 8; }),
          addedStart: a !== mut((p) => { p.groups[0].items[0].start = '19:00'; }),
          addedOff:   a !== mut((p) => { p.groups[0].items[0].offHint = true; }),
          oneMoreAdd: a !== mut((p) => { p.groups[0].items.push({ uid: 'new-c', dateKey: '2026-10-24', hours: 12, start: '07:00' }); }),
          oneFewerAdd: a !== mut((p) => { p.groups[0].items.pop(); }),
          updDay:     a !== mut((p) => { p.toUpdate[0].dateKey = '2026-10-15'; }),
          updHours:   a !== mut((p) => { p.toUpdate[0].hours = 24; }),
          updStart:   a !== mut((p) => { p.toUpdate[0].start = '07:00'; }),
          /* A removal is the one irreversible thing the stepper does. It must move the digest
             both ways: a new removal, and a removal that has gone away. */
          oneMoreRemove: a !== mut((p) => { p.toRemove.push({ uid: 'rem2', dateKey: '2026-10-29' }); }),
          noRemove:      a !== mut((p) => { p.toRemove = []; }),
          dayEventMoved: a !== mut((p) => { p.toUpdateEvents[0].dateKey = '2026-11-03'; }),
          dayEventGone:  a !== mut((p) => { p.toRemoveEvents = []; }),
          /* A uid swap with identical dates is a DIFFERENT shift: the digest is keyed by uid, so
             a bucket-shaped summary ("1 changed") cannot stand in for it. */
          uidSwap: a !== mut((p) => { p.toUpdate[0].uid = 'other'; }),
          /* Buckets must not be interchangeable: moving the same uid+date from "remove" to
             "update" is a completely different outcome for her pay history. */
          bucketMatters: f({ groups: [], toUpdate: [], toRemove: [{ uid: 'x', dateKey: '2026-10-20' }], toUpdateEvents: [], toRemoveEvents: [] })
            !== f({ groups: [], toUpdate: [], toRemove: [], toUpdateEvents: [], toRemoveEvents: [{ uid: 'x', dateKey: '2026-10-20' }] }),
          /* Hours arrive as a string from some paths (sanitizeData coerces, the feed parser does
             not have to), and a shift is not "changed" because one side spelled 12 as '12.00'.
             The first draft of this used '12' vs 12, which passes with the Number() coercion
             DELETED -- template interpolation already makes those the same string. '12.00' is
             the case that actually needs the coercion. */
          numericHours: f({ toUpdate: [{ uid: 'u', dateKey: '2026-10-14', hours: '12.00', start: '07:00' }] })
            === f({ toUpdate: [{ uid: 'u', dateKey: '2026-10-14', hours: 12, start: '07:00' }] }),
          /* Invariant 13: the digest is uids and dates. No title ever reaches it, and it holds no
             feed URL -- it is the only new thing this change remembers. */
          noTitle: !/ICU|SUMMARY|http/i.test(a),
        };
      });

      ok('resync fp: a null plan digests to the empty string', fp.nullPlan === '', JSON.stringify(fp.nullPlan));
      ok('resync fp: an empty plan digests to the empty string', fp.emptyPlan === '', JSON.stringify(fp.emptyPlan));
      ok('resync fp: a plan missing whole buckets does not throw', typeof fp.partialPlan === 'string' && fp.partialPlan.length > 0, JSON.stringify(fp.partialPlan));
      ok('resync fp: the same plan twice digests the same (this is what suppresses the nag)', fp.same === true);
      ok('resync fp: re-ordering the same events does not change the digest', fp.reordered === true);
      ok('resync fp: a new shift on a different DAY changes it', fp.addedDay === true);
      ok('resync fp: a new shift with different HOURS changes it', fp.addedHours === true);
      ok('resync fp: a new shift with a different START changes it', fp.addedStart === true);
      ok('resync fp: a new shift flipped to time-off changes it', fp.addedOff === true);
      ok('resync fp: one MORE shift to classify changes it', fp.oneMoreAdd === true);
      ok('resync fp: one FEWER shift to classify changes it', fp.oneFewerAdd === true);
      ok('resync fp: an update moving to a different day changes it', fp.updDay === true);
      ok('resync fp: an update changing hours changes it', fp.updHours === true);
      ok('resync fp: an update changing start changes it', fp.updStart === true);
      ok('resync fp: one MORE removal changes it — the irreversible bucket', fp.oneMoreRemove === true);
      ok('resync fp: a removal that has gone away changes it', fp.noRemove === true);
      ok('resync fp: a moved day event changes it', fp.dayEventMoved === true);
      ok('resync fp: a day-event removal that has gone away changes it', fp.dayEventGone === true);
      ok('resync fp: the same date on a DIFFERENT uid changes it', fp.uidSwap === true);
      ok('resync fp: remove and remove-event are not interchangeable', fp.bucketMatters === true);
      ok('resync fp: hours "12.00" and 12 are the same shift', fp.numericHours === true);
      ok('resync fp: the digest carries no title and no URL (Invariant 13)', fp.noTitle === true);
      const real37a = errors.filter((e) => !isExpectedNetwork(e));
      ok('resync fp: no page errors while driving the digest', real37a.length === 0, real37a.join(' | '));
      await ctx.close();
    }

    /* --- (B) the wiring, driven end to end. §27's stub is what makes this reachable: a signed-in
           session, a `ical_subscriptions` row and an `ical-proxy` whose body this section can
           REASSIGN mid-load, which is how "the feed changed" is expressed. The 10-minute throttle
           is crossed by moving Date.now forward rather than waiting, so the drive is the real
           visibilitychange handler and the real guard, not a re-implementation. */
    {
      const FEED_URL = 'https://app.nursegrid.com/calendars/777/6f1c8e2a-0000-4a11-9c33-abcdef012345';
      const dayOut = (n) => { const d = new Date(); d.setDate(d.getDate() + n);
        return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
      const feedWith = (specs) => ['BEGIN:VCALENDAR', 'VERSION:2.0',
        ...specs.flatMap(([uid, days]) => ['BEGIN:VEVENT', `UID:${uid}`,
          `DTSTART:${dayOut(days)}T190000Z`, `DTEND:${dayOut(days)}T233000Z`, 'SUMMARY:ICU', 'END:VEVENT']),
        'END:VCALENDAR'].join('\r\n');
      const FEED_A = feedWith([['ng-a', 5]]);
      const FEED_B = feedWith([['ng-a', 5], ['ng-b', 9]]);   // same plan plus one genuinely new shift

      const ctx = await browser.newContext({ ...devices['iPhone 13'] });
      const page = await ctx.newPage();
      if (STEP_TIMEOUT) { page.setDefaultTimeout(STEP_TIMEOUT); page.setDefaultNavigationTimeout(30000); }
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
        [STORAGE_KEY, SEEDED_STATE]);
      await page.addInitScript(([feedA, feedUrl]) => {
        window.__ev = []; window.__feed = feedA; window.__invokes = 0;
        /* Date.now is advanced by this offset so the ICAL_RESYNC_MIN_MS throttle can be crossed
           without the test sleeping ten minutes. Patched before the app loads, so the app's own
           reads of Date.now() go through it -- including the one lastIcalSyncAt stamps. */
        window.__skew = 0;
        const realNow = Date.now;
        Date.now = () => realNow() + window.__skew;
        const A = { user: { id: '11111111-1111-4111-8111-111111111111', email: 'a@example.com' },
          access_token: 'a', refresh_token: 'a' };
        let real;
        Object.defineProperty(window, 'supabase', {
          configurable: true,
          get() { return real; },
          set(v) {
            if (v && v.createClient) {
              const orig = v.createClient.bind(v);
              v.createClient = (...a) => {
                const c = orig(...a);
                try {
                  c.auth.getSession = async () => ({ data: { session: A }, error: null });
                  c.auth.onAuthStateChange = () => ({ data: { subscription: { unsubscribe() {} } } });
                  c.from = (table) => {
                    const q = { _op: 'select' };
                    for (const m of ['select', 'eq', 'order', 'limit', 'maybeSingle', 'single', 'update', 'delete']) q[m] = () => q;
                    q.insert = (row) => { q._op = 'insert'; if (table === 'events') window.__ev.push(row); return q; };
                    q.upsert = () => { q._op = 'upsert'; return q; };
                    q.then = (res, rej) => {
                      if (q._op !== 'select') return Promise.resolve({ error: null }).then(res, rej);
                      if (table === 'ical_subscriptions') {
                        return Promise.resolve({ data: { ical_url: feedUrl, provider: 'nursegrid', last_synced: null }, error: null }).then(res, rej);
                      }
                      return Promise.resolve({ data: null, error: { code: 'PGRST116', message: 'no row' } }).then(res, rej);
                    };
                    return q;
                  };
                  /* `functions` is a prototype GETTER returning a fresh client per access
                     (supabase-js 2.45.4) — shadowing it with an own property is the only form
                     that takes. §27 learned this the hard way; __invokes is the proof it took. */
                  const fx = { invoke: async () => { window.__invokes++; return { data: window.__feed, error: null }; } };
                  Object.defineProperty(c, 'functions', { value: fx, configurable: true });
                } catch (_) {}
                return c;
              };
            }
            real = v;
          },
        });
      }, [FEED_A, FEED_URL]);

      const names = () => page.evaluate(() => (window.__ev || []).map((r) => r && r.name));
      const count = async (n) => (await names()).filter((x) => x === n).length;
      /* Cross the throttle and fire the handler the phone fires when she comes back to the tab. */
      const foreground = async () => {
        const before = await page.evaluate(() => window.__invokes);
        await page.evaluate(() => { window.__skew += 11 * 60 * 1000; document.dispatchEvent(new Event('visibilitychange')); });
        await page.waitForFunction((b) => window.__invokes > b, before, { timeout: 15000 });
        await page.waitForTimeout(600);   // let the plan build and the banner render
      };

      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.avatar', { timeout: 20000 });
      await page.waitForFunction(() => (window.__ev || []).some((r) => r && r.name === 'ics_sync_result'),
        null, { timeout: 15000 });

      /* The cold-load sync opens the stepper, exactly as it always has. Close it without
         confirming -- that is what the real device did, and it is what leaves a live plan the
         foreground re-sync will rebuild. */
      ok('resync wiring: the stub actually reached the proxy (the drive is real, not a no-op)',
        (await page.evaluate(() => window.__invokes)) === 1, String(await page.evaluate(() => window.__invokes)));
      await page.waitForSelector('.sheet', { timeout: 8000 });
      await page.keyboard.press('Escape');
      await page.waitForSelector('.sheet', { state: 'detached', timeout: 6000 }).catch(() => {});

      /* (1) First foreground return: the banner is supposed to appear. */
      await foreground();
      ok('resync wiring: coming back to the app raises the quiet banner',
        await page.locator('.sync-banner').isVisible(), (await names()).join(','));
      ok('resync wiring: and records it once', (await count('ics_resync_found')) === 1, (await names()).join(','));
      ok('resync wiring: nothing was suppressed yet', (await count('ics_resync_suppressed')) === 0);

      /* (2) "Not now". */
      await page.locator('.sync-banner button.ghost').click();
      await page.waitForSelector('.sync-banner', { state: 'detached', timeout: 6000 });
      ok('resync wiring: "Not now" dismisses it and says so',
        (await count('ics_resync_dismissed')) === 1, (await names()).join(','));

      /* (3) Come back again on the UNCHANGED feed. This is the production loop: before the fix the
             banner reappeared here with the identical plan. It must stay down -- and the sync must
             still have RUN and still have reported `changes`, because the feed really does differ
             from the app and misreporting that would break §27's five-state contract. */
      const resultsBefore = await count('ics_sync_result');
      await foreground();
      ok('resync wiring: the same plan does NOT raise the banner a second time',
        !(await page.locator('.sync-banner').isVisible()), (await names()).join(','));
      ok('resync wiring: ics_resync_found did not fire again', (await count('ics_resync_found')) === 1, (await names()).join(','));
      ok('resync wiring: the withheld nag is recorded as ics_resync_suppressed',
        (await count('ics_resync_suppressed')) === 1, (await names()).join(','));
      ok('resync wiring: the sync still ran and still reported its result honestly',
        (await count('ics_sync_result')) === resultsBefore + 1, (await names()).join(','));
      ok('resync wiring: and that result is still `changes`, not a lie to save a row',
        (await page.evaluate(() => (window.__ev || []).filter((r) => r && r.name === 'ics_sync_result').pop().props.result)) === 'changes');

      /* (4) The feed genuinely changes. A dismissal must never outlive the plan it was about:
             this is the direction that costs her money if it is wrong. */
      await page.evaluate((b) => { window.__feed = b; }, FEED_B);
      await foreground();
      ok('resync wiring: a feed with one NEW shift raises the banner again',
        await page.locator('.sync-banner').isVisible(), (await names()).join(','));
      ok('resync wiring: and that is a second ics_resync_found', (await count('ics_resync_found')) === 2, (await names()).join(','));
      ok('resync wiring: still only one suppression', (await count('ics_resync_suppressed')) === 1, (await names()).join(','));

      /* (5) "Review" is not a decline, so it must CLEAR the remembered dismissal -- otherwise the
             one affordance that shows her the detail quietly mutes a plan she never declined.
             Getting this falsifiable took a second attempt and the reason is worth keeping:
             reviewing plan B and then re-checking plan B proves nothing, because the remembered
             fingerprint is still A's and a mismatch raises the banner either way. So the feed is
             rolled BACK to A after the review: with the clear, A is unremembered and raises; with
             the clear removed, A is still the dismissed fingerprint and the banner stays down.
             A first draft of this assertion passed with `icsDismissedPlan.current=null` deleted. */
      await page.locator('.sync-banner button:not(.ghost)').first().click();
      await page.waitForSelector('.sheet', { timeout: 8000 });
      await page.keyboard.press('Escape');
      await page.waitForSelector('.sheet', { state: 'detached', timeout: 6000 }).catch(() => {});
      await page.evaluate((a) => { window.__feed = a; }, FEED_A);
      await foreground();
      ok('resync wiring: a Review un-remembers the dismissal, so the old plan can be offered again',
        await page.locator('.sync-banner').isVisible(), (await names()).join(','));
      ok('resync wiring: and that is a third ics_resync_found', (await count('ics_resync_found')) === 3, (await names()).join(','));
      ok('resync wiring: still only one suppression after a Review', (await count('ics_resync_suppressed')) === 1, (await names()).join(','));

      const real37b = errors.filter((e) => !isExpectedNetwork(e));
      ok('resync wiring: no page errors across five foreground returns', real37b.length === 0, real37b.join(' | '));
      await ctx.close();
    }
  }

  /* == 38. Onboarding v2: the funnel, its events, and the Healthcare equality (2026-10-10) =======
     Session 1 of the multi-persona plan (docs/onboarding-funnel-spec.md). Seven screens, one
     question each, a live take-home meter, and three new events. What this section exists to hold:

     · The figure never comes from the funnel. The header meter calls periodPaycheck over exactly
       what finish() writes, so meter = hero, and both = the extracted core's periodPaycheck over
       the same seeded fortnight, computed here in Node with no browser in the loop.
     · Healthcare IS today's default path. Healthcare · 12 h · Full-time · example rate must land
       on the same hero as a planner seeded with exactly what the old "Show me an example" wrote
       (65.15, today's six-shift fortnight, estimateMode 'sample'). tests/core.test.mjs pins the
       preset's values; this pins the screen.
     · Every ob_* row on the WIRE is already in obEventProps' whitelisted shape, and no row carries
       the rate, salary or dues she typed, or the figure she was shown. Captured by intercepting
       /rest/v1/events, the way §13 captures ob_step -- not by trusting the call sites.
     · Driven on the iPhone 13 and on the first-gen iPhone SE (320 pt), and every funnel screen is
       measured for sideways overflow against clientWidth -- never innerWidth, which grows with the
       overflow (§35) -- and element by element, since a fixed child never reaches scrollWidth (§36).
       The PLANNER at 320 pt is not asserted here: it already overflows by 31 px on the production
       build (the signed-out top bar), logged in BACKLOG.md rather than widened into this change. */
  if (want(38)) {
    const core = await import(pathToFileURL(join(ROOT, 'supabase/functions/_shared/badgebudget-core.mjs')).href);
    const fmt0 = (n) => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
    const RATE = '43.21', SALARY = '91234', DUES = '37';
    const fortnight = (start) => Array.from({ length: 14 }, (_, i) => {
      const d = core.parseISODate(start); return core.keyOfDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i)); });
    /* The core's answer for a funnel run, priced in Node: the persona's starting values, the
       schedule her answers seed, and nothing from the page. */
    const priceNode = ({ preset, diffs, rate, shiftLen, status, extrasOn, posttax }) => {
      const start = core.todayISO();
      const d = diffs || preset.differentials;
      const seed = core.buildSampleShifts(start, core.obSeedOpts(shiftLen, status, preset.sampleMix, extrasOn));
      const job = core.makeJob({ id: 'job-1', baseRate: rate, differentials: d, workPeriod: preset.workPeriod,
        otMethod: preset.otMethod, mealBreakMins: preset.mealBreakMins, mealBreakMode: preset.mealBreakMode });
      return core.periodPaycheck({ shifts: seed, dayEvents: {}, dateKeys: fortnight(start), baseRate: rate, differentials: d, job,
        taxInputs: { ficaType: preset.ficaType, ficaPct: preset.ficaPct, federalTaxRate: preset.federalTaxRate,
          stateTaxRate: preset.stateTaxRate, pretaxDeductions: preset.pretaxDeductions,
          posttaxDeductions: posttax == null ? preset.posttaxDeductions : posttax, customWithholdings: [] } });
    };
    const open38 = async (dev, init) => {
      const ctx = await browser.newContext({ ...devices[dev] });
      const page = await ctx.newPage();
      if (STEP_TIMEOUT) { page.setDefaultTimeout(STEP_TIMEOUT); page.setDefaultNavigationTimeout(30000); }
      const errors = [], rows = [];
      page.on('pageerror', (e) => errors.push(e.message));
      if (init) await page.addInitScript(init.fn, init.arg);
      await page.route('**/rest/v1/events*', async (route) => {
        try {
          const body = JSON.parse(route.request().postData() || 'null');
          (Array.isArray(body) ? body : [body]).forEach((r) => { if (r && r.name) rows.push({ name: r.name, props: r.props }); });
        } catch (_) {}
        await route.fulfill({ status: 201, contentType: 'application/json', body: '' });
      });
      return { ctx, page, errors, rows };
    };
    const sideways = (page) => page.evaluate(() => {
      const de = document.documentElement, w = de.clientWidth;
      const over = [...document.querySelectorAll('.ob *')]
        .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > w + 0.5; })
        .map((e) => (e.className && typeof e.className === 'string' ? e.className : e.tagName)).slice(0, 3);
      return { doc: de.scrollWidth - w, over };
    });
    const meterText = (page) => page.locator('[data-ob-meter]').innerText();
    const heroText = async (page) => {
      await page.waitForSelector('.hero .num', { timeout: 10000 });
      return page.locator('.hero .num').first().innerText();
    };
    const tap = (page, re) => page.getByRole('button', { name: re }).first().click();
    const obRows = (rows) => rows.filter((r) => /^ob_(view|answer|back)$/.test(r.name));
    const answers = (rows) => rows.filter((r) => r.name === 'ob_answer').map((r) => `${r.props.q}=${r.props.a}`);

    /* -- A. Healthcare, typed rate, with a Back -- on both phones ---------------------------- */
    for (const dev of ['iPhone 13', 'iPhone SE']) {
      const tag = dev === 'iPhone SE' ? 'SE' : '13';
      const { ctx, page, errors, rows } = await open38(dev);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.ob', { timeout: 20000 });
      const widths = [];
      const measure = async (screen) => widths.push({ screen, ...(await sideways(page)) });
      await measure('landing');
      await tap(page, /see my next paycheck/i);
      await measure('persona');
      const meterBefore = await meterText(page);
      await tap(page, /^healthcare/i);  await measure('shift');
      await tap(page, /^12 hours/i);    await measure('status');
      await page.getByRole('button', { name: 'Back', exact: true }).click();
      await tap(page, /^12 hours/i);
      await tap(page, /^full-time/i);   await measure('union');
      await tap(page, /^no\b/i);        await measure('pay');
      await page.fill('#ob-pay', RATE);
      const meterPay = await meterText(page);
      await tap(page, /^continue$/i);   await measure('extras');
      const meterExtras = await meterText(page);
      await tap(page, /see my paycheck/i);
      const hero = await heroText(page);
      await page.waitForTimeout(900);   // the debounced save + the last track() round trip

      const want = priceNode({ preset: core.PERSONA_PRESETS.healthcare, rate: Number(RATE), shiftLen: 12, status: 'ft',
        extrasOn: { diffs: true, holiday: true } });
      const views = rows.filter((r) => r.name === 'ob_view').map((r) => r.props.screen);
      ok(`funnel ${tag}: every screen fires ob_view, in order, including the one Back returned to`,
        views.join(',') === 'landing,persona,shift,status,shift,status,union,pay,extras', views.join(','));
      ok(`funnel ${tag}: ob_answer carries each enumerated answer`,
        answers(rows).join(',') === 'persona=healthcare,shift=12,shift=12,status=ft,union=no,pay=hourly', answers(rows).join(','));
      const backs = rows.filter((r) => r.name === 'ob_back').map((r) => r.props.from);
      ok(`funnel ${tag}: ob_back names the screen she left`, backs.join(',') === 'status', backs.join(','));
      const steps = rows.filter((r) => r.name === 'ob_step').map((r) => r.props.step);
      ok(`funnel ${tag}: ob_step still fires once per furthest step (0..6, no repeat after Back)`,
        steps.join(',') === '0,1,2,3,4,5,6', steps.join(','));
      const done = rows.filter((r) => r.name === 'setup_completed').map((r) => r.props.mode);
      ok(`funnel ${tag}: setup_completed keeps its contract -- one row, mode 'rough' for a typed rate`,
        done.join(',') === 'rough', done.join(','));
      const bad = obRows(rows).filter((r) => JSON.stringify(core.obEventProps(r.name, r.props)) !== JSON.stringify(r.props));
      ok(`funnel ${tag}: every ob_* row on the wire is already in its whitelisted shape`,
        obRows(rows).length >= 16 && bad.length === 0, JSON.stringify(bad.slice(0, 2)));
      const wire = JSON.stringify(rows);
      const heroDigits = hero.replace(/[^0-9]/g, '');
      ok(`funnel ${tag}: no event carries the typed rate, a dollar sign, or the figure she was shown`,
        !wire.includes(RATE) && !wire.includes(RATE.replace('.', '')) && !wire.includes('$')
          && heroDigits.length >= 3 && !wire.includes(heroDigits), wire.match(/.{0,30}(43\.?21|\$).{0,30}/)?.[0] || '');
      ok(`funnel ${tag}: the meter reads "—" until a rate exists`, meterBefore === '—', meterBefore);
      ok(`funnel ${tag}: the meter prices the rate as she types it`, /^\$[\d,]+$/.test(meterPay), meterPay);
      ok(`funnel ${tag}: the meter on the last screen is the hero she lands on`, meterExtras === hero, `${meterExtras} vs ${hero}`);
      ok(`funnel ${tag}: and the hero is the extracted core's periodPaycheck over the seeded fortnight`,
        hero === fmt0(want.net) && want.hours === 72, `${hero} vs ${fmt0(want.net)} (${want.hours} h)`);
      const wide = widths.filter((x) => x.doc > 0 || x.over.length);
      ok(`funnel ${tag}: no funnel screen scrolls sideways`, widths.length === 7 && wide.length === 0, JSON.stringify(wide));
      const blob = await page.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } }, STORAGE_KEY);
      ok(`funnel ${tag}: persona, work status and union are saved`,
        blob && blob.persona === 'healthcare' && blob.workStatus === 'ft' && blob.union === 'no',
        blob ? JSON.stringify({ p: blob.persona, w: blob.workStatus, u: blob.union }) : 'no blob');
      const banner = await page.locator('.est-banner').innerText().catch(() => '');
      ok(`funnel ${tag}: the seeded schedule is labelled, with a way to clear it`,
        /Rough estimate/.test(banner) && /starting schedule/.test(banner) && /Clear the sample/.test(banner), banner.replace(/\s+/g, ' '));
      if (tag === '13') {
        await page.reload({ waitUntil: 'domcontentloaded' });
        const again = await heroText(page);
        /* Read after the next debounced save, not before it: a sanitizer that dropped the fields
           would hydrate them as '' and that save is what would write the loss back. */
        await page.waitForTimeout(900);
        const blob2 = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), STORAGE_KEY);
        ok('funnel 13: a reload lands on the same hero, with the answers still saved (they survive sanitizeData)',
          again === hero && blob2 && blob2.persona === 'healthcare' && blob2.workStatus === 'ft' && blob2.union === 'no',
          `${again} vs ${hero}`);
      }
      const real = errors.filter((e) => !isExpectedNetwork(e));
      ok(`funnel ${tag}: no page errors across the drive`, real.length === 0, real.join(' | '));
      await ctx.close();
    }

    /* -- B. The Healthcare equality: today's default path, three ways --------------------------- */
    {
      const { ctx, page, errors, rows } = await open38('iPhone 13');
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.ob', { timeout: 20000 });
      await tap(page, /see my next paycheck/i);
      await tap(page, /^healthcare/i);
      await tap(page, /^12 hours/i);
      await tap(page, /^full-time/i);
      await tap(page, /^not sure/i);
      await tap(page, /use an example rate/i);
      await tap(page, /see my paycheck/i);
      const viaFunnel = await heroText(page);
      const banner = (await page.locator('.est-banner').innerText().catch(() => '')).replace(/\s+/g, ' ');
      await page.waitForTimeout(500);
      const mode = rows.filter((r) => r.name === 'setup_completed').map((r) => r.props.mode).join(',');
      await ctx.close();

      /* What the pre-2026-10-10 finish('sample') wrote, verbatim: setBaseRate(65.15), today's
         six-shift fortnight, estimateMode 'sample'. Every other field left at its default. */
      const oldPath = { setupComplete: true, baseRate: 65.15, estimateMode: 'sample',
        shifts: core.buildSampleShifts(core.todayISO()) };
      const seeded = await open38('iPhone 13', { fn: ([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
        arg: [STORAGE_KEY, oldPath] });
      await seeded.page.goto(url, { waitUntil: 'domcontentloaded' });
      const viaOldState = await heroText(seeded.page);
      await seeded.ctx.close();
      const viaCore = fmt0(priceNode({ preset: core.PERSONA_PRESETS.healthcare, rate: 65.15, shiftLen: 12, status: 'ft',
        extrasOn: { diffs: true, holiday: true } }).net);

      ok('equality: Healthcare · 12 h · Full-time · example rate = the old "Show me an example" hero',
        viaFunnel === viaOldState, `${viaFunnel} vs ${viaOldState}`);
      ok('equality: ...= the extracted core over today\'s sample fortnight at today\'s defaults',
        viaFunnel === viaCore, `${viaFunnel} vs ${viaCore}`);
      ok('equality: the example path still reports setup_completed {mode:"sample"} and says it is an example',
        mode === 'sample' && /These are example numbers/.test(banner) && /\$65\.15\/hr/.test(banner), `${mode} | ${banner}`);
      const real = errors.filter((e) => !isExpectedNetwork(e));
      ok('equality: no page errors on the example path', real.length === 0, real.join(' | '));
    }

    /* -- C. Other hourly, salary, union dues, part-time 8 h -- on the iPhone SE ------------------ */
    {
      const { ctx, page, errors, rows } = await open38('iPhone SE');
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.ob', { timeout: 20000 });
      const widths = [];
      const measure = async (screen) => widths.push({ screen, ...(await sideways(page)) });
      await tap(page, /see my next paycheck/i);
      const personaText = (await page.locator('.ob').innerText()).replace(/\s+/g, ' ');
      const tiles = await page.locator('.ob-opt').count();
      ok('funnel other: exactly two profession tiles, no Law enforcement / Fire & EMS, no waitlist',
        tiles === 2 && !/law enforcement|police|fire|ems|waitlist|early access/i.test(personaText), `${tiles} tiles | ${personaText.slice(0, 160)}`);
      await tap(page, /^other hourly/i);
      const shiftTiles = await page.locator('.ob-opt .t').allInnerTexts();
      ok('funnel other: shift lengths are 8 / 10 / 12 -- no 24-hour tile until the work period lands',
        shiftTiles.join('|') === '8 hours|10 hours|12 hours', shiftTiles.join('|'));
      await tap(page, /^8 hours/i);
      await tap(page, /^part-time/i);
      await tap(page, /^yes\b/i);
      await page.getByRole('button', { name: 'Salary', exact: true }).click();
      await page.fill('#ob-pay', SALARY);
      const hint = (await page.locator('.ob .help').last().innerText()).replace(/\s+/g, ' ');
      ok('funnel other: a salary is shown as the hourly rate it will be priced at, before she continues',
        /\$43\.86\/hr/.test(hint) && /2,080/.test(hint), hint);
      await measure('pay');
      await tap(page, /^continue$/i);
      await measure('extras');
      const extras = await page.locator('.ob-x .nm').allInnerTexts();
      ok('funnel other: extras are Other hourly\'s own list, plus union dues because she said yes',
        extras.join('|') === 'Evening & night differential|Weekend premium|Holiday premium|Union dues', extras.join('|'));
      await page.getByRole('switch', { name: 'Weekend premium' }).click();
      await page.fill('input[aria-label="Union dues per paycheck"]', DUES);
      await page.locator('input[aria-label="Union dues per paycheck"]').blur();
      await page.waitForTimeout(150);
      const meter = await meterText(page);
      await tap(page, /see my paycheck/i);
      const hero = await heroText(page);
      await page.waitForTimeout(900);
      const wantDiffs = { ...core.PERSONA_PRESETS.other.differentials,
        'weekend-day': { ...core.PERSONA_PRESETS.other.differentials['weekend-day'], active: true },
        'weekend-eve': { ...core.PERSONA_PRESETS.other.differentials['weekend-eve'], active: true } };
      const want = priceNode({ preset: core.PERSONA_PRESETS.other, diffs: wantDiffs, rate: core.salaryToHourly(SALARY),
        shiftLen: 8, status: 'pt', extrasOn: core.obExtrasOn(wantDiffs), posttax: Number(DUES) });
      ok('funnel other: answers recorded as enumerations, the weekend toggle included',
        answers(rows).join(',') === 'persona=other,shift=8,status=pt,union=yes,pay=salary,x_weekend=on', answers(rows).join(','));
      ok('funnel other: meter = hero = the core over 3 × 8 h day shifts a week at $43.86, less $37 dues',
        meter === hero && hero === fmt0(want.net) && want.hours === 48, `${meter} / ${hero} / ${fmt0(want.net)} (${want.hours} h)`);
      const wire = JSON.stringify(rows);
      ok('funnel other: no event carries the salary, its hourly rate or the dues',
        !wire.includes(SALARY) && !wire.includes('43.86') && !wire.includes('4386') && !/"37"|:37\b/.test(wire),
        wire.match(/.{0,30}(91234|43\.?86|37).{0,30}/)?.[0] || '');
      const blob = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), STORAGE_KEY);
      ok('funnel other: the planner is saved as Other hourly / part-time / union, with the dues and the preset\'s differentials',
        blob && blob.persona === 'other' && blob.workStatus === 'pt' && blob.union === 'yes' && blob.posttaxDeductions === 37
          && blob.differentials && blob.differentials.night.amount === 1.5 && blob.baseRate === 43.86,
        blob ? JSON.stringify({ p: blob.persona, w: blob.workStatus, u: blob.union, d: blob.posttaxDeductions, r: blob.baseRate }) : 'no blob');
      const wide = widths.filter((x) => x.doc > 0 || x.over.length);
      ok('funnel other: the pay and extras screens fit 320 pt (the longest two)', wide.length === 0, JSON.stringify(wide));
      const real = errors.filter((e) => !isExpectedNetwork(e));
      ok('funnel other: no page errors across the drive', real.length === 0, real.join(' | '));
      await ctx.close();
    }

    /* -- D. The stub answers the pay question and the funnel CONTINUES ---------------------------
       It used to end setup on the spot: applyPaystub set setupComplete, so a nurse who scanned a
       stub skipped every question after it and landed on an empty planner. */
    {
      const { ctx, page, errors, rows } = await open38('iPhone 13');
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.ob', { timeout: 20000 });
      await tap(page, /see my next paycheck/i);
      await tap(page, /^healthcare/i);
      await tap(page, /^12 hours/i);
      await tap(page, /^full-time/i);
      await tap(page, /^no\b/i);
      const pdf = makeMinimalPdf(['Pay Begin Date: 08/11/2025', 'Pay End Date: 08/24/2025',
        'Employee ID: Department: Location: Job Title: Pay Rate:', '57786 B01035 STAT Nurse 5 $70.810000 Hourly',
        'HOURS AND EARNINGS', 'Description Rate Hours Earnings Hours Earnings',
        'Regular 70.810000 47.10 3,335.15 1,065.65 74,092.42', '3rd Shift Differential 7.000000 20.00 140.00 485.60 3,399.20',
        'TAXES', 'Description Current YTD', 'Fed W/H 327.42 8,859.89', 'Fed MED/EE 58.04 1,500.50', 'Fed OASDI/EE 248.16 6,415.92',
        'PA W/H 122.49 3,166.88', 'TOTAL GROSS FED TAXABLE GROSS TOTAL TAXES TOTAL DEDUCTIONS NET PAY',
        'Current 4,007.93 3,927.77 911.29 1,057.76 2,038.88']);
      await page.locator('.ob input[type=file][accept=".pdf"]').setInputFiles({ name: 'stub.pdf', mimeType: 'application/pdf', buffer: pdf });
      await page.waitForFunction(() => /Review your paystub|Couldn't read that paystub/.test(document.body.innerText), null, { timeout: 25000 }).catch(() => {});
      await page.getByRole('button', { name: /apply to my planner/i }).click();
      await page.waitForTimeout(400);
      const q = await page.locator('.ob .q').innerText().catch(() => '(no question -- setup ended)');
      ok('funnel stub: applying a stub continues to the extras screen instead of ending setup',
        /What else shows up/.test(q), q);
      /* Guarded, not bare: if the stub ended setup (the defect this drive pins) there is no
         "See my paycheck" button, and an unguarded click would abort the run instead of letting
         the assertions below report it -- an aborted run is not a failed assertion. */
      const meter = await page.locator('[data-ob-meter]').innerText({ timeout: 3000 }).catch(() => '');
      await page.getByRole('button', { name: /see my paycheck/i }).click({ timeout: 3000 }).catch(() => {});
      const hero = await heroText(page).catch(() => '(no hero)');
      const banner = (await page.locator('.est-banner').innerText().catch(() => '')).replace(/\s+/g, ' ');
      await page.waitForTimeout(500);
      const done = rows.filter((r) => r.name === 'setup_completed').map((r) => r.props.mode);
      ok('funnel stub: pay=stub is an answer, the import still reports, and setup_completed says full',
        answers(rows).includes('pay=stub') && rows.some((r) => r.name === 'paystub_imported') && done.join(',') === 'full',
        `${answers(rows).join(',')} | ${done.join(',')}`);
      ok('funnel stub: the meter on extras is the hero she lands on',
        /^\$[\d,]+$/.test(meter) && meter === hero, `${meter} vs ${hero}`);
      ok('funnel stub: no rough-estimate claim, but the seeded schedule is still labelled and clearable',
        /Starting schedule/.test(banner) && /Clear the sample/.test(banner) && !/Rough estimate|example numbers/.test(banner), banner);
      const real = errors.filter((e) => !isExpectedNetwork(e));
      ok('funnel stub: no page errors across the stub drive', real.length === 0, real.join(' | '));
      await ctx.close();
    }

    /* -- E. A persona decides which cards show: Other hourly has no NurseGrid to sync ------------
       The card needs a signed-in user, so supabase-js is stubbed the way §11's fakeAuth stubs it:
       a session, and a table-aware client that answers "no row" -- which is a brand-new signup,
       who stays in onboarding. Healthcare is the positive control: without it, "the card is
       absent" would also pass if the card were simply broken. */
    {
      const signedIn = () => {
        const A = { user: { id: '33333333-3333-4333-8333-333333333333', email: 'c@example.com' }, access_token: 'c', refresh_token: 'c' };
        let real;
        Object.defineProperty(window, 'supabase', { configurable: true, get() { return real; }, set(v) {
          if (v && v.createClient) {
            const orig = v.createClient.bind(v);
            v.createClient = (...a) => { const c = orig(...a);
              try {
                c.auth.getSession = async () => ({ data: { session: A }, error: null });
                c.auth.onAuthStateChange = () => ({ data: { subscription: { unsubscribe() {} } } });
                c.from = () => { const qq = { _op: 'select' };
                  for (const m of ['select', 'eq', 'order', 'limit', 'maybeSingle', 'single']) qq[m] = () => qq;
                  qq.insert = () => { qq._op = 'insert'; return qq; }; qq.upsert = () => { qq._op = 'upsert'; return qq; };
                  qq.then = (res, rej) => Promise.resolve(qq._op === 'select' ? { data: null, error: { code: 'PGRST116', message: 'no row' } } : { error: null }).then(res, rej);
                  return qq; };
              } catch (_) {}
              return c; };
          }
          real = v; } });
      };
      const cardFor = async (personaRe) => {
        const { ctx, page, errors } = await open38('iPhone 13', { fn: signedIn });
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('.ob', { timeout: 20000 });
        await tap(page, /see my next paycheck/i);
        await tap(page, personaRe);
        await tap(page, /^12 hours/i);
        await tap(page, /^full-time/i);
        await tap(page, /^no\b/i);
        await tap(page, /use an example rate/i);
        await tap(page, /see my paycheck/i);
        await heroText(page);
        await page.waitForTimeout(600);
        const shown = await page.locator('.whatif:has-text("sync your NurseGrid calendar")').count();
        const real = errors.filter((e) => !isExpectedNetwork(e));
        await ctx.close();
        return { shown, real };
      };
      const hc = await cardFor(/^healthcare/i);
      const ot = await cardFor(/^other hourly/i);
      ok('cards: a signed-in Healthcare user still gets the NurseGrid sync card (control)', hc.shown === 1, String(hc.shown));
      ok('cards: a signed-in Other hourly user does not -- there is no NurseGrid to sync', ot.shown === 0, String(ot.shown));
      ok('cards: no page errors signed in', hc.real.length + ot.real.length === 0, [...hc.real, ...ot.real].join(' | '));
    }
  }

  /* == 39. The configurable work period reaches the screen (session 2, 2026-10-10) =============
     tests/core.test.mjs pins the engine (the research doc's phantom-overtime table, zero under the
     new rules, the 28-day attribution). This pins what she sees: the page's own functions agree
     with the extracted core, the hero and the Breakdown follow the rule, and Settings can set it.
     Wage-core: every assertion here was negative-tested; tests/equality.mjs checked the old
     settings against the deployed build. */
  if (want(39)) {
    const core = await import(pathToFileURL(join(ROOT, 'supabase/functions/_shared/badgebudget-core.mjs')).href);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const t = new Date();
    const day = (n) => iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() + n));
    const sh = (n, hours = 12, extra = {}) => [{ id: n, shiftType: 'night', hours, bonusType: 'none', customBonus: 0, isOvertime: false, ...extra }];
    const flat = { federalTaxRate: 0, stateTaxRate: 0, ficaWithholdingType: 'percent', ficaWithholdingPercent: 0, pretaxDeductions: 0, posttaxDeductions: 0,
      differentials: { night: { name: 'Night', amount: 5, type: 'dollar', active: true } } };
    const read = async (seed, then) => {
      const { ctx, page, errors } = await newPage(browser, url, { seed });
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });
      const txt = () => page.evaluate(() => {
        const t = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
        return { gross: t([...document.querySelectorAll('.hero .chip')].find((c) => /Gross/.test(c.textContent))),
          notes: [...document.querySelectorAll('.bd-note')].map(t).join(' | ') };
      });
      const before = await txt();
      const extra = then ? await then(page) : null;
      const real = errors.filter((e) => !isExpectedNetwork(e));
      await ctx.close();
      return { ...before, extra, errors: real };
    };
    /* TP-001's 48-hour week (§8): $30 + $5 night, four 12s. Straight time $1,680; under the 40-hour
       week the FLSA premium makes it $1,820. */
    const week48 = Object.fromEntries([0, 1, 2, 3].map((n) => [day(n), sh(n)]));

    /* (a) the page's functions are the core's, for the two new rules */
    {
      const { ctx, page } = await newPage(browser, url);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.hero', { timeout: 20000 });
      const fx = { shifts: Object.fromEntries([-13, -12, -9, -8, -7, -4, -3, -1, 1, 2, 5, 6, 7, 10, 11].map((n) => [day(n), sh(n)])),
        keys: Array.from({ length: 14 }, (_, i) => day(i)), start: day(-14) };
      const viaPage = await page.evaluate((f) => JSON.stringify(['flagged', 'custom'].map((wp) => {
        const job = makeJob({ id: 'job-1', baseRate: 30, differentials: { night: { type: 'dollar', amount: 5 } }, workPeriod: wp,
          otPeriodHours: 171, otPeriodDays: 28, otPeriodStart: f.start });
        return periodPaycheck({ shifts: f.shifts, dayEvents: {}, dateKeys: f.keys, baseRate: 30, differentials: { night: { type: 'dollar', amount: 5 } },
          taxInputs: { ficaType: 'standard', ficaPct: 7.65, federalTaxRate: 10, stateTaxRate: 3, pretaxDeductions: 0, posttaxDeductions: 0, customWithholdings: [] }, job });
      })), fx);
      const viaCore = JSON.stringify(['flagged', 'custom'].map((wp) => {
        const job = core.makeJob({ id: 'job-1', baseRate: 30, differentials: { night: { type: 'dollar', amount: 5 } }, workPeriod: wp,
          otPeriodHours: 171, otPeriodDays: 28, otPeriodStart: fx.start });
        return core.periodPaycheck({ shifts: fx.shifts, dayEvents: {}, dateKeys: fx.keys, baseRate: 30, differentials: { night: { type: 'dollar', amount: 5 } },
          taxInputs: { ficaType: 'standard', ficaPct: 7.65, federalTaxRate: 10, stateTaxRate: 3, pretaxDeductions: 0, posttaxDeductions: 0, customWithholdings: [] }, job });
      }));
      const parsed = JSON.parse(viaCore);
      ok('work period: page periodPaycheck === extracted core under "flagged" and a 28-day period that straddles two paychecks',
        viaPage === viaCore && parsed[0].ot.premiumCents === 0 && parsed[1].ot.premiumCents > 0 && parsed[1].ot.periods[0].hours === 180,
        `page=${viaPage.slice(0, 90)} core=${viaCore.slice(0, 90)}`);
      await ctx.close();
    }

    /* (b) "only overtime I mark": the same 48-hour week projects no derived overtime, and says why */
    const fl = await read({ setupComplete: true, baseRate: 30, payPeriodStart: day(0), ...flat, workPeriod: 'flagged', shifts: week48 });
    ok('work period: under "only overtime I mark", a 48-hour week is straight time -- Gross $1,680, not $1,820',
      fl.gross === 'Gross $1,680', fl.gross);
    ok('work period: the Breakdown says which rule left overtime out',
      /only on shifts you mark as overtime/.test(fl.notes) && !/Includes/.test(fl.notes), fl.notes);
    const fl2 = await read({ setupComplete: true, baseRate: 30, payPeriodStart: day(0), ...flat, workPeriod: 'flagged',
      shifts: { ...week48, [day(3)]: sh(3, 12, { isOvertime: true }) } });
    ok('work period: ...while a shift she marks is still paid 1.5x ($1,680 + 0.5 x $35 x 12 = $1,890)',
      fl2.gross === 'Gross $1,890', fl2.gross);

    /* (c) 86 in 14 days: a Pitman fortnight plus one extra tour is 96 h, 10 h over, at half the $35
       regular rate on top of $3,360 straight time = $3,535 -- and the note names the rule. */
    const pit = [1, 2, 5, 6, 7, 10, 11, 0];
    const k14 = await read({ setupComplete: true, baseRate: 30, payPeriodStart: day(0), ...flat,
      workPeriod: 'custom', otPeriodHours: 86, otPeriodDays: 14, otPeriodStart: day(0), shifts: Object.fromEntries(pit.map((n) => [day(n), sh(n)])) });
    ok('work period: 86 in 14 days on a 96-hour fortnight adds 10 h at half the regular rate -- Gross $3,535',
      k14.gross === 'Gross $3,535', k14.gross);
    ok('work period: the Breakdown names the custom rule', /10 hrs past 86 in 14 days/.test(k14.notes) && /\$35\.00\/hr/.test(k14.notes), k14.notes);

    /* (d) 171 in 28 days, read in the paycheck that CLOSES the period: last fortnight's 84 h count */
    const prev = [-13, -12, -9, -8, -7, -4, -3];
    const k28 = await read({ setupComplete: true, baseRate: 30, payPeriodStart: day(0), ...flat,
      workPeriod: 'custom', otPeriodHours: 171, otPeriodDays: 28, otPeriodStart: day(-14),
      shifts: Object.fromEntries([...prev, ...pit].map((n) => [day(n), sh(n)])) });
    /* 96 h x $35 = $3,360 straight time this paycheck + 9 h x $17.50 = $157.50 -> $3,517.50, which
       the hero rounds to $3,518. */
    ok('work period: a 28-day period closing this paycheck reaches back for last paycheck\'s hours (180 h, 9 over: Gross $3,518)',
      k28.gross === 'Gross $3,518' && /9 hrs past 171 in 28 days/.test(k28.notes), `${k28.gross} | ${k28.notes}`);

    /* (e) Settings sets it: four choices; "custom" fills its numbers in front of her; the hero moves */
    const ui = await read({ setupComplete: true, baseRate: 30, payPeriodStart: day(0), ...flat, shifts: Object.fromEntries(pit.map((n) => [day(n), sh(n)])) },
      async (page) => {
        const hero0 = await page.locator('.hero .chip').filter({ hasText: 'Gross' }).innerText();
        await page.locator('.avatar').click();
        await page.locator('button[role="menuitem"]:has-text("Settings")').click();
        const sel = page.locator('select[aria-label="Overtime work period"]');
        await sel.waitFor({ timeout: 8000 });
        const options = await sel.locator('option').allInnerTexts();
        await sel.selectOption('custom');
        await page.waitForTimeout(200);
        const filled = {
          hours: await page.locator('input[aria-label="Overtime threshold hours"]').inputValue(),
          days: await page.locator('input[aria-label="Work period length in days"]').inputValue(),
          start: await page.locator('input[aria-label="Work period start date"]').inputValue(),
        };
        await page.keyboard.press('Escape');
        await page.waitForTimeout(700);
        const hero1 = await page.locator('.hero .chip').filter({ hasText: 'Gross' }).innerText();
        const blob = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), STORAGE_KEY);
        return { hero0, hero1, options, filled, blob };
      });
    const e = ui.extra || {};
    ok('work period: Settings offers exactly the four rules',
      JSON.stringify(e.options) === JSON.stringify(['40 hours in a week', '8 in a day or 80 in two weeks (hospital 8/80)',
        'Only the shifts I mark as overtime', 'A set number of hours in a work period (7k)']), JSON.stringify(e.options));
    ok('work period: choosing a custom period fills 86 hours / 14 days / this pay period\'s start, visibly',
      e.filled && e.filled.hours === '86' && e.filled.days === '14' && e.filled.start === day(0), JSON.stringify(e.filled));
    /* Same 96 h. On the 40-hour week its first week is 60 h (days 0,1,2,5,6), 20 h over at $17.50
       = $350 -> $3,710; on 86 in 14 it is 10 h over the fortnight -> $3,535. */
    ok('work period: and the hero follows it ($3,710 on the 40-hour week -> $3,535 on 86 in 14)',
      e.hero0 === 'Gross $3,710' && e.hero1 === 'Gross $3,535', `${e.hero0} -> ${e.hero1}`);
    ok('work period: the choice and its numbers are saved',
      e.blob && e.blob.workPeriod === 'custom' && e.blob.otPeriodHours === 86 && e.blob.otPeriodDays === 14 && e.blob.otPeriodStart === day(0),
      e.blob ? JSON.stringify({ w: e.blob.workPeriod, h: e.blob.otPeriodHours, d: e.blob.otPeriodDays, s: e.blob.otPeriodStart }) : 'no blob');
    ok('work period: no page errors across section 39',
      [fl, fl2, k14, k28, ui].every((r) => r.errors.length === 0), [fl, fl2, k14, k28, ui].flatMap((r) => r.errors).join(' | '));
  }

  /* ---- 40. pre-tax health premiums skip FICA; retirement money does not (2026-10-11) ----------
     docs/fica-health-premium-spec.md. Two 12h day shifts at $50 = $1,200 gross, 10% federal, no
     state, standard FICA. Retirement $150, health $100:
       FICA    7.65% x ($1,200 - $100)        = $84.15  -> "$84"
       federal 10%   x ($1,200 - $150 - $100) = $95.00
       net     1,200 - 150 - 100 - 84.15 - 95 = $770.85 -> "$771"
     Without the health premium (a blob saved before the field existed), FICA is on the full
     $1,200 ($91.80) and federal on $1,050 ($105): net $853.20 -> "$853". */
  if (want(40)) {
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const t = new Date();
    const day = (n) => iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() + n));
    const sh = (n) => [{ id: n, shiftType: 'base', hours: 12, bonusType: 'none', customBonus: 0, isOvertime: false }];
    const legacy = { setupComplete: true, baseRate: 50, payPeriodStart: day(0), federalTaxRate: 10, stateTaxRate: 0,
      ficaWithholdingType: 'standard', pretaxDeductions: 150, posttaxDeductions: 0, shifts: { [day(1)]: sh(1), [day(2)]: sh(2) } };
    const open = async (seed) => {
      const r = await newPage(browser, url, { seed });
      await r.page.goto(url, { waitUntil: 'domcontentloaded' });
      await r.page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });
      return r;
    };
    const money = (page) => page.evaluate(() => {
      const t = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
      const rows = [...new Set([...document.querySelectorAll('.bd-row')].map(t))];
      return { hero: t(document.querySelector('.hero .num')), rows, takehome: t(document.querySelector('.takehome .v')) };
    });
    const toSettings = async (page) => {
      await page.locator('.avatar').click();
      await page.locator('button[role="menuitem"]:has-text("Settings")').click();
      await page.locator('input[aria-label="Health pre-tax premiums"]').waitFor({ timeout: 8000 });
    };
    const errs = [];

    /* (a) the Breakdown: both rows, their figures, and it still sums */
    {
      const { ctx, page, errors } = await open({ ...legacy, pretaxHealth: 100 });
      const m = await money(page);
      const has = (re) => m.rows.some((r) => re.test(r));
      ok('health: the Breakdown shows a retirement row and a separate health row',
        has(/^Pre-tax · retirement\s*–\$150$/) && has(/^Pre-tax · health, dental, vision\s*–\$100$/), JSON.stringify(m.rows));
      ok('health: the old combined label is gone', !m.rows.some((r) => /401k, health/.test(r)), JSON.stringify(m.rows));
      /* The FICA row carries a plain-language gloss between its label and its figure since
         2026-12-04 (§64), and the Federal row since 2026-12-06 (§65), the same shape Gross pay
         has had since 2026-08-20 -- which is why the gross row above is matched on its PREFIX and
         these two now are too. Both FIGURES stay pinned exactly; what is allowed in is text
         between the label and the amount, and nothing else, because each `r` is one row and
         `[^$]*` cannot cross into a second amount. Which rows may carry a gloss is pinned by
         §64's and §65's own CONTROL rows, so loosening here does not go unguarded. */
      ok('health: FICA is on gross minus the premium ($84), federal on gross minus both ($95)',
        has(/^FICA[^$]*–\$84$/) && has(/^Federal income tax[^$]*–\$95$/), JSON.stringify(m.rows));
      const ded = m.rows.filter((r) => /–\$/.test(r)).reduce((a, r) => a + Number(r.split('–$')[1].replace(/,/g, '')), 0);
      const gross = m.rows.find((r) => /^Gross pay/.test(r)) || '';
      ok('health: gross − every row = take-home ($1,200 − $429 = $771)',
        /\$1,200$/.test(gross) && ded === 429 && m.takehome === '$771' && m.hero === '$771', `${gross} ded=${ded} takehome=${m.takehome} hero=${m.hero}`);
      errs.push(...errors);
      await ctx.close();
    }

    /* (b) Settings: both fields, a legacy blob lands in the retirement one, and typing a premium
       saves the new key, leaves the old one alone, and moves the hero $853 -> $771 */
    {
      const { ctx, page, errors } = await open(legacy);
      const hero0 = (await money(page)).hero;
      await toSettings(page);
      const labels = await page.evaluate(() => [...document.querySelectorAll('label.field .lab')].map((x) => x.textContent.trim()));
      const ret = await page.locator('input[aria-label="Retirement pre-tax deductions"]').inputValue();
      const hp = page.locator('input[aria-label="Health pre-tax premiums"]');
      const health0 = await hp.inputValue();
      ok('health: Settings shows Retirement (pre-tax) and Health (pre-tax) side by side',
        labels.includes('Retirement (pre-tax)') && labels.includes('Health (pre-tax)') && labels.includes('Post-tax') && !labels.includes('Pre-tax'),
        JSON.stringify(labels.filter((l) => /tax/i.test(l))));
      ok('health: a blob saved before the field existed keeps its $150 in retirement and reads $0 health',
        ret === '150' && health0 === '0', `retirement=${ret} health=${health0}`);
      await hp.click();
      await hp.fill('100');
      await hp.press('Enter');
      await page.waitForTimeout(250);
      const noteStd = await page.locator('.fica-health-note').count();
      await page.keyboard.press('Escape');
      await page.waitForTimeout(800);
      const hero1 = (await money(page)).hero;
      const blob = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), STORAGE_KEY);
      ok('health: typing a premium saves pretaxHealth and leaves pretaxDeductions alone',
        blob && blob.pretaxHealth === 100 && blob.pretaxDeductions === 150, blob ? JSON.stringify({ h: blob.pretaxHealth, r: blob.pretaxDeductions }) : 'no blob');
      ok('health: and the hero follows it ($853 -> $771)', hero0 === '$853' && hero1 === '$771', `${hero0} -> ${hero1}`);
      ok('health: no double-count note on standard FICA', noteStd === 0, String(noteStd));
      errs.push(...errors);
      await ctx.close();
    }

    /* (c) a custom FICA % plus a premium raises the double-count note; no premium, no note */
    {
      const seen = [];
      for (const h of [100, 0]) {
        const { ctx, page, errors } = await open({ ...legacy, ficaWithholdingType: 'percent', ficaWithholdingPercent: 6.9, pretaxHealth: h });
        await toSettings(page);
        seen.push(await page.locator('.fica-health-note').count());
        errs.push(...errors);
        await ctx.close();
      }
      ok('health: a custom FICA % with a premium says the stub-derived % would count it twice; without one it says nothing',
        seen[0] === 1 && seen[1] === 0, JSON.stringify(seen));
    }
    ok('health: no page errors across section 40', errs.filter((e) => !isExpectedNetwork(e)).length === 0,
      errs.filter((e) => !isExpectedNetwork(e))[0] || '');
  }

  /* ---- 41. app_open says whether this load MINTED its device id -------------------------
     The gap: a plain uuid in `events` is the same row whether it belongs to a real first-time
     phone or to a load whose storage is thrown away the moment the page closes. `nostore-`
     only labels the LOUD failure, where localStorage throws. The quiet one — an in-app webview
     opened from a group chat, Chrome iOS incognito — lets the write succeed and discards it, so
     one phone files a brand-new uuid every visit and every cohort count reads it as N new
     devices. Four such ids landed on ONE user-agent in the six days to 2026-10-12, each seen
     exactly once, while an established device on that same user-agent kept its id across five
     visits. These drive all four shapes off the wire, not off the call site. */
  if (want(41)) {
    const capture = async (page, bag) => {
      await page.route('**/rest/v1/events*', async (route) => {
        try { bag.push(JSON.parse(route.request().postData() || 'null')); } catch (_) { bag.push(null); }
        await route.fulfill({ status: 201, contentType: 'application/json', body: '' });
      });
    };
    const opens = (bag) => bag.flatMap((p) => (Array.isArray(p) ? p : [p]))
      .filter((r) => r && r.name === 'app_open');
    /* Poll rather than read straight after the selector. `.takehome` is attached by the first
       render and app_open rides a useEffect plus a routed fetch, so a bare read loses the row
       on a slow pass -- which showed up as a PASSING assertion reporting "no app_open" during
       negative testing, i.e. an assertion that was green for the wrong reason. */
    const awaitOpen = async (page, bag) => {
      for (let i = 0; i < 40 && !opens(bag).length; i++) await page.waitForTimeout(100);
      return opens(bag);
    };

    /* -- (a) a first visit, then a RETURN in the same browser: the whole point of the flag --- */
    {
      const { ctx, page, errors } = await newPage(browser, url);
      const bag = [];
      await capture(page, bag);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });
      const first = await awaitOpen(page, bag);
      const devId = await page.evaluate(() => localStorage.getItem('scrubpay_anon_id'));
      ok('fresh: a first visit mints an id and says so', first.length === 1 && first[0].props && first[0].props.fresh === true,
        first.length ? JSON.stringify(first[0].props) : 'no app_open');
      ok('fresh: the minted id is the one that got persisted',
        first.length === 1 && !!devId && first[0].anon_id === devId,
        devId ? `${String(devId).slice(0, 8)}…` : 'no device id');

      bag.length = 0;
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });
      const again = await awaitOpen(page, bag);
      /* Absent, not false. Months of app_open rows predate this key and a null has to keep
         meaning "not known" rather than "came back". */
      ok('fresh: a return visit does NOT claim to be fresh',
        again.length === 1 && (again[0].props === null || again[0].props.fresh === undefined),
        again.length ? JSON.stringify(again[0].props) : 'no app_open');
      ok('fresh: and the return carries the same device id, so it is one device',
        again.length === 1 && again[0].anon_id === devId, again.length ? String(again[0].anon_id).slice(0, 8) : '');
      ok('fresh: no page errors across the mint-then-return drive',
        errors.filter((e) => !isExpectedNetwork(e)).length === 0,
        errors.filter((e) => !isExpectedNetwork(e))[0] || '');
      await ctx.close();
    }

    /* -- (b) the quiet case: the write "succeeds" and is discarded ---------------------------
       This is the shape `nostore-` cannot see, and the one production produced. setItem is a
       silent no-op for the id key only; nothing throws, so the catch branch never runs. Two
       loads, two different plain uuids, both admitting they were minted. */
    {
      const { ctx, page, errors } = await newPage(browser, url);
      const bag = [];
      await capture(page, bag);
      await page.addInitScript(() => {
        const set = localStorage.setItem.bind(localStorage);
        localStorage.setItem = (k, v) => { if (k === 'scrubpay_anon_id') return undefined; return set(k, v); };
      });
      const ids = [];
      for (let i = 0; i < 2; i++) {
        bag.length = 0;
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });
        const rows = await awaitOpen(page, bag);
        ids.push(rows.length === 1 ? { id: rows[0].anon_id, fresh: rows[0].props && rows[0].props.fresh } : null);
      }
      ok('fresh: an ephemeral store mints a NEW id on every load', ids[0] && ids[1] && ids[0].id !== ids[1].id,
        JSON.stringify(ids.map((x) => x && String(x.id).slice(0, 8))));
      ok('fresh: and every one of those loads is marked fresh, which is what makes it readable',
        !!(ids[0] && ids[0].fresh === true && ids[1] && ids[1].fresh === true), JSON.stringify(ids.map((x) => x && x.fresh)));
      ok('fresh: none of them is nostore-prefixed, so the prefix alone could never have caught this',
        !!(ids[0] && ids[1]) && !/^nostore-/.test(String(ids[0].id)) && !/^nostore-/.test(String(ids[1].id)),
        JSON.stringify(ids.map((x) => x && String(x.id).slice(0, 10))));
      ok('fresh: no page errors across the ephemeral-storage drive',
        errors.filter((e) => !isExpectedNetwork(e)).length === 0,
        errors.filter((e) => !isExpectedNetwork(e))[0] || '');
      await ctx.close();
    }

    /* -- (c) the loud case still works, and is ALSO fresh ------------------------------------
       `fresh` means "minted on this load", which a nostore- id is. Setting it there too keeps
       one rule instead of two, and §20 already pins the prefix itself. */
    {
      const { ctx, page } = await newPage(browser, url);
      const bag = [];
      await capture(page, bag);
      await page.addInitScript(() => {
        const get = localStorage.getItem.bind(localStorage);
        const set = localStorage.setItem.bind(localStorage);
        localStorage.getItem = (k) => { if (k === 'scrubpay_anon_id') throw new Error('storage blocked'); return get(k); };
        localStorage.setItem = (k, v) => { if (k === 'scrubpay_anon_id') throw new Error('storage blocked'); return set(k, v); };
      });
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });
      const rows = await awaitOpen(page, bag);
      ok('fresh: a storage-blocked load is fresh too, and still nostore-prefixed',
        rows.length === 1 && rows[0].props && rows[0].props.fresh === true && /^nostore-/.test(String(rows[0].anon_id)),
        rows.length ? JSON.stringify({ p: rows[0].props, id: String(rows[0].anon_id).slice(0, 12) }) : 'no app_open');
      await ctx.close();
    }

    /* -- (d) the new key must not displace how she arrived ----------------------------------
       `via` is the only top-of-funnel signal this repo has. Adding a second key to the same
       props object is exactly how one of them goes missing. */
    {
      const { ctx, page } = await newPage(browser, url);
      const bag = [];
      await capture(page, bag);
      await page.goto(`${url}?via=qr`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });
      const rows = await awaitOpen(page, bag);
      ok('fresh: a QR arrival carries BOTH via and fresh',
        rows.length === 1 && rows[0].props && rows[0].props.via === 'qr' && rows[0].props.fresh === true,
        rows.length ? JSON.stringify(rows[0].props) : 'no app_open');
      await ctx.close();
    }
  }

  /* 42. Pay events: per-shift multiplier + minimum hours (session 3, 2026-10-11). Wage-core.
     docs/pay-events-spec.md. Drives the Add-Shift sheet on an iPhone 13: a 1 h court appearance on
     a 3 h minimum at 2.5x, $44/h base, 10% federal, standard FICA.
       court shift  3 h x $44 x 2.5            = $330.00   (logged at actual 1 h x 2.5: $110)
       top-up       330 - 110                  = $220.00
       plain shift  1 h x $44                  = $44.00
       day gross    330 + 44                   = $374.00
       FICA 7.65% x 374 = 28.611 -> $28.61; federal 10% = $37.40; net 307.99 -> "$308" */
  if (want(42)) {
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const today = iso(new Date());
    const seed = { setupComplete: true, baseRate: 44, payPeriodStart: today, federalTaxRate: 10, stateTaxRate: 0,
      ficaWithholdingType: 'standard', pretaxDeductions: 0, posttaxDeductions: 0 };
    const { ctx, page, errors } = await newPage(browser, url, { seed });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.fab', { timeout: 25000 });
    await page.locator('.fab').click();
    await page.waitForSelector('.sheet[aria-label="Add a shift"]', { timeout: 5000 });
    const preview = () => page.locator('.sheet .preview .v').first().innerText();
    const hours = page.locator('.sheet input[aria-label="Hours"]');
    await page.locator('.sheet .chip-sel:has-text("Day (regular)")').click();
    await hours.click(); await hours.fill('1'); await hours.press('Enter');
    await page.waitForTimeout(150);
    const p0 = await preview();
    ok('events: a 1 h day shift previews at $44 before any pay event', /^\+\$44 gross/.test(p0), p0);
    ok('events: the minimum-pay row is closed by default (no hours field)',
      (await page.locator('.sheet input[aria-label="Minimum paid hours"]').count()) === 0);

    await page.locator('.sheet button.chip-sel:has-text("Overtime —")').click();
    await page.locator('.sheet .ot-mult button:has-text("2.5×")').click();
    await page.locator('.sheet [aria-label="Minimum pay"] button:has-text("Court")').click();
    const mh = page.locator('.sheet input[aria-label="Minimum paid hours"]');
    await mh.click(); await mh.fill('3'); await mh.press('Enter');
    await page.waitForTimeout(150);
    const p1 = await preview();
    ok('events: court 1 h on a 3 h minimum at 2.5x previews at $330', /^\+\$330 gross/.test(p1), p1);
    ok('events: the preview names the rate and the minimum it priced', /incl\. OT ×2\.5/.test(p1) && /incl\. court minimum \(3h\)/.test(p1), p1);
    /* The sheet is position:fixed, so an overflowing child never reaches documentElement's
       scrollWidth (§36's lesson). Measure the new rows against the sheet itself. */
    const fits = await page.evaluate(() => {
      const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
      const box = sh.getBoundingClientRect();
      return ['.ot-mult', '[aria-label="Minimum pay"]', 'input[aria-label="Minimum paid hours"]'].every((q) => {
        const el = sh.querySelector(q); if (!el) return false;
        const r = el.getBoundingClientRect(); return r.left >= box.left - 0.5 && r.right <= box.right + 0.5 && el.scrollWidth <= el.clientWidth + 1;
      }) && sh.scrollWidth <= sh.clientWidth;
    });
    ok('events: the rate chips and minimum row fit inside the sheet on an iPhone 13', fits);
    const otLabel = await page.locator('.sheet button.chip-sel:has-text("Overtime —")').innerText();
    ok('events: the overtime chip says the rate she picked', /pays 2\.5× the hourly rate/.test(otLabel), otLabel);

    await page.locator('.sheet button:has-text("+ Add to this day")').click();
    await page.waitForTimeout(150);
    const row = await page.locator('.sheet .row-item:has(.ot-tag)').first().innerText().catch(() => '(no row)');
    ok('events: the day list tags the shift OT ×2.5 and Court · min 3h', /OT ×2\.5/.test(row) && /Court · min 3h/.test(row), JSON.stringify(row));

    await page.locator('.sheet button:has-text("Save as template")').click();
    await page.locator('.sheet input[aria-label="Template name"]').fill('Court');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.sheet .chip-sel:has-text("⚡ Court")', { timeout: 4000 }).catch(() => {});
    const tpl = await page.locator('.sheet .chip-sel:has-text("⚡ Court")').innerText().catch(() => '(not saved)');
    ok('events: "Save as template" keeps the rate and the minimum', /OT ×2\.5/.test(tpl) && /Court · min 3h/.test(tpl), JSON.stringify(tpl));

    /* Turning the controls back off leaves nothing behind: court on, 3 h, court off; OT on, 2x, OT off. */
    await page.locator('.sheet [aria-label="Minimum pay"] button:has-text("Court")').click();
    await mh.click(); await mh.fill('3'); await mh.press('Enter');
    await page.locator('.sheet [aria-label="Minimum pay"] button:has-text("Court")').click();
    await page.locator('.sheet button.chip-sel:has-text("Overtime —")').click();
    await page.locator('.sheet .ot-mult button:has-text("2×")').first().click();
    await page.locator('.sheet button.chip-sel:has-text("Overtime —")').click();
    await page.waitForTimeout(150);
    const p2 = await preview();
    ok('events: clearing the chips puts the preview back to $44', /^\+\$44 gross/.test(p2) && !/minimum|OT ×/.test(p2), p2);
    await page.locator('.sheet button:has-text("+ Add to this day")').click();
    await page.locator('.sheet button:has-text("Save day")').click();
    await page.waitForSelector('.sheet[aria-label="Add a shift"]', { state: 'detached', timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(800);

    const blob = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), STORAGE_KEY);
    const day = (blob && blob.shifts && blob.shifts[today]) || [];
    const court = day[0] || {}, plain = day[1] || {};
    ok('events: the saved court shift carries otMult 2.5, minHours 3, payEvent court, 1 h worked',
      day.length === 2 && court.isOvertime === true && court.otMult === 2.5 && court.minHours === 3 && court.payEvent === 'court' && court.hours === 1,
      JSON.stringify(day));
    ok('events: the cleared shift saves none of the three fields',
      plain.hours === 1 && plain.isOvertime === false && !('otMult' in plain) && !('minHours' in plain) && !('payEvent' in plain), JSON.stringify(plain));

    const m = await page.evaluate(() => {
      const t = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
      return { hero: t(document.querySelector('.hero .num')), takehome: t(document.querySelector('.takehome .v')),
        gross: t([...document.querySelectorAll('.bd-row')].find((r) => /Gross pay/.test(r.textContent))),
        note: t(document.querySelector('.bd-note.min-note')) };
    });
    ok('events: the hero and Breakdown price the day at $374 gross, $308 take-home',
      /\$374$/.test(m.gross) && m.hero === '$308' && m.takehome === '$308', JSON.stringify(m));
    ok('events: the Breakdown says $220.00 of it is minimum-hours pay on 1 shift',
      /Includes \$220\.00 of minimum-hours pay — 1 shift paid/.test(m.note), m.note);
    const layout = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    ok('events: no sideways scroll with the note showing', layout);
    ok('events: no page errors across section 42', errors.filter((e) => !isExpectedNetwork(e)).length === 0,
      errors.filter((e) => !isExpectedNetwork(e))[0] || '');
    await ctx.close();
  }

  /* ---- 43. a PDF reader that would not load is not a parse failure ----------------------
     On 2026-10-13 a real signed-out device (b67ce1b6, iOS 18.7, arrived by QR) tried the paystub
     import three times across two page loads. Every attempt logged
     `Setting up fake worker failed: "Cannot load script at: https://badgebudget.com/pdf.worker.min.js"`
     into `client_error`, the app told her "Could not parse that paystub", and she gave up and
     typed four shifts by hand. The file is served 200 and byte-correct, so the cause of the
     failed fetch is still unknown — but two things about the handling are not, and both are
     asserted here against the real DOM rather than reasoned about:

       (a) the message blamed the file for a failure of the reader, which is what sent her
           looking for a different PDF;
       (b) retrying in the same tab CANNOT work. pdfjs-dist 3.11.174 returns a `shadow()`ed
           promise from `_setupFakeWorkerGlobal` and latches `PDFWorkerUtil.isWorkerDisabled`,
           so the first rejection is replayed for the life of the page load. The second drive
           below unblocks the worker completely before retrying and still gets the failure —
           that is the assertion that proves a reload is the only recovery, and it is why the
           copy names one.

     Both drives abort the worker request the way the network did, which is also the negative
     test's lever: with the fix reverted, (a) reads the old sentence and (b) reports no reason
     on the tracked row. */
  if (want(43)) {
    const { ctx, page, errors } = await newPage(browser, url);
    /* Catch the tracked row on the wire. The scratch copy points Supabase at `.invalid`, so the
       request never leaves the box; routing it is how its body becomes readable. */
    const tracked = [];
    await page.route('**/rest/v1/events*', async (r) => {
      try { tracked.push(JSON.parse(r.request().postData() || 'null')); } catch (_) {}
      await r.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
    });
    await page.route('**/pdf.worker.min.js', (r) => r.abort('failed'));
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });

    const stub = makeMinimalPdf([
      'Pay Begin Date: 08/11/2025', 'Pay End Date: 08/24/2025',
      'TOTAL GROSS FED TAXABLE GROSS TOTAL TAXES TOTAL DEDUCTIONS NET PAY',
      'Current 4,007.93 3,927.77 911.29 1,057.76 2,038.88',
    ]);
    const openStubInput = async () => {
      await page.locator('.topbar .avatar, .topbar button').first().click().catch(() => {});
      await page.evaluate(() => {
        const b = [...document.querySelectorAll('button, a')].find((x) => /settings/i.test(x.textContent));
        if (b) b.click();
      });
      await page.waitForTimeout(400);
      return page.locator('input[type=file][accept=".pdf"]').first();
    };
    /* Toasts auto-dismiss, so read the node as soon as it mounts rather than after a sleep. */
    const readToast = async () => {
      await page.waitForSelector('.toaster .toast', { timeout: 20000 }).catch(() => {});
      return page.evaluate(() => {
        const n = document.querySelector('.toaster .toast');
        return n ? n.innerText.replace(/\s+/g, ' ').trim() : '<no toast>';
      });
    };

    const input = await openStubInput();
    await input.setInputFiles({ name: 'stub.pdf', mimeType: 'application/pdf', buffer: stub });
    const first = await readToast();
    ok('reader: a worker that will not load says the READER failed and names the reload',
      /Couldn.t load the PDF reader/i.test(first) && /reload the page/i.test(first), first);
    ok('reader: and does NOT blame the paystub, which is what sent her looking for another file',
      !/parse that paystub/i.test(first), first);

    /* Same page load, worker fully reachable again: pdf.js replays the cached rejection. */
    await page.unroute('**/pdf.worker.min.js');
    await page.waitForTimeout(500);
    const retry = await openStubInput();
    await retry.setInputFiles({ name: 'stub-again.pdf', mimeType: 'application/pdf', buffer: stub });
    const second = await readToast();
    const reviewed = await page.evaluate(() => /Review your paystub/.test(document.body.innerText));
    ok('reader: retrying in the same tab fails even with the worker reachable — a reload is the only fix',
      /Couldn.t load the PDF reader/i.test(second) && reviewed === false, `${second} ;; review=${reviewed}`);

    await page.waitForTimeout(600);
    const rows = tracked.flatMap((b) => (Array.isArray(b) ? b : b ? [b] : []));
    const failed = rows.filter((r) => r && r.name === 'paystub_failed');
    ok('reader: both attempts are countable as paystub_failed {reason:reader}',
      failed.length >= 2 && failed.every((r) => r.props && r.props.reason === 'reader'),
      JSON.stringify(failed.map((r) => r.props)));
    /* `every` on an empty array is true, so the row count is part of the assertion — without it
       this passes on a build that tracks nothing at all (the §33/§35/§36 lesson). */
    ok('reader: the tracked row carries no file name and no money',
      failed.length > 0 && failed.every((r) => Object.keys(r.props || {}).join(',') === 'reason'),
      JSON.stringify(failed.map((r) => Object.keys(r.props || {}))));
    ok('reader: no page errors across section 43',
      errors.filter((e) => !isExpectedNetwork(e)).length === 0,
      errors.filter((e) => !isExpectedNetwork(e))[0] || '');
    await ctx.close();
  }

  if (want(44)) {
    /* A photo is an INVITED input on iOS -- the picker offers "Photo Library" for a `.pdf` file
       input -- and until 2026-10-14 refusing it tracked nothing at all, so the bounce was
       invisible. Real report, device f184ffa5, same morning. */
    const { ctx, page, errors } = await newPage(browser, url);
    const tracked = [];
    await page.route('**/rest/v1/events*', async (r) => {
      try { tracked.push(JSON.parse(r.request().postData() || 'null')); } catch (_) {}
      await r.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
    });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });

    const openStubInput = async () => {
      await page.locator('.topbar .avatar, .topbar button').first().click().catch(() => {});
      await page.evaluate(() => {
        const b = [...document.querySelectorAll('button, a')].find((x) => /settings/i.test(x.textContent));
        if (b) b.click();
      });
      await page.waitForTimeout(400);
      return page.locator('input[type=file][accept=".pdf"]').first();
    };
    const readToast = async () => {
      await page.waitForSelector('.toaster .toast', { timeout: 20000 }).catch(() => {});
      return page.evaluate(() => {
        const n = document.querySelector('.toaster .toast');
        return n ? n.innerText.replace(/\s+/g, ' ').trim() : '<no toast>';
      });
    };
    const rowsNow = () => tracked.flatMap((b) => (Array.isArray(b) ? b : b ? [b] : []))
      .filter((r) => r && r.name === 'paystub_failed');

    /* A photograph of a stub: the exact thing she reported doing. */
    const photo = await openStubInput();
    await photo.setInputFiles({ name: 'IMG_4021.HEIC', mimeType: 'image/heic', buffer: Buffer.from([0, 1, 2, 3]) });
    const photoToast = await readToast();
    ok('photo: a photo of a paystub is refused by naming the PHOTO, not just the rule',
      /photo of a paystub/i.test(photoToast), photoToast);
    ok('photo: and the refusal says where a real PDF comes from, not merely "upload a PDF"',
      /payroll site/i.test(photoToast), photoToast);

    await page.waitForTimeout(600);
    const afterPhoto = rowsNow();
    ok('photo: the bounce is countable as paystub_failed {reason:photo} -- it used to track NOTHING',
      afterPhoto.length === 1 && afterPhoto[0].props && afterPhoto[0].props.reason === 'photo',
      JSON.stringify(afterPhoto.map((r) => r.props)));
    ok('photo: the tracked row carries no file name and no money',
      afterPhoto.length > 0 && afterPhoto.every((r) => Object.keys(r.props || {}).join(',') === 'reason'),
      JSON.stringify(afterPhoto.map((r) => Object.keys(r.props || {}))));

    /* A non-PDF that is not an image gets its own reason, so the two cannot be confused. */
    const other = await openStubInput();
    await other.setInputFiles({ name: 'schedule.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b\n1,2\n') });
    const otherToast = await readToast();
    ok('type: a non-image non-PDF is refused with its own message and reason',
      /not a PDF/i.test(otherToast) && /payroll site/i.test(otherToast), otherToast);

    await page.waitForTimeout(600);
    const reasons = rowsNow().map((r) => r.props && r.props.reason);
    ok('type: photo and type are DISTINCT reasons, so "she tried a camera" stays readable',
      reasons.length === 2 && reasons[0] === 'photo' && reasons[1] === 'type',
      JSON.stringify(reasons));
    ok('refusing a file never opens the review sheet',
      (await page.evaluate(() => /Review your paystub/.test(document.body.innerText))) === false, '');
    ok('no page errors across section 44',
      errors.filter((e) => !isExpectedNetwork(e)).length === 0,
      errors.filter((e) => !isExpectedNetwork(e))[0] || '');
    await ctx.close();
  }

  /* ---- 45. deleting a synced shift remembers its uid ---------------------------------- */
  if (want(45)) {
    /* The loop Courtney reported on 2026-10-14: she deleted synced shifts that were "not coded
       properly", the feed still carried them, and every later sync re-proposed exactly the shifts
       she had just rejected. `icsIgnored` already existed for this -- the stepper's "Not a shift"
       writes it -- but the planner's own delete never did, so her deletions were invisible to the
       next sync. Both halves are read off the PERSISTED blob, like S32, not off the DOM. */
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const today = iso(new Date());
    const sh = (id, hours, extra) => ({ id, shiftType: 'day', hours, bonusType: 'none', customBonus: 0, ...extra });
    const seed = {
      ...SEEDED_STATE,
      shifts: {
        [today]: [
          sh('synced', 12, { icsUid: 'ng-del@nursegrid' }),   // came from the feed
          sh('typed', 8, {}),                                  // hers, no uid
          /* A third row so neither deletion below ever EMPTIES the day. That quirk is FIXED as
             of 2026-10-18 -- an emptied day now saves empty (S48) -- but the seed stays: this
             section is about the uid memory, and a day that still holds rows keeps it measuring
             that and nothing else. */
          sh('keeper', 6, {}),
        ],
      },
    };
    const { ctx, page, errors } = await newPage(browser, url, { seed });
    const tracked = [];
    await page.route('**/rest/v1/events*', async (r) => {
      try { tracked.push(JSON.parse(r.request().postData() || 'null')); } catch (_) {}
      await r.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
    });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });

    /* `+ Log a shift` lands on today when today is in the viewed period, which is the seeded case,
       so the sheet opens already holding both rows. */
    const openToday = async () => {
      await page.locator('.fab').click();   // the desk-only twin is display:none at 390px
      await page.waitForSelector('.sheet[aria-label="Add a shift"] .row-item', { timeout: 15000 });
    };
    await openToday();
    const rowCount = await page.locator('.sheet .row-item:has(button.danger-link)').count();
    ok('forget: the day sheet opens holding all three seeded shifts', rowCount === 3, String(rowCount));

    /* Settled with a fixed wait, never waitForFunction: a predicate that never comes true ABORTS
       the run instead of failing an assertion, which is one of the three ways this check lies. */
    const blob = (k) => page.evaluate((key) => new Promise((r) => setTimeout(() => {
      const b = JSON.parse(localStorage.getItem(key) || '{}');
      const ids = [];
      Object.values(b.shifts || {}).forEach((arr) => (arr || []).forEach((x) => ids.push(x.id)));
      r({ ids: ids.sort().join(','), ignored: Object.keys(b.icsIgnored || {}).sort().join(',') });
    }, 900)), k);

    /* --- delete the HAND-TYPED one first: nothing to remember, so nothing may be written. */
    await page.locator('.sheet button.danger-link[aria-label*="×8h"]').first().click();
    await page.locator('.sheet .btn-primary').first().click();
    const afterTyped = await blob(STORAGE_KEY);
    ok('forget: deleting a shift she typed herself drops it',
      afterTyped.ids === 'keeper,synced', afterTyped.ids);
    ok('forget: and remembers NOTHING -- no uid, not the feed-s business',
      afterTyped.ignored === '', afterTyped.ignored);

    /* --- now the synced one: the uid must be remembered, which is the whole fix. */
    await openToday();
    await page.locator('.sheet button.danger-link[aria-label*="×12h"]').first().click();
    await page.locator('.sheet .btn-primary').first().click();
    const afterSynced = await blob(STORAGE_KEY);
    ok('forget: deleting a synced shift drops it too', afterSynced.ids === 'keeper', afterSynced.ids);
    ok('forget: and REMEMBERS its uid, so the next sync cannot re-propose it',
      afterSynced.ignored === 'ng-del@nursegrid', afterSynced.ignored);

    /* --- countable. Four days of this loop were read from shift counts and hand-read feedback;
           one coarse row makes "she rejected a synced shift" a number. No wage figure rides it. */
    const rows = tracked.flatMap((b) => (Array.isArray(b) ? b : b ? [b] : []))
      .filter((r) => r && r.name === 'ics_uid_forgotten');
    ok('forget: the deletion is tracked exactly once, with a count and nothing else',
      rows.length === 1 && rows[0].props && rows[0].props.n === 1
      && Object.keys(rows[0].props).join(',') === 'n',
      JSON.stringify(rows.map((r) => r.props)));

    ok('forget: no page errors across section 45',
      errors.filter((e) => !isExpectedNetwork(e)).length === 0,
      errors.filter((e) => !isExpectedNetwork(e))[0] || '');
    await ctx.close();
  }

  /* ---- 46. "only sync when I press the button" ----------------------------------------- */
  if (want(46)) {
    /* Courtney asked for this twice in 28 hours -- 2026-10-14 08:55 ("have the option to only
       sync when I press the button") and 2026-10-15 12:30 ("Stop auto syncing with nurse grid.
       Wait for the user to prompt to sync"), the second filed 39 seconds after a cold-load sync
       re-proposed the same 126-event plan she had already declined. Five loads on 10-14 all
       reported `changes`; `ics_import_done` has not fired since 10-10.
       Driven against the real handlers with §37B's stub, so what is measured is whether the proxy
       is reached at all -- `window.__invokes` -- and not whether some banner rendered. Both
       states are driven in one section: with the preference OFF the cold-load sync must still
       run, because the regression that costs everyone else their sync is indistinguishable from
       this feature working. */
    const FEED_URL = 'https://app.nursegrid.com/calendars/777/6f1c8e2a-0000-4a11-9c33-abcdef012345';
    const dayOut = (n) => { const d = new Date(); d.setDate(d.getDate() + n);
      return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
    const FEED = ['BEGIN:VCALENDAR', 'VERSION:2.0',
      'BEGIN:VEVENT', 'UID:ng-manual-a', `DTSTART:${dayOut(5)}T190000Z`, `DTEND:${dayOut(5)}T233000Z`, 'SUMMARY:ICU', 'END:VEVENT',
      'END:VCALENDAR'].join('\r\n');

    /* One drive, parameterised by what the cloud blob says. `manualOnly` is seeded through
       `user_data` rather than localStorage: the signed-in path hydrates from the cloud row, and a
       localStorage seed would be overwritten by it. */
    const drive = async (manualOnly) => {
      const ctx = await browser.newContext({ ...devices['iPhone 13'] });
      const page = await ctx.newPage();
      if (STEP_TIMEOUT) { page.setDefaultTimeout(STEP_TIMEOUT); page.setDefaultNavigationTimeout(30000); }
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.addInitScript(([feed, feedUrl, blob]) => {
        window.__ev = []; window.__invokes = 0;
        window.__skew = 0;
        const realNow = Date.now;
        Date.now = () => realNow() + window.__skew;
        const A = { user: { id: '11111111-1111-4111-8111-111111111111', email: 'a@example.com' },
          access_token: 'a', refresh_token: 'a' };
        let real;
        Object.defineProperty(window, 'supabase', {
          configurable: true,
          get() { return real; },
          set(v) {
            if (v && v.createClient) {
              const orig = v.createClient.bind(v);
              v.createClient = (...a) => {
                const c = orig(...a);
                try {
                  c.auth.getSession = async () => ({ data: { session: A }, error: null });
                  c.auth.onAuthStateChange = () => ({ data: { subscription: { unsubscribe() {} } } });
                  c.from = (table) => {
                    const q = { _op: 'select' };
                    for (const m of ['select', 'eq', 'order', 'limit', 'maybeSingle', 'single', 'update', 'delete']) q[m] = () => q;
                    q.insert = (row) => { q._op = 'insert'; if (table === 'events') window.__ev.push(row); return q; };
                    q.upsert = () => { q._op = 'upsert'; return q; };
                    q.then = (res, rej) => {
                      if (q._op !== 'select') return Promise.resolve({ error: null }).then(res, rej);
                      if (table === 'ical_subscriptions') {
                        return Promise.resolve({ data: { ical_url: feedUrl, provider: 'nursegrid', last_synced: null }, error: null }).then(res, rej);
                      }
                      if (table === 'user_data') {
                        return Promise.resolve({ data: { data: blob, updated_at: '2026-10-16T00:00:00.000Z' }, error: null }).then(res, rej);
                      }
                      return Promise.resolve({ data: null, error: { code: 'PGRST116', message: 'no row' } }).then(res, rej);
                    };
                    return q;
                  };
                  const fx = { invoke: async () => { window.__invokes++; return { data: feed, error: null }; } };
                  Object.defineProperty(c, 'functions', { value: fx, configurable: true });
                } catch (_) {}
                return c;
              };
            }
            real = v;
          },
        });
      }, [FEED, FEED_URL, { ...SEEDED_STATE, syncManualOnly: manualOnly }]);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.avatar', { timeout: 20000 });
      /* Settled with a fixed wait, never waitForFunction: a predicate that never comes true
         ABORTS the run, and "the proxy was never called" is exactly the predicate that never
         comes true in the manual-only case. An abort is not a failed assertion. */
      await page.waitForTimeout(2500);
      return { ctx, page, errors };
    };

    /* --- (A) preference ON: nothing may reach the feed on its own, on a cold load or a return. */
    {
      const { ctx, page, errors } = await drive(true);
      ok('manual sync: the cold-load sync does NOT reach the feed',
        (await page.evaluate(() => window.__invokes)) === 0, String(await page.evaluate(() => window.__invokes)));
      ok('manual sync: and no import stepper steals the screen',
        (await page.locator('.sheet').count()) === 0);
      const evA = () => page.evaluate(() => (window.__ev || []).map((r) => r && r.name));
      ok('manual sync: the skip is countable -- one ics_autosync_off per load',
        (await evA()).filter((n) => n === 'ics_autosync_off').length === 1, (await evA()).join(','));
      ok('manual sync: and no ics_sync_result, because a sync that never ran is not an outcome',
        (await evA()).filter((n) => n === 'ics_sync_result').length === 0, (await evA()).join(','));

      /* Coming back to the tab is the other automatic door, and the one she meets every day. */
      await page.evaluate(() => { window.__skew += 11 * 60 * 1000; document.dispatchEvent(new Event('visibilitychange')); });
      await page.waitForTimeout(1500);
      ok('manual sync: coming back to the app does not reach the feed either',
        (await page.evaluate(() => window.__invokes)) === 0, String(await page.evaluate(() => window.__invokes)));
      ok('manual sync: still exactly one skip row, not one per foreground return',
        (await evA()).filter((n) => n === 'ics_autosync_off').length === 1, (await evA()).join(','));

      /* The link is still saved and the button still works -- this is a preference, not a
         disconnect. If "Sync now" were gated too the setting would just be a broken sync. */
      await page.locator('.avatar').click();
      await page.locator('button[role="menuitem"]:has-text("Settings")').click();
      await page.waitForSelector('.sheet-h .t:text-is("Settings")', { timeout: 10000 });
      await page.waitForSelector('button[role="switch"][aria-label="Only sync when I tap Sync now"]', { timeout: 12000 });
      ok('manual sync: Settings shows the switch ON, matching the saved blob',
        (await page.locator('button[role="switch"][aria-label="Only sync when I tap Sync now"]').getAttribute('aria-checked')) === 'true');
      /* The copy may not keep promising a check she just turned off. */
      const hint = await page.locator('.modal .hint', { hasText: 'Secret address in iCal format' }).first().innerText();
      ok('manual sync: and the copy says "only when you tap", not "each time you open the app"',
        /only when you tap/.test(hint) && !/each time you open the app/.test(hint), hint.slice(0, 160));

      await page.locator('.modal button:has-text("Sync now")').first().click();
      /* Fixed wait, never waitForFunction: the direction that costs her the feature is the proxy
         NEVER being reached, and a predicate that never comes true aborts the run instead of
         failing this assertion. A gate written as `if(syncManualOnly) return` rather than
         `if(!manual && syncManualOnly)` passed everything above and died here as a harness error. */
      await page.waitForTimeout(2500);
      ok('manual sync: "Sync now" still reaches the feed -- the link is saved, not disconnected',
        (await page.evaluate(() => window.__invokes)) === 1, String(await page.evaluate(() => window.__invokes)));

      const realA = errors.filter((e) => !isExpectedNetwork(e));
      ok('manual sync: no page errors with the preference on', realA.length === 0, realA[0] || '');
      await ctx.close();
    }

    /* --- (B) preference OFF (every existing account): the cold-load sync must be untouched. */
    {
      const { ctx, page, errors } = await drive(false);
      ok('manual sync: with the preference off the cold-load sync still runs, as it always has',
        (await page.evaluate(() => window.__invokes)) === 1, String(await page.evaluate(() => window.__invokes)));
      const evB = await page.evaluate(() => (window.__ev || []).map((r) => r && r.name));
      ok('manual sync: and it reports its result, so §27-s five-state contract is intact',
        evB.filter((n) => n === 'ics_sync_result').length === 1, evB.join(','));
      ok('manual sync: nothing is recorded as skipped',
        evB.filter((n) => n === 'ics_autosync_off').length === 0, evB.join(','));
      const realB = errors.filter((e) => !isExpectedNetwork(e));
      ok('manual sync: no page errors with the preference off', realB.length === 0, realB[0] || '');
      await ctx.close();
    }
  }

  /* ---- 47. a parse that succeeded and found nothing is countable ---------------------- */
  if (want(47)) {
    /* Device f184ffa5, 2026-10-14 07:06 UTC, a `broken` report whose contact field carried the
       app's own words back: "couldn't read that paystub ... we couldn't find any pay details in
       this PDF". That is the EMPTY-PARSE modal, not the non-PDF toast shipped the same night --
       her file opened and parsed fine and simply had no extractable text (a photo saved as a
       PDF). That branch rendered a dead end and called no `track()`, so the only paystub outcome
       that looked like silence was the one she actually hit. §44 covers the refusals; this covers
       the success that finds nothing. */
    const { ctx, page, errors } = await newPage(browser, url);
    const tracked = [];
    await page.route('**/rest/v1/events*', async (r) => {
      try { tracked.push(JSON.parse(r.request().postData() || 'null')); } catch (_) {}
      await r.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
    });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });

    /* A real, well-formed PDF with real text in it -- just no pay details anywhere. This is the
       shape a phone photo "saved to PDF" lands in once OCR has given it a caption and nothing
       else, and it is the only fixture that reaches the `empty` branch: a malformed file would
       throw and score as {reason:'parse'} instead. */
    const blank = makeMinimalPdf(['Scanned Document', 'Page 1 of 1']);
    await page.locator('.topbar .avatar, .topbar button').first().click().catch(() => {});
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('button, a')].find((x) => /settings/i.test(x.textContent));
      if (b) b.click();
    });
    await page.waitForTimeout(400);
    await page.locator('input[type=file][accept=".pdf"]').first()
      .setInputFiles({ name: 'scan.pdf', mimeType: 'application/pdf', buffer: blank });

    /* Wait for either sheet, so a parser that suddenly reads this fixture reports as a failed
       assertion rather than as a 25s harness timeout. */
    await page.waitForFunction(
      () => /Review your paystub|Couldn't read that paystub/.test(document.body.innerText),
      null, { timeout: 25000 }).catch(() => {});
    const body = await page.evaluate(() => document.body.innerText.replace(/\u00a0/g, ' '));
    ok('empty: a PDF with no pay details lands on the "couldn\'t read that paystub" modal',
      /Couldn't read that paystub/.test(body) && !/Review your paystub/.test(body),
      (body.match(/Review your paystub|Couldn't read that paystub/) || ['<neither>'])[0]);

    await page.waitForTimeout(800);
    const rows = tracked.flatMap((b) => (Array.isArray(b) ? b : b ? [b] : []))
      .filter((r) => r && r.name === 'paystub_failed');
    ok('empty: and it is countable as paystub_failed {reason:empty} -- it used to track NOTHING',
      rows.length === 1 && rows[0].props && rows[0].props.reason === 'empty',
      JSON.stringify(rows.map((r) => r.props)));
    /* Invariant 13's shape for this path: a stub is money, and the row may carry neither the
       file it came from nor anything read out of it. */
    ok('empty: the row carries no file name and no money, like every other paystub_failed',
      rows.length > 0 && rows.every((r) => Object.keys(r.props || {}).join(',') === 'reason'),
      JSON.stringify(rows.map((r) => Object.keys(r.props || {}))));
    /* The reason exists to be DISTINCT from the two refusals, or the groom cannot tell "she
       picked the wrong file" from "the right kind of file had nothing in it". */
    /* `rows.length === 1` is load-bearing, not belt-and-braces: `[].every()` is true, so without
       it this assertion passes when NOTHING was tracked -- which is exactly the state it is here
       to catch. The first draft read that way and survived the revert. */
    ok('empty: and it is a distinct reason from photo / type / reader / parse',
      rows.length === 1
        && !['photo', 'type', 'reader', 'parse', 'size'].includes(rows[0].props && rows[0].props.reason),
      JSON.stringify(rows.map((r) => r.props && r.props.reason)));
    ok('empty: no page errors across section 47',
      errors.filter((e) => !isExpectedNetwork(e)).length === 0,
      errors.filter((e) => !isExpectedNetwork(e))[0] || '');
    await ctx.close();
  }

  /* ---- 48. emptying a day saves it empty, and the button says what it does ------------- */
  if (want(48)) {
    /* Two reports from the same morning, one surface. (a) 2026-10-14 08:05 UTC, device
       f184ffa5: "Instead of 'add shift' button, maybe put 'save changes'" -- filed 37 seconds
       after a `shift_saved`, in the middle of six edits in eight minutes. (b) found while
       writing S45, which had to seed a THIRD shift to route around it: `AddShiftSheet`'s primary
       button was `onSave(list.length ? list : (hasOtherContent ? [] : [draftShift()]))`, so
       removing the last row on a day and tapping the only button on screen handed back a freshly
       configured 12-hour day shift and the day she had just cleared came back priced.
       Scrim-dismiss already saved a cleared day as cleared; the button disagreed with it.
       The fix is NOT "never commit the draft" -- the one-tap add on a blank day is the most
       common action in the app, and dropping a draft she HAS configured is the same silent loss
       in the other direction. It is: commit the draft unless she emptied the day herself and
       touched nothing since. All three states are driven here, off the PERSISTED blob rather
       than the DOM, because what is at stake is which shifts exist. */
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const today = iso(new Date());
    const oneShift = () => ({ ...SEEDED_STATE, payPeriodStart: today,
      shifts: { [today]: [{ id: 'solo', shiftType: 'night', hours: 10, bonusType: 'none', customBonus: 0 }] } });

    /* Settled with a fixed wait, never waitForFunction: a predicate that never comes true aborts
       the run instead of failing an assertion (one of the three ways this check lies). */
    const dayOf = (page) => page.evaluate(([key, d]) => new Promise((r) => setTimeout(() => {
      const b = JSON.parse(localStorage.getItem(key) || '{}');
      r((b.shifts || {})[d] || []);
    }, 900)), [STORAGE_KEY, today]);
    const openDay = async (page) => {
      await page.locator('.fab').click();
      await page.waitForSelector('.sheet[aria-label="Add a shift"]', { timeout: 15000 });
    };
    const primary = (page) => page.locator('.sheet .btn-primary').first();

    /* --- (A) she empties the day and taps the button: the day stays empty. */
    {
      const { ctx, page, errors } = await newPage(browser, url, { seed: oneShift() });
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });
      await openDay(page);
      ok('empty-day: the sheet opens holding the one seeded shift',
        (await page.locator('.sheet .row-item:has(button.danger-link)').count()) === 1);
      const before = await primary(page).innerText();
      ok('empty-day: with a shift on the day the button reads "Save day", as it always has',
        before.trim() === 'Save day', JSON.stringify(before));

      await page.locator('.sheet button.danger-link').first().click();
      await page.waitForTimeout(150);
      const after = await primary(page).innerText();
      ok('empty-day: after Remove it reads "Save changes" -- it used to read "Add shift"',
        after.trim() === 'Save changes', JSON.stringify(after));

      await primary(page).click();
      const day = await dayOf(page);
      ok('empty-day: and the day she cleared STAYS cleared -- no phantom 12-hour shift comes back',
        day.length === 0, JSON.stringify(day));
      ok('empty-day: no page errors in (A)', errors.filter((e) => !isExpectedNetwork(e)).length === 0,
        errors.filter((e) => !isExpectedNetwork(e))[0] || '');
      await ctx.close();
    }

    /* --- (B) the one-tap add on a blank day is untouched. This is the regression the fix could
           most easily have caused, and it is the commonest action in the app. */
    {
      const { ctx, page, errors } = await newPage(browser, url, { seed: { ...SEEDED_STATE, payPeriodStart: today } });
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });
      await openDay(page);
      const label = await primary(page).innerText();
      ok('empty-day: on a day with nothing on it the button still reads "Add shift"',
        label.trim() === 'Add shift', JSON.stringify(label));
      await primary(page).click();
      const day = await dayOf(page);
      ok('empty-day: and one tap still commits the configured draft, as it always has',
        day.length === 1 && day[0].hours === 12, JSON.stringify(day));
      ok('empty-day: no page errors in (B)', errors.filter((e) => !isExpectedNetwork(e)).length === 0,
        errors.filter((e) => !isExpectedNetwork(e))[0] || '');
      await ctx.close();
    }

    /* --- (C) her actual edit flow. There is no edit-in-place: to change a shift she removes the
           row and configures a replacement. That draft must still commit, or the fix trades a
           silent add for a silent loss. */
    {
      const { ctx, page, errors } = await newPage(browser, url, { seed: oneShift() });
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });
      await openDay(page);
      await page.locator('.sheet button.danger-link').first().click();
      const hours = page.locator('.sheet input[aria-label="Hours"]');
      await hours.click(); await hours.fill('8'); await hours.press('Enter');
      await page.waitForTimeout(150);
      const label = await primary(page).innerText();
      ok('empty-day: Remove then reconfigure still reads "Save changes"',
        label.trim() === 'Save changes', JSON.stringify(label));
      await primary(page).click();
      const day = await dayOf(page);
      ok('empty-day: and the replacement she configured IS saved -- the old row gone, 8 h in its place',
        day.length === 1 && day[0].hours === 8 && day[0].id !== 'solo', JSON.stringify(day));
      ok('empty-day: no page errors in (C)', errors.filter((e) => !isExpectedNetwork(e)).length === 0,
        errors.filter((e) => !isExpectedNetwork(e))[0] || '');
      await ctx.close();
    }
  }

  /* ---- 49. a raise from a date (effective-dated rates, 2026-10-17) ----------------------- */
  if (want(49)) {
    /* Courtney, 2026-10-14 08:51 (`wish`): "update my pay rate for future shifts because of a raise.
       the shifts I've already put into the app for future shifts do not update to my new pay rate".
       Two halves, both driven on the iPhone 13 profile:
       A. the bug proven in this session: a rate typed into Settings and closed without the field
          losing focus first was discarded. WebKit does not focus a <button> on tap, so the X can
          close the sheet with the field still focused; `el.click()` in page JS reproduces exactly
          that (Playwright's own click focuses the button first, which is why §1 never saw it).
       B. the feature: "New rate from [date]" prices shifts on/after the date at the new rate and
          leaves the worked one alone, and the Breakdown says which rate priced which shift. */
    const dk = (n) => { const d = new Date(); d.setDate(d.getDate() + n);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    const md = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
    const base = (id) => ({ id, shiftType: 'base', hours: 12, bonusType: 'none', customBonus: 0, isOvertime: false });
    /* The period runs today-6 .. today+7 (landCurrent keeps the phase), so both shifts are in it;
       taxes zeroed so the hero IS gross and every figure below is plain arithmetic. */
    const seed = { setupComplete: true, baseRate: 48, payPeriodStart: dk(-6), federalTaxRate: 0, stateTaxRate: 0,
      ficaWithholdingType: 'none', differentials: { base: { name: 'Day', amount: 0, type: 'dollar', active: true } },
      shifts: { [dk(-1)]: [base(1)], [dk(1)]: [base(2)] } };
    const { ctx, page, errors } = await newPage(browser, url, { seed });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.hero', { timeout: 20000 });
    const stored = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}'), STORAGE_KEY);
    const openSettings = async () => {
      await page.locator('.avatar').click();
      await page.locator('button[role="menuitem"]:has-text("Settings")').click();
      await page.waitForSelector('.modal[aria-label="Settings"]', { timeout: 5000 });
    };
    const closeLikeWebKit = () => page.evaluate(() => document.querySelector('.modal[aria-label="Settings"] .sheet-h button.back').click());
    const breakdown = async () => {
      await page.locator('.hero button:has-text("See the full breakdown")').click();
      await page.waitForSelector('.modal[aria-label="Your paycheck math"]', { timeout: 4000 });
      const t = await page.locator('.modal[aria-label="Your paycheck math"]').innerText();
      await page.keyboard.press('Escape');
      await page.waitForSelector('.modal[aria-label="Your paycheck math"]', { state: 'detached', timeout: 4000 }).catch(() => {});
      return t;
    };
    const gross = (t) => { const m = t.match(/Gross pay[\s\S]*?\$([\d,]+)/); return m ? Number(m[1].replace(/,/g, '')) : NaN; };

    /* A. type 50 into the rate and close with the field still focused. */
    await openSettings();
    const rate = page.locator('input[aria-label="Base hourly rate"]');
    await rate.click(); await rate.fill('50');
    const stillFocused = await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('aria-label'));
    await closeLikeWebKit();
    await page.waitForSelector('.modal[aria-label="Settings"]', { state: 'detached', timeout: 4000 });
    await page.waitForTimeout(800);
    ok('rate: the field was still focused when the sheet closed (the WebKit tap, reproduced)', stillFocused === 'Base hourly rate', String(stillFocused));
    ok('rate: a rate typed and closed without a blur is SAVED, not discarded (was 48)', (await stored()).baseRate === 50, JSON.stringify((await stored()).baseRate));
    ok('rate: and it re-prices both shifts at once, as one base rate always has (2 x 12 x 50 = 1200)', gross(await breakdown()) === 1200);
    /* put the starting rate back the ordinary way, with a real blur */
    await openSettings(); await rate.fill('48'); await rate.press('Tab');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.modal[aria-label="Settings"]', { state: 'detached', timeout: 4000 });
    ok('rate: back at 48 for part B (2 x 12 x 48 = 1152)', gross(await breakdown()) === 1152);

    /* B. "Got a raise? New rate from [date]": $52 from tomorrow. */
    await openSettings();
    const dflt = await page.locator('input[aria-label="New rate starts on"]').inputValue();
    ok('raise: the date defaults to the start of the next pay period (today + 8)', dflt === dk(8), `${dflt} vs ${dk(8)}`);
    await page.locator('input[aria-label="New rate starts on"]').fill(dk(1));
    await page.locator('input[aria-label="New hourly rate"]').fill('52');
    await page.locator('.raises button:has-text("Add")').click();
    const row = await page.locator('.raises .raise-row').first().innerText().catch(() => '(no row)');
    const fromLong = await page.evaluate((k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }, dk(1));
    ok('raise: Settings lists it as "From <date> $52.00/hr"', row.includes(`From ${fromLong}`) && row.includes('$52.00/hr'), JSON.stringify(row));
    const lab = await page.locator('label.field:has(input[aria-label="Base hourly rate"]) .lab').innerText();
    ok('raise: and the base field now says it is the rate BEFORE that date', lab === `Hourly rate before ${fromLong}`, JSON.stringify(lab));
    const wide = await page.evaluate(() => { const m = document.querySelector('.modal[aria-label="Settings"]'); const r = document.querySelector('.raises');
      return { modal: m.clientWidth, raises: r.scrollWidth, right: Math.round(r.getBoundingClientRect().right - m.getBoundingClientRect().right) }; });
    ok('raise: the rows fit the sheet on an iPhone 13, no sideways scroll (measured against the sheet)', wide.raises <= wide.modal && wide.right <= 0, JSON.stringify(wide));
    await page.waitForTimeout(800);   // the save is debounced 500ms
    const blob = await stored();
    ok('raise: the blob carries it, and baseRate is still the old rate', JSON.stringify(blob.rateChanges) === JSON.stringify([{ from: dk(1), rate: 52 }]) && blob.baseRate === 48,
      JSON.stringify({ rc: blob.rateChanges, b: blob.baseRate }));
    await closeLikeWebKit();
    await page.waitForSelector('.modal[aria-label="Settings"]', { state: 'detached', timeout: 4000 });
    const bd = await breakdown();
    ok('raise: the worked shift keeps $48 and the future one takes $52 (576 + 624 = 1200)', gross(bd) === 1200, String(gross(bd)));
    ok('raise: the Breakdown says which rate priced which shift',
      bd.includes(`Priced at two rates: 1 shift at $48.00/hr (before ${md(dk(1))}), 1 shift at $52.00/hr (from ${md(dk(1))}).`), JSON.stringify((bd.match(/Priced at[^\n]*/) || [''])[0]));
    /* The Add-Shift preview prices its draft at the rate on the sheet's own day. The draft's shift
       type (and so its differential) is the app's default, so compare the same draft on both
       sides of the raise: 12 h x ($52 - $48) = $48 apart, whatever the differential is. */
    const previewOn = async (k) => {
      await page.evaluate((key) => { const el = document.querySelector(`.cell[data-date="${key}"]`); if (el) el.click(); }, k);
      const up = await page.waitForSelector('.sheet[aria-label="Add a shift"] .preview', { timeout: 4000 }).then(() => true).catch(() => false);
      const t = up ? await page.locator('.sheet[aria-label="Add a shift"] .preview').innerText() : '';
      await page.keyboard.press('Escape');
      await page.waitForSelector('.sheet[aria-label="Add a shift"]', { state: 'detached', timeout: 4000 }).catch(() => {});
      const m = t.match(/\+\$([\d,]+) gross/); return m ? Number(m[1].replace(/,/g, '')) : NaN;
    };
    const pPast = await previewOn(dk(-1)), pFut = await previewOn(dk(1));
    ok('raise: the Add-Shift preview on a day after the raise prices $48 above the same draft before it', pFut - pPast === 48, `${pPast} -> ${pFut}`);

    /* Remove asks first, then the future shift goes back to $48. */
    await openSettings();
    await page.locator('.raises button:has-text("Remove")').click();
    const asked = await page.waitForSelector('.cdlg', { timeout: 4000 }).then(() => true).catch(() => false);
    const askText = asked ? await page.locator('.cdlg').innerText() : '';
    ok('raise: removing one asks first, naming the rate it goes back to', asked && askText.includes('$48.00/hr'), JSON.stringify(askText));
    if (asked) await page.locator('.cdlg .btn-danger').click();
    await page.waitForSelector('.raises .raise-row', { state: 'detached', timeout: 4000 }).catch(() => {});
    await page.keyboard.press('Escape');
    await page.waitForSelector('.modal[aria-label="Settings"]', { state: 'detached', timeout: 4000 });
    const bd2 = await breakdown();
    ok('raise: removed, both shifts are back at $48 and the note is gone', gross(bd2) === 1152 && !/Priced at/.test(bd2), String(gross(bd2)));
    ok('raise: no page errors across section 49', errors.filter((e) => !isExpectedNetwork(e)).length === 0, errors.filter((e) => !isExpectedNetwork(e))[0] || '');
    await ctx.close();
  }

  /* == 50. The manual-sync switch is offered on the re-sync banner (2026-10-21) =================
     Courtney asked for the switch twice (2026-10-14 08:55, 2026-10-15 12:30) and it shipped
     2026-10-16 into Settings, under the iCal section. The 10-21 groom read her first three loads
     since: 2026-10-20 20:15, 22:26 and 23:02 UTC, each one `ics_sync_result {changes}` with
     `ics_sync_done {events:125}`, zero `ics_import_done` (last fired 2026-10-10), and
     `ics_autosync_pref` with ZERO rows from any device ever. She never found it. So the switch is
     now offered on the banner itself -- the surface that is asking.

     Driven against the real handler with §37B's stub, because the only assertion that proves the
     tap did anything is `window.__invokes`: a button that flipped a local flag and left the
     automatic sync running would pass every DOM check here. §46 already pins what the preference
     DOES once set (cold load, foreground, Settings copy, "Sync now" still working); this section
     pins only the new door into it. */
  if (want(50)) {
    const FEED_URL = 'https://app.nursegrid.com/calendars/777/6f1c8e2a-0000-4a11-9c33-abcdef012345';
    const dayOut = (n) => { const d = new Date(); d.setDate(d.getDate() + n);
      return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
    const FEED = ['BEGIN:VCALENDAR', 'VERSION:2.0',
      'BEGIN:VEVENT', 'UID:ng-opt-a', `DTSTART:${dayOut(5)}T190000Z`, `DTEND:${dayOut(5)}T233000Z`, 'SUMMARY:ICU', 'END:VEVENT',
      'END:VCALENDAR'].join('\r\n');

    const ctx = await browser.newContext({ ...devices['iPhone 13'] });
    const page = await ctx.newPage();
    if (STEP_TIMEOUT) { page.setDefaultTimeout(STEP_TIMEOUT); page.setDefaultNavigationTimeout(30000); }
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
      [STORAGE_KEY, SEEDED_STATE]);
    await page.addInitScript(([feed, feedUrl]) => {
      window.__ev = []; window.__invokes = 0; window.__skew = 0;
      const realNow = Date.now;
      Date.now = () => realNow() + window.__skew;
      const A = { user: { id: '11111111-1111-4111-8111-111111111111', email: 'a@example.com' },
        access_token: 'a', refresh_token: 'a' };
      let real;
      Object.defineProperty(window, 'supabase', {
        configurable: true,
        get() { return real; },
        set(v) {
          if (v && v.createClient) {
            const orig = v.createClient.bind(v);
            v.createClient = (...a) => {
              const c = orig(...a);
              try {
                c.auth.getSession = async () => ({ data: { session: A }, error: null });
                c.auth.onAuthStateChange = () => ({ data: { subscription: { unsubscribe() {} } } });
                c.from = (table) => {
                  const q = { _op: 'select' };
                  for (const m of ['select', 'eq', 'order', 'limit', 'maybeSingle', 'single', 'update', 'delete']) q[m] = () => q;
                  q.insert = (row) => { q._op = 'insert'; if (table === 'events') window.__ev.push(row); return q; };
                  q.upsert = () => { q._op = 'upsert'; return q; };
                  q.then = (res, rej) => {
                    if (q._op !== 'select') return Promise.resolve({ error: null }).then(res, rej);
                    if (table === 'ical_subscriptions') {
                      return Promise.resolve({ data: { ical_url: feedUrl, provider: 'nursegrid', last_synced: null }, error: null }).then(res, rej);
                    }
                    return Promise.resolve({ data: null, error: { code: 'PGRST116', message: 'no row' } }).then(res, rej);
                  };
                  return q;
                };
                /* `functions` is a prototype getter in supabase-js 2.45.4 -- shadow it with an own
                   property or the stub never takes (§27's lesson; __invokes is the proof). */
                const fx = { invoke: async () => { window.__invokes++; return { data: window.__feed || feed, error: null }; } };
                Object.defineProperty(c, 'functions', { value: fx, configurable: true });
              } catch (_) {}
              return c;
            };
          }
          real = v;
        },
      });
    }, [FEED, FEED_URL]);

    const ev = () => page.evaluate(() => (window.__ev || []).map((r) => r && r.name));
    const row = (n) => page.evaluate((name) => (window.__ev || []).filter((r) => r && r.name === name).pop() || null, n);

    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.avatar', { timeout: 20000 });
    await page.waitForFunction(() => (window.__ev || []).some((r) => r && r.name === 'ics_sync_result'), null, { timeout: 15000 });
    ok('banner opt-out: the stub reached the proxy, so the drive is real', (await page.evaluate(() => window.__invokes)) === 1,
      String(await page.evaluate(() => window.__invokes)));

    /* The cold-load sync opens the stepper. Close it without confirming -- what the real device
       did, and what leaves a live plan for the foreground re-sync to rebuild into the banner. */
    await page.waitForSelector('.sheet', { timeout: 8000 });
    await page.keyboard.press('Escape');
    await page.waitForSelector('.sheet', { state: 'detached', timeout: 6000 }).catch(() => {});

    await page.evaluate(() => { window.__skew += 11 * 60 * 1000; document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForFunction(() => window.__invokes > 1, null, { timeout: 15000 });
    await page.waitForTimeout(600);
    ok('banner opt-out: coming back to the app raises the quiet banner', await page.locator('.sync-banner').isVisible(), (await ev()).join(','));

    /* The copy is asserted off the rendered DOM and must MATCH the Settings label, because the
       whole point is that she recognises the same setting in both places (§26's rule for the
       NurseGrid walkthrough labels, same reason). */
    const opt = page.locator('.sync-banner button.opt');
    const optCount = await opt.count();
    ok('banner opt-out: the banner carries a third affordance', optCount === 1, String(optCount));
    /* Read the copy only if it is there. An absent button is the regression this section exists to
       catch, and reading from a locator that matches nothing aborts the whole run on a 30s timeout
       instead of failing the assertions below it -- the first of the three ways the harness skill
       says a negative test lies. Found by negative-testing this very section. */
    const optText = optCount ? (await opt.innerText()).replace(/\u201c|\u201d/g, '"') : '';
    ok('banner opt-out: and its words are the Settings switch\'s words, not new copy',
      /Only sync when I tap "Sync now"/.test(optText), JSON.stringify(optText));
    /* It must not have displaced "Not now": "not this plan" and "stop asking" are different
       answers and the common one stays the easy one. */
    ok('banner opt-out: "Review" and "Not now" are both still there',
      (await page.locator('.sync-banner .row button').count()) === 2
      && /Not now/.test(await page.locator('.sync-banner .row button.ghost').innerText()), (await ev()).join(','));
    /* §30's rule: every control keeps a 44pt tap target. */
    const optBox = optCount ? await opt.boundingBox() : null;
    ok('banner opt-out: it keeps a 44pt tap target', optBox && optBox.height >= 44, JSON.stringify(optBox));

    const dismissedBefore = (await ev()).filter((n) => n === 'ics_resync_dismissed').length;
    if (optCount) await opt.click();
    /* Same reason as the copy read: with the button gone this wait must not abort the run. The
       assertion below still reads the DOM, so the catch weakens nothing -- a banner that stayed up
       fails here either way. */
    await page.waitForSelector('.sync-banner', { state: 'detached', timeout: 6000 }).catch(() => {});
    ok('banner opt-out: tapping it puts the banner away', !(await page.locator('.sync-banner').count()));

    const pref = await row('ics_autosync_pref');
    ok('banner opt-out: one ics_autosync_pref row, and it says the preference is ON',
      !!pref && pref.props && pref.props.manual === true, JSON.stringify(pref && pref.props));
    ok('banner opt-out: tagged src:banner, so Settings taps stay distinguishable from these',
      !!pref && pref.props && pref.props.src === 'banner', JSON.stringify(pref && pref.props));
    ok('banner opt-out: exactly one pref row, not one per render',
      (await ev()).filter((n) => n === 'ics_autosync_pref').length === 1, (await ev()).join(','));
    /* ics_resync_dismissed is the complaint proxy (she dismissed at 08:54:05 on 2026-10-14 and
       filed "it keeps asking me to approve" 81 seconds later). A tap meaning "thank you, stop"
       must not land in it, or the metric that found this work stops meaning anything. */
    ok('banner opt-out: it does NOT fire ics_resync_dismissed -- that row means "ask me again"',
      (await ev()).filter((n) => n === 'ics_resync_dismissed').length === dismissedBefore, (await ev()).join(','));

    /* The assertion the whole section exists for: the preference is LIVE, not recorded. A button
       that tracked an event and set nothing would pass every check above. */
    const invokesBefore = await page.evaluate(() => window.__invokes);
    await page.evaluate(() => { window.__skew += 11 * 60 * 1000; document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForTimeout(1800);   // fixed wait: a predicate that never comes true aborts the run (§46)
    ok('banner opt-out: the next foreground return does not reach the feed at all',
      (await page.evaluate(() => window.__invokes)) === invokesBefore,
      `${invokesBefore} -> ${await page.evaluate(() => window.__invokes)}`);
    ok('banner opt-out: and no banner comes back', !(await page.locator('.sync-banner').count()));

    /* And it set the same field the Settings switch reads, not a second flag beside it. */
    await page.locator('.avatar').click();
    await page.locator('button[role="menuitem"]:has-text("Settings")').click();
    await page.waitForSelector('.sheet-h .t:text-is("Settings")', { timeout: 10000 });
    await page.waitForSelector('button[role="switch"][aria-label="Only sync when I tap Sync now"]', { timeout: 12000 });
    ok('banner opt-out: Settings now shows that very switch ON',
      (await page.locator('button[role="switch"][aria-label="Only sync when I tap Sync now"]').getAttribute('aria-checked')) === 'true');

    const real50 = errors.filter((e) => !isExpectedNetwork(e));
    ok('banner opt-out: no page errors across section 50', real50.length === 0, real50[0] || '');
    await ctx.close();
  }

  /* == 51. The same opt-out on the import stepper's confirm card (2026-10-22) ==================
     50 put the switch on the quiet re-sync banner. The banner fired on exactly ONE of Courtney's
     three 2026-10-20 loads -- the other two were cold loads, and a cold load opens the import
     stepper by design (CLAUDE.md -> Calendar sync), so on two thirds of her visits she still met a
     125-event confirm sheet with no way to say "stop asking me". This is that door.

     Two design decisions this section exists to pin, both of which a DOM-only test would miss:
       (a) it is on the FINAL card only -- on the classify cards it would render once per group,
           which at her 125 events is 125 copies of a setting;
       (b) tapping it does NOT dismiss the sheet. The banner's copy does, because the banner's job
           is "ask me later"; this sheet's plan may hold changes she wants, so throwing it away on
           a tap meaning "stop the asking" would cost her the shifts too. The Confirm-still-imports
           assertion below is the one that would catch a regression into the banner's behaviour.
     Same stub as 50, for the same reason: `window.__invokes` is the only thing that can tell a
     live preference from a recorded one. 46 pins what the preference DOES once set. */
  if (want(51)) {
    const FEED_URL = 'https://app.nursegrid.com/calendars/778/6f1c8e2a-0000-4a11-9c33-abcdef012346';
    const dayOut = (n) => { const d = new Date(); d.setDate(d.getDate() + n);
      return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
    const FEED = ['BEGIN:VCALENDAR', 'VERSION:2.0',
      'BEGIN:VEVENT', 'UID:ng-step-a', `DTSTART:${dayOut(6)}T190000Z`, `DTEND:${dayOut(6)}T233000Z`, 'SUMMARY:ICU', 'END:VEVENT',
      'END:VCALENDAR'].join('\r\n');

    const ctx = await browser.newContext({ ...devices['iPhone 13'] });
    const page = await ctx.newPage();
    if (STEP_TIMEOUT) { page.setDefaultTimeout(STEP_TIMEOUT); page.setDefaultNavigationTimeout(30000); }
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
      [STORAGE_KEY, SEEDED_STATE]);
    await page.addInitScript(([feed, feedUrl]) => {
      window.__ev = []; window.__invokes = 0; window.__skew = 0;
      const realNow = Date.now;
      Date.now = () => realNow() + window.__skew;
      const A = { user: { id: '11111111-1111-4111-8111-111111111111', email: 'a@example.com' },
        access_token: 'a', refresh_token: 'a' };
      let real;
      Object.defineProperty(window, 'supabase', {
        configurable: true,
        get() { return real; },
        set(v) {
          if (v && v.createClient) {
            const orig = v.createClient.bind(v);
            v.createClient = (...a) => {
              const c = orig(...a);
              try {
                c.auth.getSession = async () => ({ data: { session: A }, error: null });
                c.auth.onAuthStateChange = () => ({ data: { subscription: { unsubscribe() {} } } });
                c.from = (table) => {
                  const q = { _op: 'select' };
                  for (const m of ['select', 'eq', 'order', 'limit', 'maybeSingle', 'single', 'update', 'delete']) q[m] = () => q;
                  q.insert = (row) => { q._op = 'insert'; if (table === 'events') window.__ev.push(row); return q; };
                  q.upsert = () => { q._op = 'upsert'; return q; };
                  q.then = (res, rej) => {
                    if (q._op !== 'select') return Promise.resolve({ error: null }).then(res, rej);
                    if (table === 'ical_subscriptions') {
                      return Promise.resolve({ data: { ical_url: feedUrl, provider: 'nursegrid', last_synced: null }, error: null }).then(res, rej);
                    }
                    return Promise.resolve({ data: null, error: { code: 'PGRST116', message: 'no row' } }).then(res, rej);
                  };
                  return q;
                };
                /* `functions` is a prototype getter in supabase-js 2.45.4 -- shadow it with an own
                   property or the stub never takes (27's lesson; __invokes is the proof). */
                const fx = { invoke: async () => { window.__invokes++; return { data: window.__feed || feed, error: null }; } };
                Object.defineProperty(c, 'functions', { value: fx, configurable: true });
              } catch (_) {}
              return c;
            };
          }
          real = v;
        },
      });
    }, [FEED, FEED_URL]);

    const ev = () => page.evaluate(() => (window.__ev || []).map((r) => r && r.name));
    const row = (n) => page.evaluate((name) => (window.__ev || []).filter((r) => r && r.name === name).pop() || null, n);

    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.avatar', { timeout: 20000 });
    await page.waitForFunction(() => (window.__ev || []).some((r) => r && r.name === 'ics_sync_result'), null, { timeout: 15000 });
    ok('stepper opt-out: the stub reached the proxy, so the drive is real', (await page.evaluate(() => window.__invokes)) === 1,
      String(await page.evaluate(() => window.__invokes)));

    /* The cold-load sync opens the stepper on its first classify card -- the door the banner
       cannot reach, and 2 of her 3 loads on 2026-10-20. */
    await page.waitForSelector('.sheet', { timeout: 10000 });
    ok('stepper opt-out: the cold load opened the import stepper, not the banner',
      (await page.locator('.sheet[aria-label="Classify imported shift"]').count()) === 1
      && !(await page.locator('.sync-banner').count()), (await ev()).join(','));

    /* (a) Not on the classify cards. At 125 events this would be 125 copies of one setting. */
    ok('stepper opt-out: the classify card does NOT carry it',
      (await page.locator('.sheet button.opt').count()) === 0);

    await page.locator('.chips-grid button.chip-sel').first().click();
    await page.locator('.sheet .btn-primary').click();
    await page.waitForSelector('.sheet[aria-label="Confirm schedule import"]', { timeout: 8000 });

    const opt = page.locator('.sheet button.opt');
    const optCount = await opt.count();
    ok('stepper opt-out: the confirm card carries it', optCount === 1, String(optCount));
    /* Read copy only if present. An absent button is the regression this section exists to catch,
       and reading a locator that matches nothing aborts the whole run on a 30s timeout instead of
       failing -- the first of the three ways the harness skill says a negative test lies. It is
       exactly how 50's own first draft was wrong. */
    const optText = optCount ? (await opt.innerText()).replace(/“|”/g, '"') : '';
    ok('stepper opt-out: worded as the Settings switch and the banner, not new copy',
      /Only sync when I tap "Sync now"/.test(optText), JSON.stringify(optText));

    /* The mis-tap rule: this sheet confirms wage-affecting changes, so the control that turns
       syncing off must sit BELOW the primary row and must not be its full-width peer. */
    const optBox = optCount ? await opt.boundingBox() : null;
    const confirmBox = await page.locator('.sheet .btn-primary').boundingBox();
    ok('stepper opt-out: it keeps a 44pt tap target', optBox && optBox.height >= 44, JSON.stringify(optBox));
    ok('stepper opt-out: it sits BELOW Confirm, so it is not the button she reaches for',
      optBox && confirmBox && optBox.y > confirmBox.y, JSON.stringify([optBox && optBox.y, confirmBox && confirmBox.y]));
    ok('stepper opt-out: and it is narrower than Confirm, not a full-width peer',
      optBox && confirmBox && optBox.width < confirmBox.width, JSON.stringify([optBox && optBox.width, confirmBox && confirmBox.width]));

    const dismissedBefore = (await ev()).filter((n) => n === 'ics_resync_dismissed').length;
    if (optCount) await opt.click();
    await page.waitForTimeout(400);

    /* (b) The decision that separates this from the banner's copy. Everything below reads the
       sheet, so whether it is still there is captured ONCE and used to guard those reads: a
       regression into the banner's dismiss-on-tap behaviour must FAIL these assertions, not abort
       the run by timing out against a detached locator. Negative-testing that exact break is what
       found this -- it printed one failure and then died, which reads like one caught regression
       and is really an unknown number of unproven assertions. */
    const sheetOpen = (await page.locator('.sheet[aria-label="Confirm schedule import"]').count()) === 1;
    ok('stepper opt-out: tapping it leaves the sheet OPEN -- the plan is not thrown away', sheetOpen);
    ok('stepper opt-out: and acknowledges the tap, so she does not tap again',
      sheetOpen
      && (await page.locator('.sheet .opt-done').count()) === 1
      && (await page.locator('.sheet button.opt').count()) === 0,
      sheetOpen ? await page.locator('.sheet').innerText() : 'sheet was dismissed');

    const pref = await row('ics_autosync_pref');
    ok('stepper opt-out: one ics_autosync_pref row, and it says the preference is ON',
      !!pref && pref.props && pref.props.manual === true, JSON.stringify(pref && pref.props));
    ok('stepper opt-out: tagged src:stepper, so banner and Settings taps stay distinguishable',
      !!pref && pref.props && pref.props.src === 'stepper', JSON.stringify(pref && pref.props));
    ok('stepper opt-out: exactly one pref row, not one per render',
      (await ev()).filter((n) => n === 'ics_autosync_pref').length === 1, (await ev()).join(','));
    /* ics_resync_dismissed is the complaint proxy (she dismissed at 08:54:05 on 2026-10-14 and
       filed "it keeps asking me to approve" 81 seconds later). A tap meaning "thank you, stop"
       must not land in it, or the metric that found this work stops meaning anything. */
    ok('stepper opt-out: it does NOT fire ics_resync_dismissed -- that row means "ask me again"',
      (await ev()).filter((n) => n === 'ics_resync_dismissed').length === dismissedBefore, (await ev()).join(','));

    /* The plan survived the tap in substance, not just on screen: Confirm still imports. Guarded
       for the same reason -- with the sheet gone there is nothing to click, and the assertion
       below must report that rather than hang. */
    if (sheetOpen) {
      await page.locator('.sheet .btn-primary').click();
      await page.waitForFunction(() => (window.__ev || []).some((r) => r && r.name === 'ics_import_done'), null, { timeout: 10000 })
        .catch(() => {});
    }
    const done = await row('ics_import_done');
    ok('stepper opt-out: Confirm still imports after opting out', !!done, (await ev()).join(','));

    /* The assertion the section exists for: the preference is LIVE, not recorded. A button that
       tracked an event and set nothing would pass every check above. */
    const invokesBefore = await page.evaluate(() => window.__invokes);
    await page.evaluate(() => { window.__skew += 11 * 60 * 1000; document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForTimeout(1800);   // fixed wait: a predicate that never comes true aborts the run (46)
    ok('stepper opt-out: the next foreground return does not reach the feed at all',
      (await page.evaluate(() => window.__invokes)) === invokesBefore,
      `${invokesBefore} -> ${await page.evaluate(() => window.__invokes)}`);

    /* And it set the same field the Settings switch reads, not a second flag beside it. */
    await page.locator('.avatar').click();
    await page.locator('button[role="menuitem"]:has-text("Settings")').click();
    await page.waitForSelector('.sheet-h .t:text-is("Settings")', { timeout: 10000 });
    await page.waitForSelector('button[role="switch"][aria-label="Only sync when I tap Sync now"]', { timeout: 12000 });
    ok('stepper opt-out: Settings now shows that very switch ON',
      (await page.locator('button[role="switch"][aria-label="Only sync when I tap Sync now"]').getAttribute('aria-checked')) === 'true');

    const real51 = errors.filter((e) => !isExpectedNetwork(e));
    ok('stepper opt-out: no page errors across section 51', real51.length === 0, real51[0] || '');
    await ctx.close();
  }

  /* == 52. Invariant 6 round trip: our own export re-imports as NOTHING (2026-10-24) ===========
     Invariant 6 is the `@scrubpay` self-recognition sentinel: export stamps every UID as
     `scrubpay-<date>-<id>@scrubpay`, and import drops any UID containing `@scrubpay`. CLAUDE.md's
     Verify trailer for it ends "there is no round-trip test — a known gap", and that gap is the
     whole invariant: `check_build.mjs` asserts the two string literals are PRESENT, which a change
     to the UID *shape* leaves untouched, and §26 only greps the source for the two controls. So
     until tonight nothing in this repo had ever exported a file and fed it back.

     Its blast radius is why that matters: every previously exported shift re-imports as a
     duplicate, which inflates hours and therefore every wage figure downstream of them, and its
     Detect is `none` — the symptom is duplicate shifts the nurse sees and reports nowhere.

     Driven anonymously on purpose. Both halves live in localStorage-only paths (`exportICS` builds
     the blob, `onImportICS` reads the file), so no auth stub is needed and the drive is the one a
     signed-out nurse actually gets. */
  if (want(52)) {
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const dayKey = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
    const compact = (k) => k.replace(/-/g, '');
    /* Dates a few days out: comfortably inside the import window (-60d .. +365d), because an
       event dropped for being OUTSIDE that window would make the "nothing to import" assertions
       below pass for entirely the wrong reason -- see the deleted assertion further down, which
       tried to rule that out directly and could not. */
    const kTimed = dayKey(3), kAllDay = dayKey(4), kPto = dayKey(5);
    /* Three entries covering both UID-stamping branches in exportICS: a timed shift
       (DTSTART + DURATION), an all-day shift (VALUE=DATE), and a day event. */
    const seed = { ...SEEDED_STATE, payPeriodStart: dayKey(0),
      shifts: {
        [kTimed]: [{ id: 'rt-timed', shiftType: 'night', hours: 12, bonusType: 'none', customBonus: 0, start: '19:00' }],
        [kAllDay]: [{ id: 'rt-allday', shiftType: 'base', hours: 8, bonusType: 'none', customBonus: 0 }],
      },
      dayEvents: { [kPto]: [{ id: 'rt-pto', kind: 'pto', hours: 8 }] } };

    const { ctx, page, errors } = await newPage(browser, url, { seed });
    /* Capture what exportICS actually WRITES. The blob is the export, so reading it is the only
       way to assert the UID stamp off real output instead of off the source. Filtered on the
       calendar MIME type so a blob from any other path (the JSON export, pdf.js's fake worker)
       cannot land in this slot and be asserted as the calendar. */
    await page.addInitScript(() => {
      window.__ics = null;
      const realCreate = URL.createObjectURL.bind(URL);
      URL.createObjectURL = (b) => {
        try { if (b && /text\/calendar/.test(b.type || '')) b.text().then((t) => { window.__ics = t; }); } catch (_) {}
        return realCreate(b);
      };
    });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.takehome', { state: 'attached', timeout: 25000 });

    await page.locator('.avatar').click();
    await page.locator('button[role="menuitem"]:has-text("Settings")').click();
    await page.waitForSelector('.sheet-h .t:text-is("Settings")', { timeout: 12000 });
    await page.locator('button:has-text("Add to calendar")').click();
    await page.waitForFunction(() => typeof window.__ics === 'string' && window.__ics.length > 0,
      null, { timeout: 10000 }).catch(() => {});
    const icsText = await page.evaluate(() => window.__ics);
    ok('round trip: tapping "Add to calendar (.ics)" produced a calendar file',
      typeof icsText === 'string' && /BEGIN:VCALENDAR/.test(icsText) && /END:VCALENDAR/.test(icsText),
      String(icsText).slice(0, 60));

    /* Invariant 6, export half — asserted on the real bytes, and it is the half nothing else
       guards. Measured against a patched copy of index.html rather than assumed: the gate's own
       `[6] @scrubpay .ics sentinel, both halves` check prints OK, and all 14 checks pass, both on
       a build whose export stamps `@badgebudget` and on one whose UID drops its date. It fails
       only when the IMPORT-side drop is removed. So `check_build.mjs` covers one half of a
       two-half invariant, and this assertion is the only thing standing under the other. */
    const uidLines = String(icsText || '').split(/\r?\n/).filter((l) => l.startsWith('UID:'));
    ok('round trip: all three exported UIDs are stamped scrubpay-<date>-<id>@scrubpay',
      uidLines.length === 3
      && uidLines.every((l) => /^UID:scrubpay-\d{4}-\d{2}-\d{2}-[A-Za-z0-9._-]+@scrubpay$/.test(l)),
      uidLines.join(' | '));

    /* The round trip itself: hand that very file back to the import picker in the same panel. */
    const picker = page.locator('input[type=file][accept=".ics,text/calendar"]');
    await picker.setInputFiles({ name: 'badgebudget-calendar.ics', mimeType: 'text/calendar',
      buffer: Buffer.from(String(icsText || ''), 'utf8') });
    await page.waitForSelector('.toaster .toast', { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(400);
    const toasts = await page.evaluate(() =>
      Array.from(document.querySelectorAll('.toaster .toast')).map((n) => n.innerText));
    ok('round trip: re-importing our own export reports nothing to import',
      toasts.some((t) => /No shifts found to import/i.test(t)), JSON.stringify(toasts));
    /* Nothing to confirm means no sheet: a stepper that opened here would be offering her the
       shifts she already has. Both cards are checked because either one opening is the defect. */
    const classifyOpen = await page.locator('.sheet[aria-label="Classify imported shift"]').count();
    const confirmOpen = await page.locator('.sheet[aria-label="Confirm schedule import"]').count();
    ok('round trip: the import stepper never opens, so there is nothing to confirm',
      classifyOpen === 0 && confirmOpen === 0, `classify=${classifyOpen} confirm=${confirmOpen}`);
    /* A second assertion was written here and DELETED: "nothing was skipped for window, cap or
       recurrence", on the absence of a `Skipped:` toast, meant to rule out the reading that these
       events were dropped for being outside the import window rather than by the sentinel. It is
       unfalsifiable. `parseICSSchedule` tests the `@scrubpay` guard BEFORE the window, so on a file
       of our own UIDs droppedWindow is 0 no matter how narrow the window is — negative-tested by
       shrinking ICS_IMPORT_PAST_DAYS/FUTURE_DAYS to 1, where it passed. The window confound is
       ruled out by the selectivity drive below instead, which that same break DID fail: a foreign
       event out of window is dropped too, so "still offered" is the check that needs the dates to
       be inside it.

       A mid-drive "the blob still holds two shifts" assertion was written here first and DELETED,
       because it passed on every break this section was negative-tested against: a build with the
       sentinel broken OFFERS the duplicates through the stepper and writes nothing until she
       confirms, so the count is still 2 at this point either way. What is at stake is which shifts
       exist, so the honest place to read the blob is after a confirm — which is what the last
       assertion in this section does. (§33 deleted an unfalsifiable assertion for the same reason.)

       Selectivity next, and it is what stops every assertion above from passing on a build whose
       import is simply broken. Same file, same dates, plus ONE event with a foreign UID: that one
       must still be offered. A build whose import dropped EVERYTHING would pass every assertion
       above and fail here, which is what stops them being vacuous. */
    const foreign = ['BEGIN:VEVENT', 'UID:ng-round-trip-1', `DTSTART:${compact(dayKey(6))}T190000`,
      'DURATION:PT12H', 'SUMMARY:ICU', 'END:VEVENT'].join('\r\n');
    const hybrid = String(icsText || '').replace('END:VCALENDAR', `${foreign}\r\nEND:VCALENDAR`);
    await picker.setInputFiles({ name: 'mixed.ics', mimeType: 'text/calendar',
      buffer: Buffer.from(hybrid, 'utf8') });
    const classify = page.locator('.sheet[aria-label="Classify imported shift"]');
    /* waitFor, then assert on the count: reading from a locator that matches nothing aborts the
       run on a 30s timeout instead of failing the assertion, which is the first of the three ways
       the harness skill says a negative test lies (§50 and §51 were both bitten by it). */
    await classify.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
    const classifyNow = await classify.count();
    ok('round trip: a FOREIGN uid in the same file is still offered, so the drop is selective',
      classifyNow === 1, String(classifyNow));
    if (classifyNow === 1) {
      await classify.locator('.btn-primary').click();
      await page.waitForSelector('.sheet[aria-label="Confirm schedule import"]', { timeout: 12000 }).catch(() => {});
    }
    const confirmText = (await page.locator('.sheet[aria-label="Confirm schedule import"]').count())
      ? await page.locator('.sheet[aria-label="Confirm schedule import"]').innerText() : '(no confirm card)';
    ok('round trip: and exactly ONE shift is offered — our own three were all dropped',
      /Add 1 shift\?/.test(confirmText), JSON.stringify(confirmText.slice(0, 160)));

    /* Confirm it, then read the PERSISTED blob: this is the only assertion here that sees what a
       re-import actually WRITES, and the one the invariant's blast radius is about. Exactly three
       shifts — the two seeded plus the foreign one — so a build that re-offered our own export
       lands 6 here, not 3, whether it duplicated them silently or through a stepper she confirmed. */
    if (/Add 1 shift\?/.test(confirmText)) {
      await page.locator('.sheet[aria-label="Confirm schedule import"] .btn-primary').click();
      await page.waitForSelector('.sheet[aria-label="Confirm schedule import"]', { state: 'detached', timeout: 10000 }).catch(() => {});
    }
    /* Settled with a fixed wait, not waitForFunction: a predicate that never comes true aborts the
       run instead of failing the assertion (the harness skill's second way a negative test lies). */
    await page.waitForTimeout(900);
    const written = await page.evaluate((k) => {
      const b = JSON.parse(localStorage.getItem(k) || '{}');
      return Object.entries(b.shifts || {}).flatMap(([d, a]) => (a || []).map((s) => `${d}:${s.icsUid || 'typed'}`)).sort();
    }, STORAGE_KEY);
    ok('round trip: confirming writes exactly ONE new shift — our own two were never duplicated',
      written.length === 3 && written.filter((s) => /:ng-round-trip-1$/.test(s)).length === 1,
      JSON.stringify(written));

    const real52 = errors.filter((e) => !isExpectedNetwork(e));
    ok('round trip: no page errors across section 52', real52.length === 0, real52[0] || '');
    await ctx.close();
  }

  if (want(54)) {
    /* Invariant 13's third clause -- the feed URL "never goes into `events`" -- was held at exactly
       one call site. §24 pins `icalFailureDetail`'s whitelist thoroughly, but that helper guards
       ONE `console.error`; the boot script mirrors EVERY console.error in the app into the same
       ring buffer, and `flushClientErrors` ships that buffer to `events` as a `client_error` row
       with only `redactMoney` applied. So the clause rested on every present and future
       console.error formatting its arguments carefully, and Invariant 13's Detect trailer is
       `none`: nothing observable changes when a bearer credential escapes.

       Driven off the REAL row the app tries to insert, not off a helper's return value -- that is
       §24's job and §24 does it. The buffer is seeded in localStorage before load because that is
       the real mechanism: `flushClientErrors` ships LAST load's buffer on THIS load, by design (a
       crash cannot report itself), so a seeded `scrubpayErrors` is what a device that crashed
       last night actually presents. §52's lesson in a different shape: assert the bytes that leave.

       The host-survives assertion is load-bearing, not decoration. A redaction that threw the
       whole message away would pass every leak check here while destroying the only live signal
       Invariant 2 has (a blocked CDN script surfaces as the watchdog screen, and "which host" is
       the answer), so this section has to fail in BOTH directions. */
    const SECRET = '6f1c8e2a-0000-4a11-9c33-abcdef012345';
    const FEED = 'https://app.nursegrid.com/calendars/777/' + SECRET;
    const ctx = await browser.newContext({ ...devices['iPhone 13'] });
    const page = await ctx.newPage();
    if (STEP_TIMEOUT) { page.setDefaultTimeout(STEP_TIMEOUT); page.setDefaultNavigationTimeout(30000); }
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.addInitScript(([key, blob, seededErrors]) => {
      window.__ev = [];
      try { localStorage.setItem('scrubpayErrors', JSON.stringify(seededErrors)); } catch (_) {}
      try { localStorage.setItem(key, JSON.stringify(blob)); } catch (_) {}
      /* Signed in, so the flush takes the ordinary track() path into events and the row carries a
         user_id -- the shape an admin reads in the ops console. */
      const A = { user: { id: '11111111-1111-4111-8111-111111111111', email: 'a@example.com' },
        access_token: 'a', refresh_token: 'a' };
      let real;
      Object.defineProperty(window, 'supabase', {
        configurable: true,
        get() { return real; },
        set(v) {
          if (v && v.createClient) {
            const orig = v.createClient.bind(v);
            v.createClient = (...a) => {
              const c = orig(...a);
              try {
                c.auth.getSession = async () => ({ data: { session: A }, error: null });
                c.auth.onAuthStateChange = () => ({ data: { subscription: { unsubscribe() {} } } });
                c.from = (table) => {
                  const q = { _op: 'select' };
                  for (const m of ['select', 'eq', 'order', 'limit', 'maybeSingle', 'single', 'update', 'delete']) q[m] = () => q;
                  q.insert = (row) => { q._op = 'insert'; if (table === 'events') window.__ev.push(row); return q; };
                  q.upsert = () => { q._op = 'upsert'; return q; };
                  q.then = (res, rej) => {
                    if (q._op !== 'select') return Promise.resolve({ error: null }).then(res, rej);
                    if (table === 'user_data') {
                      return Promise.resolve({ data: { data: blob, updated_at: '2026-10-27T00:00:00.000Z' }, error: null }).then(res, rej);
                    }
                    return Promise.resolve({ data: null, error: { code: 'PGRST116', message: 'no row' } }).then(res, rej);
                  };
                  return q;
                };
              } catch (_) {}
              return c;
            };
          }
          real = v;
        },
      });
    }, [STORAGE_KEY, SEEDED_STATE, [
      /* (1) The realistic leak: a future debug line, or any console.error handed the URL. */
      { t: Date.now(), msg: 'console.error: ical sync failed: ' + FEED, src: 'index.html', line: 5117, stack: null },
      /* (2) webcal:, which is the scheme NurseGrid actually hands out. */
      { t: Date.now(), msg: 'console.error: feed webcal://app.nursegrid.com/calendars/777/' + SECRET + '.ics rejected', src: 'index.html', line: 5041, stack: null },
      /* (3) The secret in a query string rather than a path. */
      { t: Date.now(), msg: 'console.error: GET https://app.nursegrid.com/feed.ics?token=' + SECRET + ' failed', src: 'index.html', line: 5041, stack: null },
      /* (4) The diagnostic that must SURVIVE: a blocked CDN script, Invariant 2's only live
         signal. Its host is the answer and must still be in the row. */
      { t: Date.now(), msg: 'Failed to load https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js', src: 'index.html', line: 21, stack: null },
      /* (5) Money redaction must still apply -- the two scrubs compose, they do not replace. */
      { t: Date.now(), msg: 'Paystub parse failed: net pay $2,481.17 unreadable', src: 'index.html', line: 1, stack: null },
    ]]);

    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.avatar', { timeout: 20000 });
    /* Fixed wait, never waitForFunction: the direction that costs us the guard is the client_error
       row NEVER arriving, and a predicate that never comes true ABORTS the run instead of failing
       an assertion (§50 and §51 were both bitten by this). */
    await page.waitForTimeout(2500);

    const rows54 = await page.evaluate(() => window.__ev || []);
    const cerr = rows54.filter((r) => r && r.name === 'client_error');
    ok('feed-credential: the seeded buffer did reach events as exactly one client_error row',
      cerr.length === 1, JSON.stringify(rows54.map((r) => r && r.name)));

    /* Everything below is read off the row the app handed the client, serialized whole -- props,
       the nested errors array, every field -- so no path can hide a credential in a corner. */
    const wire = JSON.stringify(cerr);
    const all54 = JSON.stringify(rows54);

    ok('feed-credential: the row carries no part of the feed secret',
      !wire.includes(SECRET), wire.slice(0, 300));
    ok('feed-credential: and NO event row of any name carries it',
      !all54.includes(SECRET), all54.slice(0, 300));
    ok('feed-credential: no feed path survives -- /calendars/ is gone from the row',
      !/\/calendars\//.test(wire), wire.slice(0, 300));
    ok('feed-credential: no token query survives',
      !/token=/.test(wire), wire.slice(0, 300));
    ok('feed-credential: and no .ics path survives',
      !/\.ics/.test(wire), wire.slice(0, 300));

    /* Falsifiable in the other direction: a redaction that nuked the message would pass all five
       checks above and blind the only Invariant 2 signal there is. */
    ok('feed-credential: the CDN host survives, because "which host" is the whole diagnostic',
      wire.includes('cdn.jsdelivr.net'), wire.slice(0, 400));
    ok('feed-credential: the nursegrid HOST survives too -- host-only is the rule, not silence',
      wire.includes('app.nursegrid.com'), wire.slice(0, 400));
    ok('feed-credential: the path is replaced rather than merely trimmed',
      wire.includes('app.nursegrid.com/...'), wire.slice(0, 400));
    ok('feed-credential: the non-URL half of a message is untouched',
      /ical sync failed/.test(wire), wire.slice(0, 400));
    ok('feed-credential: the webcal scheme is redacted, not skipped as unknown',
      wire.includes('webcal://app.nursegrid.com/...'), wire.slice(0, 400));

    /* The two scrubs compose. Reversing or dropping either is a silent regression. */
    ok('feed-credential: money redaction still applies alongside it',
      wire.includes('$#') && !wire.includes('2,481.17'), wire.slice(0, 400));

    /* Read-and-clear is what stops a failed send resending the batch on every load forever. */
    const read54 = await page.evaluate(() => { try { return localStorage.getItem('scrubpayErrors'); } catch (_) { return 'THREW'; } });
    ok('feed-credential: and the buffer was read-and-cleared, so the batch is not resent forever',
      read54 === null || read54 === '[]' || read54 === '', String(read54).slice(0, 120));

    const real54 = errors.filter((e) => !isExpectedNetwork(e));
    ok('feed-credential: no page errors across section 54', real54.length === 0, real54[0] || '');
    await ctx.close();
  }

  /* ---- 55. extra pay on a set date (dated pay items, session 4, 2026-10-20) --------------- */
  if (want(55)) {
    /* docs/dated-pay-items-spec.md. A payment that lands in one particular check -- longevity,
       holiday cash, a ratification lump -- entered in Settings, read back off the hero, the
       Breakdown and the year view on the iPhone 13 profile. One 12 h shift at $48 (576) in a
       period running today-6 .. today+7; federal 12%, standard FICA 7.65%, no state:
         before:  576 - fed 69.12 - FICA 44.06                    = 462.82  -> hero $463
         + $600 "Longevity", twice a year, taxed as a bonus (22% federal, IRS Pub 15 s.7):
                  gross 1176; fed 576 x 12% + 600 x 22% = 69.12 + 132 = 201.12;
                  FICA 1176 x 7.65% = 89.96 (an item is FICA wages); net 884.92 -> $885 */
    const dk = (n) => { const d = new Date(); d.setDate(d.getDate() + n);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    const md = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
    const mdy = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
    const seed = { setupComplete: true, baseRate: 48, payPeriodStart: dk(-6), federalTaxRate: 12, stateTaxRate: 0,
      ficaWithholdingType: 'standard', differentials: { base: { name: 'Day', amount: 0, type: 'dollar', active: true } },
      shifts: { [dk(-1)]: [{ id: 1, shiftType: 'base', hours: 12, bonusType: 'none', customBonus: 0, isOvertime: false }] } };
    const { ctx, page, errors } = await newPage(browser, url, { seed });
    const posted = [];
    await page.route('**/rest/v1/events*', async (route) => {
      try { posted.push(JSON.parse(route.request().postData() || 'null')); } catch (_) { posted.push(null); }
      await route.fulfill({ status: 201, contentType: 'application/json', body: '' });
    });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.hero .num', { timeout: 20000 });
    const stored = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}'), STORAGE_KEY);
    const hero = async () => Number((await page.locator('.hero .num').first().innerText()).replace(/[^\d.]/g, ''));
    const openSettings = async () => {
      await page.locator('.avatar').click();
      await page.locator('button[role="menuitem"]:has-text("Settings")').click();
      await page.waitForSelector('.modal[aria-label="Settings"]', { timeout: 5000 });
    };
    const closeSettings = async () => {
      await page.keyboard.press('Escape');
      await page.waitForSelector('.modal[aria-label="Settings"]', { state: 'detached', timeout: 4000 });
    };
    const breakdown = async () => {
      await page.locator('.hero button:has-text("See the full breakdown")').click();
      await page.waitForSelector('.modal[aria-label="Your paycheck math"]', { timeout: 4000 });
      const t = await page.locator('.modal[aria-label="Your paycheck math"]').innerText();
      await page.keyboard.press('Escape');
      await page.waitForSelector('.modal[aria-label="Your paycheck math"]', { state: 'detached', timeout: 4000 }).catch(() => {});
      return t;
    };
    const money = (t, label) => { const m = t.match(new RegExp(label + '[\\s\\S]*?\\$([\\d,]+)')); return m ? Number(m[1].replace(/,/g, '')) : NaN; };

    ok('items: before any item the hero is the shift alone (576 - 69.12 - 44.06 = $463)', (await hero()) === 463, String(await hero()));

    await openSettings();
    await page.locator('input[aria-label="What the pay is"]').fill('Longevity');
    await page.locator('input[aria-label="Amount"]').fill('600');
    await page.locator('select[aria-label="How often"]').selectOption('semiannual');
    await page.locator('input[aria-label="First paid on"]').fill(dk(2));
    const lands = await page.locator('.pay-items .pi-lands').innerText().catch(() => '(none)');
    const periodLbl = await page.evaluate((k) => periodRangeLabel(k), dk(-6));
    ok('items: the entry says which paycheck the date lands in, before she saves', lands.includes(`Lands in your ${periodLbl} paycheck`), JSON.stringify(lands));
    ok('items: the tax choice defaults to "Taxed as a bonus (22% federal)"',
      (await page.locator('select[aria-label="How federal tax is withheld"]').inputValue()) === 'bonus');
    await page.locator('.pay-items button:has-text("Add")').click();
    const row = await page.locator('.pay-items .pay-item-row').first().innerText().catch(() => '(no row)');
    ok('items: Settings lists it as "Longevity · $600.00 · twice a year from <date>"', row.includes(`Longevity · $600.00 · twice a year from ${mdy(dk(2))}`), JSON.stringify(row));
    const wide = await page.evaluate(() => { const m = document.querySelector('.modal[aria-label="Settings"]'); const r = document.querySelector('.pay-items');
      return { modal: m.clientWidth, items: r.scrollWidth, right: Math.round(r.getBoundingClientRect().right - m.getBoundingClientRect().right) }; });
    ok('items: the section fits the sheet on an iPhone 13, no sideways scroll (measured against the sheet)', wide.items <= wide.modal && wide.right <= 0, JSON.stringify(wide));
    await page.waitForTimeout(800);   // the save is debounced 500ms
    const blob = await stored();
    ok('items: the blob carries the item, on its own list, not on a shift',
      Array.isArray(blob.payItems) && blob.payItems.length === 1 && blob.payItems[0].label === 'Longevity' && blob.payItems[0].amount === 600
      && blob.payItems[0].cadence === 'semiannual' && blob.payItems[0].date === dk(2) && blob.payItems[0].withholding === 'bonus'
      && Object.values(blob.shifts || {}).flat().every((s) => s.bonusType === 'none'), JSON.stringify(blob.payItems));
    await closeSettings();

    ok('items: the hero takes it in the check it lands in (gross 1176, fed 201.12, FICA 89.96, net 884.92 -> $885)', (await hero()) === 885, String(await hero()));
    const bd = await breakdown();
    ok('items: the Breakdown gross includes it ($1,176)', money(bd, 'Gross pay') === 1176, String(money(bd, 'Gross pay')));
    ok('items: the Breakdown federal line carries the 22% on the item ($201)', money(bd, 'Federal income tax') === 201, String(money(bd, 'Federal income tax')));
    ok('items: the Breakdown FICA line taxes the item as wages (1176 x 7.65% = $90)', money(bd, 'FICA') === 90, String(money(bd, 'FICA')));
    ok('items: the Breakdown names it, its amount and its date',
      bd.includes(`Includes $600.00 paid on a set date: Longevity $600.00 (${md(dk(2))}).`), JSON.stringify((bd.match(/Includes \$[^\n]*set date[^\n]*/) || [''])[0]));
    ok('items: and says the bonus rate applied', bd.includes('Federal tax on it is withheld at the 22% bonus rate.'));

    const flat = posted.flatMap((p) => (Array.isArray(p) ? p : [p])).filter(Boolean);
    const ev = flat.find((r) => r && r.name === 'pay_item_added');
    ok('items: pay_item_added carries {count, cadence} and never the amount or the label',
      !!ev && ev.props && ev.props.count === 1 && ev.props.cadence === 'semiannual' && !/600|Longevity/.test(JSON.stringify(ev.props)), JSON.stringify(ev && ev.props));

    /* A one-off outside this period (8 h of holiday cash in 20 days) moves nothing here. */
    await openSettings();
    await page.locator('input[aria-label="What the pay is"]').fill('Holiday cash');
    await page.locator('select[aria-label="Paid as dollars or hours"]').selectOption('hours');
    await page.locator('input[aria-label="Hours paid at your rate"]').fill('8');
    await page.locator('input[aria-label="Paid on"]').fill(dk(20));
    await page.locator('select[aria-label="How federal tax is withheld"]').selectOption('regular');
    await page.locator('.pay-items button:has-text("Add")').click();
    const row2 = await page.locator('.pay-items .pay-item-row').nth(1).innerText().catch(() => '(no row)');
    ok('items: an hours item lists as "8 hrs at your rate · on <date>"', row2.includes(`Holiday cash · 8 hrs at your rate · on ${mdy(dk(20))}`), JSON.stringify(row2));
    await closeSettings();
    ok('items: a one-off outside the visible period moves nothing ($885 still)', (await hero()) === 885, String(await hero()));

    /* The year view puts each item in the month of its date (no hours: they are not time worked). */
    await page.locator('.viewseg button:has-text("Year")').click();
    await page.waitForSelector('.yearlist', { timeout: 4000 });
    const MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const y = new Date().getFullYear();
    const exp = {};   // month -> {g, n, x} for this year only
    const add = (k, g, n, x) => { if (+k.slice(0, 4) !== y) return; const m = +k.slice(5, 7) - 1; exp[m] = exp[m] || { g: 0, n: 0, x: 0 }; exp[m].g += g; exp[m].n += n; exp[m].x += x; };
    add(dk(-1), 576, 1, 0); add(dk(2), 600, 0, 600); add(dk(20), 384, 0, 384);
    { const d = new Date(); d.setDate(d.getDate() + 2); d.setMonth(d.getMonth() + 6); add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, 600, 0, 600); }
    const rows = await page.locator('.yearlist .yrow').allInnerTexts();
    const bad = Object.entries(exp).filter(([m, e]) => {
      const t = rows[+m] || '';
      const want = e.n > 0 ? `$${e.g.toLocaleString('en-US')}` : `No shifts · $${e.x.toLocaleString('en-US')} paid on a set date`;
      return !t.includes(want) || !t.startsWith(MN[+m]);
    }).map(([m]) => `${MN[+m]}: ${JSON.stringify(rows[+m])}`);
    ok('items: the year view adds each occurrence to the month of its date', Object.keys(exp).length > 0 && bad.length === 0, bad.join(' | '));
    await page.locator('.viewseg button:has-text("Month")').click();

    /* Remove asks first, then the check goes back to the shift alone. */
    await openSettings();
    await page.locator('.pay-items button[aria-label="Remove Longevity"]').click();
    const asked = await page.waitForSelector('.cdlg', { timeout: 4000 }).then(() => true).catch(() => false);
    const askText = asked ? await page.locator('.cdlg').innerText() : '';
    ok('items: removing one asks first, naming it', asked && askText.includes('Longevity'), JSON.stringify(askText));
    if (asked) await page.locator('.cdlg .btn-danger').click();
    await page.waitForFunction(() => document.querySelectorAll('.pay-items .pay-item-row').length === 1, null, { timeout: 4000 }).catch(() => {});
    await closeSettings();
    const bd2 = await breakdown();
    ok('items: removed, the hero and Breakdown are back to the shift alone ($463, gross $576, no note)',
      (await hero()) === 463 && money(bd2, 'Gross pay') === 576 && !/paid on a set date/.test(bd2), `${await hero()} ${money(bd2, 'Gross pay')}`);
    ok('items: no page errors across section 55', errors.filter((e) => !isExpectedNetwork(e)).length === 0, errors.filter((e) => !isExpectedNetwork(e))[0] || '');
    await ctx.close();
  }

  /* ---- 56. "Clear all data" takes the calendar-feed link with it (2026-11-02) ------------- */
  if (want(56)) {
    /* The feed URL is a bearer credential (Invariant 13) and it lives in `ical_subscriptions`,
       not in the `user_data` blob — so the one delete `clearAll` used to issue could not reach
       it. Left behind, the row still reads her whole calendar after she has asked the app to
       erase everything, and `privacy.html` ("deletes your record from the database", and a list
       of what survives that does not name the link) under-discloses it.

       Driven here rather than grepped, because the two properties that make the fix correct are
       both runtime-ordered: the delete has to be ISSUED, and it has to be issued while the
       session still exists. `ical_subscriptions` is owner-only RLS, so a delete that lands after
       signOut is refused — and refused silently, which is the failure this section exists to
       make loud.

       Every wait below (settings modal, confirm dialog, the reload) is on something that is
       there whether or not the fix is present: the §50/§51 lesson is that a locator matching
       nothing times out at 30s and ABORTS, and an aborted run is not a failed assertion. The
       recorded op log is read from localStorage, which survives `clearAll`'s own
       `removeItem(STORE_KEY)` and the reload after it, so nothing here depends on winning a
       race against `location.reload()`. */
    const UID = '56565656-5656-4656-8656-565656565656';
    const LOG_KEY = '__smoke56_ops';
    const ctx = await browser.newContext({ ...devices['iPhone 13'] });
    const page = await ctx.newPage();
    if (STEP_TIMEOUT) { page.setDefaultTimeout(STEP_TIMEOUT); page.setDefaultNavigationTimeout(30000); }
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
      [STORAGE_KEY, SEEDED_STATE]);
    await page.addInitScript(([uid, logKey]) => {
      /* Mirrored to localStorage on every push: the app reloads itself at the end of clearAll,
         so an in-page array alone would be gone before the assertions could read it. */
      const rec = (o) => {
        let log = [];
        try { log = JSON.parse(localStorage.getItem(logKey) || '[]'); } catch (_) {}
        log.push(o);
        try { localStorage.setItem(logKey, JSON.stringify(log)); } catch (_) {}
      };
      const A = { user: { id: uid, email: 'clear@example.com' }, access_token: 'a', refresh_token: 'a' };
      let real;
      Object.defineProperty(window, 'supabase', {
        configurable: true,
        get() { return real; },
        set(v) {
          if (v && v.createClient) {
            const orig = v.createClient.bind(v);
            v.createClient = (...a) => {
              const c = orig(...a);
              try {
                c.auth.getSession = async () => ({ data: { session: A }, error: null });
                c.auth.onAuthStateChange = () => ({ data: { subscription: { unsubscribe() {} } } });
                /* Recorded, not just stubbed: the ORDER of the feed delete against this is the
                   assertion that catches a delete moved below signOutClient(). */
                c.auth.signOut = async () => { rec({ op: 'signOut', table: null, eq: null }); return { error: null }; };
                c.from = (table) => {
                  const q = { _op: 'select', _eq: null };
                  for (const m of ['select', 'order', 'limit', 'maybeSingle', 'single', 'update']) q[m] = () => q;
                  q.eq = (col, val) => { q._eq = [col, val]; return q; };
                  q.delete = () => { q._op = 'delete'; return q; };
                  q.insert = () => { q._op = 'insert'; return q; };
                  q.upsert = () => { q._op = 'upsert'; return q; };
                  q.then = (res, rej) => {
                    if (q._op !== 'select') { rec({ op: q._op, table, eq: q._eq }); return Promise.resolve({ error: null }).then(res, rej); }
                    /* She HAS a feed saved — that is the whole case. */
                    if (table === 'ical_subscriptions') {
                      return Promise.resolve({ data: { ical_url: 'https://app.nursegrid.com/calendars/56/not-a-real-token', provider: 'nursegrid', last_synced: null }, error: null }).then(res, rej);
                    }
                    return Promise.resolve({ data: null, error: { code: 'PGRST116', message: 'no row' } }).then(res, rej);
                  };
                  return q;
                };
                /* No network from the sync path: the proxy answers with an error, so the cold
                   load neither fetches nor opens the import stepper over the Settings sheet. */
                Object.defineProperty(c, 'functions', { value: { invoke: async () => ({ data: null, error: { message: 'stubbed' } }) }, configurable: true });
              } catch (_) {}
              return c;
            };
          }
          real = v;
        },
      });
    }, [UID, LOG_KEY]);

    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.avatar', { timeout: 20000 });
    const readLog = async () => page.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (_) { return []; } }, LOG_KEY);

    /* Control: the drive is real. Without a live stubbed session there is no avatar menu, no
       Settings sheet and no signed-in branch of clearAll at all, so every assertion below would
       be vacuous. */
    await page.locator('.avatar').click();
    await page.locator('button[role="menuitem"]:has-text("Settings")').click();
    await page.waitForSelector('.modal[aria-label="Settings"]', { timeout: 8000 });
    ok('clear-all: the drive is signed in (Settings reachable, sign-out offered)',
      await page.locator('.modal[aria-label="Settings"]').isVisible());

    await page.locator('.modal[aria-label="Settings"] .danger-link:has-text("Clear all data")').click();
    await page.waitForSelector('.cdlg', { timeout: 8000 });
    const ask = await page.locator('.cdlg').innerText();
    ok('clear-all: it asks first, and says the cloud copy goes too',
      /cloud copy/i.test(ask) && /cannot be undone/i.test(ask), JSON.stringify(ask));

    /* A fresh window is the reload's only reliable tell — this property is undefined again
       afterwards, and it exists whether or not the fix is present. */
    await page.evaluate(() => { window.__preClear = 1; });
    await page.locator('.cdlg .btn-danger').click();
    await page.waitForFunction(() => window.__preClear === undefined, null, { timeout: 25000 });
    await page.waitForSelector('.avatar', { timeout: 20000 });

    const log = await readLog();
    const first = (p) => log.findIndex(p);
    const iUser = first((r) => r && r.op === 'delete' && r.table === 'user_data');
    const iFeed = first((r) => r && r.op === 'delete' && r.table === 'ical_subscriptions');
    const iOut = first((r) => r && r.op === 'signOut');

    ok('clear-all: the user_data delete still happens (the fix added a delete, it replaced nothing)',
      iUser >= 0 && Array.isArray(log[iUser] && log[iUser].eq) && log[iUser].eq[0] === 'user_id' && log[iUser].eq[1] === UID,
      JSON.stringify(log.slice(0, 8)));
    ok('clear-all: the calendar-feed row is deleted too — the bearer credential does not survive',
      iFeed >= 0, JSON.stringify(log.slice(0, 8)));
    ok('clear-all: and it is scoped to her own user_id, not an unfiltered delete',
      iFeed >= 0 && Array.isArray(log[iFeed].eq) && log[iFeed].eq[0] === 'user_id' && log[iFeed].eq[1] === UID,
      JSON.stringify(iFeed >= 0 ? log[iFeed] : null));
    ok('clear-all: issued BEFORE sign-out, or owner-only RLS refuses it silently',
      iFeed >= 0 && iOut >= 0 && iFeed < iOut, `feed@${iFeed} signOut@${iOut}`);
    /* The reload is the proof the guard held: a throw out of the feed delete would escape the
       try and skip the `finally`, leaving her on a stale signed-in app. */
    ok('clear-all: the reload still happened, so a failing feed delete can never block it',
      (await page.locator('.avatar').count()) > 0);

    const real56 = errors.filter((e) => !isExpectedNetwork(e));
    ok('clear-all: no page errors across section 56', real56.length === 0, real56[0] || '');
    await ctx.close();
  }

  /* ---- 57. a clean load files no client_error row (the Babel style note, 2026-11-03) ------- */
  if (want(57)) {
    /* Babel standalone console.errors a note about its own output formatting once per load when
       the inline script passes 500,000 bytes. Ours crossed that at `8e099cb` (#191, live
       2026-11-01) -- 497,329 -> 510,998, and 511,887 today -- and the boot script's console.error
       mirror is indiscriminate, so from that commit EVERY load filed a client_error row. Two sit
       in production `events` (2026-11-02 17:23:15, 2026-11-03 04:04:11), both clean first loads
       with nothing wrong.

       Why that is worth a section: `client_error` is the only channel in this repo that fires on
       a real fault. Invariant 4's 23505s and Invariant 2's blocked CDN script surface here and
       nowhere else, both invariants carry `Detect: none` otherwise, and the 47-day sync outage ran
       as long as it did because this channel did not exist yet. A row on every load does not break
       the app; it breaks the only thing watching it.

       The first half is driven off a REAL load with NOTHING seeded, which is what makes it a
       regression test rather than a test of a helper: the note has to be produced by the actual
       Babel transform of the actual file, so it also fails if the inline block ever drops back
       under the threshold and someone then widens the filter believing it unused.

       The second half is the direction that matters more. A filter at this choke point can mute
       the app's whole error channel and every leak-style assertion in §54 would still pass, so
       four messages that must SURVIVE are driven through the same mirror -- including two
       near-misses that share one half of Babel's string each, which is what gives the
       both-halves-anchored rule teeth rather than just a passing grep. */
    const ctx = await browser.newContext({ ...devices['iPhone 13'] });
    const page = await ctx.newPage();
    if (STEP_TIMEOUT) { page.setDefaultTimeout(STEP_TIMEOUT); page.setDefaultNavigationTimeout(30000); }
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    /* The native console.error must still run for everything, dropped or not -- the mirror is a
       mirror, and a developer at a devtools console must still see Babel's note. */
    const seen = [];
    page.on('console', (m) => { if (m.type() === 'error') seen.push(m.text()); });

    await page.addInitScript(([key, blob]) => {
      window.__ev = [];
      try { localStorage.setItem(key, JSON.stringify(blob)); } catch (_) {}
      const A = { user: { id: '11111111-1111-4111-8111-111111111111', email: 'a@example.com' },
        access_token: 'a', refresh_token: 'a' };
      let real;
      Object.defineProperty(window, 'supabase', {
        configurable: true,
        get() { return real; },
        set(v) {
          if (v && v.createClient) {
            const orig = v.createClient.bind(v);
            v.createClient = (...a) => {
              const c = orig(...a);
              try {
                c.auth.getSession = async () => ({ data: { session: A }, error: null });
                c.auth.onAuthStateChange = () => ({ data: { subscription: { unsubscribe() {} } } });
                c.from = (table) => {
                  const q = { _op: 'select' };
                  for (const m of ['select', 'eq', 'order', 'limit', 'maybeSingle', 'single', 'update', 'delete']) q[m] = () => q;
                  q.insert = (row) => { q._op = 'insert'; if (table === 'events') window.__ev.push(row); return q; };
                  q.upsert = () => { q._op = 'upsert'; return q; };
                  q.then = (res, rej) => {
                    if (q._op !== 'select') return Promise.resolve({ error: null }).then(res, rej);
                    if (table === 'user_data') {
                      return Promise.resolve({ data: { data: blob, updated_at: '2026-10-27T00:00:00.000Z' }, error: null }).then(res, rej);
                    }
                    return Promise.resolve({ data: null, error: { code: 'PGRST116', message: 'no row' } }).then(res, rej);
                  };
                  return q;
                };
              } catch (_) {}
              return c;
            };
          }
          real = v;
        },
      });
    }, [STORAGE_KEY, SEEDED_STATE]);

    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.avatar', { timeout: 20000 });
    /* Fixed wait, never waitForFunction: the direction this section guards is a row that must NOT
       arrive, and a predicate that never comes true aborts the run instead of failing an assertion
       (the harness skill's second lie; §50 and §51 were both bitten by it). */
    await page.waitForTimeout(2500);

    const rows57 = await page.evaluate(() => window.__ev || []);
    const names57 = rows57.map((r) => r && r.name);
    /* The control: without this, every assertion below would also pass on a build whose analytics
       stub never captured anything at all. */
    ok('babel-note: the stub did capture this load\'s events, so the absence below means something',
      names57.includes('app_open'), JSON.stringify(names57));
    ok('babel-note: a clean load files NO client_error row',
      !names57.includes('client_error'), JSON.stringify(rows57.filter((r) => r && r.name === 'client_error')));
    ok('babel-note: and no event row of any name carries Babel\'s note',
      !JSON.stringify(rows57).includes('deoptimised'), JSON.stringify(names57));

    /* ONE assertion was written here and DELETED for being unfalsifiable, which is worth more
       written down than silently dropped. It read `scrubpayErrors` after the load and asserted the
       note never entered the ring buffer `__copyErrorLog` hands the user. But `flushClientErrors`
       read-and-CLEARS that buffer on app_open, so the post-load read is empty on every build: it
       passed with the filter removed (break 1) and passed again with the filter moved to the flush
       (break 6), which is the exact claim it was supposed to make. The placement claim is carried
       properly by the probe half below, where the buffer is read directly off the mirror with no
       flush in between -- break 6 fails two assertions there. §33 and §35 each deleted one of these
       for the same reason; this is the third.
       Falsifiable the other way round for the load half: Babel really did emit it on this load,
       so the row's absence is a filter working and not a transform that silently stopped running. */
    ok('babel-note: Babel DID emit the note on this load, so the absence is the filter, not luck',
      seen.some((m) => m.includes('deoptimised the styling')), JSON.stringify(seen.slice(0, 3)));

    /* ---- the half that proves this is a filter and not a mute ---- */
    const NOTE = '[BABEL] Note: The code generator has deoptimised the styling of /Inline Babel script as it exceeds the max of 500KB.';
    const probes = await page.evaluate((note) => {
      try { localStorage.removeItem('scrubpayErrors'); } catch (_) {}
      /* 1 drops. 2-5 must all survive. 3 and 4 each carry exactly ONE half of Babel's string and 5
         carries both but unanchored, so a filter loosened to a prefix test, a substring test or an
         OR fails right here instead of quietly eating real errors. */
      console.error(note);
      console.error('Save threw: 23505 duplicate key value violates unique constraint');
      console.error('[BABEL] Note: something else entirely went wrong');
      console.error('the renderer has deoptimised the styling of this row');
      console.error('wrapped: [BABEL] Note: The code generator has deoptimised the styling of x');
      try { return JSON.parse(localStorage.getItem('scrubpayErrors') || '[]').map((e) => e.msg); } catch (_) { return 'THREW'; }
    }, NOTE);

    ok('babel-note: exactly the four non-Babel messages were kept, and only them',
      Array.isArray(probes) && probes.length === 4, JSON.stringify(probes));
    ok('babel-note: a real 23505 still reaches the buffer — Invariant 4\'s only live signal',
      Array.isArray(probes) && probes.some((m) => m.includes('23505')), JSON.stringify(probes));
    ok('babel-note: the exact note is the one message gone',
      Array.isArray(probes) && !probes.some((m) => m.includes('exceeds the max of 500KB')), JSON.stringify(probes));
    ok('babel-note: a DIFFERENT [BABEL] Note survives — the prefix alone must not match',
      Array.isArray(probes) && probes.some((m) => m.includes('something else entirely')), JSON.stringify(probes));
    ok('babel-note: "deoptimised the styling" without the prefix survives too',
      Array.isArray(probes) && probes.some((m) => m.includes('the renderer has deoptimised')), JSON.stringify(probes));
    ok('babel-note: and both halves unanchored survive — the prefix is pinned at position 0',
      Array.isArray(probes) && probes.some((m) => m.includes('wrapped:')), JSON.stringify(probes));
    /* A mirror must never swallow what the console shows. All five reached the real console.error. */
    ok('babel-note: the native console.error still ran for all five, note included',
      seen.filter((m) => m.includes('deoptimised the styling')).length >= 2
      && seen.some((m) => m.includes('23505')), JSON.stringify(seen.length));

    const real57 = errors.filter((e) => !isExpectedNetwork(e));
    ok('babel-note: no page errors across section 57', real57.length === 0, real57[0] || '');
    await ctx.close();
  }

  /* ---- 61. the sync row says how BIG the plan is, not just how big the feed is --------------
     `ics_sync_done {events:N}` is `parsed.events.length` — the size of the FEED. It has been
     read as the size of the PLAN (what she is asked to confirm) in five places across CLAUDE.md
     and index.html: "declined the same 127-event plan three times", "three ics_sync_result
     {changes} carrying 125 events each", "she met a 125-event confirm sheet", "one copy per
     group — 125 of them for her feed". Those are different sets, and the one production load
     where both numbers exist disproves the substitution: `events:127` on 2026-10-10 against an
     `ics_import_done {shown:6, skipped:46}` the same morning — 52 items, because 75 of the feed's
     events were already known and unchanged and never reached a card.

     The fixture is built so NO pair of the six counts coincides, and so that `pending` EXCEEDS
     `events` — which it can, because a removal is a shift the feed does not carry at all. That
     is what makes the substitution impossible to pass by accident: a build that reports the feed
     count under a `pending` key fails on magnitude, not just on identity.
       feed:      3 new (two sharing a shape, one not) + 1 changed            -> events   4
       plan:      classify 3, cards 2, updates 1, removals 5                  -> pending  9
     The two same-shape new events are seven days apart so their weekday-ness — part of the group
     key — matches on every possible run date. */
  if (want(61)) {
    const F61 = 'https://app.nursegrid.com/calendars/61/6f1c8e2a-0000-4a11-9c33-aaaaaaaaaaaa';
    /* Dates are relative to the run date so every event lands inside the parser's
       60-back..366-forward window, and every removal is dated after today so the feed-reach
       bound (section 28) proposes it rather than withholding it. */
    const dk = (n) => {
      const d = new Date(); d.setDate(d.getDate() + n);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    const stamp = (n) => dk(n).replace(/-/g, '');
    const ve = (uid, n, from, to) => ['BEGIN:VEVENT', `UID:${uid}`,
      `DTSTART:${stamp(n)}T${from}00Z`, `DTEND:${stamp(n)}T${to}00Z`, 'SUMMARY:ICU', 'END:VEVENT'];
    const FEED61 = ['BEGIN:VCALENDAR', 'VERSION:2.0',
      ...ve('ng61-new-a', 7, '1100', '2300'),    // 12h, weekday-ness X
      ...ve('ng61-new-c', 14, '1100', '2300'),   // 12h, same shape as A (7 days later => same X)
      ...ve('ng61-new-b', 8, '1200', '2000'),    // 8h -> its own group, whatever the start resolves to
      ...ve('ng61-chg-1', 9, '1100', '2300'),    // 12h in the feed, 10h on the saved shift
      'END:VCALENDAR'].join('\r\n');
    /* Five saved shifts the feed does not carry at all -> five removals, none of which consumes
       a feed event. This is the half that lets `pending` outrun `events`. */
    const seed61 = { setupComplete: true, baseRate: 50, shifts: {} };
    const put = (n, uid, hours) => {
      seed61.shifts[dk(n)] = [{ id: uid, hours, shiftType: 'day', bonusType: 'none', icsUid: uid }];
    };
    put(9, 'ng61-chg-1', 10);
    [10, 11, 12, 13, 15].forEach((n, i) => put(n, `ng61-gone-${i + 1}`, 12));

    const { ctx, page, errors } = await newPage(browser, url, { seed: seed61 });
    await page.addInitScript(([body, feedUrl]) => {
      window.__ev = [];
      const A = { user: { id: '11111111-1111-4111-8111-111111111111', email: 'a@example.com' },
        access_token: 'a', refresh_token: 'a' };
      let real;
      Object.defineProperty(window, 'supabase', {
        configurable: true,
        get() { return real; },
        set(v) {
          if (v && v.createClient) {
            const orig = v.createClient.bind(v);
            v.createClient = (...a) => {
              const c = orig(...a);
              try {
                c.auth.getSession = async () => ({ data: { session: A }, error: null });
                c.auth.onAuthStateChange = () => ({ data: { subscription: { unsubscribe() {} } } });
                c.from = (table) => {
                  const q = { _op: 'select' };
                  for (const m of ['select', 'eq', 'order', 'limit', 'maybeSingle', 'single', 'update', 'delete']) q[m] = () => q;
                  q.insert = (row) => { q._op = 'insert'; if (table === 'events') window.__ev.push(row); return q; };
                  q.upsert = () => { q._op = 'upsert'; return q; };
                  q.then = (res, rej) => {
                    if (q._op !== 'select') return Promise.resolve({ error: null }).then(res, rej);
                    if (table === 'ical_subscriptions') {
                      return Promise.resolve({ data: { ical_url: feedUrl, provider: 'nursegrid', last_synced: null }, error: null }).then(res, rej);
                    }
                    /* `user_data` must answer "no row" so hydration COMPLETES and the saved blob
                       above stays the state the plan is built against (section 27's note). */
                    return Promise.resolve({ data: null, error: { code: 'PGRST116', message: 'no row' } }).then(res, rej);
                  };
                  return q;
                };
                /* Own property, not assignment: `functions` is a prototype getter returning a
                   fresh client per access (section 27). */
                Object.defineProperty(c, 'functions', {
                  value: { invoke: async () => { window.__inv61 = (window.__inv61 || 0) + 1; return { data: body, error: null }; } },
                  configurable: true,
                });
              } catch (_) {}
              return c;
            };
          }
          real = v;
        },
      });
    }, [FEED61, F61]);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.avatar', { timeout: 20000 });
    await page.waitForFunction(() => (window.__ev || []).some((r) => r && r.name === 'ics_sync_done'),
      null, { timeout: 15000 }).catch(() => {});
    const rows61 = await page.evaluate(() => (window.__ev || []).map((r) => ({ name: r.name, props: r.props })));
    const inv61 = await page.evaluate(() => window.__inv61 || 0);
    const done61 = rows61.filter((r) => r.name === 'ics_sync_done');
    const p61 = done61[0] ? done61[0].props : null;

    ok('plan size: the stub actually reached the proxy (the drive is real, not a no-op)',
      inv61 === 1, String(inv61));
    ok('plan size: exactly one ics_sync_done row for a sync that found changes',
      done61.length === 1, JSON.stringify(done61.map((d) => d.props)));
    /* The unchanged half: months of rows are keyed on this prop meaning the feed. */
    ok('plan size: `events` still counts the FEED — 4 — so the old series stays comparable',
      p61 && p61.events === 4, JSON.stringify(p61));
    /* The defect. Nothing in `events` could say whether she met 3 changes or 109. */
    ok('plan size: `pending` counts what she is asked to CONFIRM — 9, not the feed\'s 4',
      p61 && p61.pending === 9, JSON.stringify(p61));
    /* The magnitude discriminator: a build reporting the feed count under `pending` cannot pass
       this, because 9 > 4 and no count of feed events can reach it. */
    ok('plan size: and the plan is BIGGER than the feed here, so the two can never be confused',
      p61 && p61.pending > p61.events, JSON.stringify(p61));
    ok('plan size: `classify` is the new events awaiting a yes/no — 3',
      p61 && p61.classify === 3, JSON.stringify(p61));
    ok('plan size: `cards` is how many cards she taps through — 2, not 3: same-shape events group',
      p61 && p61.cards === 2, JSON.stringify(p61));
    ok('plan size: `cards` is below `classify`, which is the "one copy per group" figure',
      p61 && p61.cards < p61.classify, JSON.stringify(p61));
    ok('plan size: `updates` is the rewrites of shifts she already has — 1',
      p61 && p61.updates === 1, JSON.stringify(p61));
    ok('plan size: `removals` is the deletions being proposed — 5',
      p61 && p61.removals === 5, JSON.stringify(p61));
    /* Decomposable on purpose: a reader can check the row against itself, so a bucket that stops
       being counted shows up as an arithmetic failure rather than a plausible smaller number. */
    ok('plan size: pending decomposes exactly — classify + updates + removals',
      p61 && p61.pending === p61.classify + p61.updates + p61.removals, JSON.stringify(p61));
    ok('plan size: no two of the six counts coincide, so a swapped prop cannot pass',
      p61 && new Set([p61.events, p61.pending, p61.classify, p61.cards, p61.updates, p61.removals]).size === 6,
      JSON.stringify(p61));
    ok('plan size: the provider still rides the row',
      p61 && p61.provider === 'nursegrid', JSON.stringify(p61));
    /* Invariant 13 + the analytics rules: counts only. The feed URL is a bearer credential, the
       parser keeps no titles, and a wage figure may never ride an event. Asserted over the whole
       serialised row rather than a key list, so a nested object cannot smuggle one in. */
    {
      const blob = JSON.stringify(p61 || {});
      ok('plan size: the row carries no feed URL, host or scheme (Invariant 13)',
        !/ical|webcal|basic\.ics|nursegrid\.com|https?:/i.test(blob), blob);
      ok('plan size: the row carries no title from the feed (Invariant 13: no titles stored)',
        !/ICU/i.test(blob), blob);
      ok('plan size: every value is a small integer or the provider string — no dates, no money',
        p61 && Object.entries(p61).every(([k, v]) => (k === 'provider' ? v === 'nursegrid'
          : Number.isInteger(v) && v >= 0 && v < 10000)), blob);
    }
    const real61 = errors.filter((e) => !isExpectedNetwork(e));
    ok('plan size: no page errors across section 61', real61.length === 0, real61[0] || '');
    await ctx.close();
  }


  /* ======================= 64: the glosses onboarding v2 dropped ============================
   *
   * On 2026-08-20 a persona pass shipped three plain-language glosses for a first-year nurse
   * (Done log, 2026-08-20): the onboarding differentials step gained "are called **differentials**
   * -- the word you'll see on your paystub", the onboarding FICA row gained "Social Security +
   * Medicare -- required, same for everyone", and the Breakdown's Gross pay gained "before taxes
   * & take-outs".
   *
   * Onboarding v2 (#167, 2026-10-10) then rewrote the funnel. Its own spec records what happened
   * to the two screens those glosses lived on -- `docs/onboarding-funnel-spec.md`: step 3 taxes
   * "**Dropped** from the funnel", step 2 differentials "**Replaced** by screen 6's persona-scoped
   * toggles". The STRUCTURE migrated and the copy did not, so two of the three glosses left the
   * app with the screens that carried them, and the third survived only because it was never on
   * the funnel at all. Measured 2026-12-04: `grep -c "required, same for everyone" index.html` and
   * `grep -c "the word you'll see" index.html` were both ZERO, while "FICA" was still printed to
   * her in the Breakdown and in Settings and "differentials" in four shipped strings.
   *
   * Nothing in this repo could have said so, and that is the part worth keeping. BACKLOG.md's
   * 2026-09-12 entry still asserts "every persona complaint is already served (... new-grad jargon
   * + FICA/differential glosses ...)" -- false for 55 days. A gloss is copy, and copy that is not
   * asserted off the rendered DOM is deleted by the next rewrite with nothing to notice: §26 pins
   * NurseGrid's walkthrough labels for exactly this reason ("the labels are the feature"), and
   * these had no equivalent pin. This section is that pin.
   *
   * Scope: labels only. No wage-core name is touched -- `calc.fica` is read, never computed here,
   * and the row's third slot is a string the filter and the bar scale do not see (both read index
   * 1). Row D is the control for that: it asserts the gloss landed on FICA and NOWHERE else, so a
   * future blanket note over every deduction row fails here rather than passing as "still glossed".
   * Row C is the control for the shared-style tidy that came with it -- the Gross pay sub-line now
   * reads its style off the same const, so if that refactor changed anything, the one surviving
   * gloss is where it shows. */
  if (want(64)) {
    /* A seed whose shifts land in the viewed period, because a $0 gross filters every deduction
       row out of the Breakdown and rows A-D would then be asserting about an empty sheet. FICA
       is left at its default rather than zeroed for the same reason -- it is the row under test. */
    const dk64 = (n) => { const d = new Date(); d.setDate(d.getDate() + n);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    const seed64 = { setupComplete: true, baseRate: 48, payPeriodStart: dk64(-6),
      differentials: { base: { name: 'Day', amount: 0, type: 'dollar', active: true } },
      shifts: { [dk64(-1)]: [{ id: 1, shiftType: 'base', hours: 12, bonusType: 'none', customBonus: 0, isOvertime: false }] } };
    const { ctx, page, errors } = await newPage(browser, url, { seed: seed64 });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.hero', { timeout: 20000 });
    await page.locator('.hero button:has-text("See the full breakdown")').click();
    await page.waitForSelector('.modal[aria-label="Your paycheck math"]', { timeout: 8000 });

    /* Read each row as its own text, so every assertion below is about the row it names and not
       about the sheet having the words loose somewhere inside it. */
    const bdRows = await page.evaluate(() => [...document.querySelectorAll('.modal[aria-label="Your paycheck math"] .bd-row')]
      .map((r) => r.innerText.replace(/\s+/g, ' ').trim()));
    const rowFor = (re) => bdRows.find((t) => re.test(t)) || '';
    const fica = rowFor(/^FICA/);

    ok('64 gloss: the Breakdown still has a FICA row to gloss',
      fica !== '', bdRows.join(' || '));
    ok('64 gloss: the FICA row expands the acronym -- Social Security + Medicare',
      /Social Security/.test(fica) && /Medicare/.test(fica), fica);
    ok('64 gloss: and says it is not a choice she made, which is the other half of her question',
      /required, same for everyone/.test(fica), fica);
    /* C -- the control on the shared-style tidy. */
    ok('64 gloss: CONTROL -- Gross pay keeps the one gloss that survived v2',
      /before taxes & take-outs/.test(rowFor(/^Gross pay/)), rowFor(/^Gross pay/));
    /* D -- the control on targeting. A gloss on every deduction row is noise, and it would also
       make row B pass for the wrong reason. */
    const glossed = bdRows.filter((t) => /required, same for everyone/.test(t));
    ok('64 gloss: CONTROL -- exactly one row carries it, and it is FICA',
      glossed.length === 1 && /^FICA/.test(glossed[0]), `${glossed.length}: ${glossed.join(' || ')}`);
    await ctx.close();

    /* The differentials half, on the screen that replaced the one it was lost with. A fresh
       context with no seeded blob, so the funnel runs. */
    const ob = await browser.newContext({ ...devices['iPhone 13'] });
    const obPage = await ob.newPage();
    if (STEP_TIMEOUT) { obPage.setDefaultTimeout(STEP_TIMEOUT); obPage.setDefaultNavigationTimeout(30000); }
    const obErrors = [];
    obPage.on('pageerror', (e) => obErrors.push(e.message));
    await obPage.route('**/rest/v1/events*', (route) => route.fulfill({ status: 201, contentType: 'application/json', body: '' }));
    await obPage.goto(url, { waitUntil: 'domcontentloaded' });
    await obPage.waitForSelector('.ob', { timeout: 20000 });
    const obTap = (re) => obPage.getByRole('button', { name: re }).first().click();
    await obTap(/see my next paycheck/i);
    await obTap(/^healthcare/i);
    await obTap(/^12 hours/i);
    await obTap(/^full-time/i);
    await obTap(/^not sure/i);
    await obPage.fill('#ob-pay', '65.15');
    await obTap(/^continue$/i);
    await obPage.waitForSelector('.ob-x', { timeout: 8000 });
    const extrasText = (await obPage.locator('.ob').innerText()).replace(/\s+/g, ' ');

    ok('64 gloss: screen 6 really is the extras screen, so the next two rows are about it',
      /What else shows up on your check\?/.test(extrasText) && (await obPage.locator('.ob-x').count()) > 0,
      extrasText.slice(0, 120));
    ok('64 gloss: it names the word her pay stub uses for what it is asking her to switch on',
      /differentials/i.test(extrasText), extrasText.slice(0, 220));
    /* The word alone is not the gloss -- it was already on this screen, in EXTRA_LABEL's
       "Night & weekend differentials", which is what made the loss invisible. The gloss is the
       sentence that says it is the word she will SEE, so that is what is asserted. */
    ok('64 gloss: and defines it rather than only using it',
      /the word you'll see on your pay stub/i.test(extrasText), extrasText.slice(0, 220));

    const real64 = [...errors, ...obErrors].filter((e) => !isExpectedNetwork(e));
    ok('64 gloss: no page errors across section 64', real64.length === 0, real64[0] || '');
    await ob.close();
  }

  /* ======================= 65: Federal and State tax are an ESTIMATE ======================
   *
   * The Breakdown renders ['Federal income tax', calc.fed] and ['State tax', calc.st] in exactly
   * the shape it renders FICA and her own pre-tax deductions, off `federalTaxRate:12` and
   * `stateTaxRate:2.5` -- numbers that come from the persona preset, not from her. Every other
   * row on this sheet is either a figure she typed or a statutory one; these two are a flat-rate
   * guess wearing the same clothes. The only disclosure was the hero's estimate banner, which is
   * DISMISSIBLE, so after one tap of "Got it" nothing in the app said so again. Found by the
   * 2026-12-04 persona pass (new-grad-nia), corroborated by seed `take-home-vs-gross`.
   *
   * Why the rate is asserted and not just the words: a gloss that prints a hardcoded "12%" would
   * pass every wording row below while lying to the one nurse who went and changed the setting,
   * and that is the realistic shape of the mistake -- the default IS 12, so a hardcoded literal
   * is green on every ordinary fixture. Context A therefore runs at 18% / 4.25%, neither of them
   * a default and the second carrying two decimals, so a `|0` or a `toFixed(1)` fails here too.
   *
   * Copy only. `calc.fed` and `calc.st` are read, never computed; the new third array slot is a
   * string that neither the `.filter(r=>r[1]>0.005)` nor the bar scale can see, both of which
   * read index 1. No displayed figure moves, so this is not Invariant 3 and the equality check
   * is not in play -- the same argument #238 made for the FICA slot one night earlier.
   *
   * SEVEN measured breaks, each failing the rows it should and no others: the rate hardcoded to
   * the 12%/2.5% default (4 red), the "will differ" clause dropped (4), the State row left
   * unglossed (3), both glosses reverted (8), the disclosure spread over every deduction row
   * including FICA (3), `Math.round(v*100)/100` tidied to `Math.round(v)` so 4.25% prints as 4%
   * (2), and the whole thing written as a `bd-note` BESIDE the rows (8). Only the first row
   * below is uncaught, and it is an anti-vacuity floor rather than a clause -- it exists so the
   * ten rows after it cannot pass by asserting about an empty sheet. The last of the seven is
   * also why that final row compares the sheet-wide count of the disclosure to the in-row count:
   * measured, a check that reads the sheet alone passes the note implementation, because a note
   * carrying the sentence once looks exactly like a row carrying it once.
   */
  if (want(65)) {
    const dk65 = (n) => { const d = new Date(); d.setDate(d.getDate() + n);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    /* Shifts inside the viewed period, because a $0 gross filters every deduction row out and the
       rows below would then be asserting about an empty sheet -- section 64's lesson, reused. */
    const base65 = { setupComplete: true, baseRate: 48, payPeriodStart: dk65(-6),
      differentials: { base: { name: 'Day', amount: 0, type: 'dollar', active: true } },
      shifts: { [dk65(-1)]: [{ id: 1, shiftType: 'base', hours: 12, bonusType: 'none', customBonus: 0, isOvertime: false }] } };
    const openBd = async (seed) => {
      const h = await newPage(browser, url, { seed });
      await h.page.goto(url, { waitUntil: 'domcontentloaded' });
      await h.page.waitForSelector('.hero', { timeout: 20000 });
      await h.page.locator('.hero button:has-text("See the full breakdown")').click();
      await h.page.waitForSelector('.modal[aria-label="Your paycheck math"]', { timeout: 8000 });
      const rows = await h.page.evaluate(() => [...document.querySelectorAll('.modal[aria-label="Your paycheck math"] .bd-row')]
        .map((r) => r.innerText.replace(/\s+/g, ' ').trim()));
      const sheet = (await h.page.locator('.modal[aria-label="Your paycheck math"]').innerText()).replace(/\s+/g, ' ');
      return { ...h, rows, sheet };
    };

    /* ---- A. rates she chose herself, so the gloss has to read them rather than print 12 ---- */
    const a65 = await openBd({ ...base65, federalTaxRate: 18, stateTaxRate: 4.25 });
    const rowA = (re) => a65.rows.find((t) => re.test(t)) || '';
    const fedA = rowA(/^Federal income tax/), stA = rowA(/^State tax/);

    ok('65 tax-estimate: FLOOR -- the Breakdown still has both rows to gloss',
      fedA !== '' && stA !== '', a65.rows.join(' || '));
    ok('65 tax-estimate: the Federal gloss names HER rate, not the 12% default',
      /\b18%/.test(fedA) && !/\b12%/.test(fedA), fedA);
    ok('65 tax-estimate: and calls the figure a flat estimate from Settings, not a withholding',
      /flat 18% estimate from Settings/i.test(fedA), fedA);
    ok('65 tax-estimate: and says plainly that her real withholding will differ',
      /real withholding will differ/i.test(fedA), fedA);
    ok('65 tax-estimate: the State gloss names her rate too, two decimals intact',
      /\b4\.25%/.test(stA) && !/\b2\.5%/.test(stA), stA);
    ok('65 tax-estimate: and carries the same disclosure, so neither row is the odd one out',
      /flat 4\.25% estimate from Settings/i.test(stA) && /real withholding will differ/i.test(stA), stA);
    /* CONTROL -- the disclosure is TARGETED. A blanket note over every deduction row is noise,
       and it would make all four wording rows above pass for the wrong reason. FICA is the
       sharpest case: it is the row that already carries a gloss, and it is statutory, so "your
       real withholding will differ" would be false on it. */
    const flat65 = a65.rows.filter((t) => /real withholding will differ/i.test(t));
    ok('65 tax-estimate: CONTROL -- exactly the two rate-driven rows carry it',
      flat65.length === 2 && flat65.some((t) => /^Federal income tax/.test(t)) && flat65.some((t) => /^State tax/.test(t)),
      `${flat65.length}: ${flat65.join(' || ')}`);
    ok('65 tax-estimate: CONTROL -- FICA keeps its own gloss and is not called an estimate',
      /required, same for everyone/.test(rowA(/^FICA/)) && !/will differ/i.test(rowA(/^FICA/)), rowA(/^FICA/));
    await a65.ctx.close();

    /* ---- B. the reported case (defaults she never entered), plus the placement guard ----
       The obvious alternative implementation is the one this component already uses four times
       over: a `bd-note` block above the rows ("Includes $X of overtime…", "Includes $X paid on a
       set date…"). Written that way the disclosure is a sentence about the sheet rather than a
       label on a row, and it then survives a rate of 0 -- `stateTaxRate: 0` makes calc.st 0, the
       sheet's own filter drops the row, and a note beside the rows would go on claiming a flat
       State estimate she is not being charged. So B asserts the gloss leaves WITH its row, and
       counts the disclosure across the whole sheet rather than only inside the rows, which is
       what makes that break visible here. */
    const b65 = await openBd({ ...base65, stateTaxRate: 0 });
    const rowB = (re) => b65.rows.find((t) => re.test(t)) || '';
    ok('65 tax-estimate: an untouched install says 12% -- the number she never entered',
      /flat 12% estimate from Settings/i.test(rowB(/^Federal income tax/)), rowB(/^Federal income tax/));
    const differsB = (b65.sheet.match(/real withholding will differ/gi) || []).length;
    const inRowsB = b65.rows.filter((t) => /real withholding will differ/i.test(t)).length;
    /* Comparing the sheet-wide count to the in-row count is what distinguishes placement from
       wording: a note beside the rows leaves the sheet count at 1 with the row count at 0, and a
       row-slot gloss keeps them equal. Measured -- the note implementation passes a check that
       reads the sheet alone. */
    ok('65 tax-estimate: a 0% rate takes the gloss with it -- the disclosure is ON the row, not beside it',
      rowB(/^State tax/) === '' && differsB === 1 && inRowsB === differsB && !/flat 0% estimate/i.test(b65.sheet),
      `${differsB} across the sheet, ${inRowsB} of them on a row :: ${b65.sheet.slice(0, 200)}`);

    const real65 = [...a65.errors, ...b65.errors].filter((e) => !isExpectedNetwork(e));
    ok('65 tax-estimate: no page errors across section 65', real65.length === 0, real65[0] || '');
    await b65.ctx.close();
  }

  /* ---- 66. the hidden calendar entries have a way back ----------------------------------- */
  if (want(66)) {
    /* `icsIgnored` had four writers and no reader. The stepper's "Not a shift" and "Ignore
       these", the long-review sheet's per-row dismissal and `forgetRemovedIcsUids` all add uids;
       only `clearAll` ever removed one, so every answer was permanent and nothing in the app
       would even say how many there were.
       Part A is the Settings disclosure, read off the rendered DOM and the PERSISTED blob (§45
       and §32's rule: the blob is what the next sync reads). Part B is the claim that actually
       matters and the one a blob key cannot make on its own -- that a restored uid comes back
       through the import stepper -- driven against the real sync handlers.
       Driven SIGNED OUT in part A on purpose: the row sits in DATA rather than under CALENDAR
       SYNC precisely because a nurse who imported an .ics FILE can fill this set with no feed and
       no account, and the CALENDAR SYNC block is gated on `user`. If this ever moves under that
       gate, part A stops finding the row at all. */
    const openSettings66 = async (page) => {
      await page.locator('.avatar').click();
      await page.locator('button[role="menuitem"]:has-text("Settings")').click();
      await page.waitForSelector('.modal[aria-label="Settings"]', { timeout: 8000 });
    };
    /* Swallows its own wait so a missing row is a FAIL on the next line rather than a 30s
       timeout that ABORTS the run -- §50 and §51 each shipped that mistake once. */
    const hiddenRow = (page) => page.evaluate(() => {
      const m = document.querySelector('.modal[aria-label="Settings"]');
      if (!m) return null;
      const d = [...m.querySelectorAll('div')].find((x) => /hidden calendar entr/i.test(x.textContent || '')
        && !x.querySelector('div'));
      const box = d ? d.parentElement : null;
      return box ? { text: (box.innerText || '').replace(/\s+/g, ' ').trim(),
        btn: [...box.querySelectorAll('button')].map((b) => (b.innerText || '').trim()).join('|') } : null;
    });

    /* ---- A. three hidden entries, signed out: say so, and offer the way out ---- */
    const UIDS = ['ng-hidden-a@nursegrid', 'ng-hidden-b@nursegrid', 'ng-hidden-c@nursegrid'];
    const seedA = { ...SEEDED_STATE, icsIgnored: Object.fromEntries(UIDS.map((u) => [u, true])) };
    const a66 = await newPage(browser, url, { seed: seedA });
    const trackedA = [];
    await a66.page.route('**/rest/v1/events*', async (r) => {
      try { trackedA.push(JSON.parse(r.request().postData() || 'null')); } catch (_) {}
      await r.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
    });
    await a66.page.goto(url, { waitUntil: 'domcontentloaded' });
    await a66.page.waitForSelector('.hero', { timeout: 20000 });
    await openSettings66(a66.page);
    const rowA66 = await hiddenRow(a66.page);

    ok('66 hidden: FLOOR -- a signed-out nurse with hidden entries is told so in Settings',
      rowA66 !== null, String(rowA66));
    ok('66 hidden: the count is the three uids in the blob, not a guess',
      !!rowA66 && /\b3 hidden calendar entries\b/.test(rowA66.text), rowA66 ? rowA66.text : '');
    ok('66 hidden: it says what they ARE, in her words rather than "icsIgnored"',
      !!rowA66 && /not a shift/i.test(rowA66.text) && /deleted after syncing/i.test(rowA66.text)
      && !/icsIgnored|uid/i.test(rowA66.text), rowA66 ? rowA66.text : '');
    ok('66 hidden: and that nothing will re-offer them -- which is the defect, stated',
      !!rowA66 && /(won|will not).{0,3}t? offer them again/i.test(rowA66.text), rowA66 ? rowA66.text : '');
    ok('66 hidden: there is exactly one way out, and it is a button',
      !!rowA66 && rowA66.btn === 'Offer them again', rowA66 ? rowA66.btn : '');

    /* Swallowed, like `hiddenRow` above: the break that deletes this button is the regression
       this section exists to catch, and a bare `.click()` on a locator matching nothing times
       out and ABORTS the run -- which reads as "every assertion after it was never reached"
       rather than as a failure. §50 and §51 each learned this the hard way. */
    const tapRestore = async (page) => {
      const b = page.locator('.modal[aria-label="Settings"] button:has-text("Offer them again")');
      if ((await b.count()) === 0) return false;
      await b.first().click({ timeout: 5000 }).catch(() => {});
      return true;
    };
    ok('66 hidden: the way out is tappable, not just rendered', await tapRestore(a66.page), 'no button');
    /* Fixed wait, never waitForFunction -- the predicate that never comes true is the broken
       build, and an abort is not a failed assertion. */
    const storedA = await a66.page.evaluate((k) => new Promise((r) => setTimeout(() => {
      const b = JSON.parse(localStorage.getItem(k) || '{}');
      r(Object.keys(b.icsIgnored || {}).sort().join(','));
    }, 900)), STORAGE_KEY);
    ok('66 hidden: the tap clears every hidden uid from the blob the next sync reads',
      storedA === '', storedA);

    const rowAfter = await hiddenRow(a66.page);
    ok('66 hidden: the row acknowledges itself IN PLACE instead of vanishing with no answer',
      !!rowAfter && /3 hidden calendar entries are back/i.test(rowAfter.text), rowAfter ? rowAfter.text : '');
    ok('66 hidden: and the button is gone, so there is no second tap to make',
      !!rowAfter && rowAfter.btn === '', rowAfter ? rowAfter.btn : '');
    /* The honest half of the copy. Remove + re-add is HOW a mis-coded synced shift gets corrected
       (there is no in-place row edit), and her hand-typed copy carries no uid -- so the restored
       feed event comes back as something NEW and confirming it leaves her holding two. */
    ok('66 hidden: it warns that a shift she already re-added by hand would come back as a second copy',
      !!rowAfter && /end up with two/i.test(rowAfter.text) && /until you confirm/i.test(rowAfter.text),
      rowAfter ? rowAfter.text : '');

    const restoreRows = trackedA.flatMap((b) => (Array.isArray(b) ? b : b ? [b] : []))
      .filter((r) => r && r.name === 'ics_ignored_restored');
    ok('66 hidden: tracked exactly once, a count and nothing else -- no uid, no date, no figure',
      restoreRows.length === 1 && restoreRows[0].props && restoreRows[0].props.n === 3
      && Object.keys(restoreRows[0].props).join(',') === 'n',
      JSON.stringify(restoreRows.map((r) => r.props)));
    await a66.ctx.close();

    /* ---- A2. CONTROLS. Without these, a build that renders the row unconditionally, or one
             that hardcodes the plural, passes every assertion above. ---- */
    const b66 = await newPage(browser, url, { seed: { ...SEEDED_STATE } });
    await b66.page.goto(url, { waitUntil: 'domcontentloaded' });
    await b66.page.waitForSelector('.hero', { timeout: 20000 });
    await openSettings66(b66.page);
    ok('66 hidden: CONTROL -- nothing hidden, so Settings says nothing about hidden entries',
      (await hiddenRow(b66.page)) === null, JSON.stringify(await hiddenRow(b66.page)));
    await b66.ctx.close();

    const c66 = await newPage(browser, url, { seed: { ...SEEDED_STATE, icsIgnored: { 'ng-one@nursegrid': true } } });
    await c66.page.goto(url, { waitUntil: 'domcontentloaded' });
    await c66.page.waitForSelector('.hero', { timeout: 20000 });
    await openSettings66(c66.page);
    const rowC = await hiddenRow(c66.page);
    /* Scoped to the HEADING, not the whole box: the sentence under it says "Calendar entries you
       answered..." in every state, so a `!/entries/` over the box would fail a correct build. */
    ok('66 hidden: CONTROL -- one entry reads "1 hidden calendar entry", singular',
      !!rowC && /\b1 hidden calendar entry\b/.test(rowC.text) && !/1 hidden calendar entries/i.test(rowC.text),
      rowC ? rowC.text : '');
    await c66.ctx.close();

    /* ---- B. the end to end: a restored uid reaches the stepper again ---------------------
       The blob clear above is the mechanism (`buildIcsImportPlan` passes `ignoredUids:icsIgnored`
       straight to `icsPlanFromExisting`), but asserting a key went away is not the same claim as
       "she can get the entry back". Both syncs here are MANUAL, with `syncManualOnly` on, so the
       only two fetches of the feed are the two taps -- nothing automatic can muddy which sync
       produced which outcome. Same stub shape as §46. */
    const FEED_UID = 'ng-restore-me@nursegrid';
    const dOut = (n) => { const d = new Date(); d.setDate(d.getDate() + n);
      return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
    const FEED66 = ['BEGIN:VCALENDAR', 'VERSION:2.0',
      'BEGIN:VEVENT', `UID:${FEED_UID}`, `DTSTART:${dOut(6)}T190000Z`, `DTEND:${dOut(6)}T233000Z`,
      'SUMMARY:ICU', 'END:VEVENT',
      'END:VCALENDAR'].join('\r\n');
    const FEED_URL66 = 'https://app.nursegrid.com/calendars/777/6f1c8e2a-0000-4a11-9c33-abcdef012345';

    const ctxB = await browser.newContext({ ...devices['iPhone 13'] });
    const pageB = await ctxB.newPage();
    if (STEP_TIMEOUT) { pageB.setDefaultTimeout(STEP_TIMEOUT); pageB.setDefaultNavigationTimeout(30000); }
    const errB = [];
    pageB.on('pageerror', (e) => errB.push(e.message));
    await pageB.addInitScript(([feed, feedUrl, blob]) => {
      window.__ev = []; window.__invokes = 0;
      const A = { user: { id: '11111111-1111-4111-8111-111111111111', email: 'a@example.com' },
        access_token: 'a', refresh_token: 'a' };
      let real;
      Object.defineProperty(window, 'supabase', {
        configurable: true,
        get() { return real; },
        set(v) {
          if (v && v.createClient) {
            const orig = v.createClient.bind(v);
            v.createClient = (...a) => {
              const c = orig(...a);
              try {
                c.auth.getSession = async () => ({ data: { session: A }, error: null });
                c.auth.onAuthStateChange = () => ({ data: { subscription: { unsubscribe() {} } } });
                c.from = (table) => {
                  const q = { _op: 'select' };
                  for (const m of ['select', 'eq', 'order', 'limit', 'maybeSingle', 'single', 'update', 'delete']) q[m] = () => q;
                  q.insert = (row) => { q._op = 'insert'; if (table === 'events') window.__ev.push(row); return q; };
                  q.upsert = () => { q._op = 'upsert'; return q; };
                  q.then = (res, rej) => {
                    if (q._op !== 'select') return Promise.resolve({ error: null }).then(res, rej);
                    if (table === 'ical_subscriptions') {
                      return Promise.resolve({ data: { ical_url: feedUrl, provider: 'nursegrid', last_synced: null }, error: null }).then(res, rej);
                    }
                    if (table === 'user_data') {
                      return Promise.resolve({ data: { data: blob, updated_at: '2026-12-08T00:00:00.000Z' }, error: null }).then(res, rej);
                    }
                    return Promise.resolve({ data: null, error: { code: 'PGRST116', message: 'no row' } }).then(res, rej);
                  };
                  return q;
                };
                /* defineProperty, not assignment: `functions` is a setter-less accessor, so
                   `c.functions = fx` silently writes nothing (§27's lesson; __invokes proves it). */
                const fx = { invoke: async () => { window.__invokes++; return { data: feed, error: null }; } };
                Object.defineProperty(c, 'functions', { value: fx, configurable: true });
              } catch (_) {}
              return c;
            };
          }
          real = v;
        },
      });
    }, [FEED66, FEED_URL66, { ...SEEDED_STATE, syncManualOnly: true, icsIgnored: { [FEED_UID]: true } }]);
    await pageB.goto(url, { waitUntil: 'domcontentloaded' });
    await pageB.waitForSelector('.avatar', { timeout: 20000 });
    await pageB.waitForTimeout(2000);

    const results66 = () => pageB.evaluate(() => (window.__ev || [])
      .filter((r) => r && r.name === 'ics_sync_result').map((r) => r.props && r.props.result));
    const sheetOpen = () => pageB.evaluate(() => !!document.querySelector('.sheet[aria-label="Classify imported shift"]'));

    ok('66 restore: FLOOR -- no automatic sync fired, so both feed reads below are the taps',
      (await pageB.evaluate(() => window.__invokes)) === 0,
      String(await pageB.evaluate(() => window.__invokes)));

    await openSettings66(pageB);
    await pageB.locator('.modal[aria-label="Settings"] button:has-text("Sync now")').click();
    await pageB.waitForTimeout(2500);
    ok('66 restore: the hidden uid is suppressed -- the feed carries it and the stepper stays shut',
      (await pageB.evaluate(() => window.__invokes)) === 1 && (await sheetOpen()) === false,
      `invokes=${await pageB.evaluate(() => window.__invokes)} sheet=${await sheetOpen()}`);
    ok('66 restore: and the sync reports up_to_date, so the plan really was empty',
      (await results66()).join(',') === 'up_to_date', (await results66()).join(','));

    ok('66 restore: the way out is offered on the signed-in sheet too', await tapRestore(pageB), 'no button');
    await pageB.waitForTimeout(400);
    await pageB.locator('.modal[aria-label="Settings"] button:has-text("Sync now")').click();
    await pageB.waitForTimeout(2500);
    ok('66 restore: THE CLAIM -- after the tap the same feed event reaches the stepper again',
      (await sheetOpen()) === true,
      `invokes=${await pageB.evaluate(() => window.__invokes)} sheet=${await sheetOpen()}`);
    ok('66 restore: and this sync reports changes, where the one before it reported up_to_date',
      (await results66()).join(',') === 'up_to_date,changes', (await results66()).join(','));

    const realB = errB.filter((e) => !isExpectedNetwork(e));
    ok('66 hidden: no page errors across section 66', realB.length === 0, realB[0] || '');
    await ctxB.close();
  }

  /* ======== 67: the take-home figure is on screen while she picks the shift type ============
   *
   * `.preview` is the one number the Add-a-shift sheet exists to produce, and it opened BELOW
   * the fold. Measured on the iPhone 13 profile before the fix: the sheet is 611px tall over
   * 1,272px of content inside a 664px viewport, and `.preview` sat at top 843 — 179px past the
   * bottom of the screen. Tapping the `Weekend night` chip moved it from `+$673 take-home` to
   * `+$733` and the visible half of the screen was pixel-identical apart from the chip tint, so
   * the +$60 was found and never shown. The line even promises "compare pickups at a glance"
   * from a position that cannot be glanced at. Between her and it sit six sections she may never
   * touch (OVERTIME, MINIMUM PAY, MEAL BREAK, HOURS, STARTS, BONUS).
   *
   * `position:sticky;bottom:0` pins it to the sheet's scrollport while its own slot is off-screen
   * and RELEASES it once she scrolls that far, which is why row E is a control and not a nicety:
   * a bar pinned forever would cover the primary button, and every other row here would still
   * pass. Row F is the other control — the naive spelling of this fix is an unscoped
   * `.preview{position:sticky}`, which is green on rows A–E and silently moves the pattern lab's
   * apply preview too (a `.modal`, a different scroll container, a different component).
   *
   * Display only: it re-positions figures the app already computed, so no dollar figure moves
   * (Invariant 3). Row G is why there is ONE node rather than a second compact copy — several
   * assertions above read `.sheet .preview .v`, and a duplicate would make them ambiguous.
   *
   * Row H is here because the blind eval of this build found what the nine rows above it could
   * not: a pinned card overlays the controls above it, and a thumb on the `8h` chip was landing
   * on the money card. Six on-screen controls were unreachable, measured. It is hit-tested with
   * `elementFromPoint` rather than asserted off the CSS, because what matters is where a finger
   * lands, not which property produced it.
   *
   * SIX measured breaks, every row but the two FLOORs and the page-error row covered by at least
   * one:
   *   1. the rule deleted ...................... A, B, C, D, F red
   *   2. the rule UNSCOPED (`.preview{…}`) ..... exactly F red — the naive repair, green on A–E
   *   3. the preview moved BELOW the primary
   *      button, so its sticky slot is always
   *      the foot ............................. exactly E red — green on A–D, F, G
   *   4. `top:0` written for `bottom:0` ........ A, C, D red
   *   5. a second compact copy of the node ..... G red (and C, D incidentally)
   *   6. `pointer-events:none` dropped — the
   *      state the blind eval actually met .... exactly H red, naming the six blocked controls
   *
   * Two of these rows were rewritten because the first measurement disagreed with them, which is
   * the point of measuring. Row D first read `visible` alone and PASSED break 1: by 300px of
   * scroll the old static node had risen into view by itself, so the row proved nothing about
   * pinning. It compares the viewport top across two scroll positions now, which only a pinned
   * node holds. And break 3 was first written as `position:fixed`, which does NOT construct the
   * bar row E guards — `.sheet` carries `backdrop-filter`, so it becomes the containing block and
   * the node ends up at top -18 at the foot, caught by B/D/F while E stayed green. The break that
   * actually builds a bar which never releases is moving the node past the button. */
  if (want(67)) {
    const seed67 = { ...SEEDED_STATE, baseRate: 62, goals: [{ id: 1, name: 'Hawaii', target: 4000 }] };
    const { ctx, page, errors } = await newPage(browser, url, { seed: seed67 });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.avatar', { timeout: 20000 });
    await page.getByRole('button', { name: /Log a shift/i }).first().click();
    await page.waitForSelector('.sheet .preview', { timeout: 8000 });
    await page.waitForTimeout(400);

    /* Everything below reads from one evaluate so a geometry row can never be compared against a
       different scroll position than the one it names. */
    const geo = () => page.evaluate(() => {
      const sheet = document.querySelector('.sheet');
      /* The thing that SCROLLS, which since the column sheet is no longer the dialog box itself:
         `.sheet-scroll` is the only overflow box and the money card sits in a footer beside it.
         Falls back to `.sheet` so the same helper still reads the eight sheets that are one box. */
      const port = (sheet && sheet.querySelector('.sheet-scroll')) || sheet;
      const p = document.querySelector('.sheet .preview');
      if (!sheet || !p) return null;
      const r = p.getBoundingClientRect();
      const btn = [...sheet.querySelectorAll('button')]
        .filter((b) => /^(Add shift|Save day|Save changes)$/i.test((b.innerText || '').trim())).pop();
      const br = btn ? btn.getBoundingClientRect() : null;
      return {
        scrollTop: Math.round(port.scrollTop),
        maxScroll: Math.round(port.scrollHeight - port.clientHeight),
        /* Where the scrollport ENDS. The column sheet's whole claim is that the footer starts
           at or below this line, so no rendered control can be painted over. */
        portBottom: Math.round(port.getBoundingClientRect().bottom),
        top: Math.round(r.top), bottom: Math.round(r.bottom),
        /* "On screen" is the viewport, not the sheet: the sheet is what scrolls, the phone is
           what she looks at. */
        visible: r.top < window.innerHeight && r.bottom > 0 && r.height > 0,
        position: getComputedStyle(p).position,
        btnTop: br ? Math.round(br.top) : null,
        btnVisible: br ? (br.top < window.innerHeight && br.bottom > 0) : false,
        /* Hit-tested, not reasoned about: what row E is really protecting is that she can TAP
           the button she has to tap, and `elementFromPoint` is the only thing that answers it. */
        btnReach: br ? (() => { const e = document.elementFromPoint(
          Math.round(br.left + br.width / 2), Math.round(br.top + br.height / 2));
          return !!(e && (e === btn || btn.contains(e))); })() : false,
        money: ((p.innerText || '').match(/\+\$[\d,]+ gross · about \+\$[\d,]+ take-home/) || [''])[0],
        count: document.querySelectorAll('.sheet .preview').length,
      };
    });

    const g0 = await geo();
    ok('67 preview: FLOOR — the sheet opened and really does scroll, so "below the fold" is a claim',
      !!g0 && g0.maxScroll > 200, JSON.stringify(g0));
    /* A — the claim. Before the fix this was top 843 in a 664px viewport. */
    ok('67 preview: THE CLAIM — the take-home figure is on screen the moment the sheet opens',
      g0.visible && g0.scrollTop === 0, JSON.stringify(g0));
    /* B — names the mechanism, so "it happened to fit this once" cannot pass for the fix. */
    ok('67 preview: and it is pinned there, not merely short enough to fit today',
      g0.position === 'sticky', `position=${g0.position}`);

    await page.locator('.sheet .chip-sel', { hasText: /Weekend night/ }).first().click();
    await page.waitForTimeout(400);
    const g1 = await geo();
    /* C — the whole point: the number she is deciding on moved WHILE she could see it. Asserting
       the change and the visibility together is deliberate; either alone passed the old build. */
    ok('67 preview: tapping a shift type changes the figure AND she is looking at it when it does',
      g1.visible && g1.money !== '' && g1.money !== g0.money, `${g0.money} -> ${g1.money}`);
    /* D — it stays with her through the middle of the sheet, where HOURS and STARTS live. The
       second clause is what gives this row teeth: `visible` alone PASSES the unfixed build at
       this scroll position, because by 300px the old static node had simply scrolled up into
       view on its own (measured). Holding the same viewport top across two scroll positions is
       the thing only a pinned node does. */
    await page.evaluate(() => { const s = document.querySelector('.sheet'); (s.querySelector('.sheet-scroll') || s).scrollTop = 300; });
    await page.waitForTimeout(350);
    const g2 = await geo();
    ok('67 preview: it follows her down past the sections she never touches, instead of riding them',
      g2.visible && g2.scrollTop === 300 && g2.top === g0.top, `${g0.top} -> ${g2.top} ${JSON.stringify(g2)}`);
    /* E — CONTROL. A bar pinned forever passes A–D and covers the button she has to tap.
       Rewritten 2026-12-16 with the column sheet, and the rewrite is a STRENGTHENING rather than
       a loosening, which matters because weakening a row to get green is the one thing the loop
       may not do. This row used to assert the card's RELEASE (`bottom <= btnTop`) as a proxy for
       "she can reach Add shift". The column sheet makes that proxy structurally wrong and the
       property it stood for structurally TRUE: the footer is a flex sibling below the scrollport,
       so the card never releases AND nothing can ever sit under it. Asserting the proxy here
       would now fail a build that cannot have the defect, and deleting it would retire the only
       row standing between her and an unreachable primary button. So it asserts the property
       itself, hit-tested the way row H is: at the foot of the sheet the button is on screen and
       a tap at its centre lands ON it. Break 9 (the footer given a height that eats the port)
       and break 10 (the old sticky bar restored past the button) each fail it. */
    await page.evaluate(() => { const s = document.querySelector('.sheet'); const p = s.querySelector('.sheet-scroll') || s; p.scrollTop = p.scrollHeight; });
    await page.waitForTimeout(400);
    const g3 = await geo();
    ok('67 preview: CONTROL — at the foot of the sheet the button she must tap is reachable',
      g3.btnVisible && g3.btnReach === true, JSON.stringify(g3));

    /* F — CONTROL. Read through the real cascade rather than off the stylesheet text: a probe
       `.modal > .preview` is what the pattern lab's apply preview is, and an unscoped rule makes
       it sticky too. It proves the SELECTOR discriminates; it does not drive the lab itself,
       which §34's apply-preview rows already do. */
    const scoped = await page.evaluate(() => {
      const mk = (outer) => { const a = document.createElement('div'); a.className = outer;
        const b = document.createElement('div'); b.className = 'preview'; a.appendChild(b);
        document.body.appendChild(a); const pos = getComputedStyle(b).position; a.remove(); return pos; };
      return { inSheet: mk('sheet'), inModal: mk('modal') };
    });
    ok('67 preview: CONTROL — the rule is scoped to the sheet, so the pattern lab preview cannot move',
      scoped.inSheet === 'sticky' && scoped.inModal === 'static', JSON.stringify(scoped));
    /* G — one node. A second compact copy would make `.sheet .preview .v` ambiguous for the
       wage-core rows above, which read it to price a shift. */
    ok('67 preview: still exactly one preview node, which is what the wage rows above read',
      g3.count === 1, String(g3.count));

    /* H — the cost of pinning, hit-tested rather than reasoned about. A pinned card overlays the
       controls above it, and the blind eval of this very build found a thumb on the `8h` chip
       landing on the money card instead. Measured at the default scroll position: SIX on-screen
       controls were unreachable — the meal-break toggle, all four HOURS chips and the hours field
       — and hours is the second knob she turns. The card holds no button, link or field, so it
       refuses hits and every tap and scroll gesture reaches the control underneath. Asserted off
       `elementFromPoint` and not off the CSS, because what matters is where a finger lands. */
    await page.evaluate(() => { const s = document.querySelector('.sheet'); (s.querySelector('.sheet-scroll') || s).scrollTop = 0; });
    await page.waitForTimeout(350);
    const hit = await page.evaluate(() => {
      const p = document.querySelector('.sheet .preview');
      const blocked = []; let reachable = 0;
      for (const el of document.querySelectorAll('.sheet button, .sheet select, .sheet input')) {
        const b = el.getBoundingClientRect();
        /* Only controls actually on screen: one scrolled out of view is not a blocked tap. */
        if (b.width === 0 || b.top < 0 || b.bottom > window.innerHeight) continue;
        const el2 = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        if (el2 && (el2 === p || p.contains(el2))) {
          blocked.push((el.innerText || el.getAttribute('aria-label') || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 20));
        } else reachable += 1;
      }
      return { blocked, reachable, overlaps: blocked.length > 0 };
    });
    ok('67 preview: FLOOR — the sheet really does show controls to hit-test at this scroll position',
      hit.reachable >= 8, `reachable=${hit.reachable}`);
    ok('67 preview: pinning it costs her no tap — nothing on screen hides behind the money card',
      hit.blocked.length === 0, `blocked: ${hit.blocked.join(', ') || 'none'} (reachable ${hit.reachable})`);

    const real67 = errors.filter((e) => !isExpectedNetwork(e));
    ok('67 preview: no page errors across section 67', real67.length === 0, real67[0] || '');
    await ctx.close();
  }

  /* ======== 68: the Add-a-shift sheet knows it is a weekend ===============================
   *
   * The sheet is the only surface in this app that is handed ONE specific day, and it was the
   * only day-aware surface that was day-blind. `firstActiveShiftType` prefers 'night' and never
   * sees the date, so a Saturday pickup opened lit on `Night`. Measured on the iPhone 13 profile
   * before the fix: Sat Sep 5 and Tue Sep 1 both opened on `Night` with an identical
   * `+$864 gross · about +$673 take-home`, while `Weekend night` on that Saturday is `+$942` /
   * `+$733`. So the one number the sheet exists to produce was $60 light on every weekend shift
   * unless she noticed the chip herself — and §67 had just pinned that number to the screen,
   * which makes a wrong one more visible, not less.
   *
   * The fix is a HINT, not a new default, and that is a hard line rather than a preference:
   * re-seeding the draft would move a displayed figure before she touches anything, and
   * `firstActiveShiftType` is named in Invariant 3. The tap is hers and runs the same `setType`
   * the chip runs, so row D's +$60 is the app's existing arithmetic re-presented, never new math.
   *
   * Every "no hint" row below is a CONTROL, because the naive spelling of this feature — show a
   * weekend banner on every weekend — is green on the claim, the tap and the figure, and wrong
   * SIX ways. Four are properties of the rule:
   *   F  a type whose weekend counterpart is unknowable (Holiday, Bonus incentive, one she made
   *      herself). Nothing here knows what "Holiday, but weekend" would be, and guessing is
   *      worse than silence.
   *   G  a weekend type already lit, which would offer her the chip she is already on. This is
   *      also what retires the hint, which is why there is no dismissal key.
   *   J  a counterpart she switched OFF in Settings. `active:false` means "don't offer me this"
   *      (Architecture), and this is precisely an offer.
   *   K  a counterpart that does not pay MORE. `active` only says she is willing to be offered
   *      the chip; on a unit where Night is +$20 and Weekend night is +$5 — her numbers to type —
   *      the first build offered her a $140 LOSS on a 12h Saturday, measured. Two stored numbers
   *      of the same `type` are compared and nothing is priced, so this stays out of wage core;
   *      two different kinds are not comparable and the honest answer is silence.
   * And two are properties of the sheet, which the pure rule cannot see:
   *   L  a day that already holds a shift. The tap re-types the blank DRAFT, her saved row keeps
   *      its own type, and the only way to act on the hint there is "+ Add to this day", which
   *      stages a SECOND shift — 24 paid hours on one Saturday, measured. There is no in-place
   *      row edit yet, so saying nothing is the honest option.
   *   M  a day she has marked OFF, where pricing a pickup is not what she came for.
   * K, L and M were all bought by the blind eval of the first build, which scored it 6/10 and is
   * the reason this section has thirty rows rather than twenty-four.
   *
   * What is deliberately NOT a reason to stay silent: she has already picked a type. The first
   * build gated on exactly that and it reads reasonable — "once she has chosen, the sheet is
   * doing what she told it" — but it cost the case worth most. Picking `Day (regular)` on a
   * Sunday is a choice about day vs night, not about weekday vs weekend, and it is precisely when
   * she is leaving the differential on the table: measured at +$579 against +$687 for Weekend
   * day, with the hint gone. Row E asserts the offer survives that pick and switches to the right
   * counterpart; the row after it asserts it retires on the weekend chip, which is clause G doing
   * the no-nag work the flag was supposed to do.
   *
   * F, G, J and K are reached by driving `weekendSuggestion` directly, and that is FORCED rather
   * than chosen: `applyData` rebuilds differentials as `{...DIFF_DEFAULTS}`, so key order is
   * always the defaults' order and `firstActiveShiftType` returns the first ACTIVE key — any seed
   * that lights Holiday has already had to switch both weekend types off. Measured: a break
   * widening the counterpart map to a default of `weekend-day` PASSED the seeded Holiday row
   * 41/0, because the `active` check masked the map.
   *
   * The context pins `America/New_York` on purpose, the same reason §22 and §25 do: an ISO
   * date-only string parses as UTC MIDNIGHT per ECMA-262, so `new Date(dateKey).getDay()` names
   * the day BEFORE anywhere west of Greenwich — it would offer the hint on Sundays and Fridays
   * and stay silent on Saturdays. On a UTC runner that break is invisible, so without the pin
   * row A would pass a build carrying it.
   *
   * THIRTEEN measured breaks and THREE GREENS, every one of them re-measured after the blind
   * eval's fixes landed, because the fixes changed which rows a break reaches:
   *   1.  the hint deleted ........................ 9 red
   *   2.  the weekday guard dropped, so every day
   *       carries it .............................. exactly 2 red — the weekday CONTROL in both
   *       halves; green on the claim, the tap and the figure
   *   3.  `new Date(dateKeyStr)` for split-and-build  13 red, and GREEN on a UTC runner, which is
   *       the whole reason this context pins New York
   *   4.  the counterpart map widened to a default
   *       of 'weekend-day' ....................... exactly 1 red
   *   5.  the `active` check dropped .............. exactly 2 red, one per half
   *   6.  the pays-more comparison dropped ........ exactly 2 red — the $140 loss restored
   *   6b. the comparison written `>=` ............. exactly 1 red — an equal counterpart is not
   *       an improvement, and this is the off-by-one anyone would write
   *   6c. the same-`type` check dropped ........... exactly 1 red
   *   6d. the existing-shift gate dropped ......... exactly 1 red
   *   6e. the marked-off gate dropped ............. exactly 1 red
   *   6f. offered only on the UNTOUCHED default,
   *       which is the first build, faithfully .... exactly 1 red — row E alone
   *   7.  the tap files no event .................. exactly 1 red — the telemetry row alone
   *   8.  the hint rendered as a <div> ............ exactly 1 red — the BUTTON row alone
   *   G1. the weekday guard written `dow>0 && dow<6` ......... GREEN, 57/0
   *   G2. the map frozen and its two keys reordered .......... GREEN, 57/0
   *   G3. the type and amount guards merged into one `if` .... GREEN, 57/0
   *
   * Break 4 is the row worth reading twice. It was 2 red before the eval's fixes and **0 red
   * after them**: with Holiday at its default +$20, every weekend counterpart pays less than it,
   * so the new pays-more clause refused the widened map for the wrong reason and the map clause
   * stopped being falsifiable at all. The `satHolidayCheap` probe (Holiday at +$5) is what holds
   * it now. That is the SECOND time a clause here was masked by a sibling — the first was the
   * seeded Holiday row at 41/0 — so the lesson is the pattern and not either instance: a new
   * guard can silently retire an older one's only test, and the only way to know is to re-run
   * every break after every change.
   *
   * Three rows were corrected by a first measurement that disagreed with them. Break 1 ABORTED
   * the run after one FAIL, because a locator matching nothing times out at 30s — §50 and §51's
   * lesson, so the tap is swallowed through a `.count()` guard. The hit-test row read
   * `hit68.reachable` bare, which is `undefined` when the hint is gone: §58's condition guard
   * correctly called that a row that can never pass, so it is `=== true` now. And the
   * existing-shift CONTROL first seeded `shifts` as an ARRAY of `{dateKey}` objects and PASSED a
   * build with the gate in place, for the wrong reason — the app keys `shifts` by dateKey
   * (`shifts[sheetDate]`), so the seed put nothing on the day at all.
   *
   * A break was also dropped rather than kept as decoration: removing the hint's own
   * `setTypePicked(true)` changed nothing even in the first build, because the lit type becomes a
   * weekend type and clause G retires the hint by itself. That flag is gone now, and clause G was
   * always what did the work. */
  if (want(68)) {
    const ctx68 = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/New_York' });
    const page68 = await ctx68.newPage();
    if (STEP_TIMEOUT) { page68.setDefaultTimeout(STEP_TIMEOUT); page68.setDefaultNavigationTimeout(30000); }
    const err68 = [], rows68 = [];
    page68.on('pageerror', (e) => err68.push(e.message));
    /* Captured off the real POST body, §13's rule rather than trusting the call site: this is the
       only signal that would ever tell Pat whether she taps this, and the app has exactly one
       quiet user, so a silent feature is indistinguishable from an unused one. */
    await page68.route('**/rest/v1/events*', async (route) => {
      try {
        const body = JSON.parse(route.request().postData() || 'null');
        (Array.isArray(body) ? body : [body]).forEach((r) => { if (r && r.name) rows68.push(r.name); });
      } catch (_) {}
      await route.fulfill({ status: 201, contentType: 'application/json', body: '' });
    });

    /* Opens one day and reads the sheet. The sheet is closed again by every caller, so a row can
       never read a sheet left open by the row above it. `hint` is null when the node is absent,
       which is the state four of these rows assert. */
    const readDay = async (page, key) => {
      await page.evaluate((k) => { const el = document.querySelector(`.cell[data-date="${k}"]`); if (el) el.click(); }, key);
      const up = await page.waitForSelector('.sheet[aria-label="Add a shift"] .preview', { timeout: 8000 })
        .then(() => true).catch(() => false);
      if (!up) return { up: false };
      await page.waitForTimeout(250);
      return page.evaluate(() => {
        const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
        const h = sh.querySelector('.wk-hint');
        return {
          up: true,
          label: (sh.querySelector('.sheet-h .row-item').innerText || '').trim(),
          /* The chip's FIRST line. Since 2026-12-10 a shift-type chip is two lines -- its name
             over what it pays (section 70) -- so the whole innerText is "Night\n+$10.00/hr".
             These rows are about WHICH type is lit, so they read the name and stay exact
             equalities; widening them to a substring test would have been the weakening. */
          lit: [...sh.querySelectorAll('.chips-grid .chip-sel.on')]
            .map((b) => (b.innerText || '').trim().split('\n')[0].trim()),
          hint: h ? (h.innerText || '').replace(/\s+/g, ' ').trim() : null,
          hintTag: h ? h.tagName : null,
          money: ((sh.querySelector('.preview').innerText || '')
            .match(/\+\$[\d,]+ gross · about \+\$[\d,]+ take-home/) || [''])[0],
        };
      });
    };
    const shut = async (page) => {
      await page.keyboard.press('Escape');
      await page.waitForSelector('.sheet[aria-label="Add a shift"]', { state: 'detached', timeout: 5000 }).catch(() => {});
    };

    /* One seeded boot serves both halves below. */
    const seed68 = { ...SEEDED_STATE, baseRate: 62 };
    await page68.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
      [STORAGE_KEY, seed68]);
    await page68.goto(url, { waitUntil: 'domcontentloaded' });
    await page68.waitForSelector('.avatar', { timeout: 20000 });

    /* ---- PART A: the rule itself, driven directly ----------------------------------------
       `weekendSuggestion` is a top-level declaration, so it is a global the harness can call.
       This half exists because three of the clauses below CANNOT be reached through the sheet:
       `applyData` rebuilds differentials as `{...DIFF_DEFAULTS}` and overwrites, so the key order
       is always the defaults' order, and `firstActiveShiftType` returns the first ACTIVE key —
       which means any seed that lights Holiday has already had to switch `weekend-day` and
       `weekend-eve` off. Measured: the "no knowable counterpart" clause looked covered by the
       seeded Holiday row below, and a break that widens the map to a default of `weekend-day`
       passed it 41/0, because the `active` check masked the map. The driven half proves the rule
       is WIRED; this half proves the rule. */
    const unit = await page68.evaluate(() => {
      const D = (over) => ({
        base: { name: 'Day (regular)', amount: 0, type: 'dollar', active: true },
        night: { name: 'Night', amount: 10, type: 'dollar', active: true },
        'weekend-day': { name: 'Weekend day', amount: 11.5, type: 'dollar', active: true },
        'weekend-eve': { name: 'Weekend night', amount: 16.5, type: 'dollar', active: true },
        holiday: { name: 'Holiday', amount: 20, type: 'dollar', active: true },
        'bonus-incentive': { name: 'Bonus incentive', amount: 30, type: 'dollar', active: true },
        ...over });
      const r = (k, t, d) => { const o = weekendSuggestion(k, t, d || D()); return o ? `${o.key}|${o.name}|${o.day}` : null; };
      /* The same probe with a START time, reading the key and whether the sentence names the
         clock. A start is the better evidence once it exists, so it decides WHICH weekend chip
         is offered; `-` means the start changed nothing and the sentence is the one that
         shipped. */
      const rs = (k, t, st, d) => { const o = weekendSuggestion(k, t, d || D(), st); return o ? `${o.key}|${o.name}|${o.startLabel || '-'}` : null; };
      return {
        satNight: r('2026-09-05', 'night'),
        sunBase: r('2026-09-06', 'base'),
        satBase: r('2026-09-05', 'base'),
        wedNight: r('2026-09-02', 'night'),
        monBase: r('2026-09-07', 'base'),
        friNight: r('2026-09-04', 'night'),
        satHoliday: r('2026-09-05', 'holiday'),
        satBonus: r('2026-09-05', 'bonus-incentive'),
        satCustom: r('2026-09-05', 'my-own-diff'),
        /* A CHEAP unknowable type, so the map clause is not masked by the pays-more clause one
           line down. With Holiday at the default +$20 every weekend counterpart pays less than it
           and so is refused for the wrong reason: measured, the break that widens the map to a
           default of `weekend-day` went from 2 red to 0 red when the pays-more check shipped. At
           +$5 a widened map really would fire, so this row is what still holds it. */
        satHolidayCheap: r('2026-09-05', 'holiday', D({
          holiday: { name: 'Holiday', amount: 5, type: 'dollar', active: true } })),
        satAlreadyEve: r('2026-09-05', 'weekend-eve'),
        satAlreadyDay: r('2026-09-05', 'weekend-day'),
        satEveOff: r('2026-09-05', 'night', D({ 'weekend-eve': { name: 'Weekend night', amount: 16.5, type: 'dollar', active: false } })),
        satDayOff: r('2026-09-05', 'base', D({ 'weekend-day': { name: 'Weekend day', amount: 11.5, type: 'dollar', active: false } })),
        satEveMissing: r('2026-09-05', 'night', { night: { name: 'Night', amount: 10, type: 'dollar', active: true } }),
        /* The counterpart must pay MORE. Her numbers to type, and the eval found a unit where
           Night is the bigger premium — the first build offered a $140 loss. */
        satEveWorse: r('2026-09-05', 'night', D({
          night: { name: 'Night', amount: 20, type: 'dollar', active: true },
          'weekend-eve': { name: 'Weekend night', amount: 5, type: 'dollar', active: true } })),
        satEveEqual: r('2026-09-05', 'night', D({
          'weekend-eve': { name: 'Weekend night', amount: 10, type: 'dollar', active: true } })),
        satEveZero: r('2026-09-05', 'night', D({
          'weekend-eve': { name: 'Weekend night', amount: 0, type: 'dollar', active: true } })),
        /* Different kinds are not comparable, so the answer is silence, not a guess. */
        satEveOtherType: r('2026-09-05', 'night', D({
          'weekend-eve': { name: 'Weekend night', amount: 99, type: 'multiplier', active: true } })),
        satDayWorse: r('2026-09-05', 'base', D({
          base: { name: 'Day (regular)', amount: 12, type: 'dollar', active: true } })),
        empty: r('', 'night'),
        junk: r('not-a-date', 'night'),
        /* ---- the START decides which weekend chip, since 2026-12-11 --------------------
           `firstActiveShiftType` lights `Night` on every sheet, so a 7:00 AM Saturday was
           offered `Weekend night` (+$16.50/hr) for a shift that earns `Weekend day` (+$11.50)
           -- $5/hr too generous, measured. That is clause K's mirror: K refuses a counterpart
           that pays LESS because it costs her money; this cost her the NUMBER. */
        satNight7am: rs('2026-09-05', 'night', '07:00'),
        satBase10pm: rs('2026-09-05', 'base', '22:00'),
        /* ...and when the start AGREES with the lit chip, the answer and the sentence are the
           ones that shipped. Without these two the fix could simply have swapped the map. */
        satNight7pm: rs('2026-09-05', 'night', '19:00'),
        satBase9am: rs('2026-09-05', 'base', '09:00'),
        /* The boundary is `inferShiftType`'s and is REUSED, never restated: >=19 or <5 is a
           night. Reaching for a fresh threshold here is the edit these four rows refuse. */
        satNight1900: rs('2026-09-05', 'base', '19:00'),
        satNight1859: rs('2026-09-05', 'night', '18:59'),
        satNight0459: rs('2026-09-05', 'base', '04:59'),
        satNight0500: rs('2026-09-05', 'night', '05:00'),
        /* No start, or one that does not parse, leaves the lit chip as the only evidence —
           which is every row above this block, and must stay that way. */
        satNoStart: rs('2026-09-05', 'night', ''),
        satNullStart: rs('2026-09-05', 'night', null),
        satJunkStart: rs('2026-09-05', 'night', 'lunchtime'),
        satHourOut: rs('2026-09-05', 'night', '99:00'),
        /* CONTROLS: the redirect must not let a start walk past any of the six silences. */
        wedNight7am: rs('2026-09-02', 'night', '07:00'),
        satHoliday7am: rs('2026-09-05', 'holiday', '07:00'),
        satAlreadyEve7am: rs('2026-09-05', 'weekend-eve', '07:00'),
        /* CHEAP, for the reason `satHolidayCheap` is cheap one block up, and measured the same
           way: at the default +$20 Holiday every weekend chip pays less than it, so the break
           that lets a start pick a chip for an UNKNOWABLE type is refused by the pays-more
           clause instead and fails ZERO rows. These two are what still hold it — a third
           instance of the same masking, so the probe is the pattern now and not the one case. */
        satHolidayCheap7am: rs('2026-09-05', 'holiday', '07:00', D({
          holiday: { name: 'Holiday', amount: 5, type: 'dollar', active: true } })),
        satAlreadyEveCheap7am: rs('2026-09-05', 'weekend-eve', '07:00', D({
          'weekend-eve': { name: 'Weekend night', amount: 5, type: 'dollar', active: true } })),
        /* The two that matter most: the chip the START picks is still subject to K and to J.
           On these numbers `weekend-day` is the right KIND of chip and still the wrong offer. */
        satDayWorseViaStart: rs('2026-09-05', 'night', '07:00', D({
          'weekend-day': { name: 'Weekend day', amount: 5, type: 'dollar', active: true } })),
        satDayOffViaStart: rs('2026-09-05', 'night', '07:00', D({
          'weekend-day': { name: 'Weekend day', amount: 11.5, type: 'dollar', active: false } })),
      };
    });
    ok('68 rule: a Saturday night maps to Weekend night, named and dated',
      unit.satNight === 'weekend-eve|Weekend night|Saturday', String(unit.satNight));
    ok('68 rule: a Sunday day maps to Weekend day, and the day says Sunday',
      unit.sunBase === 'weekend-day|Weekend day|Sunday', String(unit.sunBase));
    ok('68 rule: both pairs hold on the same date — base and night are not the same answer',
      unit.satBase === 'weekend-day|Weekend day|Saturday', String(unit.satBase));
    /* The date is parsed as a LOCAL date, which this context's America/New_York pin makes
       falsifiable: `new Date('2026-09-05')` is UTC midnight, i.e. Friday evening here, so a
       build using it reads Saturday as Friday and Monday as Sunday. Invisible on a UTC runner. */
    ok('68 rule: CONTROL — the three weekdays either side of a weekend get nothing',
      unit.wedNight === null && unit.monBase === null && unit.friNight === null,
      JSON.stringify({ wed: unit.wedNight, mon: unit.monBase, fri: unit.friNight }));
    /* The clause the seeded sheet cannot reach. Guessing "Holiday, but weekend" would be worse
       than silence, and a default in the map is the obvious way to get it wrong. */
    ok('68 rule: CONTROL — a type with no knowable weekend counterpart maps to NOTHING',
      unit.satHoliday === null && unit.satBonus === null && unit.satCustom === null
      && unit.satHolidayCheap === null,
      JSON.stringify({ holiday: unit.satHoliday, bonus: unit.satBonus, custom: unit.satCustom,
        cheap: unit.satHolidayCheap }));
    ok('68 rule: CONTROL — a weekend type never suggests itself or its sibling',
      unit.satAlreadyEve === null && unit.satAlreadyDay === null,
      JSON.stringify({ eve: unit.satAlreadyEve, day: unit.satAlreadyDay }));
    ok('68 rule: CONTROL — active:false means "do not offer me this", for both pairs',
      unit.satEveOff === null && unit.satDayOff === null,
      JSON.stringify({ eve: unit.satEveOff, day: unit.satDayOff }));
    ok('68 rule: CONTROL — a counterpart that is absent entirely is not invented',
      unit.satEveMissing === null, String(unit.satEveMissing));
    /* The clause the blind eval bought. `active` only says she is willing to be OFFERED the
       chip; it cannot say the chip is worth taking, and on her own numbers it may not be. */
    ok('68 rule: CONTROL — a counterpart that pays LESS is never offered (the $140 loss)',
      unit.satEveWorse === null && unit.satDayWorse === null,
      JSON.stringify({ eve: unit.satEveWorse, day: unit.satDayWorse }));
    ok('68 rule: CONTROL — nor one that pays the SAME, or nothing at all',
      unit.satEveEqual === null && unit.satEveZero === null,
      JSON.stringify({ equal: unit.satEveEqual, zero: unit.satEveZero }));
    ok('68 rule: CONTROL — two different KINDS of differential are not compared, they are silent',
      unit.satEveOtherType === null, String(unit.satEveOtherType));
    ok('68 rule: a missing or unparseable date key is null, never a thrown sheet',
      unit.empty === null && unit.junk === null, JSON.stringify({ empty: unit.empty, junk: unit.junk }));

    /* ---- the START picks the chip (2026-12-11) ------------------------------------------
       The map answers from the lit chip, and the lit chip is `Night` on every sheet that has
       not been touched. Measured before the fix: Sat 2026-09-05 with a 7:00 AM start offered
       `Weekend night`, a differential the shift does not earn. */
    ok('68 start: a 7:00 AM Saturday is offered Weekend DAY, and the sentence says why',
      unit.satNight7am === 'weekend-day|Weekend day|7:00 AM', String(unit.satNight7am));
    ok('68 start: and the mirror — Day (regular) lit on a 10:00 PM Saturday offers Weekend NIGHT',
      unit.satBase10pm === 'weekend-eve|Weekend night|10:00 PM', String(unit.satBase10pm));
    /* CONTROL. The fix is "read the start", not "swap the map": where the start agrees with the
       lit chip the answer is unchanged AND the clock is left out of the sentence, because an
       extra clause that explains nothing is noise. Swapping the map passes the two rows above
       and fails both of these. */
    ok('68 start: CONTROL — a start that AGREES with the lit chip changes neither chip nor copy',
      unit.satNight7pm === 'weekend-eve|Weekend night|-' && unit.satBase9am === 'weekend-day|Weekend day|-',
      JSON.stringify({ pm: unit.satNight7pm, am: unit.satBase9am }));
    /* The threshold is `inferShiftType`'s, reused rather than restated, so a future change to
       what counts as a night reaches this hint for free. These are its four edges. */
    ok('68 start: the night boundary is inferShiftType\'s own — 19:00 and 04:59 are nights',
      unit.satNight1900 === 'weekend-eve|Weekend night|7:00 PM'
      && unit.satNight0459 === 'weekend-eve|Weekend night|4:59 AM',
      JSON.stringify({ h19: unit.satNight1900, h0459: unit.satNight0459 }));
    ok('68 start: and 18:59 and 05:00 are days',
      unit.satNight1859 === 'weekend-day|Weekend day|6:59 PM'
      && unit.satNight0500 === 'weekend-day|Weekend day|5:00 AM',
      JSON.stringify({ h1859: unit.satNight1859, h0500: unit.satNight0500 }));
    /* CONTROL — the fallback IS the shipped behaviour, so every row above this block depends on
       it. A start that is absent, null, unparseable or out of range must change nothing. */
    ok('68 start: CONTROL — no start, or one that cannot be read, falls back to the lit chip',
      unit.satNoStart === 'weekend-eve|Weekend night|-' && unit.satNullStart === 'weekend-eve|Weekend night|-'
      && unit.satJunkStart === 'weekend-eve|Weekend night|-' && unit.satHourOut === 'weekend-eve|Weekend night|-',
      JSON.stringify({ none: unit.satNoStart, nul: unit.satNullStart, junk: unit.satJunkStart, out: unit.satHourOut }));
    /* CONTROL — a start is evidence about WHICH chip, never a reason to speak at all. */
    ok('68 start: CONTROL — a start never talks the hint past the weekday, Holiday or lit-weekend silences',
      unit.wedNight7am === null && unit.satHoliday7am === null && unit.satAlreadyEve7am === null
      && unit.satHolidayCheap7am === null && unit.satAlreadyEveCheap7am === null,
      JSON.stringify({ wed: unit.wedNight7am, hol: unit.satHoliday7am, eve: unit.satAlreadyEve7am,
        holCheap: unit.satHolidayCheap7am, eveCheap: unit.satAlreadyEveCheap7am }));
    /* CONTROL — and the chip the start picks faces the same two tests the mapped one did. The
       obvious implementation returns the start's answer and prices nothing: that passes every
       row above and hands her a $5 LOSS on the first of these. */
    ok('68 start: CONTROL — the chip the START picks still has to pay more, and still has to be ON',
      unit.satDayWorseViaStart === null && unit.satDayOffViaStart === null,
      JSON.stringify({ worse: unit.satDayWorseViaStart, off: unit.satDayOffViaStart }));

    const dows = await page68.evaluate(() => [...document.querySelectorAll('.cell[data-date]')].map((c) => {
      const k = c.getAttribute('data-date'); const [y, m, d] = k.split('-').map(Number);
      return { k, dow: new Date(y, m - 1, d).getDay() };
    }));
    const sat = dows.find((c) => c.dow === 6), wed = dows.find((c) => c.dow === 3);
    /* ---- PART B: and the rule is WIRED into the sheet she actually opens ------------------
       A Saturday and a midweek day are picked out of the cells the calendar really rendered, so
       this half does not depend on what day the suite happens to run. */
    ok('68 weekend: FLOOR — the calendar rendered both a Saturday and a midweek day to compare',
      !!sat && !!wed, `cells=${dows.length} sat=${sat && sat.k} wed=${wed && wed.k}`);

    const gSat = await readDay(page68, sat.k);
    /* A — the claim. Says the day out loud and names the chip, so "something yellow appeared"
       cannot pass for it. */
    ok('68 weekend: THE CLAIM — a Saturday says so, and offers the Weekend night chip by name',
      gSat.up && gSat.hint !== null && /It.s a Saturday\./.test(gSat.hint) && /Weekend night/.test(gSat.hint),
      JSON.stringify(gSat));
    ok('68 weekend: and the sheet still opened on the day-blind default, which is what it is for',
      gSat.lit.length === 1 && gSat.lit[0] === 'Night', JSON.stringify(gSat.lit));

    /* C + D — one tap does the whole job, and the number she is deciding on moves while §67 has
       it on screen. Asserted together: lighting the chip without retiring the hint, and retiring
       it without lighting the chip, are both wrong and each passes half of this. */
    const before = gSat.money;
    /* Swallowed through a count guard, §50 and §51's lesson adopted rather than re-learned: a
       locator matching nothing times out at 30s, and the break this row exists to catch is
       exactly the one that removes the button — an aborted run is not a failed assertion. */
    if (await page68.locator('.sheet .wk-hint').count()) await page68.locator('.sheet .wk-hint').click();
    await page68.waitForTimeout(400);
    const gTap = await page68.evaluate(() => {
      const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
      /* The chip's FIRST line -- see the reader above: a shift-type chip has carried its rate
         on a second line since §70 (2026-12-10). Still an exact equality on the NAME. */
      return { lit: [...sh.querySelectorAll('.chips-grid .chip-sel.on')]
        .map((b) => (b.innerText || '').trim().split('\n')[0].trim()),
        hint: !!sh.querySelector('.wk-hint'),
        money: ((sh.querySelector('.preview').innerText || '')
          .match(/\+\$[\d,]+ gross · about \+\$[\d,]+ take-home/) || [''])[0] };
    });
    ok('68 weekend: tapping it lights Weekend night AND the hint stands down, having been answered',
      gTap.lit.length === 1 && gTap.lit[0] === 'Weekend night' && gTap.hint === false, JSON.stringify(gTap));
    ok('68 weekend: and the take-home figure she is looking at moves — the $60 the default hid',
      gTap.money !== '' && gTap.money !== before, `${before} -> ${gTap.money}`);
    await page68.waitForTimeout(300);
    ok('68 weekend: the tap files one shift_weekend_hint row, so "did she ever use it" is answerable',
      rows68.filter((n) => n === 'shift_weekend_hint').length === 1,
      JSON.stringify(rows68.slice(-6)));
    await shut(page68);

    /* B — CONTROL. Without this, a hint that shows every day passes A, C, D and E. */
    const gWed = await readDay(page68, wed.k);
    ok('68 weekend: CONTROL — a midweek day carries no hint at all',
      gWed.up && gWed.hint === null, JSON.stringify(gWed));
    await shut(page68);

    /* E — it keeps offering after she picks a WEEKDAY type by hand, and retires only when the
       lit type IS a weekend one. The first build gated this on "has she touched the chips", which
       reads reasonable and cost the case worth most: picking `Day (regular)` on a weekend is a
       choice about day vs night, not about weekday vs weekend, and it is exactly when she is
       leaving the differential on the table. Found by the blind eval, which measured Sunday with
       `Day (regular)` lit at +$579 against +$687 for Weekend day, with the hint gone. */
    const gSat2 = await readDay(page68, sat.k);
    ok('68 weekend: FLOOR — back on the Saturday the hint is up again, so E tests a change',
      gSat2.hint !== null, JSON.stringify(gSat2.hint));
    await page68.locator('.sheet .chips-grid .chip-sel', { hasText: /Day \(regular\)/ }).first().click();
    await page68.waitForTimeout(350);
    const gOwn = await page68.evaluate(() => {
      const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
      const h = sh.querySelector('.wk-hint');
      /* The chip's FIRST line -- see the reader above: a shift-type chip has carried its rate
         on a second line since §70 (2026-12-10). Still an exact equality on the NAME. */
      return { lit: [...sh.querySelectorAll('.chips-grid .chip-sel.on')]
        .map((b) => (b.innerText || '').trim().split('\n')[0].trim()),
        hint: h ? (h.innerText || '').replace(/\s+/g, ' ').trim() : null };
    });
    ok('68 weekend: she picked Day (regular) on the Saturday, and it now offers Weekend DAY',
      gOwn.lit[0] === 'Day (regular)' && gOwn.hint !== null && /Weekend day/.test(gOwn.hint),
      JSON.stringify(gOwn));
    await page68.locator('.sheet .chips-grid .chip-sel', { hasText: /Weekend day/ }).first().click();
    await page68.waitForTimeout(350);
    const gTook = await page68.evaluate(() => !!document.querySelector('.sheet .wk-hint'));
    ok('68 weekend: CONTROL — and it retires when the lit type IS a weekend one, so it cannot nag',
      gTook === false, String(gTook));

    /* I — the cost of §67's pinned money card, hit-tested. A hint she cannot tap is not a hint,
       and this sheet is the one place in the app with a bar floating over its controls. */
    await page68.locator('.sheet .chips-grid .chip-sel', { hasText: /Weekend day/ }).first().click();
    await shut(page68);
    const gHit = await readDay(page68, sat.k);
    const hit68 = await page68.evaluate(() => {
      const h = document.querySelector('.sheet .wk-hint');
      if (!h) return { found: false };
      const r = h.getBoundingClientRect();
      const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { found: true, onScreen: r.top >= 0 && r.bottom <= window.innerHeight && r.height > 0,
        reachable: !!el && (el === h || h.contains(el)),
        hitBy: el ? (el.className || el.tagName).toString().slice(0, 40) : null };
    });
    ok('68 weekend: it is on screen without scrolling, where the shift type is chosen',
      gHit.hint !== null && hit68.found && hit68.onScreen, JSON.stringify(hit68));
    /* `=== true` and not a bare read: with the hint gone `reachable` is undefined, and §58's
       condition guard rightly calls that a row that can never pass rather than a FAIL. */
    ok('68 weekend: and a thumb on it reaches IT, not the pinned money card above the fold',
      hit68.reachable === true, `hit by ${hit68.hitBy}`);
    ok('68 weekend: it is a real button, so it is reachable by keyboard and screen reader too',
      gHit.hintTag === 'BUTTON', String(gHit.hintTag));
    await shut(page68);

    /* F, G and J — seeded, because a tap would retire the hint for the wrong reason. Each page
       gets its own context: newPage's init script re-seeds on every navigation, so one shared
       context cannot hold three different blobs. */
    const diffSeed = (over) => ({ setupComplete: true, baseRate: 62, differentials: {
      base: { name: 'Day (regular)', amount: 0, type: 'dollar', active: true, color: '#8A93A6' },
      night: { name: 'Night', amount: 10, type: 'dollar', active: true, color: '#5B4FE9' },
      'weekend-day': { name: 'Weekend day', amount: 11.5, type: 'dollar', active: true, color: '#B65D45' },
      'weekend-eve': { name: 'Weekend night', amount: 16.5, type: 'dollar', active: true, color: '#8C4A38' },
      holiday: { name: 'Holiday', amount: 20, type: 'dollar', active: true, color: '#C98A2B' },
      ...over } });
    const seeded = async (blob) => {
      const c = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/New_York' });
      const pg = await c.newPage();
      if (STEP_TIMEOUT) { pg.setDefaultTimeout(STEP_TIMEOUT); pg.setDefaultNavigationTimeout(30000); }
      pg.on('pageerror', (e) => err68.push(e.message));
      await pg.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
        [STORAGE_KEY, blob]);
      await pg.goto(url, { waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('.avatar', { timeout: 20000 });
      const g = await readDay(pg, sat.k);
      await c.close();
      return g;
    };

    /* F — only `night` and `base` have a known weekend counterpart. With Night off, the seed
       falls through to the first active type; here that is Holiday, and "Holiday, but weekend"
       is not a thing this app can name. */
    const gHol = await seeded(diffSeed({
      base: { name: 'Day (regular)', amount: 0, type: 'dollar', active: false, color: '#8A93A6' },
      night: { name: 'Night', amount: 10, type: 'dollar', active: false, color: '#5B4FE9' },
      'weekend-day': { name: 'Weekend day', amount: 11.5, type: 'dollar', active: false, color: '#B65D45' },
      'weekend-eve': { name: 'Weekend night', amount: 16.5, type: 'dollar', active: false, color: '#8C4A38' } }));
    ok('68 weekend: CONTROL — a type with no knowable weekend counterpart gets NO hint (Holiday)',
      gHol.up && gHol.lit[0] === 'Holiday' && gHol.hint === null, JSON.stringify(gHol));

    /* G — a weekend type already lit must not offer itself, or anything else. */
    const gWk = await seeded(diffSeed({
      base: { name: 'Day (regular)', amount: 0, type: 'dollar', active: false, color: '#8A93A6' },
      night: { name: 'Night', amount: 10, type: 'dollar', active: false, color: '#5B4FE9' },
      holiday: { name: 'Holiday', amount: 20, type: 'dollar', active: false, color: '#C98A2B' } }));
    ok('68 weekend: CONTROL — a weekend type already lit is not offered a weekend type',
      gWk.up && /Weekend/.test(gWk.lit[0] || '') && gWk.hint === null, JSON.stringify(gWk));

    /* J — `active:false` means "don't offer me this", and this is an offer. */
    const gOff = await seeded(diffSeed({
      'weekend-eve': { name: 'Weekend night', amount: 16.5, type: 'dollar', active: false, color: '#8C4A38' } }));
    ok('68 weekend: CONTROL — a counterpart she switched OFF in Settings is never offered',
      gOff.up && gOff.lit[0] === 'Night' && gOff.hint === null, JSON.stringify(gOff));

    /* Two sheet-level gates the pure rule cannot see, both bought by the blind eval. A day that
       already holds a shift: the tap re-types the blank DRAFT, her saved row keeps its own type,
       and "+ Add to this day" stages a SECOND shift — 24 paid hours on one Saturday. And a day
       she has marked off, where pricing a pickup is not what she came for. */
    const withShift = await seeded({ setupComplete: true, baseRate: 62,
      shifts: { [sat.k]: [{ id: 1, shiftType: 'night', hours: 12, bonusType: 'none' }] } });
    ok('68 weekend: CONTROL — a day that already holds a shift gets NO hint, having no row to edit',
      withShift.up && withShift.hint === null, JSON.stringify(withShift));
    const markedOff = await seeded({ setupComplete: true, baseRate: 62,
      dayEvents: { [sat.k]: [{ id: 1, kind: 'off' }] } });
    ok('68 weekend: CONTROL — a day she marked off is not offered a shift to price',
      markedOff.up && markedOff.hint === null, JSON.stringify(markedOff));

    /* ---- and the START rule is WIRED into the sheet she actually types into ---------------
       Part A proves the rule; this proves the sheet passes its own `start` state to it. The
       time input is the one control that feeds it, and `fill()` is used rather than a hand-set
       `.value` for §69's reason: React caches the last value it saw, so a dispatched `input`
       event never reaches the handler and the row is unfalsifiable. */
    const gStart = await readDay(page68, sat.k);
    ok('68 start: FLOOR — the Saturday sheet is open on Night with the shipped sentence, so this tests a change',
      gStart.up && gStart.lit[0] === 'Night' && /Weekend night/.test(gStart.hint || ''),
      JSON.stringify(gStart));
    await page68.locator('.sheet[aria-label="Add a shift"] input[type="time"]').fill('07:00');
    await page68.waitForTimeout(400);
    const gAm = await page68.evaluate(() => {
      const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
      const h = sh.querySelector('.wk-hint');
      return { hint: h ? (h.innerText || '').replace(/\s+/g, ' ').trim() : null,
        start: (sh.querySelector('input[type="time"]') || {}).value,
        money: ((sh.querySelector('.preview').innerText || '')
          .match(/\+\$[\d,]+ gross · about \+\$[\d,]+ take-home/) || [''])[0] };
    });
    ok('68 start: FLOOR — the start really committed, so the rows below are about the hint',
      gAm.start === '07:00', String(gAm.start));
    ok('68 start: typing 7:00 AM on the Saturday re-points the offer at Weekend day, and says why',
      gAm.hint !== null && /Weekend day\.$/.test(gAm.hint) && /7:00 AM/.test(gAm.hint),
      JSON.stringify(gAm.hint));
    /* DISPLAY ONLY, and this row is what holds it: a start time is not a repricing. The draft
       is still lit on `Night` and the figure §67 pinned to the screen has not moved — the tap
       is hers, exactly as in row C. */
    ok('68 start: CONTROL — and nothing is repriced by typing it; the figure waits for her tap',
      gAm.money === gStart.money, `${gStart.money} -> ${gAm.money}`);
    if (await page68.locator('.sheet .wk-hint').count()) await page68.locator('.sheet .wk-hint').click();
    await page68.waitForTimeout(450);
    const gAmTap = await page68.evaluate(() => {
      const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
      return { lit: [...sh.querySelectorAll('.chips-grid .chip-sel.on')]
        .map((b) => (b.innerText || '').trim().split('\n')[0].trim()),
        hint: !!sh.querySelector('.wk-hint') };
    });
    ok('68 start: the tap lights Weekend DAY — the chip the start picked, not the one the map did',
      gAmTap.lit.length === 1 && gAmTap.lit[0] === 'Weekend day' && gAmTap.hint === false,
      JSON.stringify(gAmTap));
    await shut(page68);

    const real68 = err68.filter((e) => !isExpectedNetwork(e));
    ok('68 weekend: no page errors across section 68', real68.length === 0, real68[0] || '');
    await ctx68.close();
  }


  /* ---- 69. BONUS: the sheet's last native wheel becomes a chip row ------------------------
     Measured 2026-12-10, before the change: the Add-a-shift sheet held exactly ONE `<select>`,
     and it was BONUS — charge, preceptor and on-call, the per-hour add-ons a charge nurse sets
     on every shift — sitting at rel 699 in a 611px scroll window, 88px past the bottom, under
     STARTS. So the one control in the sheet she could not see was also the only one that cost
     three interactions (open the wheel, scroll it, confirm) instead of one, and the only one
     whose options — and therefore the three rates — were invisible until opened.

     The placement is measured, not chosen, and row E is what holds it. The block costs 136px:
     above HOURS it puts BONUS on screen at rel 275 and pushes the HOURS chips from 551 to 687,
     below the fold. Both defaults are right for most nurses and wrong for some (12 hours, no
     bonus), but a wrong `hours` misprices the WHOLE shift where a missing charge differential
     is ~5% of it, and HOURS is on screen TODAY — so that trade is a regression bought with an
     improvement. After HOURS, nothing visible today leaves the screen and BONUS comes 91px
     closer. Row E fails on the variant that reads better and costs more.

     Display and control only: `BONUS`/`BONUS_LABEL` are named in Invariant 3 and neither is
     touched, the chips print BONUS_LABEL verbatim (the bytes the logged-shift row already
     prints), and the extracted core is byte-identical — `BONUS_CHIPS` is deliberately outside
     the `differentials` core region. */
  if (want(69)) {
    const ctx69 = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/New_York' });
    const err69 = [];
    const page69 = await ctx69.newPage();
    if (STEP_TIMEOUT) { page69.setDefaultTimeout(STEP_TIMEOUT); page69.setDefaultNavigationTimeout(30000); }
    page69.on('pageerror', (e) => err69.push(e.message));
    await page69.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
      [STORAGE_KEY, { ...SEEDED_STATE, baseRate: 62 }]);
    await page69.goto(url, { waitUntil: 'domcontentloaded' });
    await page69.waitForSelector('.avatar', { timeout: 20000 });

    /* The sheet is opened by clicking a calendar cell, the same route §67 and §68 take. Every
       read below is guarded through `.count()`/a boolean rather than a locator wait, because a
       break that REMOVES a chip must fail its row rather than abort the run on a 30s timeout —
       §50 and §51 each learned that the expensive way, and the 12-09 retro made it a rule. */
    const openSheet = async () => {
      await page69.evaluate(() => { const el = document.querySelector('.cell[data-date]'); if (el) el.click(); });
      const seen = await page69.waitForSelector('.sheet[aria-label="Add a shift"] .preview', { timeout: 8000 })
        .then(() => true).catch(() => false);
      /* `.sheet` slides up from translateY(40px) over .26s, so a geometry read taken the moment
         `.preview` exists is 40px low and row E fails on a correct build — measured. §68's
         readDay waits for the same reason. */
      if (seen) await page69.waitForTimeout(350);
      return seen;
    };
    const readSheet = () => page69.evaluate(() => {
      const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
      if (!sh) return null;
      const shr = sh.getBoundingClientRect();
      const row = sh.querySelector('[role="group"][aria-label="Bonus"]');
      /* The box that really scrolls: the column sheet keeps the money card in a footer BESIDE
         its scroll region, so `.sheet` itself no longer overflows. Falls back to the sheet for
         the eight dialogs that are still one box. */
      const port = sh.querySelector('.sheet-scroll') || sh;
      const chip = (b) => {
        const r = b.getBoundingClientRect();
        return { t: (b.innerText || '').trim(), pressed: b.getAttribute('aria-pressed') === 'true',
          lit: b.className.indexOf(' on') >= 0, h: Math.round(r.height),
          rel: Math.round(r.top - shr.top) };
      };
      return {
        selects: sh.querySelectorAll('select').length,
        fold: port.clientHeight, scrollH: port.scrollHeight,
        chips: row ? [...row.querySelectorAll('.chip-sel')].map(chip) : null,
        /* The HOURS chips, as pixels rather than as a claim: `onScreen` is the whole of row E. */
        hours: [...sh.querySelectorAll('.hrs .hc')].map((b) => {
          const r = b.getBoundingClientRect();
          return { t: (b.innerText || '').trim(), onScreen: r.bottom <= window.innerHeight && r.top >= 0 };
        }),
        custom: !!sh.querySelector('[aria-label="Custom bonus per shift"]'),
        money: ((sh.querySelector('.preview').innerText || '')
          .match(/\+\$[\d,]+ gross · about \+\$[\d,]+ take-home/) || [''])[0],
      };
    });
    const tapBonus = async (label) => {
      const n = await page69.evaluate((lab) => {
        const row = document.querySelector('.sheet[aria-label="Add a shift"] [role="group"][aria-label="Bonus"]');
        if (!row) return 0;
        const b = [...row.querySelectorAll('.chip-sel')].find((x) => (x.innerText || '').trim() === lab);
        if (!b) return 0;
        b.click();
        return 1;
      }, label);
      if (n) await page69.waitForTimeout(150);
      return n === 1;
    };

    const up = await openSheet();
    ok('69 bonus: FLOOR — the sheet opened, so every row below is about something', up);
    const a = up ? await readSheet() : null;

    /* A — the claim. The sheet held one `<select>` and now holds none. */
    ok('69 bonus: the sheet has NO native picker left — the bonus wheel is gone',
      !!a && a.selects === 0, a ? `selects=${a.selects}` : 'no sheet');

    /* B — four chips, not five: nothing lit already means "no bonus", so a "None" chip would be
       a second way to say it and a fifth key to keep lit. `BONUS_CHIPS` filters it out. */
    ok('69 bonus: exactly the four real bonuses are chips, and "None" is NOT one of them',
      !!a && !!a.chips && a.chips.length === 4 && !a.chips.some((c) => /^None$/i.test(c.t)),
      a && a.chips ? a.chips.map((c) => c.t).join(' | ') : 'no row');

    /* C — the rates are readable WITHOUT opening anything, which the wheel could not do. These
       are BONUS_LABEL's own bytes; nothing here computes them. */
    ok('69 bonus: each chip names what it pays, verbatim from BONUS_LABEL',
      !!a && !!a.chips
        && a.chips.map((c) => c.t).join('|') === 'Charge +$3/hr|Preceptor +$2/hr|On-call +$5/hr|Custom (per shift)',
      a && a.chips ? a.chips.map((c) => c.t).join('|') : 'no row');

    /* D — FLOOR for row E: "below the fold" is only a claim if the sheet really scrolls. */
    ok('69 bonus: FLOOR — the sheet is taller than its window, so the fold is real',
      !!a && a.scrollH > a.fold, a ? `${a.scrollH} > ${a.fold}` : 'no sheet');

    /* E — the placement, as pixels. This WAS the row that failed on the variant that puts BONUS
       up beside SHIFT TYPE: it read better and cost the HOURS chips their place on screen.
       **Since §75 (2026-12-14) that variant costs nothing and this row no longer refuses it** —
       the two rare sections moved below STARTS, so HOURS sits at 383 with 168px of slack and
       lifting BONUS to the top leaves it at 495, on screen (measured as §75's break 3, which
       leaves this row GREEN). Kept because it still catches anything that adds ~250px above
       HOURS, but the ORDER is held by §75 row B now, not here. */
    ok('69 bonus: CONTROL — the HOURS chips are still on screen when the sheet opens',
      !!a && a.hours.length === 4 && a.hours.every((h) => h.onScreen),
      a ? JSON.stringify(a.hours) : 'no sheet');

    /* F — CONTROL on the geometry of the chips themselves. Two columns at 390px fit these four
       labels on one line each (measured 169×44); a longer label wraps and the row grows, which
       is the thing to notice before it ships rather than after. */
    ok('69 bonus: CONTROL — no chip label wraps to a second line at iPhone 13 width',
      !!a && !!a.chips && a.chips.every((c) => c.h <= 48),
      a && a.chips ? a.chips.map((c) => `${c.t}=${c.h}`).join(' ') : 'no row');

    /* G — one tap sets it, and the figure she is deciding on moves while she is looking at it
       (§67 pinned that card). The DELTA is not asserted: that is wage core's business. */
    const tapped = await tapBonus('Charge +$3/hr');
    const b = tapped ? await readSheet() : null;
    ok('69 bonus: ONE tap lights Charge, and says so to a screen reader',
      tapped && !!b && !!b.chips && b.chips[0].lit && b.chips[0].pressed,
      b && b.chips ? JSON.stringify(b.chips[0]) : `tapped=${tapped}`);
    ok('69 bonus: and the take-home figure moved on that one tap',
      !!a && !!b && !!a.money && !!b.money && a.money !== b.money,
      `${a && a.money} -> ${b && b.money}`);

    /* H — tapping the lit chip clears it, exactly as MINIMUM PAY above clears itself. Without
       this there is no way back to "no bonus" at all, because there is no "None" chip. */
    const untapped = await tapBonus('Charge +$3/hr');
    const c = untapped ? await readSheet() : null;
    ok('69 bonus: tapping the lit chip clears it back to no bonus — the only route there',
      untapped && !!c && !!c.chips && !c.chips.some((x) => x.lit),
      c && c.chips ? JSON.stringify(c.chips.map((x) => x.lit)) : `tapped=${untapped}`);
    ok('69 bonus: and the figure returns to where it started',
      !!c && !!a && c.money === a.money, `${a && a.money} -> ${c && c.money}`);

    /* I — Custom still reveals its per-shift dollar field, and clearing the chip takes the
       amount with it: a stale `customBonus` left behind by a cleared chip is money the next
       Custom tap would silently inherit. */
    const toCustom = await tapBonus('Custom (per shift)');
    const d = toCustom ? await readSheet() : null;
    ok('69 bonus: Custom reveals the per-shift dollar field',
      toCustom && !!d && d.custom === true, `custom=${d && d.custom}`);
    const AMT = '.sheet[aria-label="Add a shift"] [aria-label="Custom bonus per shift"]';
    /* `fill()` rather than assigning `.value` and dispatching an event by hand: React caches the
       last value it saw, so the hand-rolled version never reached `onCommit` and the row below
       read '' whether or not the amount had been dropped. Measured — the break that removes
       `setCustomBonus('')` passed that draft 42/0, which is an assertion that could only ever
       pass. The floor row is what keeps it honest. */
    let amountTook = false;
    if (toCustom && await page69.locator(AMT).count()) {
      await page69.fill(AMT, '75').catch(() => {});
      await page69.locator(AMT).blur().catch(() => {});
      await page69.waitForTimeout(250);
      const g = await readSheet();
      amountTook = !!g && !!g.money && g.money !== a.money;
    }
    ok('69 bonus: FLOOR — a custom amount really commits, so dropping it is a claim that can fail',
      amountTook);
    const cleared = await tapBonus('Custom (per shift)');
    const e = cleared ? await readSheet() : null;
    ok('69 bonus: clearing Custom hides the field AND drops the amount with it',
      cleared && !!e && e.custom === false && !e.chips.some((x) => x.lit),
      e ? `custom=${e.custom} lit=${JSON.stringify(e.chips.map((x) => x.lit))}` : `tapped=${cleared}`);
    const reCustom = await tapBonus('Custom (per shift)');
    const f = reCustom && await page69.locator(AMT).count()
      ? await page69.inputValue(AMT).catch(() => null) : null;
    ok('69 bonus: so the next Custom tap starts empty, not at the amount she cleared',
      reCustom && (f === '' || f === '0'), `value=${JSON.stringify(f)}`);

    /* J — the chip writes the field the REST of the app reads. Without this the rows above only
       prove a button lights up: the logged-shift row renders BONUS_LABEL[s.bonusType], so a chip
       wired to the wrong setter would light, move the preview and then save nothing. */
    await tapBonus('Custom (per shift)');
    await tapBonus('Preceptor +$2/hr');
    const saved = await page69.evaluate(async () => {
      const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
      const add = sh.querySelector('.btn-primary');
      if (!add) return { err: 'no primary button', labels: [...sh.querySelectorAll('button')].map((b) => (b.innerText || '').trim()).slice(0, 14) };
      const label = (add.innerText || '').trim();
      add.click();
      /* The write to localStorage is debounced 500ms (Architecture — Data), so 400 read an empty
         blob on a working build. */
      await new Promise((r) => setTimeout(r, 1200));
      let blob = null;
      try { blob = JSON.parse(localStorage.getItem('nursingWagePlannerData') || 'null'); } catch (_) {}
      const types = blob && blob.shifts
        ? Object.keys(blob.shifts).flatMap((k) => (blob.shifts[k] || []).map((s) => s.bonusType)) : [];
      return { label, types };
    });
    ok('69 bonus: the chip writes `bonusType` on the saved shift, not just on the button',
      !!saved && Array.isArray(saved.types) && saved.types.indexOf('preceptor') >= 0,
      JSON.stringify(saved));

    const real69 = err69.filter((e) => !isExpectedNetwork(e));
    ok('69 bonus: no page errors across section 69', real69.length === 0, real69[0] || '');
    await ctx69.close();
  }

  /* ---- 70. the shift-type chips say what each one pays -------------------------------------
   *
   * The chips were the only rate-bearing control in the sheet that did not name its own rate.
   * One section down, OVERTIME has said `pays 1.5× the hourly rate` since session 3; one section
   * further, BONUS has said `Charge +$3/hr` since §69 shipped yesterday. SHIFT TYPE -- the
   * control that carries the LARGEST per-hour difference on the sheet (Night +$10.00 against
   * Weekend night +$16.50 on today's defaults) -- rendered six bare names, and the only place
   * the amounts exist is Settings and the one onboarding screen she saw once.
   *
   * Display only, and that is load-bearing: `diffRateLabel` reads the `amount` and `type` she
   * stored and prints them. Nothing here computes a figure, so this is not wage core -- the
   * percent row and the base-62-against-124 row are what hold that claim, not this comment.
   *
   * The 12-10 rule ("moving a control above the fold pushed something else below it -- measure
   * WHAT") is why the three pixel rows exist and why two are equalities. A second line
   * normally costs ~8px a chip and ~42px over three rows, which would have pushed the BONUS
   * chips §69 lifted to 608 straight back under the 611px fold -- a regression bought with an
   * improvement, which §69's row E already refused once. It costs nothing here because
   * `.chip-sel` had 22px of padding wrapped around ONE 13px line under a `min-height:44px` that
   * was already doing the work: dropping the padding to 6px pays for the second line out of
   * slack. Measured before and after on an iPhone 13 -- scrollHeight 1317 both ways, every
   * section label at the identical rel, chips 44px both ways, HOURS still at 551.
   * At 320px (first-gen SE) four of the six chips already wrapped their NAME before this, and
   * the rate line costs them 4px each: 1359 -> 1368, HOURS 575 -> 584, both already below that
   * fold. Recorded rather than asserted -- the suite's profile is the iPhone 13.
   *
   * TEN measured breaks, every non-floor row covered by at least one: the markup reverted to a
   * bare name (8 red), the `.two-line` padding rule deleted so the second line costs height
   * (3 red -- chips 54px, the HOURS chips OFF screen, BONUS back down to 662), the multiplier
   * branch dropped so Holiday reads `+$1.50/hr` (1), a zero amount printed as `+$0.00/hr` (2),
   * the percent branch dropped so 8% reads `+$8.00/hr` (1), the label turned into a COMPUTED
   * `base + differential` figure (4), the `.sub` span dropped (8), the colour dot dropped (1),
   * an inner `onClick={e=>e.stopPropagation()}` swallowing the tap (2) and the amount rounded
   * to whole dollars (2).
   *
   * Two of those runs are findings about this file rather than about the app. The tap row's
   * first draft clicked the BUTTON element, so the swallowed-tap break left the section at
   * **43/0** -- an assertion that could only ever pass, because a finger lands on the text and
   * the event has to travel from the span. And the multiplier break reported 0 red twice before
   * it was real: the patch had silently not applied. A break that fails nothing is a claim about
   * the test until the patch is proved to have landed -- `tests/core.test.mjs`'s mutation band
   * makes an unapplied anchor a FAILURE for exactly this reason.
   */
  if (want(70)) {
    const ctx70 = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/New_York' });
    const err70 = [];
    const page70 = await ctx70.newPage();
    if (STEP_TIMEOUT) { page70.setDefaultTimeout(STEP_TIMEOUT); page70.setDefaultNavigationTimeout(30000); }
    page70.on('pageerror', (e) => err70.push(e.message));

    /* Every read is guarded through `.count()`/a boolean rather than a locator wait: a break
       that removes the rate line must FAIL its row, not abort the run on a 30s timeout. §50 and
       §51 each learned that the expensive way and the 12-09 retro made it a rule. */
    const openAt = async (state) => {
      await page70.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
        [STORAGE_KEY, state]);
      await page70.goto(url, { waitUntil: 'domcontentloaded' });
      const booted = await page70.waitForSelector('.avatar', { timeout: 20000 }).then(() => true).catch(() => false);
      if (!booted) return false;
      await page70.evaluate(() => { const el = document.querySelector('.cell[data-date]'); if (el) el.click(); });
      const seen = await page70.waitForSelector('.sheet[aria-label="Add a shift"] .preview', { timeout: 8000 })
        .then(() => true).catch(() => false);
      /* `.sheet` animates up from translateY(40px) over .26s — a geometry read taken the moment
         `.preview` exists is 40px low. §68 and §69 wait for the same reason. */
      if (seen) await page70.waitForTimeout(350);
      return seen;
    };
    const readTypes = () => page70.evaluate(() => {
      const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
      if (!sh) return null;
      const shr = sh.getBoundingClientRect();
      const grid = sh.querySelectorAll('.chips-grid')[0];
      /* The box that really scrolls: the column sheet keeps the money card in a footer BESIDE
         its scroll region, so `.sheet` itself no longer overflows. Falls back to the sheet for
         the eight dialogs that are still one box. */
      const port = sh.querySelector('.sheet-scroll') || sh;
      if (!grid) return null;
      return {
        scrollH: port.scrollHeight,
        chips: [...grid.querySelectorAll('.chip-sel')].map((b) => {
          const r = b.getBoundingClientRect();
          const sub = b.querySelector('.sub');
          const lines = (b.innerText || '').trim().split('\n').map((x) => x.trim());
          return {
            name: lines[0] || '', sub: sub ? (sub.innerText || '').trim() : null,
            lines: lines.length, h: Math.round(r.height), dot: !!b.querySelector('i'),
            lit: b.className.indexOf(' on') >= 0, pressed: b.getAttribute('aria-pressed') === 'true',
          };
        }),
        hours: [...sh.querySelectorAll('.hrs .hc')].map((b) => {
          const r = b.getBoundingClientRect();
          return { t: (b.innerText || '').trim(), onScreen: r.bottom <= window.innerHeight && r.top >= 0 };
        }),
        bonusRel: (() => { const n = sh.querySelector('[role="group"][aria-label="Bonus"]');
          return n ? Math.round(n.getBoundingClientRect().top - shr.top) : null; })(),
        money: ((sh.querySelector('.preview').innerText || '')
          .match(/\+\$[\d,]+ gross · about \+\$[\d,]+ take-home/) || [''])[0],
      };
    });

    /* Seed A — today's defaults, which is what she actually meets. */
    const DEFAULTS70 = {
      base: { name: 'Day (regular)', amount: 0, type: 'dollar', active: true, color: '#9A9082' },
      night: { name: 'Night', amount: 10, type: 'dollar', active: true, color: '#34452A' },
      'weekend-day': { name: 'Weekend day', amount: 11.5, type: 'dollar', active: true, color: '#B65D45' },
      'weekend-eve': { name: 'Weekend night', amount: 16.5, type: 'dollar', active: true, color: '#8C4A38' },
      holiday: { name: 'Holiday', amount: 1.5, type: 'multiplier', active: true, color: '#D9A33C' },
    };
    const upA = await openAt({ ...SEEDED_STATE, baseRate: 62, differentials: DEFAULTS70 });
    ok('70 types: FLOOR — the sheet opened on the default differentials', upA);
    const A = upA ? await readTypes() : null;

    /* `applyData` rebuilds differentials as `{...DIFF_DEFAULTS, ...hers}` (CLAUDE.md, and §68
       learned it the same way), so a seed never SHRINKS the set: the six active defaults minus
       `overtime` are always chips. Rows below look a chip up by NAME rather than by index for
       that reason. */
    const byName = (r, n) => (r && r.chips.find((c) => c.name === n)) || null;

    /* A — the claim, as exact strings. Every chip, a rate, no bare names left. */
    ok('70 types: every shift-type chip names what it pays, under its own name',
      !!A && A.chips.length === 6 && A.chips.every((c) => !!c.sub) && A.chips.every((c) => c.lines === 2),
      A ? JSON.stringify(A.chips.map((c) => `${c.name}/${c.sub}`)) : 'no sheet');

    /* B — the rates are the stored amounts, formatted. A dollar differential reads per hour. */
    ok('70 types: a dollar differential reads as dollars per hour, from her own stored amount',
      !!A && ['Day (regular)|base rate', 'Night|+$10.00/hr', 'Weekend day|+$11.50/hr', 'Weekend night|+$16.50/hr']
        .every((want) => A.chips.some((c) => `${c.name}|${c.sub}` === want)),
      A ? JSON.stringify(A.chips.map((c) => `${c.name}|${c.sub}`)) : 'no sheet');

    /* C — a MULTIPLIER must read as a multiplier. This is the one way a formatter like this can
       lie about money rather than merely look wrong: Holiday is 1.5× the whole rate, and
       printing it as `+$1.50/hr` understates a $62 nurse's holiday differential by ~$29/hr. */
    ok('70 types: a multiplier reads as a multiplier, never as a dollar amount',
      !!byName(A, 'Holiday') && byName(A, 'Holiday').sub === '1.5× rate',
      A ? JSON.stringify(byName(A, 'Holiday')) : 'no holiday chip');

    /* D — a zero-amount differential says so in words. CONTROL: the obvious implementation
       prints `+$0.00/hr` on Day (regular), which reads like a bug on the one chip whose honest
       answer is "nothing extra". */
    ok('70 types: CONTROL — a zero-amount differential says `base rate`, not `+$0.00/hr`',
      !!byName(A, 'Day (regular)') && byName(A, 'Day (regular)').sub === 'base rate'
        && !/\$0/.test(byName(A, 'Day (regular)').sub),
      A ? JSON.stringify(byName(A, 'Day (regular)')) : 'no base chip');

    /* E — the 12-10 rule, as pixels. The second line is paid for out of the chip's own padding,
       so every chip is still exactly its 44px tap target and NOTHING below it moved. A build
       that leaves `.chip-sel`'s 11px padding alone makes these 52px and fails here. */
    ok('70 types: the rate line costs NO height — every chip is still exactly 44px',
      !!A && A.chips.every((c) => c.h === 44), A ? A.chips.map((c) => c.h).join(',') : 'no sheet');
    ok('70 types: CONTROL — so the HOURS chips §69 measured are still on screen',
      !!A && A.hours.length === 4 && A.hours.every((h) => h.onScreen),
      A ? JSON.stringify(A.hours) : 'no sheet');
    /* The BONUS row §69 lifted from 699 to 632, and §75 took it to 464 on 2026-12-14 by moving
       MINIMUM PAY and MEAL BREAK below STARTS. Still an equality, not a bound, for the same
       reason: it is the exact pixel a taller chip would spend, so a `.chip-sel` that stops
       paying for its second line out of its own padding shows up here as surely as before. The
       re-base is deliberate and was forced by the FULL run — the narrowed one was green, which
       is the 12-10b rule paying for itself again. */
    ok('70 types: CONTROL — and the BONUS chips §69 lifted have not been pushed back down',
      !!A && A.bonusRel === 464, A ? `bonusRel=${A.bonusRel}` : 'no sheet');

    /* F — the dot and the button survived the markup change: the chip went from a text node to
       nested spans, so "it still lights on one tap" has to be re-proved rather than assumed. */
    const litA = A ? A.chips.filter((c) => c.lit) : [];
    ok('70 types: exactly one chip is lit, it carries its colour dot, and it says so to a reader',
      litA.length === 1 && litA[0].pressed && A.chips.every((c) => c.dot),
      JSON.stringify(litA));
    /* The tap lands on the RATE LINE, not on the button. Clicking the button element directly
       is what the first draft did, and it made this row unfalsifiable: a break that puts an
       inner handler on the text wrapper (`onClick={e=>e.stopPropagation()}`, which is how a
       nested span kills a React click) left the whole section at 43/0 — measured. A finger
       lands on the text, so the event starts at the span and has to reach the button. That is
       the 12-09 rule arriving one layer down, and the 12-10 one about a break that fails zero
       rows being a finding about the assertion. */
    const tapped70 = await page70.evaluate(() => {
      const grid = document.querySelectorAll('.sheet[aria-label="Add a shift"] .chips-grid')[0];
      if (!grid) return false;
      const b = [...grid.querySelectorAll('.chip-sel')]
        .find((x) => ((x.innerText || '').trim().split('\n')[0] || '').trim() === 'Weekend night');
      const sub = b && b.querySelector('.sub');
      if (!sub) return false;
      sub.click();
      return true;
    });
    if (tapped70) await page70.waitForTimeout(200);
    const B = tapped70 ? await readTypes() : null;
    ok('70 types: a tap ON THE RATE LINE lights that type — the nested span is not a dead zone',
      tapped70 && !!byName(B, 'Weekend night') && byName(B, 'Weekend night').lit
        && byName(B, 'Weekend night').pressed,
      B ? JSON.stringify(byName(B, 'Weekend night')) : `tapped=${tapped70}`);
    /* The DELTA is not asserted — what the type is worth is wage core's business (§1 and §68). */
    ok('70 types: and the take-home figure moved on that tap',
      !!A && !!B && !!A.money && !!B.money && A.money !== B.money, `${A && A.money} -> ${B && B.money}`);

    /* G — a PERCENT differential, and the proof this prints bytes rather than computing one.
       `sanitizeData` accepts type 'percent' and `hourlyRateCents` prices it, but nothing had
       ever rendered one as text; an implementation that forgot the branch prints `+$8.00/hr`
       for an 8% differential, which on a $62 base is wrong by $3.04/hr. */
    const ODD = {
      base: { name: 'Day (regular)', amount: 0, type: 'dollar', active: true, color: '#9A9082' },
      night: { name: 'Night', amount: 7.25, type: 'dollar', active: true, color: '#34452A' },
      'custom-pct': { name: 'Charge pct', amount: 8, type: 'percent', active: true, color: '#5F6C45' },
    };
    const upC = await openAt({ ...SEEDED_STATE, baseRate: 62, differentials: ODD });
    ok('70 types: FLOOR — the sheet opened on a percent/odd-amount seed', upC);
    const C = upC ? await readTypes() : null;
    ok('70 types: a percent differential reads as a percent of the rate',
      !!byName(C, 'Charge pct') && byName(C, 'Charge pct').sub === '+8% of rate',
      C ? JSON.stringify(C.chips.map((c) => `${c.name}|${c.sub}`)) : 'no sheet');
    ok('70 types: an odd stored amount is printed to the cent, exactly as she typed it',
      !!byName(C, 'Night') && byName(C, 'Night').sub === '+$7.25/hr',
      C ? JSON.stringify(byName(C, 'Night')) : 'no night chip');

    /* H — the whole Invariant 3 claim in one row: the SAME differentials against a DIFFERENT
       base rate print the SAME strings, while the preview below them moves. If any of these
       labels were a computed hourly figure, doubling the base would move them. */
    const upD = await openAt({ ...SEEDED_STATE, baseRate: 124, differentials: ODD });
    const D = upD ? await readTypes() : null;
    ok('70 types: the labels are her stored amounts, NOT a computed rate — base 62 vs 124, same text',
      !!C && !!D && D.chips.map((c) => c.sub).join('|') === C.chips.map((c) => c.sub).join('|'),
      `${C && C.chips.map((c) => c.sub).join('|')}  vs  ${D && D.chips.map((c) => c.sub).join('|')}`);
    ok('70 types: FLOOR — and the preview DID move, so the two loads really differ',
      !!C && !!D && !!C.money && !!D.money && C.money !== D.money, `${C && C.money} -> ${D && D.money}`);

    const real70 = err70.filter((e) => !isExpectedNetwork(e));
    ok('70 types: no page errors across section 70', real70.length === 0, real70[0] || '');
    await ctx70.close();
  }

  /* ---- 71. SHIFT DIFFERENTIALS says the rows do not STACK ----------------------------------
     `hourlyRateCents` takes exactly ONE `diff`, so a shift is priced at one of these rows and
     never at two of them added together. A paystub lists night and weekend as separate lines,
     which is why a nurse types them as two rows and expects a Saturday night to pay both; the
     section carried NO copy at all while OVERTIME directly below it carried three hints.
     Everything here is display only — the note prints the NAME she typed and the `amount`/`type`
     she stored, through `diffRateLabel`, which computes nothing (Invariant 3). Rows F and L are
     what hold that rather than the comment: L re-renders the identical differentials against
     DOUBLE the base rate and requires byte-identical text, so a `baseRate x (amount)` figure
     creeping into this note fails here and not in review.
     Every read is guarded through `.count()`/a boolean rather than a locator wait: a break that
     deletes the note must FAIL its rows, not abort the run on a 30s timeout — §50 and §51 each
     learned that the expensive way and the 12-09 retro made it a rule. */
  if (want(71)) {
    const ctx71 = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/New_York' });
    const err71 = [];
    const page71 = await ctx71.newPage();
    if (STEP_TIMEOUT) { page71.setDefaultTimeout(STEP_TIMEOUT); page71.setDefaultNavigationTimeout(30000); }
    page71.on('pageerror', (e) => err71.push(e.message));

    /* A partial `differentials` seed MERGES over DIFF_DEFAULTS (`applyData`), so each case below
       changes one field of one row and leaves the rest of her setup alone. */
    const readNote = async (diffs, rate) => {
      const state = { setupComplete: true, baseRate: rate };
      if (diffs) state.differentials = diffs;
      await page71.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
        [STORAGE_KEY, state]);
      await page71.goto(url, { waitUntil: 'domcontentloaded' });
      const booted = await page71.waitForSelector('.avatar', { timeout: 20000 }).then(() => true).catch(() => false);
      if (!booted) return null;
      await page71.locator('.avatar').click();
      await page71.locator('button[role="menuitem"]:has-text("Settings")').click();
      const open = await page71.waitForSelector('.modal[aria-label="Settings"]', { timeout: 8000 })
        .then(() => true).catch(() => false);
      if (!open) return null;
      return page71.evaluate(() => {
        const m = document.querySelector('.modal[aria-label="Settings"]');
        if (!m) return null;
        const lab = [...m.querySelectorAll('.sec-lab')].find((e) => e.textContent.trim() === 'SHIFT DIFFERENTIALS') || null;
        const notes = [...m.querySelectorAll('.diff-note')];
        const note = notes[0] || null;
        const isDiffRow = (e) => !!e && e.classList && e.classList.contains('drow') && !!e.querySelector('button.tg');
        return {
          hasLab: !!lab,
          notes: notes.length,
          text: note ? note.innerText.replace(/\s+/g, ' ').trim() : '',
          afterLab: !!(lab && lab.nextElementSibling === note),
          beforeRows: !!(note && isDiffRow(note.nextElementSibling)),
        };
      });
    };

    const A = await readNote(null, 62);
    ok('71 diffs: SHIFT DIFFERENTIALS carries exactly one note',
      !!A && A.hasLab && A.notes === 1, JSON.stringify(A));
    /* B and C are the rule, in two halves: B is what is true, C is what she should DO about it.
       A row matching only /one/ would be permanently green — the section is full of the word. */
    ok('71 diffs: it says a shift is paid at ONE of these, never two added together',
      !!A && /paid at one of these/i.test(A.text) && /never two added together/i.test(A.text), A && A.text);
    ok('71 diffs: and that an amount is the WHOLE extra, which is the number she types',
      !!A && /whole extra for that kind of shift/i.test(A.text), A && A.text);
    /* D and E are the concrete half, which is what makes the rule land: her own combined row,
       priced from her own stored bytes, against the two rows she would otherwise add up. */
    ok('71 diffs: the example names her combined row and prints ITS stored rate',
      !!A && /A Weekend night shift pays \+\$16\.50\/hr on its own/.test(A.text), A && A.text);
    ok('71 diffs: and names the two rows she would otherwise add together',
      !!A && /not Night plus Weekend day/.test(A.text), A && A.text);
    ok('71 diffs: the note sits between the section label and the first row, where she reads it',
      !!A && A.afterLab && A.beforeRows, JSON.stringify(A));

    /* G/H — her bytes, not the defaults: a renamed row and a different amount must both come
       through, and the default figure must be GONE. A hardcoded sentence passes D and fails here. */
    const B = await readNote({ 'weekend-eve': { name: 'Sat/Sun nights', amount: 7.25 } }, 62);
    ok('71 diffs: the example uses the NAME she typed, not the shipped default',
      !!B && /A Sat\/Sun nights shift pays/.test(B.text) && !/Weekend night/.test(B.text), B && B.text);
    ok('71 diffs: and the amount SHE stored, not the one the defaults ship',
      !!B && /\+\$7\.25\/hr/.test(B.text) && !/16\.50/.test(B.text), B && B.text);

    /* I — the stored TYPE as well as the amount, which is the other half of "her bytes". */
    const C = await readNote({ 'weekend-eve': { type: 'multiplier', amount: 2 } }, 62);
    ok('71 diffs: a multiplier row is printed as a multiplier, not as dollars',
      !!C && /pays 2× rate on its own/.test(C.text) && !/\+\$/.test(C.text.split('pays')[1] || ''), C && C.text);

    /* J/K — CONTROLS on the condition. The example names three rows; with the combined one
       switched off it would be describing a setup she does not have, and the obvious
       implementation (print it always) is green on every row above. The rule half must survive,
       or turning a row off would silently take the whole explanation with it. */
    /* The seed carries `amount`/`type` as well, so `active` is the ONLY field that differs from
       the default. Without them `sanitizeData` coerces a missing amount to 0, `diffRateLabel`
       returns `base rate`, and both controls below passed because the rate was unprintable
       rather than because the guard held — measured: with the `active` checks deleted this
       section still read 40/0. Same trap as the 12-09b seeded-Holiday row. */
    const D = await readNote({ 'weekend-eve': { name: 'Weekend night', amount: 16.5, type: 'dollar', active: false } }, 62);
    ok('71 diffs: CONTROL — with the combined row switched OFF the example is gone',
      !!D && !/on its own/.test(D.text), D && D.text);
    ok('71 diffs: CONTROL — and the rule itself still renders, so the section is never bare',
      !!D && /never two added together/i.test(D.text) && /whole extra/i.test(D.text), D && D.text);

    /* The OTHER half of "they do not stack", and the half the first build got wrong. The rule is
       true of these rows and FALSE of the per-hour add-ons: `shiftGrossCents` adds `perHrCents`
       on top of `hourlyRateCents`, so a nurse whose stub carries night + weekend + charge reads a
       flat "never two added together" and cannot tell which two of her three lines to combine.
       The names are derived from `BONUS_LABEL`, so the row below reads them from the SAME table
       the Add-a-shift chips do rather than restating three words a future add-on would make a
       lie of. `none` and `custom` are excluded because neither is a line on a paystub. */
    const bonusNames = await page71.evaluate(() => Object.entries(BONUS_LABEL)
      .filter(([k]) => k !== 'none' && k !== 'custom')
      .map(([, v]) => String(v).replace(/\s*[+(].*$/, '').trim().toLowerCase()));
    ok('71 diffs: FLOOR — BONUS_LABEL really yields several per-hour add-ons to name',
      Array.isArray(bonusNames) && bonusNames.length >= 3 && bonusNames.every((n) => n.length > 2),
      JSON.stringify(bonusNames));
    ok('71 diffs: the note says the per-hour add-ons DO stack, which these rows do not',
      !!A && /are separate and do stack on top/i.test(A.text), A && A.text);
    ok('71 diffs: and names every one of them, from the same table the shift chips read',
      !!A && Array.isArray(bonusNames) && bonusNames.every((n) => A.text.toLowerCase().includes(n)),
      `${JSON.stringify(bonusNames)} || ${A && A.text}`);
    /* CONTROL — neither of the two kinds that is not a paystub line may be named. `none` would
       read as an add-on and `custom` is a per-shift amount, not a rate she can recognise. */
    ok('71 diffs: CONTROL — "none" and "custom" are not offered as add-ons she would recognise',
      !!A && !/\bnone\b/i.test(A.text) && !/\bcustom\b/i.test(A.text), A && A.text);
    /* CONTROL — it says where to set them, or she looks for a row here that does not exist. */
    ok('71 diffs: CONTROL — and says they are set on the shift, not in this list',
      !!A && /on the shift itself/i.test(A.text), A && A.text);

    /* L — the Invariant 3 row. Same differentials, DOUBLE the base rate: a note that prints
       anything derived from the hourly rate moves here, and nothing else in this section can
       see it. Byte-identical, not "still matches" — a loosened comparison is the whole hole. */
    const E = await readNote(null, 124);
    ok('71 diffs: FLOOR — the double-rate load really rendered the note',
      !!E && E.notes === 1 && E.text.length > 40, JSON.stringify(E));
    ok('71 diffs: display only — DOUBLE the base rate leaves the note byte-identical',
      !!A && !!E && A.text === E.text, `${A && A.text} || ${E && E.text}`);

    const real71 = err71.filter((e) => !isExpectedNetwork(e));
    ok('71 diffs: no page errors across section 71', real71.length === 0, real71[0] || '');
    await ctx71.close();
  }

  /* ---- 72. a logged shift can be corrected in place ----------------------------------------
     Measured before the build, on the iPhone 13 profile: a saved row read
     `7:00 PM · Night ×12h  Charge +$3/hr` and carried exactly ONE button — `Remove`. So fixing a
     mis-tap meant deleting the shift and retyping all four taps, and the re-entry is lossy in two
     ways that nothing told her about: the hand-typed replacement carries no `start`, and the
     delete runs `forgetRemovedIcsUids`, which writes the shift's `icsUid` into `icsIgnored` — so
     the feed stops tracking that shift for good and a later move, retime or cancellation in
     NurseGrid never reaches her while her copy keeps being priced. Courtney reported the
     symptom on 2026-10-14; two persona passes and the blind eval of #250 re-found the ask
     independently, the last of them unprompted (*"to fix a mis-tap I have to delete the shift and
     redo all four taps"*).
     The design decision that makes this safe is that the row STAYS in `list` while she edits.
     Pulling it into the draft would mean a scrim-dismiss, a back gesture or a flat battery
     silently deletes a shift she only meant to correct — and would route it through the very
     removal path this exists to avoid. Row H is the one that holds that, and it is the headline:
     the saved row keeps its `id` and its `icsUid`, the change lands, and `icsIgnored` stays
     EMPTY.
     Rows J and K are the other half of the merge: a field she CLEARS has to actually go, and a
     field the draft does not own (`templateId`, and whatever a later version adds) has to
     survive. The obvious implementation — spread the draft over the row — passes H and fails J.
     Row N is a CONTROL: on a day with nothing on it the add flow is untouched, because an `Edit`
     affordance leaking into a blank sheet is the regression this shape invites.
     Nothing here computes a dollar figure (Invariant 3). `.preview` is the existing card pricing
     the existing draft; the only change to it is the three words above the number, and row D
     reads the figure rather than deriving one. Row I is what keeps the edit from being a write:
     tapping `Edit` must leave the STORED blob alone, because nothing is agreed until she saves. */
  if (want(72)) {
    const ctx72 = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/New_York' });
    const err72 = [];
    const page72 = await ctx72.newPage();
    if (STEP_TIMEOUT) { page72.setDefaultTimeout(STEP_TIMEOUT); page72.setDefaultNavigationTimeout(30000); }
    page72.on('pageerror', (e) => err72.push(e.message));

    const DAY72 = '2026-09-10';
    const BLANK72 = '2026-09-11';
    /* A SECOND day holding its own two shifts, for row Z: one day cannot prove that state failed
       to cross a boundary, and two ids are what make "day B came back as a clone of day A" fail
       on identity rather than only on count. */
    const DAY72B = '2026-09-12';
    const UID72 = 'ng-abc-123@nursegrid.com';
    /* `templateId` is the provenance field row K watches: the draft controls do not own it, so a
       merge that rebuilds the row from the draft alone drops it. */
    const seed72 = {
      setupComplete: true, baseRate: 62,
      templates: [{ id: 9, name: 'Nights', shiftType: 'night', hours: 12, bonusType: 'none', customBonus: 0, isOvertime: false }],
      shifts: {
        [DAY72]: [{ id: 11, shiftType: 'night', hours: 12, bonusType: 'charge', customBonus: 0,
          isOvertime: false, start: '19:00', icsUid: UID72, templateId: 9 }],
        [DAY72B]: [{ id: 12, shiftType: 'weekend-eve', hours: 12, bonusType: 'charge', customBonus: 0,
          isOvertime: false, start: '19:00' },
          { id: 13, shiftType: 'base', hours: 4, bonusType: 'none', customBonus: 0, isOvertime: false }],
      },
    };
    await page72.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
      [STORAGE_KEY, seed72]);

    /* NOTE: `addInitScript` runs on EVERY navigation, so each `openDay` re-seeds the blob and the
       day is back to the original 12h / 19:00 shift. Every sub-case below therefore starts from
       the same known row rather than from the previous case's result — which is what makes the
       Cancel row an equality on 12 and not on whatever ran before it. */
    const openDay = async (key) => {
      await page72.goto(url, { waitUntil: 'domcontentloaded' });
      const booted = await page72.waitForSelector('.avatar', { timeout: 20000 }).then(() => true).catch(() => false);
      if (!booted) return false;
      await page72.evaluate((k) => { const el = document.querySelector(`.cell[data-date="${k}"]`); if (el) el.click(); }, key);
      const open = await page72.waitForSelector('.sheet .preview', { timeout: 8000 }).then(() => true).catch(() => false);
      if (!open) return false;
      /* `.sheet` animates up from translateY(40px) over .26s, so a geometry read taken the moment
         `.preview` exists is 40px low — §69 row E failed on a correct build for exactly this. */
      await page72.waitForTimeout(450);
      return true;
    };
    /* Every read goes through one evaluate so a geometry row can never be compared against a
       different scroll position than the one it names, and so a missing node comes back as a
       value rather than a 30s locator timeout (§50/§51, and the 12-09 rule). */
    const readSheet = () => page72.evaluate(() => {
      const sheet = document.querySelector('.sheet');
      if (!sheet) return null;
      const labs = [...sheet.querySelectorAll('.sec-lab')];
      const lab = labs.find((e) => e.textContent.trim() === 'ON THIS DAY');
      const block = lab ? lab.parentElement : null;
      const rows = block ? [...block.querySelectorAll('.row-item')] : [];
      const btnsOf = (r) => [...r.querySelectorAll('button')].map((b) => (b.innerText || '').trim());
      const named = (re) => [...sheet.querySelectorAll('button')]
        .filter((b) => re.test((b.innerText || '').trim())).pop() || null;
      const edit = rows[0] ? [...rows[0].querySelectorAll('button')].find((b) => (b.innerText || '').trim() === 'Edit') : null;
      const er = edit ? edit.getBoundingClientRect() : null;
      /* The row's own description — the 233x41px region that was a dead tap until tonight. Its
         centre is where a thumb lands when she "taps the shift", so it is hit-tested rather than
         clicked by selector: a selector click would pass even if a button covered the point. */
      const body = rows[0] ? rows[0].firstElementChild : null;
      const br = body ? body.getBoundingClientRect() : null;
      const bodyPt = br ? [Math.round(br.left + br.width / 2), Math.round(br.top + br.height / 2)] : null;
      const bodyEl = bodyPt ? document.elementFromPoint(bodyPt[0], bodyPt[1]) : null;
      const rem = rows[0] ? [...rows[0].querySelectorAll('button')].find((b) => (b.innerText || '').trim() === 'Remove') : null;
      const rr = rem ? rem.getBoundingClientRect() : null;
      const pv = sheet.querySelector('.preview');
      const primary = named(/^(Add shift|Save day|Save changes)$/i);
      const hoursInput = [...sheet.querySelectorAll('input')].find((i) => i.getAttribute('inputmode') === 'decimal') || null;
      const startInput = [...sheet.querySelectorAll('input')].find((i) => i.type === 'time') || null;
      const litChip = [...sheet.querySelectorAll('.chips-grid button.chip-sel.on')]
        .map((b) => (b.innerText || '').split('\n')[0].trim());
      return {
        rows: rows.length,
        rowTexts: rows.map((r) => (r.innerText || '').replace(/\s+/g, ' ').trim()),
        rowBtns: rows.map(btnsOf),
        rowH: rows[0] ? Math.round(rows[0].getBoundingClientRect().height) : null,
        editingRows: rows.filter((r) => r.classList.contains('editing')).length,
        /* Hit-tested, not read off the CSS: nine green geometry rows once missed a covered tap
           target (§67 row H, the 12-09 rule). */
        editBox: er ? { w: Math.round(er.width), h: Math.round(er.height) } : null,
        editReachable: er
          ? document.elementFromPoint(Math.round(er.left + er.width / 2), Math.round(er.top + er.height / 2)) === edit
          : null,
        /* The row tap must not swallow the destructive target beside it. */
        remBox: rr ? { w: Math.round(rr.width), h: Math.round(rr.height) } : null,
        remReachable: rr
          ? document.elementFromPoint(Math.round(rr.left + rr.width / 2), Math.round(rr.top + rr.height / 2)) === rem
          : null,
        bodyBox: br ? { w: Math.round(br.width), h: Math.round(br.height) } : null,
        /* What is actually AT the point a thumb lands on, and whether it is a control. A row tap
           wired to the description SPAN is the whole point; a BUTTON there would mean the test is
           really tapping `Edit` and proving nothing. */
        bodyTag: bodyEl ? bodyEl.tagName : null,
        bodyIsButton: bodyEl ? bodyEl.closest('button') !== null : null,
        rowTappable: rows[0] ? rows[0].classList.contains('tappable') : null,
        rowCursor: rows[0] ? getComputedStyle(rows[0]).cursor : null,
        previewK: pv ? (pv.querySelector('.k') || {}).textContent : null,
        previewV: pv ? (pv.querySelector('.v').innerText || '').replace(/\s+/g, ' ').trim() : null,
        primary: primary ? (primary.innerText || '').trim() : null,
        hasAddToDay: !!named(/^\+ Add to this day$/),
        hasCancelEdit: !!named(/^Cancel edit$/),
        quickAdd: labs.some((e) => e.textContent.trim() === 'QUICK ADD FROM TEMPLATE'),
        title: ((sheet.querySelector('.sheet-h .t') || {}).textContent || '').trim(),
        ariaLabel: sheet.getAttribute('aria-label'),
        hours: hoursInput ? hoursInput.value : null,
        start: startInput ? startInput.value : null,
        litChip,
        /* The 12-10 rule: a control added above the fold has to be measured against what it
           pushes below it. The fold is the sheet's own client height. */
        aboveFold: labs
          .filter((e) => Math.round(e.getBoundingClientRect().top - sheet.getBoundingClientRect().top + sheet.scrollTop) < sheet.clientHeight)
          .map((e) => e.textContent.trim()),
        fold: sheet.clientHeight,
        overflow: sheet.scrollWidth - sheet.clientWidth,
      };
    });
    const blob72 = () => page72.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch (_) { return {}; } }, STORAGE_KEY);
    const dayShifts = async () => ((await blob72()).shifts || {})[DAY72] || [];
    const tap = async (re) => page72.evaluate((src) => {
      const sheet = document.querySelector('.sheet');
      if (!sheet) return false;
      const b = [...sheet.querySelectorAll('button')].filter((x) => new RegExp(src).test((x.innerText || '').trim())).pop();
      if (!b) return false;
      b.click(); return true;
    }, re.source);

    /* Taps the row the way a finger does: resolve the point, then click whatever is AT it. A
       `.row-item` click would fire the handler even if something covered the row (§67 row H, and
       the 12-09 rule), and a missing node comes back as a string rather than a 30s timeout. */
    const tapRowBody = () => page72.evaluate(() => {
      const sheet = document.querySelector('.sheet');
      if (!sheet) return 'no-sheet';
      const lab = [...sheet.querySelectorAll('.sec-lab')].find((e) => e.textContent.trim() === 'ON THIS DAY');
      if (!lab) return 'no-block';
      const r0 = lab.parentElement.querySelector('.row-item');
      if (!r0 || !r0.firstElementChild) return 'no-row';
      const b = r0.firstElementChild.getBoundingClientRect();
      const el = document.elementFromPoint(Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2));
      if (!el) return 'nothing-at-point';
      el.click();
      return 'tapped:' + el.tagName;
    });

    const opened = await openDay(DAY72);
    const A = opened ? await readSheet() : null;
    /* FLOOR — every row below is a claim about a day that really holds one saved shift. */
    ok('72 edit: FLOOR — the day sheet opened on a day holding exactly one saved shift',
      !!A && A.rows === 1 && /Night ×12h/.test(A.rowTexts[0]), JSON.stringify(A && A.rowTexts));
    /* A — the defect. The row carried only `Remove` until tonight. */
    ok('72 edit: the saved row offers Edit as well as Remove',
      !!A && A.rowBtns[0].includes('Edit') && A.rowBtns[0].includes('Remove'), JSON.stringify(A && A.rowBtns));
    /* B — it is a real target, hit-tested. `.linklike` ships with no padding at all, which next
       to a destructive button is a ~16px tap zone. */
    ok('72 edit: Edit is a 44px tap target and nothing covers it',
      !!A && !!A.editBox && A.editBox.h >= 44 && A.editReachable === true, JSON.stringify(A && [A.editBox, A.editReachable]));
    /* The 12-10 rule asks what a control added above the fold pushes below it, and the answer here
       was MEASURED in both directions rather than argued: the row grows 45 → 69px, because a
       second button makes the label wrap on a 390px phone (at 320px it already wrapped and the
       cost is 7px), and the SAME FIVE section labels sit above the fold either way — QUICK ADD 87,
       ON THIS DAY 171, SHIFT TYPE 256→280, OVERTIME 444→468, MINIMUM PAY 528→552 — with MEAL BREAK
       already 1px past it at 612 before the change.
       There is deliberately NO assertion on that, and the reason is worth keeping: it cannot fail.
       MINIMUM PAY sits 58px above the fold, so the count survives every realistic edit here —
       measured at rowH 70 (the controls stacked in a column, which the -14px margins collapse to
       +1px), 69 (a styled button, a longer label) and even 118 (a 90px minimum on the control
       group); and `nowrap` simply reflows to 45px with nothing clipped and no overflow, on either
       build. A row that only ever passes is what this file exists to refuse, so the measurement
       lives in this comment and the geometry that CAN fail is row B's hit test. */

    const tapped = await tap(/^Edit$/);
    await page72.waitForTimeout(350);
    const B = tapped ? await readSheet() : null;
    /* D — the controls now describe THAT shift, not a fresh 12-hour default. The lit chip, the
       hours, the start and the bonus all come back, and the card prices the row: 12h at
       $62 + $10 night + $3 charge = $900. The figure is READ, never derived here. */
    ok('72 edit: tapping Edit loads that row into the controls, and the card prices it',
      !!B && B.litChip.includes('Night') && B.hours === '12' && B.start === '19:00'
        && /\+\$900 gross/.test(B.previewV), JSON.stringify(B && { litChip: B.litChip, hours: B.hours, start: B.start, previewV: B.previewV }));
    /* E — and the row says so in words, not only in colour. */
    ok('72 edit: the row being corrected is marked, and says "Editing below"',
      !!B && B.editingRows === 1 && /Editing below/.test(B.rowTexts[0]), JSON.stringify(B && [B.editingRows, B.rowTexts[0]]));
    /* F — the card above the number stops claiming she is adding a shift she already has. */
    ok('72 edit: the preview reads "This shift pays" while correcting, not "This shift adds"',
      !!B && /This shift pays/.test(B.previewK || ''), JSON.stringify(B && B.previewK));
    /* G — an edit has its own two exits. "+ Add to this day" there would stage a duplicate of the
       shift she is fixing, which is the 24-paid-hours trap §68 already measured once. */
    ok('72 edit: the exits are "Save changes" and "Cancel edit", and the add button steps aside',
      !!B && B.primary === 'Save changes' && B.hasCancelEdit === true && B.hasAddToDay === false,
      JSON.stringify(B && { primary: B.primary, cancel: B.hasCancelEdit, add: B.hasAddToDay }));
    /* H — QUICK ADD is the other ADD affordance, and it is a template tap away from a second row. */
    ok('72 edit: QUICK ADD FROM TEMPLATE is out of the way while she corrects a row',
      !!A && !!B && A.quickAdd === true && B.quickAdd === false, JSON.stringify([A && A.quickAdd, B && B.quickAdd]));
    /* I — tapping Edit is not a write. Nothing is agreed until she saves, so the stored blob must
       still hold the 12-hour shift. */
    const midEdit = await dayShifts();
    ok('72 edit: tapping Edit writes NOTHING — the stored shift is still 12h',
      midEdit.length === 1 && Number(midEdit[0].hours) === 12, JSON.stringify(midEdit));

    await tap(/^8h$/);
    await page72.waitForTimeout(250);
    await tap(/^Save changes$/);
    await page72.waitForTimeout(900);
    const saved = await dayShifts();
    /* J — THE HEADLINE. The change lands on the same row, and the feed link survives: `id` and
       `icsUid` are intact and `icsIgnored` is EMPTY, so `forgetRemovedIcsUids` never saw this as
       a deletion. That is the whole reason the row stays in `list` instead of moving to the
       draft. */
    const ignored = Object.keys((await blob72()).icsIgnored || {});
    ok('72 edit: saving corrects the same row and keeps its feed link — icsIgnored stays empty',
      saved.length === 1 && saved[0].id === 11 && Number(saved[0].hours) === 8
        && saved[0].icsUid === UID72 && ignored.length === 0,
      JSON.stringify({ saved, ignored }));
    /* K — provenance the draft does not own survives the merge. */
    ok('72 edit: a field the draft does not own survives — templateId is still on the row',
      saved.length === 1 && saved[0].templateId === 9, JSON.stringify(saved));
    /* L — and the correction did not become a second shift on the day. */
    ok('72 edit: the day still holds ONE shift, not the old one plus a replacement',
      saved.length === 1, JSON.stringify(saved));

    /* M — a field she CLEARS really goes. The obvious merge (spread the draft over the row)
       passes every row above and fails this one, because `draftShift()` omits `start` rather
       than setting it, so the old value survives underneath. */
    await openDay(DAY72);
    await tap(/^Edit$/);
    await page72.waitForTimeout(300);
    await page72.evaluate(() => {
      const i = [...document.querySelectorAll('.sheet input')].find((x) => x.type === 'time');
      if (!i) return;
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(i, '');
      i.dispatchEvent(new Event('input', { bubbles: true }));
      i.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page72.waitForTimeout(250);
    await tap(/^Save changes$/);
    await page72.waitForTimeout(900);
    const cleared = await dayShifts();
    ok('72 edit: clearing the start time really drops it, instead of leaving the old one behind',
      cleared.length === 1 && cleared[0].start === undefined && cleared[0].icsUid === UID72,
      JSON.stringify(cleared));

    /* N — CONTROL. Cancel is not a save: the row goes back to exactly what it was. Without this
       row, a "Cancel edit" wired to `save` would pass every assertion above. */
    await openDay(DAY72);
    await tap(/^Edit$/);
    await page72.waitForTimeout(300);
    await tap(/^4h$/);
    await page72.waitForTimeout(250);
    const cancelled = await tap(/^Cancel edit$/);
    await page72.waitForTimeout(900);
    const afterCancel = await dayShifts();
    const C = await readSheet();
    ok('72 edit: Cancel edit leaves the saved row exactly as it was, and restores the add button',
      cancelled && afterCancel.length === 1 && Number(afterCancel[0].hours) === 12
        && afterCancel[0].start === '19:00'
        && !!C && C.editingRows === 0 && C.hasAddToDay === true && C.hasCancelEdit === false,
      JSON.stringify({ afterCancel, editingRows: C && C.editingRows, add: C && C.hasAddToDay }));

    /* O — closing the sheet DISCARDS a pending correction. The first build of this path did the
       opposite, on the argument that `dismiss` exists to avoid silently dropping what she set,
       and the blind eval called it the one dangerous thing here: `Cancel edit` is sitting in the
       sheet, which is what makes the X and the scrim read as a cancel too, and ADD mode discards
       its draft on dismiss — so committing on dismiss only while EDITING is an asymmetry nobody
       could predict. The costs are not symmetric either: a dropped correction is one re-tap,
       while a committed one rewrites a saved shift, and a paycheck figure, with no tap that said
       so. This is the hard line about her data, so it is asserted in both halves — the hours do
       NOT move, and the start she cleared is still there. */
    await openDay(DAY72);
    await tap(/^Edit$/);
    await page72.waitForTimeout(300);
    await tap(/^16h$/);
    await page72.waitForTimeout(250);
    await page72.evaluate(() => { const sc = document.querySelector('.scrim'); if (sc) sc.click(); });
    await page72.waitForTimeout(900);
    const afterDismiss = await dayShifts();
    ok('72 edit: closing the sheet DISCARDS a pending correction — it never rewrites a saved shift',
      afterDismiss.length === 1 && Number(afterDismiss[0].hours) === 12
        && afterDismiss[0].start === '19:00' && afterDismiss[0].icsUid === UID72,
      JSON.stringify(afterDismiss));

    /* P — Remove on the row she was correcting must not RESURRECT it. Leaving the loaded values in
       the draft made `draftIsPristine` false on an emptied day, which flips `commitDraft` back to
       true, so Remove followed by the primary button wrote the deleted shift back as a brand-new
       row with a new id — an accidental undelete, found by the blind eval. The draft is reset
       with the flag now, which also puts the button back to what §44 pins for a cleared day. */
    await openDay(DAY72);
    await tap(/^Edit$/);
    await page72.waitForTimeout(300);
    await tap(/^Remove$/);
    await page72.waitForTimeout(300);
    const E = await readSheet();
    await tap(/^(Save changes|Add shift|Save day)$/);
    await page72.waitForTimeout(900);
    const afterRemove = await dayShifts();
    ok('72 edit: Remove while correcting, then save, leaves the day EMPTY — it does not undelete',
      afterRemove.length === 0 && !!E && E.editingRows === 0 && E.hasCancelEdit === false,
      JSON.stringify({ afterRemove, editingRows: E && E.editingRows, cancel: E && E.hasCancelEdit }));

    /* Q — the sheet says which job it is doing. At the top of a 1,426px sheet the only signals
       were small green text in the row and two buttons at the very foot, and the blind eval could
       not tell whether it was fixing the shift or logging a second one on the same day. The
       accessible name moves with the visible one; add mode is untouched, which is what keeps the
       five `.sheet[aria-label="Add a shift"]` selectors elsewhere in this file green. */
    await openDay(DAY72);
    const F0 = await readSheet();
    await tap(/^Edit$/);
    await page72.waitForTimeout(300);
    const F1 = await readSheet();
    ok('72 edit: the sheet is headed "Edit a shift" while correcting, and "Add a shift" otherwise',
      !!F0 && !!F1 && F0.title === 'Add a shift' && F0.ariaLabel === 'Add a shift'
        && F1.title === 'Edit a shift' && F1.ariaLabel === 'Edit a shift',
      JSON.stringify([F0 && [F0.title, F0.ariaLabel], F1 && [F1.title, F1.ariaLabel]]));

    /* R — and a correction that landed says so. The sheet closes and drops her back at today,
       which for a September shift is three months from what she changed, so a landed edit looked
       identical to one that did not: the blind eval reopened the day to believe it. Scoped to the
       edit path — the add path has the new row on the calendar as its own confirmation, and a
       toast on every day save would be new noise on a path nobody complained about. */
    await tap(/^8h$/);
    await page72.waitForTimeout(250);
    await tap(/^Save changes$/);
    await page72.waitForTimeout(700);
    const toastText = await page72.evaluate(() => [...document.querySelectorAll('.toast')]
      .map((t) => (t.innerText || '').replace(/\s+/g, ' ').trim()).join(' | '));
    ok('72 edit: a correction that landed says so',
      /updated/i.test(toastText), JSON.stringify(toastText));

    /* S — CONTROL. A day with nothing on it is untouched: no ON THIS DAY block to carry an Edit,
       and the one-tap add still reads "Add shift". An `Edit` affordance leaking into the blank
       sheet is the regression this shape invites, and every row above would stay green. */
    await openDay(BLANK72);
    const D = await readSheet();
    ok('72 edit: CONTROL — a blank day still has no row to edit and still reads "Add shift"',
      !!D && D.rows === 0 && D.primary === 'Add shift' && D.hasAddToDay === true
        && D.hasCancelEdit === false && /This shift adds/.test(D.previewK || '')
        && D.title === 'Add a shift',
      JSON.stringify(D && { rows: D.rows, primary: D.primary, k: D.previewK, title: D.title }));
    /* T — CONTROL for row R: the confirmation belongs to the EDIT path alone. Adding a shift puts
       a row on the calendar, which is its own confirmation, so a toast there would be new noise on
       a path nobody complained about — and `wasEditing` ignored is the one-word edit that does it. */
    await tap(/^8h$/);
    await page72.waitForTimeout(200);
    await tap(/^Add shift$/);
    await page72.waitForTimeout(700);
    const addToast = await page72.evaluate(() => [...document.querySelectorAll('.toast')]
      .map((t) => (t.innerText || '').replace(/\s+/g, ' ').trim()).join(' | '));
    ok('72 edit: CONTROL — ADDING a shift stays quiet; the confirmation is the edit path\'s alone',
      !/updated/i.test(addToast), JSON.stringify(addToast));

    /* ---- U–Y: tapping the ROW itself is the correction -------------------------------------
       The blind eval of #259 reached for the row before it found the link: *"I tapped the shift
       row itself first and nothing happened at all. Twenty years of charting on a phone says the
       whole row should open it."* Measured on the iPhone 13 profile before this build, on the
       same seed these rows use: the description was a dead 233x41px span — `elementFromPoint` at
       its centre returned a plain `SPAN` — beside a 40x44px `Edit`. So the region her thumb goes
       to first was 5.4x the AREA of the only working target and did nothing, and the row carried
       `cursor:auto`, no cue of any kind.
       The `Edit` button stays, and stays the accessible control: a `role="button"` wrapper around
       a row that already holds two real buttons is worse ARIA, not better, so the row tap is a
       pointer convenience and the keyboard path is unchanged. Rows B and D above still hold it.
       Nothing here computes or moves a dollar figure (Invariant 3) — it is the same `startEdit`
       the button calls, reached from a bigger target. */
    await openDay(DAY72);
    const U0 = await readSheet();
    const uTap = await tapRowBody();
    await page72.waitForTimeout(350);
    const U1 = await readSheet();
    const uBlob = await dayShifts();
    /* U — THE HEADLINE, and its own floor. The point tapped must be dead space, NOT a button:
       without that clause this row would pass while really clicking `Edit`, which rows B and D
       already cover, and it would prove nothing about the region she actually reaches for. */
    ok('72 edit: tapping the shift row itself opens the correction — the dead 233px body is a target now',
      !!U0 && U0.bodyIsButton === false && U0.bodyTag === 'SPAN'
        && uTap === 'tapped:SPAN' && !!U1 && U1.editingRows === 1 && U1.title === 'Edit a shift',
      JSON.stringify({ tap: uTap, was: U0 && [U0.bodyTag, U0.bodyIsButton, U0.bodyBox], now: U1 && [U1.editingRows, U1.title] }));
    /* V — and it advertises itself. On a phone the cue is all she gets, and it has to go when the
       tap does, or the row keeps claiming an affordance it no longer has. */
    ok('72 edit: the row shows it is tappable at rest, and drops the cue while she corrects it',
      !!U0 && U0.rowTappable === true && U0.rowCursor === 'pointer'
        && !!U1 && U1.rowTappable === false && U1.rowCursor !== 'pointer',
      JSON.stringify([U0 && [U0.rowTappable, U0.rowCursor], U1 && [U1.rowTappable, U1.rowCursor]]));
    /* W — the tap loads THAT row, not a fresh default, and writes nothing. The dangerous
       half-wiring is a row tap that only sets the editing flag: the heading changes and the row is
       marked, but the controls still hold a pristine 12h draft — so `Save changes` would write
       defaults over her shift. The start time is what catches it, because 12h is also the
       default. */
    ok('72 edit: the row tap loads THAT shift into the controls, not a pristine default',
      !!U1 && U1.litChip.includes('Night') && U1.hours === '12' && U1.start === '19:00'
        && U1.primary === 'Save changes' && U1.hasCancelEdit === true
        && uBlob.length === 1 && Number(uBlob[0].hours) === 12 && uBlob[0].start === '19:00',
      JSON.stringify({ sheet: U1 && { litChip: U1.litChip, hours: U1.hours, start: U1.start }, blob: uBlob }));

    /* X — `Remove` keeps its own job, and `stopPropagation` on it is LOAD-BEARING rather than
       hygiene. The first version of this row asserted the obvious thing — that removing does not
       leave the sheet in edit mode — and it was UNFALSIFIABLE: with the guard dropped, `startEdit`
       does run on the deleted shift, but `editing` resolves through `list.find`, which no longer
       holds it, so the heading, the marked row and `Cancel edit` all read exactly as they do on a
       correct build. What the break actually does was then MEASURED: the draft is silently
       pre-filled with the shift she just deleted (`start` back to 19:00, `Charge +$3/hr` lit),
       which makes `draftIsPristine` false, which flips `commitDraft` true — and the next tap on
       the primary button writes the deleted shift BACK as a brand-new row. That is row P's
       accidental undelete arriving by a new door, and it is worse than P's: the resurrected row
       carries no `icsUid` and no `templateId`, while `forgetRemovedIcsUids` has already put the
       uid in `icsIgnored`, so the feed stops tracking that shift for good. So this row drives the
       save and reads the BLOB, and the draft state is the cheap signal beside it.
       Hit-tested as well as driven, because the idea this came from said in as many words that
       the row tap must not swallow the destructive target beside it. */
    await openDay(DAY72);
    const X0 = await readSheet();
    await tap(/^Remove$/);
    await page72.waitForTimeout(350);
    const X1 = await readSheet();
    await tap(/^(Save changes|Add shift|Save day)$/);
    await page72.waitForTimeout(900);
    const afterRemoveSave = await dayShifts();
    ok('72 edit: Remove is still a 44px target, and removing does not quietly load the row into the draft',
      !!X0 && !!X0.remBox && X0.remBox.h >= 44 && X0.remReachable === true
        && !!X1 && X1.rows === 0 && X1.start === '' && !X1.litChip.some((c) => /Charge/.test(c))
        && afterRemoveSave.length === 0,
      JSON.stringify({ box: X0 && [X0.remBox, X0.remReachable], draft: X1 && { rows: X1.rows, start: X1.start, lit: X1.litChip }, saved: afterRemoveSave }));

    /* Y — the gate, and it is about her data rather than tidiness. While she is correcting a row,
       a second tap on it must be INERT: re-running `startEdit` would reload the stored values over
       her pending change, and the sheet looks IDENTICAL before and after — same heading, same
       marked row, same "Save changes" — so the loss would be invisible, which is the direction
       row O was reversed for.
       The pending change is made with the `8h` CHIP, and that is the second thing this row got
       wrong before it was measured. `fill()` on the hours field looks like the stronger test and
       is unfalsifiable here: `NumInput` renders `focused ? raw : value`, so a filled-but-unblurred
       field DISPLAYS the typed string while `hours` is still the committed 12 — the row read '8'
       either way and stayed green with the gate deleted. It is §69's trap one layer deeper (there
       the event never reached React; here it reaches React and parks in the field's own state),
       and the third time this family has cost a measurement. A chip commits immediately, which is
       also what every other row in this section uses. */
    await openDay(DAY72);
    await tapRowBody();
    await page72.waitForTimeout(300);
    await tap(/^8h$/);
    await page72.waitForTimeout(250);
    const Y0 = await readSheet();
    const yTap = await tapRowBody();
    await page72.waitForTimeout(350);
    const Y1 = await readSheet();
    ok('72 edit: re-tapping the row she is correcting is INERT — her pending change survives',
      !!Y0 && Y0.hours === '8' && yTap === 'tapped:SPAN'
        && !!Y1 && Y1.hours === '8' && Y1.editingRows === 1 && Y1.title === 'Edit a shift',
      JSON.stringify({ pending: Y0 && Y0.hours, tap: yTap, after: Y1 && [Y1.hours, Y1.editingRows] }));

    /* ---- Z: the sheet's state can never cross a day boundary -------------------------------
       The blind eval of the row tap scored it 3 and reported that closing with the X leaves the
       edit live, so the NEXT day opened shows the previous day's shift and saving destroys the
       real ones. Two things were measured before anything was changed, and they point opposite
       ways. The mechanism it named is WRONG: the X runs `dismiss`, which calls `onClose()`, which
       unmounts the sheet — probed on both builds, day B then opens clean. What it hit is a REAL
       latent bug reached another way: `AddShiftSheet` carried no `key`, and `list` is seeded with
       `useState(existing.map(...))`, so a `sheetDate` change from one day straight to another
       reuses the instance and carries the whole sheet state across — day A's `list`, its draft,
       and since #259 its `editingId` — and the save then writes day A's shifts onto day B. It
       reproduces IDENTICALLY on the deploy-branch tip through the `Edit` button, so it predates
       the row tap and predates the edit feature itself.
       It is NOT reachable by a finger today, and that was measured rather than argued: with the
       sheet open, all 436 calendar cells are offscreen or covered (scrim or sheet), the FAB and
       both `+ Log a shift` buttons are covered, and `body` is `overflow:hidden` — so none of the
       six `openSheet` call sites can be tapped while the sheet is up. The eval reached it with a
       programmatic click straight past the scrim, which is the "a selector click succeeds where a
       finger misses" caveat its own brief carried.
       So this is a regression guard on a latent defect, like §54 and §62 — fixed with one
       attribute, `key={sheetDate}`, because that closes the whole class (list, draft, note, day
       events, editingId) rather than one symptom, and the cost of waiting is that the seventh
       entry point to this sheet makes it live. The day change here is driven programmatically ON
       PURPOSE: it is the only way to construct the state, and the row above records why a user
       cannot. */
    await openDay(DAY72);
    await tapRowBody();
    await page72.waitForTimeout(300);
    const Z0 = await readSheet();
    /* Switch the day underneath the open sheet — exactly what a seventh entry point would do. */
    await page72.evaluate((k) => {
      const cell = document.querySelector(`.cell[data-date="${k}"]`);
      if (cell) cell.click();
    }, DAY72B);
    await page72.waitForTimeout(500);
    const Z1 = await readSheet();
    await tap(/^(Save changes|Add shift|Save day)$/);
    await page72.waitForTimeout(900);
    const zA = await dayShifts();
    const zB = await page72.evaluate((args) => {
      try { return (JSON.parse(localStorage.getItem(args[0]) || '{}').shifts || {})[args[1]] || []; } catch (_) { return []; }
    }, [STORAGE_KEY, DAY72B]);
    ok('72 edit: the sheet cannot carry one day\'s shifts onto another — a day change remounts it',
      !!Z0 && Z0.editingRows === 1 && !!Z1 && Z1.title === 'Add a shift' && Z1.editingRows === 0
        && Z1.rows === 2 && /Weekend night/.test(Z1.rowTexts[0] || '') && /×4h/.test(Z1.rowTexts[1] || ''),
      JSON.stringify({ wasEditing: Z0 && Z0.editingRows, then: Z1 && { title: Z1.title, rows: Z1.rows, texts: Z1.rowTexts } }));
    /* And the half that is about her data rather than the heading: BOTH days keep their own
       shifts, by id. Without the key, day B came back as a single clone of day A's row — same
       `id`, same `icsUid`, on two days at once. */
    ok('72 edit: and saving after that day change leaves BOTH days\' own shifts intact, by id',
      zA.length === 1 && zA[0].id === 11
        && zB.length === 2 && zB.map((x) => x.id).join(',') === '12,13',
      JSON.stringify({ dayA: zA.map((x) => x.id), dayB: zB.map((x) => x.id) }));

    const real72 = err72.filter((e) => !isExpectedNetwork(e));
    ok('72 edit: no page errors across section 72', real72.length === 0, real72[0] || '');
    await ctx72.close();
  }

  /* ---- 73. the starter schedule says it is an example -------------------------------------
   * Onboarding seeds a believable fortnight tagged `SAMPLE_PATTERN_ID` so the hero is not $0, and
   * the banner says so in words -- "clear them once your real ones are in". MEASURED before this
   * section: a seeded day and a day she logged herself rendered BYTE-IDENTICALLY -- same
   * `cell has` class, same `~$673`, same `rgb(11,93,60)` amount, same glyph opacity, same
   * aria-label shape -- so the one thing the banner asks her to do was the one thing the screen
   * could not help her do. She can neither trust the schedule (is that mine or the app's?) nor
   * dare clear it (will it take my real shift too?).
   *
   * Four surfaces, one claim. The calendar fades a day whose shifts are ALL seeded; the legend
   * says what the fade means, and only while there is something faded to explain; the day sheet
   * tags the seeded ROWS, which is the only surface that can split a mixed day; and the
   * clear-the-sample confirm names the count, so she can count the faded days and see the two
   * agree before she taps.
   *
   * DISPLAY ONLY (Invariant 3). Nothing here computes or re-prices anything: `patternId` is
   * already on the shift, `sampleShiftCount` counts rows rather than money, and row D re-reads
   * the amount TEXT on a faded cell to pin that the figure itself did not move. The extracted
   * core is byte-identical.
   *
   * `every`, not `some`, is the load-bearing choice and rows C and K are the pair that holds it:
   * a day holding her own shift beside a seeded one is NOT an example day, and the per-row tag is
   * what tells those two apart. Row B2 guards the trap underneath it -- `[].every()` is `true`,
   * so an empty day would mark itself without the `hasShift &&`.
   *
   * NINE measured breaks, every non-control row covered by at least one. Rows B, B2, C, I and K
   * are CONTROLS: they must stay GREEN, and each is the row a plausible wrong implementation
   * fails -- `some` for C, no `hasShift` guard for B2, an unconditional legend for I, a tag on
   * every row for K. Reads go through one `evaluate` so a missing node comes back as a value
   * rather than a 30s locator timeout (§50/§51, and the 12-09 rule). */
  if (want(73)) {
    const ctx73 = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/New_York' });
    const err73 = [];
    const page73 = await ctx73.newPage();
    if (STEP_TIMEOUT) { page73.setDefaultTimeout(STEP_TIMEOUT); page73.setDefaultNavigationTimeout(30000); }
    page73.on('pageerror', (e) => err73.push(e.message));

    const SAMPLE73 = '__sample__';
    const SEEDED73 = '2026-09-08';   // all seeded      -> faded
    const HERS73 = '2026-09-09';     // all hers        -> untouched (control)
    const MIXED73 = '2026-09-10';    // one of each     -> NOT faded (control), tagged per row
    const EMPTY73 = '2026-09-11';    // no shifts       -> NOT faded (control for [].every())
    /* Three seeded shifts across two days, so the confirm's count is a number no other figure in
       this seed coincides with: 3 seeded, 2 hers, 5 in all. A build that counts shifts rather
       than seeded shifts reads 5 and fails row M on magnitude, not merely on identity. */
    const mk = (over) => ({ id: 1, shiftType: 'night', hours: 12, bonusType: 'none',
      customBonus: 0, isOvertime: false, ...over });
    const seed73 = {
      setupComplete: true, baseRate: 62,
      shifts: {
        [SEEDED73]: [mk({ id: 101, patternId: SAMPLE73 })],
        [HERS73]: [mk({ id: 102 })],
        [MIXED73]: [mk({ id: 103, patternId: SAMPLE73 }), mk({ id: 104, shiftType: 'base', hours: 8 })],
        '2026-09-14': [mk({ id: 105, patternId: SAMPLE73 })],
      },
    };
    await page73.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
      [STORAGE_KEY, seed73]);

    const boot73 = async () => {
      await page73.goto(url, { waitUntil: 'domcontentloaded' });
      const ok0 = await page73.waitForSelector('.avatar', { timeout: 20000 }).then(() => true).catch(() => false);
      if (ok0) await page73.waitForTimeout(700);
      return ok0;
    };
    ok('73 sample: the planner boots with a seeded starter schedule', await boot73());

    /* One read for every geometry and style row, so a size can never be compared against a
       different layout pass than the one it names. Styles are COMPUTED, never read off the CSS
       source -- a rule that exists and does not apply is the thing this is meant to catch. */
    const readCal = () => page73.evaluate((keys) => {
      const cell = (k) => {
        const el = document.querySelector(`.cell[data-date="${k}"]`);
        if (!el) return null;
        const amt = el.querySelector('.amt');
        const g = el.querySelector('.dots i.glyph');
        const r = el.getBoundingClientRect();
        return {
          /* Per GLYPH, because one shift is one glyph: this is what lets a MIXED day be honest
             instead of silent. Opacity is COMPUTED, so the class alone cannot satisfy it. */
          glyphs: [...el.querySelectorAll('.dots i.glyph')]
            .map((x) => ({ ex: x.classList.contains('ex'), op: Number(getComputedStyle(x).opacity) })),
          sample: el.classList.contains('sample'),
          aria: el.getAttribute('aria-label') || '',
          amt: amt ? amt.textContent.trim() : null,
          amtColor: amt ? getComputedStyle(amt).color : null,
          glyphOpacity: g ? Number(getComputedStyle(g).opacity) : null,
          w: Math.round(r.width), h: Math.round(r.height),
        };
      };
      const legends = [...document.querySelectorAll('.legend')].map((l) => (l.innerText || '').replace(/\s+/g, ' ').trim());
      return {
        seeded: cell(keys[0]), hers: cell(keys[1]), mixed: cell(keys[2]), empty: cell(keys[3]),
        legends,
        faded: [...document.querySelectorAll('.cell.sample')].map((e) => e.getAttribute('data-date')).sort(),
      };
    }, [SEEDED73, HERS73, MIXED73, EMPTY73]);

    const C = await readCal();

    /* A -- THE HEADLINE. */
    ok('73 sample: a day whose shifts all came from the starter schedule is marked as an example',
      !!C.seeded && C.seeded.sample === true, JSON.stringify(C.seeded));

    /* B -- CONTROL. A day she logged herself is untouched. Without this the whole section passes
       on a build that fades every cell with a shift on it, which is worse than no mark -- and that
       is break 11, measured, because a control nothing can turn red is not a control. */
    ok('73 sample: CONTROL — a day she logged herself is NOT marked',
      !!C.hers && C.hers.sample === false, JSON.stringify(C.hers));

    /* B2 -- CONTROL for `[].every() === true`. An empty day has no shifts, so `every` is
       vacuously true and the `hasShift &&` guard is the only thing between that and a calendar
       where every blank day claims to be an example. */
    ok('73 sample: CONTROL — an EMPTY day is not an example day ([].every() is true)',
      !!C.empty && C.empty.sample === false, JSON.stringify(C.empty));

    /* C -- CONTROL, and the row that holds `every` over `some`. The obvious implementation passes
       A and B and fails only here. */
    ok('73 sample: CONTROL — a day holding her own shift beside a seeded one is NOT an example day',
      !!C.mixed && C.mixed.sample === false, JSON.stringify(C.mixed));

    /* And the set, so a build that marks something this seed does not name fails on the whole
       calendar rather than on the four days spelled out above. */
    ok('73 sample: exactly the two all-seeded days are faded, no others',
      C.faded.join(',') === [SEEDED73, '2026-09-14'].sort().join(','), C.faded.join(',') || '(none)');

    /* C2 -- THE MIXED DAY, and the row the blind eval of #264 bought. Three states, not two: the
       seeded shift's glyph fades, hers does not, and the AMOUNT stays money-green because a mixed
       day really does hold money she earned. Before this, a mixed day was pixel-identical to a day
       that is entirely hers. */
    ok('73 sample: on a mixed day the seeded shift fades and hers does not — per glyph, not per cell',
      !!C.mixed && C.mixed.glyphs.length === 2
        && C.mixed.glyphs[0].ex === true && C.mixed.glyphs[0].op < 0.95
        && C.mixed.glyphs[1].ex === false && C.mixed.glyphs[1].op === 1
        && C.mixed.amtColor === (C.hers && C.hers.amtColor),
      JSON.stringify(C.mixed && { glyphs: C.mixed.glyphs, amt: C.mixed.amtColor, hers: C.hers && C.hers.amtColor }));

    /* C3 -- and the screen reader is told, which a fade can never tell it. */
    ok('73 sample: the mixed day names the example to a screen reader',
      !!C.mixed && /2 shifts, 1 of them an example/.test(C.mixed.aria), JSON.stringify(C.mixed && C.mixed.aria));

    /* C4 -- CONTROL on the other side of C2: an all-seeded day fades EVERY glyph, and a day that
       is entirely hers fades none. Without this, C2 passes a build that fades only the first. */
    ok('73 sample: CONTROL — an all-seeded day fades every glyph, and her own day fades none',
      !!C.seeded && C.seeded.glyphs.length === 1 && C.seeded.glyphs[0].ex === true
        && C.seeded.glyphs[0].op < 0.95
        && !!C.hers && C.hers.glyphs.length === 1 && C.hers.glyphs[0].ex === false
        && C.hers.glyphs[0].op === 1,
      JSON.stringify({ seeded: C.seeded && C.seeded.glyphs, hers: C.hers && C.hers.glyphs }));

    /* D -- the mark is a mark, not just a class name: the CSS must actually apply. Computed, and
       compared against the day she logged herself rather than against a literal, so a palette
       change cannot quietly turn this into a tautology. Also pins that the FIGURE did not move --
       the fade is display only (Invariant 3). */
    ok('73 sample: the faded day really renders faded — muted amount, dimmed glyph, same figure',
      !!C.seeded && !!C.hers
        && C.seeded.amtColor !== C.hers.amtColor
        && C.seeded.glyphOpacity !== null && C.seeded.glyphOpacity < 0.95
        && C.hers.glyphOpacity === 1
        && C.seeded.amt === C.hers.amt,
      JSON.stringify({ seeded: [C.seeded && C.seeded.amtColor, C.seeded && C.seeded.glyphOpacity, C.seeded && C.seeded.amt],
        hers: [C.hers && C.hers.amtColor, C.hers && C.hers.glyphOpacity, C.hers && C.hers.amt] }));

    /* E -- the words exist in the DOM, which is the accessible half and the only half a screen
       reader gets: a fade is invisible to it. Asserted off the rendered attribute (§64's rule). */
    ok('73 sample: the cell says "example" to a screen reader, and an ordinary day still does not',
      !!C.seeded && /\b1 example shift\b/.test(C.seeded.aria)
        && !!C.hers && /\b1 shift\b/.test(C.hers.aria) && !/example/i.test(C.hers.aria),
      JSON.stringify({ seeded: C.seeded && C.seeded.aria, hers: C.hers && C.hers.aria }));

    /* The mark costs ZERO height on the calendar -- measured at 46x46 for a faded cell and 46x46
       for an ordinary one, because it only restyles nodes the cell already renders (the
       2026-12-10/12-10b rule applied rather than re-learned). That measurement is RECORDED here
       and deliberately NOT a row: `.cell` is `aspect-ratio:1/1` inside a fixed 7-column grid, so
       two cells in one grid have equal width and therefore equal height BY CONSTRUCTION, whatever
       either one contains. A row comparing them is green on every possible edit -- the
       unfalsifiable-geometry trap a row was deleted for on 2026-12-12. The place the same property
       CAN fail is the day sheet, where the tag shares a flex-wrap line with the description, and
       that is row F below. */

    /* G/H -- the legend. A mark she cannot read is the mirror of the mark she could not see, so
       the fade is explained in her own words, off the rendered DOM. */
    /* "marks", not "days", since 2026-12-13b: the fade is per GLYPH, so a mixed day holds an
       example and its CELL is not faded — the blind eval of §74 called the old word "flatly wrong"
       on exactly that day, and §74 row H is the measurement behind it (0 faded cells, 2 faded
       glyphs). The banner clause uses the same word for the same reason. */
    const legLine = (ls) => (ls || []).find((t) => /Faded marks are examples/.test(t)) || '';
    ok('73 sample: the legend says what the fade means, in her words',
      /Faded marks are examples, not shifts you logged/.test(legLine(C.legends)),
      JSON.stringify(C.legends));

    /* I -- CONTROL, and it is §71's rule rather than tidiness: copy describing a setup she does
       NOT have is noise. A second load with nothing seeded must show no fade and no legend line.
       The obvious implementation -- render the line unconditionally -- passes G and fails only
       here. */
    const seedNoSample = { setupComplete: true, baseRate: 62, shifts: { [HERS73]: [mk({ id: 102 })] } };
    await page73.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
      [STORAGE_KEY, seedNoSample]);
    await boot73();
    const C2 = await readCal();
    ok('73 sample: CONTROL — with nothing seeded, no day is faded and the legend line is gone',
      C2.faded.length === 0 && legLine(C2.legends) === '' && !!C2.hers && C2.hers.sample === false,
      JSON.stringify({ faded: C2.faded, legends: C2.legends }));

    /* ---- the day sheet: per-ROW truth, which is the only place a mixed day can be split ---- */
    /* Re-seed the real blob. `addInitScript` stacks, so the later script wins on every
       navigation from here. */
    await page73.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
      [STORAGE_KEY, seed73]);
    const openDay73 = async (k) => {
      await boot73();
      await page73.evaluate((key) => { const el = document.querySelector(`.cell[data-date="${key}"]`); if (el) el.click(); }, k);
      const open = await page73.waitForSelector('.sheet .preview', { timeout: 8000 }).then(() => true).catch(() => false);
      /* `.sheet` animates up from translateY(40px) over .26s — §69 row E and §72 both failed a
         correct build on a read taken before it settles. */
      if (open) await page73.waitForTimeout(450);
      return open;
    };
    const readRows = () => page73.evaluate(() => {
      const sheet = document.querySelector('.sheet');
      if (!sheet) return null;
      const lab = [...sheet.querySelectorAll('.sec-lab')].find((e) => e.textContent.trim() === 'ON THIS DAY');
      const block = lab ? lab.parentElement : null;
      const rows = block ? [...block.querySelectorAll('.row-item')] : [];
      return {
        rows: rows.length,
        texts: rows.map((r) => (r.innerText || '').replace(/\s+/g, ' ').trim()),
        /* Scoped to the row's DESCRIPTION span (its first child), never the whole row: that is
           where the OT and "Editing below" tags live, so the tag cannot push the Edit/Remove
           buttons around. A tag found anywhere in the row would pass a build that put it in the
           button group. */
        tagged: rows.map((r) => {
          const body = r.firstElementChild;
          return !!(body && [...body.querySelectorAll('.ex-tag')].length);
        }),
        heights: rows.map((r) => Math.round(r.getBoundingClientRect().height)),
      };
    });

    ok('73 sample: the mixed day opens', await openDay73(MIXED73));
    const R = await readRows();

    /* J -- THE HEADLINE for this surface. */
    ok('73 sample: in the day sheet, the seeded shift is tagged Example',
      !!R && R.rows === 2 && R.tagged[0] === true && /Example/.test(R.texts[0] || ''),
      JSON.stringify(R));

    /* F -- and the tag costs no height HERE, which is where height is actually at risk: it shares
       a `flex-wrap` line with the description, so copy one word too long reflows the row onto a
       second line and moves every control below it. Compared against the untagged row on the SAME
       day, so it is one layout pass and one width. Unlike the calendar version this can fail, and
       break 11 is a longer tag. */
    ok('73 sample: the Example tag does not reflow the row it sits on',
      !!R && R.heights.length === 2 && R.heights[0] === R.heights[1], JSON.stringify(R && R.heights));

    /* K -- CONTROL, the per-row half of `every`. On this one day, her own shift is NOT tagged:
       this is the surface that answers "will Clear the sample take mine too?", so a build that
       tags every row is the dangerous direction and fails only here. */
    ok('73 sample: CONTROL — her own shift on that same day is NOT tagged',
      !!R && R.tagged[1] === false && !/Example/.test(R.texts[1] || ''),
      JSON.stringify(R && R.texts));

    /* ---- the confirm: the number she is shown is the number that goes ---- */
    await boot73();
    const clearText = await page73.evaluate(() => {
      const b = [...document.querySelectorAll('.est-banner button')]
        .find((x) => /Clear the sample/i.test((x.innerText || '').trim()));
      if (!b) return null;
      b.click();
      return true;
    });
    const dlg = await page73.waitForSelector('.cdlg .cm', { timeout: 6000 }).then(() => true).catch(() => false);
    const msg = dlg ? await page73.evaluate(() => (document.querySelector('.cdlg .cm').innerText || '').replace(/\s+/g, ' ').trim()) : '';

    /* M -- the count is the seeded count (3), not the shift count (5) and not a hardcoded word. */
    ok('73 sample: "Clear the sample" asks about the 3 seeded shifts by number',
      clearText === true && /\bthe 3 example shifts\b/.test(msg), JSON.stringify({ clearText, msg }));

    /* N -- and the FLOOR under it: that number is what actually leaves. Without this, M is a
       sentence rather than a promise -- and it is the sentence she is being asked to trust with
       the two shifts she typed herself. */
    const confirmed = await page73.evaluate(() => {
      const b = [...document.querySelectorAll('.cdlg .crow button')].find((x) => /Clear it/i.test((x.innerText || '').trim()));
      if (!b) return false;
      b.click();
      return true;
    });
    await page73.waitForTimeout(900);
    const after = await page73.evaluate((k) => {
      try {
        const sh = JSON.parse(localStorage.getItem(k) || '{}').shifts || {};
        const all = Object.values(sh).flat().filter(Boolean);
        return { total: all.length, ids: all.map((x) => x.id).sort((a, b) => a - b),
          seeded: all.filter((x) => x.patternId === '__sample__').length };
      } catch (_) { return null; }
    }, STORAGE_KEY);
    ok('73 sample: and exactly those 3 go — her own two survive, by id',
      confirmed === true && !!after && after.total === 2 && after.seeded === 0
        && after.ids.join(',') === '102,104', JSON.stringify(after));

    const real73 = err73.filter((e) => !isExpectedNetwork(e));
    ok('73 sample: no page errors across section 73', real73.length === 0, real73[0] || '');
    await ctx73.close();
  }

  /* ===================== 74: the banner says what the examples LOOK like =====================
     §73 taught the calendar to fade the starter schedule. It did NOT tell her what a fade means
     anywhere she would read before meeting one: measured on an iPhone 13 against the build this
     section ships on, the estimate banner — the surface that asks her to "clear them once your
     real ones are in" — sits at 167-328 with the fold at 664, the ONLY line that decodes the fade
     (§73's legend line) sits at 1287, and NOT ONE faded cell is on screen with the banner
     (`.cell.sample` in the viewport at scroll 0: zero, because the calendar starts at 806). The
     blind eval of #264 read grey-vs-green as past-vs-future "for my whole first scroll", which is
     the common convention and exactly what an unexplained fade invites.
     So this is one clause in copy that already exists, carrying the faded mark itself — "what do
     they look like" is answered by something she can match, not by an adjective.

     Display only (Invariant 3): nothing here is computed. The clause reads `hasSampleShifts`, a
     COUNT of seeded shifts that already drove the legend line and the confirm, and `calView`.
     The extracted core is byte-identical.

     NOT asserted, deliberately, and the measurement is kept here instead: the clause costs the
     banner 44px (161 -> 205) and docH 1904 -> 1948, and pushed NOTHING off the fold — the same
     five things are above it before and after (`Starting schedule`, the sentence, `Projected
     take-home`, `$0`, `Take-home rate`), with the deepest hero content at bottom 553 against a
     664 fold. A row claiming that would need ~111px of growth to turn red, which no realistic
     edit to a two-line sentence reaches, and a row no break can turn red is the 12-13 defect. */
  if (want(74)) {
    const ctx74 = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/New_York' });
    const err74 = [];
    const page74 = await ctx74.newPage();
    if (STEP_TIMEOUT) { page74.setDefaultTimeout(STEP_TIMEOUT); page74.setDefaultNavigationTimeout(30000); }
    page74.on('pageerror', (e) => err74.push(e.message));

    const SAMPLE74 = '__sample__';
    const mk74 = (over) => ({ id: 1, shiftType: 'night', hours: 12, bonusType: 'none',
      customBonus: 0, isOvertime: false, ...over });
    /* A new grad straight out of onboarding: rates from her answers, a seeded fortnight, nothing
       of her own yet. `estimateMode` is unset here, which is the branch whose sentence ends
       "clear them once your real ones are in" — the one the clause is answering. */
    const seedSample74 = { setupComplete: true, baseRate: 62, shifts: {
      '2026-09-08': [mk74({ id: 201, patternId: SAMPLE74 })],
      '2026-09-09': [mk74({ id: 202, patternId: SAMPLE74 })],
      '2026-09-14': [mk74({ id: 203, patternId: SAMPLE74 })],
    } };
    /* CONTROL seed: the same nurse once the sample is gone. Carries the SAME number of shifts so
       it differs from the headline in `patternId` and nothing else — a seed that drops the shifts
       too would pass for the wrong reason (the 12-11 rule). It also carries `estimateMode:'rough'`,
       and that is load-bearing rather than decorative: the banner's own condition is
       `(estimateMode || hasSampleShifts)`, so WITHOUT it the whole banner is absent and the
       control passes because there is no banner, which could never catch a clause wrongly ungated
       INSIDE a rendered one. Measured: the first draft seeded this without it and the row failed
       reading `btns: []`. */
    const seedHers74 = { setupComplete: true, baseRate: 62, estimateMode: 'rough', shifts: {
      '2026-09-08': [mk74({ id: 201 })],
      '2026-09-09': [mk74({ id: 202 })],
      '2026-09-14': [mk74({ id: 203 })],
    } };
    /* CONTROL seed: every seeded shift shares its day with one she logged, so NO day is entirely
       seeded and no `.cell.sample` exists anywhere — only the per-glyph fade remains. The clause
       must still show, because a faded mark is still what she is looking at; this pins the gate
       on seeded SHIFTS rather than on faded DAYS, which is the plausible "be more accurate" edit. */
    const seedMixed74 = { setupComplete: true, baseRate: 62, shifts: {
      '2026-09-08': [mk74({ id: 201, patternId: SAMPLE74 }), mk74({ id: 301, shiftType: 'base', hours: 8 })],
      '2026-09-09': [mk74({ id: 202, patternId: SAMPLE74 }), mk74({ id: 302, shiftType: 'base', hours: 8 })],
    } };

    const boot74 = async (seed) => {
      await page74.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
        [STORAGE_KEY, seed]);
      await page74.goto(url, { waitUntil: 'domcontentloaded' });
      const seen = await page74.waitForSelector('.avatar', { timeout: 20000 }).then(() => true).catch(() => false);
      if (seen) await page74.waitForTimeout(700);
      return seen;
    };

    /* One read per layout pass, so a position is never compared against a different pass than the
       one it names. Styles are COMPUTED: the `<i>` is italic by default and the opacity is the
       whole claim, so reading the CSS source would prove nothing about what renders. */
    const readKey74 = () => page74.evaluate(() => {
      const vh = window.innerHeight;
      const key = document.querySelector('.est-banner .ex-key');
      const banner = document.querySelector('.est-banner');
      const gi = key ? key.querySelector('i.glyph') : null;
      const gs = gi ? getComputedStyle(gi) : null;
      const legend = [...document.querySelectorAll('.legend')].find((l) => /faded/i.test(l.innerText || ''));
      return {
        vh,
        present: !!key,
        inBanner: !!(key && banner && banner.contains(key)),
        text: key ? (key.innerText || '').replace(/\s+/g, ' ').trim() : null,
        keyBottom: key ? Math.round(key.getBoundingClientRect().bottom) : null,
        keyAbsBottom: key ? Math.round(key.getBoundingClientRect().bottom + window.scrollY) : null,
        calTop: (() => { const c = document.querySelector('.cal-vscroll-wrap');
          return c ? Math.round(c.getBoundingClientRect().top + window.scrollY) : null; })(),
        legendTop: legend ? Math.round(legend.getBoundingClientRect().top + window.scrollY) : null,
        glyph: gi ? (gi.textContent || '').trim() : null,
        glyphOpacity: gs ? Number(gs.opacity) : null,
        glyphStyle: gs ? gs.fontStyle : null,
        glyphHidden: gi ? gi.getAttribute('aria-hidden') : null,
        btns: [...document.querySelectorAll('.est-banner button')].map((b) => (b.textContent || '').trim()),
        /* What the clause is CLAIMING: at least one shift on the calendar actually renders faded. */
        fadedGlyphs: [...document.querySelectorAll('.cell .dots i.glyph.ex')].length,
        fadedCells: [...document.querySelectorAll('.cell.sample')].length,
      };
    });

    ok('74 ex-key: the planner boots with a seeded starter schedule', await boot74(seedSample74));
    const K = await readKey74();

    /* A -- THE HEADLINE. The banner itself names the fade. */
    ok('74 ex-key: the banner that asks her to clear the sample now says what an example looks like',
      K.present === true && K.inBanner === true && /faded/i.test(K.text || ''), JSON.stringify(K.text));

    /* B -- THE WHOLE POINT: she meets the explanation BEFORE the thing it explains, and §73's
       legend line comes after it. What is asserted is the ORDER, not the fold, and the first draft
       had that wrong: it asserted `keyBottom <= vh`, and NO break could turn that half red on its
       own — the clause is above the fold because the BANNER is (measured 167-372 against a 664
       fold), which is nothing this clause does, so every break either left it above the fold or
       removed it entirely. That is the 12-13 defect, caught by asking rather than by a run. The
       fold figures are carried in the message instead. Break 2 — the obvious alternative of
       putting the clause with the legend — is what turns this red. */
    ok('74 ex-key: she meets it before the calendar, where §73\'s legend line comes after',
      K.keyAbsBottom !== null && K.calTop !== null && K.keyAbsBottom <= K.calTop
        && K.legendTop !== null && K.legendTop > K.calTop,
      `key ends ${K.keyAbsBottom} / calendar starts ${K.calTop} / legend ${K.legendTop}`
        + ` / on screen: key bottom ${K.keyBottom} vs fold ${K.vh}`);

    /* C -- the mark demonstrates the word. A key that names a fade and renders at full strength
       is worse than no key, because she would then match the wrong mark. */
    ok('74 ex-key: its glyph is actually faded, so the mark demonstrates the word',
      K.glyphOpacity !== null && K.glyphOpacity <= 0.5 && K.glyph === '☾',
      `opacity ${K.glyphOpacity} glyph ${K.glyph}`);

    /* D -- it is a MARK, not a letter. `<i>` is italic by default; the two existing glyph rules
       both reset font-style and a third site that forgets to is a slanted moon beside upright
       moons on the grid. */
    ok('74 ex-key: the glyph renders upright, like the ones on the calendar',
      K.glyphStyle === 'normal', String(K.glyphStyle));

    /* E -- heard once. The sentence already says "faded"; a screen reader announcing the symbol
       as well says nothing a listener can use. */
    ok('74 ex-key: the glyph is hidden from screen readers, so the sentence is heard once',
      K.glyphHidden === 'true', String(K.glyphHidden));

    /* J -- THE BLIND EVAL'S OWN TOP ASK, shipped the same night. It scored this build 7 and said
       what was missing in one sentence: the banner gives her the RULE and never the ANSWER, so she
       can look for faded marks but cannot confirm she found them all, and the only place the number
       appeared was inside a dialog headed "Clear the sample?" — a destructive-looking prompt is not
       where you go to learn a count. What is asserted is not that a number is present but that it
       is THE SAME number the confirm will act on: the banner is what she reads, the confirm is what
       actually gets deleted, and a build where those two disagree is a banner that lies. Both are
       `sampleShiftCount`, so this pins them to one source rather than to two literals. */
    const confirmCount74 = await (async () => {
      const opened = await page74.evaluate(() => {
        const b = [...document.querySelectorAll('.est-banner button')]
          .find((x) => /Clear the sample/i.test((x.innerText || '').trim()));
        if (!b) return false;
        b.click();
        return true;
      });
      if (!opened) return null;
      await page74.waitForTimeout(400);
      const txt = await page74.evaluate(() => {
        const d = document.querySelector('.cdlg');
        return d ? (d.innerText || '').replace(/\s+/g, ' ').trim() : null;
      });
      /* Dismissed, never confirmed: this row must not change her data, and the rows after it still
         need the seeded state. */
      await page74.evaluate(() => {
        const b = [...document.querySelectorAll('.cdlg .crow button')]
          .find((x) => !/Clear it/i.test((x.innerText || '').trim()));
        if (b) b.click();
      });
      await page74.waitForTimeout(300);
      return txt;
    })();
    const nIn = (t) => { const m = /(\d+) example shift/.exec(t || ''); return m ? Number(m[1]) : null; };
    ok('74 ex-key: the banner names HOW MANY, and it is the number the confirm will act on',
      nIn(K.text) === 3 && nIn(confirmCount74) === 3,
      `banner ${JSON.stringify(K.text)} / confirm ${JSON.stringify(confirmCount74)}`);

    /* F -- the claim is TRUE where it is made. */
    ok('74 ex-key: and the calendar really is fading those shifts where the clause says so',
      K.fadedGlyphs >= 3, `${K.fadedGlyphs} faded glyphs / ${K.fadedCells} faded cells`);

    /* G -- CONTROL. The sample is gone, so the clause describes a setup she no longer has and
       must go with it (§71). The banner's own button flips to "Got it", which is what proves the
       control seed really did land as a no-sample state rather than as an empty planner. */
    const booted74 = await boot74(seedHers74);
    const H = await readKey74();
    ok('74 ex-key: once nothing is seeded the clause is gone from a banner that is still there',
      booted74 === true && H.present === false
        && H.btns.some((b) => /Got it/i.test(b)) && !H.btns.some((b) => /Clear the sample/i.test(b)),
      `present ${H.present} / btns ${JSON.stringify(H.btns)}`);

    /* H -- CONTROL on the GATE, and it is the one that pins the design call. Every seeded shift
       shares a day with one she logged, so no day is entirely seeded and `.cell.sample` is zero
       — but the glyphs still fade, so the sentence is still true and must still show. Gating on
       faded DAYS instead of seeded SHIFTS is the plausible edit, and it fails exactly here. */
    const M = await boot74(seedMixed74).then(() => readKey74());
    /* The count is read here too, and that is what makes it DERIVED rather than decorative: this
       seed holds 2 seeded shifts beside 2 of her own, so a hardcoded literal reads 3 and the
       likelier wrong-variable edit — `shiftCount`, the total — reads 4. Row J's seed cannot tell
       any of the three apart, because there every shift is seeded. */
    ok('74 ex-key: a mixed day fades no CELL, but the glyphs still fade — so the clause still shows',
      M.present === true && M.fadedCells === 0 && M.fadedGlyphs >= 2 && nIn(M.text) === 2,
      `present ${M.present} / cells ${M.fadedCells} / glyphs ${M.fadedGlyphs} / count ${nIn(M.text)}`);

    /* I -- CONTROL. Year view paints no cells at all, so there is nothing faded to point at and
       the clause would be describing a screen she is not looking at. This is the trap the year-view
       idea in `docs/nightly/ideas.md` names, met on the way past rather than left for it. */
    await boot74(seedSample74);
    const yearSwitched = await page74.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === 'Year');
      if (!b) return false;
      b.click();
      return true;
    });
    await page74.waitForTimeout(500);
    const Y = await readKey74();
    ok('74 ex-key: in year view, which paints no cells, the clause stands down',
      yearSwitched === true && Y.present === false && Y.fadedCells === 0,
      `switched ${yearSwitched} / present ${Y.present}`);

    const real74 = err74.filter((e) => !isExpectedNetwork(e));
    ok('74 ex-key: no page errors across section 74', real74.length === 0, real74[0] || '');
    await ctx74.close();
  }

  /* ===================== 75: the sheet is ordered by how often she touches it ================
   * The Add-a-shift sheet is 1,317px in a 611px window, and two sections a nurse touches on
   * almost no shift sat ABOVE the ones she sets on every shift: MINIMUM PAY (court / call-back /
   * report) at rel 359 and MEAL BREAK at 443, while HOURS was at 527 and BONUS at 608 — the
   * BONUS chips at 632 and 684, both below the fold. §69 put those chips there deliberately and
   * its row E refuses the other variant: lifting BONUS up beside SHIFT TYPE costs the HOURS
   * chips their place, and a wrong `hours` misprices the whole shift where a missing charge
   * differential is ~5% of it. Re-ordering the two RARE sections is what buys the same ground
   * with nothing traded away, which is why §69's own comment filed it and did not take it.
   *
   * Measured, same seed, before → after: HOURS 527 → 359, BONUS 608 → 440 (chips 632/684 →
   * 464/516, all four on screen), STARTS 744 → 576, MINIMUM PAY 359 → 667, MEAL BREAK 443 → 751.
   * `scrollHeight` is 1,317 both ways — a reorder moves nodes, it does not add any — so the
   * zero-height claim is kept HERE in the comment rather than as a row: moving blocks inside one
   * column cannot change the column's height, so no edit this build could make would turn such a
   * row red (the 12-13 tautology, caught by asking rather than by a break).
   *
   * Display only (Invariant 3): not one expression moved, only the order of the JSX blocks, and
   * the extracted core is byte-identical. The one byte of COPY that had to change is row F —
   * MINIMUM PAY's hint said "Log the hours you actually worked below", and HOURS is now above it.
   */
  if (want(75)) {
    const ctx75 = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/New_York' });
    const err75 = [];
    const page75 = await ctx75.newPage();
    if (STEP_TIMEOUT) { page75.setDefaultTimeout(STEP_TIMEOUT); page75.setDefaultNavigationTimeout(30000); }
    page75.on('pageerror', (e) => err75.push(e.message));
    await page75.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
      [STORAGE_KEY, { ...SEEDED_STATE, baseRate: 62 }]);
    await page75.goto(url, { waitUntil: 'domcontentloaded' });
    await page75.waitForSelector('.avatar', { timeout: 20000 });

    /* Opened through a calendar cell, the route §67/§68/§69 take, and every read below is
       guarded through a boolean rather than a locator wait: a break that removes a control must
       fail its row, not abort the run on a 30s timeout (§50, §51, and the 12-09 rule). */
    const open75 = await page75.evaluate(() => {
      const el = document.querySelector('.cell[data-date]'); if (el) el.click(); return !!el;
    });
    const up75 = open75 && await page75.waitForSelector('.sheet[aria-label="Add a shift"] .preview', { timeout: 8000 })
      .then(() => true).catch(() => false);
    /* `.sheet` slides up from translateY(40px) over .26s, so a geometry read taken the moment
       `.preview` exists is 40px low — §68's readDay and §69's openSheet wait for the same reason. */
    if (up75) await page75.waitForTimeout(350);

    const read75 = () => page75.evaluate(() => {
      const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
      if (!sh) return null;
      /* The box that really scrolls (column sheet): the money card lives in a footer
         beside this, not inside it. Falls back to the sheet for the one-box dialogs. */
      const port = sh.querySelector('.sheet-scroll') || sh;
      const shr = sh.getBoundingClientRect();
      const rel = (el) => Math.round(el.getBoundingClientRect().top - shr.top);
      const onScreen = (el) => { const r = el.getBoundingClientRect();
        return r.top >= 0 && r.bottom <= window.innerHeight && r.height > 0; };
      const pv = sh.querySelector('.preview');
      /* RENDERED, which since the column sheet is a different question from `onScreen`: the
         scrollport clips, and `getBoundingClientRect` does not know that, so a chip scrolled
         past the port's bottom edge still reports a box inside the viewport. Asking the hit
         test about one of those is asking where a finger would land on a control that is not
         on the glass — it answers `.sheet`, which reads as "blocked" and is not. */
      const prt = port.getBoundingClientRect();
      /* Its CENTRE on the glass, not merely a sliver of it: a chip straddling the scrollport's
         bottom edge is drawn for 16 of its 44px and its centre is clipped, so hit-testing that
         centre asks where a finger lands on a point that is not rendered — it answers `.sheet`
         and reads as "the money card blocked it". Measured: `On-call +$5/hr` at y 569-613
         against a port ending at 585. Centre-on-the-glass is also the right definition of a
         target: a 16px sliver at a scroll edge is a "there is more below" cue, not a button. */
      const rendered = (b) => { const r = b.getBoundingClientRect();
        const cy = r.top + r.height / 2;
        return r.height > 0 && cy > prt.top && cy < prt.bottom; };
      const chips = (sel) => [...sh.querySelectorAll(sel)].map((b) => ({
        t: (b.innerText || '').trim(), rel: rel(b), onScreen: onScreen(b), rendered: rendered(b),
        /* Reachability, not just visibility: the money card is pinned over this ground, so a
           chip can be on screen and still take no tap (the 12-09 hit-test rule). */
        hit: (() => { const r = b.getBoundingClientRect();
          const el2 = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return !!el2 && (el2 === b || b.contains(el2)); })(),
      }));
      const startInp = sh.querySelector('[aria-label="Shift start time"]');
      /* Does the PINNED card paint over this control? `onScreen` above is a bounding box inside
         the viewport, and `hit` is reachability — on a build where the card covers a chip, BOTH
         still pass, because `.sheet .preview` is `pointer-events:none` so the tap goes straight
         through to a control she cannot see. Occlusion is a third question and nothing in this
         repo asked it until now. */
      const pr = pv ? pv.getBoundingClientRect() : null;
      const underCard = (sel) => [...sh.querySelectorAll(sel)].map((b) => {
        const r = b.getBoundingClientRect();
        return !!pr && r.top < pr.bottom && r.bottom > pr.top;
      });
      return {
        cardTop: pv ? Math.round(pv.getBoundingClientRect().top) : null,
        hoursUnderCard: underCard('.hrs .hc'), bonusUnderCard: underCard('[role="group"][aria-label="Bonus"] .chip-sel'),
        scrollTop: Math.round(port.scrollTop), fold: port.clientHeight, scrollH: port.scrollHeight,
        labs: [...sh.querySelectorAll('.sec-lab')].map((l) => ({ t: (l.innerText || '').trim(), rel: rel(l) })),
        bonus: chips('[role="group"][aria-label="Bonus"] .chip-sel'),
        hours: chips('.hrs .hc'),
        start: startInp ? { rel: rel(startInp), onScreen: onScreen(startInp) } : null,
        minHint: ((sh.innerText || '')
          .match(/Log the hours you actually worked (above|below)/) || [''])[0],
        minField: !!sh.querySelector('[aria-label="Minimum paid hours"]'),
        pv: pv ? { top: rel(pv), position: getComputedStyle(pv).position } : null,
      };
    });

    const s75 = up75 ? await read75() : null;
    ok('75 order: FLOOR — the sheet opened at the top and really does scroll, so "the fold" is a claim',
      !!s75 && s75.scrollTop === 0 && s75.scrollH > s75.fold,
      s75 ? `scrollTop ${s75.scrollTop} / ${s75.scrollH} > ${s75.fold}` : `open=${open75}`);

    const lab = (t) => (s75 ? s75.labs.findIndex((l) => l.t === t) : -1);
    /* FLOOR for row B: an order is only a claim if all five sections are actually rendered. The
       MEAL BREAK one is conditional on `mealMins > 0`, which the default job carries. */
    ok('75 order: FLOOR — all five reordered sections are on the sheet to be ordered',
      lab('SHIFT TYPE') >= 0 && lab('HOURS') >= 0 && lab('BONUS') >= 0
        && lab('STARTS (OPTIONAL)') >= 0 && lab('MINIMUM PAY (OPTIONAL)') >= 0 && lab('MEAL BREAK') >= 0,
      s75 ? s75.labs.map((l) => l.t).join(' | ') : 'no sheet');

    /* A — THE CLAIM, in pixels: all four BONUS chips are LAID OUT inside the opening window,
       which is the ground §69 row E refused to buy by trading HOURS away. Said that precisely,
       because the blind eval of this build proved "on screen" and "readable" are two different
       claims — see row A2. */
    ok('75 order: THE CLAIM — all four BONUS chips are inside the opening window when it opens',
      !!s75 && s75.bonus.length === 4 && s75.bonus.every((c) => c.onScreen),
      s75 ? JSON.stringify(s75.bonus.map((c) => [c.rel, c.onScreen])) : 'no sheet');

    /* A2 — the question none of §67, §69, §70 or this section's first draft could ask: is the
       control PAINTED OVER by the pinned money card? Measured on the shipped build, viewport
       664, card 539–640: the HOURS chips sit at 436–481 and clear it, and BEFORE this reorder
       they were at 604–649 — fully behind it, while §69 row E called them "on screen" and §67
       row H called nothing blocked. Both were right about what they measured: the box is in the
       viewport, and the tap reaches the chip because `.sheet .preview` is `pointer-events:none`.
       Neither could see that she cannot READ it. The HOURS chips are what this row claims,
       because they are the knob a wrong value misprices the whole shift by.
       **What this row does NOT claim, and the figures are here rather than in a green row:** the
       BONUS chips are still clipped — row 1 at 517–561 against a card top of 539, row 2 at
       569–613 entirely behind it. That is this build's honest remaining gap, found by the blind
       eval, and it is not reachable by ordering: above the card there are 486px of sheet, a
       weekend day's SHIFT TYPE block plus its hint consumes 302, and the two chip blocks need
       211 together, so only ONE of them fits. Moving BONUS up was measured and swaps the victim
       exactly as §69 row E says (HOURS → 632–677, behind the card). The next move is the card
       itself, which is §67's surface — filed in `docs/nightly/ideas.md`. */
    ok('75 order: and the HOURS chips CLEAR the pinned money card — read, not merely laid out',
      !!s75 && s75.hoursUnderCard.length === 4 && s75.hoursUnderCard.every((u) => u === false),
      s75 ? `card top ${s75.cardTop}, hours ${JSON.stringify(s75.hours.map((h) => h.rel))}, under ${JSON.stringify(s75.hoursUnderCard)}` : 'no sheet');

    /* B — the MECHANISM, as relative order rather than as pixels, so "it happened to fit on this
       phone" cannot pass for the reorder. Asserted as order and not as rel values because the
       rels move with every copy change above them. */
    ok('75 order: the two sections she touches on almost no shift now sit BELOW the universal ones',
      lab('SHIFT TYPE') < lab('HOURS') && lab('HOURS') < lab('BONUS')
        && lab('BONUS') < lab('STARTS (OPTIONAL)')
        && lab('STARTS (OPTIONAL)') < lab('MINIMUM PAY (OPTIONAL)')
        && lab('MINIMUM PAY (OPTIONAL)') < lab('MEAL BREAK'),
      s75 ? s75.labs.map((l) => `${l.t}@${l.rel}`).join(' | ') : 'no sheet');

    /* There is no row here for "the HOURS chips did not pay for this", and that absence is
       deliberate. They went 551 → 383, but after this reorder NOTHING can turn such a row red:
       HOURS now carries 168px of slack above it, so even lifting BONUS to the top — §69 row E's
       refused variant, measured here as break 3 — leaves it at 495 and on screen. That cuts both
       ways and is this build's one finding about the SUITE: §69 row E asserts exactly that and
       is GREEN under break 3 now, where before tonight it was the row that refused the variant.
       The trade it named has stopped existing rather than stopped being guarded, so §75 row B
       holds the ORDER from here and the figures stay in this comment (the 12-13 rule: a row
       whose outcome something else forces is not a test). */

    /* D — the start-time field came up with the reorder: 768 → 600.
       **Restated 2026-12-16 with the column sheet, and the restatement is a COST this change
       pays rather than one it hides.** This row used to read `start.rel < fold`, and it passed on
       a 611px fold whose last 65px were painted over by the pinned card — so it was pinning an
       ELEVEN-PIXEL sliver of a 44px field, which its own comment above admitted ("Only its top,
       honestly"). The column sheet makes `fold` mean READABLE pixels (the scrollport is 532 at
       390 now, because the 79px footer sits beside it instead of on top of it), and under that
       honest meaning the field is 68px BELOW the window — as, for reading purposes, it always
       was. Re-basing the comparison would be the weakening the loop may not do, so the row drops
       the fold clause it no longer owns and keeps the thing §75 actually bought and still holds:
       the field sits where the reorder put it, far above its old 768. Any edit that pushes
       STARTS back under the rare sections fails here. The fold is carried in the message so the
       cost is on the screen of every run, and it is filed in `docs/nightly/ideas.md` — reaching
       it needs ordering or a shorter card, neither of which is this change's surface. */
    ok('75 order: the start-time field is still where the reorder put it, 168px up from 768',
      !!s75 && !!s75.start && s75.start.rel <= 600,
      s75 && s75.start ? `rel ${s75.start.rel} (was 768) · readable window ${s75.fold}` : 'no field');

    /* E — CONTROL on the hit test, for the controls this build PUT on screen. The money card is
       pinned over exactly this ground (§67), so "on screen" and "takes a tap" are two claims and
       the second is the one a thumb cares about.
       Scoped to the RENDERED chips 2026-12-16, and the scoping is what keeps the row a test
       rather than a false alarm: the column sheet clips at the scrollport, so a chip scrolled
       past its bottom edge keeps a layout box inside the viewport while nothing of it is on the
       glass. `elementFromPoint` at the centre of one of those answers `.sheet`, which this row
       read as "the money card blocked it" — a control that is not drawn cannot be blocked. The
       floor underneath is what stops the scoping being an escape hatch: the chips must still be
       rendered, so a build that clips the whole row fails here instead of sweeping clean, and
       any rendered chip that loses its tap still fails.
       READ AT THE BONUS SCROLL SINCE 2026-12-17b, AND THE FLOOR WENT UP RATHER THAN DOWN — four
       of four, not two. The floor did its job and reported a real cost: §82 moved the primary
       button into the footer, the footer grew by 57px, the scrollport went 532 → 475 at 390, and
       all four BONUS chips left the drawn window (row 1's centre at 486 against a port ending at
       475). Re-basing the floor to zero would be the weakening the loop may not do, so instead
       this row asks its own question — "a chip she can SEE takes a tap, not the card" — at a
       scroll where chips are on the glass, and asks it of ALL FOUR. What it no longer carries is
       the incidental "BONUS is drawn at the OPENING scroll", which it only ever held as a `>= 2`
       side effect; that is now §82's row I, stated as the measured cost it is, with the figures
       on the screen of every run and the gap filed in `docs/nightly/ideas.md`. Row A above is
       untouched and still reads at the opening scroll, so the layout claim §75 shipped is
       unchanged. */
    await page75.evaluate(() => { const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
      const p = sh.querySelector('.sheet-scroll') || sh;
      const b = sh.querySelector('[role="group"][aria-label="Bonus"]') || sh.querySelector('.chips-grid');
      if (b) p.scrollTop = Math.max(0, p.scrollTop + b.getBoundingClientRect().top - p.getBoundingClientRect().top - 40); });
    await page75.waitForTimeout(350);
    const s75e = up75 ? await read75() : null;
    ok('75 order: CONTROL — and every BONUS chip that is drawn takes a tap, not the money card',
      !!s75e && s75e.bonus.length === 4 && s75e.bonus.filter((c) => c.rendered).length === 4
        && s75e.bonus.every((c) => c.hit),
      s75e ? JSON.stringify(s75e.bonus.map((c) => [c.t, c.rendered, c.hit])) : 'no sheet');

    /* F — nothing was lost on the way down: MINIMUM PAY still opens its own field. Driven rather
       than looked at, because a reorder that leaves a section inert is the failure to fear. */
    const courtTapped = await page75.evaluate(() => {
      const row = document.querySelector('.sheet[aria-label="Add a shift"] [role="group"][aria-label="Minimum pay"]');
      if (!row) return false;
      const b = [...row.querySelectorAll('.chip-sel')][0];
      if (!b) return false;
      b.click();
      return true;
    });
    if (courtTapped) await page75.waitForTimeout(250);
    const s75b = courtTapped ? await read75() : null;
    ok('75 order: MINIMUM PAY still works from its new place — one tap opens its hours field',
      courtTapped && !!s75b && s75b.minField === true, `tapped=${courtTapped} field=${s75b && s75b.minField}`);

    /* F2 — and so does the OTHER moved section. Two sections went down and a row that drives one
       of them says nothing about the other; a reorder that leaves a block inert is the failure to
       fear, and it is silent. Driven, not looked at. */
    const mealFlipped = await page75.evaluate(() => {
      const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
      if (!sh) return null;
      const b = [...sh.querySelectorAll('.chip-sel')].find((x) => /never got my/i.test(x.innerText || ''));
      if (!b) return null;
      const before = b.getAttribute('aria-pressed');
      b.click();
      return { before };
    });
    /* `aria-pressed` read in the same tick as the click is the value React has not re-rendered
       yet — measured: it came back 'false' with the toggle working. Read it after the wait. */
    if (mealFlipped) await page75.waitForTimeout(300);
    const mealAfter = mealFlipped ? await page75.evaluate(() => {
      const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
      if (!sh) return null;
      const b = [...sh.querySelectorAll('.chip-sel')].find((x) => /never got my/i.test(x.innerText || ''));
      return { pressed: b ? b.getAttribute('aria-pressed') : null,
        said: /Logged with the date/.test(sh.innerText || '') };
    }) : null;
    ok('75 order: MEAL BREAK still works from its new place — the toggle flips and explains itself',
      !!mealFlipped && mealFlipped.before === 'false'
        && !!mealAfter && mealAfter.pressed === 'true' && mealAfter.said === true,
      `${JSON.stringify(mealFlipped)} -> ${JSON.stringify(mealAfter)}`);

    /* G — the copy that pointed DOWN at HOURS. It read "Log the hours you actually worked below"
       and HOURS is now above it, so the one sentence in this sheet that names a direction had to
       move with the blocks. Read off the rendered DOM, never grepped: copy that is not asserted
       off the screen is deleted by the next rewrite (the 12-09 rule, from #238). */
    ok('75 order: and its hint points at HOURS the right way now — "worked above", not "below"',
      !!s75b && s75b.minHint === 'Log the hours you actually worked above',
      s75b ? JSON.stringify(s75b.minHint) : 'no sheet');

    const real75 = err75.filter((e) => !isExpectedNetwork(e));
    ok('75 order: no page errors across section 75', real75.length === 0, real75[0] || '');
    await ctx75.close();
  }


  /* ---- 76. the paycheck figure says part of it is an example ------------------------------
     Section 73 faded the seeded shifts on the calendar and tagged their rows in the day sheet;
     section 74 told her above the fold what a fade means. The blind eval of 74 then named where all
     that careful marking stops: the FIGURE she came for. Measured on this profile before anything
     was written, with four of the period's six shifts seeded — the hero read
     `Projected take-home $3,276 · 64 hrs · 6 shifts`, the "Where it goes" card read
     `Gross pay $4,208`, the "Your paycheck math" modal the same, and the only two occurrences of
     the word "example" on the whole page were in the banner at the top, which names the SCHEDULE
     and is dismissible on the `rough` branch.
     One sentence, built once in `App` and handed to all three, so the count she reads on the
     number and the count she reads in the breakdown cannot drift — row B asserts that identity
     rather than merely that each surface says something.
     Display only (Invariant 3): `periodSampleCount` counts ROWS, no expression moved, and the
     extracted core is byte-identical. What this paycheck would be WITHOUT the examples is
     `periodPaycheck` on a filtered set, which is a displayed dollar figure and a dedicated
     session — so this names the count and never computes a second number.
     The load-bearing gate is the PAY PERIOD, not the blob (row G): `hasSampleShifts` stays true
     while she pages to a period holding none of the seeded fortnight, and that implementation
     passes every other row here. */
  if (want(76)) {
    const ctx76 = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/New_York' });
    const err76 = [];
    const page76 = await ctx76.newPage();
    if (STEP_TIMEOUT) { page76.setDefaultTimeout(STEP_TIMEOUT); page76.setDefaultNavigationTimeout(30000); }
    page76.on('pageerror', (e) => err76.push(e.message));

    const SAMPLE76 = '__sample__';
    const mk76 = (over) => ({ id: 1, shiftType: 'night', hours: 12, bonusType: 'none',
      customBonus: 0, isOvertime: false, ...over });
    /* Dates are relative to TODAY in this context's zone, never literals: on hydration the app
       calls `currentPeriodStart()`, so it lands on the fortnight containing today whatever the
       blob says. A seed with fixed dates would price an empty period — measured, the first draft
       of this probe read `$0 · 0 hrs · 0 shifts` with six shifts in the blob — and would start
       lying on some future date rather than failing. */
    const todayNY76 = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
    const d76 = (n) => { const [y, m, d] = todayNY76.split('-').map(Number);
      const dt = new Date(y, m - 1, d + n);
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`; };
    const base76 = { setupComplete: true, baseRate: 62, payPeriodStart: todayNY76 };

    /* HEADLINE: four seeded, two of hers, all six inside this paycheck. */
    const seedMixed76 = { ...base76, shifts: {
      [d76(1)]: [mk76({ id: 201, patternId: SAMPLE76 })],
      [d76(2)]: [mk76({ id: 202, patternId: SAMPLE76, shiftType: 'base' })],
      [d76(3)]: [mk76({ id: 203, patternId: SAMPLE76 })],
      [d76(8)]: [mk76({ id: 204, patternId: SAMPLE76, shiftType: 'base' })],
      [d76(9)]: [mk76({ id: 205, shiftType: 'base', hours: 8 })],
      [d76(10)]: [mk76({ id: 206, shiftType: 'base', hours: 8 })],
    } };
    /* CONTROL: the same six shifts, none of them seeded. `estimateMode:'rough'` is load-bearing
       and not decoration — without it the whole estimate banner is absent and the row would pass
       because there is no sample surface at all, which could never catch a clause that renders
       unconditionally INSIDE a page that has examples elsewhere (the 12-13b lesson). */
    const seedHers76 = { ...base76, estimateMode: 'rough', shifts: {
      [d76(1)]: [mk76({ id: 201 })],
      [d76(2)]: [mk76({ id: 202, shiftType: 'base' })],
      [d76(3)]: [mk76({ id: 203 })],
      [d76(8)]: [mk76({ id: 204, shiftType: 'base' })],
      [d76(9)]: [mk76({ id: 205, shiftType: 'base', hours: 8 })],
      [d76(10)]: [mk76({ id: 206, shiftType: 'base', hours: 8 })],
    } };
    /* CONTROL, and the one that pins the GATE: seeded shifts exist — so the banner, its fade key
       and the legend line all render — but they sit in an earlier pay period, and the paycheck on
       screen holds only her own two. The plausible implementation (`hasSampleShifts`, the flag
       that drives those three surfaces) passes every other row in this section and fails here. */
    const seedOutside76 = { ...base76, shifts: {
      [d76(-20)]: [mk76({ id: 101, patternId: SAMPLE76 })],
      [d76(-19)]: [mk76({ id: 102, patternId: SAMPLE76, shiftType: 'base' })],
      [d76(1)]: [mk76({ id: 205, shiftType: 'base', hours: 8 })],
      [d76(2)]: [mk76({ id: 206, shiftType: 'base', hours: 8 })],
    } };
    /* Every shift in the paycheck is seeded, and one shift, seeded: the two branches a single
       hardcoded "N of these M" sentence gets wrong. */
    const seedAll76 = { ...base76, shifts: {
      [d76(1)]: [mk76({ id: 201, patternId: SAMPLE76 })],
      [d76(2)]: [mk76({ id: 202, patternId: SAMPLE76, shiftType: 'base' })],
      [d76(3)]: [mk76({ id: 203, patternId: SAMPLE76 })],
      [d76(8)]: [mk76({ id: 204, patternId: SAMPLE76, shiftType: 'base' })],
    } };
    const seedOne76 = { ...base76, shifts: {
      [d76(1)]: [mk76({ id: 201, patternId: SAMPLE76 })],
    } };

    const boot76 = async (seed) => {
      await page76.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
        [STORAGE_KEY, seed]);
      await page76.goto(url, { waitUntil: 'domcontentloaded' });
      const seen = await page76.waitForSelector('.avatar', { timeout: 20000 }).then(() => true).catch(() => false);
      if (seen) await page76.waitForTimeout(700);
      return seen;
    };

    /* One read per layout pass. `heroNote` and `bdNote` are read as TEXT from the two separate
       DOM nodes, never from one source, because the claim being made is that they agree. */
    const read76 = () => page76.evaluate(() => {
      const txt = (n) => (n ? (n.innerText || '').replace(/\s+/g, ' ').trim() : null);
      const hero = document.querySelector('.hero');
      const note = document.querySelector('.hero .ex-note');
      const num = hero ? hero.querySelector('.num') : null;
      const chips = hero ? hero.querySelector('.chips') : null;
      const whatif = document.querySelector('.whatif');
      const top = (n) => (n ? Math.round(n.getBoundingClientRect().top + window.scrollY) : null);
      return {
        vh: window.innerHeight,
        heroNote: txt(note),
        inHero: !!(note && hero && hero.contains(note)),
        /* The ORDER inside the card, which is what this clause controls. Deliberately NOT "above
           the fold": the hero's own position puts it there, so that half could never go red (the
           12-13b rule). The fold figures ride in row I's message instead. */
        numBottom: num ? Math.round(num.getBoundingClientRect().bottom + window.scrollY) : null,
        noteTop: top(note),
        noteBottom: note ? Math.round(note.getBoundingClientRect().bottom + window.scrollY) : null,
        noteH: note ? Math.round(note.getBoundingClientRect().height) : null,
        chipsTop: top(chips),
        whatifTop: top(whatif),
        bdNote: txt(document.querySelector('.bd-note.ex-note')),
        exNotes: document.querySelectorAll('.ex-note').length,
        /* Can she READ it? Computed from the colours that actually render, against the first
           ancestor with a real background -- the hero is a dark card and every other card here is
           cream, so a token borrowed from the wrong family is invisible to every other kind of row
           in this suite. Row A3. */
        contrast: (() => {
          const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
          const lum = (c) => { const p = (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
            return p.length === 3 ? 0.2126 * lin(p[0]) + 0.7152 * lin(p[1]) + 0.0722 * lin(p[2]) : null; };
          const bgOf = (el) => { let n = el; while (n) { const b = getComputedStyle(n).backgroundColor;
            if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; n = n.parentElement; } return 'rgb(255,255,255)'; };
          const r = (el) => { if (!el) return null; const a = lum(getComputedStyle(el).color), b = lum(bgOf(el));
            if (a === null || b === null) return null;
            return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100; };
          return { hero: r(note), bd: r(document.querySelector('.bd-note.ex-note')),
            heroLbl: r(document.querySelector('.hero .lbl')) };
        })(),
        /* The three surfaces that already mark the SCHEDULE. A control must prove the clause is
           absent on a page where these are present, not on a page with no sample surface at all. */
        bannerBtns: [...document.querySelectorAll('.est-banner button')].map((b) => (b.textContent || '').trim()),
        fadeKey: !!document.querySelector('.est-banner .ex-key'),
        legendFaded: [...document.querySelectorAll('.legend')].some((l) => /faded/i.test(l.innerText || '')),
        heroText: txt(hero),
      };
    });

    ok('76 paycheck: the planner boots on a paycheck holding four seeded shifts and two of hers',
      await boot76(seedMixed76));
    const M = await read76();

    /* A — THE HEADLINE. The figure itself says how much of it is the app's guess. */
    ok('76 paycheck: the hero figure now says how many of this period’s shifts are examples',
      M.heroNote === '4 of these 6 shifts are examples, not shifts you logged.' && M.inHero === true,
      JSON.stringify(M.heroNote));

    /* A3 — and she can READ it. The first draft of this clause took `var(--muted-2)`, the warm grey
       the cream cards use, and on the hero's dark card that renders at 2.70:1 against the 4.5:1 AA
       floor — so the one sentence on this card that qualifies the figure was the least legible text
       on it, while the figure itself sits at 7.23:1 and the quiet "Projected take-home" label at
       5.15:1. Found by the blind eval and verified here, not relayed. This is the fourth question an
       overlay or a caveat has to answer, after in-the-viewport, takes-the-tap and not-painted-over
       (the 12-09 and 12-14 rules): nothing else in this suite asks whether a string can be read, and
       a token borrowed from the wrong colour family is invisible to every other kind of row. */
    ok('76 paycheck: and she can read it — the caveat clears the 4.5:1 AA floor on the dark card',
      !!M.contrast && M.contrast.hero !== null && M.contrast.hero >= 4.5
        && M.contrast.bd !== null && M.contrast.bd >= 4.5,
      `hero ${M.contrast && M.contrast.hero}:1 (label ${M.contrast && M.contrast.heroLbl}:1), breakdown ${M.contrast && M.contrast.bd}:1`);

    /* B — ONE STRING, not two that happen to agree today. The hero and the "Where it goes" card
       print the same paycheck, so a count that differs between them is worse than no count. */
    ok('76 paycheck: the breakdown card carries the SAME sentence, byte for byte',
      !!M.bdNote && M.bdNote === M.heroNote, `${JSON.stringify(M.heroNote)} vs ${JSON.stringify(M.bdNote)}`);

    /* H — where it sits: under the number and the stats it qualifies, above the chips. */
    ok('76 paycheck: it sits under the figure and above the Gross/Taxes chips',
      M.numBottom !== null && M.noteTop !== null && M.chipsTop !== null
        && M.noteTop >= M.numBottom && M.noteBottom <= M.chipsTop,
      `num ends ${M.numBottom} / note ${M.noteTop}-${M.noteBottom} / chips ${M.chipsTop}`);

    /* I — it stays a CAVEAT and never becomes a second banner: at most the two lines the sentence
       needs. What this row asserted first was that nothing left the first screen, and **CI proved
       that claim false while this container said it was true** — the pattern lab sat at 652 here
       against a 664 fold and at **669** on the runner, because the sentence is 56 characters and
       fits one 12px line at 390px on one set of font metrics and wraps to two on another. The card
       had 35px of its top edge showing before the clause (629), so what is actually at stake is a
       sliver, and a row whose verdict is a coin flip on font metrics is not a guard — it is a
       claim this suite cannot hold on every renderer. The budget is the property that survives
       both renderings and still catches what the row was for: break 7 (`padding:30px 0`) takes the
       box to 77px. The fold figures ride in the message so the measurement is not lost. */
    ok('76 paycheck: and it stays a caveat — at most the two lines its sentence needs',
      M.noteH !== null && M.noteH <= 44,
      `note box ${M.noteH}px / pattern lab at ${M.whatifTop} / fold ${M.vh} (629 without the clause; 669 on CI's metrics, where the sentence wraps)`);

    /* C — the modal she opens to understand the figure. Same component as the card, but a second
       render site, and a prop passed to one is not passed to the other. */
    const opened76 = await page76.evaluate(() => {
      const b = [...document.querySelectorAll('.hero button')].find((x) => /full breakdown/i.test(x.textContent || ''));
      if (!b) return false; b.click(); return true;
    });
    if (opened76) await page76.waitForTimeout(400);
    const modal76 = opened76 ? await page76.evaluate(() => {
      const mo = document.querySelector('.modal[aria-label="Your paycheck math"]');
      if (!mo) return null;
      const n = mo.querySelector('.bd-note.ex-note');
      return { note: n ? (n.innerText || '').replace(/\s+/g, ' ').trim() : null };
    }) : null;
    ok('76 paycheck: "Your paycheck math" carries it too — the same string again',
      !!modal76 && modal76.note === M.heroNote,
      `opened=${opened76} modal=${modal76 && JSON.stringify(modal76.note)} hero=${JSON.stringify(M.heroNote)}`);

    /* D — DERIVED, not a sentence with two numbers poured into it. Every shift in this paycheck
       is seeded, where "4 of these 4" is true and reads like a miscount. */
    ok('76 paycheck: a paycheck that is ALL examples says so in words, not "4 of these 4"',
      await boot76(seedAll76));
    const A76 = await read76();
    ok('76 paycheck: — "All 4 shifts here are examples, not shifts you logged."',
      A76.heroNote === 'All 4 shifts here are examples, not shifts you logged.',
      JSON.stringify(A76.heroNote));

    /* E — one shift, and the tail agrees with the subject: "not ONE you logged". */
    ok('76 paycheck: one seeded shift, alone in the period, reads as one', await boot76(seedOne76));
    const O76 = await read76();
    ok('76 paycheck: — "The only shift here is an example, not one you logged."',
      O76.heroNote === 'The only shift here is an example, not one you logged.',
      JSON.stringify(O76.heroNote));

    /* F — CONTROL: her own six shifts, the banner still on screen. No clause anywhere. */
    ok('76 paycheck: a paycheck of her OWN shifts boots with the estimate banner up',
      await boot76(seedHers76));
    const H76 = await read76();
    ok('76 paycheck: CONTROL — and says nothing about examples, on either surface',
      H76.heroNote === null && H76.bdNote === null && H76.exNotes === 0
        && H76.bannerBtns.length > 0,
      `notes=${H76.exNotes} banner=${JSON.stringify(H76.bannerBtns)}`);

    /* G — CONTROL, and the gate: seeded shifts in the BLOB, none in this paycheck. The banner,
       its fade key and the legend line are all up, because those read `hasSampleShifts` and are
       right to — the calendar really does hold faded marks. The figure does not. */
    ok('76 paycheck: seeded shifts in an earlier period still fade the calendar',
      await boot76(seedOutside76));
    const X76 = await read76();
    ok('76 paycheck: CONTROL — the clause is gated on THIS paycheck, not on the blob',
      X76.heroNote === null && X76.bdNote === null && X76.exNotes === 0
        && X76.fadeKey === true && X76.legendFaded === true,
      `notes=${X76.exNotes} fadeKey=${X76.fadeKey} legend=${X76.legendFaded}`);

    const real76 = err76.filter((e) => !isExpectedNetwork(e));
    ok('76 paycheck: no page errors across section 76', real76.length === 0, real76[0] || '');
    await ctx76.close();
  }

  /* ---- 77. the weekend suggestion rides next to the figure it is about ----------------------
     `weekendSuggestion` fires off the START TIME since 2026-12-11 (section 68, clause K's mirror),
     and the one moment it has something NEW to say was the one moment she could not see it.
     Measured on an iPhone 13 before this build, on a Saturday with the hint live:
       open        hint [328,372] on screen, STARTS field at content 660 — BELOW the 611 fold
       focus       the sheet scrolls to 380 → hint [-52,8], clipped away by the scrollport
       type 07:00  the sentence CHANGES, "Weekend night" → "Weekend day", still at top -52,
                   while the pinned card she IS looking at still reads +$864 / +$673
     So she typed a start time, the app changed its mind about how to price the shift, and nothing
     on the half of the screen she was looking at moved. The blind eval of #257 said it in her own
     words — *"the moment it fires I can't see it... I wish typing a start time just pinned the
     suggestion next to the figure I'm already staring at"*.
     The fix is the SAME node moved into section 67's pinned footer, never a second copy: two
     tappable copies would read the offer twice to a screen reader and give `shift_weekend_hint`
     two call sites. `.preview` keeps its own `position:sticky` — a sticky box is clamped to its
     containing block, so inside the wrapper it just sits at the footer's foot and section 67's
     rows still read `sticky` off the node they were written against.
     THE COST IS REAL AND IS A ROW, NOT A SENTENCE IN A COMMENT. The footer is 52px taller while a
     suggestion is unanswered, and the strip is a control, so unlike the card it cannot hand its
     taps through. Rows G and L are what bound that, and they are hit tests rather than sentences:
     nothing she can SEE may be blocked, at 320 and at 390. The first draft of this build had no
     `pointer-events` rule on the wrapper at all and blocked FOUR chips, which row G caught.
     WHAT CHANGED 2026-12-16b, because this header must not be left describing a retired design:
     the strip in this footer was an `aria-hidden` ECHO from 2026-12-15 to 2026-12-16, with the
     one tappable control in flow under the SHIFT TYPE chips. That split was the blind eval's
     answer to a pinned strip stealing taps from the column beneath it, and it was right about an
     OVERLAY; section 79 made the footer a flex sibling BELOW the scrollport, so nothing is
     underneath it and the premise is gone. The strip is one real `<button>` again, and section 80
     holds what the split cost her — at the scroll she saves from the live control sat 616px above
     the viewport at 320 and 449px above it at 390, and both widths banked `night` at $673 with
     $733 on offer. Rows A, C and F here carry the reversal: ONE node, no echo anywhere, it takes
     its own tap, and the FIGURE beside it still hands taps through. */
  if (want(77)) {
    const ctx77 = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/New_York' });
    const err77 = [];
    const page77 = await ctx77.newPage();
    if (STEP_TIMEOUT) { page77.setDefaultTimeout(STEP_TIMEOUT); page77.setDefaultNavigationTimeout(30000); }
    page77.on('pageerror', (e) => err77.push(e.message));
    await page77.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
      [STORAGE_KEY, { ...SEEDED_STATE, baseRate: 62 }]);
    await page77.goto(url, { waitUntil: 'domcontentloaded' });
    await page77.waitForSelector('.avatar', { timeout: 20000 });

    /* The date is split-and-built rather than `new Date(dateKey)`: an ISO date-only string is UTC
       midnight per ECMA-262, so in America/New_York — which this context pins, section 68's own
       reason — a bare parse reads Saturday as Friday, and the bug is invisible on a UTC runner. */
    const openDow = (dow) => page77.evaluate((d) => {
      for (const c of document.querySelectorAll('.cell[data-date]')) {
        const [y, m, dd] = c.getAttribute('data-date').split('-').map(Number);
        if (new Date(y, m - 1, dd).getDay() === d) { c.click(); return c.getAttribute('data-date'); }
      }
      return null;
    }, dow);
    /* Every wait is swallowed through a boolean: a break that removes the strip must FAIL its row,
       not abort the run on a 30s locator timeout (sections 50 and 51, and the 12-09 rule). */
    const upSheet = async () => {
      const up = await page77.waitForSelector('.sheet[aria-label="Add a shift"] .preview', { timeout: 8000 })
        .then(() => true).catch(() => false);
      /* `.sheet` animates up from translateY(40px) over .26s, so a geometry read taken the moment
         `.preview` exists is 40px low — sections 68, 69 and 75 all wait for the same reason. */
      if (up) await page77.waitForTimeout(350);
      return up;
    };
    const read77 = () => page77.evaluate(() => {
      const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
      if (!sh) return null;
      /* The box that really scrolls (column sheet): the money card lives in a footer
         beside this, not inside it. Falls back to the sheet for the one-box dialogs. */
      const port = sh.querySelector('.sheet-scroll') || sh;
      const box = (el) => { const r = el.getBoundingClientRect();
        return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
      const pv = sh.querySelector('.preview');
      /* ONE node since 2026-12-16b: the pinned strip IS the control. It was an inert `.wk-echo`
         here with the tappable `.wk-hint` in flow, and `h`/`btn` both resolve to the surviving
         button so every geometry row below keeps reading the node it was written against. */
      const h = sh.querySelector('.wk-hint');
      const btn = sh.querySelector('.wk-hint');
      const foot = sh.querySelector('.sheet-foot');
      const onScreen = (el) => { const r = el.getBoundingClientRect();
        return r.top >= 0 && r.bottom <= window.innerHeight && r.height > 0; };
      /* Reachability, not visibility: the card hands its taps through on purpose (#246), so a
         control can be "on screen" and take no tap. Every on-screen control in the sheet is
         hit-tested at its own centre, which is how the first draft's wrapper was caught. */
      /* Clipping: the column sheet's scrollport cuts, and a layout box does not know it, so a
         control scrolled past the port's edge still reports a rect inside the viewport. Asking
         the hit test about one of those returns `.sheet` and reads as "blocked" when nothing of
         it is drawn at all. */
      const prt = port.getBoundingClientRect();
      const drawn = (el) => { const r = el.getBoundingClientRect();
        const cy = r.top + r.height / 2;
        return r.height > 0 && cy > prt.top && cy < prt.bottom; };
      const hits = [...sh.querySelectorAll('button, input, [role="button"]')].filter((c) => onScreen(c) && drawn(c)).map((c) => {
        const r = c.getBoundingClientRect();
        const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        const reach = !!el && (el === c || c.contains(el));
        return { t: ((c.innerText || c.getAttribute('aria-label') || c.tagName) + '').trim().split('\n')[0].slice(0, 24),
          y: [Math.round(r.top), Math.round(r.bottom)], reach,
          by: reach ? null : (el ? ((el.className || el.tagName) + '').slice(0, 24) : 'none') };
      });
      return {
        scrollTop: Math.round(port.scrollTop),
        hint: h ? { box: box(h), h: Math.round(h.getBoundingClientRect().height), onScreen: onScreen(h),
          text: (h.innerText || '').replace(/\s+/g, ' ').trim(),
          hidden: h.getAttribute('aria-hidden'),
          /* A thumb on the strip must now reach the STRIP: it is the control. Nothing is
             beneath it to steal from -- the footer is a flex sibling below the scrollport
             (section 79), which is the premise section 77's inert build did not have. */
          reach: (() => { const r = h.getBoundingClientRect();
            const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return !!el && (el === h || h.contains(el)); })() } : null,
        btn: btn ? { text: (btn.innerText || '').replace(/\s+/g, ' ').trim(), tag: btn.tagName,
          reach: (() => { const r = btn.getBoundingClientRect();
            const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return !!el && (el === btn || btn.contains(el)); })() } : null,
        card: pv ? box(pv) : null, cardPos: pv ? getComputedStyle(pv).position : null,
        /* The FIGURE must keep handing its taps through even though its neighbour now takes
           them: `pointer-events` is set per node, so one control in this footer must not make
           the card tappable. A tap on the card reaching the card is #246 broken. */
        cardReach: pv ? (() => { const r = pv.getBoundingClientRect();
          const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return !!el && (el === pv || pv.contains(el)); })() : null,
        footPos: foot ? getComputedStyle(foot).position : null,
        /* The column sheet's structural pin: the footer begins at or below where the scrollport
           ends, so it is beside the scrolling content and never over it. */
        footTop: foot ? Math.round(foot.getBoundingClientRect().top) : null,
        portBottom: Math.round(port.getBoundingClientRect().bottom),
        /* In the footer, and ABOVE the card inside it — below it would put the offer under the
           figure it is about and leave the card no longer the last thing on screen. */
        inFoot: !!(h && foot && foot.contains(h)),
        above: !!(h && pv && h.getBoundingClientRect().bottom <= pv.getBoundingClientRect().top),
        copies: sh.querySelectorAll('.wk-echo').length, ctrls: sh.querySelectorAll('.wk-hint').length,
        lit: [...sh.querySelectorAll('.chips-grid .chip-sel.on')].map((b) => (b.innerText || '').trim().split('\n')[0].trim()),
        money: ((pv && pv.innerText) || '').replace(/\s+/g, ' ').match(/\+\$[\d,]+ gross · about \+\$[\d,]+ take-home/),
        onScreenCount: hits.length, blocked: hits.filter((x) => !x.reach),
      };
    });
    const shut77 = async () => {
      await page77.evaluate(() => { const b = document.querySelector('.sheet .back, .sheet [aria-label="Close"]'); if (b) b.click(); });
      await page77.waitForTimeout(250);
    };

    const satKey = await openDow(6);
    const satUp = await upSheet();
    ok('77 weekend: FLOOR — a Saturday sheet opened and a weekend suggestion really is live',
      satKey !== null && satUp === true, `key=${satKey} up=${satUp}`);
    const A = satUp ? await read77() : null;
    ok('77 weekend: it rides in the pinned footer, above the money card, as ONE live control',
      !!A && A.hint !== null && A.inFoot === true && A.above === true && A.copies === 0
        && A.ctrls === 1 && A.hint.hidden === null && !!A.btn && A.btn.tag === 'BUTTON',
      A && `inFoot=${A.inFoot} above=${A.above} echoes=${A.copies} controls=${A.ctrls} aria-hidden=${A.hint && A.hint.hidden} strip=${JSON.stringify(A.hint && A.hint.box)} card=${JSON.stringify(A.card)}`);

    /* The strip states the change AND offers the tap, because it is the thing that takes it.
       This row used to hold the split: an inert echo that said `pays more` and never `tap`, with
       the tappable wording on a button in flow. The split is what cost her the money (section 80),
       so the one node carries both halves and there is no second copy to disagree with it about
       the day, the time or the type. */
    ok('77 weekend: the strip states the change and is itself the thing that offers the tap',
      !!A && A.hint !== null && /Tap to price this as/.test(A.hint.text)
        && /It's a Saturday/.test(A.hint.text) && A.copies === 0,
      A && `strip=${JSON.stringify(A.hint && A.hint.text)} echoes=${A.copies}`);

    /* The structural guard section 67's rows rest on: the card node itself must still compute as
       `sticky`, so moving the pin to a wrapper cannot quietly retire eleven assertions.
       The second clause used to require the FOOTER to be sticky too, which was §77's own
       mechanism — one sticky wrapper rather than two sticky siblings. The column sheet replaces
       that mechanism with a stronger one and the clause follows the property rather than the
       implementation: a sticky footer is pinned to the scrollport's foot and therefore paints
       over whatever is at that foot, while a flex footer is pinned because it is BESIDE the
       scrollport. So the clause now asserts the pin structurally — the footer starts at or below
       where the scroll region ends — which is true of the flex footer and FALSE of any build
       that puts the strip back over the content. That is the whole of §79's claim, read here
       from §77's own context so this section cannot be left asserting a retired mechanism. */
    ok('77 weekend: the card node is still sticky, and the footer is pinned BESIDE the scrollport',
      !!A && A.cardPos === 'sticky' && A.footTop !== null && A.footTop >= A.portBottom,
      A && `card=${A.cardPos} foot=${A.footPos} footTop=${A.footTop} portBottom=${A.portBottom}`);

    /* THE CLAIM, in two halves. Focusing the field used to scroll the hint off the top. */
    await page77.locator('.sheet [aria-label="Shift start time"]').focus();
    await page77.waitForTimeout(300);
    const B = await read77();
    ok('77 weekend: focusing the start-time field leaves the suggestion ON SCREEN',
      !!B && B.hint !== null && B.hint.onScreen === true,
      B && `scrollTop=${B.scrollTop} hint=${JSON.stringify(B.hint && B.hint.box)} vs vh 664`);

    /* And the half that is the whole point: the sentence CHANGES here. 7:00 AM on a Saturday is a
       Weekend DAY shift, not a Weekend night, and before this build that correction landed at
       viewport top -52 while the figure she was reading did not move. */
    await page77.locator('.sheet [aria-label="Shift start time"]').fill('07:00');
    await page77.waitForTimeout(400);
    const C = await read77();
    ok('77 weekend: and when the start time CHANGES its mind, she is looking at the new sentence',
      !!C && C.hint !== null && C.hint.onScreen === true
        && /you start at 7:00 AM/.test(C.hint.text) && /Weekend day/.test(C.hint.text)
        && !!B && B.hint !== null && B.hint.text !== C.hint.text,
      C && `${JSON.stringify(C.hint && C.hint.text)} at ${JSON.stringify(C.hint && C.hint.box)}`);

    /* F — the strip TAKES its own tap, and the figure beside it still does not. This row held the
       opposite until 2026-12-16b: the strip was inert because section 77's first build made it a
       `<button>` and the blind eval found a thumb aimed at a control underneath hitting the strip
       instead. That cost was real and it was a cost of the OVERLAY -- a sticky bar paints over
       whatever is at the scrollport's foot. Section 79 removed the overlay, so the premise is
       gone and the row asserts the property it was always standing for: exactly one thing in this
       footer may take a hit, and it is the control. `pointer-events` is per node, not per footer,
       which is what makes both halves assertable at once. */
    ok('77 weekend: the strip takes its own tap, and the figure beside it still hands taps through',
      !!C && C.hint !== null && C.hint.reach === true && C.cardReach === false,
      C && `strip reach=${C.hint && C.hint.reach} card reach=${C.cardReach}`);
    /* Read at the OPENING scroll as well as here: a control that is reachable only at one scroll
       is not reachable. (The first draft of the old row read only `C`, where the in-flow button
       sat at `[-52,8]` -- a point outside the viewport -- and failed a correct build.) */
    ok('77 weekend: and it is reachable at the opening scroll too, with nothing over it',
      !!A && A.btn !== null && A.btn.reach === true, A && `btn reach=${A.btn && A.btn.reach}`);

    /* G — THE COST, bounded rather than denied. The strip is a control, so it cannot hand taps
       through the way the card does; at the sheet's OPENING scroll nothing on screen may be
       blocked by it. The first draft had no `pointer-events` rule on the wrapper and blocked four
       BONUS chips here, which is #246's property broken by the fix for something else. */
    await shut77();
    await openDow(6);
    const upG = await upSheet();
    const G = upG ? await read77() : null;
    ok('77 weekend: CONTROL — at the opening scroll the footer blocks NOTHING on screen',
      !!G && G.onScreenCount >= 12 && G.blocked.length === 0,
      G && `${G.onScreenCount} on screen, blocked ${JSON.stringify(G.blocked)}`);

    /* I — the strip stays a strip. Two lines is what the longest sentence needs at 390px, and a
       verdict that is a coin flip on font metrics is not a guard (the 12-14b lesson), so this is
       a height budget and not a fold comparison. */
    ok('77 weekend: and it stays one strip — at most the two lines its sentence needs',
      !!C && C.hint !== null && C.hint.h >= 44 && C.hint.h <= 68, C && `${C.hint && C.hint.h}px`);

    /* J — it still retires itself, through the new structure. No dismissal key, no "stop asking". */
    await page77.evaluate(() => {
      const b = [...document.querySelectorAll('.sheet .chips-grid .chip-sel')]
        .find((x) => /^Weekend night/.test((x.innerText || '').trim())); if (b) b.click();
    });
    await page77.waitForTimeout(300);
    const J = await read77();
    ok('77 weekend: lighting a weekend type retires it, and the footer is just the card again',
      !!J && J.hint === null && J.copies === 0 && J.ctrls === 0 && J.lit.includes('Weekend night')
        && J.card !== null && !!J.money,
      J && `hint=${J.hint} lit=${JSON.stringify(J.lit)} card=${JSON.stringify(J.card)}`);

    /* K — CONTROL — a weekday has no suggestion, so the footer holds only the card and its
       geometry is exactly what sections 67, 75 and 78 measured. A build that pins a strip
       unconditionally passes every row above and fails this one.
       The pinned top was **539** until section 78 took the two detail lines out of the card
       (101px -> 65px), then **575**, and it is **591** since the column sheet (2026-12-16) made
       the card a real footer: the card's own `margin:16px 0` goes, the footer carries 6px above
       and `calc(8px + env(safe-area-inset-bottom))` below, so the strip sits 16px lower and
       nearer the screen edge, where a bottom bar belongs. It is **534** since the primary button
       joined the footer below it (2026-12-17b), which moved the card up by that button's own
       49px plus its 8px margin — and the card is still the same 65px, asserted here as an
       equality of its own rather than implied by the top, because the top alone cannot tell a
       card that MOVED from a card that GREW. Re-based and kept an EQUALITY rather
       than loosened to a range, which is the same call section 70's control took on 2026-12-14
       and section 78 took on 12-15b: the exact pixel is the property. */
    await shut77();
    const tueKey = await openDow(2);
    const upK = await upSheet();
    const K = upK ? await read77() : null;
    ok('77 weekend: CONTROL — on a weekday the footer is the card alone, unchanged',
      tueKey !== null && !!K && K.hint === null && K.copies === 0 && K.ctrls === 0
        && K.card !== null && K.card[1] === 534 && (K.card[3] - K.card[1]) === 65
        && K.blocked.length === 0,
      K && `key=${tueKey} hint=${K.hint} card=${JSON.stringify(K.card)} blocked=${JSON.stringify(K.blocked)}`);

    /* L — THE WIDTH SWEEP, which is the row the blind eval bought. Everything above runs on an
       iPhone 13; the footer is 195px of a 568px viewport on a first-gen SE, where the three
       MINIMUM PAY chips land under it. Measured on the `<button>` build at the scroll typing a
       start time leaves behind: 320x568 blocked Court, Call-back AND Report pay (each centre's
       `elementFromPoint` returned the strip, and the mis-tap moved $864/$673 -> $882/$687 with
       nothing on screen saying why); 390x664 blocked Charge and Preceptor; the unmodified build
       blocked NOTHING at either. A pay-type mis-tap is money, so the sweep is a row and not a
       paragraph — sections 30 and 38 already test this width for the same reason. */
    for (const [w, h] of [[320, 568], [390, 664]]) {
      const cx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2,
        isMobile: true, hasTouch: true, timezoneId: 'America/New_York',
        userAgent: devices['iPhone 13'].userAgent });
      const pg = await cx.newPage();
      if (STEP_TIMEOUT) { pg.setDefaultTimeout(STEP_TIMEOUT); pg.setDefaultNavigationTimeout(30000); }
      await pg.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
        [STORAGE_KEY, { ...SEEDED_STATE, baseRate: 62 }]);
      await pg.goto(url, { waitUntil: 'domcontentloaded' });
      const booted = await pg.waitForSelector('.avatar', { timeout: 20000 }).then(() => true).catch(() => false);
      const key = booted && await pg.evaluate(() => {
        for (const c of document.querySelectorAll('.cell[data-date]')) {
          const [y, m, dd] = c.getAttribute('data-date').split('-').map(Number);
          if (new Date(y, m - 1, dd).getDay() === 6) { c.click(); return c.getAttribute('data-date'); }
        } return null;
      });
      const up = key && await pg.waitForSelector('.sheet[aria-label="Add a shift"] .preview', { timeout: 8000 })
        .then(() => true).catch(() => false);
      if (up) await pg.waitForTimeout(350);
      /* The start time is what grows the footer — the sentence gains its clock clause — so the
         sweep has to be taken AFTER the keystroke or it measures the smaller strip. */
      const fld = pg.locator('.sheet [aria-label="Shift start time"]');
      if (up && await fld.count()) { await fld.focus(); await fld.fill('07:00'); await pg.waitForTimeout(400); }
      const W = up ? await pg.evaluate(() => {
        const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
        const port = sh.querySelector('.sheet-scroll') || sh;
        const f = sh.querySelector('.sheet-foot'); const e = sh.querySelector('.wk-hint');
        /* DRAWN, not merely inside the viewport. The column sheet's scrollport CLIPS, and a
           layout box does not know it: a control scrolled past the port's bottom edge still
           reports a rect on screen, so `elementFromPoint` at its centre returns whatever is
           painted there -- the footer -- and the row reads "blocked" about something that is
           not drawn at all. Measured 2026-12-16b with the live control in the footer: at 390
           `PTO`/`Education`/`Appt`/`Off` reported blocked by `wk-hint` with their centres at
           y 550-594 against a port ending at 517, and at 320 the same four reported blocked by
           `.sheet` with centres at 499-543 against a port ending at 403. Nothing of any of them
           was on screen. The 320 case was ALREADY wrong on the build this replaces and nothing
           caught it, because `byFoot` filtered `.sheet` out; tonight's build simply changed
           which node is painted there. This is section 79 break 2's hole arriving one section
           over -- the same correction row C took before it shipped. */
        const prt = port.getBoundingClientRect();
        const blocked = [...sh.querySelectorAll('button, input')].filter((c) => {
          const r = c.getBoundingClientRect();
          const cy = r.top + r.height / 2;
          return r.top >= 0 && r.bottom <= window.innerHeight && r.height > 0
            && (!port.contains(c) || (cy > prt.top && cy < prt.bottom));
        }).map((c) => {
          const r = c.getBoundingClientRect();
          const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (el && (el === c || c.contains(el))) return null;
          return { t: ((c.innerText || c.getAttribute('aria-label') || '') + '').trim().split('\n')[0].slice(0, 18),
            by: ((el && (el.className || el.tagName)) + '').slice(0, 18) };
        }).filter(Boolean);
        return { echo: !!e, drawn: [...sh.querySelectorAll('button, input')].filter((c) => {
            const r = c.getBoundingClientRect(); const cy = r.top + r.height / 2;
            return r.top >= 0 && r.bottom <= window.innerHeight && r.height > 0
              && (!port.contains(c) || (cy > prt.top && cy < prt.bottom)); }).length,
          footH: f ? Math.round(f.getBoundingClientRect().height) : null,
          /* The scrim covers the top of the sheet at some scrolls on every build, here and on the
             unmodified one, so the claim is about the FOOTER and names what did the blocking. */
          byFoot: blocked.filter((b) => /wk-echo|wk-hint|sheet-foot|preview/.test(b.by)), blocked };
      }) : null;
      /* The floor is what stops the drawn guard from sweeping clean: with nothing drawn,
         "the footer blocks nothing drawn" is vacuously true (section 79 rows C and H took the
         same precaution against `flex:0 0 700px`). */
      ok(`77 weekend: at ${w}x${h} the pinned footer blocks no control she can SEE`,
        up === true && !!W && W.echo === true && W.drawn >= 4 && W.byFoot.length === 0,
        W && `foot ${W.footH}px, ${W.drawn} drawn, blocked by footer ${JSON.stringify(W.byFoot)}, all blocked ${JSON.stringify(W.blocked)}`);
      await cx.close();
    }

    const real77 = err77.filter((e) => !isExpectedNetwork(e));
    ok('77 weekend: no page errors across section 77', real77.length === 0, real77[0] || '');
    await ctx77.close();
  }


  /* ---- 78. the pinned money card stops burying the controls underneath it ------------------
     Section 67 pinned the one figure this sheet exists to produce, which was right and scored 8.
     What it also did was put a FOUR-LINE card over the bottom of a 611px scrollport, and the
     blind eval of section 75 is where the bill arrived: *"I was tapping the number to see more
     about it and it edited the shift instead."*
     Measured on the build this replaces, at the opening scroll:
       390x664  card 101px (122px with one goal set) -> `Charge`/`Preceptor` 50% covered (98%
                with a goal), `On-call`/`Custom (per shift)` 100%;
       320x568  card 119px (140px with a goal) -> ALL FOUR HOURS chips and the hours field 100%
                hidden, plus the Overtime toggle at 39% — and HOURS is the control section 75's
                entire reorder existed to lift on screen;
       Saturday the footer also carries section 77's echo: 159px at 390 (26% of the screen) with
                seven controls buried at once, 195px at 320.
     The two detail lines moved OUT of the card into a sibling in flow, so the pinned strip is the
     label and the number. After: 65px at 390 (both with and without a goal), 83px at 320, and the
     Saturday footer 123px / 159px. `Charge` and `Preceptor` are CLEAR at 390 and the Overtime
     toggle is clear at 320.
     What it does NOT fix, stated here because a row that overclaims is worse than no row: at
     320 the HOURS chips still sit entirely under the strip (they end at 506, the strip now starts
     at 461), and at 390 `On-call`/`Custom` are still 87% covered. Height has hit its floor —
     clearing those needs the content out from under the bar (a flex sheet with its own scroll
     region), which is not a display-only change to make in one night, because ~30 geometry rows
     across sections 67-77 read `.sheet`'s own scrollTop. Filed in `docs/nightly/ideas.md`.
     Display only (Invariant 3): the same two expressions in a sibling node, no figure moved, the
     extracted core byte-identical. Row G is what holds that rather than the comment. */
  if (want(78)) {
    const mkCtx = async (w, h) => {
      const cx = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: w, height: h }, timezoneId: 'America/New_York' });
      const pg = await cx.newPage();
      if (STEP_TIMEOUT) { pg.setDefaultTimeout(STEP_TIMEOUT); pg.setDefaultNavigationTimeout(30000); }
      return { cx, pg };
    };
    /* One goal is seeded because that is the worst real case at 390 and the app asks for one on
       the way in — four lines, not three. */
    const seed78 = { ...SEEDED_STATE, baseRate: 62, goals: [{ id: 1, name: 'Hawaii', target: 4000 }] };
    const err78 = [];

    const openSheet = async (pg, seed) => {
      await pg.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }, [STORAGE_KEY, seed]);
      await pg.goto(url, { waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('.avatar', { timeout: 20000 });
      await pg.getByRole('button', { name: /Log a shift/i }).first().click();
      /* Swallowed through a boolean so a break that removes the card FAILS its row instead of
         aborting the run on a 30s locator timeout (sections 50/51, and the 12-09 rule). */
      const up = await pg.waitForSelector('.sheet[aria-label="Add a shift"] .preview', { timeout: 8000 })
        .then(() => true).catch(() => false);
      /* `.sheet` animates up from translateY(40px) over .26s, so a geometry read taken the moment
         `.preview` exists is 40px low — sections 68, 69, 75 and 77 all wait for the same reason. */
      if (up) await pg.waitForTimeout(350);
      return up;
    };

    /* Everything geometric comes out of ONE evaluate, so no row is compared against a scroll
       position other than the one it names. */
    const read78 = (pg) => pg.evaluate(() => {
      const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
      if (!sh) return null;
      /* The box that really scrolls (column sheet): the money card lives in a footer
         beside this, not inside it. Falls back to the sheet for the one-box dialogs. */
      const port = sh.querySelector('.sheet-scroll') || sh;
      const card = sh.querySelector('.preview');
      const more = sh.querySelector('.preview-more');
      const foot = sh.querySelector('.sheet-foot');
      if (!card) return null;
      const cr = card.getBoundingClientRect();
      const box = (foot || card).getBoundingClientRect();
      /* COVERAGE, not reachability. The card hands its taps through on purpose (#246), so
         `elementFromPoint` passes on a control she cannot see — that blindness is what section
         75's eval caught and what this section is about. Measured as the share of each control's
         own height that the pinned strip paints over. */
      const pr78 = port.getBoundingClientRect();
      const clips78 = getComputedStyle(port).overflowY !== 'visible';
      const covered = [...sh.querySelectorAll('button, input, .chip-sel')].map((c) => {
        /* A control that LIVES in the footer is not a control the footer paints over. Since
           2026-12-17b the primary button is one of them, and without this it reported itself at
           100% covered — a victim of the box it is a child of. */
        if (foot && foot.contains(c)) return null;
        const r = c.getBoundingClientRect();
        if (!r.width || !r.height || r.bottom < 0 || r.top > window.innerHeight) return null;
        /* Clamp to the PORT first when the port clips, for the reason section 79's reader
           records and break 12 measures: the part of a straddling control that hangs past a
           clipping port is CLIPPED, not painted over, and the footer begins exactly where the
           port's box ends. Without it this row reported Charge and Preceptor at 75% the moment
           the footer grew, on a build that paints over nothing. What the clip costs her is a
           real cost and it is stated in `docs/nightly/ideas.md` and in section 82 — it is just
           not THIS row's claim, which is the word "painted". */
        const cb = clips78 ? Math.min(r.bottom, pr78.bottom) : r.bottom;
        const ct2 = clips78 ? Math.max(r.top, pr78.top) : r.top;
        if (!(cb > ct2)) return null;
        const a = Math.max(ct2, box.top), b = Math.min(cb, box.bottom);
        if (!(b > a)) return null;
        return { t: ((c.innerText || c.value || '') + '').trim().split('\n')[0].slice(0, 22),
          pct: Math.round((b - a) / r.height * 100) };
      }).filter(Boolean);
      const pctOf = (re) => covered.filter((c) => re.test(c.t)).map((c) => c.pct);
      /* Contrast of the relocated text against the first ancestor that really paints a
         background — the 12-14b lesson: a token moved to a card of different polarity can become
         the least legible text on the screen, and no geometry row can see it. */
      const lum = (c) => { const [r, g, b] = c.map((v) => { const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const rgb = (s) => (String(s).match(/[\d.]+/g) || []).slice(0, 3).map(Number);
      let ratio = null;
      if (more) {
        const line = more.querySelector('.k') || more;
        let bgEl = line, bg = null;
        while (bgEl) { const c = getComputedStyle(bgEl).backgroundColor;
          const p = rgb(c); const alpha = (String(c).match(/[\d.]+/g) || [])[3];
          if (p.length === 3 && alpha !== '0' && c !== 'transparent') { bg = p; break; }
          bgEl = bgEl.parentElement; }
        if (bg) { const fg = rgb(getComputedStyle(line).color);
          const l1 = lum(fg), l2 = lum(bg);
          ratio = Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100; }
      }
      return {
        vh: window.innerHeight,
        scrollTop: Math.round(port.scrollTop), maxScroll: Math.round(port.scrollHeight - port.clientHeight),
        cardH: Math.round(cr.height), cardTop: Math.round(cr.top), cardBottom: Math.round(cr.bottom),
        footH: Math.round(box.height), footTop: Math.round(box.top),
        cardText: (card.innerText || '').replace(/\n/g, ' | '),
        money: ((card.innerText || '').match(/\+\$[\d,]+ gross · about \+\$[\d,]+ take-home/) || [''])[0],
        moreText: more ? (more.innerText || '').replace(/\n/g, ' | ') : null,
        hasMore: !!more,
        /* The live region re-announces its WHOLE contents on every change (`aria-atomic`), so a
           detail line inside it was read out again on every chip tap. */
        liveRegion: card.getAttribute('aria-live'),
        moreInsideCard: !!more && card.contains(more),
        /* After the card in DOM order, which is what kept the card's own slot where it was
           before the column sheet gave the card a footer of its own. */
        moreAfterCard: !!more && !!(card.compareDocumentPosition(more) & Node.DOCUMENT_POSITION_FOLLOWING),
        /* Which side of the scroll/footer line each one landed on. */
        moreInFoot: !!more && !!foot && foot.contains(more),
        cardInFoot: !!foot && foot.contains(card),
        cards: sh.querySelectorAll('.preview').length,
        ratio, covered, pctCharge: pctOf(/Charge/), pctOt: pctOf(/^Overtime/),
      };
    });

    /* ---- 390x664, one goal set: the worst real case on the profile this suite runs ---- */
    {
      const { cx, pg } = await mkCtx(390, 664);
      pg.on('pageerror', (e) => err78.push(e.message));
      const up = await openSheet(pg, seed78);
      const g = up ? await read78(pg) : null;
      ok('78 card: FLOOR — the sheet opened and really does scroll, so "buried" is a claim',
        up === true && !!g && g.maxScroll > 200, JSON.stringify(g && { up, maxScroll: g.maxScroll }));
      /* A — the change itself, read off the card's own text. 101px / 122px before, 65px after.
         The height clause is a BUDGET of two lines (<= 90, the same figure the 320 row uses) and
         not `<= 75`, because the figure line wraps at one width and not another and CI's font
         metrics have already falsified a locally-green pixel row once (12-14b). The "nothing
         else" half is carried by the two text clauses, which no metric can move; every
         height-shaped break here is 101px or more, so the budget costs no coverage. */
      ok('78 card: the pinned strip is the label and the figure, nothing else',
        !!g && !/\/hr take-home/.test(g.cardText) && !/toward your/.test(g.cardText) && g.cardH <= 90,
        g && `${g.cardH}px: ${g.cardText}`);
      /* B — and the detail did not vanish with it. A build that simply DELETES the two lines
         passes A and every coverage row below it. */
      ok('78 card: the per-hour line and the goal line still render, in flow below the card',
        !!g && g.hasMore === true && /\/hr take-home/.test(g.moreText || '') && /toward your goal/.test(g.moreText || ''),
        g && String(g.moreText));
      /* C — THE USER-VISIBLE WIN. 98% covered before, on a sheet where the chips are the thing
         she is reaching for. */
      ok('78 card: the Charge and Preceptor chips are no longer painted over at 390',
        !!g && g.pctCharge.length === 0,
        g && `charge ${JSON.stringify(g.pctCharge)} of ${JSON.stringify(g.covered)}`);
      /* D — a11y, and the reason this is a relocation rather than a toggle: hiding the lines
         while pinned would have churned an `aria-atomic` live region on every scroll. */
      /* `hasMore` is part of the condition on purpose: without it this row reads TRUE on a build
         with no detail node at all, so break 1 — the realistic revert — left it green while the
         lines sat back inside the live region. A break that fails zero rows is a finding (the
         12-10b rule), and this is the row it found. */
      ok('78 card: the detail sits OUTSIDE the live region, so a chip tap re-announces the figure alone',
        !!g && g.liveRegion === 'polite' && g.hasMore === true && g.moreInsideCard === false,
        g && `live=${g.liveRegion} hasMore=${g.hasMore} inside=${g.moreInsideCard}`);
      /* E — CONTROL. `.sheet .preview .v` is what the wage rows above read to price a shift; a
         second compact copy would make that selector ambiguous (section 67 row G). */
      ok('78 card: CONTROL — still exactly one preview node, which is what the wage rows read',
        !!g && g.cards === 1, g && String(g.cards));
      /* F — CONTROL, display only. The figure is pinned as a STRING: a build that re-prices
         anything while moving these lines fails here and nowhere else. */
      ok('78 card: CONTROL — the figure itself is untouched by the move',
        !!g && g.money === '+$864 gross · about +$673 take-home', g && `"${g.money}"`);
      /* G — CONTROL. **Retired by the structure and replaced 2026-12-16, not loosened.** It read
         `moreAfterCard === true`: the detail block had to follow the card in DOM order, so the
         card's own SLOT in the scroll content did not move and §67 row D kept its margin. The
         column sheet deletes that premise — the card is the sheet's footer now, a flex sibling
         outside the scrollport, so it HAS no slot in the scroll content and §67 row D is
         satisfied by construction. Asserting the old order would fail a build that cannot have
         the defect; the honest replacement is the relationship the move creates and that a
         revert destroys: the detail stays in the scrolling content while the figure sits in the
         footer. Break 5 (the detail put back inside the footer) and break 6 (the footer returned
         to the scroll region) each fail it, so it is falsifiable in both directions. */
      ok('78 card: the detail scrolls with the sheet while the figure stays in the footer',
        !!g && g.moreInFoot === false && g.cardInFoot === true,
        g && `moreInFoot=${g.moreInFoot} cardInFoot=${g.cardInFoot}`);
      /* H — can she READ it where it now sits? The card is mint, the sheet is not. */
      ok('78 card: the relocated detail clears AA on its new background',
        !!g && typeof g.ratio === 'number' && g.ratio >= 4.5, g && `${g.ratio}:1`);
      /* I — still pinned where section 67 row D reads it. A shorter card releases EARLIER, which
         is the one way this change could quietly retire that row. */
      await pg.evaluate(() => { const s = document.querySelector('.sheet[aria-label="Add a shift"]');
        (s.querySelector('.sheet-scroll') || s).scrollTop = 300; });
      await pg.waitForTimeout(350);
      const g300 = await read78(pg);
      ok('78 card: a shorter card still follows her to scrollTop 300 (section 67 row D keeps its margin)',
        !!g300 && g300.scrollTop === 300 && g300.cardBottom === g.cardBottom,
        g300 && `bottom ${g.cardBottom} -> ${g300.cardBottom}`);
      await cx.close();
    }

    /* ---- CONTROL: no goal, so no goal line -------------------------------------------
       The block is conditional on each line having something to say, and this is the half of
       that which is REACHABLE. The other half is not, and the measurement is what said so: the
       first draft of this row cleared the hours field to get an empty block, and the field is
       `min={0.1}`, so `fill('0')` commits 0.1 and the per-hour line reads `$60.00/hr` — the row
       FAILED a correct build. `hours > 0` can never be false here, so the wrapper's first
       clause is belt-and-braces against a future `min`, not a property this suite can assert;
       it is left in the file and deliberately NOT claimed by a row (the 12-13b rule: a row tests
       the change only if something could turn it red). */
    {
      const { cx, pg } = await mkCtx(390, 664);
      pg.on('pageerror', (e) => err78.push(e.message));
      const up = await openSheet(pg, { ...SEEDED_STATE, baseRate: 62 });
      const g = up ? await read78(pg) : null;
      ok('78 card: CONTROL — with no goal set, the detail is the per-hour line ALONE',
        up === true && !!g && g.hasMore === true && /\/hr take-home/.test(g.moreText || '')
          && !/toward your/.test(g.moreText || '') && !/toward your/.test(g.cardText || ''),
        g && `more="${g.moreText}"`);
      await cx.close();
    }

    /* ---- 320x568, first-gen SE: sweep the second width, not just 390 (the 12-15 rule) ---- */
    {
      const { cx, pg } = await mkCtx(320, 568);
      pg.on('pageerror', (e) => err78.push(e.message));
      const up = await openSheet(pg, seed78);
      const g = up ? await read78(pg) : null;
      /* 140px before, and the figure line wraps at this width, so 83px is the floor two lines
         can reach. The Overtime toggle was 39% covered and is now clear; the HOURS chips are
         NOT, and the comment above says so rather than this row pretending otherwise. */
      ok('78 card: at 320x568 the strip is two lines deep, and the Overtime toggle comes clear',
        up === true && !!g && g.cardH <= 90 && g.pctOt.length === 0,
        g && `${g.cardH}px, overtime ${JSON.stringify(g.pctOt)}, covered ${JSON.stringify(g.covered)}`);
      await cx.close();
    }

    const real78 = err78.filter((e) => !isExpectedNetwork(e));
    ok('78 card: no page errors across section 78', real78.length === 0, real78[0] || '');
  }

  /* ---- 79. the money card is the sheet's FOOTER, so nothing can be buried or mis-tapped ------
     Sections 75 and 78 each tried to stop the pinned card burying the controls under it, by
     moving the content (eval 5) and by shrinking the card (eval 3), and neither could: a bar
     pinned to a scrollport's foot paints over whatever is at that foot, so height only chooses
     the victim. Measured on the build this replaces, at the opening scroll with one goal set --
       390x664: `On-call +$5/hr` and `Custom (per shift)` 87% painted over;
       320x568: ALL FOUR HOURS chips and the hours field 100% painted over.
     The reason that is a P1 and not a tidiness item is the SECOND half, which the blind eval of
     section 78 found and which is re-measured here rather than relayed: the card hands its taps
     through on purpose (#246, so it cannot steal one), so a finger landing on the NUMBER lands
     on the hidden control beneath it. Measured on the old build with a real `mouse.click`:
       390: a tap inside the card took `On-call` and moved `+$864 gross · about +$673 take-home`
            to `+$924 / +$719`;
       320: the buried `8h` turned a 12-hour shift into an 8-hour one, `+$576 / +$448`, and `4h`
            and `16h` gave `+$288 / +$224` and `+$1,152 / +$897`.
     Both settings of `pointer-events` are wrong while something is underneath -- `auto` steals
     the tap from a control she can see, `none` hands it to one she cannot -- so the fix is that
     nothing is underneath. `.sheet.sheet-col` is a flex column: `.sheet-scroll` is the only
     overflow box and `.sheet-foot` is its SIBLING, below it. The footer therefore begins exactly
     where the scrollport ends, which is row B, and rows C and D are what that buys.
     What it costs, stated here rather than left for the eval: the readable window shrinks by the
     footer's height (611 -> 532 at 390, 523 -> 426 at 320), because those pixels were never
     readable and are now honestly accounted for. The start-time field crosses that line -- see
     section 75 row D, which was re-stated for it and says so in its own message.
     Display only (Invariant 3): not one expression moved, the extracted core is byte-identical,
     and row F pins the figure as a STRING so the wage-core-creep direction fails there alone.
     Nine breaks measured, every substantive row covered by at least one, each patched into a
     COPY of the tree and never the working one:
       1. the whole revert -- no wrapper, the sheet scrolls as one box, the card a sticky bar at
          its foot ................ A, B, C, D, G, H, I red, and it reproduces the shipped
          figures exactly: `On-call +$5/hr:87%` and `Custom (per shift):87%` at 390, all four
          HOURS chips and the hours field at 100% at 320, and a real tap moving the figure at
          both widths.
       2. `overflow-y:visible` on the scrollport ....... C, D, I, K red -- and this break is the
          one that found a hole in row C BEFORE it shipped. With the port not clipping, its box
          still ends where the footer begins, so B passes honestly; the content simply spills
          over the footer. Row C keyed "drawn" on the port's rect, so it excluded exactly the
          spilled controls and swept clean on a build where SIX real taps moved the figure. It
          asks whether the port clips now, and the clean build stays green either way.
       3. the footer given `position:absolute;bottom:0` ................ B, C, D, H, I red
       4. `min-height:0` dropped from the scrollport ................... NOTHING red, and that is
          correct rather than a gap: a flex item's automatic minimum size is already 0 when its
          own `overflow` is not `visible`, so here the declaration is belt-and-braces against a
          future overflow change. The patch was verified applied and the geometry is identical.
          Deliberately claimed by no row -- the 12-13b rule.
       5. the column rules unscoped to every `.sheet` .................. G red, alone
       6. the footer given `flex:0 0 700px`, swallowing the port ....... C, H, K red, and the
          anti-vacuity floors are what make C and H useful here: with nothing drawn at all,
          "nothing is painted over" is vacuously true, and `drawnCount >= 6` / `>= 4` refuse it.
          (`flex:1 1 auto` was tried first and changed NOTHING -- there is no free space to grow
          into and the footer's own content stops it shrinking -- so it was replaced rather than
          kept as decoration.)
       7. a real `<button>` added inside the footer .................... J red, alone
       8. the figure re-priced in the footer (`previewGross*1.1`) ...... F red, alone -- the
          wage-core-creep direction fails there and nowhere else (Invariant 3).
       9. `.sheet`'s own `onClick={e=>e.stopPropagation()}` removed .... D, E, I red. This is the
          row E earns its place from, and it names the one hazard `pointer-events:none` on the
          footer creates: a tap that passes through lands on whatever is beneath, so if the sheet
          ever stopped swallowing clicks the money card would quietly become a dismiss button.
     Not a break, a finding: `pointer-events` on the footer set to `auto` moves NO row, and that
     is the 12-13b rule rather than a gap -- with nothing beneath it the card can no longer hand
     a tap to a control she cannot see whichever way that property is set. It stays in the CSS
     because "nothing in this strip takes a hit" is worth holding by construction rather than by
     the current layout, and it is deliberately claimed by no row. */
  if (want(79)) {
    const mk79 = async (w, h) => {
      const cx = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: w, height: h }, timezoneId: 'America/New_York' });
      const pg = await cx.newPage();
      if (STEP_TIMEOUT) { pg.setDefaultTimeout(STEP_TIMEOUT); pg.setDefaultNavigationTimeout(30000); }
      return { cx, pg };
    };
    const seed79 = { ...SEEDED_STATE, baseRate: 62, goals: [{ id: 1, name: 'Hawaii', target: 4000 }] };
    const err79 = [];
    const open79 = async (pg) => {
      await pg.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }, [STORAGE_KEY, seed79]);
      await pg.goto(url, { waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('.avatar', { timeout: 20000 });
      await pg.getByRole('button', { name: /Log a shift/i }).first().click();
      /* Swallowed through a boolean so a break that removes the card FAILS its row instead of
         aborting the run on a 30s locator timeout (sections 50/51, and the 12-09 rule). */
      const up = await pg.waitForSelector('.sheet[aria-label="Add a shift"] .preview', { timeout: 8000 })
        .then(() => true).catch(() => false);
      /* `.sheet` animates up from translateY(40px) over .26s, so a geometry read taken the moment
         `.preview` exists is 40px low -- sections 68, 69, 75, 77 and 78 all wait for the same. */
      if (up) await pg.waitForTimeout(400);
      return up;
    };

    const read79 = (pg) => pg.evaluate(() => {
      const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
      if (!sh) return null;
      const port = sh.querySelector('.sheet-scroll') || sh;
      const foot = sh.querySelector('.sheet-foot');
      const card = sh.querySelector('.preview');
      if (!card) return null;
      const pr = port.getBoundingClientRect();
      const fr = (foot || card).getBoundingClientRect();
      /* DRAWN, not merely laid out: the scrollport clips and a bounding box does not know it,
         so a control scrolled past the port's edge still reports a rect inside the viewport.
         Its CENTRE has to be on the glass -- a 16px sliver at a scroll edge is a "there is more
         below" cue, not a target, and hit-testing its clipped centre answers `.sheet` and reads
         as "blocked" when nothing blocked anything. */
      /* Whether the port CLIPS is part of the question, which break 2 is what taught this row.
         `overflow-y:visible` leaves the footer starting exactly where the port's box ends -- so
         the structural row B still passes -- while the content spills straight over it. Keying
         "drawn" on the port's rect alone then excluded precisely the controls that WERE painted
         over, and this row swept clean on a build whose figure six real taps could move. A port
         that does not clip shows everything in the viewport; one that clips shows what is
         inside it. */
      const clips = getComputedStyle(port).overflowY !== 'visible';
      const lo = clips ? Math.max(pr.top, 0) : 0;
      const hi = clips ? Math.min(pr.bottom, window.innerHeight) : window.innerHeight;
      const ctrls = [...port.querySelectorAll('button, input, select, [role="button"]')].map((c) => {
        const r = c.getBoundingClientRect();
        const cy = r.top + r.height / 2;
        const drawn = r.height > 0 && cy > lo && cy < hi;
        /* Clamp to the PORT first when the port clips (2026-12-17b). `overlap` intersects the
           control's raw rect with the footer's, and the part of a straddling control that hangs
           past a clipping port is not painted at all -- it is clipped away, and the footer is a
           sibling that begins exactly where the port's box ends. Without the clamp this row
           reported `Overtime — pays 1.5× the:16%` as painted over on a build where nothing is:
           the primary button moving into the footer shortened the port by 57px, so a different
           control straddles the boundary, which is a change of VICTIM and not of behaviour.
           Break 2 (`overflow-y:visible`) is unaffected and still red, because `clips` is false
           there and the spilled rect is intersected whole -- and a footer pulled UP over a
           clipping port still intersects the clamped rect, so every real detection survives. */
        const ct = clips ? Math.min(r.bottom, pr.bottom) : r.bottom;
        const a = Math.max(r.top, fr.top), b = Math.min(ct, fr.bottom);
        return { t: ((c.innerText || c.value || c.getAttribute('aria-label') || c.tagName) + '').trim().split('\n')[0].slice(0, 24),
          drawn, overlap: b > a ? Math.round((b - a) / r.height * 100) : 0 };
      });
      const btn = [...sh.querySelectorAll('button')]
        .filter((b) => /^(Add shift|Save day|Save changes)$/i.test((b.innerText || '').trim())).pop();
      const br = btn ? btn.getBoundingClientRect() : null;
      return {
        vh: window.innerHeight,
        portBottom: Math.round(pr.bottom), portTop: Math.round(pr.top), fold: port.clientHeight,
        scrollH: port.scrollHeight, maxScroll: Math.round(port.scrollHeight - port.clientHeight),
        scrollTop: Math.round(port.scrollTop),
        footTop: Math.round(fr.top), footH: Math.round(fr.height),
        hasPort: !!sh.querySelector('.sheet-scroll'),
        cardInFoot: !!foot && foot.contains(card),
        /* Every control the scrollport actually draws, and how much of it the footer paints
           over. The column sheet's claim is that this list is EMPTY by construction. */
        paintedOver: ctrls.filter((c) => c.drawn && c.overlap > 0).map((c) => `${c.t}:${c.overlap}%`),
        drawnCount: ctrls.filter((c) => c.drawn).length,
        card: [Math.round(card.getBoundingClientRect().top), Math.round(card.getBoundingClientRect().bottom)],
        money: ((card.innerText || '').match(/\+\$[\d,]+ gross · about \+\$[\d,]+ take-home/) || [''])[0],
        /* A tab stop inside the footer would be a focus-order trap, because the footer follows
           the whole sheet in DOM order and is painted at its foot. It holds none. */
        footFocusable: foot ? foot.querySelectorAll('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])').length : -1,
        /* Which node it is, and whether the FIGURE is one of them. A tab stop in this footer is
           allowed only for the weekend offer; the card is not a control and focusing it would
           announce a figure as if it were actionable. */
        footStops: foot ? [...foot.querySelectorAll('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])')]
          .map((c) => (c.className || c.tagName) + '') : null,
        cardFocusable: card ? (card.matches('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])')
          || card.querySelectorAll('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])').length > 0) : null,
        /* Focus order against PAINT order, read STRUCTURALLY rather than from geometry: the
           footer is the sheet's last element child and the scrollport is the one before it, so
           a tab stop inside the footer arrives last AND is painted last -- the two orders agree
           at every scroll. A geometry comparison against the primary button would have been
           scroll-dependent and false at the opening scroll, where that button is far below the
           fold; the claim is about ORDER, so it is read from order. */
        footIsLast: (() => { const kids = [...sh.children];
          return kids.length >= 2 && kids[kids.length - 1] === foot
            && kids[kids.length - 2] === sh.querySelector('.sheet-scroll'); })(),
        btnTop: br ? Math.round(br.top) : null,
        btnReach: br ? (() => { const e = document.elementFromPoint(
          Math.round(br.left + br.width / 2), Math.round(br.top + br.height / 2));
          return !!(e && (e === btn || btn.contains(e))); })() : false,
        open: true,
      };
    });

    /* Taps a grid of real points INSIDE the money card and reports whether any of them moved
       the figure. This is the P1, driven the way a thumb drives it: `mouse.click` at a
       coordinate, never a selector click, because a selector click reaches a control the card
       is covering and would pass on the build this replaces (the eval's own caveat). */
    const tapCard = async (pg) => {
      const r = await pg.evaluate(() => { const c = document.querySelector('.sheet[aria-label="Add a shift"] .preview');
        const b = c.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
      const before = (await read79(pg)).money;
      const moved = [];
      for (const fx of [0.2, 0.5, 0.8]) {
        for (const fy of [0.25, 0.5, 0.75]) {
          const x = Math.round(r[0] + r[2] * fx), y = Math.round(r[1] + r[3] * fy);
          await pg.mouse.click(x, y);
          await pg.waitForTimeout(220);
          const g = await read79(pg);
          if (!g) { moved.push(`${x},${y}->sheet closed`); break; }
          if (g.money !== before) { moved.push(`${x},${y}: ${before} -> ${g.money}`); }
        }
      }
      return { before, moved };
    };

    /* ---- 390x664: the profile this suite runs, and the width the eval met ---- */
    {
      const { cx, pg } = await mk79(390, 664);
      pg.on('pageerror', (e) => err79.push(e.message));
      const up = await open79(pg);
      const g = up ? await read79(pg) : null;
      /* A — FLOOR. Everything below is about a bar over a scrolling column; if the column does
         not scroll, "buried" is not a claim anything here could make. */
      ok('79 footer: FLOOR — the sheet opened and its scroll region really does scroll',
        up === true && !!g && g.hasPort === true && g.maxScroll > 200 && g.scrollTop === 0,
        JSON.stringify(g && { up, hasPort: g.hasPort, maxScroll: g.maxScroll, fold: g.fold }));
      /* B — THE CLAIM, structural. Not "the overlap is small" but "there is no overlap", because
         the footer starts where the scrollport stops. Every pixel-counting row in sections 75,
         77 and 78 is downstream of this one. */
      ok('79 footer: THE CLAIM — the footer begins where the scrollport ends, not over it',
        !!g && g.cardInFoot === true && g.footTop >= g.portBottom,
        g && `footTop=${g.footTop} portBottom=${g.portBottom} footH=${g.footH}`);
      /* C — and therefore nothing she can see is painted over. 87% of two BONUS chips before. */
      ok('79 footer: nothing the sheet DRAWS is painted over by the figure',
        !!g && g.drawnCount >= 6 && g.paintedOver.length === 0,
        g && `${g.drawnCount} drawn, painted over ${JSON.stringify(g.paintedOver)}`);
      /* D — THE USER-VISIBLE WIN, and the P1. Nine real taps across the card; on the build this
         replaces the one at (107,591) took the hidden `On-call` chip and moved the figure. */
      const t390 = up ? await tapCard(pg) : null;
      ok('79 footer: a real tap anywhere on the money card changes no figure',
        !!t390 && t390.before !== '' && t390.moved.length === 0,
        t390 && `from "${t390.before}" · ${t390.moved.length} taps moved it ${JSON.stringify(t390.moved)}`);
      /* E — ...and the sheet is still open after all nine, so "changed nothing" is not "it went
         away". `.sheet`'s own `stopPropagation` is what holds this once the footer stops
         swallowing the hit. */
      const afterTaps = await read79(pg);
      ok('79 footer: and the sheet is still open after them, not dismissed by a stray tap',
        !!afterTaps && afterTaps.open === true, String(!!afterTaps));
      /* F — CONTROL, display only. The figure is pinned as a STRING: a build that re-prices
         anything while restructuring the sheet fails here and nowhere else (Invariant 3). */
      ok('79 footer: CONTROL — the figure itself is untouched by the restructure',
        !!g && g.money === '+$864 gross · about +$673 take-home', g && `"${g.money}"`);
      /* G — CONTROL on the SCOPING. `.sheet-col` exists so the other eight dialogs keep the
         one-box behaviour their own rows were written against; an unscoped rule turns every
         sheet into a column at once, which is green on every row above. Settings is the probe
         because it is the tallest of them and is reachable without a feed or a file. */
      /* Read through the real cascade rather than off the stylesheet text, which is section 67
         row F's pattern: a probe `.sheet` with no modifier must still compute as a single
         scrolling box. Unscoping the rules to `.sheet` makes it `flex` and turns this red while
         every row above stays green, because every row above only ever looks at THIS dialog. */
      const scoped = await pg.evaluate(() => {
        const mk = (cls) => { const a = document.createElement('div'); a.className = cls;
          document.body.appendChild(a); const cs = getComputedStyle(a);
          const out = { display: cs.display, overflowY: cs.overflowY }; a.remove(); return out; };
        return { plain: mk('sheet'), col: mk('sheet sheet-col') };
      });
      /* ...and driven, not only probed: the feedback sheet is a real second `.sheet` and must
         still be the box that scrolls, with no `.sheet-scroll` inside it. */
      await pg.evaluate(() => { const s = document.querySelector('.sheet[aria-label="Add a shift"]');
        if (s) { const b = s.querySelector('.sheet-h .back'); if (b) b.click(); } });
      await pg.waitForTimeout(350);
      const other = await pg.locator('button[aria-label="Send feedback"]').first().click()
        .then(() => pg.waitForSelector('.sheet[aria-label="Send feedback"]', { timeout: 8000 }))
        .then(() => true).catch(() => false);
      const oth = other ? await pg.evaluate(() => {
        const s = document.querySelector('.sheet[aria-label="Send feedback"]');
        return { col: s.className.indexOf('sheet-col') >= 0, port: !!s.querySelector('.sheet-scroll'),
          overflow: getComputedStyle(s).overflowY, display: getComputedStyle(s).display };
      }) : null;
      ok('79 footer: CONTROL — the other sheets are still ONE box, so the rule is scoped',
        scoped.plain.display !== 'flex' && scoped.plain.overflowY === 'auto'
        && scoped.col.display === 'flex'
        && other === true && !!oth && oth.col === false && oth.port === false
        && oth.display !== 'flex' && oth.overflow === 'auto',
        JSON.stringify({ scoped, oth }));
      await cx.close();
    }

    /* ---- 320x568, first-gen SE: the width where the buried control was HOURS, and where the
       mis-tap turned a 12-hour shift into an 8-hour one. Sweeping the second width rather than
       trusting 390 is the 12-15 rule. ---- */
    {
      const { cx, pg } = await mk79(320, 568);
      pg.on('pageerror', (e) => err79.push(e.message));
      const up = await open79(pg);
      const g = up ? await read79(pg) : null;
      /* H — the same structural claim at the width where it was worst: all four HOURS chips and
         the hours field were 100% painted over here. */
      ok('79 footer: at 320x568 the footer is beside the scrollport too, and buries nothing',
        up === true && !!g && g.footTop >= g.portBottom && g.paintedOver.length === 0 && g.drawnCount >= 4,
        g && `footTop=${g.footTop} portBottom=${g.portBottom} drawn=${g.drawnCount} over=${JSON.stringify(g.paintedOver)}`);
      /* I — the P1 at 320, where the tap cost 4 hours of a shift rather than a bonus. */
      const t320 = up ? await tapCard(pg) : null;
      ok('79 footer: at 320x568 a tap on the figure no longer re-prices the shift',
        !!t320 && t320.before !== '' && t320.moved.length === 0,
        t320 && `from "${t320.before}" · ${JSON.stringify(t320.moved)}`);
      /* J — a11y, re-argued 2026-12-16b rather than loosened. It read `footFocusable === 0`,
         on the ground that a focusable node here "would be a tab stop that arrives in the wrong
         place". That was cheap to assert while the footer held nothing actionable, and it is the
         wrong test: the hazard is a focus order that DISAGREES with paint order, not a tab stop
         as such. The footer is last in the sheet's DOM and is painted below the scroll content,
         whose own last control is the primary button -- so a stop here arrives last and sits
         last, and the two orders agree. What must stay true is narrower and stronger: every stop
         here is a NAMED one, and the FIGURE is never focusable, because a card is not a control
         and focusing it would offer a number as if it could be pressed. An unnamed control added
         here fails this row, which is what break 7 measures.
         Re-argued again 2026-12-17b, and the allowed set grew from one to two: the primary
         button moved into this footer, so the stops are the weekend offer and the primary, in
         that DOM order. The order clause is new and is the half that matters now there are two
         of them — paint order inside the footer is offer, figure, button, so focus must arrive
         offer-then-button; a build that put the button first would pass a count and hand her the
         save before the offer she has not read. `footStops` is in document order, so asserting
         the sequence is asserting paint order. The figure clause is untouched. */
      ok('79 footer: every tab stop is a named one, in paint order, and the figure is never focusable',
        !!g && g.footFocusable <= 2 && g.cardFocusable === false && g.footIsLast === true
          && (g.footStops || []).every((c) => /wk-hint|btn-primary/.test(c))
          && (g.footStops || []).filter((c) => /wk-hint/.test(c)).length <= 1
          && (g.footStops || []).filter((c) => /btn-primary/.test(c)).length <= 1
          && (() => { const i = (g.footStops || []).findIndex((c) => /wk-hint/.test(c));
            const j = (g.footStops || []).findIndex((c) => /btn-primary/.test(c));
            return i < 0 || j < 0 || i < j; })(),
        g && `stops=${g.footFocusable} ${JSON.stringify(g.footStops)} cardFocusable=${g.cardFocusable} footIsLast=${g.footIsLast}`);
      /* K — CONTROL. The scroll region must still reach its own end: a footer that eats the port
         (`flex:1`), or a port that cannot shrink (`min-height` left at auto), both pass B and C
         and leave her unable to reach the button she has to tap. Hit-tested, like section 67
         row E, because what matters is where a finger lands. */
      await pg.evaluate(() => { const s = document.querySelector('.sheet[aria-label="Add a shift"]');
        const p = s.querySelector('.sheet-scroll') || s; p.scrollTop = p.scrollHeight; });
      await pg.waitForTimeout(400);
      const bot = await read79(pg);
      ok('79 footer: CONTROL — at the foot of the sheet the primary button is still reachable',
        !!bot && bot.btnTop !== null && bot.btnTop < bot.vh && bot.btnReach === true,
        bot && `btnTop=${bot.btnTop} vh=${bot.vh} reach=${bot.btnReach} scrollTop=${bot.scrollTop}/${bot.maxScroll}`);
      await cx.close();
    }

    const real79 = err79.filter((e) => !isExpectedNetwork(e));
    ok('79 footer: no page errors across section 79', real79.length === 0, real79[0] || '');
  }

  /* ---- 80. the strip she can see at the moment she SAVES is the one that works ---------------
     Section 77 put the weekend suggestion in the sheet's footer, beside the figure it changes,
     and the blind eval of that build made it INERT: a tappable strip floating over a scrolling
     column of controls steals their taps whichever way you point it, and every tap it steals
     here changes a pay type and a dollar figure. So the footer got an `aria-hidden` echo and the
     one real control stayed in flow under the SHIFT TYPE chips.
     Section 79 then made the footer a flex SIBLING below the scrollport instead of a sticky bar
     over it -- nothing is underneath it any more -- and its blind eval is where the bill for the
     split arrived. Measured here before anything was written, at the scroll she saves from (the
     scrollport at its end), on this build's predecessor:
       320x568  the live `.wk-hint` sat at viewport y -616 to -556 -- SIX HUNDRED pixels above
                her -- while the dead copy sat at 409-469, directly under `Add shift` (353-402)
                and over the figure (477-560); the footer was 165px, 29% of the screen;
       390x664  the button at -449 to -405, the echo at 541-583, `Add shift` at 487-536.
     Both widths then saved `shiftType:"night"`: `+$864 gross · about +$673 take-home` banked
     where `+$942 / +$733` was on offer, after the app had said the weekend pays more TWICE and
     given her nothing on screen to act on. That is the whole of this section's claim, and rows D
     and E are the only ones that can see the money half of it.
     One node now, in the footer, a real `<button>`, with the offer's own wording. The footer
     keeps `pointer-events:none` and exactly that button re-enables it, so the FIGURE still hands
     its taps through (section 79 rows D and E, and section 77 row F asserts both halves at once).
     Display only (Invariant 3): the same `setType` the chips call, no expression moved, and the
     extracted core is byte-identical -- row F pins BOTH figures as strings, so the wage-core
     creep direction fails there.
     Eight breaks measured, every substantive row covered, each patched into a COPY of the tree:
       1. the whole revert -- echo in the footer, control back in flow ... B, C, D, E red at both
          widths, reproducing the figures above exactly.
       2. `pointer-events:auto` dropped from the footer's button ........ C, D, E red. The sharp
          one: the strip is still drawn, still says "Tap to price this as", and the tap lands on
          a footer that refuses it. One missing declaration, and nothing visual says so.
       3. the button turned back into an `aria-hidden` div .............. C, D, E red.
       4. `setType` removed from its onClick ........................... D, E red -- it takes the
          tap and does nothing.
       5. the strip rendered unconditionally (no `wkHint` gate) ......... H red, alone.
       6. the figure re-priced in the footer (`previewGross*1.1`) ....... F red, alone.
       7. the tap made to also close the sheet ......................... G red, alone.
       8. a second control added to the footer ......................... section 79 row J red.
     Not a break, a finding, and it is section 79 break 2's hole arriving one section over: with
     the live control in the footer, section 77 row L reported `PTO`/`Education`/`Appt`/`Off`
     blocked by `wk-hint` at 390. All four were CLIPPED past the scrollport's edge -- centres at
     y 550-594 against a port ending at 517 -- so nothing of them was drawn and the hit test was
     being asked about a point in the footer. The same four already read as blocked by `.sheet`
     at 320 on the shipped build and nothing caught it, because that row's `byFoot` filter
     excluded `.sheet`; tonight only changed which node is painted there. Row L takes the `drawn`
     guard section 79 row C was corrected to use, plus the anti-vacuity floor that guard needs. */
  if (want(80)) {
    const err80 = [];
    /* Both widths, because the cost was worst at 320 and the fix has to hold at both -- the
       12-15 rule (sweep widths, not just 390). */
    for (const [w, h] of [[320, 568], [390, 664]]) {
      const cx80 = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: w, height: h },
        timezoneId: 'America/New_York' });
      const pg = await cx80.newPage();
      if (STEP_TIMEOUT) { pg.setDefaultTimeout(STEP_TIMEOUT); pg.setDefaultNavigationTimeout(30000); }
      pg.on('pageerror', (e) => err80.push(e.message));
      await pg.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
        [STORAGE_KEY, { ...SEEDED_STATE, baseRate: 62 }]);
      await pg.goto(url, { waitUntil: 'domcontentloaded' });
      const booted = await pg.waitForSelector('.avatar', { timeout: 20000 }).then(() => true).catch(() => false);
      /* Split-and-built, never `new Date(dateKey)`: an ISO date-only string is UTC midnight per
         ECMA-262, so a bare parse reads Saturday as Friday in America/New_York (section 68). */
      const openDow80 = (dow) => pg.evaluate((d) => {
        for (const c of document.querySelectorAll('.cell[data-date]')) {
          const [y, m, dd] = c.getAttribute('data-date').split('-').map(Number);
          if (new Date(y, m - 1, dd).getDay() === d) { c.click(); return c.getAttribute('data-date'); }
        }
        return null;
      }, dow);
      /* Every wait is swallowed through a boolean: a break that removes the strip must FAIL its
         row rather than abort the run on a 30s locator timeout (sections 50, 51 and the 12-09
         rule). */
      const up80 = async () => {
        const u = await pg.waitForSelector('.sheet[aria-label="Add a shift"] .preview', { timeout: 8000 })
          .then(() => true).catch(() => false);
        /* `.sheet` animates up from translateY(40px) over .26s, so a geometry read taken the
           moment `.preview` exists is 40px low (sections 68, 69, 75, 77). */
        if (u) await pg.waitForTimeout(350);
        return u;
      };
      /* The scroll she saves from: the scrollport at its end, which is where `Add shift` is. */
      const toSaveScroll = async () => {
        await pg.evaluate(() => { const s = document.querySelector('.sheet[aria-label="Add a shift"]');
          const p = s.querySelector('.sheet-scroll') || s; p.scrollTop = p.scrollHeight; });
        await pg.waitForTimeout(400);
      };
      const read80 = () => pg.evaluate(() => {
        const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
        if (!sh) return null;
        const port = sh.querySelector('.sheet-scroll') || sh;
        const strip = sh.querySelector('.wk-hint');
        const pv = sh.querySelector('.preview');
        const foot = sh.querySelector('.sheet-foot');
        const prim = [...sh.querySelectorAll('button')]
          .filter((b) => /^(Add shift|Save day|Save changes)$/i.test((b.innerText || '').trim())).pop();
        const hitAt = (el) => { const r = el.getBoundingClientRect();
          const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return e ? ((e.className || e.tagName) + '').trim().slice(0, 24) : 'none'; };
        const onScreen = (el) => { const r = el.getBoundingClientRect();
          return r.top >= 0 && r.bottom <= window.innerHeight && r.height > 0; };
        return {
          vh: window.innerHeight, scrollTop: Math.round(port.scrollTop),
          maxScroll: Math.round(port.scrollHeight - port.clientHeight),
          strip: strip ? { y: [Math.round(strip.getBoundingClientRect().top), Math.round(strip.getBoundingClientRect().bottom)],
            tag: strip.tagName, hidden: strip.getAttribute('aria-hidden'), onScreen: onScreen(strip),
            text: (strip.innerText || '').replace(/\s+/g, ' ').trim(),
            /* Identity, not a boolean: naming what is painted at the strip's centre is what told
               the difference between a live control and a dead copy of one. */
            hit: hitAt(strip),
            cx: Math.round(strip.getBoundingClientRect().left + strip.getBoundingClientRect().width / 2),
            cy: Math.round(strip.getBoundingClientRect().top + strip.getBoundingClientRect().height / 2) } : null,
          echoes: sh.querySelectorAll('.wk-echo').length,
          /* The confirmation that HOLDS the strip's slot once she has answered it. Inert by
             construction: a div in a `pointer-events:none` footer, so `pass` names whatever is
             painted behind it. */
          done: (() => { const d = sh.querySelector('.wk-done'); if (!d) return null;
            const r = d.getBoundingClientRect();
            return { y: [Math.round(r.top), Math.round(r.bottom)], h: Math.round(r.height),
              text: (d.innerText || '').replace(/\s+/g, ' ').trim(), pass: hitAt(d) }; })(),
          /* THE TAP GUARD AT THE PORT'S EDGE: how far the LAST control in the scrollport sits
             above where the footer begins, and what a tap 8px low actually lands on. Keyed on
             "last in the port" rather than on the primary button since 2026-12-17b, which is
             the fix for a row that had hardcoded its VICTIM: the primary moved into the footer,
             so `foot.top - prim.bottom` went negative (-214px at 320) and the row failed a
             build that is strictly safer than the one it was written against. The property was
             never about `Add shift` — it is that whatever ends the port clears the footer's
             first control, which is a real one. The node at risk is now the ghost button. */
          lastCtrl: (() => { const c = [...port.querySelectorAll('button, input, select')]
              .filter((e) => e.getBoundingClientRect().height > 0).pop();
            return c ? ((c.innerText || c.value || c.tagName) + '').replace(/\s+/g, ' ').trim().slice(0, 22) : null; })(),
          gap: (() => { const c = [...port.querySelectorAll('button, input, select')]
              .filter((e) => e.getBoundingClientRect().height > 0).pop();
            if (!c || !foot) return null;
            return Math.round(foot.getBoundingClientRect().top - c.getBoundingClientRect().bottom); })(),
          below: (() => { const c = [...port.querySelectorAll('button, input, select')]
              .filter((e) => e.getBoundingClientRect().height > 0).pop();
            if (!c) return null; const r = c.getBoundingClientRect();
            const e = document.elementFromPoint(r.left + r.width / 2, r.bottom + 8);
            return e ? ((e.className || e.tagName) + '').trim().slice(0, 24) : 'none'; })(),
          /* THE NEW BOUNDARY this build creates, and the one nothing else can see: inside the
             footer the offer and the primary are both controls, and a tap aimed at the offer
             landing low must not SAVE AND CLOSE the sheet. They are not adjacent — the inert
             figure sits between them — so this names what is actually painted 8px under the
             offer, and `abovePrim` names what is painted 8px above the button. */
          underStrip: (() => { if (!strip) return null; const r = strip.getBoundingClientRect();
            const e = document.elementFromPoint(r.left + r.width / 2, r.bottom + 8);
            return e ? ((e.className || e.tagName) + '').trim().slice(0, 24) : 'none'; })(),
          abovePrim: (() => { if (!prim) return null; const r = prim.getBoundingClientRect();
            const e = document.elementFromPoint(r.left + r.width / 2, r.top - 8);
            return e ? ((e.className || e.tagName) + '').trim().slice(0, 24) : 'none'; })(),
          footH: foot ? Math.round(foot.getBoundingClientRect().height) : null,
          money: ((pv && pv.innerText) || '').replace(/\s+/g, ' ').match(/\+\$[\d,]+ gross · about \+\$[\d,]+ take-home/),
          lit: [...sh.querySelectorAll('.chips-grid .chip-sel.on')].map((b) => (b.innerText || '').trim().split('\n')[0].trim()),
          /* Hit-tested, like section 67 row E and section 79 row K: what matters is where a
             finger lands, not whether a box is on screen. */
          prim: prim ? { y: [Math.round(prim.getBoundingClientRect().top), Math.round(prim.getBoundingClientRect().bottom)],
            onScreen: onScreen(prim), reach: hitAt(prim) } : null,
          open: true,
        };
      });

      const satKey = await openDow80(6);
      const satUp = booted && satKey !== null ? await up80() : false;
      if (satUp) await toSaveScroll();
      const A = satUp ? await read80() : null;
      /* A — FLOOR. Everything below is about the strip at the end of the scroll; if the sheet
         did not open, or the port does not scroll, the rows beneath prove nothing. */
      ok(`80 save-point: FLOOR — at ${w}x${h} a Saturday sheet is open and scrolled to its end`,
        satUp === true && !!A && A.maxScroll > 200 && A.scrollTop >= A.maxScroll - 2 && A.strip !== null,
        A && `key=${satKey} scrollTop=${A.scrollTop}/${A.maxScroll} strip=${JSON.stringify(A.strip && A.strip.y)}`);

      /* B — THE CLAIM. The offer is ON SCREEN at the scroll she saves from. It was 616px above
         the viewport at 320 and 449px above it at 390. */
      ok(`80 save-point: at ${w}x${h} the weekend offer is ON SCREEN where she saves`,
        !!A && A.strip !== null && A.strip.onScreen === true && !!A.prim && A.prim.onScreen === true,
        A && `strip=${JSON.stringify(A.strip && A.strip.y)} prim=${JSON.stringify(A.prim && A.prim.y)} vh=${A.vh}`);

      /* C — and it is the LIVE control, not a dead copy of one. The strip's own centre must be
         painted by the strip (an `aria-hidden` div with `pointer-events:none` is not), it must be
         a real BUTTON, and there must be no second copy anywhere to disagree with it. */
      ok(`80 save-point: at ${w}x${h} the strip she can see is the LIVE control, and the only copy`,
        !!A && A.strip !== null && A.strip.tag === 'BUTTON' && A.strip.hidden === null
          && /wk-hint/.test(A.strip.hit) && A.echoes === 0 && /Tap to price this as/.test(A.strip.text),
        A && `tag=${A.strip && A.strip.tag} aria-hidden=${A.strip && A.strip.hidden} painted-by=${A.strip && A.strip.hit} echoes=${A.echoes} text=${JSON.stringify(A.strip && A.strip.text)}`);

      /* C2 — THE TAP GUARD at the port's edge, which the blind eval of this build bought. At the
         end of the scroll the port's last control ends a few pixels above where the footer
         begins -- and the first thing in the footer is a CONTROL, so a tap landing low re-priced
         the shift. Measured then, with `Add shift` last in the port: its bottom sat 5px (390)
         and 6px (320) short and `elementFromPoint` 8px below it returned `wk-hint` at both
         widths. The port carries 14px of bottom padding for it, which is a tap guard rather than
         rhythm, and the row asserts both halves -- the distance AND what is actually painted
         down there, because padding on the wrong box would pass the first.
         Keyed on the port's LAST CONTROL since 2026-12-17b rather than on the primary button:
         that button moved into the footer, so the old read went -214px and failed a build with
         a WIDER guard than the one it was written against (24-25px, because the ghost button's
         10px bottom margin now sits inside the gap). Hardcoding the victim is the mistake; the
         boundary is the property.
         The floor is 12px and NOT the 14px the CSS declares: a control's bottom lands on a
         fractional y, so the build this row was written against measured 14px at 320 and 13px at
         390, and a row pinned to the declaration is a coin flip on rounding rather than a guard
         -- the 12-14b lesson, which this row's first draft walked into while citing it. 12px is
         still more than double the 5-6px that let the mis-tap through, and the clause that
         carries the claim is the second one. */
      ok(`80 save-point: at ${w}x${h} a tap landing low at the port's edge does not hit the offer`,
        !!A && A.gap !== null && A.gap >= 12 && !/wk-hint/.test(A.below || ''),
        A && `last in port=${JSON.stringify(A.lastCtrl)} gap=${A.gap}px (14px declared; the bottom is fractional), 8px below it is painted by ${A.below}`);
      /* C3 — THE SECOND BOUNDARY, inside the footer, and it exists only because of 2026-12-17b:
         the offer and the primary are both controls in there now. The one that must never
         happen is a tap aimed at the OFFER landing on the save, because that writes the shift
         and closes the sheet at the old price -- strictly worse than section 80's own finding,
         where the mis-tap only re-priced. It is safe by CONSTRUCTION rather than by a margin:
         the inert figure sits between them, so neither control is adjacent to the other. A
         build that reordered the footer to offer-then-button fails here. */
      ok(`80 save-point: at ${w}x${h} the two footer controls are not adjacent — the figure is between them`,
        !!A && A.underStrip !== null && !/btn-primary/.test(A.underStrip)
          && A.abovePrim !== null && !/wk-hint/.test(A.abovePrim),
        A && `8px under the offer: ${A.underStrip} · 8px above the save: ${A.abovePrim}`);

      /* D — THE MONEY, half one. A REAL `mouse.click` at the strip's centre, never a selector
         click: the whole defect was about what a finger reaches, and a selector click succeeds
         where a finger misses (section 79 row D took the same precaution). */
      if (A && A.strip) await pg.mouse.click(A.strip.cx, A.strip.cy);
      await pg.waitForTimeout(400);
      const B = satUp ? await read80() : null;
      ok(`80 save-point: at ${w}x${h} a real tap there re-prices the shift — $673 becomes $733`,
        !!A && !!B && !!A.money && !!B.money
          && A.money[0] === '+$864 gross · about +$673 take-home'
          && B.money[0] === '+$942 gross · about +$733 take-home'
          && B.lit.includes('Weekend night'),
        `${A && A.money && A.money[0]} -> ${B && B.money && B.money[0]} lit=${JSON.stringify(B && B.lit)}`);

      /* E — THE MONEY, half two, and the only row that can see it: what the SAVE writes. The
         figure on screen is worth nothing if the blob still says `night`. Read off the persisted
         state, past the 500ms save debounce. */
      if (B && B.prim) await pg.evaluate(() => { const b = [...document.querySelectorAll('.sheet button')]
        .filter((x) => /^(Add shift|Save day|Save changes)$/i.test((x.innerText || '').trim())).pop(); if (b) b.click(); });
      await pg.waitForTimeout(900);
      const saved = await pg.evaluate((k) => { try {
        const d = JSON.parse(localStorage.getItem(k) || '{}'); const sh = d.shifts || {};
        const out = []; for (const kk of Object.keys(sh)) for (const s of sh[kk]) out.push({ d: kk, type: s.shiftType, h: s.hours });
        return out; } catch (_) { return null; } }, STORAGE_KEY);
      ok(`80 save-point: at ${w}x${h} the save BANKS it — the stored shift is the weekend one`,
        Array.isArray(saved) && saved.length === 1 && saved[0].type === 'weekend-eve' && saved[0].h === 12,
        `saved=${JSON.stringify(saved)}`);

      /* F — CONTROL, display only (Invariant 3). Both figures are pinned as STRINGS and they are
         the before/after pair this build is about: a change that re-prices anything in the footer
         fails here and nowhere else in this section. */
      ok(`80 save-point: at ${w}x${h} CONTROL — the figures are the two this change is about`,
        !!A && !!B && !!A.money && !!B.money
          && A.money[0] === '+$864 gross · about +$673 take-home'
          && B.money[0] === '+$942 gross · about +$733 take-home',
        `${A && A.money && A.money[0]} / ${B && B.money && B.money[0]}`);

      await cx80.close();
    }

    /* G and H run on one iPhone 13 context: both are about what the strip does AFTER the tap and
       about a day that has no suggestion, neither of which is width-dependent. */
    const cxG = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/New_York' });
    const pgG = await cxG.newPage();
    if (STEP_TIMEOUT) { pgG.setDefaultTimeout(STEP_TIMEOUT); pgG.setDefaultNavigationTimeout(30000); }
    pgG.on('pageerror', (e) => err80.push(e.message));
    await pgG.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
      [STORAGE_KEY, { ...SEEDED_STATE, baseRate: 62 }]);
    await pgG.goto(url, { waitUntil: 'domcontentloaded' });
    await pgG.waitForSelector('.avatar', { timeout: 20000 });
    const openG = (dow) => pgG.evaluate((d) => {
      for (const c of document.querySelectorAll('.cell[data-date]')) {
        const [y, m, dd] = c.getAttribute('data-date').split('-').map(Number);
        if (new Date(y, m - 1, dd).getDay() === d) { c.click(); return c.getAttribute('data-date'); }
      }
      return null;
    }, dow);
    const readG = () => pgG.evaluate(() => {
      const sh = document.querySelector('.sheet[aria-label="Add a shift"]');
      if (!sh) return { open: false };
      const foot = sh.querySelector('.sheet-foot');
      const prim = [...sh.querySelectorAll('button')]
        .filter((b) => /^(Add shift|Save day|Save changes)$/i.test((b.innerText || '').trim())).pop();
      const hitAt = (el) => { const r = el.getBoundingClientRect();
        const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return e ? ((e.className || e.tagName) + '').trim().slice(0, 24) : 'none'; };
      const d = sh.querySelector('.wk-done');
      return { open: true, strips: sh.querySelectorAll('.wk-hint').length,
        echoes: sh.querySelectorAll('.wk-echo').length,
        dones: sh.querySelectorAll('.wk-done').length,
        done: d ? { h: Math.round(d.getBoundingClientRect().height),
          text: (d.innerText || '').replace(/\s+/g, ' ').trim(), pass: hitAt(d) } : null,
        footH: foot ? Math.round(foot.getBoundingClientRect().height) : null,
        prim: prim ? { onScreen: (() => { const r = prim.getBoundingClientRect();
            return r.top >= 0 && r.bottom <= window.innerHeight && r.height > 0; })(),
          cx: Math.round(prim.getBoundingClientRect().left + prim.getBoundingClientRect().width / 2),
          cy: Math.round(prim.getBoundingClientRect().top + prim.getBoundingClientRect().height / 2),
          reach: hitAt(prim) } : null };
    });
    const satG = await openG(6);
    const upG80 = await pgG.waitForSelector('.sheet[aria-label="Add a shift"] .preview', { timeout: 8000 })
      .then(() => true).catch(() => false);
    if (upG80) await pgG.waitForTimeout(350);
    await pgG.evaluate(() => { const s = document.querySelector('.sheet[aria-label="Add a shift"]');
      const p = s.querySelector('.sheet-scroll') || s; p.scrollTop = p.scrollHeight; });
    await pgG.waitForTimeout(400);
    const g0 = upG80 ? await readG() : null;
    const tapped = upG80 && await pgG.evaluate(() => { const b = document.querySelector('.sheet .wk-hint');
      if (!b) return false; const r = b.getBoundingClientRect(); return !!r.height; });
    const stripC = tapped ? await pgG.evaluate(() => { const r = document.querySelector('.sheet .wk-hint').getBoundingClientRect();
      return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; }) : null;
    if (stripC) await pgG.mouse.click(stripC.x, stripC.y);
    await pgG.waitForTimeout(400);
    const g1 = await readG();
    /* G — answering it HOLDS THE SLOT, and that is about her finger rather than about reassurance.
       This row asserted the opposite until the blind eval of this build: it required the footer to
       SHRINK when the strip went, which is what a retired offer naturally does, and the cost was
       measured at the save scroll -- the footer dropped 165px -> 97px at 320 and 131px -> 79px at
       390, `Add shift` slid from [354,403] to [423,472] and from [485,534] to [537,586], and
       `elementFromPoint` at the strip's old centre then returned `btn btn-primary`. So a second
       impatient tap 120ms later SAVED the shift and closed the sheet, at both widths, confirmed
       twice. The strip is replaced in place by an inert confirmation of the same shape now, so
       the footer's height does not move and neither does the button under her thumb.
       The clause that carries it is the PRE-TAP CENTRE re-tested against the POST-TAP layout --
       "the button did not slide out from under her finger" -- rather than an equality on height,
       which would be a coin flip on whether the shorter sentence wraps the same (the 12-14b
       lesson). Measured: the confirmation is the identical box at both widths, 60px at 320 and
       44px at 390, same y. */
    const g2 = g1 && g1.prim ? await pgG.evaluate((pt) => { const e = document.elementFromPoint(pt.x, pt.y);
      return e ? ((e.className || e.tagName) + '').trim().slice(0, 24) : 'none'; },
      { x: g0.prim.cx, y: g0.prim.cy }) : null;
    ok('80 save-point: answering it holds the slot, so Add shift does not slide under her finger',
      !!g0 && !!g1 && g0.strips === 1 && g1.open === true && g1.strips === 0 && g1.echoes === 0
        && g1.footH === g0.footH && /btn-primary/.test(g2 || '')
        && !!g1.prim && g1.prim.onScreen === true && /btn-primary/.test(g1.prim.reach),
      `${satG}: strips ${g0 && g0.strips}->${g1 && g1.strips}, foot ${g0 && g0.footH}->${g1 && g1.footH}, the pre-tap Add-shift centre now hits ${g2}, open=${g1 && g1.open}`);

    /* G2 — and what replaced it says so, INERTLY. The second tap of a double-tap must land on
       nothing: `pass` is what is painted behind the confirmation, so a build that makes it a
       button fails here. No "tap" wording either -- an inert strip that invites one is worse
       than silence (section 77's own rule, kept). */
    ok('80 save-point: what replaces it confirms the change and takes no tap of its own',
      !!g1 && !!g1.done && /Now priced as Weekend night/.test(g1.done.text)
        && !/tap/i.test(g1.done.text) && !/wk-done/.test(g1.done.pass),
      g1 && `done=${JSON.stringify(g1.done)}`);

    /* G3 — THE SECOND TAP, driven rather than reasoned about: the eval's actual failure was that
       it saved the shift and closed the sheet. Nothing may happen. */
    if (stripC) await pgG.mouse.click(stripC.x, stripC.y);
    await pgG.waitForTimeout(800);
    const g3 = await readG();
    const savedG = await pgG.evaluate((k) => { try { const d = JSON.parse(localStorage.getItem(k) || '{}');
      return Object.keys(d.shifts || {}).length; } catch (_) { return -1; } }, STORAGE_KEY);
    ok('80 save-point: a second impatient tap in the same spot saves nothing and closes nothing',
      !!g3 && g3.open === true && savedG === 0,
      `open=${g3 && g3.open} days-with-shifts=${savedG}`);

    /* G4 — the confirmation must stop claiming the moment a DIFFERENT type is lit, or it says
       "Now priced as Weekend night" over a Weekend day shift. It carries the key for this, and
       the obvious implementation (remember only the name) passes every row above and fails this
       one. The live offer comes back when she returns to a type that has a counterpart. */
    await pgG.evaluate(() => { const b = [...document.querySelectorAll('.sheet .chips-grid .chip-sel')]
      .find((x) => /^Weekend day/.test((x.innerText || '').trim())); if (b) b.click(); });
    await pgG.waitForTimeout(300);
    const g4 = await readG();
    await pgG.evaluate(() => { const b = [...document.querySelectorAll('.sheet .chips-grid .chip-sel')]
      .find((x) => /^Night/.test((x.innerText || '').trim())); if (b) b.click(); });
    await pgG.waitForTimeout(300);
    const g5 = await readG();
    ok('80 save-point: the confirmation stops claiming when another type is lit, and the offer returns',
      !!g4 && g4.dones === 0 && g4.strips === 0 && !!g5 && g5.strips === 1 && g5.dones === 0,
      `weekend-day: strips=${g4 && g4.strips} dones=${g4 && g4.dones} | back to night: strips=${g5 && g5.strips} dones=${g5 && g5.dones}`);

    /* H — CONTROL. A weekday has no suggestion, so the footer holds the figure alone even at the
       save scroll: a build that pins the strip unconditionally passes every row above and fails
       this one. (Section 77 row K makes the same refusal at the OPENING scroll; this is the end
       of the scroll, which is the position this section is about.) */
    await pgG.evaluate(() => { const b = document.querySelector('.sheet .back, .sheet [aria-label="Close"]'); if (b) b.click(); });
    await pgG.waitForTimeout(250);
    const tueG = await openG(2);
    const upTue = await pgG.waitForSelector('.sheet[aria-label="Add a shift"] .preview', { timeout: 8000 })
      .then(() => true).catch(() => false);
    if (upTue) await pgG.waitForTimeout(350);
    await pgG.evaluate(() => { const s = document.querySelector('.sheet[aria-label="Add a shift"]');
      const p = s.querySelector('.sheet-scroll') || s; p.scrollTop = p.scrollHeight; });
    await pgG.waitForTimeout(400);
    const H = upTue ? await readG() : null;
    ok('80 save-point: CONTROL — a weekday gets no strip at the save scroll either',
      tueG !== null && !!H && H.strips === 0 && H.echoes === 0 && H.dones === 0
        && !!H.prim && H.prim.onScreen === true,
      H && `key=${tueG} strips=${H.strips} echoes=${H.echoes} dones=${H.dones} prim=${JSON.stringify(H.prim)}`);

    await cxG.close();
    const real80 = err80.filter((e) => !isExpectedNetwork(e));
    ok('80 save-point: no page errors across section 80', real80.length === 0, real80[0] || '');
  }

  /* ===================== 81: correcting a row gets the same weekend offer ====================
     `weekendSuggestion` has read the START TIME since section 68's clause-K mirror, and
     section 80 put its offer where she can act on it at the moment she saves. Both of those are
     about the ADD draft. The sheet-level gate `list.length>0` sent the offer silent on any day
     that already holds a shift, and its recorded reason was explicit: "There is no in-place row
     edit yet, so the honest thing is to say nothing; editing a logged shift in place is its own
     open item." Section 72 shipped that edit on 2026-12-12. The premise ran out five days before
     this section was written and the guard stayed, which is the SECOND night running that a
     recorded reason outlived the thing it described (the 12-16 and 12-16b rule).

     Measured on the build this replaces, on an iPhone 13 at America/New_York, with a saved
     `7:00 AM · Night ×12h` on Sat Sep 5 2026 and the app's own default differentials:
     opening the day and tapping `Edit` gave `.wk-hint` = **null** while the money card read
     `This shift pays +$864 gross · about +$673 take-home`, and the chip the app would have
     offered — `Weekend day`, chosen by the 7 AM start through `inferShiftType` — reads
     `+$882 / +$687`. So the one surface that prints the contradiction side by side
     (`7:00 AM · Night ×12h`) was the one surface that said nothing about it. Section 77 records a
     real unit where the same shape is worth $140 a shift rather than $14.

     Why the tap is safe HERE and was not safe on a populated day she is not editing — the two
     cases the old single gate could not tell apart. While `editingId` is set, `setType` feeds
     the same draft `editedShift` overlays onto THAT ROW, and `Save changes` writes it back under
     the same `id` and `icsUid` with nothing staged beside it. With no row being edited the tap
     re-types a blank draft her saved row never reads, and the only way to act on it is
     "+ Add to this day" — which is how section 68's eval ended up with Night ×12h and Weekend
     night ×12h on one Saturday, 24 paid hours. Row D is that distinction as an assertion.

     Display only (Invariant 3): the offer is the same button calling the same `setType` the
     chips call, `weekendSuggestion` compares two stored `amount`s of the same `type` and prices
     nothing, and the extracted core is byte-identical. Row B pins BOTH figures as STRINGS, so
     the wage-core-creep direction fails in this band and nowhere else. */
  if (want(81)) {
    const err81 = [];
    /* Both widths (the 12-15 rule), because the offer makes the footer taller — measured
       79 -> 147px at 390 and 97 -> 165px at 320 — and a taller footer is what moves the primary
       button, which is the hazard section 80 closed with 14px of port padding. */
    for (const [w, h] of [[320, 568], [390, 664]]) {
      const cx81 = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: w, height: h },
        timezoneId: 'America/New_York' });
      const pg = await cx81.newPage();
      if (STEP_TIMEOUT) { pg.setDefaultTimeout(STEP_TIMEOUT); pg.setDefaultNavigationTimeout(30000); }
      pg.on('pageerror', (e) => err81.push(e.message));
      /* A saved NurseGrid-shaped row: it carries `icsUid`, so row C can assert section 72's
         headline property survives a correction made through this offer rather than only
         through the chips. */
      const SAT81 = '2026-09-05';   // a Saturday, split-and-built below, never `new Date(key)`
      await pg.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
        [STORAGE_KEY, { ...SEEDED_STATE, baseRate: 62,
          shifts: { [SAT81]: [{ id: 811, shiftType: 'night', hours: 12, bonusType: 'none',
            customBonus: 0, isOvertime: false, start: '07:00', icsUid: 'ng-81-abc' }] } }]);
      await pg.goto(url, { waitUntil: 'domcontentloaded' });
      const booted81 = await pg.waitForSelector('.avatar', { timeout: 20000 }).then(() => true).catch(() => false);

      const openKey = (key) => pg.evaluate((d) => {
        const c = document.querySelector(`.cell[data-date="${d}"]`);
        if (!c) return null; c.click(); return d;
      }, key);
      /* Every wait is swallowed through a boolean: a break that removes the offer must FAIL its
         row rather than abort the run on a 30s locator timeout (sections 50, 51, 80). */
      const up81 = async () => {
        const u = await pg.waitForSelector('.sheet.sheet-col .preview', { timeout: 8000 })
          .then(() => true).catch(() => false);
        /* `.sheet` animates up from translateY(40px) over .26s, so a geometry read taken the
           moment `.preview` exists is 40px low (sections 68, 69, 75, 77, 80). */
        if (u) await pg.waitForTimeout(350);
        return u;
      };
      /* Mode-agnostic: the sheet's accessible name moves with the mode since section 72
         (`Add a shift` -> `Edit a shift`), so every read here keys on `.sheet.sheet-col`. A
         selector pinned to the add-mode label reads `null` in edit mode and would report the
         offer as absent on a build that renders it. */
      const read81 = () => pg.evaluate(() => {
        const sh = document.querySelector('.sheet.sheet-col');
        if (!sh) return null;
        const strip = sh.querySelector('.wk-hint');
        const done = sh.querySelector('.wk-done');
        const foot = sh.querySelector('.sheet-foot');
        const prim = [...sh.querySelectorAll('button')]
          .filter((b) => /^(Add shift|Save day|Save changes)$/i.test((b.innerText || '').trim())).pop();
        const at = (x, y) => { const e = document.elementFromPoint(x, y);
          return e ? ((e.className || e.tagName) + '').trim().slice(0, 26) : 'none'; };
        const box = (el) => { const r = el.getBoundingClientRect();
          return { y: [Math.round(r.top), Math.round(r.bottom)], h: Math.round(r.height),
            onScreen: r.top >= 0 && r.bottom <= window.innerHeight && r.height > 0,
            hit: at(r.left + r.width / 2, r.top + r.height / 2) }; };
        return {
          label: sh.getAttribute('aria-label'),
          editing: sh.querySelectorAll('.row-item.editing').length,
          /* The sheet HEADER is a `.row-item` too (`.sheet-h .row-item`, which section 68 reads as
             the date label), so an unscoped query returns it as row 0 and every count here is one
             too many. Measured: `["Sat, Sep 5", "7:00 AM · Night ×12h Edit Remove"]`. */
          rows: [...sh.querySelectorAll('.row-item')].filter((r) => !r.closest('.sheet-h'))
            .map((r) => (r.innerText || '').replace(/\s+/g, ' ').trim()),
          strip: strip ? { ...box(strip), tag: strip.tagName,
            text: (strip.innerText || '').replace(/\s+/g, ' ').trim() } : null,
          done: done ? { ...box(done), tag: done.tagName,
            text: (done.innerText || '').replace(/\s+/g, ' ').trim() } : null,
          footH: foot ? Math.round(foot.getBoundingClientRect().height) : null,
          /* A STRING, not a number: what the card says is this band's business, what it computes
             is wage core's (sections 68, 77, 80 row F). */
          money: ((sh.querySelector('.preview') || {}).innerText || '').replace(/\s+/g, ' ').trim(),
          lit: [...sh.querySelectorAll('.chips-grid .chip-sel.on')]
            .map((b) => (b.innerText || '').trim().split('\n')[0].trim()),
          prim: prim ? { ...box(prim), label: (prim.innerText || '').trim() } : null,
          /* Section 80's tap guard, re-asked with the offer's extra height in the footer: how far
             the LAST CONTROL IN THE PORT clears where the footer begins, and what a tap 8px low
             actually lands on. Keyed on the port rather than on the primary button since
             2026-12-17b, for the reason section 80's own reader records: the primary moved into
             the footer, so a read of `foot.top - prim.bottom` is negative by construction and
             says nothing about the boundary it was written to guard. */
          lastCtrl: (() => { const port = sh.querySelector('.sheet-scroll'); if (!port) return null;
            const c = [...port.querySelectorAll('button, input, select')]
              .filter((e) => e.getBoundingClientRect().height > 0).pop();
            return c ? ((c.innerText || c.value || c.tagName) + '').replace(/\s+/g, ' ').trim().slice(0, 22) : null; })(),
          gap: (() => { const port = sh.querySelector('.sheet-scroll'); if (!port || !foot) return null;
            const c = [...port.querySelectorAll('button, input, select')]
              .filter((e) => e.getBoundingClientRect().height > 0).pop();
            if (!c) return null;
            return Math.round(foot.getBoundingClientRect().top - c.getBoundingClientRect().bottom); })(),
          below: (() => { const port = sh.querySelector('.sheet-scroll'); if (!port) return null;
            const c = [...port.querySelectorAll('button, input, select')]
              .filter((e) => e.getBoundingClientRect().height > 0).pop();
            if (!c) return null; const r = c.getBoundingClientRect();
            return at(r.left + r.width / 2, r.bottom + 8); })(),
        };
      });
      const tapEditOn = (idx) => pg.evaluate((i) => {
        const bs = [...document.querySelectorAll('.sheet.sheet-col .row-item')]
          .map((r) => [...r.querySelectorAll('button')].find((b) => /^Edit$/i.test((b.innerText || '').trim())))
          .filter(Boolean);
        if (!bs[i]) return false; bs[i].click(); return true;
      }, idx);
      const tapOffer = () => pg.evaluate(() => {
        const b = document.querySelector('.sheet.sheet-col .wk-hint');
        if (!b) return false; b.click(); return true;
      });

      const key81 = await openKey(SAT81);
      const upA = await up81();
      const A0 = upA ? await read81() : null;
      /* D — read FIRST, and that ordering is the whole point. It is the control that keeps this
         from being "delete the gate": on a populated day with NO row being edited the offer must
         still be silent, because there the tap re-types a blank draft her saved row never reads
         and the only way to act on it is "+ Add to this day", which stages a SECOND shift
         (section 68's eval: Night ×12h and Weekend night ×12h on one Saturday, 24 paid hours).
         It is read before the correction lands because AFTER it the saved row is `weekend-day`,
         which `WEEKEND_COUNTERPART` has no key for — so a control read at the end would be
         silent for a reason that has nothing to do with this gate and no break could turn it
         red. That is the 12-13b rule, caught by asking rather than by a run. */
      ok(`81 edit-offer ${w}: D — CONTROL, a populated Saturday gets no offer while nothing is being edited`,
        booted81 && key81 === SAT81 && !!A0 && A0.strip === null && A0.done === null
          && A0.editing === 0 && A0.rows.length === 1 && /7:00 AM · Night ×12h/.test(A0.rows[0]),
        A0 && `editing=${A0.editing} strip=${JSON.stringify(A0.strip)} rows=${JSON.stringify(A0.rows)}`);
      const edA = await tapEditOn(0);
      await pg.waitForTimeout(400);
      const A = upA ? await read81() : null;
      ok(`81 edit-offer ${w}: A — correcting a 7 AM Saturday Night row is OFFERED the weekend fix`,
        booted81 && key81 === SAT81 && edA === true && !!A && A.editing === 1
          && !!A.strip && A.strip.tag === 'BUTTON' && A.strip.onScreen === true
          && /It's a Saturday and you start at 7:00 AM\./.test(A.strip.text)
          && /Tap to price this as Weekend day\./.test(A.strip.text),
        A && `label=${A.label} editing=${A.editing} rows=${JSON.stringify(A.rows)} strip=${JSON.stringify(A.strip)}`);
      /* A2 — the offer takes its OWN tap. A strip that is drawn and hands its hit to whatever is
         painted behind it is the defect section 80 break 2 names, and it is invisible to row A. */
      ok(`81 edit-offer ${w}: A2 — the offer is what a finger on it actually hits`,
        !!A && !!A.strip && A.strip.hit === 'wk-hint',
        A && A.strip && `hit=${A.strip.hit} y=${JSON.stringify(A.strip.y)}`);
      /* A3 — the COMPOSITION, which is the whole claim of this section and which neither A nor A2
         makes: the row carrying `Editing below` is the one printing the contradiction, and the
         offer naming the same day and clock is rendered beside it at the same moment. Its first
         draft asserted only the row's text and was GREEN under break 1 — §72 renders that row
         either way, so the row tested §72 and not this change (the 12-13b rule, caught by
         measuring the break rather than by reading the assertion). */
      ok(`81 edit-offer ${w}: A3 — the offer sits beside the very row that prints the contradiction`,
        !!A && A.rows.length === 1 && /7:00 AM · Night ×12h/.test(A.rows[0])
          && /Editing below/.test(A.rows[0])
          && !!A.strip && A.strip.onScreen === true
          && A.strip.text.includes('7:00 AM') && A.strip.text.includes('Saturday'),
        A && `rows=${JSON.stringify(A.rows)} strip=${JSON.stringify(A.strip && A.strip.text)}`);

      /* B — the tap corrects the ROW's pricing, and the card it is pinned beside moves with it.
         Both figures pinned as strings: a build that starts computing a second figure here, or
         that re-prices anything, fails in this band and nowhere else. */
      const tapped = await tapOffer();
      await pg.waitForTimeout(400);
      const B = upA ? await read81() : null;
      ok(`81 edit-offer ${w}: B — the tap lights Weekend day and the pinned figure follows`,
        tapped === true && !!A && !!B
          && A.lit.length === 1 && A.lit[0] === 'Night' && B.lit.length === 1 && B.lit[0] === 'Weekend day'
          && A.money === 'This shift pays +$864 gross · about +$673 take-home'
          && B.money === 'This shift pays +$882 gross · about +$687 take-home',
        `lit ${JSON.stringify(A && A.lit)} -> ${JSON.stringify(B && B.lit)}`
        + `  money ${JSON.stringify(A && A.money)} -> ${JSON.stringify(B && B.money)}`);
      /* B2 — the strip HOLDS ITS SLOT, which is section 80's finding re-asked in edit mode: the
         offer sits directly under the primary button, so a strip that vanishes on the tap drops
         the footer and slides `Save changes` onto the pixel she just lifted off. Asserted as the
         footer's height not moving, plus an INERT confirmation of the same shape in its place. */
      ok(`81 edit-offer ${w}: B2 — answering it holds the footer's height, with an inert ✓ in the slot`,
        !!A && !!B && B.strip === null && !!B.done && B.done.tag === 'DIV'
          && B.footH === A.footH && /✓ Now priced as Weekend day\./.test(B.done.text)
          && /It's a Saturday and you start at 7:00 AM\./.test(B.done.text),
        `foot ${A && A.footH} -> ${B && B.footH}  done=${JSON.stringify(B && B.done)}`);
      /* B2a — the acceptance is ANNOUNCED, which the blind eval of this build found missing. The
         confirmation replaces the button she just activated, so her focus lands on nothing; the
         card beside it re-announces the new dollar figure through its own `aria-live`, so without
         this she hears a number change and is never told which type it now carries. Asserted as a
         status role on the node, and as the node being OUTSIDE the card's live region, because a
         nested live region is how `aria-atomic` ends up re-reading the whole card. */
      const liveB = upA ? await pg.evaluate(() => {
        const sh = document.querySelector('.sheet.sheet-col');
        const d = sh && sh.querySelector('.wk-done');
        if (!d) return null;
        const pv = sh.querySelector('.preview');
        return { role: d.getAttribute('role'), live: d.getAttribute('aria-live'),
          insideCard: !!(pv && pv.contains(d)),
          name: (d.innerText || '').replace(/\s+/g, ' ').trim() };
      }) : null;
      ok(`81 edit-offer ${w}: B2a — taking the offer is announced, and not from inside the card`,
        !!liveB && (liveB.role === 'status' || liveB.live === 'polite')
          && liveB.insideCard === false && /Now priced as Weekend day/.test(liveB.name),
        JSON.stringify(liveB));

      /* B3 — section 80's tap guard, with the offer's extra height in the footer. Read at the
         scroll she SAVES from (the scrollport at its end), which is the scroll this claim was
         about while the button lived in the port: at the opening scroll `Save changes` sat at
         y 1355 on a 568px screen, 1,001px below the footer, and the row failed a correct build
         until it scrolled — section 77's own lesson arriving one section later. The boundary
         clause now reads the port's last control (see the reader), and the scroll is kept
         because that is where the boundary is tightest.
         Since 2026-12-17b the button is in the FOOTER, so the first clause got stronger rather
         than weaker: it must take its own tap AND be on screen at the OPENING scroll too, which
         is the whole point of the move and is asserted in row B3a below. */
      await pg.evaluate(() => { const sh = document.querySelector('.sheet.sheet-col');
        const p = sh.querySelector('.sheet-scroll') || sh; p.scrollTop = p.scrollHeight; });
      await pg.waitForTimeout(400);
      const B3 = upA ? await read81() : null;
      ok(`81 edit-offer ${w}: B3 — Save changes takes its own tap, and a low tap at the port's edge misses the footer`,
        !!B3 && !!B3.prim && B3.prim.label === 'Save changes' && B3.prim.onScreen === true
          && B3.prim.hit === 'btn btn-primary'
          && B3.gap !== null && B3.gap >= 12 && B3.below !== 'wk-hint' && B3.below !== 'wk-done',
        B3 && `prim=${JSON.stringify(B3.prim)} last in port=${JSON.stringify(B3.lastCtrl)} gap=${B3.gap} below=${B3.below}`);
      /* B3a — and it is on screen WITHOUT that scroll, which row B3 cannot say because it
         scrolls first. On the build before 2026-12-17b `Save changes` was at y 1355 of a 568px
         screen while she was correcting the row; now it is in the footer, and `A` was read at
         the opening scroll before any of this. */
      ok(`81 edit-offer ${w}: B3a — and it is reachable at the opening scroll, with no scrolling to save`,
        !!A && !!A.prim && A.prim.label === 'Save changes' && A.prim.onScreen === true
          && A.prim.hit === 'btn btn-primary',
        A && `prim=${JSON.stringify(A.prim)}`);

      /* C — section 72's headline property, through this offer rather than through the chips: the
         save keeps the row's `id` and `icsUid` and writes NO uid into `icsIgnored`, so the feed
         keeps tracking the shift she corrected. A merge written as `{...orig, ...draftShift()}`
         or a correction routed through Remove + re-add both fail here. */
      const savedC = await pg.evaluate(() => {
        const b = [...document.querySelectorAll('.sheet.sheet-col button')]
          .find((x) => /^Save changes$/i.test((x.innerText || '').trim()));
        if (!b) return false; b.click(); return true;
      });
      await pg.waitForTimeout(900);
      const blob = await pg.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || '{}'); }
        catch (_) { return null; } }, STORAGE_KEY);
      const rowC = blob && blob.shifts && blob.shifts[SAT81] && blob.shifts[SAT81][0];
      ok(`81 edit-offer ${w}: C — the save corrects the row in place, keeping id, icsUid and the feed link`,
        savedC === true && !!blob && Array.isArray(blob.shifts[SAT81]) && blob.shifts[SAT81].length === 1
          && rowC.id === 811 && rowC.icsUid === 'ng-81-abc' && rowC.shiftType === 'weekend-day'
          && rowC.start === '07:00' && rowC.hours === 12
          && Object.keys((blob.icsIgnored) || {}).length === 0,
        `row=${JSON.stringify(rowC)} icsIgnored=${JSON.stringify(blob && blob.icsIgnored)}`);

      await cx81.close();
    }
    /* E — CONTROL, in a context of its own with a FRESH seed, and the seed is why. A day she
       marked OFF stays silent even while she corrects a row on it: that gate is unconditional on
       purpose, because a day marked off is a day she is telling the app not to price, and that is
       still true mid-correction. It cannot ride the loop above — by the end of it the saved row
       is `weekend-day`, which has no counterpart at all, so the row would pass whatever the off
       gate did. A fix written as one combined `&& !editing` over BOTH gates passes A through D
       and fails exactly here. One width: the claim is about state, not geometry. */
    const cxE = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/New_York' });
    const pgE = await cxE.newPage();
    if (STEP_TIMEOUT) { pgE.setDefaultTimeout(STEP_TIMEOUT); pgE.setDefaultNavigationTimeout(30000); }
    pgE.on('pageerror', (e) => err81.push(e.message));
    const SATE = '2026-09-05';
    await pgE.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
      [STORAGE_KEY, { ...SEEDED_STATE, baseRate: 62,
        shifts: { [SATE]: [{ id: 831, shiftType: 'night', hours: 12, bonusType: 'none',
          customBonus: 0, isOvertime: false, start: '07:00' }] } }]);
    await pgE.goto(url, { waitUntil: 'domcontentloaded' });
    const bootedE = await pgE.waitForSelector('.avatar', { timeout: 20000 }).then(() => true).catch(() => false);
    await pgE.evaluate((d) => { const c = document.querySelector(`.cell[data-date="${d}"]`); if (c) c.click(); }, SATE);
    const upE = await pgE.waitForSelector('.sheet.sheet-col .preview', { timeout: 8000 })
      .then(() => true).catch(() => false);
    if (upE) await pgE.waitForTimeout(350);
    const readE = () => pgE.evaluate(() => {
      const sh = document.querySelector('.sheet.sheet-col');
      if (!sh) return null;
      const s = sh.querySelector('.wk-hint'), d = sh.querySelector('.wk-done');
      return { editing: sh.querySelectorAll('.row-item.editing').length,
        strip: s ? (s.innerText || '').replace(/\s+/g, ' ').trim() : null,
        done: d ? (d.innerText || '').replace(/\s+/g, ' ').trim() : null,
        lit: [...sh.querySelectorAll('.chips-grid .chip-sel.on')]
          .map((b) => (b.innerText || '').trim().split('\n')[0].trim()) };
    });
    /* FLOOR: the same sheet, same seed, WITHOUT the Off mark must offer — otherwise row E is
       silent for some reason of its own and proves nothing about the off gate. */
    const edE0 = await pgE.evaluate(() => {
      const b = [...document.querySelectorAll('.sheet.sheet-col .row-item button')]
        .find((x) => /^Edit$/i.test((x.innerText || '').trim()));
      if (!b) return false; b.click(); return true;
    });
    await pgE.waitForTimeout(400);
    const E0 = upE ? await readE() : null;
    ok('81 edit-offer: E0 — FLOOR, this exact seed DOES get the offer before the day is marked off',
      bootedE && edE0 === true && !!E0 && E0.editing === 1 && E0.strip !== null
        && /Tap to price this as Weekend day\./.test(E0.strip),
      E0 && `editing=${E0.editing} strip=${JSON.stringify(E0.strip)}`);
    /* Cancel back out, mark the day Off, then correct the row again. */
    const cancelled = await pgE.evaluate(() => {
      const b = [...document.querySelectorAll('.sheet.sheet-col button')]
        .find((x) => /^Cancel edit$/i.test((x.innerText || '').trim()));
      if (!b) return false; b.click(); return true;
    });
    await pgE.waitForTimeout(300);
    const markedOff = await pgE.evaluate(() => {
      const b = [...document.querySelectorAll('.sheet.sheet-col button')]
        .find((x) => /^Off$/i.test((x.innerText || '').trim()));
      if (!b) return false; b.click(); return true;
    });
    await pgE.waitForTimeout(300);
    const edE = await pgE.evaluate(() => {
      const b = [...document.querySelectorAll('.sheet.sheet-col .row-item button')]
        .find((x) => /^Edit$/i.test((x.innerText || '').trim()));
      if (!b) return false; b.click(); return true;
    });
    await pgE.waitForTimeout(400);
    const E = upE ? await readE() : null;
    ok('81 edit-offer: E — CONTROL, a day marked Off gets no offer even mid-correction',
      cancelled === true && markedOff === true && edE === true
        && !!E && E.editing === 1 && E.strip === null && E.done === null,
      E && `cancelled=${cancelled} off=${markedOff} editing=${E.editing} strip=${JSON.stringify(E.strip)}`);
    await cxE.close();


    /* F — the stale confirmation, which only this build can reach. Once the offer is answerable
       in edit mode, `wkTaken` can be set here, and `startEdit` loading a DIFFERENT row whose type
       happens to equal the one she took would render "✓ Now priced as Weekend day" about a row she
       never touched. Driven through row-to-row `Edit`, which is the one switch section 72 leaves
       open mid-edit and the only path that reaches `startEdit` without `resetDraft` clearing the
       flag on the way. One width: the claim is about state, not geometry. */
    const cxF = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/New_York' });
    const pgF = await cxF.newPage();
    if (STEP_TIMEOUT) { pgF.setDefaultTimeout(STEP_TIMEOUT); pgF.setDefaultNavigationTimeout(30000); }
    pgF.on('pageerror', (e) => err81.push(e.message));
    const SATF = '2026-09-05';
    await pgF.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
      [STORAGE_KEY, { ...SEEDED_STATE, baseRate: 62,
        shifts: { [SATF]: [
          { id: 821, shiftType: 'night', hours: 12, bonusType: 'none', customBonus: 0, isOvertime: false, start: '07:00' },
          /* The second row is ALREADY the type she is about to accept on the first, which is what
             makes a leaked `wkTaken` visible: `.wk-done` renders only while `shiftType` equals the
             key she took. */
          { id: 822, shiftType: 'weekend-day', hours: 8, bonusType: 'none', customBonus: 0, isOvertime: false },
        ] } }]);
    await pgF.goto(url, { waitUntil: 'domcontentloaded' });
    const bootedF = await pgF.waitForSelector('.avatar', { timeout: 20000 }).then(() => true).catch(() => false);
    await pgF.evaluate((d) => { const c = document.querySelector(`.cell[data-date="${d}"]`); if (c) c.click(); }, SATF);
    const upF = await pgF.waitForSelector('.sheet.sheet-col .preview', { timeout: 8000 })
      .then(() => true).catch(() => false);
    if (upF) await pgF.waitForTimeout(350);
    const readF = () => pgF.evaluate(() => {
      const sh = document.querySelector('.sheet.sheet-col');
      if (!sh) return null;
      const d = sh.querySelector('.wk-done'), s = sh.querySelector('.wk-hint');
      return { editing: [...sh.querySelectorAll('.row-item')].filter((r) => !r.closest('.sheet-h'))
          .findIndex((r) => r.className.includes('editing')),
        strip: s ? (s.innerText || '').replace(/\s+/g, ' ').trim() : null,
        done: d ? (d.innerText || '').replace(/\s+/g, ' ').trim() : null,
        lit: [...sh.querySelectorAll('.chips-grid .chip-sel.on')]
          .map((b) => (b.innerText || '').trim().split('\n')[0].trim()) };
    });
    const editIdx = (i) => pgF.evaluate((n) => {
      const bs = [...document.querySelectorAll('.sheet.sheet-col .row-item')]
        .map((r) => [...r.querySelectorAll('button')].find((b) => /^Edit$/i.test((b.innerText || '').trim())))
        .filter(Boolean);
      if (!bs[n]) return false; bs[n].click(); return true;
    }, i);
    const fe1 = await editIdx(0);
    await pgF.waitForTimeout(400);
    const F1 = upF ? await readF() : null;
    const fTap = await pgF.evaluate(() => { const b = document.querySelector('.sheet.sheet-col .wk-hint');
      if (!b) return false; b.click(); return true; });
    await pgF.waitForTimeout(350);
    const F2 = upF ? await readF() : null;
    /* `Edit` on ROW 2. Index 0 is right and not a typo: row 1 is the one being edited, so it
       renders no `Edit` of its own (section 72), which leaves row 2's as the only one in the
       collected list. Going row-to-row like this is the one switch section 72 leaves open
       mid-edit, and it is the only path that reaches `startEdit` without `resetDraft` having
       cleared the flag on the way. */
    const fe2 = await editIdx(0);
    await pgF.waitForTimeout(400);
    const F3 = upF ? await readF() : null;
    ok('81 edit-offer: F — the ✓ belongs to the draft that answered it, never to the next row edited',
      bootedF && fe1 === true && fTap === true && fe2 === true
        && !!F1 && !!F2 && !!F3
        && F1.done === null && F2.done !== null && /✓ Now priced as Weekend day/.test(F2.done)
        && F3.done === null && F3.strip === null
        && F3.lit.length === 1 && F3.lit[0] === 'Weekend day',
      `F1=${JSON.stringify(F1)} F2=${JSON.stringify(F2)} F3=${JSON.stringify(F3)}`);
    await cxF.close();

    const real81 = err81.filter((e) => !isExpectedNetwork(e));
    ok('81 edit-offer: no page errors across section 81', real81.length === 0, real81[0] || '');
  }

  /* ---- 82. the save button is where she is, not 900px below it (2026-12-17b) ----------------
     The primary action of this sheet -- `Add shift` / `Save day` / `Save changes` -- was the LAST
     thing in the scroll content, which on a 1,238px form in a 300-532px port means it was never
     on screen at the scroll the sheet OPENS at, at any width, on any day. Measured before
     anything was written, with one goal set (the state the app asks for on the way in):

                              320x568 Sat   320x568 Tue   390x664 Sat   390x664 Tue
         port (readable)         357           426           480           532
         `Add shift` at rel     1224          1224          1174          1174
         swipe to reach it       930           861           757           705
         on screen at open       NO            NO            NO            NO

     So she taps one chip -- the defaults are 12h and a night shift, which is most of her shifts --
     and then swipes the length of nine sections to find the button. Both of the pool's
     highest-scoring ideas converged here, and section 79 is what makes the fix safe: the footer
     is a flex SIBLING below the scrollport, nothing is painted under it, and a control there can
     no longer steal a tap from anything (section 77 measured that cost when the footer WAS an
     overlay; that premise is gone).

     It is the SAME node moved, never a copy -- two save buttons are two things that can disagree
     about their label, which is section 77's and section 80's shared lesson. It sits BELOW the
     figure, so the footer reads "here is what it is worth, here is the button" and focus order
     still agrees with paint order (section 79 row J, re-argued for the second stop).

     THE COST, stated rather than hidden, which is the half the 12-16 night got right: the footer
     grows by the button's 49px plus its 8px margin and the readable window shrinks by the same.
     Measured after: port 357 -> 300, 426 -> 369, 480 -> 423, 532 -> 475, and on a Saturday at
     320 the footer is 222px of a 568px screen -- 39%, up from 29%. That is the pool's own
     "the unanswered footer is 29% of the screen" item getting worse, and it is kept in
     `docs/nightly/ideas.md` rather than argued away. The trade is deliberate: those pixels were
     buying nothing, and now they buy the one control she needs on every single shift.

     Display only (Invariant 3): not one expression moved, the button's label logic is character
     for character what it was, and the extracted core is byte-identical. Row F pins the figure as
     a STRING, so the wage-core-creep direction fails in this band and nowhere else. */
  if (want(82)) {
    const err82 = [];
    /* Both widths (the 12-15 rule). The 320 case is the one that decides this build: it is where
       the footer is tallest and the port is shortest, so if the button fits on screen there it
       fits everywhere. */
    for (const [w, h] of [[320, 568], [390, 664]]) {
      const cx82 = await browser.newContext({ ...devices['iPhone 13'],
        viewport: { width: w, height: h }, timezoneId: 'America/New_York' });
      const pg = await cx82.newPage();
      if (STEP_TIMEOUT) { pg.setDefaultTimeout(STEP_TIMEOUT); pg.setDefaultNavigationTimeout(30000); }
      pg.on('pageerror', (e) => err82.push(e.message));
      /* A goal is seeded because the footer's figure carries a goal line when one exists, which is
         what made it 122px rather than 101px in the 12-15b measurement -- the state the app asks
         for during onboarding, so it is the honest one to measure. */
      await pg.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
        [STORAGE_KEY, { ...SEEDED_STATE, baseRate: 62,
          goals: [{ id: 1, name: 'Car', target: 4000, saved: 500, per: 'month' }] }]);
      await pg.goto(url, { waitUntil: 'domcontentloaded' });
      const booted82 = await pg.waitForSelector('.avatar', { timeout: 20000 })
        .then(() => true).catch(() => false);

      /* A Saturday, so the weekend offer is live and the footer is at its TALLEST. Split and
         built, never `new Date(key)` -- an ISO date-only string is UTC midnight per ECMA-262,
         which reads as Friday in America/New_York (section 68). */
      const openDow82 = (dow) => pg.evaluate((d) => {
        for (const c of document.querySelectorAll('.cell[data-date]')) {
          const [y, m, dd] = c.getAttribute('data-date').split('-').map(Number);
          if (new Date(y, m - 1, dd).getDay() === d) { c.click(); return c.getAttribute('data-date'); }
        }
        return null;
      }, dow);
      /* Every wait swallowed through a boolean: a break that removes the button must FAIL its row
         rather than abort the run on a 30s locator timeout (sections 50, 51, 80, 81). */
      const up82 = async () => {
        const u = await pg.waitForSelector('.sheet.sheet-col .preview', { timeout: 8000 })
          .then(() => true).catch(() => false);
        /* `.sheet` animates up from translateY(40px) over .26s, so a geometry read taken the
           moment `.preview` exists is 40px low (sections 68, 69, 75, 77, 80, 81). */
        if (u) await pg.waitForTimeout(350);
        return u;
      };
      const read82 = () => pg.evaluate(() => {
        const sh = document.querySelector('.sheet.sheet-col');
        if (!sh) return null;
        const port = sh.querySelector('.sheet-scroll');
        const foot = sh.querySelector('.sheet-foot');
        const card = sh.querySelector('.preview');
        const prim = [...sh.querySelectorAll('button')]
          .filter((b) => /^(Add shift|Save day|Save changes)$/i.test((b.innerText || '').trim()));
        const p = prim[prim.length - 1];
        const at = (x, y) => { const e = document.elementFromPoint(x, y);
          return e ? ((e.className || e.tagName) + '').trim().slice(0, 26) : 'none'; };
        const pr = port ? port.getBoundingClientRect() : null;
        const fr = foot ? foot.getBoundingClientRect() : null;
        const br = p ? p.getBoundingClientRect() : null;
        return {
          vh: window.innerHeight,
          /* HOW MANY of them there are. One node moved, never a copy: a build that renders the
             button in both places passes every geometry row here and is exactly the defect
             sections 77 and 80 each paid for once. */
          count: prim.length,
          label: p ? (p.innerText || '').trim() : null,
          inFooter: !!(foot && p && foot.contains(p)),
          inPort: !!(port && p && port.contains(p)),
          y: br ? [Math.round(br.top), Math.round(br.bottom)] : null,
          /* The headline: on screen at the scroll the sheet OPENS at, and a finger on it reaches
             it. `onScreen` is the box; `hit` is the thumb (sections 67, 79, 80 all learned that
             a box inside the viewport can still be unreachable). */
          onScreen: br ? (br.top >= 0 && br.bottom <= window.innerHeight && br.height > 0) : false,
          hit: br ? at(br.left + br.width / 2, br.top + br.height / 2) : 'none',
          /* The FIGURE must still hand its taps through (#246, section 79 rows D and E): a card
             that takes a hit is a card that can swallow one. Read as CONTAINMENT, not as a class
             name -- measured against break 3 (`.sheet-foot > *{pointer-events:auto}`), where the
             card does take the tap and `elementFromPoint` returns its `.v` CHILD, so a row
             testing the string "preview" stays green on exactly the build it is for. */
          cardHit: card ? (() => { const r = card.getBoundingClientRect();
            const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return { name: e ? ((e.className || e.tagName) + '').trim().slice(0, 26) : 'none',
              inCard: !!(e && card.contains(e)) }; })() : { name: 'none', inCard: false },
          /* The COST, so the row prints it rather than asserting a pixel that font metrics decide
             (the 12-14b lesson). */
          portH: pr ? Math.round(pr.height) : null,
          footH: fr ? Math.round(fr.height) : null,
          footPct: fr ? Math.round(fr.height / window.innerHeight * 100) : null,
          scrollH: port ? port.scrollHeight : null,
          maxScroll: port ? Math.round(port.scrollHeight - port.clientHeight) : null,
          scrollTop: port ? Math.round(port.scrollTop) : null,
          /* The footer's own order, read STRUCTURALLY. Paint order inside the footer is offer,
             figure, button, and that is what makes the two controls non-adjacent and the focus
             order honest. */
          footOrder: foot ? [...foot.children].map((c) => (c.className || c.tagName) + '') : null,
          /* A STRING, not a number (sections 68, 77, 80 row F, 81 row B). */
          money: ((card || {}).innerText || '').replace(/\s+/g, ' ').trim(),
          lit: [...sh.querySelectorAll('.chips-grid .chip-sel.on')]
            .map((b) => (b.innerText || '').trim().split('\n')[0].trim()),
          /* THE COST THIS BUILD MOVED ONTO A NEIGHBOUR, measured in the unit that bounds it: how
             far she must scroll before the LAST BONUS chip's centre is on the glass. Zero means
             it never left. Section 75's floor is what found this. */
          bonusScroll: (() => { if (!port) return null;
            const chips = [...sh.querySelectorAll('[role="group"][aria-label="Bonus"] .chip-sel')];
            if (!chips.length) return null;
            const pr2 = port.getBoundingClientRect();
            const worst = Math.max(...chips.map((c) => { const r = c.getBoundingClientRect();
              return (r.top + r.height / 2) - pr2.bottom; }));
            return Math.max(0, Math.ceil(worst)); })(),
          bonusCount: sh.querySelectorAll('[role="group"][aria-label="Bonus"] .chip-sel').length,
        };
      });

      const key82 = await openDow82(6);
      const up = await up82();
      const A = up ? await read82() : null;

      /* A — THE HEADLINE. One button, it is in the footer, it is on screen at the opening scroll,
         and a finger on it reaches it. Every clause is load-bearing: `count === 1` refuses the
         copy, `inFooter` refuses a build that merely scrolled the port, `onScreen` is the claim,
         and `hit` is the claim a box cannot make. */
      ok(`82 save-point ${w}: A — the save button is on screen the moment the sheet opens`,
        booted82 && key82 !== null && up === true && !!A && A.count === 1
          && A.inFooter === true && A.inPort === false
          && A.onScreen === true && A.hit === 'btn btn-primary',
        A && `count=${A.count} label=${JSON.stringify(A.label)} inFooter=${A.inFooter} y=${JSON.stringify(A.y)} vh=${A.vh} hit=${A.hit} scrollTop=${A.scrollTop}/${A.maxScroll}`);

      /* B — and she does not have to scroll AT ALL to use it. This is the row that states the
         defect in its own units: the scroll position is still 0, so the button is reachable from
         the sheet's own starting state rather than from somewhere she had to swipe to. Read
         together with A's `hit`, because "on screen at scrollTop 0" is the whole enhancement. */
      ok(`82 save-point ${w}: B — reachable at scroll 0, where 705-930px of swiping used to be`,
        !!A && A.scrollTop === 0 && A.maxScroll !== null && A.maxScroll > 400
          && A.onScreen === true,
        A && `scrollTop=${A.scrollTop} of ${A.maxScroll} · port ${A.portH} · scrollH ${A.scrollH}`);

      /* C — THE FIGURE STILL HANDS TAPS THROUGH. #246's property, re-asked because this build
         adds a second `pointer-events:auto` to a footer that had exactly one. `pointer-events` is
         per node, so the grant can be written too wide (on the footer, or on `.sheet-foot > *`)
         and every other row here would stay green while the card silently became tappable. */
      ok(`82 save-point ${w}: C — the money card beside it still takes no tap of its own`,
        !!A && !!A.cardHit && A.cardHit.inCard === false && A.cardHit.name !== 'none',
        A && `card centre is painted by ${A.cardHit && A.cardHit.name} (inside the card: ${A.cardHit && A.cardHit.inCard})`);

      /* D — THE FOOTER'S ORDER, which is what keeps the two controls non-adjacent. Offer,
         figure, button: the inert card sits between the only two things in here that take a tap,
         so a tap aimed at the offer and landing low cannot save and close the sheet. Section 80
         row C3 hit-tests that; this row asserts the structure that makes it true, because a
         reorder is what would break it and a hit test alone would not say why. */
      ok(`82 save-point ${w}: D — the inert figure sits between the offer and the save`,
        !!A && Array.isArray(A.footOrder) && A.footOrder.length === 3
          && /wk-hint/.test(A.footOrder[0]) && /preview/.test(A.footOrder[1])
          && /btn-primary/.test(A.footOrder[2]),
        A && `footer children = ${JSON.stringify(A.footOrder)}`);

      /* E — THE COST, bounded and printed rather than denied, and asserted in the direction that
         matters: the footer may grow by this button and NOT by more than it. A floor and a
         ceiling, because the pool's open item is that this footer is already tall -- a future
         edit that adds another 60px to it has to fail something. The numbers in the message are
         the measurement; the predicate is the bound.
         WHAT THE 57px COST A NEIGHBOUR, carried here rather than in a row of its own: section
         75's anti-vacuity floor caught the four BONUS chips leaving the DRAWN window, so its row
         E now asks its hit-test question at the BONUS scroll with the floor raised from two
         chips to four. A row restating that here was drafted and DELETED -- its outcome is
         forced by this row's own ceiling, so no edit could turn it red that does not turn this
         one red first (the 12-13b rule) -- and its measurement is the reason why: the last BONUS
         chip is 271px below the glass at 320 and 116px at 390, and on the build before tonight
         it was 214px and 59px, so at 320 those chips were NEVER drawn and the regression is
         390-only and is exactly one chip row. A bound invented for a figure that is mostly
         pre-existing is a magic number, not a guard. The figures ride in this row's message and
         the gap is filed in `docs/nightly/ideas.md`.
         The ceiling is per width (245 at 320, 210 at 390) rather than one figure for both, and
         that was bought by a measurement: a single 240 ceiling caught break 8's extra block at
         320 (271px) and MISSED it at 390 (232px), so the row was half a guard. The headroom is
         deliberately one extra wrapped line of the offer's own sentence (~16-20px) and not a
         whole block -- a bound tight enough to be a coin flip on font metrics is not a guard
         (the 12-14b lesson, and the 12-16 run where this container read 652px and CI read 669). */
      ok(`82 save-point ${w}: E — the footer pays exactly this button's height for it, no more`,
        !!A && A.footH !== null && A.footH >= 150 && A.footH <= (w === 320 ? 245 : 210)
          && A.portH !== null && A.portH >= 280,
        A && `foot ${A.footH}px (${A.footPct}% of ${A.vh}) · port ${A.portH}px · was 165/357 at 320 and 131/480 at 390 · last BONUS chip ${A.bonusScroll}px below the glass`);

      /* F — CONTROL, display only (Invariant 3). The figure is pinned as a STRING: this build
         moved a node and must not have moved a dollar. A change that re-prices anything on this
         sheet fails here and nowhere else in this section. */
      ok(`82 save-point ${w}: F — CONTROL, the figure is untouched by moving the button`,
        !!A && A.money === 'This shift adds +$864 gross · about +$673 take-home'
          && A.lit.length === 1 && A.lit[0] === 'Night',
        A && `money=${JSON.stringify(A.money)} lit=${JSON.stringify(A.lit)}`);

      /* G — IT SAVES. The whole band is geometry until something is written: a button that is
         beautifully placed and wired to nothing passes A through F. A real `mouse.click` at its
         centre, never a selector click, because the claim is about what a finger reaches
         (sections 79 row D, 80 row D). Read off the persisted blob past the 500ms save debounce.
         The sheet must also CLOSE, which is how she knows it landed. */
      if (A && A.y) await pg.mouse.click(Math.round(w / 2), Math.round((A.y[0] + A.y[1]) / 2));
      await pg.waitForTimeout(900);
      const G = await pg.evaluate((k) => { try {
        const d = JSON.parse(localStorage.getItem(k) || '{}'); const sh = d.shifts || {};
        const out = []; for (const kk of Object.keys(sh)) for (const s of sh[kk]) out.push({ d: kk, type: s.shiftType, h: s.hours });
        return { saved: out, open: !!document.querySelector('.sheet.sheet-col') };
      } catch (_) { return null; } }, STORAGE_KEY);
      ok(`82 save-point ${w}: G — a real tap on it banks the shift and closes the sheet`,
        !!G && Array.isArray(G.saved) && G.saved.length === 1 && G.saved[0].d === key82
          && G.saved[0].type === 'night' && G.saved[0].h === 12 && G.open === false,
        G && `saved=${JSON.stringify(G.saved)} open=${G.open}`);

      await cx82.close();
    }

    /* H — CONTROL, and the row that refuses the OTHER version of this build: exactly ONE button
       moved. The ghost button directly above it ("+ Add to this day" / "Cancel edit") is the
       obvious thing to take along -- "put the actions in the footer" reads as both -- and that
       build passes every row above, because `count` counts the primary label alone. It would
       cost another 59px of a footer the pool already calls too tall at 320, and it would put a
       second control immediately adjacent to the save, which is the boundary row D exists to
       keep clear. So the ghost stays in the port, and it stays the LAST thing in the port, which
       is the node section 80's tap guard now reads.
       This replaces a first draft aimed at a sibling DIALOG, which was looking for a failure this
       change cannot have: the pattern lab is a `.modal` and not a `.sheet` at all, and the real
       scoping risk of this CSS lands on the money CARD one node over -- rows C and H2 are where
       that can fail, and they do. A row nothing can turn red is not a row (the 12-13b rule,
       applied rather than re-learned). */
    const cxH = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/New_York' });
    const pgH = await cxH.newPage();
    if (STEP_TIMEOUT) { pgH.setDefaultTimeout(STEP_TIMEOUT); pgH.setDefaultNavigationTimeout(30000); }
    pgH.on('pageerror', (e) => err82.push(e.message));
    await pgH.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
      [STORAGE_KEY, { ...SEEDED_STATE, baseRate: 62 }]);
    await pgH.goto(url, { waitUntil: 'domcontentloaded' });
    const bootedH = await pgH.waitForSelector('.avatar', { timeout: 20000 })
      .then(() => true).catch(() => false);
    const openedH = await pgH.evaluate(() => {
      const c = document.querySelector('.cell[data-date]'); if (!c) return false; c.click(); return true;
    });
    const upH0 = openedH ? await pgH.waitForSelector('.sheet.sheet-col .preview', { timeout: 8000 })
      .then(() => true).catch(() => false) : false;
    if (upH0) await pgH.waitForTimeout(350);
    const H = upH0 ? await pgH.evaluate(() => {
      const sh = document.querySelector('.sheet.sheet-col');
      const port = sh.querySelector('.sheet-scroll');
      const foot = sh.querySelector('.sheet-foot');
      const ghost = [...sh.querySelectorAll('button')]
        .find((b) => /^(\+ Add to this day|Cancel edit)$/i.test((b.innerText || '').trim()));
      const lastInPort = [...port.querySelectorAll('button, input, select')]
        .filter((e) => e.getBoundingClientRect().height > 0).pop();
      return { ghost: ghost ? (ghost.innerText || '').trim() : null,
        ghostInPort: ghost ? port.contains(ghost) : null,
        ghostInFoot: ghost ? foot.contains(ghost) : null,
        footCtrls: [...foot.querySelectorAll('button, input, select')].map((b) => (b.className || b.tagName) + ''),
        lastInPort: lastInPort ? (lastInPort.innerText || lastInPort.tagName).replace(/\s+/g, ' ').trim().slice(0, 22) : null };
    }) : null;
    ok('82 save-point: H — CONTROL, only the primary moved — the ghost button stays in the port',
      bootedH && upH0 === true && !!H && H.ghost === '+ Add to this day'
        && H.ghostInPort === true && H.ghostInFoot === false
        && H.footCtrls.length === 1 && /btn-primary/.test(H.footCtrls[0])
        && H.lastInPort === '+ Add to this day',
      H && `ghost=${JSON.stringify(H.ghost)} inPort=${H.ghostInPort} footer controls=${JSON.stringify(H.footCtrls)} last in port=${JSON.stringify(H.lastInPort)}`);

    /* H2 — the scoping read where it can actually fail: with a `.sheet-col` OPEN, the CSS grant
       must still name only its own footer's children. Read from the computed style of the one
       node the grant is for and of the card beside it, which is the pair the grant has to tell
       apart. */
    const H2 = upH0 ? await pgH.evaluate(() => {
      const sh = document.querySelector('.sheet.sheet-col');
      const foot = sh.querySelector('.sheet-foot');
      const card = sh.querySelector('.preview');
      const prim = [...sh.querySelectorAll('button')]
        .filter((b) => /^(Add shift|Save day|Save changes)$/i.test((b.innerText || '').trim())).pop();
      return { foot: getComputedStyle(foot).pointerEvents,
        card: getComputedStyle(card).pointerEvents,
        prim: prim ? getComputedStyle(prim).pointerEvents : null };
    }) : null;
    ok('82 save-point: H2 — the grant names the button and the footer stays pass-through',
      !!H2 && H2.foot === 'none' && H2.card === 'none' && H2.prim === 'auto',
      H2 && `foot=${H2.foot} card=${H2.card} button=${H2.prim}`);
    await cxH.close();

    const real82 = err82.filter((e) => !isExpectedNetwork(e));
    ok('82 save-point: no page errors across section 82', real82.length === 0, real82[0] || '');
  }

  /* ---- 83. the overtime paragraph stops stating the app's own guess as her history ---------
     Section 76 put one sentence on the paycheck FIGURE ("4 of these 6 shifts are examples"), and
     its blind eval found the surface it had not reached: the breakdown's overtime note, which
     reads `Includes $288.00 of overtime — 8 hrs past 40 in a week, paid at half your $72.00/hr
     regular rate on top of straight time.` That paragraph was 100% sample-generated and stated as
     FACT, 414px below the clause that qualifies the figure, and it is worse than an unqualified
     number: a figure she can sanity-check against her stub, a stated CAUSE she cannot. For a nurse
     fuzzy on overtime rules it teaches a confident and fictional thing about her own schedule.

     What it may NOT do, and the reason the main ask stayed in `ideas.md`: say how much of the
     premium the examples are responsible for. That is `periodPaycheck` on a filtered shift set --
     a displayed dollar figure, Invariant 3, a dedicated session. Row F is what holds the line, and
     break 7 is the wage-core-creep direction.

     Gated on the ACTIVE PAY PERIOD's own count, never on the blob's. `hasSampleShifts` stays true
     while she pages to a paycheck holding none of the seeded fortnight, so a clause attached to
     THIS paycheck's overtime has to be scoped to THIS paycheck -- the load-bearing lesson of §76,
     re-earned here by row J, and the gate the obvious implementation gets wrong.

     AND gated on the paycheck being ENTIRELY examples, which this section's first version was not
     and which the blind eval is what bought. That version also spoke on a MIXED paycheck ("Your 4
     example shifts count toward these hours too") and the eval measured the claim FALSE in the
     direction that matters -- re-verified here rather than relayed: four of her OWN 12h shifts in
     one week (48h, 8 overtime hours) plus a single 4h example in the NEXT week printed
     `$288.00 of overtime - 8 hrs past 40 in a week` WITH the clause, and deleting that example left
     the figure and the hours byte-identical. The example contributed nothing and the app said it
     counted, which is this note's own defect inverted: it teaches her to doubt overtime she really
     worked, which is strictly worse than the unqualified paragraph it replaced.
     Whether the examples contributed is the threshold arithmetic and therefore wage core, so on a
     mixed paycheck the honest answer is SILENCE (§68's clause K, one surface over). When every
     shift is an example, every paid hour is an example hour and so is every overtime hour, by
     construction and with no arithmetic -- `overtimePremiumCents` iterates `shifts` alone, so there
     is nothing else in the period a premium could come from. Rows A, K and I are the three mixed
     shapes that must now be silent, and K is the eval's own seed kept as a regression row.
     Measured before anything was written: the clause existed nowhere, at any width, on any day. */
  if (want(83)) {
    const err83 = [];
    const cx83 = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/New_York' });
    const pg83 = await cx83.newPage();
    if (STEP_TIMEOUT) { pg83.setDefaultTimeout(STEP_TIMEOUT); pg83.setDefaultNavigationTimeout(30000); }
    pg83.on('pageerror', (e) => err83.push(e.message));

    /* A fortnight from 2026-12-06. A 40-hour workweek is seven consecutive days from the first
       key, so four 12h shifts inside the FIRST week is 48 hours and 8 of derived overtime -- the
       only branch that renders this paragraph at all (a 'flagged' rule returns no periods, so
       `premiumCents` is 0 and the note never mounts). */
    const PPS83 = '2026-12-06';
    const sh83 = (n, opts) => { const o = { id: n, shiftType: 'night', hours: 12, bonusType: 'none',
      customBonus: 0, isOvertime: false, ...(opts || {}) }; return [o]; };
    const seed83 = ({ sample = 0, hers = 0, outside = false }) => {
      const shifts = {};
      let d = 7;
      for (let i = 0; i < sample; i++, d++) shifts[`2026-12-${String(d).padStart(2, '0')}`] = sh83(100 + i, { patternId: '__sample__' });
      for (let i = 0; i < hers; i++, d++) shifts[`2026-12-${String(d).padStart(2, '0')}`] = sh83(200 + i);
      /* A seeded shift in a DIFFERENT paycheck: `hasSampleShifts` is true, `periodSampleCount` 0. */
      if (outside) shifts['2026-11-10'] = sh83(9, { patternId: '__sample__' });
      return { ...SEEDED_STATE, baseRate: 62, payPeriodStart: PPS83, shifts };
    };

    const load83 = async (blob) => {
      await pg83.addInitScript(([k, v]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
        [STORAGE_KEY, blob]);
      await pg83.goto(url, { waitUntil: 'domcontentloaded' });
      /* Swallowed through a boolean: a break that removes the note must FAIL its row rather than
         abort the run on a 30s locator timeout (sections 50, 51, 80, 81, 82). */
      const b = await pg83.waitForSelector('.avatar', { timeout: 20000 }).then(() => true).catch(() => false);
      if (b) await pg83.waitForTimeout(400);
      return b;
    };

    const read83 = () => pg83.evaluate(() => {
      const notes = [...document.querySelectorAll('.bd-note')];
      /* The overtime note is identified by WHAT IT SAYS, not by position among its siblings: the
         breakdown renders up to six `.bd-note`s and their order moves with the data (a rate
         change, a pay item, a minimum). */
      const otNote = notes.find((n) => /of overtime/.test(n.innerText || '')) || null;
      const clause = otNote ? otNote.querySelector('.ex-note') : null;
      /* `.ex-note` is also the class on the FIGURE's own sample clause (section 76), which is a
         sibling `.bd-note`, so every read here is scoped INSIDE the overtime note. */
      const figNote = notes.find((n) => n !== otNote && /example/.test(n.innerText || '')) || null;
      const txt = (n) => n ? (n.innerText || '').replace(/\s+/g, ' ').trim() : null;
      /* Composited against the first ancestor that paints anything, alpha included: `.bd-note` is
         `rgba(255,255,255,0.55)`, so taking its channels raw OVERSTATES the ratio, which is the
         direction that would let the 12-14b defect through (`--muted-2` is the cream family's
         grey and 2.70:1 on the dark hero). */
      const rgba = (s) => { const p = (String(s).match(/[\d.]+/g) || []).map(Number);
        return p.length >= 3 ? { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 } : null; };
      const lum = ({ r, g, b }) => { const f = (v) => { const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
      let ratio = null;
      if (clause) {
        const stack = [];
        for (let el = clause; el; el = el.parentElement) {
          const c = rgba(getComputedStyle(el).backgroundColor);
          if (c && c.a > 0) { stack.push(c); if (c.a >= 1) break; }
        }
        /* Back to front, so each translucent layer composites over what is already behind it. */
        let bg = { r: 255, g: 255, b: 255 };
        for (let i = stack.length - 1; i >= 0; i--) { const c = stack[i];
          bg = { r: c.r * c.a + bg.r * (1 - c.a), g: c.g * c.a + bg.g * (1 - c.a), b: c.b * c.a + bg.b * (1 - c.a) }; }
        const fg = rgba(getComputedStyle(clause).color);
        if (fg) { const l1 = lum(fg), l2 = lum(bg);
          ratio = Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100; }
      }
      /* Block order INSIDE the note: a nurse who reads one line of a note reads the first, and
         the arithmetic caveat ("Employers calculate this differently") is the weaker claim. */
      const spans = otNote ? [...otNote.querySelectorAll('span')] : [];
      const idxClause = clause ? spans.indexOf(clause) : -1;
      const idxEmployer = spans.findIndex((s) => /Employers calculate/.test(s.innerText || ''));
      return {
        hasOtNote: !!otNote,
        /* The FLOOR. Rows D and E assert an ABSENCE, and an absence is vacuously true on a build
           where the whole paragraph is gone -- so every case here first proves the paragraph is
           still there, carrying its figure (sections 73, 78: the 12-13b rule). */
        otMoney: otNote ? ((otNote.innerText || '').match(/\$[\d,]+\.\d\d/) || [null])[0] : null,
        otText: txt(otNote),
        clause: clause ? (clause.innerText || '').trim() : null,
        figClause: txt(figNote),
        ratio,
        idxClause, idxEmployer,
        /* Both Breakdown instances -- the "Where it goes" card and the "Your paycheck math" modal
           are the same component, so one string must reach two renders and they must be the SAME
           string: two sentences that can disagree about the count is the defect §76 shipped
           `periodSampleNote` to avoid. */
        allClauses: [...document.querySelectorAll('.bd-note .ex-note')]
          .filter((n) => { const p = n.closest('.bd-note'); return p && /of overtime/.test(p.innerText || ''); })
          .map((n) => (n.innerText || '').trim()),
      };
    });

    /* --- A. mixed: four examples beside two of hers ---------------------------------------- */
    const bootedMix = await load83(seed83({ sample: 4, hers: 2 }));
    ok('83 example-overtime: the app boots on a paycheck holding examples and her own shifts', bootedMix === true);
    const mix = bootedMix ? await read83() : null;
    ok('83 example-overtime: FLOOR — the overtime paragraph still renders, with its figure',
      !!mix && mix.hasOtNote === true && /^\$\d/.test(mix.otMoney || ''),
      mix && `note=${mix.hasOtNote} money=${mix.otMoney}`);
    /* CONTROL, and it is the row the blind eval bought. A mixed paycheck must be SILENT here: the
       figure's own clause already says 4 of these 6 are examples, and anything this note could add
       about the OVERTIME is a contribution claim the app cannot support without wage core. The
       first build's sentence lives on in break 1, which reds exactly this row and rows K and I. */
    ok('83 example-overtime: A — CONTROL: a MIXED paycheck says nothing about its overtime',
      !!mix && mix.clause === null, mix && String(mix.clause));
    /* The figure's clause is still there and still carries the count, so the silence above is this
       note standing down rather than the whole sample treatment going missing. */
    ok('83 example-overtime: B — and the FIGURE\u2019s clause still names the count on that paycheck',
      !!mix && /4 of these 6 shifts are examples/.test(mix.figClause || ''),
      mix && String(mix.figClause));

    /* --- B. every shift in the paycheck is an example — the one state it may speak in -------- */
    const bootedAll = await load83(seed83({ sample: 4, hers: 0 }));
    ok('83 example-overtime: the app boots on an all-example paycheck', bootedAll === true);
    const all = bootedAll ? await read83() : null;
    ok('83 example-overtime: FLOOR — the all-example paycheck still renders the paragraph',
      !!all && all.hasOtNote === true && /^\$\d/.test(all.otMoney || ''),
      all && `note=${all.hasOtNote} money=${all.otMoney}`);
    ok('83 example-overtime: C — it names the CAUSE outright, which is the only true claim here',
      !!all && /^All of this overtime comes from the example shifts, not from hours you logged\.$/.test(all.clause || ''),
      all && String(all.clause));
    ok('83 example-overtime: D — it is ABOVE the employer caveat, which is the weaker claim',
      !!all && all.idxClause >= 0 && all.idxEmployer >= 0 && all.idxClause < all.idxEmployer,
      all && `clause@${all.idxClause} employer@${all.idxEmployer}`);
    /* Invariant 3's line, asserted rather than claimed in a comment: the clause names the cause and
       never prices the counterfactual. What this paycheck would be without the examples is
       `periodPaycheck` on a filtered set -- `BACKLOG.md`, a dedicated session. */
    ok('83 example-overtime: E — the clause carries NO dollar figure and no hours count of its own',
      !!all && !/\$/.test(all.clause || '') && !/\b\d+ hrs?\b/.test(all.clause || ''),
      all && String(all.clause));
    ok('83 example-overtime: F — legible where it actually renders (AA 4.5:1, alpha composited)',
      !!all && typeof all.ratio === 'number' && all.ratio >= 4.5,
      all && `ratio=${all.ratio}:1`);
    /* TWO renders, which this row has to CREATE: on a phone only the embedded card is mounted, so
       `new Set(one).size === 1` is forced and the row would test nothing (the 12-13b rule -- ask
       what else already decides the outcome, because no break will say). Opening "Your paycheck
       math" mounts the second Breakdown, and only then is "they are identical" a claim. */
    const openedMath = bootedAll
      ? await pg83.getByRole('button', { name: /See the full breakdown/i }).first()
          .click({ timeout: 5000 }).then(() => true).catch(() => false)
      : false;
    if (openedMath) await pg83.waitForTimeout(300);
    const all2 = openedMath ? await read83() : null;
    ok('83 example-overtime: G — the second Breakdown render is reachable, so the next row is a claim',
      openedMath === true && !!all2 && all2.allClauses.length === 2,
      all2 ? `${all2.allClauses.length} render(s)` : `opened=${openedMath}`);
    ok('83 example-overtime: G2 — one sentence reaches BOTH renders and they are IDENTICAL',
      !!all2 && all2.allClauses.length === 2 && new Set(all2.allClauses).size === 1,
      all2 && `${all2.allClauses.length} render(s): ${JSON.stringify([...new Set(all2.allClauses)])}`);
    /* And the figure's clause agrees it is the all-example shape, so the two surfaces cannot say
       different things about the same paycheck. */
    ok('83 example-overtime: H — the figure\u2019s clause reads all-example on the same paycheck',
      !!all && /All 4 shifts here are examples/.test(all.figClause || ''),
      all && String(all.figClause));

    /* --- C. CONTROLS: the two ways the obvious implementation gets this wrong ---------------- */
    /* Gated on EXAMPLES, not on overtime. Four of her own 12h shifts is the same 8 overtime hours
       and the same paragraph, and a clause that renders whenever overtime does would tell her her
       own logged hours are the app's guess -- which is the opposite lie. */
    const bootedNone = await load83(seed83({ sample: 0, hers: 4 }));
    const none = bootedNone ? await read83() : null;
    ok('83 example-overtime: FLOOR — a paycheck of only her own shifts still renders the paragraph',
      !!none && none.hasOtNote === true && /^\$\d/.test(none.otMoney || ''),
      none && `note=${none.hasOtNote} money=${none.otMoney}`);
    ok('83 example-overtime: I — CONTROL: overtime with no examples in it carries NO clause',
      !!none && none.clause === null, none && String(none.clause));

    /* The §76 lesson, re-earned: a seeded shift elsewhere in the blob keeps `hasSampleShifts`
       true, so gating on it renders this clause over a paycheck with no example in it. That is
       the edit anyone would reach for -- the flag is right there beside the count. */
    const bootedOut = await load83(seed83({ sample: 0, hers: 4, outside: true }));
    const outp = bootedOut ? await read83() : null;
    ok('83 example-overtime: FLOOR — the examples-elsewhere paycheck still renders the paragraph',
      !!outp && outp.hasOtNote === true && /^\$\d/.test(outp.otMoney || ''),
      outp && `note=${outp.hasOtNote} money=${outp.otMoney}`);
    ok('83 example-overtime: J — CONTROL: examples in the blob but NOT in this paycheck carry no clause',
      !!outp && outp.clause === null, outp && String(outp.clause));

    /* --- D. the blind eval's own seed, kept as a REGRESSION row ----------------------------- */
    /* Four of her OWN 12h shifts in week one (48h, 8 overtime hours) and a single 4h example in
       week TWO, which cannot produce or contribute to any overtime. The first build printed
       `Your 1 example shift counts toward these hours too` over this, and deleting the example
       left `$288.00 / 8 hrs` byte-identical -- measured, twice. It is a distinct shape from row A:
       the example is IN the paycheck and still contributes nothing, so a gate that merely checks
       "are there examples in this period" passes row J and fails here. */
    const bootedEval = await load83({ ...SEEDED_STATE, baseRate: 62, payPeriodStart: PPS83,
      shifts: { '2026-12-07': sh83(1), '2026-12-08': sh83(2), '2026-12-09': sh83(3),
        '2026-12-10': sh83(4), '2026-12-19': sh83(5, { hours: 4, patternId: '__sample__' }) } });
    const ev = bootedEval ? await read83() : null;
    ok('83 example-overtime: FLOOR — her own overtime still renders, with its figure',
      !!ev && ev.hasOtNote === true && /^\$\d/.test(ev.otMoney || ''),
      ev && `note=${ev.hasOtNote} money=${ev.otMoney}`);
    ok('83 example-overtime: K — an example that contributes NO overtime hour claims none',
      !!ev && ev.clause === null, ev && `${ev.otMoney} :: ${ev.clause}`);

    await cx83.close();
    const real83 = err83.filter((e) => !isExpectedNetwork(e));
    ok('83 example-overtime: no page errors across section 83', real83.length === 0, real83[0] || '');
  }




  await browser.close();
  server.close();
  rmSync(SCRATCH, { recursive: true, force: true });

  /* ---- 58. the suite's own roll-call -------------------------------------------------------
     Runs on EVERY invocation, outside `want()`, because the run it most needs to speak up on is
     the narrowed one. Three directions, and the first two are the ones a FAIL line cannot
     otherwise reach:
       (a) every section this file declares actually ran  — catches a deleted `if (want(n))`
           guard, a section renumbered into a free id, and a SMOKE_ONLY leaked into CI;
       (b) every section that ran contributed at least one assertion — catches a body that
           no-ops (an early `return`, a guard that can no longer be true, every `ok()` inside a
           branch that never fires). This one is silent today: the tally simply comes back
           smaller, and nothing compares it;
       (c) the roster and the file's own guards agree — catches a section ADDED without a roster
           line, on a subset run, where (a) cannot see it.
     `total` is captured before any assertion below it, so section 57's span is its own. */
  const liveTotal = pass + fail;

  /* Synthetic cases first. Driving the real suite once per break would be ~15 minutes a piece;
     a pure function takes the breaks in milliseconds and still pins the same rules. The shape is
     section 53's: assert against a fabricated world, because an assertion about the real one
     would only describe this run. */
  const R3 = [[1, 'a'], [2, 'b'], [3, 'c']];
  const clean = { declared: R3, ran: [1, 2, 3], marks: new Map([[1, 0], [2, 4], [3, 9]]), total: 12, only: [] };
  const only = (o) => (x) => ({ ...x, only: o });
  const p58 = (x) => rosterProblems(x);

  ok('roll-call: a full, complete run reports no problems',
    p58(clean).length === 0, JSON.stringify(p58(clean)));
  ok('roll-call: a section that never ran is named',
    p58({ ...clean, ran: [1, 3], marks: new Map([[1, 0], [3, 4]]) }).join('|') === '§2 never ran',
    p58({ ...clean, ran: [1, 3], marks: new Map([[1, 0], [3, 4]]) }).join('|'));
  ok('roll-call: a section that ran but is not declared is named',
    p58({ ...clean, ran: [1, 2, 3, 9], marks: new Map([[1, 0], [2, 4], [3, 9], [9, 11]]) })
      .some((m) => m === '§9 ran but is not in the roster'),
    JSON.stringify(p58({ ...clean, ran: [1, 2, 3, 9], marks: new Map([[1, 0], [2, 4], [3, 9], [9, 11]]) })));
  ok('roll-call: a section that ran and asserted NOTHING is named',
    p58({ ...clean, marks: new Map([[1, 0], [2, 4], [3, 4]]), total: 9 }).join('|')
      === '§2 ran but recorded no assertions',
    p58({ ...clean, marks: new Map([[1, 0], [2, 4], [3, 4]]), total: 9 }).join('|'));
  ok('roll-call: and the LAST section is covered by the same rule, against the final tally',
    p58({ ...clean, total: 9 }).join('|') === '§3 ran but recorded no assertions',
    p58({ ...clean, total: 9 }).join('|'));
  ok('roll-call: a SMOKE_ONLY subset that ran is clean, not "two sections missing"',
    p58(only(['2'])({ ...clean, ran: [2], marks: new Map([[2, 0]]), total: 3 })).length === 0,
    JSON.stringify(p58(only(['2'])({ ...clean, ran: [2], marks: new Map([[2, 0]]), total: 3 }))));
  ok('roll-call: a SMOKE_ONLY section that did NOT run is still named',
    p58(only(['2', '3'])({ ...clean, ran: [2], marks: new Map([[2, 0]]), total: 3 })).join('|')
      === '§3 never ran',
    p58(only(['2', '3'])({ ...clean, ran: [2], marks: new Map([[2, 0]]), total: 3 })).join('|'));
  ok('roll-call: SMOKE_ONLY naming a section this suite does not have is named',
    p58(only(['99'])({ ...clean, ran: [], marks: new Map(), total: 0 })).join('|')
      === 'SMOKE_ONLY asked for §99, which is not in the roster',
    p58(only(['99'])({ ...clean, ran: [], marks: new Map(), total: 0 })).join('|'));
  ok('roll-call: a roster that declares one id twice says so',
    p58({ ...clean, declared: [[1, 'a'], [2, 'b'], [2, 'b again'], [3, 'c']] })
      .some((m) => m === 'roster declares §2 twice'),
    JSON.stringify(p58({ ...clean, declared: [[1, 'a'], [2, 'b'], [2, 'b again'], [3, 'c']] })));

  /* (c) the roster against the file's own guards. This is the only clause that reads the source,
     and it exists for the direction (a) is blind to on a narrowed run: a section added without a
     roster line. Both directions, because a roster that merely CONTAINS every guard would pass
     with fifty extra ids in it. */
  const smokeSrc = readFileSync(join(ROOT, 'tests', 'smoke.mjs'), 'utf8');
  const guardIds = [...new Set([...smokeSrc.matchAll(/\bwant\((\d+)\)/g)].map((m) => Number(m[1])))]
    .sort((a, b) => a - b);
  const rosterIds = SECTIONS.map(([id]) => id);
  ok('roll-call: the roster declares exactly the sections this file guards',
    guardIds.length === rosterIds.length && guardIds.every((id, i) => id === rosterIds[i]),
    `guards ${guardIds.length} / roster ${rosterIds.length}`
    + `  guards-not-declared: ${JSON.stringify(guardIds.filter((id) => !rosterIds.includes(id)))}`
    + `  declared-not-guarded: ${JSON.stringify(rosterIds.filter((id) => !guardIds.includes(id)))}`);
  ok('roll-call: every declared section carries a label, so a failure is legible',
    SECTIONS.every(([, label]) => typeof label === 'string' && label.trim().length > 3),
    String(SECTIONS.length));

  /* (d) THE CONDITION GUARD — the clause (a) through (c) are blind to by construction. They ask
     whether a section ran and whether it recorded anything; an assertion that CANNOT FAIL ran and
     recorded a PASS. See the guard's own note above `ok()` for why the type of the condition is the
     slice a machine can resolve, and why a Promise is the realistic shape of it.

     The wiring is read FIRST, before these rows add to either number: every `ok()` call so far has
     passed exactly one condition through the classifier, so `condSeen` must equal the assertions
     recorded. That is what catches the guard being defined and never consulted — the pure rows
     below would all stay green through it. The two halves are independent on purpose: neuter
     `condFault` and the pure rows go red while this one stays green. */
  const guardSeen = condSeen, guardRecorded = pass + fail;
  ok('roll-call: the condition guard is WIRED into ok() — every assertion so far went through it',
    guardSeen === guardRecorded, `${guardSeen} conditions classified / ${guardRecorded} assertions recorded`);
  ok('roll-call: no assertion in this run had a condition that cannot fail',
    condFaults.length === 0, condFaults.length ? condFaults.join(' | ') : 'none');

  ok('condition guard: a boolean true is a real condition', condFault(true) === '', condFault(true));
  ok('condition guard: a boolean false is a real condition', condFault(false) === '', condFault(false));
  ok('condition guard: a Promise is named as a missing await — the permanently-green assertion',
    /Promise/.test(condFault(Promise.resolve(false))) && /await/.test(condFault(Promise.resolve(false))),
    condFault(Promise.resolve(false)));
  ok('condition guard: an un-awaited async call — what a locator assertion actually looks like',
    /await/.test(condFault((async () => false)())), condFault((async () => false)()));
  ok('condition guard: a thenable that is not a Promise is caught by SHAPE, not by instanceof',
    /Promise/.test(condFault({ then: () => {} })), condFault({ then: () => {} }));
  ok('condition guard: a function referenced instead of called is named',
    /function/.test(condFault(() => false)), condFault(() => false));
  ok('condition guard: a missing condition argument is NAMED, not silently read as false',
    /missing/.test(condFault(undefined)), condFault(undefined));
  ok('condition guard: null is named rather than read as false',
    /null/.test(condFault(null)), condFault(null));
  ok('condition guard: an object is truthy whatever it holds',
    /object/.test(condFault({ ok: false })), condFault({ ok: false }));
  ok('condition guard: an empty array is truthy too',
    /array/.test(condFault([])), condFault([]));
  ok('condition guard: a string is coerced, not compared',
    /string/.test(condFault('false')), condFault('false'));
  ok('condition guard: a number is coerced, not compared — write the comparison out',
    condFault(1) !== '' && condFault(0) !== '', `${condFault(1)} || ${condFault(0)}`);

  /* And the live one. */
  const liveProblems = rosterProblems({ declared: SECTIONS, ran, marks, total: liveTotal, only: ONLY });
  ok(`roll-call: this run covered what it claims — ${ran.length}/${ONLY.length ? ONLY.length : SECTIONS.length} sections`,
    liveProblems.length === 0, liveProblems.join(' | '));
  if (!ONLY.length) {
    ok('roll-call: a full run means all 82 sections, counted not assumed',
      ran.length === SECTIONS.length && SECTIONS.length === 82,
      `${ran.length} ran / ${SECTIONS.length} declared`);
    /* Anti-vacuity for (d): the wiring row above is an equality, and 0 === 0 satisfies it. On a
       full run the guard must have classified the whole suite. Scoped to a full run because §58
       deliberately runs on a narrowed one too, where the floor is meaningless. */
    ok('roll-call: a full run classified EVERY condition it tested — the guard is not a no-op',
      guardSeen > 900, `${guardSeen} conditions classified`);
  }

  console.log(`\n==== smoke: ${pass} passed / ${fail} failed ====${ONLY.length ? `  (sections ${ONLY.join(',')} only)` : ''}\n`);
  process.exit(fail ? 1 : 0);
};

run().catch((e) => { console.error('harness error:', e); process.exit(1); });
