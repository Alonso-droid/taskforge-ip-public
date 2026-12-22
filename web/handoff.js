import {needsVerification} from './calendar.js';

function fold(line){
 let size=0,out='';
 const utf=new TextEncoder();
 for(const symbol of line){
  const n=utf.encode(symbol).length;
  if(size+n>75){out+='\r\n ';size=1}
  out+=symbol;size+=n;
 }
 return out;
}
function text(value){
 return String(value).replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,'\\$&');
}
export function events(items,includeTitle=false,now=new Date()){
 if(!items.length)throw Error('Choose an open deadline.');
 const stamp=now.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TaskForge IP//Calendar export//EN','CALSCALE:GREGORIAN'];
 for(const d of items){
  if(d.deleted||d.kind!=='deadline'||d.state!=='Open'||!/^[\w-]+$/.test(d.id)||!Number.isSafeInteger(d.version)||!/^\d{4}-\d\d-\d\d$/.test(d.due))throw Error('Select open calendar deadlines only.');
  const date=new Date(d.due+'T00:00:00Z');
  if(!Number.isFinite(+date)||date.toISOString().slice(0,10)!==d.due)throw Error('Check the date.');
  date.setUTCDate(date.getUTCDate()+1);
  const summary=(needsVerification(d)?'Review required - ':'')+(includeTitle?d.title:'Deadline');
  lines.push('BEGIN:VEVENT','UID:'+d.id+'@taskforge.invalid','DTSTAMP:'+stamp,'SEQUENCE:'+d.version,
   'DTSTART;VALUE=DATE:'+d.due.replaceAll('-',''));
  if(date.getUTCFullYear()<=9999)lines.push('DTEND;VALUE=DATE:'+date.toISOString().slice(0,10).replaceAll('-',''));
  lines.push('SUMMARY:'+text(summary),'CLASS:PRIVATE','TRANSP:TRANSPARENT','END:VEVENT');
 }
 return [...lines,'END:VCALENDAR'].map(fold).join('\r\n')+'\r\n';
}
export function mailLink(to,subject,body){
 if(to&&!/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(to))throw Error('Use one simple email address or leave it blank.');
 if(!subject.trim()||/[\x00-\x1f\x7f]/.test(subject)||!body.trim())throw Error('Enter a single-line subject and message.');
 const url='mailto:'+to.replaceAll('+','%2B')+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body.replace(/\r\n?|\n/g,'\r\n'));
 if(url.length>1800)throw Error('Message too long for a mail link. Use Copy message instead.');
 return url;
}
export function calendarDialog(items,{button,h}){
 return `<p>Export ${items.length} open deadline(s) as all-day events on their recorded dates. This creates a separate copy. Re-importing can create duplicates. Changes and closures do not sync.</p>
 <div class="eventlist">${items.map(x=>`<div><b>${h(x.due)}</b> · ${h(x.zone)} · ${h(x.title)} ${needsVerification(x)?'<span class="badge warn">Review required</span>':''}</div>`).join('')}</div>
 <label class="tick"><input type="checkbox" id="includeTitle"> Include record titles in the file</label>
 <p>By default, events say “Deadline” and carry a review flag when needed. The unencrypted file includes dates, record IDs and version numbers. Verify dates and calendar sharing before importing.</p>
 <details><summary>How to import the file</summary><p>Google Calendar on desktop → Settings → Import &amp; export. Proton Calendar on the web → Settings → All settings → Import/export. Outlook on the web → Add calendar → Upload from file. In other apps, look for Import iCalendar. Check the destination calendar and dates after import.</p></details>
 <div class="actions">${button('ics','Download .ics','','primary')}</div>`;
}
