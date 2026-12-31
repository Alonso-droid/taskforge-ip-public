import {argumentsBank} from './library.js';
import {paperHtml} from './forms.js';
import {escapeHtml as h,select,byChange,related} from './views.js';
import {importTemplates,types as recordTypes} from './model.js';
import {types} from './model.js';
import {docBlocks,inlineRuns,memoDate,column,slideParts} from './document.js';

export const formats={
 docx:['Word','Matter memorandum','# Question presented\n\n# Background\n\n# Analysis\n\n# Recommended next steps\n','Use the toolbar, or type # Heading, ## Subheading, - bullet, 1. numbered, > quote, **bold** and *italic*. Text in [brackets] is highlighted until you replace it.'],
 xlsx:['Excel','Evidence matrix','Reference\tIssue\tEvidence\tStatus\n01\t\t\tOpen','Row 1 is the header. Click a cell to type, press Enter to move down, or paste a block of cells from Excel. Values export as text, so identifiers such as 0002 keep their zeros.'],
 pptx:['PowerPoint','Review briefing','Executive summary\n- Key finding\n---\nSupporting evidence\n- Source and limitations\n---\nNext steps\n- Decision needed','The first line of each slide is its heading and each further line is a bullet (indent with two spaces and - for a sub-bullet). A line with only --- starts a new slide. Up to 10 lines and 600 characters a slide.']
};
export const draftKind=r=>r?.kind==='note'&&/^office:(docx|xlsx|pptx)( |$)/.exec(r.tags)?.[1];
export function storageNotice(info){
 return `<div class="location"><b>Local SQLite · unencrypted</b><code>${h(info?.path||'Checking storage location…')}</code>
 <small>Records, notes and uploaded copies stay in this database and its backups. Your original files stay where they are.</small></div>`;
}
export function storagePage(info,{button}){
 return `<section class="card"><h2>Where your work lives</h2>${storageNotice(info)}
 <div class="row">${info?.path&&!info.preview?button('copyPath','Copy database path'):''}
 ${button('go','Review documents','document')}</div>
 <h2>Stored attachments</h2><p>${info?.versions??'—'} file versions · ${info?.bytes?.toLocaleString()??'—'} bytes of file content. Database indexes, history and journals take additional space.</p>
 <h2>What leaves the workspace?</h2><p>Downloads and Office exports follow your browser’s save settings. Choose a private folder. Editing an exported file does not update the original draft. API research sends only an explicitly confirmed query to the chosen provider with connection metadata and any required provider credential.</p>
 <h2>Recovery</h2><p>Archive keeps every record and file version, so nothing is lost by archiving. For a full copy of the workspace, use Back up now below and keep a copy of the backups folder on another drive.</p></section>`;
}
const steps=[
 ['Storage','Know where your work lives','Check the database location. Set up a backup routine before you add client work.'],
 ['Forms','Open a client matter','Use Client intake to run a conflict check and create the client, contact and matter in one step. Or choose New and capture a matter by hand.'],
 ['Assets','Record the IP','Add the patents, trademarks, copyrights and other rights. Link owners, inventors, families and transfers so every view stays connected.'],
 ['deadline','Docket every date','Enter each deadline with its source, basis and responsible person. Verify it before relying on it. Finishing a task never closes a deadline.'],
 ['Forms','Report to the client','Fill in a reporting letter from the matter. Add the suggested dates to the docket, then verify them.'],
 ['Templates','Draft the work','Start an office action response, interview plan or clearance memo. Insert argument blocks and check every citation.'],
 ['Cases','Work from the matter desk','Choose a matter to see every linked task, deadline, note and document. Add new work from there so it stays in context.'],
 ['Calendar','Share dates with your calendar','Choose the month and filters, export the open dates and import the file once into your calendar.'],
 ['Open','Close the loop','Complete the task, record evidence on the deadline, review obligations and back up the workspace.']
];
export function guide({button}){
 return `<div class="hero"><div><small>GUIDED WALKTHROUGH</small><h2>From intake to handoff</h2><span>A routine for every matter, from the first call to the final report.</span></div></div>
 <div class="guide">${steps.map(([key,title,copy],i)=>`<section class="card"><b>0${i+1}</b><div><h2>${title}</h2><p>${copy}</p></div>${button('go','Open →',key)}</section>`).join('')}</div>
 <p>Daily routine · Review overdue and unverified deadlines, triage Inbox, then return to open tasks. Press / to search or N to create a record.</p>
 <section class="card"><h2>Important: what TaskForge is and is not</h2>
 <ul><li><b>Not legal advice.</b> Templates, letters, checklists and explanations are starting points. Check them against current law and your client’s facts.</li>
 <li><b>Not a docketing authority.</b> Every date is something you entered or a suggestion to check. Morning reminders, if you turn them on in Firm settings, are only a prompt. TaskForge cannot know every rule, extension or office closure.</li>
 <li><b>Not a conflict check.</b> The name heads-up looks only at records in this workspace. Run your firm’s own procedure and record your conclusion.</li>
 <li><b>Public data can be wrong.</b> Research results are copied as published. Confirm them on the official record.</li>
 <li><b>Your files, your responsibility.</b> Everything stays on this computer. Keep backups, protect the computer, and follow your confidentiality obligations.</li></ul>
 <p><small>TaskForge IP is open-source software provided as is, without warranty. See the LICENSE file.</small></p></section>`;
}
export function desk(rows,{button,link},studio){
 const notes=select(rows,'note').filter(n=>Boolean(draftKind(n))===studio&&!(studio&&n.tags.endsWith(' template'))).sort(byChange);
 return (studio?`<div class="formats">${Object.entries(formats).map(([ext,[app,name]])=>`<button class="${ext}" data-act="write" data-id="${ext}"><b>${app[0]}</b><span>${name}<small>${app} · .${ext}</small></span><em>New</em></button>`).join('')}</div>
 <p>Write locally, save a version, then export an editable copy. Open that copy in Office or a compatible editor. No automatic sync.</p>`:
 `<div class="hero"><div><small>WORKING NOTES</small><h2>Capture an observation</h2>Link a note to a matter, asset or task. Add follow-up work when ready.</div>${button('compose','＋ New note','note||Related')}</div>`)+
 `<div class="row spread"><h2>${studio?'Saved drafts':'Notebook'} · ${notes.length}</h2>${button('go','All notes & drafts','NotesList','link')}</div>
 <div class="pages">${notes.map(n=>`<section class="card"><div class="eyebrow">${h(draftKind(n)||n.category)} · ${h(n.modified.slice(0,10))}</div><h2>${link(n)}</h2>
 <p>${h(n.description.slice(0,190))}</p><div class="row">${rows.filter(x=>!x.deleted&&related(n,x)).slice(0,3).map(link).join(' ')}</div>
 <div class="row">${studio?button('resume','Open draft',n.id):button('edit','Edit note',n.id)+button('attach','＋ Task',n.id)}${button('memo','Make memo',n.id,'link')}</div></section>`).join('')||'<p>Your saved work will appear here.</p>'}</div>`;
}
const tools={
 docx:[['h1','Heading','Heading (# )'],['h2','Subheading','Subheading (## )'],['bullet','• List','Bulleted list (- )'],['number','1. List','Numbered list (1. )'],['quote','❝ Quote','Quotation (> )'],['bold','B','Bold (**text**)'],['italic','I','Italic (*text*)']],
 pptx:[['slide','＋ Slide','New slide (---)'],['bullet','• Bullet','Bullet (- )'],['sub','◦ Sub-bullet','Sub-bullet (  - )']],
 xlsx:[['row','＋ Row','Add a row'],['column','＋ Column','Add a column'],['dropRow','− Row','Remove the last row'],['dropColumn','− Column','Remove the last column']]
};
const toolbar=format=>`<div class="toolbar" role="toolbar" aria-label="Formatting">${tools[format].map(([id,text,tip])=>
 `<button type="button" class="tool t-${id}" data-act="${format==='xlsx'||id==='slide'?id:'fmt'}" data-id="${id}" title="${h(tip)}" aria-label="${h(tip)}">${h(text)}</button>`).join('')}</div>`;
export function composer(format,rows,r,parent,{button,options},seed){
 const [app,title,starter,hint]=formats[format];
 const body=seed?.body??r?.description??(parent&&parent.kind==='note'?parent.description:starter);
 const choices=rows.filter(x=>!x.deleted&&x.id!==r?.id).map(x=>[x.id,types[x.kind][0]+' · '+x.title]);
 const source=`<textarea id="draftBody" aria-label="Draft content" maxlength="100000" spellcheck="${format==='xlsx'?'false':'true'}">${h(body)}</textarea>`;
 return `<form id="writer" class="writer ${format}"><div class="docbar"><span class="fmt ${format}"><b>${app[0]}</b>${app} · .${format}</span><small id="wordCount"></small></div>
 <div class="grid"><label>Draft title<input id="draftTitle" maxlength="2000" required value="${h(seed?.title??r?.title??(parent?.title||title))}"></label>
 ${r?'<p>Edit connections from record details.</p>':`<label>Link to<select id="draftParent">${options([['','Standalone'],...choices],parent?.id)}</select></label>`}</div>
 ${format==='xlsx'?`${toolbar(format)}<div id="proof" class="sheetPane"></div><p class="hint">${hint}</p>
 <details class="source"><summary>Paste or edit as plain text</summary><p>One row per line, cells separated by tabs. Copying cells from Excel gives you this format.</p>${source}</details>`
 :`<div class="writerLayout ${format}"><div class="editor">${toolbar(format)}${source}<p class="hint">${hint}</p></div>
 <div class="previewPane"><div class="paneLabel"><span>Preview</span><small>Layout of the exported ${format==='docx'?'Word document':'slides'}</small></div><div id="proof"></div></div></div>`}
 <p id="draftHints" aria-live="polite"></p>
 ${format==='docx'?`<details ${seed?.mail?'open':''}><summary>Email handoff</summary>
 <p>The draft title becomes the subject. Check brackets, names and the recipient. The recipient is temporary. TaskForge never sends the message.</p>
 <label>Recipient (optional)<input id="to" type="text" autocomplete="off" placeholder="name@example.org"></label>
 <div class="row">${button('mail','Open mail app')}${button('copyDraft','Copy message')}</div></details>`:''}
 <details><summary>Advanced · Customize and reuse</summary>
 ${format==='docx'?`<p>Place the cursor in your draft, then choose one block. These prompts organize analysis. Verify the facts, controlling authority and citations before relying on a position.</p>
 <label>Argument or local text<select id="block">${options([['','Choose a block'],...argumentsBank.map(([t],i)=>[String(i),t]),...rows.filter(n=>!n.deleted&&n.kind==='note'&&(!draftKind(n)||draftKind(n)==='docx')).map(n=>['note:'+n.id,'Local · '+n.title])],'')}</select></label>
 ${button('insertBlock','Insert at cursor')}`:''}
 <p>Remove names and case details. Save a copy for future use under Templates. Only the text and title are copied.</p>
 ${button('saveTemplate','Save as template')}</details>
 <div class="actions"><small>Save keeps a version here. Export downloads the editor as it is now, unsaved changes included.</small>${format==='docx'?button('printDraft','Print or save as PDF'):''}${button('office',format==='docx'?'Download Word':'Export .'+format)}<button class="primary">Save draft</button></div></form>`;
}

// Toolbar edits on the plain-text source. Pure, so it can be tested:
// returns the new value and selection.
const prefixes={h1:'# ',h2:'## ',bullet:'- ',sub:'  - ',number:'1. ',quote:'> '};
const anyPrefix=/^(#{1,2} |\s*[-*•] |\s*\d{1,3}[.)] |> ?)/;
export function formatText(value,start,end,kind){
 if(kind==='bold'||kind==='italic'){
  const mark=kind==='bold'?'**':'*',picked=value.slice(start,end)||(kind==='bold'?'bold text':'italic text');
  return {value:value.slice(0,start)+mark+picked+mark+value.slice(end),start:start+mark.length,end:start+mark.length+picked.length};
 }
 const from=value.lastIndexOf('\n',start-1)+1,to=value.indexOf('\n',Math.max(start,end-1));
 const stop=to<0?value.length:to,lines=value.slice(from,stop).split('\n');
 const has=line=>kind==='number'?/^\s*\d{1,3}[.)] /.test(line):kind==='sub'?/^\s{2,}[-*•] /.test(line):kind==='bullet'?/^[-*•] /.test(line):line.startsWith(prefixes[kind]);
 const remove=lines.every(line=>!line.trim()||has(line));
 let n=0;
 const next=lines.map(line=>{
  if(!line.trim())return line;
  const bare=line.replace(anyPrefix,'');
  return remove?bare:(kind==='number'?(++n)+'. ':prefixes[kind])+bare;
 }).join('\n');
 const out=value.slice(0,from)+next+value.slice(stop);
 return {value:out,start:from+next.length,end:from+next.length};
}

// Preview that mirrors the Word export: title block, styled headings, real
// lists and quotes. Letters keep the plain letter paper.
function inlineHtml(line){
 return inlineRuns(line).map(r=>{
  const text=h(r.text).replace(/\[([^\]\n]+)\]/g,'<mark>[$1]</mark>');
  return r.bold?`<b>${text}</b>`:r.italic?`<i>${text}</i>`:text;
 }).join('');
}
export function docPreview(text,title=''){
 let html='',open='',list=0;
 const close=()=>{if(open){html+=`</${open}>`;open=''}};
 for(const b of docBlocks(text)){
  if(b.type==='blank')continue;
  const tag=b.type==='bullet'?'ul':b.type==='number'?'ol':'';
  if(open&&(tag!==open||(tag==='ol'&&b.list!==list)))close();
  if(tag&&!open){html+=tag==='ol'?`<ol start="${b.start}">`:'<ul>';open=tag}
  if(tag==='ol')list=b.list;
  html+=b.type==='h1'?`<h2>${inlineHtml(b.text)}</h2>`:b.type==='h2'?`<h3>${inlineHtml(b.text)}</h3>`
   :tag?`<li class="${b.level?'sub':''}">${inlineHtml(b.text)}</li>`:b.type==='quote'?`<blockquote>${inlineHtml(b.text)}</blockquote>`:`<p>${inlineHtml(b.text)}</p>`;
 }
 close();
 return `<article class="docpage"><header><h1>${inlineHtml(title||'Untitled draft')}</h1><p>Memorandum · ${h(memoDate())}</p></header>${html||'<p class="empty">Start typing to see the document.</p>'}<footer><span>${h(title)}</span><span>Page 1</span></footer></article>`;
}
export function proof(format,text,title='',letter=false){
 if(format==='xlsx'){
  const rows=text.split('\n'),width=Math.max(...rows.slice(0,1001).map(s=>s.split('\t').length));
  if(rows.length>1000||width>26||width*rows.length>2500)return '<p>Grid preview limited to 2,500 cells, 1,000 rows and 26 columns. Edit the plain text below.</p>';
  return '<div class="sheet"><table><thead><tr><th class="corner"></th>'+Array.from({length:width},(_,j)=>`<th>${column(j)}</th>`).join('')+'</tr></thead><tbody>'+rows.map((row,i)=>{
   const cells=row.split('\t');
   return `<tr class="${i===0?'head':''}"><th>${i+1}</th>`+Array.from({length:width},(_,j)=>`<td><input aria-label="${i===0?'Header':'Row '+(i+1)} column ${column(j)}" data-cell="${i},${j}" value="${h(cells[j])}" spellcheck="${i===0}"></td>`).join('')+'</tr>';
  }).join('')+'</tbody></table></div>';
 }
 if(format==='pptx'){
  const slides=slideParts(text).slice(0,50);
  return slides.map(({heading,body},i)=>`<section class="slide"><h2>${h(heading)||'<span class="empty">Slide heading</span>'}</h2><ul>${body.map(b=>b.plain?'<li class="gap"></li>':`<li class="${b.level?'sub':''}">${h(b.text)}</li>`).join('')}</ul>
  <footer><span>${h(title)}</span><span>${i+1} / ${slides.length}</span></footer></section>`).join('');
 }
 return letter?paperHtml(text):docPreview(text,title);
}
const searches={
 crossref:{citation:['Title or citation','Watson Crick DNA 1953'],author:['Author','Rosalind Franklin'],doi:['Exact DOI','10.1038/171737a0']},
 uspto:{application:['Application number','12/345,678'],grant:['Grant number','7654321'],title:['Invention title phrase','barrier film'],applicant:['First applicant phrase','Example Labs']}
};

// Trademark and copyright searches happen on the official sites: there is no
// public search service TaskForge can query for them with the USPTO key. These
// guides link to each source, say what it covers, and let the user log the
// search as a research note.
const ext = (url, text) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`;
const source = (name, url, covers, how, log = true) => `<div class="item"><div class="grow"><b>${ext(url, name)}</b><p>${covers}</p>${how ? `<p><small>${how}</small></p>` : ''}</div>${log ? `<button type="button" data-act="logSearch" data-id="${h(name)}">Log a search</button>` : ''}</div>`;
export const researchGuides = {
  trademark: () => `<section class="card"><h2>Trademark research</h2>
  <p>Clearance searches run on the official sites below, in a new browser tab: a clearance opinion needs your judgment, and the USPTO offers no search service TaskForge can query for it. Status for a known application can be checked in TaskForge above. When you finish, choose <b>Log a search</b> to keep a dated record of what you searched and what you found.</p>
  <h3>Is the mark available? (clearance)</h3>
  ${source('USPTO Trademark Search', 'https://tmsearch.uspto.gov/', 'Federal applications and registrations, live and dead.', 'Search the exact mark, then spelling variants, plurals, sound-alikes and translations. Narrow by class and related classes. For logos, search by design code.')}
  ${source('WIPO Global Brand Database', 'https://branddb.wipo.int/', 'Marks from many national offices and international registrations.', 'Useful when the client sells, or plans to sell, abroad.')}
  ${source('EUIPO TMview', 'https://www.tmdn.org/tmview/', 'Marks from the EU office and participating national offices.')}
  <p><small>US rights also come from use alone, so search the web, app stores, online marketplaces, domain names and social media handles, and check state registrations with each state’s secretary of state. For important marks, many firms order a full search report from a commercial search vendor.</small></p>
  <h3>Status, documents and disputes on the USPTO sites</h3>
  <form id="tsdrForm" class="row" autocomplete="off"><label class="grow">US serial number (8 digits)<input name="serial" inputmode="numeric" maxlength="12" placeholder="97123456"></label><button class="primary">Open status in TSDR ↗</button></form>
  ${source('TSDR (Trademark Status and Document Retrieval)', 'https://tsdr.uspto.gov/', 'Status, deadlines and every document filed for one application or registration.', 'Check the status date and the prosecution history, not just the status line.')}
  ${source('USPTO Assignment Search', 'https://assignment.uspto.gov/trademark/', 'Recorded transfers, security interests and name changes.')}
  ${source('TTABVUE', 'https://ttabvue.uspto.gov/', 'Oppositions, cancellations and appeals before the Trademark Trial and Appeal Board.')}
  </section>`,
  copyright: () => `<section class="card"><h2>Copyright research</h2>
  <p>Copyright exists from the moment a work is created, whether or not it is registered, so a search can show that a registration or transfer exists but never that a work is free to use. The official records are searched on the Copyright Office sites below, in a new browser tab. Choose <b>Log a search</b> afterwards to keep a dated record.</p>
  ${source('Copyright Public Records System', 'https://publicrecords.copyright.gov/', 'Registrations and recorded documents (transfers, licenses) from 1978 on.', 'Search by title, owner or registration number. Try title variants, and check recorded documents for transfers.')}
  ${source('Virtual Card Catalog', 'https://vcc.copyright.gov/', 'Scanned catalog cards for older registrations and renewals (before 1978).', 'Renewal records matter for works published between 1928 and 1963.')}
  ${source('DMCA Designated Agent Directory', 'https://dmca.copyright.gov/osp/', 'Where to send a takedown notice for a website or online service.')}
  ${source('Copyright Office registration', 'https://www.copyright.gov/registration/', 'How to register a work, with fees and deposit rules.', '', false)}
  </section>`,
  more: () => `<section class="card"><h2>Other patent sources</h2>
  ${source('USPTO Patent Public Search', 'https://ppubs.uspto.gov/pubwebapp/', 'Full-text search of US patents and published applications.')}
  ${source('Patent Center', 'https://patentcenter.uspto.gov/', 'File histories (image file wrappers) for US applications.')}
  ${source('Espacenet', 'https://worldwide.espacenet.com/', 'Worldwide patent documents and families from the European Patent Office.')}
  ${source('WIPO Patentscope', 'https://patentscope.wipo.int/', 'PCT applications and many national collections.')}
  ${source('Google Patents', 'https://patents.google.com/', 'Fast full-text search across many offices, with machine translations.')}
  </section>`
};

// What the USPTO key is, where it is kept and how to get one. Shown on the
// US patents search so nobody needs a terminal.
// What a cautious user needs to judge a key for themselves: it is optional,
// what it can and cannot do, and every request sent with it.
function keyTrust(state, {revoke}) {
  const sent = state?.sent || [];
  const list = sent.length ? `<table class="watchlog"><thead><tr><th>When</th><th>Why</th><th>Address asked for</th><th>Answer</th></tr></thead><tbody>${sent.map(e => `<tr><td>${h(new Date(e.at).toLocaleString())}</td><td>${h(e.why)}</td><td><code>${h(e.url)}</code></td><td>${h(e.status)}</td></tr>`).join('')}</tbody></table>`
    : '<p><small>Nothing has been sent with this key yet.</small></p>';
  return `<p class="tip"><b>You don't need a key.</b> Everything else in TaskForge works without one, and each US patent or mark has an <b>Open at the USPTO</b> link instead. A key only saves you the trip.</p>
  <p><b>What the key can and cannot do.</b> It identifies you to the USPTO's public data service. It is not your USPTO.gov password, and TaskForge never asks for that password. A key cannot file, pay or sign anything, and TaskForge only uses it to read. If you stop trusting TaskForge, remove the key here and ${revoke}.</p>
  <details><summary>Every request sent with this key (newest 20)</summary>${list}<p><small>The key itself is never written to this list. The full list is kept in sent-with-key.json in the .taskforge-ip folder in your home folder.</small></p></details>`;
}
export function keyCard(info, state) {
  const status = info?.preview ? 'The preview cannot save a key. Open TaskForge on your computer.'
    : !state || state.checking ? 'Checking whether a key is saved…'
    : state.environment ? 'A key is supplied by the USPTO_API_KEY setting on this computer. It takes priority over a saved key.'
    : state.saved ? 'A key is saved on this computer. Searches will use it.'
    : 'No key saved. US patent search here needs one; Patent Center does not.';
  const ready = state?.saved || state?.environment;
  return `<details class="keycard" ${ready ? '' : 'open'}><summary>USPTO key · <span class="badge">${ready ? 'Ready' : 'Optional · not set'}</span></summary>
  ${keyTrust(state, {revoke: 'replace it on data.uspto.gov under My ODP'})}
  <p><b>What this is.</b> The USPTO Open Data Portal is the Patent Office’s free public data service. When you press Search here, TaskForge asks it for one application’s public record (status, title, applicant, dates) and shows the answer. Nothing else is sent: no client names, no matter details, no workspace data. The USPTO requires a free personal <b>API key</b> for it, and the USPTO can see which key asked.</p>
  <p><b>How to get a key.</b></p>
  <ol><li>Go to <b>data.uspto.gov</b> and sign in with a free USPTO.gov account. The USPTO asks you to verify your identity once, through ID.me.</li>
  <li>Open <b>My ODP</b> (your account page) and copy the API key shown there.</li>
  <li>Paste it below and choose <b>Save key</b>.</li></ol>
  <p><b>Where it is kept.</b> In your computer’s own secure storage for your user account: Windows encrypts it for your Windows sign-in, a Mac keeps it in Keychain, and Linux uses the system keyring. It is never stored in your workspace, in backups or in exports, and it is sent only to the USPTO with a search you confirm. Remove it here at any time.</p>
  <p class="tip">${h(status)}</p>
  <form id="keyForm" autocomplete="off"><div class="row"><label class="grow">USPTO API key<input name="key" type="password" autocomplete="off" spellcheck="false" maxlength="200" placeholder="Paste your key" ${info?.preview ? 'disabled' : ''}></label></div>
  <div class="row"><button class="primary" ${info?.preview ? 'disabled' : ''}>Save key</button>${state?.saved ? '<button type="button" data-act="removeKey" data-id="">Remove saved key</button>' : ''}</div></form>
  <p><small>Prefer not to paste it into the app? Double-click <b>USPTO-Key</b> in the TaskForge folder instead. It asks for the key in a private window and saves it in the same place.</small></p></details>`;
}

// The TSDR key is separate from the patent key: free, from the USPTO API
// Key Manager, kept in the same secure storage under its own name.
export function tsdrKeyCard(info, state) {
  const status = info?.preview ? 'The preview cannot save a key. Open TaskForge on your computer.'
    : !state || state.checking ? 'Checking whether a key is saved…'
    : state.environment ? 'A key is supplied by the USPTO_TSDR_API_KEY setting on this computer. It takes priority over a saved key.'
    : state.saved ? 'A key is saved on this computer. Status checks will use it.'
    : 'No key saved. Status checks here need one; the TSDR website does not.';
  const ready = state?.saved || state?.environment;
  return `<details class="keycard" ${ready ? '' : 'open'}><summary>TSDR key · <span class="badge">${ready ? 'Ready' : 'Optional · not set'}</span></summary>
  ${keyTrust(state, {revoke: 'delete or replace it in the USPTO API Key Manager'})}
  <p><b>What this is.</b> TSDR is the USPTO's trademark status service. TaskForge asks it for one application's public record (mark, status, dates, owner) when you press Check status. Nothing else is sent. It needs its own free key, separate from the patent key.</p>
  <ol><li>Sign in at <b>account.uspto.gov/api-manager</b> with your free USPTO.gov account (the same account as for the patent key).</li>
  <li>Choose the <b>TSDR API</b> and request a key. It is emailed to you and listed in the API Key Manager.</li>
  <li>Paste it below and choose <b>Save key</b>.</li></ol>
  <p>It is kept in your computer's own secure storage, never in your workspace or backups.</p>
  <p class="tip">${h(status)}</p>
  <form id="keyForm" autocomplete="off"><input type="hidden" name="service" value="tsdr"><div class="row"><label class="grow">TSDR API key<input name="key" type="password" autocomplete="off" spellcheck="false" maxlength="200" placeholder="Paste your key" ${info?.preview ? 'disabled' : ''}></label></div>
  <div class="row"><button class="primary" ${info?.preview ? 'disabled' : ''}>Save key</button>${state?.saved ? '<button type="button" data-act="removeKey" data-id="tsdr">Remove saved key</button>' : ''}</div></form></details>`;
}
function tsdrSearch(info, field = 'serial', values = {}, state) {
  return `<section class="card"><h2>Check a US trademark's status</h2>
  <p>Source: USPTO TSDR. Enter a serial or registration number to see the mark, status, dates and owner, then add it to the portfolio or update the record you already have.</p>
  ${tsdrKeyCard(info, state)}
  <form id="research" autocomplete="off"><input type="hidden" name="provider" value="tsdr">
  <div class="searchline"><label>Search by<select name="field">${[['serial', 'Serial number'], ['registration', 'Registration number']].map(([k, t]) => `<option value="${k}" ${field === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
  <label>Number<input name="query" required maxlength="20" inputmode="numeric" placeholder="e.g. 97123456" value="${h(values.query)}"></label></div>
  <p class="notice"><b>Note:</b> Only the number is sent to the USPTO. Results are copied as published: check TSDR itself before relying on a status or date.</p>
  <div class="row"><button class="primary" type="submit" ${info?.preview ? 'disabled' : ''}>Check status →</button></div>
  </form></section><div id="results" aria-live="polite"></div>`;
}
export function research(info,provider='crossref',field,values={},keyState,tsdrState){
 if(provider==='tsdr')provider='trademark';
 if(provider==='trademark'){
  const pick=(id,label)=>`<button type="button" data-act="provider" data-id="${id}" aria-pressed="${provider===id}">${label}</button>`;
  return `<div class="finder"><div class="switch">${pick('crossref','Literature')}${pick('uspto','US patents')}${pick('trademark','Trademarks')}${pick('copyright','Copyright')}</div>${tsdrSearch(info,field,values,tsdrState)}${researchGuides.trademark()}<p class="notice"><b>Note:</b> The links above open the official sites in your browser. What you type there goes to that site, not through TaskForge.</p></div>`;
 }
 const pick=(id,label)=>`<button type="button" data-act="provider" data-id="${id}" aria-pressed="${provider===id}">${label}</button>`;
 const tabs=`<div class="switch">${pick('crossref','Literature')}${pick('uspto','US patents')}${pick('trademark','Trademarks')}${pick('copyright','Copyright')}</div>`;
 if(researchGuides[provider])return `<div class="finder">${tabs}${researchGuides[provider]()}<p class="notice"><b>Note:</b> These links open the official sites in your browser. What you type there goes to that site, not through TaskForge. Public records can be incomplete or out of date, and a search is not an opinion: check the official record and apply your own judgment.</p></div>`;
 const patent=provider==='uspto',choices=searches[provider];
 field=field||Object.keys(choices)[0];
 const [label,example]=choices[field];
 const filter=(k,title)=>`<label>${title}<input name="${k}" maxlength="120" value="${h(values[k])}"></label>`;
 return `<div class="finder">${tabs}
 <section class="card"><h2>${patent?'Find a US patent application':'Find a publication'}</h2>
 <p>${patent?'Source: USPTO Open Data Portal, the Patent Office’s public data service. Needs a free key (below).':'Source: Crossref, a free public index of scholarly publications. No key needed.'}</p>
 ${patent?keyCard(info,keyState):''}
 <form id="research" autocomplete="off"><input type="hidden" name="provider" value="${provider}">
 <div class="searchline"><label>Search by<select name="field" id="searchField">${Object.entries(choices).map(([k,[t]])=>`<option value="${k}" ${field===k?'selected':''}>${t}</option>`).join('')}</select></label>
 <label>${label}<input name="query" required maxlength="180" placeholder="e.g. ${example}" value="${h(values.query)}"></label></div>
 ${patent||field==='doi'?'':`<details ${values.author||values.from||values.until||values.journal?'open':''}><summary>Refine by journal, year${field==='author'?'':' or author'}</summary>
 <div class="grid">${field==='author'?'':filter('author','Author')}${filter('journal','Journal')}${filter('from','From year')}${filter('until','Through year')}</div></details>`}
 <p class="notice"><b>Note:</b> Send public terms only, never confidential details. The provider may log your query and IP address. Results are copied as published and can be out of date or wrong: check the official record before relying on them. This is not a substitute for a professional search.</p>
 <div class="row"><button class="primary" type="submit" ${info?.preview?'disabled':''}>Review search →</button><button type="button" data-act="sample">See a sample result</button></div>
 </form></section><div id="results" aria-live="polite"></div>${patent?researchGuides.more():''}</div>`;
}
// match(record) returns the portfolio record a result would update, if any.
export function resultCards(hits,button,sample=false,match=()=>null){
 if(!hits.length)return '<p>No matching records. Check the identifier or try fewer filters.</p>';
 return `<p>${sample?'Sample result · No query sent':'Showing '+hits.length+' of up to 8 matches · Verify at the source'}</p>`+hits.map((item,i)=>`<section class="card result"><small>${h(item.source)}</small><h2>${h(item.title)}</h2>
 <dl>${item.entries.slice(0,3).map(([k,v])=>`<dt>${h(k)}</dt><dd>${h(v)}</dd>`).join('')}</dl>
 <details><summary>More details</summary><dl>${item.entries.slice(3).map(([k,v])=>`<dt>${h(k)}</dt><dd>${h(v)}</dd>`).join('')}<dt>Retrieved</dt><dd>${h(item.asOf)}</dd></dl></details>
 ${sample?'':`<div class="row">${item.record?(()=>{const found=match(item.record);return button('applyLookup',found?'Update '+found.title:'Add to portfolio',String(i),'primary')})():''}${button('citation','Review as note',String(i))}</div>`}</section>`).join('');
}

// ---------- Firm settings, backups and first run ----------

const profileLabels = [
  ['firm', 'Firm name', 'Appears at the top of every letter.'],
  ['counsel', 'Signing counsel', 'Used when a matter has no responsible person linked.'],
  ['address', 'Firm address', 'Printed under the firm name on letters.'],
  ['email', 'Firm email', ''],
  ['phone', 'Firm phone', ''],
  ['zone', 'Default time zone', 'An IANA name such as America/New_York or Europe/London.']
];

// Same lists the server accepts (src/settings.js). Empty means the default.
export const letterFonts = ['Calibri', 'Aptos', 'Arial', 'Cambria', 'Garamond', 'Georgia', 'Times New Roman', 'Book Antiqua'];
export const letterSizes = ['10', '10.5', '11', '11.5', '12'];
const pickList = (name, list, current, fallback) => `<select name="${name}"><option value="">${h(fallback)}</option>${list.map(v =>
  `<option value="${h(v)}" ${v === current ? 'selected' : ''}>${h(name === 'letterSize' ? v + ' pt' : v)}</option>`).join('')}</select>`;

export function settingsPage(profile = {}, {button}) {
  return `<section class="card"><h2>Firm details</h2><p>Enter these once. Every letter in Letters & forms starts with them.</p>
  <form id="profileForm"><div class="grid">${profileLabels.map(([k, label, help]) =>
    `<label class="${k === 'address' ? 'full' : ''}">${label}${k === 'address'
      ? `<textarea name="${k}" rows="3" maxlength="2000">${h(profile[k])}</textarea>`
      : `<input name="${k}" maxlength="300" value="${h(profile[k])}" ${k === 'zone' ? `placeholder="${h(Intl.DateTimeFormat().resolvedOptions().timeZone)}"` : ''}>`}${help ? `<small>${help}</small>` : ''}</label>`).join('')}
  <label>Letter font${pickList('letterFont', letterFonts, profile.letterFont, 'Calibri (default)')}<small>Used in Word downloads and the letter preview.</small></label>
  <label>Letter text size${pickList('letterSize', letterSizes, profile.letterSize, '11 pt (default)')}<small>Body text in Word letters. Headings are one point larger.</small></label></div>
  <div class="actions-end"><button class="primary">Save firm details</button></div></form></section>
  <p class="notice"><b>Looking for colors and text size?</b> They are under <b>Appearance</b> in the sidebar.</p>
  <section class="card"><h2>Backups</h2><p>TaskForge saves a backup automatically once a day when it starts, and keeps the last 30. Make one now before big changes. See Storage for the list.</p>${button('go', 'Open backups', 'Storage')}</section>`;
}

// Spreadsheet import: choose the kind, pick a file, check the preview, import.
export const importKinds = [['matter', 'Matters'], ['patent', 'Patents'], ['trademark', 'Trademarks'], ['deadline', 'Deadlines'], ['organization', 'Clients and other organizations'], ['person', 'Contacts']];
const fieldName = (kind, field) => field === 'title' ? (kind === 'deadline' ? 'Description' : 'Title / name') : field === 'description' ? 'Notes' : recordTypes[kind][1][field]?.[0] || field;
export function importPage(state, {button, options}) {
  if (state.preview === true) return '<section class="card"><h2>Import a spreadsheet</h2><p>Import is available when TaskForge runs on your computer.</p></section>';
  const kind = state.kind || 'matter';
  const kindLabel = importKinds.find(k => k[0] === kind)[1].toLowerCase();
  let html = `<section class="card"><h2>Bring in existing work</h2>
  <p>Import matters, patents, trademarks, deadlines, clients or contacts from Excel (.xlsx) or a CSV file. TaskForge matches your column names, shows you every row first, and only saves when you choose Import. A backup is made just before.</p>
  <p>Import in this order so records link up: clients, then matters, then patents and trademarks, then deadlines. A <b>Matter</b> column links a row to the matter with that reference.</p>
  <div class="row"><label>The file holds <select id="importKind">${options(importKinds, kind)}</select></label>
   ${button('importTemplate', 'Download a blank template', kind)}
   <label>Spreadsheet <input type="file" id="importFile" accept=".xlsx,.csv,.txt"></label></div>
  ${kind === 'deadline' ? '<p class="notice"><b>Imported dates are saved as Unverified</b>, with the file and row as their source. Check each one against the office record and verify it before relying on it. A date without a time zone uses your firm time zone.</p>' : ''}
  <p><small>Dates can be written 2026-03-15, 3/15/2026 (US order) or Mar 15, 2026. Rows that repeat an existing matter reference or application number are skipped, so importing the same file twice adds nothing.</small></p></section>`;
  const p = state.result;
  if (!p) return html;
  const shown = p.rows;
  html += `<section class="card"><div class="row spread"><h2>Preview: ${h(p.name)}</h2>${p.counts.create ? button('importCommit', `Import ${p.counts.create} ${kindLabel}`, '', 'primary') : ''}</div>
  <p><b>${p.counts.create}</b> ready · <b>${p.counts.skip}</b> skipped${p.counts.parties ? ` · <b>${p.counts.parties}</b> new organizations for clients or owners` : ''}</p>
  <details><summary>How the columns were read</summary><ul>${p.columns.map(c => `<li>${h(c.header || '(blank)')} → ${c.field ? h(fieldName(kind, c.field)) : c.link ? h({matterRef: 'link to matter', client: kind === 'person' ? 'organization they work for' : 'client', owner: 'reported owner', right: 'link to patent or trademark'}[c.link]) : '<i>not imported</i>'}</li>`).join('')}</ul></details>
  <div class="scroll"><table><thead><tr><th>Row</th><th>Title</th><th>Details</th><th>Links</th><th>Check</th></tr></thead><tbody>${shown.map(r => `<tr>
   <td>${r.row}</td><td>${h(r.title || '—')}</td>
   <td><small>${h(Object.entries(r.data).filter(([k]) => !['title', 'source', 'description', 'verification'].includes(k)).map(([k, v]) => fieldName(kind, k) + ': ' + v).join(' · '))}</small></td>
   <td><small>${h(r.links.map(l => l.label).join(' · ') || '—')}</small></td>
   <td>${r.action === 'skip' ? '<span class="badge warn">Skipped</span> ' : ''}<small>${h([...r.problems, ...r.notes].join('. '))}</small></td></tr>`).join('')}</tbody></table></div>
  ${p.truncated ? '<p><small>Showing the first 500 rows. All rows are imported.</small></p>' : ''}</section>`;
  return html;
}

// Morning reminders: a daily desktop notification while TaskForge is closed.
export function remindersCard(state, {button}) {
  const head = '<h2>Morning reminders</h2>';
  if (!state) return `<section class="card">${head}<p>Loading…</p></section>`;
  if (state.preview) return `<section class="card">${head}<p>Reminders are available when TaskForge runs on your computer.</p></section>`;
  if (state.sample) return `<section class="card">${head}<p>Reminders read your own workspace. Turn them on from TaskForge, not from the sample workspace.</p></section>`;
  const last = state.last;
  const lastLine = !last ? 'No reminder has run yet.'
    : last.error ? `Last check ${h(new Date(last.at).toLocaleString())}: ${h(last.error)}`
    : `Last check ${h(new Date(last.at).toLocaleString())}: ${h(last.message || '')}`;
  return `<section class="card">${head}
  <p>Once a day, even when TaskForge is closed, your computer shows a notification if a deadline or task is overdue or due in the next 7 days, or a deadline is still unverified. It names the most urgent ones, and each new notification replaces the last. ${state.platform === 'darwin' ? 'It also checks when you log in.' : 'If the computer is off or asleep at that time, it checks as soon as it is back.'} Nothing is sent anywhere.</p>
  <form id="remindersForm" class="reminders">
   <label class="check"><input type="checkbox" name="enabled" ${state.enabled ? 'checked' : ''}> Remind me every day at</label>
   <input type="time" name="time" aria-label="Reminder time" value="${h(state.time || '08:00')}" required>
   <button class="primary">Save</button>${button('testReminder', 'Send a test now')}
  </form>
  <p><small>${state.enabled ? 'On' : 'Off'} · ${lastLine}</small></p>
  <p><small>The reminder is only a prompt. Keep checking Today and the docket, and verify every date against its source.</small></p></section>`;
}

export function backupsCard(list, {button}) {
  if (!list) return '<section class="card"><h2>Backups</h2><p>Loading backups…</p></section>';
  if (list.preview) return '<section class="card"><h2>Backups</h2><p>Backups are available when TaskForge runs on your computer.</p></section>';
  return `<section class="card"><div class="row spread"><h2>Backups</h2>${button('backupNow', 'Back up now', '', 'primary')}</div>
  <p>Saved in <code>${h(list.folder)}</code>. A backup is made automatically each day: when TaskForge starts, and by the daily job when morning reminders or the off-site backup below are on. These copies are on this computer only; use the off-site backup below for a second place.</p>
  ${list.items.length ? list.items.map(b => `<div class="item"><div class="grow"><b>${h(new Date(b.created).toLocaleString())}</b><p>${b.automatic ? 'Automatic' : 'Manual'} · ${b.records} records</p></div>${button('restoreBackup', 'Restore as a new workspace', b.name)}</div>`).join('')
    : '<p class="empty">No backups yet.</p>'}
  <p><small>Restoring never overwrites your current workspace. It creates a new workspace file, and TaskForge opens it the next time you start.</small></p></section>`;
}

// Off-site backups: a second copy in a folder the user chooses, encrypted
// with their passphrase when it goes to a synced folder.
export function offsiteCard(state, {button}) {
  const head = '<h2>Off-site backup</h2>';
  if (!state) return `<section class="card">${head}<p>Loading…</p></section>`;
  if (state.preview) return `<section class="card">${head}<p>Off-site backups are available when TaskForge runs on your computer.</p></section>`;
  if (state.sample) return `<section class="card">${head}<p>Off-site backups copy your own workspace. Set them up from TaskForge, not the sample workspace.</p></section>`;
  const last = state.last;
  const lastLine = !last ? 'No off-site backup yet.'
    : last.error ? `<b class="warn">Last attempt ${h(new Date(last.at).toLocaleString())} failed:</b> ${h(last.error)}`
    : `Last copy ${h(new Date(last.at).toLocaleString())}, ${last.encrypted ? 'encrypted' : 'not encrypted'}: <code>${h(last.file)}</code>`;
  const ideas = state.suggestions?.length ? `<p><small>Found on this computer: ${state.suggestions.map(s => `<button type="button" class="link" data-act="offsiteFolder" data-id="${h(s.path)}">${h(s.label)}</button>`).join(' · ')}</small></p>` : '';
  return `<section class="card">${head}
  <p>The backups above sit on this computer, so a lost, stolen or broken laptop takes them too. Choose a second folder, such as your OneDrive, Dropbox or Google Drive folder or a USB drive, and TaskForge copies one backup file there every day, even when TaskForge is closed. It keeps the newest 30.</p>
  <form id="offsiteForm" class="offsite">
   <label class="check"><input type="checkbox" name="enabled" ${state.enabled ? 'checked' : ''}> Copy a backup there every day</label>
   <label>Folder <input name="folder" id="offsiteFolder" value="${h(state.folder || '')}" placeholder="Full path, for example C:\\Users\\you\\OneDrive\\TaskForge backups" spellcheck="false"></label>
   ${ideas}
   <label class="check"><input type="checkbox" name="encrypt" ${state.encrypt !== false ? 'checked' : ''}> Encrypt the copy with a passphrase (recommended for any cloud folder)</label>
   <label>Passphrase ${state.passphraseSaved ? '<small>(saved on this computer; type a new one only to change it)</small>' : ''}<input type="password" name="passphrase" autocomplete="new-password" minlength="12"></label>
   <label>Type it again <input type="password" name="confirm" autocomplete="new-password"></label>
   <p class="notice"><b>Write the passphrase down and keep it somewhere safe, away from this computer.</b> If this computer is lost, you need it to open the copy. Nobody, including TaskForge, can recover a forgotten passphrase.</p>
   <div class="row"><button class="primary">Save</button>${state.folder ? button('offsiteRun', 'Copy now') : ''}</div>
  </form>
  ${state.warning ? `<p class="notice"><b>Copies are made when TaskForge starts, but not yet while it is closed.</b> ${h(state.warning)}.</p>` : ''}
  <p><small>${state.enabled ? 'On' : 'Off'} · ${lastLine}</small></p>
  <h3>Restore from a backup file</h3>
  <form id="offsiteRestore" class="offsite">
   <label>Backup file (.tfbackup) <input type="file" name="file" accept=".tfbackup" required></label>
   <label>Passphrase, if it is encrypted <input type="password" name="passphrase" autocomplete="off"></label>
   <button>Restore as a new workspace</button>
  </form>
  <p><small>Restoring never overwrites your current workspace. It creates a new workspace file, and TaskForge opens it the next time you start. Without encryption, anyone who can open the folder can read your client records.</small></p></section>`;
}

export function welcome({button}) {
  return `<div class="hero"><div><small>WELCOME</small><h2>Your practice, in one place</h2><span>Everything stays on this computer. Three steps get you going.</span></div>${button('go', 'Start here', 'Guide')}</div>
  <div class="welcome">
   <section class="card"><div class="eyebrow">Step 1</div><h2>Add your firm details</h2><p>Firm name, signing counsel and address appear on every letter.</p>${button('go', 'Firm settings', 'Settings', 'primary')}</section>
   <section class="card"><div class="eyebrow">Step 2</div><h2>Open your first matter</h2><p>Client intake runs a conflict check and creates the client and matter in one step.</p>${button('form', 'Client intake', 'intake', 'primary')}</section>
   <section class="card"><div class="eyebrow">Step 3</div><h2>Docket a date</h2><p>Enter a deadline with its source, or fill in a reporting letter and add its suggested dates.</p>${button('compose', 'New deadline', 'deadline||Related', 'primary')}</section>
  </div>
  <p class="notice"><b>Note:</b> TaskForge is an organizing tool, not legal advice and not a docketing authority. Every date it suggests is saved as Unverified: check it against the source before relying on it. ${button('go', 'What TaskForge is and is not', 'Guide', 'link')}</p>`;
}
