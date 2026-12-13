const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const workflow = require('../workflows/ai-progress-reporter.json');
const code = name => workflow.nodes.find(n => n.name === name).parameters.jsCode;
const read = new Function('$',code('Validate and Reconcile Pages'));
const aggregate = new Function('$input','$',code('Calculate Progress and Risks'));
const config = {owner:'OWNER_PLACEHOLDER',repository:'REPO_PLACEHOLDER',staleDays:7};
const page = (body,next=false) => ({json:{body,statusCode:200,headers:{link:next?'<url>; rel="next"':''}}});
const row = (number,changes={},pr=false) => ({
  number, title:'Example', state:'open',assignees:[],updated_at:'2020-01-01T00:00:00Z',
  html_url:'https://github.com/OWNER_PLACEHOLDER/REPO_PLACEHOLDER/'+(pr?'pull/':'issues/')+number,
  ...changes
});
const pages = (issues,pulls=[page([])]) => read(name=>({all:()=>name==='Fetch GitHub Issues'?issues:pulls}));
function run(issues,pulls=[]){
  const records = pages([page(issues)],[page(pulls)]);
  const fields = workflow.nodes.find(n=>n.name==='Normalize GitHub Items').parameters.assignments.assignments;
  const mapped = records.map(({json})=>({json:Object.fromEntries(fields.map(f=>[f.name,
    new Function('$json','return ('+f.value.slice(3,-2)+')')(json)]))}));
  return aggregate({all:()=>mapped},()=>({first:()=>({json:config})}))[0].json;
}
test('empty snapshot produces no synthetic work',()=>{
  const r=run([]);assert.deepEqual(r.items,[]);assert.equal(r.metrics.totalIssues,0);
});
test('unknown dates and missing assignees stay distinct from zero',()=>{
  const m=run([row(1),row(2,{assignees:null})]).metrics;
  assert.equal(m.unknownAssignment,1);assert.equal(m.unassigned,1);
  assert.equal(m.unknownDeadline,2);assert.equal(m.overdue,null);assert.equal(m.stale,2);
});
test('completed, other closure, overdue, merged and unmerged are distinct',()=>{
  const pr=n=>row(n,{state:'closed',pull_request:{}},true);
  const r=run([row(1,{state:'closed',state_reason:'completed'}),row(2,{state:'closed',state_reason:'not_planned'}),
    row(3,{milestone:{due_on:'2022-01-01T00:00:00Z'},assignees:[{login:'sample'}]}),pr(4),pr(5)],
    [{...pr(4),merged_at:'2021-01-01T00:00:00Z'},{...pr(5),merged_at:null}]);
  const m=r.metrics;
  assert.deepEqual([m.totalIssues,m.completedIssues,m.otherClosedIssues,m.overdue,m.totalPRs,m.mergedPRs,m.closedUnmergedPRs,m.unassigned],[3,1,1,1,2,1,1,0]);
});
test('deduplicate across pages and reject incomplete or inconsistent responses',()=>{
  assert.equal(pages([page([row(1)],true),page([row(1),row(2)])]).length,2);
  assert.throws(()=>pages([page([],true)]),/pagination/);
  assert.throws(()=>pages([{json:{statusCode:403}}]),/Invalid/);
  assert.throws(()=>run([row(3,{pull_request:{}},true)]),/snapshot/);
  assert.throws(()=>run([row(2,{milestone:{due_on:'invalid'}})]),/dates/);
});
test('portable workflow contains reviewed code and no execution or credential bindings',()=>{
  assert.equal(workflow.active,false);
  assert.doesNotMatch(JSON.stringify(workflow),/github_pat_|ghp_|AIza[\w-]{30}|Bearer |"credentials"|"pinData"|"staticData"/);
  for(const [name,file] of [['Calculate Progress and Risks','metrics'],['Validate and Reconcile Pages','reconcile']])
    assert.equal(code(name).replaceAll('\r',''),fs.readFileSync('src/'+file+'.js','utf8').replaceAll('\r',''));
});
