// Calendar arithmetic uses UTC only as a Gregorian day counter. A recorded
// day is never shifted into the browser's time zone.
import {day} from './model.js';
export function gaps(r){
 return [['source','Source'],['basis','Basis'],['responsible','Responsible person'],['jurisdiction','Jurisdiction']]
  .filter(([key])=>!r[key]?.trim()).map(([,label])=>label);
}
export function needsVerification(r){
 return r.verification!=='Verified'||!r.source?.trim()||!r.basis?.trim()||!r.reviewer?.trim()||!r.verifiedAt;
}
export function shiftMonth(month,step){
 const date=new Date(month+'-01T00:00:00Z');
 date.setUTCMonth(date.getUTCMonth()+step);
 if(date.getUTCFullYear()<1||date.getUTCFullYear()>9999)return month;
 return date.toISOString().slice(0,7);
}
export function monthDays(month){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw Error('Invalid month');
 const first=new Date(month+'-01T00:00:00Z');
 const offset=(first.getUTCDay()+6)%7;
 const last=new Date(first);
 last.setUTCMonth(last.getUTCMonth()+1,0);
 const count=last.getUTCDate();
 return Array.from({length:Math.ceil((count+offset)/7)*7},(_,i)=>{
  const n=i-offset+1;
  return n<1||n>count?null:month+'-'+String(n).padStart(2,'0');
 });
}
export function calendar(month,records,{button,h,late}){
 const title=new Date(month+'-01T00:00:00Z').toLocaleDateString('en',{month:'long',year:'numeric',timeZone:'UTC'});
 const items=records.filter(r=>r.due.startsWith(month+'-'));
 const today=day();
 const cells=monthDays(month).map((date,i)=>{
  if(!date)return '<div class="blank"></div>';
  const list=items.filter(r=>r.due===date);
  return `<section class="cell ${date===today?'today':''}" aria-label="${date}">
   <div class="row spread"><time datetime="${date}"><span>${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i%7]} </span>${Number(date.slice(-2))}</time>
   <button data-act="newDate" data-id="${date}" aria-label="Add deadline on ${date}">+</button></div>
   ${list.map(r=>`<button class="entry ${needsVerification(r)?'':'checked'}" data-act="show" data-id="${h(r.id)}">
   ${h(r.title)}<small>${late(r)?'Overdue · ':''}${needsVerification(r)?'Review needed':'Verified'}<br>${h(r.zone)}</small></button>`).join('')}</section>`;
 }).join('');
 return `<div class="row spread month"><div class="row">${button('month','Previous','-1')}${button('month','Today','0')}${button('month','Next','1')}</div>
 <h2>${title}</h2><input aria-label="Jump to month" id="month" type="month" min="0001-01" max="9999-12" value="${month}"></div>
 <p>${items.length} open deadlines this month · Dates stay in their recorded zones. Today highlights your local day.</p>
 <div class="monthGrid">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>'<b>'+d+'</b>').join('')}${cells}</div>
 ${items.length?'':'<p>No matching dates this month. Check the full docket for dates outside this view.</p>'}`;
}
// Quote all cells and neutralize leading spreadsheet operators, even after
// whitespace or control characters. Export is a report, never a backup.
export function csv(rows){
 const columns=['id','title','category','due','zone','jurisdiction','responsible','verification','state','source','basis','reviewer','verifiedAt','evidence','missing','reviewNeeded'];
 function cell(value){
  let text=String(value??'');
  if(/^[\s\u0000-\u001f]*[=+@-]|^[\r\n\t]/u.test(text))text="'"+text;
  return '"'+text.replaceAll('"','""')+'"';
 }
 return '\uFEFF'+[columns,...rows.map(r=>columns.map(k=>k==='missing'?gaps(r).join(' / '):k==='reviewNeeded'?(needsVerification(r)?'Yes':'No'):r[k]))].map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
}

// A docket report for Word: overdue dates first, then one section per week
// (weeks start on Monday). Each line carries the date, title, matter,
// responsible person and whether the date has been verified.
// The text uses the drafting studio's memo syntax (# headings, - bullets).
export function docketReport(rows,{today,heading='Docket report',filters='',matterOf=()=>''}={}){
 const open=rows.filter(r=>r.kind==='deadline'&&r.state==='Open').sort((a,b)=>a.due.localeCompare(b.due)||a.title.localeCompare(b.title));
 const monday=d=>{const t=new Date(d.slice(0,10)+'T00:00:00Z');t.setUTCDate(t.getUTCDate()-((t.getUTCDay()+6)%7));return t.toISOString().slice(0,10)};
 const label=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
 const line=r=>'- '+[r.due.slice(0,10)+(r.zone&&r.zone!=='UTC'?' ('+r.zone+')':''),r.title,matterOf(r),r.responsible,needsVerification(r)?'**Unverified**':'Verified by '+r.reviewer].filter(Boolean).join(' · ');
 const out=['# '+heading,'','As of '+label(today)+(filters?' · '+filters:'')+' · '+open.length+(open.length===1?' open date':' open dates'),''];
 const overdue=open.filter(r=>r.due.slice(0,10)<today);
 if(overdue.length)out.push('## Overdue','',...overdue.map(line),'');
 const weeks=new Map();
 for(const r of open.filter(r=>r.due.slice(0,10)>=today)){const w=monday(r.due);if(!weeks.has(w))weeks.set(w,[]);weeks.get(w).push(r)}
 for(const [w,list] of weeks)out.push('## Week of '+label(w),'',...list.map(line),'');
 if(!open.length)out.push('No open dates match these filters.','');
 out.push('Dates marked Unverified have not been checked against their source. Check every date against the office record before relying on it.');
 return out.join('\n');
}
