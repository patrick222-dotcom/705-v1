#!/usr/bin/env node
/* The operating committee's caps (docs/leadership.md), held mechanically.
 *
 * The structure's most likely failure is that it regrows the sprawl it exists to remove: a fourth
 * thread "just for now", a seat queue that quietly reaches twenty, a brief that becomes a report.
 * Prose caps lost that fight once already (BACKLOG.md reached 4,200 lines), so these fail CI.
 *
 *   node scripts/cos_check.mjs [root]     exits 1 with one line per broken cap
 *
 * check_build.mjs imports cosViolations() so the deploy gate holds the caps too. The optional root
 * exists so the caps can be negative-tested against a scratch copy, never the working tree.
 *
 * ---------------------------------------------------------------------------------------------
 * The counting was two regexes until 2026-12-03, and it was wrong in BOTH directions.
 *
 * `docs/leadership.md` says "All three caps are enforced by scripts/cos_check.mjs, which
 * check_build.mjs runs, so a fourth thread fails CI." Measured before this rewrite, four
 * realistic edits left the check printing `✓ operating-committee caps hold`:
 *
 *   (a) a seat queue normalized from `1. ` to `- ` bullets and grown to NINE items. The cap was
 *       `(q.match(/^\d+\. /gm) || []).length`, so a bullet list counts ZERO and the cap is gone
 *       entirely, not merely loosened. This is the likeliest of the four, because `now.md`'s own
 *       decision list uses `- ` while the seat queues use `1. ` — the two halves of this file
 *       disagree, so anyone normalizing them silently deletes one cap or the other.
 *   (b) `## Needs Pat` normalized the other way, to `1. `, and grown to SEVEN decisions — the
 *       mirror image, since that cap was `(needs.match(/^- /gm) || []).length`.
 *   (c) the same seat queue renumbered `1)` instead of `1.`, nine items.
 *   (d) a fourth REAL thread placed under `## Parked` instead of `## Threads`. The cap sections
 *       first, so it never saw it — while the SessionStart hook scans the whole file and printed
 *       `The 4 live threads:` into every new session. The cap failed open on the one artefact
 *       Pat is meant to read, and the mechanism that announces threads was the one contradicting
 *       it.
 *
 * And the two mechanisms disagreed in the other direction too, which is the half that gets a
 * check weakened by whoever meets it:
 *
 *   (e) a `### How to read this` note inside `## Threads` turned the gate RED with the message
 *       `now.md has 4 threads (cap 3) — park one or propose a swap`, about a file with three
 *       threads. The hook, which matches on thread SHAPE, correctly ignored it.
 *   (f) T3's em-dash written as a plain hyphen — one character — left the cap GREEN while the
 *       hook silently dropped the thread: every session was then told there were 2 live threads
 *       and `personas` vanished from session context. That is precisely the failure the hook's
 *       own header says it exists to prevent ("the MCP gateway sat for weeks because nothing
 *       connected the sessions that touched it to anything Pat reads").
 *
 * So the fix is not a wider regex. There is ONE definition of a thread now — `threadsIn()`,
 * exported here and imported by `scripts/hooks/session_start_cos.mjs` — so the cap and the hook
 * cannot drift apart again. The list caps count ITEMS structurally: both marker families
 * (`-`/`*`/`+` and `N.`/`N)`), top level only, fenced code stripped first. Two clauses are new:
 * a thread-shaped heading outside `## Threads` fails (d), and a `### ` heading inside it that is
 * NOT thread-shaped fails and says so (e's misdiagnosis, repaired rather than merely silenced —
 * the hook will skip such a heading, so it is invisible to every session).
 *
 * Anything that resolves nothing fails: if the walk finds zero threads AND zero seat-queue items,
 * every cap reads 0 and would pass on an empty tree. `## Needs Pat` is deliberately NOT in that
 * floor — "Nothing open." is its correct state and is the live one today.
 *
 * No live defect was found: the tree holds 3 threads, 4/2/3/1 seat items and a 33-line brief, so
 * this is a regression guard like smoke §54 and §62, not a fix for an observed break.
 */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const CAPS = { threads: 3, decisions: 3, seatQueue: 5, briefLines: 40 };
export const SEATS = ['cto', 'coo', 'risk', 'cfo'];

/* Fenced blocks are prose about the format, not the format. `now.md` is allowed to show the shape
   of a thread in an example, and a seat queue is allowed to quote a numbered list; neither is an
   item. Stripping them first also stops a fenced `## Heading` from cutting a section short. */
const stripFences = (md) =>
  md.replace(/^(?:[ \t]*)(`{3,}|~{3,})[^\n]*\n[\s\S]*?^(?:[ \t]*)\1[^\n]*$/gm, '')
    .replace(/^(?:[ \t]*)(`{3,}|~{3,})[^\n]*\n[\s\S]*$/m, '');   // unterminated fence: drop the tail

// Lines between `## <heading>` and the next `## `.
const section = (md, heading) => {
  const m = md.match(new RegExp(`^## ${heading}\\s*$([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm'));
  return m ? m[1] : null;
};

/* Every `### ` heading, with the offset it sits at, so a caller can ask where it is. */
const headings = (md) => [...md.matchAll(/^### +(.+?)[ \t]*$/gm)].map((m) => ({ text: m[1], at: m.index }));

/* THE definition of a thread, shared with scripts/hooks/session_start_cos.mjs.
 *
 * `### T<n> \`<name>\` <dash> <title>`. The dash may be an em-dash, an en-dash or a plain hyphen:
 * the hook used to require the em-dash alone, so one ordinary keystroke dropped a live thread out
 * of every session's context while leaving the cap green (measured — case (f) above). Accepting
 * all three is what makes the two readers agree.
 */
const THREAD_RE = /^(T\d+) +`([^`]+)` +[—–-] +(.+)$/;

export function threadsIn(md) {
  return headings(stripFences(md))
    .map((h) => ({ h, m: THREAD_RE.exec(h.text) }))
    .filter(({ m }) => m)
    .map(({ h, m }) => ({ id: m[1], name: m[2], title: m[3], at: h.at, label: `${m[1]} \`${m[2]}\` — ${m[3]}` }));
}

/* Top-level list items in a block: `- `, `* `, `+ `, `1. `, `1) `. Indented markers are
   continuations of the item above them, so a decision with sub-bullets is ONE decision. Both
   marker families count, because which one a list uses says nothing about how many items it has
   — and counting one family was how a nine-item queue read as zero (cases (a)–(c) above). */
const items = (block) => (block.match(/^(?:[-*+]|\d+[.)]) +\S/gm) || []).length;

export function cosViolations(root) {
  const read = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : null);
  const out = [];
  let resolved = 0;   // anti-vacuity: the walk must resolve SOMETHING

  const now = read('docs/cos/now.md');
  if (now == null) return ['docs/cos/now.md is missing'];
  const nowClean = stripFences(now);

  const threadBlock = section(nowClean, 'Threads');
  if (threadBlock == null) out.push('now.md has no "## Threads" section');
  else {
    const inSection = threadsIn(threadBlock);
    resolved += inSection.length;
    if (inSection.length > CAPS.threads) {
      out.push(`now.md has ${inSection.length} threads (cap ${CAPS.threads}) — park one or propose a swap`);
    }

    /* A `### ` heading under ## Threads that is not thread-shaped: the SessionStart hook matches
       on shape, so it will not print this one and no session will ever hear about it. Named for
       what it is instead of being miscounted as a fourth thread. */
    for (const h of headings(threadBlock)) {
      if (!THREAD_RE.test(h.text)) {
        out.push(`now.md: "### ${h.text}" is under ## Threads but is not a thread — `
          + 'the SessionStart hook will skip it. Use `### T<n> `name` — title`, or move it out');
      }
    }

    /* A thread-shaped heading ANYWHERE else in now.md. The hook scans the whole file, so it
       prints this one into every session while the cap, which sections first, cannot see it —
       the cap then reports a 3-thread committee that the hook announces as 4. */
    const outside = threadsIn(nowClean).filter((t) => !inSection.some((i) => i.id === t.id && i.title === t.title));
    for (const t of outside) {
      out.push(`now.md: thread ${t.id} \`${t.name}\` sits outside "## Threads" — `
        + 'the SessionStart hook prints it but the cap cannot count it; move it under ## Threads or drop the thread shape');
    }
  }

  const needs = section(nowClean, 'Needs Pat');
  if (needs == null) out.push('now.md has no "## Needs Pat" section');
  else {
    /* No floor here on purpose: "Nothing open." is the correct state, and is the live one. */
    const n = items(needs);
    if (n > CAPS.decisions) out.push(`now.md has ${n} open decisions (cap ${CAPS.decisions}) — the rest wait`);
  }

  for (const seat of SEATS) {
    const md = read(`docs/cos/seats/${seat}.md`);
    if (md == null) { out.push(`docs/cos/seats/${seat}.md is missing`); continue; }
    const q = section(stripFences(md), 'Queue \\(max 5\\)');
    if (q == null) { out.push(`${seat}.md has no "## Queue (max 5)" section`); continue; }
    const n = items(q);
    resolved += n;
    if (n > CAPS.seatQueue) out.push(`${seat}.md queue has ${n} items (cap ${CAPS.seatQueue}) — park one`);
  }

  const brief = read('docs/cos/brief.md');
  if (brief == null) out.push('docs/cos/brief.md is missing');
  else {
    const n = brief.trimEnd().split('\n').length;
    if (n > CAPS.briefLines) out.push(`brief.md is ${n} lines (cap ${CAPS.briefLines}) — one screen`);
  }

  /* Every cap above is an upper bound, so a counter that resolves nothing passes all of them. The
     tree holds 3 threads and 10 seat items today; zero means the counting broke, not that the
     committee is empty. */
  if (!out.length && resolved === 0) {
    out.push('the caps resolved 0 threads and 0 seat-queue items — every cap is an upper bound, '
      + 'so this passes vacuously; the item counting is broken or docs/cos/ is empty');
  }
  return out;
}

/* What the caps actually RESOLVED, for the gate's one-line summary. Every other check in
   `check_build.mjs` prints a measurement rather than a restatement of its own rule — the `[cos]`
   check used to print `≤3 threads, ≤3 decisions, ≤5 per seat queue, brief ≤40 lines`, which is
   the caps read back and is true whatever the files say. */
export function cosFacts(root) {
  const read = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : null);
  const now = read('docs/cos/now.md');
  const nowClean = now == null ? '' : stripFences(now);
  const tBlock = section(nowClean, 'Threads');
  const nBlock = section(nowClean, 'Needs Pat');
  const seats = SEATS.map((seat) => {
    const md = read(`docs/cos/seats/${seat}.md`);
    const q = md == null ? null : section(stripFences(md), 'Queue \\(max 5\\)');
    return q == null ? null : items(q);
  });
  const brief = read('docs/cos/brief.md');
  return {
    threads: tBlock == null ? null : threadsIn(tBlock).length,
    decisions: nBlock == null ? null : items(nBlock),
    seatItems: seats.reduce((a, n) => a + (n || 0), 0),
    briefLines: brief == null ? null : brief.trimEnd().split('\n').length,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..');
  const v = cosViolations(root);
  if (v.length) { for (const l of v) console.error(`✗ ${l}`); process.exit(1); }
  console.log('✓ operating-committee caps hold');
}
