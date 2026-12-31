import {shell,cases} from './guide.js';
import {events,mailLink,calendarDialog} from './handoff.js';
import {templates,starters,argumentsBank} from './library.js';
import {packCount} from './packs.js';
import {forms,formById,formsPage,filler,context,initial,withComputed,render as renderForm,openPrompts,suggestedDates,datesHtml,conflicts,conflictsHtml,intakeRecords,prospectRecord,paperHtml,emailParts,matchesTerms} from './forms.js';
let guidance='guided',calendarItems=[];
import {draftKind,storageNotice,storagePage,guide,desk,composer,proof,formatText,research,resultCards,settingsPage,backupsCard,offsiteCard,remindersCard,importPage,welcome} from './studio.js';
let watch=null,offsite=null,importState={kind:'matter'},reminders=null,storage,results=[],lastSearch={},sample=false,profile={},backupList=null,keyState=null,contentDirty=false;

import {spaces,practice,versions,overview,icon} from './practice.js';
import {isTime,isEntry,isInvoice,entryData,invoiceData,entries,running,parseDuration,hms,logRows,activityTable,summaryTable,reportText,invoiceText,invoiceTable,toCsv,filterEntries,matterLabel,clientsOfMatter,mattersFor,parseMoney,money} from './time.js';
import {dockHtml,timePage,invoicesPage,moveDialog,entryDialog,manualDialog,invoiceDialog,invoiceView,entryLog} from './timer.js';
let invoiceFilters={},invoiceDraft=null;
let billing={rate:'',rateCents:0,increment:'6',currency:'USD',terms:'30',note:'',matterRates:{},nextNumber:1},timeFilters={},dockOpen=false;
const focusIds={};
import {calendar,shiftMonth,csv,gaps,needsVerification,docketReport} from './calendar.js';
import {types,fields,roles,day,importTemplates} from './model.js';
import {load as loadLook,save as saveLook,apply as applyLook,readForm as readLook,defaults as lookDefaults,appearanceCard} from './appearance.js';
import {docketGaps,gapsPage,noDeadlineTag} from './gaps.js';
import {watchPage,usptoCard,handCheckTag,stepFor,taskDays} from './watch.js';
import {readAction} from './oaread.js';
import {letterLayout} from './letter.js';
import {progressHtml,reviewHtml,letterValues,textNote,choices} from './oareview.js';
import {referencesCard,readList,citedTag,crossrefQuery,matchLine,confirmedDoi} from './references.js';
import {groups,labels,active,open,docket,late,taskLate,select,matches,inWindow,byDate,byChange,related,escapeHtml as h} from './views.js';
const $=id=>document.getElementById(id);
const panel=$('panel');
const token=location.hash.slice(1)||sessionStorage.getItem('session');
history.replaceState(null,'','/');
if(token)sessionStorage.setItem('session',token);
let month=day().slice(0,7),report=[];
// Appearance: palette, light or dark, text size, spacing. Saved in this browser only.
let look=loadLook(localStorage);
const darkQuery=globalThis.matchMedia?.('(prefers-color-scheme: dark)');
function showLook(){
 look=applyLook(document.documentElement,look,Boolean(darkQuery?.matches));
 const firm=$('firmName'),name=String(profile.firm||'').trim();
 if(firm){firm.textContent=name;firm.hidden=!(look.firmInSidebar&&name)}
 if(profile.letterFont)document.documentElement.dataset.letterFont=profile.letterFont;
 else delete document.documentElement.dataset.letterFont;
 if(profile.letterSize)document.documentElement.dataset.letterSize=profile.letterSize;
 else delete document.documentElement.dataset.letterSize;
}
document.addEventListener?.('input',e=>{if(e.target.closest?.('#content form')&&e.target.closest('form').id!=='appearanceForm')contentDirty=true});
darkQuery?.addEventListener?.('change',()=>{if(look.mode==='system')showLook()});
showLook();
let rows=[],index=new Map(),view='Home',filters={},recent=[],editing=false,busy=false,seq=0,timer;
const kindName=r=>types[r.kind][0];
const get=id=>index.get(id);
const options=(items,current)=>items.map(([key,text])=>`<option value="${h(key)}" ${key===current?'selected':''}>${h(text)}</option>`).join('');
const button=(act,text,id='',cls='')=>`<button type="button" data-act="${act}" data-id="${h(id)}" class="${cls}">${h(text)}</button>`;
const link=r=>button('show',r.title+(r.deleted?' · archived':''),r.id,'link');
const badge=(text,warn=false)=>`<span class="badge ${warn?'warn':''}">${h(text)}</span>`;
function notify(text){
 if(panel.open){
  $('problem').hidden=false;$('problem').textContent=text;$('problem').scrollIntoView({block:'nearest'});
 }else{
  clearTimeout(timer);$('message').textContent=text;$('message').hidden=false;
  timer=setTimeout(()=>$('message').hidden=true,6500);
 }
}
async function api(path='/api/records',body){
 const res=await fetch(path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
  body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(['/api/lookup','/api/uspto-key'].includes(path)?25000:15000)});
 const result=await res.json();
 if(!res.ok)throw Error(result.error||'Request failed');
 return result;
}
const queryActive=()=>Boolean($('search').value);
async function refresh(force=false){
 const n=++seq;
 try{
  const [data,info,firm,bill]=await Promise.all([api(),api('/api/storage'),api('/api/profile').catch(()=>({})),api('/api/billing').catch(()=>null)]);
  profile=firm&&!Array.isArray(firm)?firm:{};
  if(bill&&!Array.isArray(bill))billing=bill;
  showLook();
  if(n!==seq||(!force&&panel.open))return;
  storage=info;
  const changed=force||data.length!==rows.length||data.some(r=>get(r.id)?.version!==r.version);
  rows=data;index=new Map(rows.map(r=>[r.id,r]));
  // Background refresh never redraws a page while you are typing in it or
  // have unsaved changes in one of its forms: that would wipe what you typed.
  const typing=document.activeElement?.closest?.('#content')&&document.activeElement.matches?.('input,textarea,select');
  if(!force&&(typing||contentDirty))return;
  if(changed||(!document.activeElement?.matches('button,select,summary')&&!queryActive()&&view!=='Lookup'&&!document.querySelector?.('#content details[open]')))render();
 }catch(e){notify(e.message)}
}
function table(list){
 if(!list.length)return '<div class="card empty">Nothing here yet. Use the <b>＋ Add</b> button above, or adjust the filters.</div>';
 return `<div class="scroll"><table><thead><tr><th>Record</th><th>Type</th><th>Context</th><th>Status</th><th>Date</th><th>Action</th></tr></thead><tbody>${list.map(r=>{
  const state=r.deleted?'Archived':r.state||r.status||r.phase||r.category||r.sensitivity;
  const context=r.kind==='deadline'?[r.jurisdiction,r.responsible].filter(Boolean).join(' · '):r.number||r.application||r.identifier||r.jurisdiction||r.responsible||get(r.links[0]?.target)?.title||r.tags;
  const date=r.due||r.filed||r.effective||r.dated;
  const dateLabel=(date||'—')+(r.zone?' · '+r.zone:'');
  return `<tr><td>${link(r)}${r.priority==='high'?' '+badge('High',true):''}</td><td>${kindName(r)}</td><td>${h(context||'—')}${r.kind==='deadline'&&gaps(r).length?'<br><small>Missing '+h(gaps(r).join(', '))+'</small>':''}</td>
  <td>${badge(state,late(r)||r.state==='Blocked')} ${r.verification?badge(needsVerification(r)?'Review needed':'Verified',needsVerification(r)):''}</td>
  <td>${h(dateLabel)}${(late(r)||taskLate(r))?' '+badge('Overdue',true):''}</td>
  <td>${r.deleted?button('restore','Restore',r.id):r.kind==='task'?button('toggle',open(r)?'Done':'Reopen',r.id):button('edit','Edit',r.id)}</td></tr>`;
 }).join('')}</tbody></table></div>`;
}
// Portfolio list: the columns practitioners scan for. The next deadline is
// the earliest open deadline linked directly to the right.
const portfolioKeys=['Assets','patent','trademark','asset'];
function nextDeadline(r){
 return rows.filter(d=>active(d)&&docket(d)&&related(d,r)).sort(byDate)[0];
}
function parties(r,roleList){
 const out=[];
 for(const l of r.links)if(roleList.includes(l.role)&&get(l.target))out.push(get(l.target));
 for(const o of rows)if(active(o)&&o.links.some(l=>l.target===r.id&&roleList.includes(l.role)))out.push(o);
 return out;
}
function portfolioTable(list){
 if(!list.length)return '<div class="card empty">Nothing here yet. Use the <b>＋ Add</b> button above, import a spreadsheet, or adjust the filters.</div>';
 return `<div class="scroll"><table class="portfolio"><thead><tr><th>Right</th><th>Number</th><th>Filed</th><th>Office status</th><th>Matter · owner</th><th>Next deadline</th><th>Action</th></tr></thead><tbody>${list.map(r=>{
  const numbers=r.kind==='patent'?[r.grantNumber&&'Pat. '+r.grantNumber,r.application&&'App. '+r.application]:r.kind==='trademark'?[r.registration&&'Reg. '+r.registration,r.application&&'App. '+r.application]:[r.identifier];
  const number=[r.jurisdiction,numbers.filter(Boolean).join(' · ')].filter(Boolean).join(' ');
  const matter=rows.find(m=>active(m)&&m.kind==='matter'&&related(m,r));
  const owner=parties(r,['Reported owner','Applicant','Assignee'])[0];
  const next=nextDeadline(r);
  return `<tr><td>${link(r)}<br><small>${h(kindName(r))}${r.deleted?' · archived':''}</small></td><td>${h(number||'—')}</td><td>${h(r.filed||'—')}</td>
  <td>${h(r.status||'—')}${r.sensitivity==='Restricted'?' '+badge('Restricted'):''}</td>
  <td>${matter?button('show',matter.number||matter.title,matter.id,'link'):'—'}${owner?'<br><small>'+h(owner.title)+'</small>':''}</td>
  <td>${next?`${button('show',next.due.slice(0,10),next.id,'link')} ${late(next)?badge('Overdue',true):needsVerification(next)?badge('Unverified',true):''}<br><small>${h(next.title)}</small>`:'—'}</td>
  <td>${r.deleted?button('restore','Restore',r.id):button('edit','Edit',r.id)}</td></tr>`;
 }).join('')}</tbody></table></div>`;
}
function filter(key,caption,items){
 return `<select aria-label="${caption}" data-filter="${key}">${options([['',caption],...items],filters[key]||'')}</select>`;
}
const pairs=values=>[...new Set(values.filter(Boolean))].sort().map(s=>[s,s]);
function render(){
 contentDirty=false;
 const query=$('search').value.trim();
 const key=query?'Search':view;
 const layout=shell(key,labels,guidance,{button,options});
 $('nav').innerHTML=layout.nav;
 const list=key==='Search'?rows.filter(r=>active(r)&&matches(r,query)):select(rows,key,recent);
 let html=layout.page;
 if(key==='Home'&&String(profile.firm||'').trim()&&look.firmInSidebar)html=html.replace(/<h1>([\s\S]*?)<\/h1>/,(_,t)=>'<div><div class="firm-eyebrow">'+h(profile.firm)+'</div><h1>'+t+'</h1></div>');
 const ui={button,link,badge,options,location:storageNotice(storage)};
 if(key==='Home')html+=(rows.some(active)?'':welcome(ui))+overview(rows,ui);
 else if(key==='Settings'){html+=settingsPage(profile,ui)+remindersCard(storage?.preview?{preview:true}:reminders,ui);if(!reminders&&!storage?.preview)loadReminders()}
 else if(key==='Appearance')html+=appearanceCard(look);
 else if(key==='Import')html+=importPage(storage?.preview?{preview:true}:importState,ui);
 else if(key==='Time')html+=timePage(rows,timeFilters,ui,billing,zone());
 else if(key==='Invoices')html+=invoicesPage(rows,ui,billing,profile,invoiceFilters,day(zone()));
 else if(key==='Cases')html+=cases(rows,focusIds.Cases,ui);
 else if(key==='Templates')html+=templates(rows,ui);
 else if(key==='Forms')html+=formsPage(ui);
 else if(key==='Watch'){html+=watchPage(storage?.preview?{preview:true}:watch,rows,{...ui,h});if(!watch&&!storage?.preview)loadWatch()}
 else if(key==='Gaps')html+=gapsPage(docketGaps(rows,{today:day()}),{...ui,h});
 else if(key==='Storage'){html+=storagePage(storage,ui)+backupsCard(storage?.preview?{preview:true}:backupList,ui)+offsiteCard(storage?.preview?{preview:true}:offsite,ui);if(!backupList&&!storage?.preview)loadBackups();if(!offsite&&!storage?.preview)loadOffsite()}
 else if(key==='Guide')html+=guide(ui);
 else if(key==='Lookup'){html+=research(storage,lastSearch.provider,lastSearch.field,lastSearch,keyStates.uspto,keyStates.tsdr);const service=lastSearch.provider==='uspto'?'uspto':['trademark','tsdr'].includes(lastSearch.provider)?'tsdr':'';if(service&&!keyStates[service]&&!storage?.preview)loadKeyState(service)}
 else if(key==='Studio'||key==='note')html+=desk(rows,ui,key==='Studio');
 else if(Object.hasOwn(spaces,key))html+=practice(key,rows,focusIds[key],ui);
else{
  const isDocket=['deadline','Review','Late','Calendar','Exceptions'].includes(key);
  if(key==='Review')html+='<p>Open deadlines pending verification or missing supporting verification details. Inspect the source before relying on any date.</p>';
  if(key==='Exceptions')html+='<p>Open deadlines missing a source, basis, responsible person or jurisdiction. A flag asks for review, even when a date is marked verified.</p>';
  if(isDocket)html+='<p>Dates here are ones you entered, or suggestions from a form that you must check. TaskForge does not calculate official deadlines. Morning reminders (Firm settings) are a prompt, not a substitute for checking the docket. Marking a date Verified records your own check.</p>';
  if(key==='assignment')html+='<p>Record parties, affected assets and transfer evidence. Recordation does not update an owner automatically.</p>';
  if(key==='Inbox')html+='<p>Open tasks without active connections. Add a relationship to organize a task.</p>';
  let tools=key==='Calendar'?'':filter('sort','Default order',[['title','Title A–Z'],['date','Earliest due'],['recent','Last changed'],['priority','Priority'],...(portfolioKeys.includes(key)?[['next','Next deadline first'],['filed','Filing date']]:[])]);
  if(key==='Search'||key==='Assets'||key==='Archive')tools+=filter('kind','All types',Object.entries(types).map(([k,[v]])=>[k,v]));
  for(const [field,label] of [...(portfolioKeys.includes(key)?[['status','Any office status']]:[]),['state','All states'],['priority','All priorities'],['jurisdiction','All jurisdictions'],['verification','Verification'],['responsible','Responsible']]){
   if(key==='Calendar'&&field==='state')continue;
   const values=pairs(list.map(r=>r[field]));if(values.length)tools+=filter(field,label,values);
  }
  if(isDocket&&key!=='Calendar')tools+=filter('days','Any date',[7,30,60,90].map(n=>[String(n),'Next '+n+' days']));
  if(key==='person'||key==='organization')tools+=filter('prospect','Everyone',[['yes','Possible new clients only']]);
  const ids=new Set(list.map(r=>r.id)), targets=new Set(list.flatMap(r=>r.links.map(l=>l.target)));
  const connections=rows.filter(r=>active(r)&&(targets.has(r.id)||r.links.some(l=>ids.has(l.target))));
  if(connections.length)tools+=filter('relation','Linked to',connections.map(r=>[r.id,r.title]));
  const filtered=list.filter(r=>Object.entries(filters).every(([k,v])=>!v||k==='sort'||(k==='days'?inWindow(r,v):k==='relation'?get(v)&&related(get(v),r):(k==='prospect'?/(^|[\s,;])prospect([\s,;]|$)/i.test(r.tags||''):r[k]===v))));
  const sort={date:byDate,title:(a,b)=>a.title.localeCompare(b.title),recent:byChange,priority:(a,b)=>['high','medium','low'].indexOf(a.priority)-['high','medium','low'].indexOf(b.priority),
   next:(a,b)=>(nextDeadline(a)?.due||'9999').localeCompare(nextDeadline(b)?.due||'9999'),filed:(a,b)=>(a.filed||'9999').localeCompare(b.filed||'9999')}[filters.sort];
  if(sort)filtered.sort(sort);else if(key!=='Recent')filtered.sort(isDocket||key==='task'?byDate:byChange);
  report=isDocket?filtered.filter(r=>key!=='Calendar'||r.due.startsWith(month+'-')):[];
  if(!['Search','Archive','Recent'].includes(key)){
   const kind=newKind(key);
   html+='<div class="row addbar">'+button('create','＋ Add '+(kind==='person'?'contact':kind==='organization'?'client or organization':types[kind][0].toLowerCase()),'','primary')+
    (key==='person'||key==='organization'?button('form','＋ Possible new client','prospect')+button('form','Client intake (opens a matter)','intake','link'):'')+
    (isDocket?'<small>Or fill in a letter in Letters &amp; forms: its suggested dates can be added to the docket.</small>':'')+'</div>';
  }
  html+='<details class="refine" '+(Object.keys(filters).length?'open':'')+'><summary>Filter and sort</summary><div class="row filters">'+tools+button('reset','Reset')+'</div></details>';
  if(report.length)html+='<div class="row">'+(report.some(docket)?button('calendarCopy','Export open dates · .ics')+button('docketReport','Docket report · Word'):'')+button('export','Export CSV ('+report.length+')')+'</div>';
  html+=key==='Calendar'?calendar(month,filtered,{button,h,late}):'<p>'+filtered.length+' records</p>'+(portfolioKeys.includes(key)?portfolioTable(filtered):table(filtered));
 }
 $('content').innerHTML=html;
 if(key==='Lookup'&&results.length)$('results').innerHTML=resultCards(results,button,sample,matchRecord);
 if((key==='Cases'||Object.hasOwn(spaces,key))&&$('focus')?.value)focusIds[key]=$('focus').value;
 renderDock();
}
function modal(title,html){
 $('inside').innerHTML=`<div class="row spread"><h2 id="heading">${h(title)}</h2><button type="button" data-act="close" data-id="" class="closer" aria-label="Close" title="Close">✕</button></div><p id="problem" role="alert" class="warn" hidden></p>${html}`;
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;
}
const citedFor=event=>rows.filter(d=>!d.deleted&&d.kind==='document'&&String(d.tags||'').includes(citedTag)&&d.links.some(l=>l.target===event.id));
async function addRefs(formEl){
 const event=index.get(formEl.dataset.event);if(!event||busy)return;
 const have=new Set(citedFor(event).map(d=>String(d.reference||d.title).toLowerCase()));
 const list=readList(formEl.elements.list.value).filter(c=>!have.has(c.raw.toLowerCase()));
 if(!list.length)return notify('Nothing new to add. Paste one reference per line.');
 busy=true;let added=0;
 try{
  for(const c of list){
   const title=(c.type==='patent'?c.office+' '+c.number+(c.kind?' '+c.kind:'')+(c.rest?' · '+c.rest:''):c.text).slice(0,300);
   const saved=await api('/api/records',{kind:'document',data:{title,description:c.type==='patent'?'Patent document cited in '+event.title+'.':'Non-patent literature cited in '+event.title+'.',reference:c.raw,tags:citedTag,source:'Cited in '+event.title},links:[{role:'Related',target:event.id}]});
   rows=rows.filter(x=>x.id!==saved.id).concat(saved);index.set(saved.id,saved);added++;
  }
  ++seq;notify('Added '+added+(added===1?' reference.':' references.')+' Nothing was looked up.');
 }catch(e){notify(e.message+(added?' ('+added+' added before this)':''))}finally{busy=false}
 detail(event);
}
function detail(r){
 editing=false;
 recent=[r.id,...recent.filter(id=>id!==r.id)].slice(0,15);
 const info=Object.entries(fields(r.kind)).filter(([k])=>r[k]).map(([k,[label]])=>`<dt>${label}</dt><dd>${h(r[k])}</dd>`).join('');
 const links=[...r.links.map(l=>[l,get(l.target),'→']),...rows.flatMap(t=>t.links.filter(l=>l.target===r.id).map(l=>[l,t,'←']))];
 modal(r.title,`<p>${kindName(r)} · version ${r.version} · ${h(r.id)}</p>
 <div class="row">${r.deleted?button('restore','Restore',r.id):button('edit','Edit record',r.id,'primary')+button('compose','＋ Add note','note|'+r.id+'|Related')+(draftKind(r)?button('resume','Open draft',r.id):button('memo','Draft memo',r.id))+button('attach','New linked record',r.id)+(docket(r)?button('calendarCopy','Calendar copy',r.id):'')+button('archive','Archive',r.id,'warn')}</div>
 <div class="card"><dl>${info}<dt>Created</dt><dd>${h(r.created)}</dd></dl></div>
 ${usptoCard(r,rows.filter(n=>!n.deleted&&n.kind==='note'&&related(r,n)),{button,h})}
 ${r.kind==='event'?referencesCard(r,citedFor(r),{button,h}):''}
 ${r.kind==='document'?storageNotice(storage)+versions(r,{button}):''}<h2>Connections · ${links.length}</h2>${links.map(([l,t,dir])=>`<div class="card">${dir} ${h(l.role)} · ${link(t)}<br><small>${h(l.basis)}</small></div>`).join('')}
 <h2>Linked notes</h2>${rows.filter(n=>!n.deleted&&n.kind==='note'&&!isTime(n)&&related(r,n)).sort(byChange).map(n=>`<div class="card">${link(n)}<p>${h(n.description.slice(0,250))}</p></div>`).join('')||'<p>No active notes linked.</p>'}
 <h2>Activity</h2><div id="history">Loading…</div>`);
 const target=$('history');
 api('/api/history/'+r.id).then(items=>{
  target.innerHTML=items.map(i=>`<details><summary>v${i.version} · ${h(i.action)} · ${h(i.at)}</summary><pre>${h(JSON.stringify(i.snapshot,null,2))}</pre></details>`).join('');
 }).catch(e=>target.textContent=e.message);
}
const titleLabels={task:'Task',matter:'Matter name',project:'Project name',organization:'Organization name',person:'Full name',patent:'Patent title',trademark:'Trademark name',asset:'Name of the right',deadline:'What is due',note:'Note title',question:'Question',event:'Event',fto:'Review name',screening:'Screening name',element:'Element name',agreement:'Agreement name',obligation:'Obligation',document:'Document name',assignment:'Assignment name'};
const sharedLabels={description:'Notes',source:'Source'};
function input(k,[label,type],v){
 if(type==='system')return '';
 label=k==='title'?titleLabels[editing.kind]||'Title':sharedLabels[k]||label;
 const required=k==='title'?'required':'';
 let tag;
 if(Array.isArray(type))tag=`<select name="${k}">${options(pairsOrdered(type),v)}</select>`;
 else if(type==='textarea')tag=`<textarea name="${k}" maxlength="100000">${h(v)}</textarea>`;
 else tag=`<input name="${k}" type="${type==='date'||(type==='due'&&!v?.includes('T'))?'date':'text'}" value="${h(v)}" maxlength="2000" ${required}>`;
 return `<label class="${type==='textarea'||k==='title'?'full':''}">${label}${required?' *':''}${tag}</label>`;
}
const pairsOrdered=a=>a.map(x=>[x,x?x[0].toUpperCase()+x.slice(1):x]);
function relatedChoices(role,target){
 const kinds=({'Under review':['fto'],'Screened patent':['patent'],'Claim chart':['screening'],Agreement:['agreement'],Prosecution:['patent','trademark'],Evidence:['document'],'Affected asset':['patent','asset','trademark'],'Licensed asset':['patent','asset','trademark']})[role];
 const parties=['Assignor','Assignee','Licensor','Licensee','Applicant','Inventor','Reported owner','Counterparty','Client','Responsible'];
 return rows.filter(t=>t.id!==editing.id&&(!t.deleted||t.id===target)&&
  (!kinds||kinds.includes(t.kind))&&(!parties.includes(role)||['person','organization'].includes(t.kind)))
  .map(t=>[t.id,kindName(t)+' · '+t.title+(t.number||t.application?' · '+(t.number||t.application):'')]);
}
function relationship(link={}){
 const choices=relatedChoices(link.role,link.target);
 $('links').insertAdjacentHTML('beforeend',`<div class="rel"><select data-role-picker="1" aria-label="Role">${options(pairsOrdered(roles),link.role)}</select>
 <select aria-label="Related record" required>${options([['','Choose record'],...choices],link.target)}</select>
 <input aria-label="Source or scope" placeholder="Basis / scope" value="${h(link.basis)}">${button('unlink','Remove')}</div>`);
}
function form(kind,r,attached,due,role='Related'){
 editing={kind,id:r?.id,version:r?.version,attached};
 const spec=fields(kind);
 const data=r||{due,zone:Intl.DateTimeFormat().resolvedOptions().timeZone};
 const field=k=>input(k,spec[k],data[k]);
 const intro={deadline:'Manual entry only. Verification requires source, basis and reviewer. Changes to dates, basis or relationships reset verification. Closing requires evidence. Reopening resets verification and keeps prior evidence in history.',assignment:'Link assignors, assignees and each affected asset. Use relationship basis for asset-specific scope. No automatic title determination.',asset:'Use minimal metadata for sensitive interests. No confidential content or credentials.',fto:'Enter product and version. Create a separate review for each configuration.',event:'Enter an event date and link one patent or trademark.',element:'Enter claim number, label and claim language. Link one patent screening.',screening:'Link one FTO review and one patent.',obligation:'Enter the clause and link one agreement. Performance or waiver requires evidence.',document:'Save the reference, then add a file version from Documents. Files are stored unencrypted.'};
 modal((r?'Edit ':'New ')+kindName({kind}).toLowerCase(),`<form id="record">
 ${r?'':`<label>Type of record<select id="kind">${options(Object.entries(types).map(([k,[v]])=>[k,v]),kind)}</select></label>`}
 <p>${intro[kind]||'Start with a title. You can add details and links later.'}</p>
 ${kind==='document'?storageNotice(storage):''}<div class="grid">${field('title')+Object.keys(types[kind][1]).map(field).join('')+field('description')+field('source')+field('tags')}
 </div><details><summary>Professional assessment and handling</summary><p>Handling labels do not encrypt or restrict access.</p>${field('assessment')+field('sensitivity')}</details>
 <div class="row spread"><h2>Connections</h2>${button('connect','＋ Link record')}</div><div id="links"></div>
 <div class="actions">${button('close','Cancel')}<button type="submit" class="primary">Save ${h(kindName({kind}).toLowerCase())}</button></div></form>`);
 for(const l of r?.links||[])relationship(l);
 if(attached)relationship({target:attached,role});
 if(!r)for(const required of ({event:['Prosecution'],element:['Claim chart'],screening:['Under review','Screened patent'],obligation:['Agreement'],assignment:['Assignor','Assignee','Affected asset']}[kind]||[])){
  if(!attached||role!==required)relationship({role:required});
 }
 $('record').elements.title.focus();
}
function close(){
 if(busy||editing?.dirty&&!confirm('Discard unsaved changes?'))return;
 editing=false;panel.close();render();
}
async function save(payload,keepEditor=false){
 if(busy)return;
 busy=true;
 const submit=$('record')?.querySelector('[type=submit]');
 if(submit)submit.disabled=true;
 try{
  const result=await api('/api/records',payload);
  ++seq;
  rows=rows.filter(r=>r.id!==result.id).concat(result);index.set(result.id,result);
  if(keepEditor){notify('Template saved. Your draft is still open.');return}
  if(Object.hasOwn(spaces,result.kind))focusIds[result.kind]=result.id;
  // A new or edited matter opens on the matter desk, so it is clearly saved.
  if(result.kind==='matter'&&!result.deleted)focusIds.Cases=result.id;
  editing=false;panel.close();render();
  notify(result.verification==='Unverified'&&payload.data?.verification==='Verified'?'Saved. Verify the revised deadline again.':'Saved · '+result.title);
  await refresh(true);
  return result;
 }catch(e){notify(e.message)}finally{busy=false;if(submit)submit.disabled=false}
}
panel.addEventListener('cancel',e=>{e.preventDefault();close()});
panel.oninput=e=>{
 if(editing&&e.target.id!=='kind')editing.dirty=true;
 if(e.target.id==='draftBody')updateProof();
 if(e.target.dataset.formField)formInput(e.target);
 if(e.target.dataset.cell){
  const [i,j]=e.target.dataset.cell.split(',').map(Number);
  const lines=$('draftBody').value.split('\n'),cells=lines[i].split('\t');
  cells[j]=e.target.value.replaceAll('\t',' ');
  lines[i]=cells.join('\t');$('draftBody').value=lines.join('\n');
  $('wordCount').textContent=sheetCount(lines);
 }
 if(e.target.id==='draftTitle'&&editing?.format)updateProof();
};
// Pasting a block of cells (tabs and line breaks) into the grid fills the
// cells from the one pasted into, adding rows and columns as needed.
panel.addEventListener('paste',e=>{
 if(!e.target.dataset.cell)return;
 const data=e.clipboardData?.getData('text/plain')?.replace(/\r\n?/g,'\n').replace(/\n$/,'');
 if(!data||!/[\t\n]/.test(data))return;
 e.preventDefault();
 const [i,j]=e.target.dataset.cell.split(',').map(Number),lines=$('draftBody').value.split('\n');
 data.split('\n').forEach((row,di)=>{
  const cells=(lines[i+di]??'').split('\t');
  row.split('\t').forEach((v,dj)=>{while(cells.length<=j+dj)cells.push('');cells[j+dj]=v});
  lines[i+di]=cells.join('\t');
 });
 $('draftBody').value=lines.join('\n');editing.dirty=true;updateProof();
});
panel.addEventListener('keydown',e=>{
 if(e.key!=='Enter'||!e.target.dataset.cell)return;
 e.preventDefault();
 const [i,j]=e.target.dataset.cell.split(',').map(Number);
 document.querySelector(`[data-cell="${i+(e.shiftKey?-1:1)},${j}"]`)?.focus();
});
const sheetCount=lines=>lines.length+(lines.length===1?' row':' rows')+' · '+Math.max(...lines.map(l=>l.split('\t').length))+' columns';
panel.onsubmit=e=>{
 e.preventDefault();
 if(e.target.id==='oaLetterForm'){e.preventDefault();oaLetter(e.target);return}
 if(e.target.id==='refsForm')return addRefs(e.target);
 if(e.target.id==='writer')return saveDraft(false);
 if(e.target.id==='filler')return submitForm();
 if(['moveForm','entryForm','manualForm','invoiceForm'].includes(e.target.id))return timeForm(e.target);
 if(e.target.id==='paymentForm')return recordPayment(e.target);
 const data=Object.fromEntries(new FormData(e.target));
 const links=[...document.querySelectorAll('.rel')].map(el=>{
  const [role,target,basis]=el.querySelectorAll('select,input');
  return {role:role.value,target:target.value,basis:basis.value};
 });
 const {kind,id,version}=editing;
 save({kind,id,version,data,links});
};
document.onchange=e=>{
 if(e.target.name==='pick'&&e.target.form?.id==='watchTicks'){const n=e.target.form.querySelectorAll('input[name=pick]:checked').length,b=document.getElementById('tickAdd');if(b){b.textContent=n?'Add '+n+(n===1?' task':' tasks'):'Tick items to add';b.disabled=!n}return}
 if(e.target.form?.id==='oaLetterForm'){const go=$('oaGo');if(go)go.disabled=!e.target.form.checkValidity();return}
 if(e.target.form?.id==='appearanceForm'){look=readLook(e.target.form);saveLook(localStorage,look);showLook();return}
 if(e.target.id==='guidance'){guidance=e.target.value;render();return}
 if(e.target.id==='formMatter'){formMatter(e.target.value);return}
 if(e.target.id==='matterForm'&&e.target.value){openForm(e.target.value);return}
 if(e.target.dataset.choice){formState.choices[e.target.dataset.choice]=e.target.value;formPreview();return}
 if(e.target.id==='moreViews'&&e.target.value){go(e.target.value);return}
 if(e.target.id==='importKind'){importState={kind:e.target.value};render();return}
 if(e.target.id==='importFile'){importState.file=e.target.files[0];importState.result=null;importFile(false);return}
 if(e.target.dataset.tfilter){timeFilters[e.target.dataset.tfilter]=e.target.value;render();return}
 if(e.target.dataset.ifilter){invoiceFilters[e.target.dataset.ifilter]=e.target.value;render();return}
 if(e.target.dataset.rename){renameEntry(e.target);return}
 if(e.target.dataset.inv||e.target.dataset.invMatter||e.target.dataset.invEntry||e.target.dataset.exp){invoiceChange(e.target);return}
 if(e.target.id==='searchField'){showResearch(e.target.form.elements.provider.value,e.target.value);return}
 if(e.target.dataset.rolePicker){
  const record=e.target.nextElementSibling;
  record.innerHTML=options([['','Choose record'],...relatedChoices(e.target.value,record.value)],record.value);
 }else if(e.target.id==='focus'){focusIds[view]=e.target.value;render()}
 else if(e.target.dataset.upload){transfer(e.target.dataset.upload,e.target)}
 else if(e.target.dataset.oafile!==undefined){const f=e.target.files[0];e.target.value='';if(f)addOfficeAction(e.target.dataset.oafile||($('filler')&&formState?.matter)||'',f)}
 else if(e.target.dataset.matterfile){const f=e.target.files[0];e.target.value='';if(f)addMatterFile(e.target.dataset.matterfile,f)}
 else if(e.target.id==='month'){
  if(/^\d{4}-(0[1-9]|1[0-2])$/.test(e.target.value)&&e.target.value>='0001-01')month=e.target.value;
  render();
 }else if(e.target.id==='kind'){
  if(editing.dirty&&!confirm('Switch type and discard form values?')){e.target.value=editing.kind;return}
  form(e.target.value,null,editing.attached);
 }else if(e.target.dataset.filter){filters[e.target.dataset.filter]=e.target.value;render()}
};
function go(id){
 view=id;window.scrollTo?.(0,0);filters={};$('search').value='';
 if(innerWidth<=900)document.body.classList.remove('collapsed');
 render();
}
document.onclick=e=>{
 const b=e.target.closest('[data-act]');if(!b||busy)return;
 const {act,id}=b.dataset,r=get(id);
 if(act.startsWith('t')&&timeClick(act,id,b))return;
 switch(act){
  case 'form':openForm(id);break;
  case 'create':view==='Studio'||view==='Templates'?writer('docx'):form(newKind(view));break;
  case 'formPrint':printText(formTitle(),formText());break;
  case 'formWord':downloadOffice('docx',formTitle(),formText(),true);break;
  case 'formEmail':emailText(formText());break;
  case 'printDraft':printText($('draftTitle').value,$('draftBody').value);break;
  case 'backupNow':makeBackup();break;
  case 'offsiteRun':runOffsite();break;
  case 'offsiteFolder':{const f=$('offsiteFolder');if(f)f.value=id;break}
  case 'testReminder':testReminder();break;
  case 'importTemplate':importTemplate(id);break;
  case 'importCommit':importFile(true);break;
  case 'removeKey':removeKey(id||'uspto');break;
  case 'applyLookup':applyLookup(id);break;
  case 'resetAppearance':look={...lookDefaults};saveLook(localStorage,look);showLook();render();break;
  case 'restoreBackup':restoreFrom(id);break;
  case 'addDates':addDates();break;
  case 'gapForm':{const [formId,matterId]=id.split('|');openForm(formId);if(matterId)formMatter(matterId);break}
  case 'gapDeadline':form('deadline',null,id);break;
  case 'gapWaive':if(confirm('Mark '+r.title+' as needing no deadline? It leaves the Missing deadlines list until you remove the '+noDeadlineTag+' tag.'))save({id,version:r.version,data:{tags:[r.tags,noDeadlineTag].filter(Boolean).join(', ')}});break;
  case 'handCheck':{const what=prompt('Checked '+r.title+' at the USPTO today. Anything new? Leave empty if nothing changed.','');if(what===null)break;
   save({kind:'note',data:{title:'Checked at the USPTO · '+day(),description:'Checked the USPTO record by hand on '+day()+'. '+(what.trim()?'Noted: '+what.trim():'Nothing new noted.'),tags:handCheckTag},links:[{role:'Related',target:r.id}]});break}
  case 'refCrossref':{const query=crossrefQuery(r.reference||r.title),out=$('match-'+id);
   if(!query||!confirm('Look this up at Crossref (api.crossref.org)?\n\nThis text is sent:\n'+query+'\n\nNothing else is sent. A citation can hint at what you are working on.'))break;
   if(out)out.textContent='Asking Crossref…';
   api('/api/lookup',{provider:'crossref',field:'citation',query,confirmed:true}).then(hits=>{
    const m=matchLine(query,hits[0]);
    if(out)out.innerHTML='<small class="'+(m.strength==='likely'?'':'warn')+'">'+h(m.label)+'</small>'+(m.doi?' <a class="button" target="_blank" rel="noopener noreferrer" href="https://doi.org/'+h(m.doi)+'">Open at the publisher</a> '+button('refConfirm','This is the cited paper',id+'|'+m.doi):'');
   }).catch(e=>{if(out)out.textContent=e.message});break}
  case 'refFree':{const doi=confirmedDoi(r),out=$('match-'+id);if(!doi)break;
   let email=localStorage.getItem('tf-unpaywall-email')||'';
   if(!email){const typed=prompt('Unpaywall finds free, legal copies of papers. It asks for an email address with each look-up, so TaskForge sends the DOI and the address you type here to api.unpaywall.org. Leave it blank to skip; nothing is sent.','');
    if(!typed||!typed.trim())break;email=typed.trim();localStorage.setItem('tf-unpaywall-email',email)}
   if(!confirm('Ask Unpaywall (api.unpaywall.org) for a free copy?\n\nThis is sent:\nDOI '+doi+'\nEmail '+email+'\n\nNothing else is sent. Nothing is downloaded: you get a link.'))break;
   if(out)out.textContent='Asking Unpaywall…';
   api('/api/lookup',{provider:'unpaywall',query:doi,email,confirmed:true}).then(hits=>{const f=hits[0];
    if(out)out.innerHTML=(f?'<small>Free copy found ('+h(f.entries.map(([k,v])=>k+': '+v).join(', '))+'). Check it is the same version as the cited paper.</small> <a class="button" target="_blank" rel="noopener noreferrer" href="'+h(f.url)+'">Open the free copy</a>':'<small class="warn">Unpaywall knows no free legal copy. Try your library or the publisher.</small>')+' '+button('forgetEmail','Forget my email','');
   }).catch(e=>{if(out)out.textContent=e.message});break}
  case 'forgetEmail':localStorage.removeItem('tf-unpaywall-email');notify('Your email is no longer kept for Unpaywall.');break;
  case 'refConfirm':{const [doc,doi]=id.split('|'),d=index.get(doc);if(!d)break;
   save({id:d.id,version:d.version,data:{description:(d.description?d.description+'\n':'')+'You confirmed the match: DOI '+doi+' (Crossref, '+day()+'). TaskForge has not read the paper.'}}).then(saved=>{const ev=saved&&rows.find(e=>e.kind==='event'&&saved.links.some(l=>l.target===e.id));if(ev)detail(ev)});break}
  case 'watchCheck':if(confirm('Ask the USPTO now about your open US applications and marks? Only their numbers and your own key are sent.'))watchCall({action:'check',confirmed:true},'Checked.');break;
  case 'watchOff':watchCall({action:'save',enabled:false},'The daily USPTO check is off.');break;
  case 'watchDismiss':watchCall({action:'dismiss',key:id},'Dismissed.');break;
  case 'watchEvent':{const n=watch?.news?.find(x=>x.key===id),right=n&&index.get(n.id);if(!n||!right)break;
   save({kind:'event',data:{title:(n.label||n.text).slice(0,120)+' · US '+n.number,description:'Found by the USPTO check on '+n.foundAt.slice(0,10)+': '+n.text+(n.code?' ('+n.code+')':'')+'. Check the office document for the response date.',eventDate:n.date,category:n.label||'USPTO event',office:'USPTO',reference:n.code||''},links:[{role:'Prosecution',target:n.id}]}).then(saved=>{if(saved)watchCall({action:'dismiss',key:id},'Recorded as an event. Add the response date from the document.')});break}
  case 'intakeDraft':formDraft();break;
  case 'starter':{
   const [fmt,title,,body,mail]=starters[Number(id)];
   writer(fmt,null,null,{title,body,mail});break;
  }
  case 'reuse':writer(draftKind(r),null,null,{title:r.title,body:r.description});break;
  case 'saveTemplate':saveDraft(true);break;
  case 'insertBlock':{
   const selected=$('block').value;
   if(!selected)return notify('Choose an argument or a saved note first.');
   const area=$('draftBody');
   const item=selected.startsWith('note:')?get(selected.slice(5)):null;
   const [heading,body]=item?[item.title,item.description]:argumentsBank[Number(selected)];
   const snippet='\n\n# '+heading+'\n'+body+'\n';
   if(area.value.length+snippet.length>100000)return notify('This would exceed the draft size limit.');
   const pos=area.selectionEnd;
   area.setRangeText(snippet,pos,pos,'end');area.focus();editing.dirty=true;updateProof();break;
  }
  case 'mail':{
   if(storage?.preview)return notify('Open TaskForge on your computer to use the mail app.');
   const subject=$('draftTitle').value,body=$('draftBody').value,to=$('to').value.trim();
   try{
    const url=mailLink(to,subject,body);
    if(confirm('Open the configured email app with this subject and body? Check recipients and placeholders before sending. The app may save a cloud draft.\n\nTo: '+(to||'blank')+'\nSubject: '+subject))window.location.href=url;
   }catch(e){notify(e.message)}
   break;
  }
  case 'copyDraft':{
   if(!navigator.clipboard)return notify('Select the message text and copy manually.');
   navigator.clipboard.writeText($('draftBody').value).then(()=>notify('Copied message body.')).catch(()=>notify('Select the message text and copy manually.'));
   break;
  }
  case 'calendarCopy':{
   calendarItems=r?[r]:report.filter(docket);
   modal('Review calendar export',calendarDialog(calendarItems,{button,h}));break;
  }
  case 'ics':{
   if(storage?.preview)return notify('Open TaskForge on your computer to download calendar files.');
   try{
    const raw=events(calendarItems,$('includeTitle').checked);
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([raw],{type:'text/calendar;charset=utf-8'}));
    a.download='TaskForge-'+day()+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    close();notify('Calendar copy requested. Import once and check the dates.');
   }catch(e){notify(e.message)}
   break;
  }

  case 'provider':showResearch(id);break;
  case 'sample':sampleSearch();break;
  case 'copyPath':navigator.clipboard?.writeText(storage.path).then(()=>notify('Database path copied.')).catch(()=>notify('Select the path and copy manually.'));break;
  case 'write':writer(id);break;
  case 'resume':writer(draftKind(r),r);break;
  case 'memo':writer('docx',null,r);break;
  case 'office':exportOffice();break;
  case 'section':case 'slide':{
   const area=$('draftBody');
   area.value=area.value.replace(/\n*$/,'')+({section:'\n\n# ',slide:'\n---\nNew slide\n- '})[act];
   editing.dirty=true;updateProof();area.focus();area.setSelectionRange(area.value.length,area.value.length);break;
  }
  case 'row':case 'column':case 'dropRow':case 'dropColumn':{
   const area=$('draftBody'),lines=area.value.replace(/\n+$/,'').split('\n');
   const width=Math.max(...lines.map(l=>l.split('\t').length));
   if(act==='row')lines.push('\t'.repeat(width-1));
   if(act==='column')lines.forEach((l,i)=>{lines[i]=l+'\t'.repeat(width-l.split('\t').length+1)});
   if(act==='dropRow'&&lines.length>1&&(!lines.at(-1).trim()||confirm('Remove the last row and its contents?')))lines.pop();
   if(act==='dropColumn'&&width>1&&(lines.every(l=>!(l.split('\t')[width-1]||'').trim())||confirm('Remove the last column and its contents?')))lines.forEach((l,i)=>{lines[i]=l.split('\t').slice(0,width-1).join('\t')});
   area.value=lines.join('\n');editing.dirty=true;updateProof();
   const cell=act==='row'?`[data-cell="${lines.length-1},0"]`:act==='column'?`[data-cell="0,${width}"]`:'';
   if(cell)document.querySelector(cell)?.focus();
   break;
  }
  case 'fmt':{
   const area=$('draftBody'),next=formatText(area.value,area.selectionStart,area.selectionEnd,id);
   area.value=next.value;area.focus();area.setSelectionRange(next.start,next.end);
   editing.dirty=true;updateProof();break;
  }
  case 'logSearch':{
   form('note');
   const fields=$('record').elements;
   fields.title.value='Search · '+id+' · '+day();fields.category.value='Research';
   fields.source.value=id+' · searched '+day();
   fields.description.value='Searched for:\nFilters or classes:\nResults reviewed:\nPossible conflicts or issues:\nConclusion:';
   editing.dirty=true;break;
  }
  case 'citation':{
   const item=results[Number(id)];if(sample||!item)break;
   form('note');
   const fields=$('record').elements;
   fields.title.value=item.title;fields.category.value='Research';
   fields.source.value=item.source+' · retrieved '+item.asOf;fields.description.value=item.detail;editing.dirty=true;break;
  }

  case 'center':focusIds[view]=id;render();break;
  case 'compose':{const [kind,target,role]=id.split('|');form(kind,null,target,null,role);break}
  case 'download':transfer(id);break;
  case 'readFile':startRead(id);break;
  case 'oaShow':{const [pg,box]=String(id).split(':');oaShow(Number(pg),box?box.split(',').map(Number):null);break}
  case 'oaPatent':oaPatent();break;
  case 'oaFill':$('oaFillFile')?.click();break;
  case 'readStop':api('/api/read-file',{action:'stop',job:id}).catch(()=>{});reading=null;panel.close();notify('Stopped reading.');break;
  case 'readSaveText':if(reading?.job?.job===id)save({kind:'note',data:{title:('Text read from '+reading.job.name).slice(0,160),category:'Research',tags:'scanned-text',description:'Read on this computer by OCR on '+day()+'. Scanning can misread words and digits; check against the file.\n\n'+textNote(reading.job)},links:[{role:'Related',target:reading.job.document}]}).then(r=>r&&notify('Text saved as a note on this document.'));break;
  case 'go':go(id);break;
  case 'month':month=id==='0'?day().slice(0,7):shiftMonth(month,Number(id));render();break;
  case 'newDate':form('deadline',null,null,id);break;
  case 'docketReport':{
   const who=filters.responsible?'Responsible: '+filters.responsible:'';
   const matterOf=r=>{const m=rows.find(x=>active(x)&&x.kind==='matter'&&related(x,r));return m?(m.number||m.title):''};
   downloadOffice('docx','Docket report '+day(),docketReport(report,{today:day(),filters:[who,filters.days?'Next '+filters.days+' days':''].filter(Boolean).join(' · '),matterOf}));
   break;
  }
  case 'export':{
   if(!report.length||!confirm('Export '+report.length+' deadline records including source, basis and evidence as an unencrypted CSV?'))break;
   const url=URL.createObjectURL(new Blob([csv(report)],{type:'text/csv;charset=utf-8'}));
   const download=document.createElement('a');
   download.href=url;download.download='TaskForge-docket-'+day()+'.csv';download.click();
   setTimeout(()=>URL.revokeObjectURL(url),30000);break;
  }
  case 'refresh':refresh(true);break;
  case 'reset':filters={};render();break;
  case 'show':if(isEntry(r)&&entryData(r))showEntry(r);else if(isInvoice(r)&&invoiceData(r))showInvoice(r);else detail(r);break;
  case 'tHistory':detail(r);break;
  case 'edit':form(r.kind,r);break;
  case 'attach':form('task',null,id);break;
  case 'close':close();break;
  case 'connect':relationship();editing.dirty=true;break;
  case 'unlink':b.closest('.rel').remove();editing.dirty=true;break;
  case 'toggle':save({id,version:r.version,data:{state:open(r)?'Done':'Open'}});break;
  case 'restore':case 'archive':
   if(confirm((act==='archive'?'Archive ':'Restore ')+r.title+'?'))save({id,version:r.version,action:act});break;
 }
};
$('search').oninput=()=>{filters={};render()};
$('menu').onclick=()=>document.body.classList.toggle('collapsed');
const newKind=v=>v==='Cases'?'matter':v==='Assets'?'patent':v==='Lookup'?'question':v==='Families'?'patent':v==='Title'?'assignment':['Exceptions','Review','Late','Calendar'].includes(v)?'deadline':Object.hasOwn(types,v)?v:'task';
// The top New button asks what to add, so a deadline or a client is one
// click away from any page.
$('create').onclick=()=>modal('What do you want to add?',`<div class="newpick">${[
 ['compose','Matter','A client job: an application, a dispute, a deal','matter||Related'],
 ['compose','Client','A company or organization you act for','organization||Related'],
 ['compose','Deadline','A date that must not be missed, with its source','deadline||Related'],
 ['compose','Task','Something to do, with an optional due date','task||Related'],
 ['go','Letter','Pick a letter or form; it fills in from the matter','Forms'],
 ['form','Possible new client','Names and a short note, with a conflict heads-up','prospect']
].map(([act,label,note,id])=>`<button type="button" data-act="${act}" data-id="${h(id)}"><b>${h(label)}</b><small>${h(note)}</small></button>`).join('')}</div>`);
$('theme').onclick=()=>{
 look={...look,mode:document.documentElement.classList.contains('dark')?'light':'dark'};
 saveLook(localStorage,look);showLook();
 const radio=document.querySelector(`#appearanceForm input[name=mode][value=${look.mode}]`);if(radio)radio.checked=true;
};
window.onbeforeunload=e=>{if(editing?.dirty){e.preventDefault();e.returnValue=''}};
document.onkeydown=e=>{
 if(panel.open||e.target.matches('input,select,textarea')||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='/'){e.preventDefault();$('search').focus()}
 if(e.key==='n'){e.preventDefault();$('create').click()}
};
api('/api/mode').then(mode=>{
 if(mode.value==='demo'){
  $('context').textContent='Sample workspace · Storage';$('mode').textContent='● Sample workspace';
  $('mode').className='badge warn';
  document.title='Sample · TaskForge IP';
 }
}).catch(e=>notify(e.message));
refresh(true);
setInterval(()=>{if(!panel.open&&!busy&&!document.hidden&&view!=='Lookup')refresh()},15000);

function writer(format,r,parent,seed){
 editing={kind:'note',id:r?.id,version:r?.version,format,letter:Boolean(seed?.letter||/ letter$/.test(r?.tags||''))};
 modal('Drafting studio',composer(format,rows,r,parent,{button,options},seed));
 if(seed)editing.dirty=true;
 updateProof();
}
function updateProof(){
 const text=$('draftBody').value;
 const marks=text.match(/\[[^\]\n]+\]/g)||[];
 $('draftHints').textContent=marks.length?marks.length+(marks.length===1?' bracketed prompt':' bracketed prompts')+' still to fill in. Review facts, names and citations before sharing.':'Review facts, names and citations before sharing.';
 $('draftHints').className=marks.length?'pending':'';
 $('proof').innerHTML=proof(editing.format,text,$('draftTitle').value,editing.letter);
 const slides=text.split(/^---[ \t]*$/m).length;
 $('wordCount').textContent=editing.format==='xlsx'?sheetCount(text.replace(/\n+$/,'').split('\n')):(text.match(/\S+/g)||[]).length+' words'+(editing.format==='pptx'?' · '+slides+(slides===1?' slide':' slides'):'');
}
function saveDraft(asTemplate){
 const {id,version,format}=editing;
 const data={title:$('draftTitle').value,description:$('draftBody').value};
 const payload={kind:'note',id,version,data};
 if(asTemplate){
  const name=prompt('Save a separate reusable copy without links. Remove case-specific content first. Template name?',data.title);
  if(!name?.trim())return;
  data.title=name.trim();data.tags='office:'+format+' template';
  return save({kind:'note',data},true);
 }
 if(!id){
  data.tags='office:'+format+(editing.letter?' letter':'');
  if($('draftParent').value)payload.links=[{role:'Related',target:$('draftParent').value}];
 }
 save(payload);
}
// Print only the letter. The browser's print window can also save as PDF.
let printSheet=null;
function printText(title,text){
 const blanks=openPrompts(text);
 if(blanks&&!confirm(blanks+' blank(s) in [BRACKETS] are still unfilled. Print anyway?'))return;
 let area=$('printArea');
 if(!area){area=document.createElement('div');area.id='printArea';document.body.append(area)}
 area.innerHTML=paperHtml(text);
 // The footer of each printed page: firm and our reference, as in Word.
 const L=letterLayout(text),ref=L.re.find(r=>/^Our Ref\.?:/i.test(r)),left=[L.head?.firm,ref].filter(Boolean).join(' · ').replace(/\*\*/g,'').replace(/["\\]/g,'');
 // A constructed style sheet, since the page's security policy allows no inline styles.
 printSheet??=new CSSStyleSheet();
 if(!document.adoptedStyleSheets.includes(printSheet))document.adoptedStyleSheets=[...document.adoptedStyleSheets,printSheet];
 printSheet.replaceSync(left?`@media print{@page{@bottom-left{content:"${left}";font:8.5pt Cambria,Caladea,Georgia,serif;color:#333}}}`:'');
 const before=document.title;
 document.title=title||before;
 document.body.classList.add('printing');
 const done=()=>{document.body.classList.remove('printing');area.innerHTML='';document.title=before;removeEventListener('afterprint',done)};
 addEventListener('afterprint',done);
 print();
}
function emailText(text,to=''){
 if(storage?.preview)return notify('Open TaskForge on your computer to use the mail app.');
 const {subject,body}=emailParts(text);
 const blanks=openPrompts(text);
 if(!confirm((blanks?blanks+' blank(s) in [BRACKETS] are still unfilled.\n\n':'')+'Open your email app with this message? TaskForge does not send it. Check the recipient, every detail and any attachments before you send.'))return;
 try{window.location.href=mailLink(to,subject||'Our letter',body)}
 catch{
  const copy=navigator.clipboard?.writeText(body);
  (copy||Promise.reject()).then(()=>{window.location.href=mailLink(to,subject||'Our letter','(The message was copied. Paste it here.)');notify('The message is too long for a mail link, so it was copied. Paste it into the new email.')})
   .catch(()=>notify('The message is too long for a mail link. Use Open in drafting studio, then Copy message.'));
 }
}
async function exportOffice(){
 return downloadOffice(editing.format,$('draftTitle').value,$('draftBody').value,editing.letter);
}
async function downloadOffice(format,title,text,letter){
 if(storage?.preview)return notify('Open TaskForge on your computer to export.');
 if(!confirm('Download a separate, unencrypted .'+format+' copy? Changes you make in Word stay in that file. Check it before sending: it is a template-based draft, not legal advice.'))return;
 busy=true;
 try{
  const res=await fetch('/api/office',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({format,title,text,...(letter?{layout:'letter'}:{}),...(format==='docx'&&profile.letterFont?{font:profile.letterFont}:{}),...(format==='docx'&&profile.letterSize?{size:profile.letterSize}:{})}),signal:AbortSignal.timeout(30000)});
  if(!res.ok)throw Error((await res.json()).error);
  const a=document.createElement('a');
  a.download=title.replace(/[^\p{L}\p{N} -]/gu,'_').slice(0,64)+'.'+format;
  a.href=URL.createObjectURL(await res.blob());a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }catch(e){notify(e.message)}finally{busy=false}
}
async function searchPublic(form){
 if(storage?.preview)return notify('The offline preview does not send queries.');
 const fields=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]).filter(([,v])=>v));
 const host={uspto:'api.uspto.gov',tsdr:'tsdrapi.uspto.gov'}[fields.provider]||'api.crossref.org';
 const review=Object.entries(fields).filter(([k])=>k!=='provider').map(([k,v])=>k+' · '+v).join('\n');
 if(!confirm('Send this public search to '+host+'?\n\n'+review+'\n\nThis provider can log your query and IP address.'))return;
 const el=$('results'),submit=form.querySelector('[type=submit]');
 lastSearch=fields;results=[];sample=false;
 el.textContent='Searching…';submit.disabled=true;
 try{
  const hits=await api('/api/lookup',{...fields,confirmed:true});
  if(el!==$('results')||!submit.disabled)return;
  results=hits;
  el.innerHTML=resultCards(hits,button,false,matchRecord);
 }catch(e){el.textContent=e.message}finally{submit.disabled=false}
}
function showResearch(provider,field){
 results=[];sample=false;lastSearch={provider,field};render();
}
function sampleSearch(){
 const patent=lastSearch.provider==='uspto';
 sample=true;
 results=[{title:patent?'Multilayer protective film':'Film stability in model emulsions',source:patent?'US · EXAMPLE':'Crossref · EXAMPLE',asOf:'Illustrative only',
 entries:patent?[['Applicant','Example Labs'],['Filed','2025-03-10'],['Status','Illustrative'],['Art unit','Example']]:[['Authors','Taylor Lee, Jordan Smith'],['Journal','Example Review'],['Published','2024'],['Volume','14']]}];
 $('results').innerHTML=resultCards(results,button,true);
}
document.onsubmit=e=>{
 if(e.target.id==='research'){e.preventDefault();searchPublic(e.target)}
 if(e.target.id==='tsdrForm'){
  e.preventDefault();
  const serial=e.target.elements.serial.value.replace(/\D/g,'');
  if(!/^\d{8}$/.test(serial))return notify('Enter the 8-digit serial number, for example 97123456.');
  window.open('https://tsdr.uspto.gov/#caseNumber='+serial+'&caseSearchType=US_APPLICATION&caseType=DEFAULT&searchType=statusSearch','_blank','noopener,noreferrer');
 }
 if(e.target.id==='keyForm'){e.preventDefault();saveKey(e.target)}
 if(e.target.id==='profileForm'){e.preventDefault();saveFirm(e.target)}
 if(e.target.id==='remindersForm'){e.preventDefault();saveReminders(e.target)}
 if(e.target.id==='watchTicks'){e.preventDefault();addWatchTasks(e.target)}
 if(e.target.id==='watchForm'){e.preventDefault();watchCall({action:'save',enabled:true,agreed:new FormData(e.target).get('agreed')==='on'},'The daily USPTO check is on. Choose Check now for the first check.')}
 if(e.target.id==='offsiteForm'){e.preventDefault();saveOffsite(e.target)}
 if(e.target.id==='offsiteRestore'){e.preventDefault();restoreOffsite(e.target)}
 if(['pageStart','dockStart','billingForm','matterRateForm'].includes(e.target.id)){e.preventDefault();timeForm(e.target)}
};

// ---------- Forms and letters ----------

let formState = null;

function openForm(id) {
  const form = formById(id);
  formState = {id, values: initial(form, context(rows, null, profile), day()), choices: {}, overridden: new Set(), filled: new Set(), matter: ''};
  editing = {kind: 'form', dirty: false};
  if (view === 'Cases' && focusIds.Cases && !form.intake) return formMatter(focusIds.Cases);
  showFiller();
}

function showFiller() {
  const form = formById(formState.id);
  modal(form.title, filler(form, formState, rows, {button, options}));
  formPreview();
}

function formMatter(id) {
  const form = formById(formState.id);
  const ctx = context(rows, get(id), profile);
  formState.matter = id;
  formState.filled = new Set();
  for (const f of form.fields) {
    if (f.from && ctx[f.from]) { formState.values[f.key] = ctx[f.from]; formState.filled.add(f.key); }
  }
  formState.values = withComputed(form, formState.values, formState.overridden);
  showFiller();
}

function formInput(el) {
  const form = formById(formState.id);
  const field = form.fields.find(f => f.key === el.name);
  formState.values[el.name] = el.type === 'checkbox' ? (el.checked ? 'yes' : '') : el.value;
  formState.filled.delete(el.name);
  if (formState.scanned) delete formState.scanned[el.name];
  if (field.compute) el.value ? formState.overridden.add(el.name) : formState.overridden.delete(el.name);
  formState.values = withComputed(form, formState.values, formState.overridden);
  // Re-draw the fields only when a dependent question appears or disappears.
  const dependents = form.fields.some(f => f.when?.[0] === el.name);
  if (dependents && (el.tagName === 'SELECT' || el.type === 'checkbox')) {
    const scroll = panel.scrollTop;
    showFiller();
    panel.scrollTop = scroll;
    return;
  }
  for (const f of form.fields) {
    const input = $('filler').elements[f.key];
    if (f.compute && input && input !== el) input.value = formState.values[f.key] || '';
  }
  formPreview();
}

function formText() {
  return renderForm(formById(formState.id), formState.values, formState.choices);
}

function formPreview() {
  const form = formById(formState.id);
  const text = formText();
  $('formPreview').innerHTML = paperHtml(text, {notes: formState.notes || []});
  const open = openPrompts(text);
  const answered = form.fields.filter(f => String(formState.values[f.key] ?? '').trim()).length;
  if ($('formMode')) $('formMode').textContent = form.intake ? 'record' : !formState.values.delivery ? 'document' : formState.values.delivery === 'Email' ? 'email' : 'printed letter';
  $('formCount').textContent = form.intake ? answered + ' answers' : open ? open + ' blanks left' : 'All blanks filled';
  $('formDates').innerHTML = datesHtml(suggestedDates(form, formState.values), Boolean(formState.matter) || form.intake, button);
  if (form.intake) {
    const v = formState.values;
    $('conflicts').innerHTML = v.clientName || v.adverseName || v.relatedName ? conflictsHtml(conflicts(rows, [['Client', v.clientName], ['Contact', v.contactName], ['Related entity', v.relatedName], ['Adverse party', v.adverseName]]), link) : '<p>Enter the client, related and adverse party names below. Matches against your existing clients and contacts appear here.</p>';
  }
}

function checkedDates() {
  const list = suggestedDates(formById(formState.id), formState.values);
  return [...document.querySelectorAll('[data-date]')].filter(x => x.checked).map(x => list[Number(x.dataset.date)]).filter(Boolean);
}

function deadlineData(d, form) {
  return {
    title: d.title, due: d.due, zone: d.zone || 'America/New_York', category: d.category, jurisdiction: d.jurisdiction, office: d.office,
    trigger: d.trigger, triggerDate: d.triggerDate, basis: d.basis, responsible: formState.values.counsel || formState.values.managingAttorney || null,
    verification: 'Unverified', state: 'Open', source: form.title + ' form'
  };
}

async function createAll(items) {
  if (busy) return [];
  busy = true;
  const made = [];
  try {
    for (const item of items) made.push(await api('/api/records', item(made)));
  } finally { busy = false; }
  return made;
}

async function addDates() {
  const form = formById(formState.id), list = checkedDates();
  if (!formState.matter) return notify('Choose a matter first.');
  if (!list.length) return notify('Check at least one date.');
  try {
    await createAll(list.map(d => () => ({kind: 'deadline', data: deadlineData(d, form), links: [{role: 'Related', target: formState.matter, basis: form.title + ' form'}]})));
    notify(list.length + ' unverified deadline(s) added. Check each against the source.');
    await refresh(true);
    formPreview();
  } catch (e) { notify(e.message); }
}

function formTitle() {
  const form = formById(formState.id);
  return [form.title, formState.values.ourRef || get(formState.matter)?.number, formState.values.clientName].filter(Boolean).join(' · ');
}

function formDraft() {
  const form = formById(formState.id);
  const matter = get(formState.matter);
  const title = [form.title, formState.values.ourRef || matter?.number, formState.values.clientName].filter(Boolean).join(' · ');
  editing = false;
  writer('docx', null, matter, {title, body: formText(), letter: !form.intake});
}

async function submitForm() {
  const form = formById(formState.id);
  if (!form.intake) return formDraft();
  if (form.prospect) return saveProspect();
  const v = formState.values;
  if (!String(v.clientName || '').trim() || !v.area) return notify('Enter the client name and the main area of IP.');
  if (busy) return;
  const hits = conflicts(rows, [['Client', v.clientName], ['Contact', v.contactName], ['Related entity', v.relatedName], ['Adverse party', v.adverseName]]);
  if (hits.length && !confirm(hits.length + ' possible conflict(s) found. Have you cleared them? Choose OK to open the matter.')) return;
  // Reuse an existing record rather than creating a duplicate, when the user agrees.
  const reuse = side => {
    const found = hits.filter(x => x.side === side && x.record.kind !== 'note');
    return found.length === 1 && confirm(`Use the existing record "${found[0].record.title}" for the ${side.toLowerCase()}?`) ? found[0].record : null;
  };
  const plan = intakeRecords(v), dates = checkedDates(), text = formText();
  const existingClient = reuse('Client'), existingAdverse = plan.adverse && reuse('Adverse party');
  busy = true;
  const create = body => api('/api/records', body);
  try {
    const client = existingClient || await create(plan.client);
    if (plan.contact && !existingClient) await create({...plan.contact, links: [{role: 'Member', target: client.id, basis: 'Contact named at intake'}]});
    const adverse = plan.adverse ? existingAdverse || await create(plan.adverse) : null;
    const matter = await create({...plan.matter, links: [{role: 'Client', target: client.id, basis: 'Client intake'},
      ...(adverse ? [{role: 'Related', target: adverse.id, basis: 'Adverse party'}] : [])]});
    await create({kind: 'note', data: {title: 'Client intake · ' + v.clientName, category: 'Instructions', description: text, sensitivity: 'Restricted'}, links: [{role: 'Related', target: matter.id}]});
    for (const d of dates) await create({kind: 'deadline', data: deadlineData(d, form), links: [{role: 'Related', target: matter.id, basis: 'Client intake'}]});
    editing = false;
    panel.close();
    focusIds.Cases = matter.id;
    view = 'Cases';
    busy = false;
    await refresh(true);
    render();
    notify('Opened ' + matter.title + (dates.length ? '. ' + dates.length + ' unverified deadline(s) added.' : '.'));
  } catch (e) { notify(e.message + ' Some records may have been created. Check Matters before trying again.'); } finally { busy = false; }
}

async function saveProspect() {
  const v = formState.values;
  if (!String(v.clientName || '').trim()) return notify('Enter the name first.');
  if (busy) return;
  const hits = conflicts(rows, [['Client', v.clientName], ['Contact', v.contactName], ['Related entity', v.relatedName], ['Adverse party', v.adverseName]]);
  if (hits.length && v.conflictReview === 'Not reviewed yet' && !confirm(hits.length + ' possible name match(es). Save anyway and review them later?')) return;
  const plan = prospectRecord(v);
  busy = true;
  try {
    const saved = await api('/api/records', {...plan, links: []});
    if (v.followUp) await api('/api/records', {kind: 'task', data: {title: 'Follow up with ' + v.clientName, due: v.followUp, priority: 'medium', state: 'Open', source: 'Possible new client'}, links: [{role: 'Concerns', target: saved.id, basis: 'Follow-up'}]});
    editing = false;
    panel.close();
    view = saved.kind; filters = {prospect: 'yes'};
    busy = false;
    await refresh(true);
    render();
    notify('Saved ' + saved.title + ' as a possible new client.' + (v.followUp ? ' A follow-up task was added.' : '') + ' When they hire you, use Client intake to open the matter.');
  } catch (e) { notify(e.message); } finally { busy = false; }
}

// ---------- Firm settings and backups ----------

async function saveFirm(formEl) {
  if (storage?.preview) return notify('Open TaskForge on your computer to save settings.');
  try {
    profile = await api('/api/profile', Object.fromEntries(new FormData(formEl)));
    contentDirty = false;
    showLook();
    notify('Firm details saved. New letters will use them.');
  } catch (e) { notify(e.message); }
}

// ---------- Spreadsheet import ----------

function importTemplate(kind) {
  const headers = importTemplates[kind];
  if (!headers) return;
  download('TaskForge import - ' + kind + '.csv', 'text/csv;charset=utf-8', '\uFEFF' + headers.map(c => '"' + c + '"').join(',') + '\r\n');
}
async function importFile(commit) {
  const file = importState.file;
  if (busy || !file) return;
  if (storage?.preview) return notify('Open TaskForge on your computer to import.');
  if (commit && !confirm('Import ' + importState.result.counts.create + ' records from ' + file.name + '? A backup is made first.')) return;
  busy = true;
  try {
    const res = await fetch('/api/import/' + importState.kind + '/' + (commit ? 'commit' : 'preview'), {method: 'POST', body: file,
      headers: {Authorization: 'Bearer ' + token, 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(file.name),
        'X-Time-Zone': encodeURIComponent(zone())}, signal: AbortSignal.timeout(120000)});
    const result = await res.json();
    if (!res.ok) throw Error(result.error || 'Import failed');
    if (commit) {
      importState = {kind: importState.kind};
      notify('Imported ' + result.created + ' records' + (result.parties ? ' and ' + result.parties + (result.parties === 1 ? ' new organization' : ' new organizations') : '') + '.');
      await refresh(true);
    } else importState.result = result;
  } catch (e) { notify(e.message); } finally { busy = false; }
  render();
}

async function loadReminders() {
  try { reminders = await api('/api/reminders'); } catch (e) { reminders = {enabled: false, time: '08:00'}; notify(e.message); }
  if (view === 'Settings') render();
}
async function saveReminders(formEl) {
  if (busy) return;
  busy = true;
  try {
    reminders = await api('/api/reminders', {action: 'save', enabled: formEl.elements.enabled.checked, time: formEl.elements.time.value});
    contentDirty = false;
    notify(reminders.enabled ? 'Morning reminders are on, every day at ' + reminders.time + '.' : 'Morning reminders are off.');
  } catch (e) { notify(e.message); } finally { busy = false; }
  render();
}
async function testReminder() {
  if (busy) return;
  busy = true;
  try {
    reminders = await api('/api/reminders', {action: 'test'});
    notify('Test sent: ' + reminders.shown.body.split('\n')[0]);
  } catch (e) { notify(e.message); } finally { busy = false; }
  render();
}
// Two keys: the patent (Open Data Portal) key and the trademark (TSDR) key.
const keyStates={uspto:null,tsdr:null};
async function loadKeyState(service='uspto'){
 keyStates[service]={checking:true,saved:false};
 try{keyStates[service]=await api('/api/uspto-key',{action:'status',service})}catch(e){keyStates[service]=null;return notify(e.message)}
 keyState=keyStates.uspto;
 if(view==='Lookup')render();
}
async function saveKey(formEl){
 const key=formEl.elements.key.value.trim(),service=formEl.elements.service?.value||'uspto';
 formEl.elements.key.value='';
 if(!key)return notify('Paste the key first.');
 busy=true;
 try{keyStates[service]=await api('/api/uspto-key',{action:'save',key,service});keyState=keyStates.uspto;notify((service==='tsdr'?'TSDR':'USPTO')+' key saved on this computer.');render()}
 catch(e){notify(e.message)}finally{busy=false}
}
async function removeKey(service='uspto'){
 if(!confirm('Remove the saved '+(service==='tsdr'?'TSDR':'USPTO')+' key from this computer? You can add it again later.'))return;
 try{keyStates[service]=await api('/api/uspto-key',{action:'remove',service});keyState=keyStates.uspto;notify('Saved key removed. Revoke it at the USPTO too if it was ever shared.');render()}
 catch(e){notify(e.message)}
}
// Lookup results that carry office data can add a right to the portfolio or
// update the matching one. Matching is by application, grant or
// registration number (digits only), within the same kind and the US.
const digits=v=>String(v||'').replace(/\D/g,'').replace(/^0+/,'');
function matchRecord(record){
 const d=record.data;
 const keys=[d.application,d.grantNumber,d.registration].map(digits).filter(Boolean);
 return rows.find(r=>active(r)&&r.kind===record.kind&&(!r.jurisdiction||/^us(a)?$/i.test(r.jurisdiction))&&
  [r.application,r.grantNumber,r.registration].map(digits).filter(Boolean).some(k=>keys.includes(k)))||null;
}
async function applyLookup(index){
 const item=results[Number(index)];
 if(!item?.record||busy)return;
 if(storage?.preview)return notify('Open TaskForge on your computer to save.');
 const {kind,data,owner}=item.record;
 const found=matchRecord(item.record);
 const label=k=>fields(kind)[k]?.[0]||k;
 const retrieved=item.source+' · retrieved '+item.asOf.slice(0,10);
 busy=true;
 try{
  if(found){
   const change=Object.fromEntries(Object.entries(data).filter(([k,v])=>k!=='title'&&String(found[k]??'')!==v));
   if(!Object.keys(change).length){notify(found.title+' already matches the office record.');return}
   const list=Object.entries(change).map(([k,v])=>label(k)+': '+(found[k]||'(empty)')+' → '+v).join('\n');
   if(!confirm('Update '+found.title+' with the office record?\n\n'+list+'\n\nThe previous values stay in its history.'))return;
   const saved=await api('/api/records',{id:found.id,version:found.version,data:{...change,...(found.source?{}:{source:retrieved})}});
   notify('Updated '+saved.title+'. Check the office record before relying on it.');
  }else{
   const org=owner&&rows.find(r=>active(r)&&r.kind==='organization'&&r.title.trim().toLowerCase()===owner.toLowerCase());
   if(!confirm('Add '+data.title+' to the portfolio?\n\n'+Object.entries(data).filter(([k])=>k!=='title').map(([k,v])=>label(k)+': '+v).join('\n')+(owner?'\nOwner: '+owner+(org?' (linked)':' (not in your contacts, so not linked)'):'')))return;
   const saved=await api('/api/records',{kind,data:{...data,source:retrieved},links:org?[{target:org.id,role:'Reported owner',basis:retrieved}]:[]});
   focusIds.Assets=saved.id;
   notify('Added '+saved.title+' to the portfolio.');
  }
  await refresh(true);
 }catch(e){notify(e.message)}finally{busy=false}
 if(view==='Lookup'&&results.length&&$('results'))$('results').innerHTML=resultCards(results,button,sample,matchRecord);
}
async function loadBackups() {
  try { backupList = await api('/api/backups'); } catch (e) { backupList = {folder: '', items: []}; notify(e.message); }
  if (view === 'Storage') render();
}

async function makeBackup() {
  if (busy) return;
  busy = true;
  try {
    const made = await api('/api/backups', {action: 'create'});
    notify('Backup saved in ' + made.folder);
    backupList = null;
  } catch (e) { notify(e.message); } finally { busy = false; }
  render();
}

async function loadWatch() {
  try { watch = await api('/api/watch'); } catch (e) { watch = {enabled: false, keys: {}, news: [], log: [], pace: {uspto: 250, tsdr: 1500}, patents: 0, marks: 0}; notify(e.message); }
  if (view === 'Watch') render();
}
// Add tasks: for each ticked finding, the task (due in a week, a working
// date) linked to the right, and the event in its history; then the finding
// leaves the list. Stops at the first failure and says how far it got.
async function addWatchTasks(formEl) {
  if (busy) return;
  const keys = new FormData(formEl).getAll('pick').map(String);
  const ticked = (watch?.news || []).filter(n => keys.includes(n.key)), picked = ticked.filter(n => index.get(n.id));
  if (!ticked.length) return notify('Tick at least one item.');
  const gone = ticked.length - picked.length;
  if (!picked.length) return notify('The matter for ' + (gone === 1 ? 'this item' : 'these items') + ' is no longer in your workspace. Use the ⋯ menu to dismiss.');
  const due = new Date(Date.now() + taskDays * 864e5).toISOString().slice(0, 10);
  busy = true;
  let done = 0;
  try {
    for (const n of picked) {
      const st = stepFor(n), facts = 'USPTO shows: ' + n.text + (n.code ? ' (' + n.code + ')' : '') + ', dated ' + n.date + ', found by the USPTO check on ' + String(n.foundAt).slice(0, 10) + '.';
      const event = await api('/api/records', {kind: 'event', data: {title: (st.what + ' · US ' + n.number).slice(0, 160), description: facts + ' Check the office document for what is due.', eventDate: n.date, category: st.what, office: 'USPTO', reference: n.code || ''}, links: [{role: 'Prosecution', target: n.id}]});
      const task = await api('/api/records', {kind: 'task', data: {title: st.task, due, priority: st.rank <= 2 ? 'high' : 'medium', description: facts + ' The due date is a working date, not a legal deadline.'}, links: [{role: 'Related', target: n.id}]});
      for (const r of [event, task]) { rows = rows.filter(x => x.id !== r.id).concat(r); index.set(r.id, r); }
      watch = await api('/api/watch', {action: 'dismiss', key: n.key});
      done++;
    }
    ++seq;
    notify('Added ' + done + (done === 1 ? ' task' : ' tasks') + ', due ' + due + '. Open Tasks to change them.' + (gone ? ' ' + gone + ' skipped: the matter is no longer in your workspace.' : ''));
  } catch (e) { notify(e.message + (done ? ' (' + done + ' added before this)' : '')); }
  finally { busy = false; }
  render();
}
// One step from a matter to the review: save the file to the matter as a
// document, read it on this computer and show what it says.
async function saveToMatter(matterId,file,title){
 if(!storage?.path){notify('Check storage before adding files.');return null}
 if(!/\.(pdf|png|jpe?g|txt)$/i.test(file.name)){notify('Choose a PDF, JPEG, PNG or text file.');return null}
 if(file.size>16*1024*1024){notify('That file is larger than 16 MiB.');return null}
 const matter=get(matterId);
 const doc=await api('/api/records',{kind:'document',data:{title:title.slice(0,160)},links:matter?[{role:'Related',target:matterId}]:[]});
 const saved=await uploadVersion(doc.id+'/'+doc.version,file);
 ++seq;rows=rows.filter(r=>r.id!==saved.id).concat(saved);index.set(saved.id,saved);
 return saved;
}
async function addOfficeAction(matterId,file){
 if(busy)return;
 if(!/\.(pdf|png|jpe?g)$/i.test(file.name))return notify('Choose the office action as a PDF, JPEG or PNG file.');
 const matter=get(matterId);
 if(!confirm(`Save ${file.name} to ${matter?[matter.number,matter.title].filter(Boolean).join(' · '):'your workspace'} and read it on this computer?\n\nA copy is kept in your workspace and its backups, unencrypted:\n${storage?.path||''}\n\nNothing is sent anywhere.`))return;
 busy=true;
 try{
  const doc=await saveToMatter(matterId,file,'Office action · '+file.name);
  if(!doc)return;
  busy=false;
  await startRead(doc.id+'/'+doc.files.at(-1).revision,{matterId});
 }catch(e){notify(e.message)}finally{busy=false}
 render();
}
async function addMatterFile(matterId,file){
 if(busy)return;
 const matter=get(matterId);
 if(!confirm(`Save ${file.name} to ${matter?[matter.number,matter.title].filter(Boolean).join(' · '):'your workspace'}?\n\nA copy is kept in your workspace and its backups, unencrypted:\n${storage?.path||''}`))return;
 busy=true;
 try{const doc=await saveToMatter(matterId,file,file.name.replace(/\.[^.]+$/,''));if(doc)notify(file.name+' saved to the matter as a document.')}catch(e){notify(e.message)}finally{busy=false}
 render();
}
// Dropping a PDF on the matter box adds it as an office action.
document.ondragover=(e=>{const box=e.target.closest?.('[data-dropmatter]');if(!box)return;e.preventDefault();box.classList.add('dropping')});
document.ondragleave=(e=>{e.target.closest?.('[data-dropmatter]')?.classList.remove('dropping')});
document.ondrop=(e=>{const box=e.target.closest?.('[data-dropmatter]');if(!box)return;e.preventDefault();box.classList.remove('dropping');const f=e.dataTransfer?.files?.[0];if(f)addOfficeAction(box.dataset.dropmatter,f)});
// Reading an office action file on this computer. The server reads the
// pages in a worker; this polls until it is done, then shows the review.
let reading = null;
async function startRead(id, {matterId} = {}) {
  const [document, revision] = id.split('/');
  try {
    const job = await api('/api/read-file', {action: 'start', document, revision: Number(revision)});
    reading = {job, matterId: matterId || matterFor(document)};
    modal('Read the office action', progressHtml(job, {button}));
    pollRead(job.job);
  } catch (e) { notify(e.message); }
}
async function pollRead(jobId) {
  await new Promise(r => setTimeout(r, 1200));
  if (reading?.job?.job !== jobId) return;
  let job;
  try { job = await api('/api/read-file', {action: 'status', job: jobId}); } catch (e) { return notify(e.message); }
  if (reading?.job?.job !== jobId) return;
  reading.job = job;
  if (job.status === 'running') { if (panel.open && $('inside').querySelector('.oabar')) modal('Read the office action', progressHtml(job, {button})); return pollRead(jobId); }
  if (job.status !== 'done') { reading = null; if (panel.open) panel.close(); return notify(job.error || 'Reading stopped.'); }
  reading.read = readAction(job.results.map(p => p.text));
  reading.matter = patentFor(job.document);
  modal('What the office action says', reviewHtml(job, reading.read, {button, matter: reading.matter, matterRecord: get(reading.matterId)}));
  reading.pictures = new Map();
  const first = reading.read.conflicts[0]?.statements[0]?.page || 1;
  oaShow(first, null);
  for (const p of job.results) oaPicture(p.page).then(() => oaThumb(p.page)).catch(() => {});
}
// Page pictures come from the server as PNG and are drawn on a canvas, with
// a box around the value the user clicked.
function oaPicture(page) {
  if (!reading?.pictures) return Promise.reject(new Error('No review open'));
  if (!reading.pictures.has(page)) reading.pictures.set(page, (async () => {
    const r = reading.job.results.find(x => x.page === page);
    if (!r?.picture) return null;
    const {png} = await api('/api/read-file', {action: 'picture', job: reading.job.job, page});
    const bytes = Uint8Array.from(atob(png), c => c.charCodeAt(0));
    return createImageBitmap(new Blob([bytes], {type: 'image/png'}));
  })());
  return reading.pictures.get(page);
}
async function oaThumb(page) {
  const c = document.querySelector(`#inside canvas[data-page="${page}"]`), img = await oaPicture(page);
  if (!c || !img) return;
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
}
async function oaShow(page, box) {
  const c = $('oaCanvas');
  if (!c || !reading?.job) return;
  const r = reading.job.results.find(x => x.page === page);
  if (!r) return;
  document.querySelectorAll('#inside .oathumb').forEach(t => t.classList.toggle('on', t.dataset.id.startsWith(page + ':')));
  const caption = $('oaCaption');
  if (caption) caption.textContent = `Page ${page} of ${reading.job.results.length}` + (box ? ' · the highlighted words are where this value was read' : '');
  const img = await oaPicture(page).catch(() => null);
  if ($('oaCanvas') !== c) return;
  const g = c.getContext('2d'), scale = c.width / (r.width || 2550);
  c.height = Math.round((r.height || 3300) * scale);
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  if (img) g.drawImage(img, 0, 0, c.width, c.height);
  else { g.fillStyle = '#5b6b82'; g.font = '14px system-ui'; g.fillText('No picture of this page.', 20, 30); }
  if (box && box.length === 4 && box.every(Number.isFinite)) {
    const [x, y, w, h2] = box.map(v => v * scale);
    g.fillStyle = 'rgba(255, 207, 77, .35)'; g.fillRect(x - 3, y - 2, w + 6, h2 + 4);
    g.strokeStyle = '#d18f00'; g.lineWidth = 2; g.strokeRect(x - 3, y - 2, w + 6, h2 + 4);
    const wrap = c.parentElement;
    if (wrap && (y < wrap.scrollTop || y > wrap.scrollTop + wrap.clientHeight - 40)) wrap.scrollTop = Math.max(0, y - 120);
  }
}
// The open matter a document is linked to, if any.
function matterFor(docId) {
  const d = get(docId);
  return d?.links?.map(l => get(l.target)).find(r => r?.kind === 'matter' && !r.deleted)?.id || null;
}
// Create the patent record from what was read, after the user confirms.
async function oaPatent() {
  if (!reading?.read?.application || busy) return;
  const number = reading.read.application.value, matter = get(reading.matterId);
  if (!confirm(`Create a US patent record for application ${number}${matter ? ' on ' + [matter.number, matter.title].filter(Boolean).join(' · ') : ''}?\n\nCheck the number against the office action first. You can edit the record later.`)) return;
  busy = true;
  try {
    const patent = await api('/api/records', {kind: 'patent', data: {title: (matter?.title || 'US application ' + number).slice(0, 160), application: number, jurisdiction: 'US', office: 'USPTO'}, links: [{role: 'Related', target: reading.job.document}, ...(matter ? [{role: 'Related', target: matter.id}] : [])]});
    ++seq; rows = rows.filter(r => r.id !== patent.id).concat(patent); index.set(patent.id, patent);
    reading.matter = patent;
    const form = $('oaLetterForm'), kept = form ? new FormData(form) : null;
    modal('What the office action says', reviewHtml(reading.job, reading.read, {button, matter: patent, matterRecord: matter}));
    if (kept) for (const [k, v] of kept) { const el = $('oaLetterForm')?.querySelector(`input[name="${k}"][value="${v}"]`); if (el) el.checked = true; }
    if ($('oaGo')) $('oaGo').disabled = !$('oaLetterForm').checkValidity();
    reading.pictures = new Map(); oaShow(1, null);
    for (const p of reading.job.results) oaPicture(p.page).then(() => oaThumb(p.page)).catch(() => {});
    notify('Patent record created for ' + number + '.');
  } catch (e) { notify(e.message); } finally { busy = false; }
}
// The patent an office action belongs to: linked directly, or through the event.
function patentFor(docId) {
  const seen = new Set(), queue = [docId];
  while (queue.length && seen.size < 50) {
    const r = get(queue.shift());
    if (!r || seen.has(r.id)) continue;
    seen.add(r.id);
    if (r.kind === 'patent') return r;
    for (const l of r.links || []) queue.push(l.target);
    for (const x of rows) if (!x.deleted && x.links?.some(l => l.target === r.id) && !seen.has(x.id) && ['event', 'patent'].includes(x.kind)) queue.push(x.id);
  }
  return null;
}
function oaLetter(formEl) {
  if (!reading?.read) return;
  if (!formEl.checkValidity()) return notify('Choose an answer for each question first.');
  const picked = choices(reading.read, formEl);
  if (picked.final === undefined) return notify('Choose final or non-final first.');
  const {form, values, scanned} = letterValues(reading.read, picked.final, picked);
  const patent = reading.matter;
  const matter = (reading.matterId && get(reading.matterId)) || patent && rows.find(m => !m.deleted && m.kind === 'matter' && m.status !== 'Closed' && (m.links.some(l => l.target === patent.id) || patent.links.some(l => l.target === m.id)));
  openForm(form);
  if (matter) formMatter(matter.id);
  // The matter's own number wins; the scanned one fills it only when empty.
  if (formState.values.appNumber) { delete values.appNumber; delete scanned.appNumber; }
  Object.assign(formState.values, values);
  formState.scanned = scanned;
  formState.notes = picked.notes;
  formState.values = withComputed(formById(form), formState.values, formState.overridden);
  showFiller();
}

async function watchCall(body, done) {
  if (busy) return;
  busy = true;
  if (body.action === 'check') notify('Checking with the USPTO, one request at a time…');
  try {
    watch = await api('/api/watch', body);
    const run = watch.run;
    notify(run ? (run.stopped || 'Checked ' + run.checked + ', ' + run.found + ' new.') : done);
  } catch (e) { notify(e.message); } finally { busy = false; }
  render();
}
async function loadOffsite() {
  try { offsite = await api('/api/offsite'); } catch (e) { offsite = {enabled: false, folder: '', encrypt: true}; notify(e.message); }
  if (view === 'Storage') render();
}
async function saveOffsite(formEl) {
  if (busy) return;
  const f = new FormData(formEl), passphrase = f.get('passphrase') || '';
  if (passphrase !== (f.get('confirm') || '')) return notify('The two passphrases do not match.');
  busy = true;
  try {
    offsite = await api('/api/offsite', {action: 'save', enabled: f.get('enabled') === 'on', folder: String(f.get('folder') || '').trim(), encrypt: f.get('encrypt') === 'on', ...(passphrase ? {passphrase} : {})});
    notify(offsite.enabled ? 'Off-site backup is on. Choose Copy now to make the first copy.' : 'Off-site backup settings saved.');
  } catch (e) { notify(e.message); } finally { busy = false; }
  render();
}
async function runOffsite() {
  if (busy) return;
  busy = true;
  try { offsite = await api('/api/offsite', {action: 'run'}); notify('Copied to ' + offsite.last.file); }
  catch (e) { notify(e.message); offsite = null; } finally { busy = false; }
  render();
}
async function restoreOffsite(formEl) {
  const f = new FormData(formEl), file = f.get('file');
  if (busy || !file?.size || !confirm('Restore ' + file.name + ' as a new workspace? Your current workspace is not changed.')) return;
  busy = true;
  try {
    const passphrase = String(f.get('passphrase') || '');
    const bytes = new TextEncoder().encode(passphrase);
    const res = await fetch('/api/offsite/restore', {method: 'POST', body: file, headers: {Authorization: 'Bearer ' + token, 'Content-Type': 'application/octet-stream',
      'X-Passphrase': btoa(String.fromCharCode(...bytes))}, signal: AbortSignal.timeout(600000)});
    const result = await res.json();
    if (!res.ok) throw Error(result.error || 'Restore failed');
    notify('Restored ' + result.records + ' records to ' + result.path + '. Close TaskForge and start it again to open the restored workspace.');
  } catch (e) { notify(e.message); } finally { busy = false; }
}

async function restoreFrom(name) {
  if (busy || !confirm('Restore this backup as a new workspace? Your current workspace is not changed.')) return;
  busy = true;
  try {
    const result = await api('/api/backups', {action: 'restore', name});
    notify('Restored to ' + result.path + '. Close TaskForge and start it again to open the restored workspace.');
  } catch (e) { notify(e.message); } finally { busy = false; }
}

// Forms page search: hide templates that do not match the words or type.
function filterForms() {
 const query=$('formSearch')?.value||'',kind=$('formKind')?.value||'';
 let shown=0;
 for(const item of document.querySelectorAll('[data-form-terms]')){
  const hit=matchesTerms(item.dataset.formTerms,query)&&(!kind||item.dataset.formKind===kind);
  item.hidden=!hit;if(hit)shown++;
 }
 for(const area of document.querySelectorAll('[data-form-area]'))area.hidden=!area.querySelector('[data-form-terms]:not([hidden])');
 if($('formNone'))$('formNone').hidden=shown>0;
}
$('content').addEventListener('input',e=>{if(e.target.id==='formSearch')filterForms()});
$('content').addEventListener('change',e=>{if(e.target.id==='formKind')filterForms()});

// ---------- Time and billing ----------

const zone=()=>profile.zone||Intl.DateTimeFormat().resolvedOptions().timeZone;
try{dockOpen=localStorage.getItem?.('taskforge.timerDock')==='open'}catch{}
function renderDock(){
 const bar=$('timerDock'),side=$('timerPanel');if(!bar)return;
 const {bar:top,panel}=dockHtml(rows,dockOpen,{button,options});
 bar.innerHTML=top;
 document.body?.classList?.toggle?.('timer-open',dockOpen);
 if(!side)return;
 // Keep a half-typed reason, amount or name when the data refreshes.
 const typing=side.contains?.(document.activeElement)&&document.activeElement?.matches?.('input,select,textarea');
 if(typing)return;
 side.innerHTML=panel;side.hidden=!dockOpen;
}
function setDock(open){
 dockOpen=open;try{localStorage.setItem('taskforge.timerDock',dockOpen?'open':'closed')}catch{}
 renderDock();
}
async function renameEntry(el){
 const r=get(el.dataset.rename),data=r&&entryData(r);
 if(!data||el.value.trim()===data.activity)return;
 await timeApi({action:'edit',entry:r.id,version:r.version,activity:el.value.trim()},'Renamed.');
}
// Clocks are computed from stored start times, so a closed tab or a sleeping
// computer never loses time. This only repaints the numbers.
function tick(){
 const now=Date.now();
 for(const c of document.querySelectorAll('[data-clock]')){
  const base=Number(c.dataset.base),since=Number(c.dataset.since);
  c.textContent=hms(since?base+Math.floor((now-since)/1000):base);
 }
 const live=runningNow();
 const base=document.title.replace(/^⏱ \S+ · /,'');
 document.title=live?'⏱ '+document.querySelector('#timerDock [data-clock]')?.textContent+' · '+base:base;
}
const runningNow=()=>entries(rows).find(e=>running(e.data));
setInterval(tick,1000);
async function timeApi(body,message){
 if(storage?.preview){notify('Read-only preview. Open TaskForge on your computer to track time.');return null}
 if(busy)return null;
 busy=true;
 try{
  const {records}=await api('/api/time',body);
  ++seq;
  for(const r of records){index.set(r.id,r);rows=rows.filter(x=>x.id!==r.id).concat(r)}
  if(message)notify(message);
  return records;
 }catch(e){notify(e.message);return null}
 finally{busy=false;if(!panel.open)render();else renderDock()}
}
function reasonFor(id){return document.querySelector(`[data-reason-for="${CSS.escape(id)}"]`)?.value.trim()||''}
function timeClick(act,id,b){
 const [first,second]=String(id).split('|');
 const r=get(first);
 switch(act){
  case 'tDock':setDock(!dockOpen);return true;
  case 'tStart':timeApi({action:'start',entry:first});return true;
  case 'tPause':timeApi({action:'pause',entry:first});return true;
  case 'tStartMatter':timeApi({action:'start',matter:first,activity:''},'Timer started for '+matterLabel(r)+'.').then(x=>{if(x){setDock(true);setTimeout(()=>document.querySelector('#timerPanel [data-rename]')?.focus(),50)}});return true;
  case 'tMatterTime':go('Time');timeFilters={matter:first};render();return true;
  case 'tAdj':timeApi({action:'adjust',entry:first,seconds:Number(second),reason:reasonFor(first)});return true;
  case 'tAdjCustom':{
   const field=document.querySelector(`[data-custom-for="${CSS.escape(first)}"]`);
   const secs=parseDuration(field?.value);
   if(!secs)return notify('Enter an amount such as 2m, 1:15 or 45s.'),true;
   timeApi({action:'adjust',entry:first,seconds:secs*Number(second),reason:reasonFor(first)});return true;
  }
  case 'tFill':{const f=$('moveForm');if(f)f.elements.amount.value=hms(Number(id));return true}
  case 'tMove':editing={kind:'time',id:first};modal('Move time',moveDialog(r,rows,{button,options}));return true;
  case 'tEdit':editing={kind:'time',id:first,version:r.version};modal('Edit time entry',entryDialog(r,rows,{button,options},billing));return true;
  case 'tLog':showEntry(r);return true;
  case 'tManual':editing={kind:'time'};modal('Add time',manualDialog(rows,{button,options},first,day(zone())));return true;
  case 'tInvoice':startInvoice(id);return true;
  case 'tInvCost':invoiceDraft.expenses.push({date:invoiceDraft.issued,description:'',amount:'',matter:invoiceDraft.matters[0]||''});showInvoiceDialog();return true;
  case 'tInvCostRemove':invoiceDraft.expenses.splice(Number(id),1);showInvoiceDialog();return true;
  case 'tInvOpen':showInvoice(r);return true;
  case 'tReset':timeFilters={};render();return true;
  case 'tDiscard':
   if(confirm('Delete this time entry? It moves to Archived and can be restored.'))timeApi({action:'discard',entry:first,version:r.version},'Time entry deleted.').then(x=>{if(x){editing=false;panel.close();render()}});
   return true;
  case 'tInvStatus':{
   const words={Issued:'Mark this invoice as issued? Its time stays locked. You can void it later.',Discard:'Discard this draft? Its time becomes unbilled again.',Void:'Void this invoice? It stays on record as void and its time becomes unbilled again.'};
   if(confirm(words[second]))timeApi({action:'invoiceStatus',invoice:first,version:r.version,status:second},'Invoice updated.').then(x=>{if(x&&panel.open){const inv=get(first);inv.deleted?close():showInvoice(inv)}});
   return true;
  }
  case 'tPayRemove':
   if(confirm('Remove this payment? The invoice balance goes back up. The change is kept in the invoice history.'))timeApi({action:'removePayment',invoice:first,version:r.version,payment:second},'Payment removed.').then(x=>{if(x&&panel.open)showInvoice(get(first))});
   return true;
  case 'tExport':exportLog(id);return true;
  case 'tExportOne':exportLog(second,[{r,data:entryData(r)}],r.title);return true;
  case 'tInvExport':exportInvoice(r,second);return true;
 }
 void b;
 return false;
}
function showEntry(r){
 editing=false;
 modal((entryData(r).activity||'Time entry')+' · sessions and changes',entryLog(r,rows,{button,options},billing,zone()));
}
function recordPayment(formEl){
 const id=formEl.dataset.invoice,r=get(id),f=Object.fromEntries(new FormData(formEl));
 if(!r)return;
 timeApi({action:'payment',invoice:id,version:r.version,date:f.date,amount:f.amount,method:f.method,reference:f.reference},'Payment recorded.').then(x=>{if(x&&panel.open)showInvoice(get(id))});
}
function showInvoice(r){
 editing=false;
 const inv=invoiceData(r);
 modal('Invoice '+inv.number,invoiceView(r,inv,{button,options},paperHtml(invoiceText(inv,{profile}))));
}
// New invoice: one client, any of its matters, the time to include and costs.
function startInvoice(id){
 const [kind,target]=String(id||'').split(':');
 const draft={client:'',matters:[],from:'',to:'',skip:[],expenses:[],rate:'',issued:day(zone()),note:billing.note||''};
 if(kind==='matter'){
  const m=get(target);
  draft.client=clientsOfMatter(m)[0]||'none';draft.matters=[target];
 }else if(kind==='client'){
  draft.client=target;
  draft.matters=mattersFor(rows,target).map(m=>m.id).filter(mid=>entries(rows).some(e=>e.data.matter===mid&&e.data.billable&&!e.data.invoice));
 }
 invoiceDraft=draft;
 editing={kind:'invoice'};
 showInvoiceDialog();
}
function showInvoiceDialog(){
 const scroll=panel.scrollTop;
 modal('New invoice',invoiceDialog(invoiceDraft,rows,{button,options},billing));
 panel.scrollTop=scroll;
}
function invoiceChange(el){
 const d=invoiceDraft;if(!d)return;
 const {inv,invMatter,invEntry,exp}=el.dataset;
 if(exp){
  const [i,k]=exp.split('|');d.expenses[Number(i)][k]=el.value;
  // Update the totals in place so a click on Create is not lost to a redraw.
  const box=document.querySelector('.invoice-total');
  if(box){const fees=Number(box.dataset.fees)||0,costs=d.expenses.reduce((t,e)=>t+(parseMoney(e.amount)||0),0);
   box.innerHTML=`<span>Fees ${h(money(fees,billing.currency))}</span><span>Costs ${h(money(costs,billing.currency))}</span><b>Total ${h(money(fees+costs,billing.currency))}</b>`}
  return;
 }
 if(invMatter){d.matters=el.checked?[...d.matters,invMatter]:d.matters.filter(x=>x!==invMatter)}
 else if(invEntry){d.skip=el.checked?d.skip.filter(x=>x!==invEntry):[...d.skip,invEntry]}
 else{
  d[inv]=el.value;
  if(inv==='client'){d.matters=mattersFor(rows,el.value).map(m=>m.id).filter(mid=>entries(rows).some(e=>e.data.matter===mid&&e.data.billable&&!e.data.invoice));d.skip=[];d.expenses=[]}
 }
 if(inv==='note')return;
 showInvoiceDialog();
}
function download(name,type,text){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
const safeName=s=>s.replace(/[^\p{L}\p{N} -]/gu,'_').slice(0,64);
function exportLog(format,list,title){
 const chosen=list||filterEntries(entries(rows),timeFilters);
 if(!chosen.length)return notify('No time in this view.');
 const log=logRows(chosen,rows,billing,zone());
 const m=get(timeFilters.matter);
 const name=title||'Time record'+(m?' · '+matterLabel(m):'');
 const text=()=>reportText(log,{title:name,firm:profile.firm,zone:zone(),increment:billing.increment,currency:billing.currency,from:list?'':timeFilters.from,to:list?'':timeFilters.to});
 if(format==='print')return printText(name,text());
 if(format==='docx')return downloadOffice('docx',name,text());
 if(format==='xlsx')return downloadOffice('xlsx',name,activityTable(log).map(r=>r.map(c=>String(c).replace(/[\t\n\r]+/g,' ')).join('\t')).join('\n'));
 if(storage?.preview)return notify('Open TaskForge on your computer to export.');
 if(!confirm('Download an unencrypted CSV of '+log.length+' time entries?'))return;
 download(safeName(name)+(format==='csvDetail'?' sessions':'')+'.csv','text/csv;charset=utf-8',toCsv(format==='csvDetail'?activityTable(log):summaryTable(log)));
}
function exportInvoice(r,format){
 const inv=invoiceData(r);
 const name='Invoice '+inv.number+(inv.client?' · '+inv.client:'');
 const text=invoiceText(inv,{profile});
 if(format==='print')return printText(name,text);
 if(format==='docx')return downloadOffice('docx',name,text);
 const table=invoiceTable(inv);
 if(format==='xlsx')return downloadOffice('xlsx',name,table.map(r=>r.map(c=>String(c).replace(/[\t\n\r]+/g,' ')).join('\t')).join('\n'));
 if(storage?.preview)return notify('Open TaskForge on your computer to export.');
 download(safeName(name)+'.csv','text/csv;charset=utf-8',toCsv(table));
}
async function timeForm(f){
 const v=Object.fromEntries(new FormData(f));
 const amount=()=>{const s=parseDuration(v.amount);if(!s){notify('Enter an amount such as 15m, 0:15 or 1h 5m.');return 0}return s};
 const finish=x=>{if(x&&panel.open){editing=false;panel.close();render()}};
 switch(f.id){
  case 'pageStart':case 'dockStart':
   return timeApi({action:'start',matter:v.matter||null,activity:v.activity||''},'Timer started.');
  case 'billingForm':
   if(storage?.preview)return notify('Read-only preview.');
   try{billing=await api('/api/billing',v);notify('Billing settings saved.');render()}catch(e){notify(e.message)}
   return;
  case 'matterRateForm':
   if(!v.matter)return notify('Choose a matter.');
   if(storage?.preview)return notify('Read-only preview.');
   try{billing=await api('/api/billing',{matter:v.matter,matterRate:v.matterRate});notify(v.matterRate?'Matter rate saved.':'Matter rate cleared. The default applies.');render()}catch(e){notify(e.message)}
   return;
  case 'moveForm':{
   const s=amount();if(!s)return;
   return finish(await timeApi({action:'move',entry:editing.id,seconds:s,reason:v.reason,activity:v.activity,...(v.toEntry?{toEntry:v.toEntry}:{toMatter:v.toMatter||null})},'Moved '+hms(s)+'.'));
  }
  case 'manualForm':{
   const s=amount();if(!s)return;
   return finish(await timeApi({action:'add',matter:v.matter||null,date:v.date,seconds:s,activity:v.activity,narrative:v.narrative,reason:v.reason,billable:f.elements.billable.checked},'Added '+hms(s)+'.'));
  }
  case 'entryForm':{
   const r=get(editing.id),old=entryData(r);
   const body={action:'edit',entry:r.id,version:editing.version,activity:v.activity,narrative:v.narrative,date:v.date,billable:f.elements.billable.checked,rate:v.rate};
   if((v.matter||null)!==old.matter)body.matter=v.matter||null;
   return finish(await timeApi(body,'Entry saved.'));
  }
  case 'invoiceForm':{
   const d=invoiceDraft,note=f.querySelector('[data-inv=note]');
   if(note)d.note=note.value;
   const entryIds=[...f.querySelectorAll('[data-inv-entry]')].filter(x=>x.checked).map(x=>x.dataset.invEntry);
   const made=await timeApi({action:'invoice',...(d.client&&d.client!=='none'?{client:d.client}:{}),matters:d.matters,entries:entryIds,
    expenses:d.expenses.map(e=>({date:e.date||d.issued,description:e.description,amount:e.amount,matter:e.matter||d.matters[0]})),
    rate:d.rate,issued:d.issued,from:d.from,to:d.to,note:d.note},'Draft invoice created. Review it, then export or mark it issued.');
   if(made){invoiceDraft=null;view='Invoices';showInvoice(made[0]);render()}
   return;
  }
 }
}

async function transfer(id,input){
 if(busy)return;
 const headers={Authorization:'Bearer '+token};
 const file=input?.files[0];
 if(input){
  input.value='';
  if(!storage?.path)return notify('Check storage before uploading.');
  if(!file||!confirm('Copy '+file.name+' into the unencrypted database below and retain it in backups?\n\n'+storage.path))return;
  headers['Content-Type']='application/octet-stream';
  headers['X-File-Name']=encodeURIComponent(file.name);
  id+='/'+get(id).version;
 }
 busy=true;
 try{
  const res=await fetch('/api/files/'+id,{method:file?'POST':'GET',headers,body:file,signal:AbortSignal.timeout(60000)});
  if(!res.ok)throw Error((await res.json()).error);
  if(file){
   ++seq;
   const updated=await res.json();
   index.set(updated.id,updated);
   rows=rows.map(r=>r.id===updated.id?updated:r);
   focusIds.document=updated.id;
   if(panel.open)detail(updated);
   render();
   notify('File version saved.');
  }else{
   const [doc,rev]=id.split('/');
   const a=document.createElement('a');
   a.href=URL.createObjectURL(await res.blob());
   a.download=get(doc).files.find(f=>f.revision===Number(rev)).name;
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
 }catch(e){notify(e.message)}finally{busy=false}
}
// After transfer so the read-only preview leaves it out.
async function uploadVersion(target,file){
 const res=await fetch('/api/files/'+target,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/octet-stream','X-File-Name':encodeURIComponent(file.name)},body:file,signal:AbortSignal.timeout(60000)});
 const saved=await res.json();
 if(!res.ok)throw Error(saved.error||'The file could not be saved.');
 return saved;
}
