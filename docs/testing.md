# Verification and evidence

## Reproduce without credentials

Run from the repository root with Node.js 24. No npm dependencies are required.

```sh
node --test tests/*.test.cjs
docker compose config --quiet
```

All 16 tests passed on the distribution copy. These tests exercise embedded
JavaScript and configuration, not external services.

| Suite | Cases | Coverage |
|---|---:|---|
| [Processing](../tests/processing.test.cjs) | 5 | Empty input, missing vs zero, closure and merge states, duplicate pages, invalid dates, incomplete responses, source parity |
| [Summary](../tests/summary.test.cjs) | 5 | Auth separation, untrusted title exclusion, evidence limits, invalid claims, correction, quota and truncation |
| [Report](../tests/report.test.cjs) | 3 | Escaping, URL rejection, local time and summary labels |
| [Assistant](../tests/agent.test.cjs) | 3 | Snapshot filtering, issue and PR separation, missing values, invalid IDs and question length |

### Isolated n8n replay

On a POSIX shell with Docker, use the bundled [generator](../scripts/fixtures.cjs).
Run only in a fresh container. The generated workflows replace both providers
with local nodes and reuse the report filename. No development volume is mounted.

```sh
node scripts/fixtures.cjs
docker run --rm --network none \
  -v "$PWD/workflows:/import:ro" -v "$PWD/reports/fixtures:/fixtures:ro" \
  -e N8N_DIAGNOSTICS_ENABLED=false \
  -e N8N_RESTRICT_FILE_ACCESS_TO=/home/node/.n8n-files \
  --entrypoint sh docker.n8n.io/n8nio/n8n:3.5.6 -ec '
    mkdir -p /home/node/.n8n-files
    n8n import:workflow --separate --input=/import/
    n8n import:workflow --input=/fixtures/input.json
    n8n list:workflow
    for n in FixtureEmpty FixtureMixed FixtureOnlyPR
    do
      n8n execute --id="$n"
      wc -c /home/node/.n8n-files/progress.html
    done'
```

Both distribution templates imported in n8n 3.5.6. Three fixture executions
produced HTML (5,165 / 6,515 / 5,748 bytes in the verification run).
Check for zero work, one overdue issue plus one merged PR after deduplication,
and a closed unmerged PR respectively. The mixed fixture supplies an invalid
draft then a valid correction. The PR-only case simulates a quota error.
File sizes alone are not correctness assertions.

## Observations from development with live providers

The following results were recorded on 13 December 2026 before distribution
placeholders were introduced. The sanitized templates were not run against
a second live repository. Screenshots are excerpts. No raw runs are included.

| Scenario | Observation | Outcome |
|---|---|---|
| GitHub snapshot | Three open unassigned issues, no PRs, three missing dates | Overdue unknown, not zero |
| Separate API check | Page size one returned three pages. A missing issue returned HTTP 404. | Expected stop on missing resource |
| Earlier Gemini configuration | HTTP 503, and a separate draft cut off at MAX_TOKENS | Fallback. Minimal thinking produced a complete response on retest. |
| Human review | A valid draft inferred an unsupported use case | Failed review. Clarified project scope and reviewed the next draft. |
| Report sample | One Gemini call, 599 tokens, seven-day threshold | [Archived result](../examples/sample-report.html), private destinations removed |
| Configuration fault | Zero-day threshold stopped calculation | Changed to five days. Retest wrote HTML with one call and 612 tokens. |
| Persistence | Restarted local n8n and inspected history | Prior runs remained available and the workflow ran again |
| Agent | Listed open issues, looked up issue 2, queried PRs and acknowledged the missing deadline for issue 1 | Tool choices matched the questions |
| Write request | Refused assignment and closure | No tool call, one model call. Pre-model GitHub reads still ran. |

The owner's malformed JSON exercise used live GitHub and a simulated model
failure with **zero** model requests. Real nonempty PRs, production load,
concurrent writes, systematic prompt-injection resistance and accuracy
benchmarks remain unverified. See [setup](setup.md) for a live check.
