const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const w=require('../workflows/ai-progress-reporter.json');
const code=w.nodes.find(n=>n.name==='Render Progress Report').parameters.jsCode;
const render=new Function('$input',code);
const malicious='<script>alert("unsafe")</script>';
const snapshot={staleDays:7,generatedAt:'2026-12-13T11:30:00Z',
  items:[{number:1,title:malicious,assignees:[],unassigned:true,labels:[malicious],status:'open',
    milestone:malicious,url:'https://github.com/OWNER_PLACEHOLDER/REPO_PLACEHOLDER/issues/1',updatedAt:'2026-12-13T11:30:00Z'}],
  summary:{source:'gemini',executive:{text:malicious,refs:[1]},actions:[{text:malicious,refs:[1]}],attempts:1,usage:{}},
  metrics:{totalIssues:1,openWork:1,openIssues:1,unassigned:1,dated:0,overdue:null,totalPRs:0,
     completedIssues:0,mergedPRs:0,closedUnmergedPRs:0,openPRs:0,otherClosedIssues:0}};
const html=s=>render({first:()=>({json:s})})[0].json.html;
test('render reviewed source, escape GitHub and AI text, preserve unknown overdue',()=>{
  assert.equal(code,fs.readFileSync('src/report.js','utf8').replaceAll('\r',''));
  const out=html(snapshot);
  assert.doesNotMatch(out,/<script|undefined|Invalid Date/i);
  assert.ok(out.includes('&lt;script&gt;'));
  assert.match(out,/Overdue<\/span><b>Unknown/);
  assert.match(out,/18:30/);
  assert.match(out,/AI summary/);
});
test('reject tampered destination and unknown citations',()=>{
  const bad=structuredClone(snapshot);bad.items[0].url='javascript:alert(1)';
  assert.throws(()=>html(bad),/URL/);
  const missing=structuredClone(snapshot);missing.summary.executive.refs=[2];
  assert.throws(()=>html(missing),/Unknown source/);
});
test('distinguish fallback from AI',()=>{
  const out=html({...snapshot,summary:{...snapshot.summary,source:'deterministic',reason:'api_error'}});
  assert.match(out,/Rule-based summary/);assert.doesNotMatch(out,/AI summary · Gemini/);
});
