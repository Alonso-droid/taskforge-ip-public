import {escapeHtml as h,select,related,byDate} from './views.js';
import {types} from './model.js';
import {icon} from './practice.js';
import {forms} from './forms.js';
import {isTime} from './time.js';

const areas=[
 ['Home','Today',['Home','task','deadline','Calendar','Inbox','Review','Exceptions','Late','Open','TaskLate']],
 ['Cases','Matters',['Cases','matter','project','organization','person']],
 ['Assets','Portfolio',['Assets','Families','Title','agreement','patent','trademark','asset','assignment','event','obligation']],
 ['Lookup','Research',['Lookup','fto','question','screening','element']],
 ['Studio','Workspace',['Studio','Forms','Templates','note','document','Recent','Archive','NotesList']],
 ['Time','Time & billing',['Time','Invoices']]
];
const help={
 Home:'Start with overdue dates. Verify the source before acting, then choose a task below.',
 Cases:'Choose a matter to see directly linked work. Create a linked item here to keep its context.',
 Assets:'Select a right for details or explore family links, title history and licensing above.',
 Lookup:'Search public sources or use FTO reviews to compare claims with a product.',
 Studio:'Choose Templates for a guided draft, or start with a blank format. Save before leaving.',
 Time:'Start a timer for a matter. The running timer stays in the top bar on every page: open Timers to add or subtract time or move it to another matter.',
 Invoices:'Pick a client, tick the matters and time to bill, add costs, then review and export the draft. Mark it issued when you send it.',
 Forms:'Pick a template: letters, agreements, notices and intake. Choose the matter and the known details fill in. Every suggested date is saved as Unverified until you check it.',
 Templates:'Pick a starting point. You can turn a customized draft into a reusable template under Advanced.',
 Calendar:'Choose + on a day to enter a deadline. Export a copy only after checking the date and zone.',
 deadline:'Record a source, date and reviewer. Finishing a task leaves the deadline open.',
 document:'Save a reference first. Add a version only if you want a local copy of the file.',
 fto:'Create one review per product version. Screen a patent, then chart individual claim elements.'
};
export function shell(key,labels,mode,{button,options}){
 const area=areas.find(a=>a[2].includes(key));
 const nav='<h3>Practice</h3>'+areas.map(([id,title])=>`<button data-act="go" data-id="${id}" ${area?.[0]===id?'class="active" aria-current="page"':''}>${icon(id==='Cases'?'document':id)}${title}</button>`).join('')+
 '<h3>Help & settings</h3>'+button('go','Start here','Guide')+button('go','Firm settings','Settings',key==='Settings'?'active':'')+button('go','Appearance','Appearance',key==='Appearance'?'active':'')+button('go','Import spreadsheet','Import',key==='Import'?'active':'')+button('go','Storage & backups','Storage')+button('refresh','Refresh data');
 const tabs=area?.[2]||[];
 const main=tabs.slice(0,tabs.length===5?5:4);
 const extra=tabs.slice(main.length);
 const title={Home:'Today',Cases:'Matters',Assets:'Portfolio',Lookup:'Research',Studio:'Workspace',Time:'Time & billing'}[key]||labels[key]||types[key]?.[0];
 const info=help[key]||help[area?.[0]];
 const page=`<div class="row spread"><h1>${h(title)}</h1><label class="mode">Guidance <select id="guidance">${options([['guided','Guided'],['compact','Compact']],mode)}</select></label></div>
 ${area?`<div class="tabs">${main.map(k=>button('go',labels[k],k,k===key?'on':'')).join('')}${extra.length?`<select aria-label="More views"  id="moreViews">${options([['','More views'],...extra.map(k=>[k,labels[k]])],key)}</select>`:''}</div>`:''}
 ${info&&mode==='guided'?`<p class="tip">${h(info)} ${button('go','Walkthrough','Guide','link')}</p>`:''}`;
 return {nav,page};
}
export function cases(rows,selected,{button,link,options}){
 const list=select(rows,'matter');
 const m=list.find(r=>r.id===selected)||list[0];
 if(!m)return '<p>Create a matter to group related records.</p>'+button('compose','New matter','matter||Related');
 const linked=rows.filter(r=>!r.deleted&&!isTime(r)&&related(r,m)).sort(byDate);
 return `<div class="row picker"><select id="focus" aria-label="Choose matter">${options(list.map(x=>[x.id,[x.number,x.title].filter(Boolean).join(' · ')]),m.id)}</select>${button('show','Matter details',m.id)}${button('compose','＋ New matter','matter||Related')}</div>
 <div class="matter-chips" aria-label="Your matters">${list.slice().sort((a,b)=>String(b.modified||'').localeCompare(String(a.modified||''))).slice(0,40).map(x=>`<button type="button" data-act="center" data-id="${h(x.id)}" class="${x.id===m.id?'on':''}" ${x.id===m.id?'aria-current="true"':''}>${h(x.number||x.title)}<small>${h(x.number?x.title:x.status)}</small></button>`).join('')}</div>
 <section class="card"><div class="eyebrow">${h(m.status)} · ${h(m.practice)}</div><h2>${h(m.title)}</h2><p>${h(m.scope)}</p>
 <div class="row">${['task','deadline','note','document'].map(k=>button('compose','＋ '+types[k][0],k+'|'+m.id+'|Related')).join('')}${button('memo','Draft memo',m.id,'primary')}${button('tStartMatter','▶ Start timer',m.id)}${button('tMatterTime','Time & invoices',m.id,'link')}</div>
 <div class="row letters"><label class="grow">Write a letter or document for this matter<select id="matterForm">${options([['','Choose a template…'],...forms.filter(f=>!f.intake).map(f=>[f.id,f.area+' · '+f.title])],'')}</select></label></div></section>
 <h2>Linked records · ${linked.length}</h2><section class="card">${linked.map(x=>`<div class="item"><small>${h(types[x.kind][0])}</small><div class="grow">${link(x)}</div>${h([x.due,x.state||x.status].filter(Boolean).join(' · '))}</div>`).join('')||'No links yet. Use the actions above or edit an existing record to connect it.'}</section>`;
}
