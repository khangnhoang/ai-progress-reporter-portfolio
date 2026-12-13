const { staleDays, owner, repository } = $('Project Configuration').first().json;
if (!Number.isInteger(staleDays) || staleDays < 1) throw new Error('Invalid staleDays');
const now = Date.now();
const items = $input.all().filter(i => !i.json.meta.empty).map(({json: row}) => {
  const {meta, ...fields} = row;
  const open = row.state === 'open';
  const status = open ? 'open' : row.isPullRequest
    ? (meta.mergedAt ? 'merged' : 'closed_unmerged')
    : (meta.stateReason === 'completed' ? 'completed' : 'closed_other');
  return {
    ...fields, ...meta, status,
    unassigned: !open || meta.assignees === null ? null : meta.assignees.length === 0,
    overdue: !open || !meta.due ? null : Date.parse(meta.due) < now,
    stale: open && now - Date.parse(meta.updatedAt) >= staleDays * 86400000
  };
});
const issues = items.filter(i => !i.isPullRequest);
const prs = items.filter(i => i.isPullRequest);
const active = items.filter(i => i.state === 'open');
const openIssues = issues.filter(i => i.state === 'open');
const dated = active.filter(i => i.overdue !== null);
const count = (rows, status) => rows.filter(i => i.status === status).length;
const metrics = {
  totalIssues: issues.length, openIssues: openIssues.length,
  completedIssues: count(issues, 'completed'), otherClosedIssues: count(issues, 'closed_other'),
  unassignedIssues: openIssues.filter(i => i.unassigned).length,
  totalPRs: prs.length, openPRs: count(prs,'open'), mergedPRs: count(prs,'merged'),
  closedUnmergedPRs: count(prs,'closed_unmerged'),
  openWork: active.length, unassigned: active.filter(i => i.unassigned).length,
  unknownAssignment: active.filter(i => i.unassigned === null).length,
  stale: active.filter(i => i.stale).length, dated: dated.length,
  unknownDeadline: active.length - dated.length,
  overdue: active.length && !dated.length ? null : dated.filter(i => i.overdue).length
};
return [{json:{owner, repository, staleDays, generatedAt:new Date(now).toISOString(), metrics, items}}];
