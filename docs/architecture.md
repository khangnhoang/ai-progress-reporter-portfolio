# Architecture and operating limits

## Scope

This local prototype answers four questions for a manager. What is open,
what is finished, who owns each task, and which risks are supported by evidence?
It runs manually against one explicitly allowed repository. The report is a
point-in-time snapshot. It cannot measure effort, business impact or progress
since the previous run.

## Data contracts

1. Project Configuration emits one record. Only the configured repository
   is accepted by the URL expressions. Cross-origin redirects are disabled.
2. Two authenticated GET requests read [issues](https://docs.github.com/en/rest/issues/issues)
   and [pull requests](https://docs.github.com/en/rest/pulls/pulls) across all states.
   Page numbers advance locally. The Link header signals whether more data
   exists. The last page must have no next link. Each endpoint has a five-page
   limit. Full responses preserve an empty array as a page with an empty body.
3. Validate and Reconcile Pages checks status, shape, source URL, dates and
   duplicates. The issue listing includes PRs. Match the pull_request marker
   to a PR with the same repository number. Disagreement between snapshots
   stops the run. GitHub offers no transaction across both calls.
4. Edit Fields keeps typed fields and metadata. IF exposes the PR and issue
   counts separately for debugging. Merge appends both groups. A control item
   carries an empty snapshot through n8n and is excluded from all counts.
5. Calculate Progress and Risks consumes the batch once and returns a single
   snapshot with metrics and items. Only state_reason completed counts as
   completed. A closed PR requires merged_at to count as merged. All other
   closures are listed separately.
6. Open records with an empty assignee list are unassigned. Missing lists
   are unknown. A milestone date is a shared target. The overdue count covers
   only dated open records and is unknown if none of the open items are dated.
   Stale means no update for at least five full days by default. A recent
   comment can reset this proxy without work actually advancing.
7. The model sees aggregate counts, up to 25 prioritized references and only
   explicitly reviewed title matches. It cannot request tools or change the
   data source. Only the two Gemini nodes share the Custom Auth credential.
   The maximum is two calls with 2,048 output tokens each. The second call
   receives a validation message and the original evidence. No raw failed
   response is replayed. HTTP errors, empty snapshots and truncation bypass
   correction. Usage counts reflect only metadata returned by the provider.
8. The validator checks JSON keys, IDs, selected status words and action
   scope. It cannot prove every sentence true. Review AI prose with the links.
   The deterministic path preserves the work list and calculable risk flags.
9. HTML uses escaped text, locally constructed URLs, an inline stylesheet and
   no JavaScript. File conversion and writing use native n8n nodes. Report
   writes share a fixed filename. Run serially to avoid competing writes.
   A failed upstream step can leave an older report in place.

## Debugging

Compare the execution timestamp with the file timestamp. Inspect the first
failed node, then its input and the referenced configuration. A green run
can still have a fallback. Check summary.source, reason, attempts, firstFailure
and usage in Report Data. Never paste raw provider errors or credentials into
a public ticket. Treat local execution history as sensitive.

## Reproduction

Use the [setup guide](setup.md). The exported n8n JSON is authoritative
for import. Code under src mirrors its Code nodes. Run the tests after edits
and review the exported JSON for secrets and pinned payloads before sharing.
The selected repository must be accessible to the credential owner. To use a
different repository, deliberately review the URL guard, source checks, report
links and title allowlist together.

## Project Assistant Agent

Each chat message (1–450 characters before trimming, nonblank) starts
two fixed GitHub GET paths with up to two pages each. Even a refusal
can incur these reads. No chat text controls a URL. The workflow reuses
the classification logic and keeps at most 25 records. Only exact reviewed
titles for issues #1–3 can pass. Bodies, comments and logins stay out of
tool results. A truncated snapshot cannot establish absence.

The native AI Agent can request three local Code Tools. Get Issues filters
open, closed or all issues. Get Pull Requests lists all snapshot PRs.
Get Issue Details accepts a positive issue number. These operations have
no GitHub credential, network request or write path. The model receives
tool results and drafts a Vietnamese response. No chat memory is attached.

Gemini 3.1 Flash-Lite has a 1024-token output limit per response. The agent
has three iterations. The prompt asks for at most two tool calls. Parallel
calls can exceed that request. The iteration setting limits rounds and
does not enforce a total tool count. Each new message uses fresh quota.
Check claims against tool output before acting on a conversational answer.
