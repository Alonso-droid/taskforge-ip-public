import {execFile,spawnSync} from 'node:child_process';
import {promisify} from 'node:util';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {rmSync} from 'node:fs';
import {Problem} from './validation.js';

// Two separate free USPTO keys: the Open Data Portal key for patents
// (data.uspto.gov) and the TSDR key for trademark status
// (account.uspto.gov/api-manager). Each has its own entry in the
// operating system's secret store and its own environment override.
export const services={
 uspto:{id:'org.taskforge.ip.uspto',account:'uspto',file:'uspto.dpapi',env:'USPTO_API_KEY',label:'USPTO'},
 tsdr:{id:'org.taskforge.ip.tsdr',account:'tsdr',file:'tsdr.dpapi',env:'USPTO_TSDR_API_KEY',label:'USPTO TSDR'},
 // The off-site backup passphrase, stored base64url-encoded (see src/offsite.js).
 backup:{id:'org.taskforge.ip.backup',account:'backup',file:'backup.dpapi',env:'TASKFORGE_BACKUP_PASSPHRASE',label:'backup passphrase'}
};
const service=name=>{if(!Object.hasOwn(services,name))throw new Problem('Unknown key',400);return services[name]};
const fileFor=name=>join(homedir(),'.taskforge-ip',service(name).file);
export function command(action,platform=process.platform,name='uspto'){
 if(!['set','get','remove'].includes(action))throw Error('Invalid action');
 const {id,account,label}=service(name);
 if(platform==='darwin')return ['/usr/bin/security',({set:'add',get:'find',remove:'delete'})[action]+'-generic-password','-a',account,'-s',id,...(action==='set'?['-U','-w']:action==='get'?['-w']:[])];
 if(platform==='linux')return ['/usr/bin/secret-tool',...({set:['store','--label=TaskForge IP '+label],get:['lookup'],remove:['clear']}[action]),'service',id,'account',account];
 if(platform!=='win32'||action==='remove')throw Error('No supported secret service');
 const script=action==='set'?`
 $value=Read-Host 'USPTO API key' -AsSecureString
 if (!$value.Length) {exit 1}
 $blob=ConvertFrom-SecureString -SecureString $value
 [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($env:TF_SECRET)) | Out-Null
 $temp=$env:TF_SECRET+'.'+[guid]::NewGuid()
 [IO.File]::WriteAllText($temp,$blob)
 Move-Item -LiteralPath $temp -Destination $env:TF_SECRET -Force`:
 `$value=ConvertTo-SecureString ([IO.File]::ReadAllText($env:TF_SECRET))
 [Console]::Write([System.Net.NetworkCredential]::new('', $value).Password)`;
 return [join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe'),'-NoProfile','-Command',"$ErrorActionPreference='Stop';"+script];
}
// Windows PowerShell 5.1 fails to load its own modules when it inherits a
// PSModulePath set by PowerShell 7 (for example when TaskForge was started
// from a pwsh terminal), so children get the environment without it.
function childEnv(extra={},name='uspto'){
 const env={...process.env,...extra,TF_SECRET:fileFor(name)};
 for(const k of Object.keys(env))if(k.toLowerCase()==='psmodulepath')delete env[k];
 return env;
}
export async function savedKey(name='uspto'){
 try{
  const [app,...args]=command('get',process.platform,name);
  const {stdout}=await promisify(execFile)(app,args,{timeout:8000,maxBuffer:8192,windowsHide:true,env:childEnv({},name)});
  return stdout.trim();
 }catch{return ''}
}
export function manage(action,name='uspto'){
 if(!['set','remove'].includes(action)||!process.stdin.isTTY)throw Error('Use an interactive terminal and choose set or remove.');
 if(process.platform==='win32'&&action==='remove')return rmSync(fileFor(name),{force:true});
 const [app,...args]=command(action,process.platform,name);
 const result=spawnSync(app,args,{stdio:'inherit',env:childEnv({},name)});
 if(result.status!==0)throw Error('Credential operation failed. Check your OS credential service and permissions.');
}

// ---------- Saving the key from the app (no terminal) ----------
// The key reaches the local server once, over the loopback connection that
// already needs the session token, and goes straight to the operating
// system's own secret store through standard input. It is never written to
// the workspace, a backup, a log or a command line.
export const keyPattern=/^[A-Za-z0-9._~-]{16,200}$/;
export function storeCommand(platform=process.platform,name='uspto'){
 const {id,account,label}=service(name);
 if(platform==='darwin')return {app:'/usr/bin/security',args:['-i'],input:key=>`add-generic-password -a ${account} -s ${id} -U -w "${key}"\n`};
 if(platform==='linux')return {app:'/usr/bin/secret-tool',args:['store','--label=TaskForge IP '+label,'service',id,'account',account],input:key=>key};
 if(platform==='win32')return {app:command('get','win32')[0],args:['-NoProfile','-NonInteractive','-Command',`$ErrorActionPreference='Stop'
 $plain=$env:TF_KEY
 if (!$plain.Length) {exit 1}
 $blob=ConvertFrom-SecureString -SecureString (ConvertTo-SecureString $plain -AsPlainText -Force)
 [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($env:TF_SECRET)) | Out-Null
 $temp=$env:TF_SECRET+'.'+[guid]::NewGuid()
 [IO.File]::WriteAllText($temp,$blob)
 Move-Item -LiteralPath $temp -Destination $env:TF_SECRET -Force`],input:()=>'',env:key=>({TF_KEY:key})};
 throw Error('No supported secret service');
}
function run(app,args,input,extra={},name='uspto'){
 return new Promise((resolve,reject)=>{
  const child=execFile(app,args,{timeout:15000,maxBuffer:65536,windowsHide:true,env:childEnv(extra,name)},(error,stdout,stderr)=>error?reject(Object.assign(error,{detail:String(stderr).slice(0,2000)})):resolve());
  child.stdin.on('error',()=>{});
  child.stdin.end(input);
 });
}
// Store any secret value (already in a safe character set) under a service.
export async function storeSecret(name,value,{runner=run,platform=process.platform}={}){
 const {app,args,input,env}=storeCommand(platform,name);
 await runner(app,args,input(value),env?.(value),name);
}
const failed=()=>new Problem('Your computer’s secure key storage did not accept the key. On Linux, install a keyring such as GNOME Keyring. You can still use the USPTO-Key launcher in the app folder.',409);
export async function keyAction(input,{runner=run,platform=process.platform,read=savedKey}={}){
 const action=input?.action;
 if(!['save','remove','status'].includes(action)||Object.keys(input).some(k=>!['action','key','service'].includes(k)))throw new Problem('Choose save, remove or status',400);
 const name=input.service??'uspto';
 if(!['uspto','tsdr'].includes(name))throw new Problem('Unknown key',400);
 const {env:variable,label}=service(name);
 const environment=Boolean(process.env[variable]);
 if(action==='status'){const {readSent}=await import('./sentlog.js');return {saved:Boolean(await read(name)),environment,sent:readSent(name).slice(0,20)}}
 if(action==='save'){
  const key=typeof input.key==='string'?input.key.trim():'';
  if(!keyPattern.test(key))throw new Problem('That does not look like a '+label+' API key. Paste only the key: letters and numbers, no spaces.',400);
  const {app,args,input:feed,env}=storeCommand(platform,name);
  try{await runner(app,args,feed(key),env?.(key),name)}catch(e){throw Object.assign(failed(),{detail:e.detail})}
  return {saved:true,environment};
 }
 if(input.key!==undefined)throw new Problem('Unexpected fields',400);
 if(platform==='win32')rmSync(fileFor(name),{force:true});
 else{
  const [app,...args]=command('remove',platform,name);
  try{await runner(app,args,'',{},name)}catch{/* nothing saved */}
 }
 return {saved:false,environment};
}
