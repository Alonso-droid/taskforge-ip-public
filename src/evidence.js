import {createHash} from 'node:crypto';
import {requireThat} from './validation.js';

export const maxSize=16*1024*1024;
export const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
export function validateFile(name,bytes){
 requireThat(typeof name==='string'&&name.length<=160&&name===name.trim()&&
  !/[\\/:*?"<>|\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/u.test(name)&&
  !/^(con|prn|aux|nul|com\d|lpt\d)\./i.test(name)&&!name.startsWith('.')&&
  /\.(pdf|txt|png|jpe?g)$/i.test(name),'Use a safe PDF, TXT, PNG or JPEG filename');
 requireThat(Buffer.isBuffer(bytes)&&bytes.length>0,'Empty file');
 requireThat(bytes.length<=maxSize,'Limit is 16 MiB',413);
 const ext=name.split('.').at(-1).toLowerCase();
 const magic={pdf:'255044462d',png:'89504e470d0a1a0a',jpg:'ffd8ff',jpeg:'ffd8ff'};
 if(ext==='txt'){
  try{new TextDecoder('utf8',{fatal:true}).decode(bytes)}
  catch{requireThat(false,'Expected UTF-8 plain text')}
  requireThat(!bytes.includes(0),'Expected plain text');
 }else requireThat(bytes.subarray(0,8).toString('hex').startsWith(magic[ext]),'File signature does not match extension');
}
export function metadata(db,id){
 return db.prepare('SELECT revision,name,digest,size,added FROM evidence WHERE document=? ORDER BY revision DESC').all(id).map(r=>({...r}));
}
export function verifiedFile(db,id,revision){
 const row=db.prepare('SELECT * FROM evidence WHERE document=? AND revision=?').get(id,revision);
 requireThat(row,'Version not found',404);
 requireThat(row.size===row.content.length&&digest(row.content)===row.digest,'Evidence integrity failure',500);
 validateFile(row.name,Buffer.from(row.content));
 return row;
}
export function appendFile(w,id,version,name,bytes){
 return w.atomic(()=>writeFileVersion(w,id,version,name,bytes));
}
export function writeFileVersion(w,id,version,name,bytes){
 requireThat(w.db.isTransaction,"Transaction required",500);
 validateFile(name,bytes);
 const hash=digest(bytes);
  const r=w.get(id);
  requireThat(!r.deleted&&r.kind==='document','Select an active document');
  requireThat(r.version===version,'Document changed. Reload and retry.',409);
  requireThat(!r.files.some(f=>f.digest===hash),'This document already contains these exact bytes.',409);
  const rev=r.files.length+1,at=new Date().toISOString();
  w.db.prepare('INSERT INTO evidence VALUES(?,?,?,?,?,?,?)').run(id,rev,name,hash,bytes.length,at,bytes);
  w.db.prepare('UPDATE records SET version=version+1,modified=? WHERE id=?').run(at,id);
  const result=w.get(id);
  w.db.prepare('INSERT INTO history(id,version,action,at,snapshot) VALUES(?,?,?,?,?)')
    .run(id,result.version,'file v'+rev,at,JSON.stringify(result));
  return result;
}
