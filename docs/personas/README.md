# Personas: asks and canaries

The nightly's blind eval (`docs/nightly/playbook.md` step 7) grades each build against an **ask**:
a job one persona needs done, in her words, with pass/fail acceptance lines. Personas themselves
stay in `docs/reddit_personas.json`; evidence stays in `docs/reddit_seed.json`.

- `asks.json` — 12 asks for the four personas the loop uses (Priya, Val, Nia, Nadia).
- `canaries.json` — 6 nurse asks run on every build, plus 2 system checks that need agent tools.

The loop may read this directory and may not edit it (hard line 6): it does not write its own
exam. `scripts/nightly_check.mjs` fails if an ask names a missing persona or insight, or a canary
names a missing ask. Edits here are Pat's.

Not built yet, and deliberately out of this change: the weekly evidence intake, the tool shim
that would let the `agent-assisted` and `agent-autonomous` lanes run, and a cap on eval-sourced
ideas in `ideas.md`. Design: the "BadgeBudget persona feedback sketch" doc (2026-12-22).
