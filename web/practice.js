import {escapeHtml as h,select,byDate,late,related,active,byChange} from './views.js';
import {types,day} from './model.js';
import {docketGaps} from './gaps.js';
const paths={
 Guide:'M12 5Q8 2 2 4v15q6-2 10 1 4-3 10-1V4q-6-2-10 1v15',
 Studio:'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',
 note:'M5 3h14v18H5zM3 7h4M3 12h4M3 17h4M10 8h6M10 12h5',
 Lookup:'M2 12h20M12 2a10 10 0 1 0 .01 0M12 2q-8 10 0 20 8-10 0-20',
 Storage:'M3 6a9 3 0 1 0 18 0 9 3 0 1 0-18 0v12a9 3 0 0 0 18 0V6M3 12a9 3 0 0 0 18 0',
 Home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 Families:'M9 2h6v6H9z M2 16h6v6H2z M16 16h6v6h-6z M12 8v4M5 16v-4h14v4',
 Title:'M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
 fto:'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15l7 7',
 agreement:'M5 2h10l5 5v15H5z M14 2v6h6M9 13h7M9 17h4',
 document:'M2 6h8l2 3h10v12H2z M5 3h7l2 3h6',
 Calendar:'M3 5h18v16H3z M7 2v6M17 2v6M3 11h18',
 task:'M21 12v9H3V3h13 M8 10l4 4L22 3',
 deadline:'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M12 7v5l4 2',
 Assets:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
 Time:'M12 4a9 9 0 1 0 .01 0M12 8v5l3 2M10 1h4'
};
export function icon(k){
 return `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]||'M5 7h14M5 12h14M5 17h9'}"/></svg>`;
}
export const spaces={Families:'patent',Title:'Assets',document:'document',fto:'fto',agreement:'agreement'};
const line=(...parts)=>parts.filter(Boolean).map(h).join(' · ');
const empty=msg=>`<p class="empty">${h(msg)}</p>`;
const targets=(r,role)=>r.links.filter(l=>l.role===role).map(l=>l.target);
const dateOrder=(a,b)=>(a.date||'~').localeCompare(b.date||'~');
const watch=['Claims priority to','Continuation of','CIP of','Divisional of','National phase of','Foreign counterpart'];
export function family(rows,focus){
 const nodes=select(rows,'patent'),ids=new Set([focus.id]);
 const edges=nodes.flatMap(n=>n.links.filter(l=>watch.includes(l.role)&&nodes.some(p=>p.id===l.target)).map(l=>({...l,from:n.id})));
 let size;
 do{
  size=ids.size;
  for(const e of edges)if(ids.has(e.from)||ids.has(e.target)){ids.add(e.from);ids.add(e.target)}
 }while(size!==ids.size);
 return {nodes:nodes.filter(p=>ids.has(p.id)),edges:edges.filter(e=>ids.has(e.from))};
}
export function versions(r,{button}){
 return `<h2>File versions</h2>${r.deleted?'':`<label class="drop">Add version · PDF, TXT, JPEG or PNG up to 16 MiB
 <input type="file" data-upload="${h(r.id)}" accept=".pdf,.txt,.jpg,.jpeg,.png"></label><p>Choosing a file prompts for confirmation. Copies remain in local history and backups.</p>`}
 ${r.files.map(f=>`<div class="item"><div><b>v${f.revision} &nbsp; ${h(f.name)}</b><p>${line(f.size+' bytes',f.added)}</p>
 <details><summary>SHA-256</summary><code>${h(f.digest)}</code></details></div>${button('download','Download',r.id+'/'+f.revision)}${/\.(pdf|png|jpe?g)$/i.test(f.name)?button('readFile','Read the text',r.id+'/'+f.revision):''}</div>`).join('')||empty('Reference only · no stored versions')}`;
}
export function overview(rows,{button,link,badge}){
 const go=(key,label)=>button('go',label+' →',key,'link');
 const dates=select(rows,'Calendar').sort(byDate);
 const work=select(rows,'Open').sort(byDate);
 const missing=docketGaps(rows,{today:day()}).length;
 const stats=[['Late','Overdue','deadline'],['Gaps','Missing deadlines','deadline'],['Review','Needs verification','Calendar'],['Open','Open tasks','task'],['Assets','IP assets','Assets']];
 const metrics=stats.map(([k,label,i])=>`<button data-act="go" data-id="${k}"><span>${icon(i)}${label}</span><strong>${k==='Gaps'?missing:select(rows,k).length}<small>↗</small></strong></button>`).join('');
 const block=(name,key,list)=>`<section class="card"><div class="row spread"><h2>${name}</h2>${go(key,'View all')}</div>${list.join('')||empty('Nothing pending')}</section>`;
 return `<div class="metrics">${metrics}</div><div class="brief"><div>
 ${block('Docket watch','deadline',dates.slice(0,3).map(d=>`<div class="item">
 <time class="tile ${late(d)?'warn':''}">${new Date(d.due+'T12:00:00Z').toLocaleString('en-US',{month:'short',timeZone:'UTC'})}<b>${d.due.slice(-2)}</b></time>
 <div class="grow">${link(d)}<p>${line(d.due,d.zone,d.responsible)}</p></div>${badge(late(d)?'Overdue':d.verification,late(d)||d.verification!=='Verified')}</div>`))}
 <p>Manual dates · check the source. Turn on morning reminders in Firm settings.</p>
 ${block('Next actions','Open',work.slice(0,3).map(t=>`<div class="item"><div class="grow">${link(t)}<p>${line(t.state,t.due||'No date',t.priority&&t.priority+' priority')}</p></div>${button('toggle','Done',t.id)}</div>`))}
 <div>${go('TaskLate','Overdue tasks ('+select(rows,'TaskLate').length+')')}</div>
 </div><div><section class="card launch"><h2>Get started</h2>
 ${[['Cases','Open a matter','See related work and add a note'],['Templates','Start a draft','Choose a template or response outline'],['Lookup','Check a reference','Try a sample before going online']].map(([k,t,s])=>`<button data-act="go" data-id="${k}"><i>${icon(k==='Cases'?'document':k==='Templates'?'Studio':k)}</i><span>${t}<small>${s}</small></span>›</button>`).join('')}</section>
 <details class="card"><summary>Recently changed</summary>${rows.filter(active).sort(byChange).slice(0,4).map(r=>`<div class="item"><div>${link(r)}<p>${types[r.kind][0]} · ${h(r.modified.slice(0,10))}</p></div></div>`).join('')}</details></div></div>`;
}
export function practice(key,all,selected,{button,link,badge,options,location=''}){
 const rows=all.filter(active),list=select(rows,spaces[key]);
 const get=id=>all.find(r=>r.id===id);
 const children=(item,role)=>rows.filter(x=>targets(x,role).includes(item.id));
 const score=x=>key==='Title'?children(x,'Affected asset').length:key==='Families'?x.links.filter(l=>watch.includes(l.role)).length+(x.form==='Nonprovisional'?0.1:0):x.files?.length||0;
 list.sort((a,b)=>score(b)-score(a)||byChange(a,b));
 const r=list.find(n=>n.id===selected)||list[0];
 const add=(kind,text,item,role='Related')=>button('compose','＋ '+text,[kind,item?.id,role].join('|'));
 if(!r)return (key==='document'?location:'')+empty('Create a record to begin.')+add(key==='Title'?'patent':spaces[key],'New record');
 const refs=(item,role)=>targets(item,role).map(id=>link(get(id))).join(', ');
 const connected=item=>rows.filter(x=>related(item,x));
 const evidence=item=>connected(item).filter(d=>d.kind==='document'&&(targets(item,'Evidence').includes(d.id)||targets(d,'Supports').includes(item.id))).map(link).join(' • ')||badge('No linked evidence',true);
 const next=item=>connected(item).filter(x=>['task','deadline'].includes(x.kind)).sort(byDate).map(x=>`<div>${link(x)} · ${line(x.due,x.state)}</div>`).join('');
 const card=html=>`<section class="card">${html}</section>`;
 const bar=(a,b)=>`<div class="row spread">${a}${b}</div>`;
 const out=`<div class="row picker"><select id="focus" aria-label="Select record">${options(list.map(x=>[x.id,[x.title,x.application||x.release||x.reference,x.id.slice(0,8)].filter(Boolean).join(' · ')]),r.id)}</select>${button('show','Details',r.id)}${button('edit','Edit',r.id)}</div>`;
 if(key==='document')return out+location+'<div class="brief">'+card(line(r.reference,r.dated,r.sensitivity)+'<h2>'+h(r.title)+'</h2>'+versions(r,{button}))+card('<h2>Linked records</h2>'+ (connected(r).map(x=>bar(link(x),badge(types[x.kind][0]))).join('')||empty('Edit to connect this document.')) )+'</div>';
 if(key==='Families'){
  const {nodes,edges}=family(rows,r);
  const node=x=>button('center',[x.jurisdiction,x.application,x.title].filter(Boolean).join(' · '),x.id,'node'+(x===r?' chosen':''));
  const events=nodes.flatMap(p=>[
   ...['filed','published','granted','priorityDate'].filter(f=>p[f]).map(f=>({date:p[f],item:p,label:f==='priorityDate'?'Priority':f})),
   ...children(p,'Prosecution').map(x=>({date:x.eventDate,item:x,label:p.application||p.title}))
  ]).sort(dateOrder);
  return out+card(bar('<h2>Priority network · '+nodes.length+' filings</h2>',add('event','Prosecution event',r,'Prosecution'))+
   '<p>Select a filing to change focus. Only explicit relationships connect filings.</p><div class="network">'+
   (edges.map(e=>`<div class="bridge">${node(get(e.from))}<span>${h(e.role)} →<small>${h(e.basis)}</small></span>${node(get(e.target))}</div>`).join('')||node(r))+'</div>')+
   card('<h2>Family timeline</h2>'+(events.map(x=>`<div class="item step"><time>${h(x.date)}</time>${badge(x.label)}${link(x.item)}</div>`).join('')||empty('No dates recorded')));
 }
 if(key==='Title'){
  const chain=children(r,'Affected asset').filter(x=>x.kind==='assignment').map(x=>({x,date:x.effective||x.executed||x.recorded})).sort(dateOrder);
  let previous;
  return out+bar('<h2>Transfer history</h2>',add('assignment','Transfer',r,'Affected asset'))+
  '<p>Ordered by effective, fallback execution or recordation date. Check continuity and scope manually. No ownership determination.</p>'+
  (chain.map(({x,date})=>{
   const gap=previous&&!targets(x,'Assignor').some(id=>previous.includes(id));
   if(date&&['Executed','Submitted','Recorded'].includes(x.status))previous=targets(x,'Assignee');
   return card(bar(link(x),badge(x.status,x.status!=='Recorded'))+`<h2>${refs(x,'Assignor')||'Missing assignor'} → ${refs(x,'Assignee')||'Missing assignee'}</h2>
   ${gap?badge('Check party continuity',true):''}<p>Effective ${h(x.effective||'—')} · Executed ${h(x.executed||'—')} · Recorded ${line(x.recorded||'—',x.recordation)}</p>
   ${line(x.interest,x.links.find(l=>l.target===r.id&&l.role==='Affected asset').basis)}<p>${h(x.outstanding)}</p>${evidence(x)}${next(x)}`);
  }).join('')||empty('No linked transfers.'));
 }
 if(key==='fto'){
  const screens=children(r,'Under review');
  return out+card(bar('<h2>'+line(r.product,r.release,r.territory)+'</h2>',badge(r.status))+'<p>'+line(r.scope,r.strategy,r.asOf)+'</p>'+next(r))+
   bar('<h2>Patent screening · '+screens.length+'</h2>',add('screening','Screen patent',r,'Under review'))+
   '<p>Analyst observations only. Check patent status, scope and evidence independently.</p>'+screens.map(s=>{
   const elements=children(s,'Claim chart').sort((a,b)=>(a.claim+' '+a.position).localeCompare(b.claim+' '+b.position,undefined,{numeric:true}));
   const grid=elements.length?`<div class="scroll"><table><thead><tr><th>Claim / element</th><th>Product feature</th><th>Evidence</th><th>Assessment</th></tr></thead><tbody>${elements.map(e=>`<tr><td>${link(e)}<br>${line(e.claim,e.position,e.language)}</td><td>${h(e.feature)}</td><td>${evidence(e)}<br>${h(e.pinpoint)}</td><td>${badge(e.status,e.status==='Uncertain')}<br>${h(e.assessment)}</td></tr>`).join('')}</tbody></table></div>`:'';
   return card(bar('<h2>'+refs(s,'Screened patent')+'</h2>',badge(s.status))+link(s)+' · Claims '+line(s.claims,s.reason,s.asOf)+grid+
   bar(add('element','Claim element',s,'Claim chart'),add('task','Follow up',s,'Follow-up'))+next(s));
  }).join('');
 }
 const duties=children(r,'Agreement');
 return out+card(bar('<h2>'+line(r.category,r.territory,r.exclusivity)+'</h2>',badge(r.status))+
 '<p>'+line(r.effective||'No start',r.expires||'No end recorded')+'</p>'+
 ['Licensor','Licensee','Counterparty','Licensed asset'].map(k=>refs(r,k)?`<div>${k} &nbsp; ${refs(r,k)}</div>`:'').join('')+
 '<p>'+line(r.scope,r.terms)+'</p>'+evidence(r))+bar('<h2>Obligations · '+duties.length+'</h2>',add('obligation','Obligation',r,'Agreement'))+
 '<p>Create each date manually. No automatic recurrence or payment processing.</p>'+duties.map(d=>card(bar(link(d),badge(d.state))+
 '<p>Clause '+line(d.clause,d.category,d.amount,d.frequency,d.responsible,d.evidence)+'</p>'+next(d)+
 bar(button('edit','Update',d.id),add('deadline','Deadline',d)+add('task','Task',d,'Follow-up')))).join('');
}
