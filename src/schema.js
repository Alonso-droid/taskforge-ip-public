import {readFileSync} from 'node:fs';
export const appId=1413892432;
const schema2=readFileSync(new URL('./migrations/002.sql',import.meta.url),'utf8');
export function transaction(db,fn,mode='IMMEDIATE'){
 db.exec('BEGIN '+mode);
 try {const result=fn();db.exec('COMMIT');return result}
 catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
}
export function identify(db){
 const id=db.prepare('PRAGMA application_id').get().application_id;
 const version=db.prepare('PRAGMA user_version').get().user_version;
 if(id!==appId||version!==2)throw Error('Unknown workspace or unsupported schema. Use upgrade-copy for schema 1.');
}
export function initialize(db){
 db.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA trusted_schema=OFF; PRAGMA synchronous=FULL');
 if(!db.prepare('PRAGMA foreign_keys').get().foreign_keys)throw Error('Foreign keys required');
 transaction(db,()=>{
  if(!db.prepare("SELECT 1 FROM sqlite_schema LIMIT 1").get() && !db.prepare('PRAGMA application_id').get().application_id && !db.prepare('PRAGMA user_version').get().user_version){
   db.exec(schema2);
   db.prepare('INSERT INTO migrations VALUES(2,?)').run(new Date().toISOString());
   db.exec('PRAGMA application_id='+appId+'; PRAGMA user_version=2');
  }
  identify(db);
 });
 db.exec('PRAGMA journal_mode=WAL');
}
