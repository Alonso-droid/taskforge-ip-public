import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {existsSync,linkSync,rmSync} from 'node:fs';
import {resolve} from 'node:path';
import {appId} from './schema.js';
import {Workspace} from './workspace.js';
import {inspect} from './recovery.js';
import {requireThat} from './validation.js';
import {isDeepStrictEqual} from 'node:util';

const kinds='task matter project organization person patent trademark asset deadline note question document assignment'.split(' ');
// Use a fresh file. No schema change is ever applied to the original.
export function upgradeCopy(source,destination){
 const target=resolve(destination);
 requireThat(['','-wal','-shm','-journal'].every(s=>!existsSync(target+s)),'Choose a new destination');
 const old=new DatabaseSync(resolve(source),{readOnly:true});
 const stage=target+'.partial-'+randomUUID();
 let w;
 try{
  old.exec('PRAGMA trusted_schema=OFF; BEGIN');
  requireThat(old.prepare('PRAGMA application_id').get().application_id===appId&&
   old.prepare('PRAGMA user_version').get().user_version===1,'Expected TaskForge IP schema 1');
  requireThat(old.prepare('PRAGMA integrity_check').get().integrity_check==='ok'&&!old.prepare('PRAGMA foreign_key_check').get(),'Invalid source');
  w=new Workspace(stage);
  w.atomic(()=>{
   w.db.exec('DELETE FROM settings');
   for(const name of ['migrations','settings','records',...kinds.map(k=>'ip_'+k),'links','history']){
    const query='SELECT * FROM '+name+' ORDER BY rowid';
    const rows=old.prepare(query).all();
    if(!rows.length)continue;
    const stmt=w.db.prepare('INSERT INTO '+name+' VALUES ('+Object.keys(rows[0]).map(()=>'?').join(',')+')');
    for(const row of rows)stmt.run(...Object.values(row));
    requireThat(isDeepStrictEqual(rows,w.db.prepare(query).all().filter(r=>name!=='migrations'||r.version===1)),'Verification failed for '+name);
   }
  });
  w.db.exec('PRAGMA wal_checkpoint(TRUNCATE); PRAGMA journal_mode=DELETE');
  w.close();w=null;
  const report=inspect(stage);
  linkSync(stage,target);
  return report;
 }finally{
  w?.close();old.close();
  for(const suffix of ['','-wal','-shm','-journal'])rmSync(stage+suffix,{force:true});
 }
}
