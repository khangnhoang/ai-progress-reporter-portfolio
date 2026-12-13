// n8n Code: full responses keep an empty page visible to downstream nodes.
const repo = 'https://github.com/OWNER_PLACEHOLDER/REPO_PLACEHOLDER';
function readPages(name, pulls) {
  const pages = $(name).all();
  if (!pages.length) throw new Error('Missing GitHub response: ' + name);
  const rows = new Map();
  for (const [i, { json: page }] of pages.entries()) {
    if (page.statusCode !== 200 || !Array.isArray(page.body)) throw new Error('Invalid GitHub response: ' + name);
    const more = /rel="next"/.test(page.headers?.link ?? '');
    if (more !== (i < pages.length - 1)) throw new Error('Incomplete GitHub pagination: ' + name);
    for (const row of page.body) {
      const n = row.number;
      const isPR = pulls || row.pull_request !== undefined;
      const url = repo + (isPR ? '/pull/' : '/issues/') + n;
      if (!Number.isSafeInteger(n) || n < 1 || row.html_url !== url ||
          !['open','closed'].includes(row.state) || typeof row.title !== 'string' ||
          !row.title.trim() || !Number.isFinite(Date.parse(row.updated_at))) {
        throw new Error('Invalid GitHub record in ' + name);
      }
      const prev = rows.get(n);
      if (prev && (prev.updated_at !== row.updated_at || prev.html_url !== url || prev.state !== row.state))
        throw new Error('Conflicting duplicate #' + n);
      rows.set(n, row);
    }
  }
  return rows;
}
const issues = readPages('Fetch GitHub Issues', false);
const pulls = readPages('Fetch Pull Requests', true);
const output = [];
for (const [n, issue] of issues) {
  const pr = pulls.get(n);
  if ((issue.pull_request !== undefined) !== Boolean(pr) || (pr && pr.state !== issue.state))
    throw new Error('Inconsistent PR snapshot #' + n + '. Run again.');
  pulls.delete(n);
  const due = issue.milestone?.due_on ?? null;
  const merged = pr?.merged_at ?? null;
  if ([due, merged].some(d => d !== null && !Number.isFinite(Date.parse(d))) ||
      (pr && (pr.merged_at === undefined || (merged && issue.state === 'open'))))
    throw new Error('Invalid dates or merge state #' + n);
  const assignees = Array.isArray(issue.assignees) ? issue.assignees.map(a => a.login) : null;
  if (assignees?.some(a => typeof a !== 'string' || !a)) throw new Error('Invalid assignee #' + n);
  output.push({json: {
    number: n, title: issue.title, html_url: issue.html_url, state: issue.state,
    ...(pr ? {pull_request: true} : {}), mergedAt: merged, stateReason: issue.state_reason ?? null,
    assignees, labels: issue.labels?.map(l => typeof l === 'string' ? l : l.name) ?? null,
    milestone: issue.milestone?.title ?? null, due, createdAt: issue.created_at ?? null,
    updatedAt: issue.updated_at, closedAt: issue.closed_at ?? null
  }});
}
if (pulls.size) throw new Error('PR missing from Issues response. Run again.');
// Control item only. Never count it as work.
return output.length ? output : [{json:{empty:true}}];
