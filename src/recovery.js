import {DatabaseSync} from 'node:sqlite';
import {createHash,randomUUID} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync,renameSync,chmodSync,copyFileSync,constants,linkSync,unlinkSync} from 'node:fs';
import path from 'node:path';
import {TaskStore} from '../legacy/src/store.js';
import {parseUniqueJson} from '../legacy/src/json.js';
import {openSync,readSync,closeSync} from 'node:fs';
import {verifiedFile} from './evidence.js';
import {identify} from './schema.js';
import {requireThat,only,attributes} from './validation.js';
import {types} from '../web/model.js';
const digest=data=>createHash('sha256').update(data).digest('hex');
function fileDigest(file){
 const hash=createHash('sha256'),buffer=Buffer.alloc(1024*1024),fd=openSync(file,'r');
 try{
  let n;
  while((n=readSync(fd,buffer,0,buffer.length,null)))hash.update(buffer.subarray(0,n));
  return hash.digest('hex');
 }finally{closeSync(fd)}
}
const bytes=file=>readFileSync(file);
const keys=['id','title','description','priority','due','done','createdAt','completedAt'];
export async function preview(file,workspace){
 requireThat(workspace.db.prepare("SELECT value FROM settings WHERE key='mode'").get().value==='personal','Use a separate non-demo database to import');
 const raw=bytes(file);
 const parsed=parseUniqueJson(new TextDecoder('utf-8',{fatal:true}).decode(raw));
 only(parsed,['tasks','nextId']);
 const rows=await new TaskStore(file).list();
 requireThat(raw.equals(bytes(file))&&JSON.stringify(parsed.tasks)===JSON.stringify(rows),'Source changed. Preview again.');
 const issues=[];
 rows.forEach((r,i)=>{
  try{
   only(r,keys);
   const {title,description,due,priority}=r;
   const cleaned=attributes('task',{title,description,due,priority});
   requireThat(cleaned.title===title&&cleaned.due===due,'Normalization would change values');
   requireThat(!workspace.db.prepare('SELECT 1 FROM records WHERE id=?').get(r.id),'ID already exists');
  }catch(e){issues.push('Row '+(i+1)+': '+e.message)}
 });
 requireThat(issues.length===0,issues.join('\n'));
 return {raw,rows,report:{count:rows.length,sha256:digest(raw),calendarMidnights:rows.filter(t=>t.due?.endsWith('T00:00:00')).length}};
}
export function inspect(file){
 requireThat(existsSync(file),'Missing database');
 const db=new DatabaseSync(file,{readOnly:true});
 try{
  db.exec('PRAGMA trusted_schema=OFF; PRAGMA foreign_keys=ON; BEGIN');
  identify(db);
  requireThat(db.prepare('PRAGMA integrity_check').get().integrity_check==='ok'&&!db.prepare('PRAGMA foreign_key_check').get(),'Integrity check failed');
  for(const k of Object.keys(types)){
   requireThat(!db.prepare('SELECT 1 FROM records r LEFT JOIN ip_'+k+' s ON s.id=r.id WHERE r.kind=? AND s.id IS NULL').get(k),'Missing detail row');
  }
  requireThat(!db.prepare('SELECT 1 FROM records r LEFT JOIN history h ON r.id=h.id AND r.version=h.version WHERE h.seq IS NULL').get(),'Missing history');
  const files=db.prepare('SELECT document,revision FROM evidence').all();
  for(const f of files)verifiedFile(db,f.document,f.revision);
  for(const doc of db.prepare("SELECT id FROM records WHERE kind='document'").all()){
   const snapshot=JSON.parse(db.prepare('SELECT snapshot FROM history WHERE id=? ORDER BY version DESC LIMIT 1').get(doc.id).snapshot);
   const actual=db.prepare('SELECT revision,name,digest,size,added FROM evidence WHERE document=? ORDER BY revision DESC').all(doc.id);
   requireThat(JSON.stringify(snapshot.files??[])===JSON.stringify(actual),'Missing or mismatched evidence');
  }
  return {schema:2,fileVersions:files.length,mode:db.prepare("SELECT value FROM settings WHERE key='mode'").get().value,records:db.prepare('SELECT count(*) n FROM records').get().n,
   archived:db.prepare('SELECT count(*) n FROM records WHERE deleted').get().n,
   links:db.prepare('SELECT count(*) n FROM links').get().n,
   changes:db.prepare('SELECT count(*) n FROM history').get().n};
 }finally{db.close()}
}
export function backup(workspace,destination,source){
 const dir=path.resolve(destination);
 requireThat(!existsSync(dir),'Choose a new backup folder');
 const temp=dir+'.partial-'+randomUUID();
 mkdirSync(temp,{mode:0o700});
 const file=path.join(temp,'snapshot.sqlite');
 workspace.db.prepare('VACUUM INTO ?').run(file);
 chmodSync(file,0o600);
 const manifest={...inspect(file),created:new Date().toISOString(),sha256:fileDigest(file)};
 if(source){
  writeFileSync(path.join(temp,'original.json'),source,{flag:'wx',mode:0o600});
  manifest.original=digest(source);
 }
 writeFileSync(path.join(temp,'manifest.json'),JSON.stringify(manifest,null,2),{flag:'wx',mode:0o600});
 renameSync(temp,dir);
 return manifest;
}
export function restore(dir,destination){
 const manifest=parseUniqueJson(readFileSync(path.join(dir,'manifest.json'),'utf8'));
 const file=path.join(dir,'snapshot.sqlite');
 if(manifest.original)requireThat(manifest.original===digest(bytes(path.join(dir,'original.json'))),'Source backup mismatch');
 const target=path.resolve(destination);
 requireThat(['','-wal','-shm','-journal'].every(s=>!existsSync(target+s)),'Restore only to a new path');
 const stage=target+'.partial-'+randomUUID();
 copyFileSync(file,stage,constants.COPYFILE_EXCL);
 try{
  chmodSync(stage,0o600);
  requireThat(manifest.sha256===fileDigest(stage),'Snapshot checksum mismatch');
  const report=inspect(stage);
  for(const [k,v] of Object.entries(report))requireThat(manifest[k]===v,'Snapshot mismatch: '+k);
  linkSync(stage,target); // create exclusively without replacing another workspace
  return report;
 }finally{unlinkSync(stage)}
}
export async function migrate(workspace,file,folder,hash){
 const {raw,rows,report}=await preview(file,workspace);
 requireThat(hash===report.sha256,'Preview hash mismatch');
 backup(workspace,folder,raw);
 requireThat(raw.equals(bytes(file)),'Source changed before import');
 return {imported:workspace.importTasks(rows),verifiedFields:keys,backup:folder};
}
