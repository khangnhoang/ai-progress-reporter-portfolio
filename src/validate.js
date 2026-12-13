// n8n Code. The retry node receives the same validator with secondAttempt set to true.
const secondAttempt = false;
const snapshot = $('Calculate Progress and Risks').first().json;
const {evidence,request,testInvalidOutput} = $('Prepare Gemini Request').first().json;
const previous = secondAttempt ? $('Check Gemini Draft').first().json.summary : null;
const response = $input.first().json;
const usage = {...previous?.usage};
for (const k of ['promptTokenCount','candidatesTokenCount','thoughtsTokenCount','totalTokenCount']) {
  const n=response.usageMetadata?.[k];
  if(Number.isSafeInteger(n) && n>=0) usage[k]=(usage[k]??0)+n;
}
const records = new Map(evidence.map(r=>[r.ref,r]));
const exact = (o,keys)=>o && typeof o==='object' && !Array.isArray(o) &&
  Object.keys(o).sort().join(',')===keys;
function checkClaim(c,action) {
  if (!exact(c,'basis,refs,text') || typeof c.text!=='string' || !c.text.trim() || c.text.length>350)
    return 'Use exactly basis, refs and a short nonempty text per claim.';
  if (/[\d<>@#\u0000-\u001f]|https?:|www\.|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|percent|tomorrow|yesterday)\b/i.test(c.text))
    return 'Remove numbers, dates, names, links and markup from text.';
  if (!Array.isArray(c.refs) || !c.refs.length || c.refs.length>5 || new Set(c.refs).size!==c.refs.length)
    return 'Use between one and five unique references per claim.';
  for (const ref of c.refs) {
    const r=records.get(ref);
    if(!r || (action && r.status!=='open')) return 'Use supplied references only. Recommend actions only for open items.';
    const facts = new Set(['scope',r.status]);
    for (const flag of ['unassigned','stale','overdue']) if(r[flag]===true) facts.add(flag);
    if (!r.hasMilestoneDate && r.status==='open') facts.add('missing_date');
    if (!facts.has(c.basis)) return 'The basis must be true for every reference in the claim.';
    for (const [word,flag] of [[/\b(overdue|late|past due)\b/i,'overdue'],[/\b(stale|stalled)\b/i,'stale'],
      [/\b(unassigned|ownerless)\b/i,'unassigned'],[/\bmerged\b/i,'merged'],[/\bcompleted\b/i,'completed']])
      if(word.test(c.text) && !facts.has(flag)) return 'Avoid unsupported status words. Use a neutral description.';
  }
  return null;
}
function validate(draft) {
  if(!exact(draft,'actions,executive') || !Array.isArray(draft.actions) || draft.actions.length>3 ||
      (snapshot.metrics.openWork>0 && !draft.actions.length)) return 'Provide executive and actions. Include an action for open work.';
  const problem=checkClaim(draft.executive,false);
  if(problem) return problem;
  const seen = new Set();
  const assignedRefs = new Set();
  for(const action of draft.actions) {
    const error=checkClaim(action,true);
    if(error) return error;
    if(action.basis==='unassigned') {
      if (assignedRefs.size) return 'Combine unassigned items into one assignment recommendation with grouped refs.';
      action.refs.forEach(ref=>assignedRefs.add(ref));
    }
    const key=action.text.trim().toLowerCase();
    if(seen.has(key)) return 'Remove duplicate recommendations.';
    seen.add(key);
  }
  return null;
}
const candidate=response.candidates?.[0];
let draft,reason=null,feedback=null;
if (!evidence.length) reason='empty_snapshot';
else if (!testInvalidOutput && response.error) reason='api_error';
else if (!testInvalidOutput && candidate?.finishReason!=='STOP') reason='incomplete_response';
else {
  try {
    const raw=testInvalidOutput ? '{"executive":' : candidate.content.parts.filter(p=>!p.thought).map(p=>p.text).join('');
    draft=JSON.parse(raw);
    feedback=validate(draft);
    if(feedback) reason='unsupported_claim';
  } catch {
    reason=testInvalidOutput?'invalid_json_fixture':'invalid_json';
    feedback='Return only valid JSON matching the schema.';
  }
}
const retry=Boolean(feedback && !secondAttempt && !testInvalidOutput);
const summary={source:reason?'deterministic':'gemini',reason,usage,
  attempts:testInvalidOutput || !evidence.length ? 0 : secondAttempt ? 2 : 1,
  firstFailure:previous?.reason??null};
if(retry) {
  const correction={...request,contents:[{role:'user',parts:[{text:request.contents[0].parts[0].text+
    '\nValidation feedback: '+feedback+' Generate a corrected brief from this evidence.'}]}]};
  return [{json:{retry,summary,request:correction}}];
}
if(!reason) Object.assign(summary,draft);
else {
  const m=snapshot.metrics;
  summary.executive={text:m.openWork+' open work items. '+m.unassigned+' unassigned. '+
    m.unknownDeadline+' without a milestone deadline.',refs:[]};
  summary.actions=[];
  for(const [flag,text] of [['overdue','Review the missed milestone.'],['stale','Request a progress update.'],
    ['unassigned','Assign an owner.'],['missing_date','Confirm whether a milestone deadline is needed.']]) {
    const refs=evidence.filter(r=>r.status==='open' && (flag==='missing_date'?!r.hasMilestoneDate:r[flag])).map(r=>r.ref);
    if(refs.length) summary.actions.push({text,refs,basis:flag});
  }
}
return [{json:{...snapshot,summary,retry:false}}];
