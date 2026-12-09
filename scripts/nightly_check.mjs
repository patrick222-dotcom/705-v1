#!/usr/bin/env node
// Holds the nightly loop's self-editing to its contract (docs/nightly/playbook.md).
// The loop rewrites part of its own instructions, so this checks the part it may NOT rewrite,
// and caps the parts it may: every unbounded file the loop has owned grew without limit.
// Exits 1 on any failure and prints what it resolved, not just the caps.
// The loop may not edit this file (playbook → Fixed, hard line 6).
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.env.NIGHTLY_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'docs', 'nightly');
// sha256 of the text between the fixed markers. Changing the contract is a human edit to both.
const FIXED_SHA256 = 'facd04a492d80a2e3b0678270e5e76fd39c76b9028918d20f7359572d5badd67';
const CAPS = { playbookLines: 130, rules: 15, ruleLines: 3, openIdeas: 12, shippedLines: 30, rows: 60 };

const fails = [];
const seen = [];
const must = (cond, msg) => { if (!cond) fails.push(msg); };
const read = (f) => {
  const p = join(DIR, f);
  if (!existsSync(p)) { fails.push(`${f} is missing — the loop cannot run without it`); return null; }
  return readFileSync(p, 'utf8');
};
// Lines from a "## <prefix>" heading up to the next "## ".
const section = (text, prefix) => {
  const lines = text.split('\n');
  const i = lines.findIndex((l) => l.startsWith('## ' + prefix));
  if (i < 0) return null;
  const out = [];
  for (const l of lines.slice(i + 1)) { if (l.startsWith('## ')) break; out.push(l); }
  return out;
};
// Top-level list items with their continuation lines.
const items = (lines, marker) => {
  const out = [];
  for (const l of lines) {
    if (l.startsWith(marker)) out.push([l]);
    else if (out.length && /^\s+\S/.test(l)) out[out.length - 1].push(l);
  }
  return out;
};

const pb = read('playbook.md');
if (pb) {
  const n = pb.split('\n').length;
  must(n <= CAPS.playbookLines, `playbook.md is ${n} lines (cap ${CAPS.playbookLines})`);
  const b = pb.split('<!-- fixed:begin -->'), e = pb.split('<!-- fixed:end -->');
  if (b.length !== 2 || e.length !== 2) fails.push('playbook.md must hold each fixed marker exactly once');
  else {
    const fixed = b[1].split('<!-- fixed:end -->')[0];
    const h = createHash('sha256').update(fixed).digest('hex');
    must(h === FIXED_SHA256, `playbook.md's Fixed section changed (sha256 ${h.slice(0, 12)}…) — the loop may not edit its own contract`);
    must(fixed.includes('No wage core'), 'Fixed section no longer carries the wage-core line');
    seen.push(`fixed ${h.slice(0, 12)}`);
  }
  const rl = section(pb, 'Rules learned');
  if (!rl) fails.push('playbook.md has no "## Rules learned" section');
  else {
    const rules = items(rl, '- ');
    must(rules.length <= CAPS.rules, `${rules.length} learned rules (cap ${CAPS.rules})`);
    rules.forEach((r, i) => {
      must(r.length <= CAPS.ruleLines, `rule ${i + 1} is ${r.length} lines (cap ${CAPS.ruleLines})`);
      must(/\(.*\d{4}-\d{2}-\d{2}/.test(r.join(' ')), `rule ${i + 1} cites no dated scorecard row`);
    });
    seen.push(`${rules.length} rules`);
  }
}

const ideas = read('ideas.md');
if (ideas) {
  const open = section(ideas, 'Open');
  if (!open) fails.push('ideas.md has no "## Open" section');
  else {
    const o = items(open, '- [ ]');
    must(o.length <= CAPS.openIdeas, `${o.length} open ideas (cap ${CAPS.openIdeas})`);
    must(items(open, '- [x]').length === 0, 'a done idea is still under ## Open — move it to Shipped / dropped');
    seen.push(`${o.length} open ideas`);
  }
  const done = section(ideas, 'Shipped');
  if (!done) fails.push('ideas.md has no "## Shipped / dropped" section');
  else {
    const k = done.filter((l) => l.trim()).length;
    must(k <= CAPS.shippedLines, `Shipped / dropped is ${k} lines (cap ${CAPS.shippedLines})`);
  }
}

const sc = read('scorecard.md');
if (sc) {
  const lines = sc.split('\n');
  const header = lines.find((l) => /^\|\s*date\s*\|/.test(l));
  if (!header) fails.push('scorecard.md has no table header');
  else {
    const cols = header.split('|').length;
    const rows = lines.filter((l) => /^\|\s*\d{4}-\d{2}-\d{2}/.test(l));
    must(rows.length <= CAPS.rows, `${rows.length} scorecard rows (cap ${CAPS.rows}) — fold the oldest 30 into Earlier`);
    rows.forEach((r) => must(r.split('|').length === cols, `scorecard row has the wrong number of cells: ${r.slice(0, 40)}…`));
    seen.push(`${rows.length} scorecard rows`);
  }
}

if (fails.length) {
  console.error('nightly-check: FAIL');
  for (const f of fails) console.error('  ✗ ' + f);
  process.exit(1);
}
console.log('nightly-check: ok — ' + seen.join(', '));
