import {only,cleanText,requireThat,object} from './validation.js';
import {readProfile} from './settings.js';
import {day} from '../web/model.js';
import {entryTag,invoiceTag,entryData,invoiceData,blankEntry,running,worked,invoiceLines,matterLabel,parseMoney,addDays,increments,normalizeInvoice,paymentMethods} from '../web/time.js';
import {randomUUID} from 'node:crypto';

// Billing settings live in the settings table under "billing.*" keys, like
// the firm profile, so schema 2 is unchanged.
const defaults={rate:'',increment:'6',currency:'USD',terms:'30',note:''};
const currencies=['USD','EUR','GBP','CAD','AUD','INR','JPY','CHF'];
export function readBilling(db){
 const out={...defaults,matterRates:{},nextNumber:1};
 for(const {key,value} of db.prepare("SELECT key,value FROM settings WHERE key LIKE 'billing.%'").all()){
  const k=key.slice(8);
  if(k.startsWith('matter.'))out.matterRates[k.slice(7)]=Number(value);
  else if(k==='nextNumber')out.nextNumber=Number(value)||1;
  else if(Object.hasOwn(defaults,k))out[k]=value;
 }
 out.rateCents=parseMoney(out.rate)||0;
 return out;
}
function put(db,key,value){
 db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run('billing.'+key,String(value));
}
export function saveBilling(workspace,input){
 only(input,[...Object.keys(defaults),'matter','matterRate']);
 const clean={};
 for(const k of Object.keys(defaults)){
  if(!(k in input))continue;
  const v=cleanText(input[k]??'',k,k==='note'?2000:40).trim();
  if(k!=='note')requireThat(!/[\x00-\x1f\x7f-\x9f]/.test(v),'Use one line for '+k);
  clean[k]=v;
 }
 if('rate' in clean)requireThat(!Number.isNaN(parseMoney(clean.rate)),'Enter the hourly rate as a number, such as 350 or 350.00');
 if('increment' in clean)requireThat(increments.some(([v])=>v===clean.increment),'Choose a billing increment from the list');
 if('currency' in clean)requireThat(currencies.includes(clean.currency),'Choose a currency from the list');
 if('terms' in clean)requireThat(/^\d{1,3}$/.test(clean.terms),'Payment terms are a number of days');
 let matter;
 if('matter' in input){
  matter=input.matter;
  requireThat(typeof matter==='string'&&workspace.db.prepare("SELECT 1 FROM records WHERE id=? AND kind='matter'").get(matter),'Choose a matter');
  const cents=parseMoney(input.matterRate);
  requireThat(!Number.isNaN(cents),'Enter the matter rate as a number, such as 350 or 350.00');
  clean.matterCents=cents;
 }
 workspace.atomic(()=>{
  for(const [k,v] of Object.entries(clean))if(k!=='matterCents')put(workspace.db,k,v);
  if(matter){
   if(clean.matterCents)put(workspace.db,'matter.'+matter,clean.matterCents);
   else workspace.db.prepare('DELETE FROM settings WHERE key=?').run('billing.matter.'+matter);
  }
 });
 return readBilling(workspace.db);
}

const text=(v,label,limit=2000,multi=false)=>{
 const s=cleanText(v??'',label,limit).trim();
 if(!multi)requireThat(!/[\x00-\x1f\x7f-\x9f\u2028\u2029]/.test(s),'Use one line for '+label);
 return s;
};
const isDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'T00:00:00Z'));
const seconds=(v,label='time')=>{
 requireThat(Number.isInteger(v)&&v!==0&&Math.abs(v)<=86400,'Enter a '+label+' between 1 second and 24 hours');
 return v;
};
const zoneOf=db=>readProfile(db).zone||Intl.DateTimeFormat().resolvedOptions().timeZone;

function loadEntry(w,id){
 const r=w.get(id);
 const data=entryData(r);
 requireThat(data&&!r.deleted,'Time entry not found',404);
 return {r,data};
}
function loadInvoice(w,id){
 const r=w.get(id);
 const data=invoiceData(r);
 requireThat(data,'Invoice not found',404);
 return {r,data};
}
function checkMatter(w,id){
 if(id===null||id===undefined||id==='')return null;
 requireThat(typeof id==='string','Choose a matter');
 const m=w.db.prepare("SELECT kind,deleted FROM records WHERE id=?").get(id);
 requireThat(m&&m.kind==='matter'&&!m.deleted,'Choose an active matter');
 return id;
}
const titleOf=data=>(data.activity||'Time entry').slice(0,200);
const links=matter=>matter?[{target:matter,role:'Related',basis:'Time entry'}]:[];
function storeEntry(w,data,r){
 const payload={data:{title:titleOf(data),description:JSON.stringify(data)},links:links(data.matter)};
 if(r)return w.write({id:r.id,version:r.version,...payload});
 return w.write({kind:'note',...payload,data:{...payload.data,category:'Note',tags:entryTag,source:'TaskForge time tracking'}});
}
const unbilled=data=>requireThat(!data.invoice,'This time is on an invoice. Discard or void that invoice first to change it.',409);
function pauseAll(w,at,except){
 const out=[];
 const ids=w.db.prepare("SELECT id FROM records WHERE kind='note' AND deleted=0 AND (' '||tags||' ') LIKE ?").all('% '+entryTag+' %');
 for(const {id} of ids){
  if(id===except)continue;
  const {r,data}=loadEntry(w,id);
  if(!running(data))continue;
  data.segments.at(-1).end=at;
  out.push(storeEntry(w,data,r));
 }
 return out;
}

// Every timer change is one transaction. Deltas (start, pause, adjust, move)
// apply to the current row under the write lock, so a second open tab cannot
// lose time. Edits that replace fields check the version the user saw.
export function timeAction(w,input){
 requireThat(object(input)&&typeof input.action==='string','Unknown time action');
 return w.atomic(()=>{
  const at=new Date().toISOString();
  const today=day(zoneOf(w.db));
  const changed=[];
  switch(input.action){
   case 'start':{
    only(input,['action','entry','matter','activity','narrative']);
    if(input.entry){
     const {r,data}=loadEntry(w,input.entry);
     unbilled(data);
     changed.push(...pauseAll(w,at,r.id));
     if(!running(data)){data.segments.push({start:at,end:null});changed.push(storeEntry(w,data,r))}
     else changed.push(r);
    }else{
     const data=blankEntry({matter:checkMatter(w,input.matter),activity:text(input.activity,'activity',200),narrative:text(input.narrative,'description',4000,true),date:today});
     changed.push(...pauseAll(w,at));
     data.segments.push({start:at,end:null});
     changed.push(storeEntry(w,data));
    }
    break;
   }
   case 'pause':{
    only(input,['action','entry']);
    const {r,data}=loadEntry(w,input.entry);
    if(running(data)){data.segments.at(-1).end=at;changed.push(storeEntry(w,data,r))}
    else changed.push(r);
    break;
   }
   case 'adjust':{
    only(input,['action','entry','seconds','reason']);
    const {r,data}=loadEntry(w,input.entry);
    unbilled(data);
    const s=seconds(input.seconds,'change');
    requireThat(worked(data)+s>=0,'That would take this entry below zero. It has '+worked(data)+' seconds.');
    data.adjustments.push({at,seconds:s,reason:text(input.reason,'reason',500)});
    changed.push(storeEntry(w,data,r));
    break;
   }
   case 'move':{
    only(input,['action','entry','seconds','reason','toEntry','toMatter','activity']);
    const {r,data}=loadEntry(w,input.entry);
    unbilled(data);
    const s=seconds(input.seconds,'amount to move');
    requireThat(s>0,'Enter how much time to move');
    requireThat(worked(data)>=s,'This entry has less time than that to move.');
    const reason=text(input.reason,'reason',500);
    let target;
    if(input.toEntry){
     requireThat(input.toEntry!==r.id,'Choose a different entry');
     target=loadEntry(w,input.toEntry);
     unbilled(target.data);
    }else{
     const matter=checkMatter(w,input.toMatter);
     const fresh=blankEntry({matter,activity:text(input.activity,'activity',200)||data.activity,date:data.date});
     target={r:storeEntry(w,fresh),data:fresh};
    }
    data.adjustments.push({at,seconds:-s,reason,to:target.r.id});
    target.data.adjustments.push({at,seconds:s,reason,from:r.id});
    changed.push(storeEntry(w,data,r),storeEntry(w,target.data,w.get(target.r.id)));
    break;
   }
   case 'add':{
    only(input,['action','matter','date','seconds','activity','narrative','billable','reason']);
    requireThat(isDate(input.date),'Enter the date the work was done');
    const s=seconds(input.seconds,'duration');
    requireThat(s>0,'Enter how long the work took');
    const data=blankEntry({matter:checkMatter(w,input.matter),activity:text(input.activity,'activity',200),narrative:text(input.narrative,'description',4000,true),date:input.date,billable:input.billable!==false});
    data.adjustments.push({at,seconds:s,reason:text(input.reason,'reason',500)||'Entered manually'});
    changed.push(storeEntry(w,data));
    break;
   }
   case 'edit':{
    only(input,['action','entry','version','matter','activity','narrative','date','billable','rate']);
    const {r,data}=loadEntry(w,input.entry);
    requireThat(input.version===r.version,'This entry changed. Reload before editing.',409);
    unbilled(data);
    if('matter' in input)data.matter=checkMatter(w,input.matter);
    if('activity' in input)data.activity=text(input.activity,'activity',200);
    if('narrative' in input)data.narrative=text(input.narrative,'description',4000,true);
    if('date' in input){requireThat(isDate(input.date),'Enter a valid date');data.date=input.date}
    if('billable' in input){requireThat(typeof input.billable==='boolean','Invalid billable flag');data.billable=input.billable}
    if('rate' in input){const c=parseMoney(input.rate);requireThat(!Number.isNaN(c),'Enter the rate as a number, such as 350.00');data.rateCents=c}
    changed.push(storeEntry(w,data,r));
    break;
   }
   case 'discard':{
    only(input,['action','entry','version']);
    const {r,data}=loadEntry(w,input.entry);
    unbilled(data);
    requireThat(!running(data),'Pause the timer first');
    changed.push(w.write({id:r.id,version:input.version,action:'archive'}));
    break;
   }
   case 'invoice':{
    // One invoice goes to one client and can cover several of its matters.
    // Lines are frozen copies of the time; costs are entered on the invoice.
    only(input,['action','matter','matters','client','entries','expenses','rate','issued','from','to','note']);
    const ids=input.matters??(input.matter?[input.matter]:[]);
    requireThat(Array.isArray(ids)&&ids.length>0&&ids.length<=50&&new Set(ids).size===ids.length,'Choose the matter or matters to bill');
    const matters=ids.map(id=>w.get(checkMatter(w,id)));
    const clientsOf=m=>m.links.filter(l=>l.role==='Client').map(l=>l.target);
    let clientId=input.client||null;
    if(clientId){
     requireThat(typeof clientId==='string','Choose the client');
     const party=w.get(clientId);
     requireThat(['organization','person'].includes(party.kind),'Choose the client');
     for(const m of matters)requireThat(clientsOf(m).includes(clientId),matterLabel(m)+' is not linked to '+party.title+' as its client');
    }else{
     const shared=[...new Set(matters.flatMap(clientsOf))];
     requireThat(shared.length<=1,'These matters have different clients. An invoice goes to one client.');
     requireThat(!shared.length||matters.every(m=>clientsOf(m).includes(shared[0])),'Some of these matters have no client linked. Bill them separately or link the client first.');
     clientId=shared[0]||null;
    }
    const entryIds=input.entries??[];
    requireThat(Array.isArray(entryIds)&&entryIds.length<=1000&&new Set(entryIds).size===entryIds.length,'Choose the time entries to bill');
    const costs=input.expenses??[];
    requireThat(Array.isArray(costs)&&costs.length<=100,'Too many cost lines');
    requireThat(entryIds.length+costs.length>0,'Choose some time or add a cost to bill');
    const billing=readBilling(w.db);
    const fallback=parseMoney(input.rate);
    requireThat(!Number.isNaN(fallback),'Enter the rate as a number, such as 350.00');
    const issued=input.issued||today;
    requireThat(isDate(issued),'Enter the invoice date');
    for(const k of ['from','to'])requireThat(!input[k]||isDate(input[k]),'Enter a valid service date');
    const list=entryIds.map(id=>loadEntry(w,id));
    for(const {data} of list){
     requireThat(ids.includes(data.matter),'Every time entry must belong to one of the chosen matters');
     requireThat(data.billable,'Non-billable time cannot go on an invoice');
     unbilled(data);
     requireThat(!running(data),'Pause running timers before billing them');
    }
    const labels=Object.fromEntries(matters.map(m=>[m.id,matterLabel(m)]));
    const lines=invoiceLines(list,billing,Date.now(),fallback||0).map(l=>({...l,matterLabel:labels[l.matter]}));
    requireThat(lines.every(l=>l.rateCents>0),'Some time has no hourly rate. Enter a rate for it on the invoice, or set one in Billing settings.');
    const expenses=costs.map(c=>{
     only(c,['date','description','amount','matter']);
     const description=text(c.description,'cost description',300);
     requireThat(description,'Describe each cost, such as "USPTO filing fee"');
     const date=c.date||issued;
     requireThat(isDate(date),'Enter a valid date for each cost');
     const amountCents=parseMoney(c.amount);
     requireThat(amountCents>0,'Enter an amount for '+description);
     const matter=c.matter||ids[0];
     requireThat(ids.includes(matter),'Each cost must belong to one of the chosen matters');
     return {date,description,amountCents,matter,matterLabel:labels[matter]};
    });
    const feesCents=lines.reduce((s,l)=>s+l.amountCents,0),expensesCents=expenses.reduce((s,e)=>s+e.amountCents,0);
    const dates=[...lines.map(l=>l.date),...expenses.map(e=>e.date)].sort();
    const number=String(issued.slice(0,4))+'-'+String(billing.nextNumber).padStart(4,'0');
    const client=clientId?w.get(clientId).title:'';
    const matterLabelText=matters.map(m=>labels[m.id]).join('; ');
    const data={type:'invoice',v:2,number,matter:ids[0],matters:matters.map(m=>({id:m.id,label:labels[m.id]})),matterLabel:matterLabelText,
     client,clientId,issued,due:addDays(issued,Number(billing.terms||0)),from:input.from||dates[0],to:input.to||dates.at(-1),
     status:'Draft',currency:billing.currency,increment:Number(billing.increment),lines,expenses,feesCents,expensesCents,
     totalCents:feesCents+expensesCents,note:text(input.note??billing.note,'invoice note',2000,true)};
    const inv=w.write({kind:'note',data:{title:('Invoice '+number+' · '+(client||matterLabelText)).slice(0,200),category:'Note',tags:invoiceTag,source:'TaskForge billing',description:JSON.stringify(data)},
     links:[...ids.map(id=>({target:id,role:'Related',basis:'Invoice'})),...(clientId?[{target:clientId,role:'Client',basis:'Bill to'}]:[])]});
    put(w.db,'nextNumber',billing.nextNumber+1);
    for(const e of list){e.data.invoice=inv.id;changed.push(storeEntry(w,e.data,e.r))}
    changed.unshift(inv);
    break;
   }
   case 'invoiceStatus':{
    only(input,['action','invoice','version','status']);
    const {r,data}=loadInvoice(w,input.invoice);
    requireThat(input.version===r.version,'This invoice changed. Reload first.',409);
    requireThat(!r.deleted,'This invoice was discarded');
    const next=input.status;
    const allowed={Draft:['Issued','Discard'],Issued:['Void']}[data.status]||[];
    requireThat(allowed.includes(next),'Cannot change a '+data.status.toLowerCase()+' invoice to '+String(next).toLowerCase());
    requireThat(next!=='Void'||!(data.payments||[]).length,'This invoice has payments recorded. Remove them before voiding it.');
    // Discarding a draft or voiding a sent invoice releases its time for rebilling.
    if(next==='Discard'||next==='Void'){
     for(const line of data.lines){
      let e;try{e=loadEntry(w,line.entry)}catch{continue}
      if(e.data.invoice===r.id){e.data.invoice=null;changed.push(storeEntry(w,e.data,e.r))}
     }
    }
    if(next==='Discard')changed.unshift(w.write({id:r.id,version:r.version,action:'archive'}));
    else{
     data.status=next;
     if(next==='Issued')data.sentAt=at;else data.voidedAt=at;
     changed.unshift(w.write({id:r.id,version:r.version,data:{description:JSON.stringify(data)}}));
    }
    break;
   }
   // Payments received against an issued invoice. Paying the full balance
   // marks it Paid; removing a payment puts it back to Issued.
   case 'payment':{
    only(input,['action','invoice','version','date','amount','method','reference']);
    const {r,data}=loadInvoice(w,input.invoice);
    requireThat(input.version===r.version,'This invoice changed. Reload first.',409);
    requireThat(!r.deleted&&data.status==='Issued','Record payments on issued invoices only');
    requireThat(isDate(input.date),'Enter the date the payment was received');
    const cents=parseMoney(input.amount);
    requireThat(Number.isInteger(cents)&&cents>0,'Enter the amount received, such as 1250.00');
    const balance=normalizeInvoice(data).balanceCents;
    requireThat(cents<=balance,'That is more than the balance due. Record the overpayment as a note instead.');
    requireThat(paymentMethods.includes(input.method??'Other'),'Choose how it was paid');
    data.payments=[...(data.payments||[]),{id:randomUUID(),date:input.date,amountCents:cents,method:input.method??'Other',reference:text(input.reference,'reference',200),at}];
    if(cents===balance){data.status='Paid';data.paidAt=at}
    changed.unshift(w.write({id:r.id,version:r.version,data:{description:JSON.stringify(data)}}));
    break;
   }
   case 'removePayment':{
    only(input,['action','invoice','version','payment']);
    const {r,data}=loadInvoice(w,input.invoice);
    requireThat(input.version===r.version,'This invoice changed. Reload first.',409);
    const payments=data.payments||[];
    requireThat(payments.some(p=>p.id===input.payment),'Payment not found',404);
    data.payments=payments.filter(p=>p.id!==input.payment);
    if(data.status==='Paid'){data.status='Issued';delete data.paidAt}
    changed.unshift(w.write({id:r.id,version:r.version,data:{description:JSON.stringify(data)}}));
    break;
   }
   default:requireThat(false,'Unknown time action');
  }
  return {records:changed};
 });
}
