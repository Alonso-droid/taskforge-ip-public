import {types,fields,roles,assets} from '../web/model.js';
import {validDate} from '../legacy/src/dates.js';
export class Problem extends Error {
 constructor(message,status=400){super(message);this.status=status}
}
export function requireThat(ok,msg,status){if(!ok)throw new Problem(msg,status)}
export const object = v => v!==null && typeof v==='object' && !Array.isArray(v);
export function only(obj,keys){
 requireThat(object(obj)&&Object.keys(obj).every(k=>keys.includes(k)),'Unexpected fields');
}
export function cleanText(value,label,limit=100000){
 requireThat(typeof value==='string' && value.length<=limit && !/[\u0000]/.test(value) && value.isWellFormed(),'Invalid '+label);
 return value;
}
export function attributes(kind,patch,old={},now){
 requireThat(Object.hasOwn(types,kind),'Unknown record type');
 const spec=fields(kind);
 only(patch,Object.keys(spec).filter(k=>spec[k][1]!=='system'));
 const data={};
 for(const [k,[label,input]] of Object.entries(spec)){
  const fallback=Array.isArray(input)?input[0]:['description','tags','assessment','source'].includes(k)?'':null;
  let v=Object.hasOwn(patch,k)?patch[k]:old[k]??fallback;
  if(input==='system')continue;
  if(v!==null){
   v=cleanText(v,label,input==='textarea'?100000:2000);
   if(input!=='textarea'){
    requireThat(!/[\x00-\x1f\x7f-\x9f\u2028\u2029]/.test(v),'Use one line for '+label);
    v=v.trim();
   }
  }
  if(Array.isArray(input))requireThat(input.includes(v),'Invalid '+label);
  if(input==='date'||input==='due')requireThat(!v||(validDate(v)&&(input==='due'||v.length===10)),'Invalid '+label);
  data[k]=['source','tags','description','assessment'].includes(k)?v??'':v||null;
 }
 requireThat(data.title&&!/[\x00-\x1f\x7f-\x9f\u2028\u2029]/.test(data.title),'Enter a single-line title');
 if(kind==='task')data.completedAt=data.state==='Done'?old.completedAt??now:null;
 if(kind==='deadline'){
  requireThat(data.due&&data.zone,'Date and time zone required');
  try{new Intl.DateTimeFormat('en',{timeZone:data.zone})}catch{throw new Problem('Unknown time zone')}
  const changed=Object.keys(data).some(k=>!['verification','reviewer','state','evidence','tags','sensitivity'].includes(k)&&old[k]!==data[k]);
  const reopened=old.state && old.state!=='Open' && data.state==='Open';
  if(reopened && data.evidence===old.evidence)data.evidence=null;
  if((old.verification==='Verified' && changed) || reopened)data.verification='Unverified';
  if(data.verification==='Verified'){
   requireThat(data.reviewer&&data.source&&data.basis?.trim(),'Verification needs reviewer, source and basis');
   data.verifiedAt=old.verification==='Verified'&&old.reviewer===data.reviewer?old.verifiedAt:now;
  }else{data.reviewer=null;data.verifiedAt=null}
  requireThat(data.state==='Open'||data.evidence,'Provide completion evidence or a superseding reference');
 }
 return data;
}
export function validateLinks(db,id,kind,links,previous){
 requireThat(Array.isArray(links)&&links.length<=500,'Invalid links');
 const seen=new Set();
 return links.map(link=>{
  only(link,['target','role','basis']);
  const {role,target,basis=''}=link;
  requireThat(typeof target==='string'&&target!==id&&roles.includes(role),'Invalid relationship');
  const key=target+'/'+role;
  requireThat(!seen.has(key),'Duplicate relationship');seen.add(key);
  const row=db.prepare('SELECT kind,deleted FROM records WHERE id=?').get(target);
  requireThat(row&&(!row.deleted||previous.some(l=>l.target===target&&l.role===role)),'Missing or archived link target');
  if(['Assignor','Assignee','Client','Applicant','Inventor','Responsible','Reported owner','Licensee','Licensor','Counterparty'].includes(role))
    requireThat(['organization','person'].includes(row.kind),'Choose a party for '+role);
  if(['Affected asset','Licensed asset'].includes(role))requireThat(assets.includes(row.kind),'Choose an IP asset');
  if(['Claims priority to','Continuation of','Divisional of','National phase of','CIP of','Foreign counterpart'].includes(role))
    requireThat(row.kind==='patent'&&kind==='patent','Patent link requires two patents');
  if(role==='Evidence')requireThat(row.kind==='document','Evidence must refer to a document');
  const reserved={'Under review':'screening','Screened patent':'screening','Claim chart':'element',Agreement:'obligation',Prosecution:'event'};
  if(reserved[role])requireThat(kind===reserved[role],'Invalid role for this type');
  return {target,role,basis:cleanText(basis,'relationship basis',2000)};
 });
}

// Required parent roles keep claim charts and obligations in their own scope.
const parents={
 event:{Prosecution:['patent','trademark']},
 screening:{'Under review':['fto'],'Screened patent':['patent']},
 element:{'Claim chart':['screening']},
 obligation:{Agreement:['agreement']}
};
export function practiceRules(db,type,id,fields,links,previous){
 for(const [role,kinds] of Object.entries(parents[type]||{})){
  const refs=links.filter(l=>l.role===role);
  requireThat(refs.length===1&&kinds.includes(db.prepare('SELECT kind FROM records WHERE id=?').get(refs[0].target).kind),'Choose one '+role+' link to '+kinds.join(' or '));
 }
 const mandatory={event:['eventDate'],element:['claim','position','language'],fto:['product','release'],obligation:['clause']};
 for(const key of mandatory[type]||[])requireThat(fields[key]?.trim(),'Required field: '+key);
 if(type==='agreement'&&fields.effective&&fields.expires)
  requireThat(fields.effective<=fields.expires,'End date precedes effective date');
 if(type==='obligation'&&fields.state!=='Open'&&fields.state!=='Waiting')
  requireThat(fields.evidence,'Provide performance evidence or a waiver reference');
 if(type==='screening'){
  const target=role=>links.find(l=>l.role===role).target;
  const exists=db.prepare(`SELECT 1 FROM links a JOIN links b ON a.owner=b.owner JOIN records r ON r.id=a.owner
    WHERE a.role='Under review' AND b.role='Screened patent' AND a.target=? AND b.target=?
    AND r.id<>? AND r.kind='screening' AND r.deleted=0`).get(target('Under review'),target('Screened patent'),id);
  requireThat(!exists,'Patent already screened in this review',409);
 }
 if(type==='assignment'){
  const roles=new Set(links.filter(l=>l.role==='Assignor').map(l=>l.target));
  requireThat(!links.some(l=>l.role==='Assignee'&&roles.has(l.target)),'Check parties. Same assignor and assignee.');
 }
 if(type==='patent'){
  const ancestry=['Claims priority to','Continuation of','Divisional of','National phase of','CIP of'];
  const parents=links.filter(l=>ancestry.includes(l.role));
  for(const l of parents){
   const cyclic=db.prepare(`WITH RECURSIVE ancestors(id) AS (
    SELECT ? UNION SELECT target FROM links JOIN ancestors ON owner=ancestors.id WHERE role IN (?,?,?,?,?)
   ) SELECT 1 FROM ancestors WHERE id=?`).get(l.target,...ancestry,id);
   requireThat(!cyclic,'This relationship would create an ancestry cycle');
  }
 }
}
