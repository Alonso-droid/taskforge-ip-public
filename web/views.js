import {gaps,needsVerification} from './calendar.js';
import {deadline} from '../legacy/src/dates.js';
import {day,types,assets} from './model.js';
import {isTime} from './time.js';
export const groups={
 'Workspace':{Home:'Overview',Cases:'Matter desk',Templates:'My templates',Guide:'Start here',task:'Tasks',deadline:'Docket',Calendar:'Calendar'},
 'Desk':{Studio:'Blank documents',Forms:'Letters & forms',note:'Notebook',Lookup:'Research',Storage:'Storage & backups'},
 'IP tools':{Families:'Patent families',Title:'Chain of title',fto:'FTO reviews',agreement:'Licensing',document:'Documents'},
 'Queues':{Gaps:'Missing deadlines',Watch:'New at the USPTO',Inbox:'Inbox',Review:'Unverified',Exceptions:'Source review',Recent:'Recently opened'},
 'Practice':{matter:'All matters',project:'Projects',assignment:'Assignments',organization:'Clients',person:'Contacts'},
 'IP registry':{Assets:'All IP assets',patent:'Patents',trademark:'Trademarks',asset:'Other IP'},
 'Knowledge':{question:'Questions',event:'Events',obligation:'Obligations',screening:'Screenings',element:'Claim elements',Archive:'Archived'}
};
export const labels=Object.assign({Time:'Timers & log',Invoices:'Invoices',Settings:'Firm settings',Appearance:'Appearance',Import:'Import spreadsheet',NotesList:'All notes & drafts',Search:'Search results',Late:'Overdue deadlines',Open:'Open tasks',TaskLate:'Overdue tasks'},...Object.values(groups));
export const active=r=>!r.deleted;
export const open=r=>r.kind==='task'&&r.state!=='Done';
export const docket=r=>r.kind==='deadline'&&r.state==='Open';
export const taskLate=r=>open(r)&&r.due&&deadline(r.due)<Date.now();
export const late=r=>docket(r)&&r.due<day(r.zone);
export function related(a,b){
 return a.links.some(l=>l.target===b.id)||b.links.some(l=>l.target===a.id);
}
export function select(rows,key,recent=[]){
 const list=rows.filter(active);
 switch(key){
  case 'NotesList':case 'note':return list.filter(r=>r.kind==='note'&&!isTime(r));
  case 'Home':return list;
  case 'Archive':return rows.filter(r=>r.deleted);
  case 'Inbox':{
   const linked=new Set(),ids=new Set(list.map(r=>r.id));
   for(const r of list)for(const l of r.links)if(ids.has(l.target)){linked.add(r.id);linked.add(l.target)}
   return list.filter(r=>open(r)&&!linked.has(r.id));
  }
  case 'Open':return list.filter(open);
  case 'TaskLate':return list.filter(taskLate);
  case 'Late':return list.filter(late);
  case 'Calendar':return list.filter(docket);
  case 'Exceptions':return list.filter(r=>docket(r)&&gaps(r).length>0);
  case 'Review':return list.filter(r=>docket(r)&&needsVerification(r));
  case 'Assets':return list.filter(r=>assets.includes(r.kind));
  case 'Recent':return recent.map(id=>list.find(r=>r.id===id)).filter(Boolean);
  default:return list.filter(r=>r.kind===key);
 }
}
const normalize=v=>v.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
export function matches(r,term){
 const words=[...(r.files||[]).flatMap(f=>[f.name,f.digest]),types[r.kind][0],...Object.values(r).filter(v=>typeof v==='string'),...r.links.flatMap(l=>[l.role,l.basis])];
 const q=normalize(term);
 return words.some(s=>q?normalize(s).includes(q):s.includes(term));
}
export function inWindow(r,n){
 if(!docket(r))return false;
 const delta=(Date.parse(r.due)-Date.parse(day(r.zone)))/86400000;
 return delta>=0&&delta<Number(n);
}
export const byDate=(a,b)=>a.kind==='task'&&b.kind==='task'&&a.due&&b.due
 ?deadline(a.due)-deadline(b.due):(a.due||'~').localeCompare(b.due||'~');
export const byChange=(a,b)=>b.modified.localeCompare(a.modified);
export const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
