import {metadata} from './evidence.js';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {mkdirSync,existsSync,openSync,closeSync} from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {isDeepStrictEqual} from 'node:util';
import {types,shared} from '../web/model.js';
import {initialize,transaction} from './schema.js';
import {attributes,practiceRules,validateLinks,requireThat,only,Problem} from './validation.js';

export function location(){
 return path.resolve(process.env.TASKFORGE_DB||path.join(os.homedir(),'.taskforge-ip','workspace.sqlite'));
}
const now=()=>new Date().toISOString();
function insert(db,table,row){
 const keys=Object.keys(row);
 db.prepare('INSERT INTO '+table+' ('+keys.join(',')+') VALUES ('+keys.map(()=>'?').join(',')+')').run(...Object.values(row));
}
function update(db,table,id,row){
 db.prepare('UPDATE '+table+' SET '+Object.keys(row).map(k=>k+'=?').join(',')+' WHERE id=?').run(...Object.values(row),id);
}
export class Workspace{
 constructor(file=location()){
  this.file=path.resolve(file);
  mkdirSync(path.dirname(this.file),{recursive:true,mode:0o700});
  if(!existsSync(this.file)){
   try{closeSync(openSync(this.file,'wx',0o600))}catch(e){if(e.code!=='EEXIST')throw e}
  }
  this.db=new DatabaseSync(this.file,{timeout:5000});
  try{initialize(this.db)}catch(e){this.close();throw e}
 }
 close(){this.db.close()}
 atomic(fn){return transaction(this.db,fn)}
 get(id){
  requireThat(typeof id==='string','Invalid identifier');
  const r=this.db.prepare('SELECT * FROM records WHERE id=?').get(id);
  requireThat(r,'Record not found',404);
  requireThat(Object.hasOwn(types,r.kind),'Unknown type');
  const detail=this.db.prepare('SELECT * FROM ip_'+r.kind+' WHERE id=?').get(id);
  requireThat(detail,'Missing subtype',500);
  const links=this.db.prepare('SELECT target,role,basis FROM links WHERE owner=? ORDER BY rowid').all(id);
  return {...r,...detail,links,...(r.kind==='document'?{files:metadata(this.db,id)}:{})};
 }
 all(){
  return transaction(this.db,()=>this.db.prepare('SELECT id FROM records ORDER BY rowid').all().map(r=>this.get(r.id)),'DEFERRED');
 }
 history(id){
  return this.db.prepare('SELECT version,action,at,snapshot FROM history WHERE id=? ORDER BY version DESC').all(id)
   .map(h=>({...h,snapshot:JSON.parse(h.snapshot)}));
 }
 save(input){return this.atomic(()=>this.write(input))}
 // Internal batch primitive. Only the importer can supply original IDs and times.
 write(input,legacy){
  requireThat(this.db.isTransaction,'Transaction required',500);
  only(input,['id','kind','version','data','links','action']);
  const {id,kind,version,data={},action='save'}=input;
  const old=id===undefined?null:this.get(id);
  const type=old?.kind??kind;
  requireThat(typeof type==='string'&&Object.hasOwn(types,type),'Unknown record type');
  const key=old?.id??legacy?.id??randomUUID();
  const at=now();
  requireThat(old?version===old.version:version===undefined,'Record changed. Reload before editing.',409);
  requireThat(!old||kind===undefined||old.kind===kind,'Cannot change record type');
  requireThat(['save','archive','restore'].includes(action),'Unknown action');
  if(action!=='save'){
   requireThat(old&&Boolean(old.deleted)===(action==='restore')&&!input.data&&!input.links,'Invalid archive operation');
   requireThat(!(action==='archive'&&type==='deadline'&&old.state==='Open'),'Close or supersede the deadline first');
   if(action==='restore'&&type==='screening')practiceRules(this.db,type,key,old,old.links,old);
   update(this.db,'records',key,{deleted:Number(action==='archive'),version:version+1,modified:at});
  }else{
   requireThat(!old?.deleted,'Restore before editing');
   requireThat(!old||input.links!==undefined||Object.keys(data??{}).length>0,'Empty update');
   const links=validateLinks(this.db,key,type,input.links===undefined?old?.links??[]:input.links,old?.links??[]);
   const values=attributes(type,data,old??{},at);
   if(type==='deadline'&&old?.verification==='Verified'&&JSON.stringify(links)!==JSON.stringify(old.links)){
    Object.assign(values,{verification:'Unverified',reviewer:null,verifiedAt:null});
   }
   practiceRules(this.db,type,key,values,links,old);
   if(legacy)values.completedAt=legacy.completedAt;
   const base={modified:at,version:(old?.version??0)+1,deleted:0};
   const sub={};
   for(const [k,v] of Object.entries(values))(Object.hasOwn(shared,k)?base:sub)[k]=v;
   if(old){
    update(this.db,'records',key,base);
    update(this.db,'ip_'+type,key,sub);
    this.db.prepare('DELETE FROM links WHERE owner=?').run(key);
   }else{
    insert(this.db,'records',{id:key,kind:type,created:legacy?.createdAt??at,...base});
    insert(this.db,'ip_'+type,{id:key,...sub});
   }
   for(const l of links)insert(this.db,'links',{owner:key,...l});
  }
  const result=this.get(key);
  insert(this.db,'history',{id:key,version:result.version,action:legacy?'import':old?action:'create',at,snapshot:JSON.stringify(result)});
  return result;
 }
 // Task CLI commands apply a field delta to the current row under the lock.
 list(){return this.all().filter(r=>!r.deleted&&r.kind==='task').map(asTask)}
 add(title,opts){return asTask(this.save({kind:'task',data:{title,...opts}}))}
 changeTask(id,patch){
  const r=this.get(id);
  requireThat(r.kind==='task'&&!r.deleted,'Task not found',404);
  if(patch===undefined)return this.write({id,version:r.version,action:'archive'});
  only(patch,['done','title','priority','due','description']);
  const {done,...data}=patch;
  if(done!==undefined){
   requireThat(typeof done==='boolean','Boolean required');
   data.state=done?'Done':'Open';
  }
  return asTask(this.write({id,version:r.version,data}));
 }
 update(id,patch){requireThat(patch!==undefined,'Patch required');return this.atomic(()=>this.changeTask(id,patch))}
 remove(id){return this.atomic(()=>this.changeTask(id))}
 clear(expected){return this.atomic(()=>{
  const tasks=this.db.prepare("SELECT id FROM records WHERE kind='task' AND deleted=0").all();
  requireThat(isDeepStrictEqual(tasks.map(r=>r.id).sort(),expected.slice().sort()),'Task set changed. Review again.',409);
  for(const {id} of tasks)this.changeTask(id);
  return tasks.length;
 })}
 importTasks(tasks){
  return this.atomic(()=>{
   const before=this.db.prepare("SELECT count(*) n FROM ip_task").get().n;
   for(const t of tasks){
    const {title,description,priority,due,done}=t;
    const r=this.write({kind:'task',data:{title,description,priority,due,state:done?'Done':'Open'}},t);
    requireThat(isDeepStrictEqual(asTask(r),t),'Import mismatch for '+t.id);
   }
   requireThat(this.db.prepare('SELECT count(*) n FROM ip_task').get().n===before+tasks.length,'Count mismatch');
   return tasks.length;
  });
 }
}
export function asTask(r){
 const {id,title,description,priority,due,created,completedAt}=r;
 return {id,title,description,priority,due,done:r.state==='Done',createdAt:created,completedAt};
}
export function safeError(e){
 if(e instanceof Problem&&e.status<500)return e;
 if([5,6].includes(e.errcode&255))return new Problem('Database busy. Retry after the other writer finishes.',503);
 if((e.errcode&255)===19)return new Problem('Duplicate reference or invalid relationship. Check archived records too.',409);
 return new Problem('Workspace error. Inspect status and backups.',500);
}
