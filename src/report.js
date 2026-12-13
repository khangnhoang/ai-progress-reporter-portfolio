// Static, self-contained HTML. The only destinations are project links built from numeric IDs.
const {metrics:m,items,summary:s,generatedAt,staleDays}=$input.first().json;
const root='https://github.com/OWNER_PLACEHOLDER/REPO_PLACEHOLDER';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const time=(v,full=false)=>new Date(v).toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'short',year:'numeric',...(full?{hour:'2-digit',minute:'2-digit'}:{})});
const byId=new Map(items.map(i=>[i.number,i]));
function link(id,label='#'+id){
  const i=byId.get(id);
  if(!i||!Number.isSafeInteger(id)||id<1)throw Error('Unknown source');
  const url=root+(i.isPullRequest?'/pull/':'/issues/')+id;
  if(url!==i.url)throw Error('Unexpected GitHub URL');
  return '<a href="'+url+'">'+esc(label)+'</a>';
}
const refs=ids=>'<span class="refs">'+ids.map(id=>link(id)).join(' ')+'</span>';
const ai=s.source==='gemini';
const active=items.filter(i=>i.status==='open');
const closed=items.filter(i=>i.status==='completed'||i.status==='merged');
const other=items.filter(i=>['closed_other','closed_unmerged'].includes(i.status));
const reason={empty_snapshot:'No work items',api_error:'AI service unavailable',invalid_json_fixture:'Invalid JSON exercise',
  incomplete_response:'Incomplete AI response',invalid_json:'Malformed AI response',unsupported_claim:'Unverified AI claim'};
const label={open:'Open',completed:'Completed',merged:'Merged',closed_other:'Closed · other',closed_unmerged:'Closed unmerged'};
function table(title,rows,empty){
  const body=rows.map(i=>{
    const assignees=i.assignees===null?'Unknown':i.assignees.length?i.assignees.map(esc).join(', '):'Unassigned';
    const badges=[i.overdue?'Overdue':'',i.stale?'Stale':''].filter(Boolean).join(' · ');
    return '<tr><td>'+link(i.number,(i.isPullRequest?'PR ':'Issue ')+'#'+i.number)+' <strong>'+esc(i.title)+'</strong>'+
      (i.labels?.length?'<small>'+i.labels.map(esc).join(' · ')+'</small>':'')+'</td><td>'+label[i.status]+
      (badges?'<small class="alert">'+badges+'</small>':'')+'</td><td>'+assignees+'</td><td>'+
      (i.due?time(i.due,true):'Unknown')+(i.milestone?'<small>'+esc(i.milestone)+'</small>':'')+'</td><td>'+time(i.updatedAt)+'</td></tr>';
  }).join('');
  return '<section><h2>'+title+' <em>'+rows.length+'</em></h2>'+(rows.length?
    '<div class="scroll"><table><thead><tr><th>GitHub work item</th><th>Status</th><th>Assignee</th><th>Milestone due</th><th>Updated</th></tr></thead><tbody>'+body+'</tbody></table></div>':
    '<p class="muted">'+empty+'</p>')+'</section>';
}
const metric=(name,value,note)=>'<div><span>'+name+'</span><b>'+value+'</b><small>'+note+'</small></div>';
const risk=(title,rows)=>rows.length?'<p><strong>'+title+'</strong> '+refs(rows.map(i=>i.number))+'</p>':'';
const risks=risk('Past milestone deadline',active.filter(i=>i.overdue))+
  risk('No assignee',active.filter(i=>i.unassigned))+risk('No recent update',active.filter(i=>i.stale))+
  risk('Missing milestone deadline',active.filter(i=>!i.due))+risk('Assignment unknown',active.filter(i=>i.unassigned===null));
const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer"><title>AI Progress Reporter | Project brief</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#edf1f4;color:#132e3c;font:15px/1.55 "Segoe UI",Arial,sans-serif}
main{max-width:1130px;margin:30px auto;background:white;box-shadow:0 5px 26px #20374a0c}
header{padding:32px 4%;background:#102f40;color:white;border-top:5px solid #16b69c}
.top,footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.kicker,th,.badge{font-size:11px;letter-spacing:1.25px;font-weight:700;text-transform:uppercase}
.kicker{color:#83e6d3}.kicker:before{content:"";display:inline-block;width:19px;height:9px;background:linear-gradient(120deg,#74e4cb 40%,transparent 40% 55%,#74e4cb 55%);margin-right:9px}
time{font-size:13px;color:#d2e0ea}h1{font-size:clamp(28px,4vw,44px);margin:14px 0 0;letter-spacing:-1.4px;line-height:1.2}
header a{color:#cee4ee;font-size:14px}a{color:#006a65;text-decoration:underline;text-underline-offset:3px;overflow-wrap:anywhere}
h2{font-size:20px;line-height:1.3;letter-spacing:-.4px;margin:0 0 12px}em{font:600 14px "Segoe UI",sans-serif;color:#58707f;padding-left:6px}
section,.grid,footer{margin:0 4%;padding:24px 0;border-bottom:1px solid #dbe3e7}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:34px}.grid section{margin:0;padding:0;border:0}
.metrics{grid-template-columns:repeat(4,1fr);gap:16px}.metrics div{padding-left:14px;border-left:3px solid #bed3df}
.metrics div:first-child{border-color:#159886}.metrics div:nth-child(3){border-color:#d29432}
.metrics span{font-weight:600}.metrics b{display:block;font-size:34px;line-height:1.3;font-variant-numeric:tabular-nums}
small,.muted,footer,th{color:#506775;font-size:13px}small{display:block}p{margin:7px 0}ol{padding-left:22px;margin:8px 0 0}li{padding-left:4px;margin-bottom:9px}li::marker{font-weight:700;color:#087c70}
.badge{background:#d9f5ef;color:#006559;padding:4px 8px;display:inline-block;border-radius:4px;margin-bottom:12px}
.fallback,.alert{color:#8b4907}.fallback{background:#fff0cf}.refs a{display:inline-block;font-weight:600;font-size:13px;margin:0 2px}
.risks{background:#f4f8fa;padding:18px 22px!important;border-radius:8px}
.scroll{overflow:auto}table{border-collapse:collapse;width:100%;text-align:left;min-width:770px}th,td{padding:12px 10px;vertical-align:top;border-bottom:1px solid #e3ebef;font-size:14px}
th{background:#f2f6f8;font-size:11px}td:first-child{width:42%;overflow-wrap:anywhere}td:first-child a{display:block;font-size:13px}td:last-child{white-space:nowrap}
footer{border:none}article{overflow-wrap:anywhere;min-width:0}
@media(max-width:760px){main{margin:0}.grid{grid-template-columns:1fr;gap:20px}.metrics{grid-template-columns:1fr 1fr}.top{align-items:flex-start}}
@media print{body{background:white}main{margin:0;box-shadow:none}header{background:white;color:#132e3c}header a,time,.kicker{color:#234}table{min-width:0}td,th{font-size:10px;padding:5px}tr,li{break-inside:avoid}.scroll{overflow:visible}}
</style></head><body><main>
<header><div class="top"><div class="kicker">Project progress brief</div><time>${time(generatedAt,true)} · UTC+7</time></div>
<h1>AI Progress Reporter</h1><a href="${root}">OWNER_PLACEHOLDER / REPO_PLACEHOLDER</a></header>
<div class="grid metrics">
${metric('Open work',m.openWork,m.openIssues+' issues · '+m.openPRs+' pull requests')}
${metric('Completed work',closed.length,m.completedIssues+' completed · '+m.mergedPRs+' merged')}
${metric('Unassigned',m.unassigned,'Across open work')}
${metric('Overdue',m.overdue??'Unknown',m.dated+' of '+m.openWork+' have a due date')}
</div>
<div class="grid"><article><span class="badge ${ai?'':'fallback'}">${ai?'AI summary · Gemini':'Rule-based summary'}</span>
<h2>Executive summary</h2><p>${esc(s.executive.text)} ${refs(s.executive.refs)}</p>
<small>${ai?'AI interpretation. Verify recommendations against the linked work.':esc(reason[s.reason]||'AI summary unavailable')}</small></article>
<article><span class="badge ${ai?'':'fallback'}">${ai?'AI recommendations':'Rule-based recommendations'}</span><h2>Next actions</h2>
${s.actions.length?'<ol>'+s.actions.map(a=>'<li>'+esc(a.text)+' '+refs(a.refs)+'</li>').join('')+'</ol>':'<p>No suggested action.</p>'}</article></div>
<div class="grid"><section class="risks"><h2>Risks and data gaps</h2>${risks||'<p>No flags on open work.</p>'}
<small>Calculated from GitHub · Stale after ${esc(staleDays)} days without an update.</small></section>
<section><h2>Pull requests <em>${m.totalPRs}</em></h2><p>${m.openPRs} open · ${m.mergedPRs} merged · ${m.closedUnmergedPRs} closed without merging</p>
<h2 style="margin-top:18px">Issues <em>${m.totalIssues}</em></h2><p>${m.openIssues} open · ${m.completedIssues} completed · ${m.otherClosedIssues} other closures</p>
<small>Each pull request counts once. Milestone dates are shared targets.</small></section></div>
${table('Open work',active,'No open issues or pull requests.')}
${table('Completed work',closed,'No completed issues or merged pull requests.')}
${other.length?table('Other closures',other,''):''}
<footer><span>GitHub snapshot · Calculated metrics · All times UTC+7</span><span>Gemini calls: ${s.attempts} · Tokens: ${s.usage.totalTokenCount??'unreported'}</span></footer>
</main></body></html>`;
return [{json:{html}}];
