#!/usr/bin/env node
// Claude Code SessionStart hook: puts the operating committee's 3 threads in front of every new
// session (docs/leadership.md → Capturing off-plan work, net 3). Stdout becomes session context.
//
// Pat starts fresh sessions on new ideas; that is expected. What this prevents is the work
// vanishing from the plan — the MCP gateway sat for weeks because nothing connected the sessions
// that touched it to anything Pat reads. Never blocks: any failure prints nothing and exits 0.
//
// The thread pattern used to live here as a second copy, and it had drifted from the cap that
// `scripts/cos_check.mjs` enforces — measured 2026-12-03, in both directions. This hook required
// an em-dash, so T3 written with a plain hyphen was silently dropped and every session was told
// there were 2 live threads while the cap stayed green; and it scanned the whole file, so a
// fourth thread parked under `## Parked` was printed here as a 4th live thread while the cap,
// which sections first, could not see it. There is one definition now and it is imported.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

let threads;
try {
  const { threadsIn } = await import('../cos_check.mjs');
  threads = threadsIn(readFileSync(join(ROOT, 'docs/cos/now.md'), 'utf8'));
} catch {
  process.exit(0);
}
if (!threads.length) process.exit(0);

process.stdout.write(`Operating committee (docs/leadership.md). The ${threads.length} live threads:
${threads.map((t) => `  - ${t.label}`).join('\n')}
If this session's work belongs to one, end each commit message with a \`Thread: <id>\` trailer.
If it belongs to none, that is fine — before finishing, add one line to docs/cos/inbox.md under
"## Open" (format is in that file) so the chief of staff can bring it into the plan.
`);
