# Run the two workflows locally

Use Docker with Linux containers and Compose. Node.js 24 is only needed for
the tests and fixture generator. To inspect a result without network access,
open [the archived report](../examples/sample-report.html) in your browser.
No access to the original project is required.

## Select one repository

Choose a small GitHub.com test repository with Issues enabled and only
non-sensitive project data. Use its exact canonical owner and name, including
case. Avoid redirects. One existing open issue makes the first run easier
to inspect. An empty repository skips the reporting model.

1. Copy both JSON files from [workflows](../workflows) into a local
   folder outside the checkout. Preserve the original files for tests.
2. In **each copy**, replace every literal `OWNER_PLACEHOLDER` with your
   GitHub login or organization and every `REPO_PLACEHOLDER` with the
   repository name. Use only the canonical individual names, without slashes,
   quotes, URL parameters or a full URL. For example, for
   `example-org/project-tracker` use `example-org` and `project-tracker`.
3. Confirm neither placeholder remains. Check Project Configuration,
   both Fetch nodes, Validate and Reconcile Pages and the report renderer.
   The GET expressions, record URL checks and output links must agree.
   Changing only Project Configuration will fail. Keep both host restrictions,
   the exact repository comparisons and disabled redirects.
4. Inspect Prepare Gemini Request and Safe Project Snapshot. Each contains
   a map of three reviewed project titles. Other titles become null in model
   input. Keep this default or explicitly review each permitted title and
   number in both maps. Never pass arbitrary text through the filter.
   The local HTML still displays original titles and assignee names.

The distributed copies use generic project wording in the model instructions.
The original report and conversation show the development configuration.
The JSON embeds all code needed at runtime. Editing a file in src alone does
not change the imported workflow.

## Start n8n

Run from the repository root. If port 5689 is occupied, set N8N_LOCAL_PORT
in a local .env using [.env.example](../.env.example) and adjust the URL.

```sh
docker compose config --quiet
docker compose up -d
docker compose ps
```

Open [n8n](http://localhost:5689) and create the local owner account.
The service binds to loopback. Its named volume persists credentials,
encryption settings, workflows and execution data. Keep that volume private.
Use `docker compose stop` and `docker compose start` between sessions.

## Import and bind credentials

Create two blank workflows. For each one, open the editor menu, choose
**Import from File**, select its configured JSON and save. Keep both
unpublished. Use the local editor only. [n8n import guide](https://docs.n8n.io/workflows/export-import/)

| Nodes | Credential to select in n8n |
|---|---|
| Fetch GitHub Issues and Fetch Pull Requests in both workflows | Generic Credential Type → Header Auth. Name `Authorization`, value `Bearer YOUR_TOKEN`. Select a fine-grained token restricted to the chosen repository with Issues and Pull requests read access. |
| Generate Gemini Summary and Correct Gemini Draft | Generic Credential Type → Custom Auth. Use `{"headers":{"x-goog-api-key":"YOUR_KEY"}}` in the credential editor. |
| Google Gemini Chat Model | Use the native Gemini credential and enter your API key there. Keep the selected Gemini 3.1 Flash-Lite model if available to your project. |

Replace credential examples **only** inside n8n. Never paste real values into
the workflow JSON, chat or Git. Verify project billing is off and free quota
is available before model calls. Model availability varies. Review
[GitHub Issues](https://docs.github.com/en/rest/issues/issues#list-repository-issues),
[Pull Requests](https://docs.github.com/en/rest/pulls/pulls#list-pull-requests)
and [Gemini key handling](https://ai.google.dev/gemini-api/docs/api-key).

## Verify a run

- Reporter: select **Execute workflow**. Open `reports/progress.html` locally.
  Check the timestamp, totals and source links against your repository.
  Use **Executions → Report Data** to inspect `summary.source`, `reason`,
  `attempts` and `usage`. For a model-free exercise with live GitHub, set
  `testInvalidOutput` in Set Summary Priority to true and restore it afterward.
- Assistant: select **Open chat**. Ask about an actual issue number.
  Open **Executions**, choose the timestamp and expand **Logs → AI Agent**.
  Select the tool row to compare Input and Output. The response field
  contains JSON serialized as a string. Check Safe Project Snapshot for
  structured data. Each message starts fresh. Avoid sensitive questions.
- Manual history is subject to pruning (72 hours or 100 executions in this
  configuration). Do not share raw logs or reports containing private data.

## Troubleshooting

| Symptom | Check |
|---|---|
| GitHub 401, 403 or 404 | Check credential selection, repository spelling, token scope, access and quota. Check the first failed node before interpreting an empty result. |
| Incomplete pagination or inconsistent PR | Check page limits, then retry after updates settle. Use a smaller test project if over the limit. |
| Invalid staleDays | Use a positive integer in Project Configuration. |
| Rule-based brief | Check the test flag, model availability, quota and the validator reason. The agent has no equivalent rule-based fallback. |
| Old or missing file | Inspect Save Local Report and the reports bind mount. A failed run can leave an old file. Avoid concurrent runs. |
