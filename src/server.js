import {lookup} from "./research.js";
import {keyAction} from "./credentials.js";
import {office} from "./office.js";
import {appendFile,verifiedFile,maxSize} from './evidence.js';
import http from 'node:http';
import {readFileSync} from 'node:fs';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {readProfile,saveProfile} from './settings.js';
import {listBackups,backupAction,backupNow} from './backups.js';
import {readBilling,saveBilling,timeAction} from './billing.js';
import {reminderState,reminderAction} from './reminders.js';
import {offsiteState,offsiteAction,restoreFile} from './offsite.js';
import {watchState,watchAction} from './watch.js';
import {preview as importPreview,commit as importCommit} from './importer.js';
import {parseUniqueJson} from '../legacy/src/json.js';
import {safeError} from './workspace.js';
import {requireThat,Problem} from './validation.js';
import {readJob} from './oajobs.js';
const files=new Map(['index.html','app.css','studio.js','guide.js','library.js','handoff.js','practice.js','app.js','calendar.js','model.js','views.js','forms.js','forms-patent.js','forms-marks.js','forms-deals.js','forms-disputes.js','forms-europe.js','gaps.js','watch.js','references.js','oaread.js','oareview.js','letter.js','packs.js','appearance.js','document.js','time.js','timer.js'].map(name=>[
 name==='index.html'?'/':'/'+name,
 [name.endsWith('js')?'text/javascript':name.endsWith('css')?'text/css':'text/html',readFileSync(new URL('../web/'+name,import.meta.url))]
]));
files.set('/legacy/src/dates.js',['text/javascript',readFileSync(new URL('../legacy/src/dates.js',import.meta.url))]);
async function read(req){
 requireThat(req.headers['content-type']?.split(';')[0].trim().toLowerCase()==='application/json','JSON required',415);
 const chunks=[];
 let size=0;
 for await(const chunk of req){
  size+=chunk.length;
  requireThat(size<=1e6,'Body too large',413);
  chunks.push(chunk);
 }
 try{return parseUniqueJson(new TextDecoder('utf8',{fatal:true}).decode(Buffer.concat(chunks)))}
 catch{throw new Problem('Malformed or ambiguous JSON')}
}
export function startServer(store,{port=8787,host='127.0.0.1'}={}){
 requireThat(['localhost','127.0.0.1'].includes(host)&&Number.isInteger(port)&&port>=0&&port<=65535,'Use a valid loopback port');
 const token=randomBytes(32).toString('hex');
 const failures=[];
 const server=http.createServer({requestTimeout:15000,headersTimeout:10000},async(req,res)=>{
  const json=(status,body)=>{
   res.writeHead(status,{'content-type':'application/json; charset=utf-8'});
   res.end(JSON.stringify(body));
  };
  try{
   res.setHeader('Cache-Control','no-store');
   res.setHeader('X-Content-Type-Options','nosniff');
   res.setHeader('Referrer-Policy','no-referrer');
   res.setHeader('Cross-Origin-Resource-Policy','same-origin');
   res.setHeader('Content-Security-Policy',"default-src 'none'; connect-src 'self'; style-src 'self'; script-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
   const authority='127.0.0.1'+(req.socket.localPort===80?'':':'+req.socket.localPort);
   for(const key of ['host','origin','sec-fetch-site','authorization','content-type'])
    requireThat((req.headersDistinct[key]?.length??0)<=1,'Duplicate header');
   const {origin,host,authorization}=req.headers;
   const site=req.headers['sec-fetch-site'];
   requireThat(host===authority&&(origin===undefined||origin==='http://'+authority)&&
    (site===undefined||['none','same-origin'].includes(site)),'Forbidden',403);
   requireThat(/^\/[\w./-]*$/.test(req.url)&&!req.url.includes('..')&&!req.url.includes('//'),'Invalid path');
   if(req.method==='GET'&&files.has(req.url)){
    const [mime,content]=files.get(req.url);
    res.writeHead(200,{'content-type':mime+'; charset=utf-8'});
    return res.end(content);
   }
   // Constant-time token check. Repeated failures are slowed down so a local
   // process cannot guess the token quickly.
   const now=Date.now();
   while(failures.length&&now-failures[0]>60000)failures.shift();
   requireThat(failures.length<20,'Too many attempts. Wait a minute and open the address TaskForge printed.',429);
   const given=Buffer.from(String(authorization||'')),expected=Buffer.from('Bearer '+token);
   if(given.length!==expected.length||!timingSafeEqual(given,expected)){
    failures.push(now);
    throw new Problem('Open TaskForge with the address it printed when it started.',401);
   }
   if(req.url==='/api/profile'&&req.method==='GET')return json(200,readProfile(store.db));
   if(req.url==='/api/profile'&&req.method==='POST')return json(200,saveProfile(store,await read(req)));
   if(req.url==='/api/billing'&&req.method==='GET')return json(200,readBilling(store.db));
   if(req.url==='/api/billing'&&req.method==='POST')return json(200,saveBilling(store,await read(req)));
   if(req.url==='/api/time'&&req.method==='POST')return json(200,timeAction(store,await read(req)));
   if(req.url==='/api/reminders'&&req.method==='GET')return json(200,reminderState(store));
   if(req.url==='/api/reminders'&&req.method==='POST')return json(200,reminderAction(store,await read(req)));
   if(req.url==='/api/backups'&&req.method==='GET')return json(200,listBackups(store));
   if(req.url==='/api/backups'&&req.method==='POST')return json(200,backupAction(store,await read(req)));
   if(req.url==='/api/read-file'&&req.method==='POST')return json(200,readJob(store,await read(req)));
   if(req.url==='/api/watch'&&req.method==='GET')return json(200,await watchState(store));
   if(req.url==='/api/watch'&&req.method==='POST')return json(200,await watchAction(store,await read(req)));
   if(req.url==='/api/offsite'&&req.method==='GET')return json(200,await offsiteState(store));
   if(req.url==='/api/offsite'&&req.method==='POST')return json(200,await offsiteAction(store,await read(req)));
   // Restore from a backup file the user picks: bytes in, a new workspace out.
   if(req.url==='/api/offsite/restore'&&req.method==='POST'){
    requireThat(req.headers['content-type']==='application/octet-stream','Binary upload required',415);
    let passphrase='';
    try{passphrase=Buffer.from(String(req.headers['x-passphrase']||''),'base64').toString('utf8')}catch{throw new Problem('Invalid passphrase')}
    const parts=[];let size=0;
    for await(const part of req){size+=part.length;requireThat(size<=1024**3,'That file is larger than any TaskForge backup.',413);parts.push(part)}
    requireThat(req.complete,'Interrupted upload');
    return json(200,restoreFile(store,Buffer.concat(parts),passphrase));
   }
   if(req.url==='/api/storage'&&req.method==='GET'){
    const stats=store.db.prepare('SELECT count(*) versions,coalesce(sum(size),0) bytes FROM evidence').get();
    return json(200,{path:store.file,...stats,uspto:Boolean(process.env.USPTO_API_KEY)});
   }
   if(req.url==='/api/uspto-key'&&req.method==='POST')return json(200,await keyAction(await read(req)));
   if(req.url==='/api/lookup'&&req.method==='POST')return json(200,await lookup(await read(req)));
   if(req.url==='/api/office'&&req.method==='POST'){
    const input=await read(req);
    const bytes=office(input);
    res.writeHead(200,{'content-type':'application/octet-stream','content-disposition':'attachment; filename="Draft.'+input.format+'"'});
    return res.end(bytes);
   }
   // Spreadsheet import: the file arrives as bytes, like a document upload.
   const sheet=req.url.match(/^\/api\/import\/(matter|patent|trademark|deadline|organization|person)\/(preview|commit)$/);
   if(sheet&&req.method==='POST'){
    requireThat(req.headers['content-type']==='application/octet-stream','Binary upload required',415);
    requireThat(req.headersDistinct['x-file-name']?.length===1,'Filename required');
    let name,zone='';
    try{name=decodeURIComponent(req.headers['x-file-name']);zone=decodeURIComponent(req.headers['x-time-zone']||'')}catch{throw new Problem('Invalid filename')}
    requireThat(name.length<=255&&!/[\x00-\x1f]/.test(name),'Invalid filename');
    const parts=[];let size=0;
    for await(const part of req){size+=part.length;requireThat(size<=8*1024*1024,'Choose a file up to 8 MB.',413);parts.push(part)}
    requireThat(req.complete,'Interrupted upload');
    const input={kind:sheet[1],name,zone,buffer:Buffer.concat(parts)};
    return json(200,sheet[2]==='preview'?importPreview(store.db,input):importCommit(store,input,{beforeWrite:()=>{
     // A backup first, so an import can always be undone by a restore.
     if(store.db.prepare("SELECT value FROM settings WHERE key='mode'").get().value!=='demo'&&store.db.prepare('SELECT count(*) n FROM records').get().n)backupNow(store);
    }}));
   }
   const file=req.url.match(/^\/api\/files\/([\w-]+)\/([1-9]\d{0,8})$/);
   if(file&&req.method==='POST'){
    requireThat(req.headers['content-type']==='application/octet-stream','Binary upload required',415);
    requireThat(req.headersDistinct['x-file-name']?.length===1,'Filename required');
    let name;
    try{name=decodeURIComponent(req.headers['x-file-name'])}catch{throw new Problem('Invalid filename')}
    const parts=[];let size=0;
    for await(const part of req){
     size+=part.length;requireThat(size<=maxSize,'Maximum 16 MiB',413);parts.push(part);
    }
    requireThat(req.complete,'Interrupted upload');
    return json(200,appendFile(store,file[1],Number(file[2]),name,Buffer.concat(parts)));
   }
   if(file&&req.method==='GET'){
    const item=verifiedFile(store.db,file[1],Number(file[2]));
    res.writeHead(200,{'content-type':'application/octet-stream',
     'content-disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(item.name).replace(/'/g,'%27')});
    return res.end(item.content);
   }
   if(req.url==='/api/mode'&&req.method==='GET')
    return json(200,store.db.prepare("SELECT value FROM settings WHERE key='mode'").get());
   if(req.url==='/api/records'&&req.method==='GET')return json(200,store.all());
   if(req.url==='/api/records'&&req.method==='POST')return json(200,store.save(await read(req)));
   const match=req.url.match(/^\/api\/history\/([\w-]+)$/);
   if(match&&req.method==='GET')return json(200,store.history(match[1]));
   throw new Problem('Not found',404);
  }catch(e){
   const error=safeError(e);
   if(!res.headersSent&&!res.destroyed)json(error.status,{error:error.message});
  }
 });
 server.listen(port,'127.0.0.1');
 return {server,token};
}
