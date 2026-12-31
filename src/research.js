import {only,requireThat,Problem} from './validation.js';

const clean=s=>String(s??'').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g,' ').trim().slice(0,500);
import {savedKey} from './credentials.js';
const patentFields={title:'inventionTitle',applicant:'firstApplicantName',grant:'patentNumber'};
export function plan(input){
 only(input,['provider','query','confirmed','field','author','journal','from','until','email']);
 const {provider,query,confirmed,field={uspto:'application',tsdr:'serial'}[provider]??'citation'}=input;
 requireThat(confirmed===true&&['crossref','uspto','tsdr','unpaywall'].includes(provider),'Confirm the provider and query');
 requireThat(typeof query==='string'&&query.trim()&&query.length<=180&&clean(query)===query,'Use 1–180 characters on one line');
 const filters=['author','journal','from','until'].filter(k=>Object.hasOwn(input,k));
 requireThat(provider==='unpaywall'||!Object.hasOwn(input,'email'),'Unexpected fields');
 if(provider==='unpaywall'){
  // Unpaywall asks each caller for an email address. It is the user's own,
  // typed in by them; TaskForge has none of its own.
  requireThat(!filters.length,'Remove literature filters');
  const doi=query.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,'');
  requireThat(/^10\.\d{4,9}\/\S+$/i.test(doi)&&!doi.split('/').some(p=>p==='.'||p==='..'),'Enter a DOI such as 10.1038/171737a0');
  requireThat(typeof input.email==='string'&&/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(input.email),'Enter your email address. Unpaywall asks for one with each look-up.');
  return {url:'https://api.unpaywall.org/v2/'+doi.split('/').map(encodeURIComponent).join('/')+'?email='+encodeURIComponent(input.email),doi,unpaywall:true};
 }
 if(provider==='tsdr'){
  requireThat(!filters.length,'Remove literature filters');
  requireThat(['serial','registration'].includes(field),'Choose serial or registration number');
  const number=query.replace(/[\s,]/g,'');
  requireThat(field==='serial'?/^\d{8}$/.test(number):/^\d{6,8}$/.test(number),field==='serial'?'Use the 8-digit serial number, for example 97123456':'Use the registration number, for example 6123456');
  return {url:'https://tsdrapi.uspto.gov/ts/cd/casestatus/'+(field==='serial'?'sn':'rn')+number+'/info.json',number,tsdr:field};
 }
 if(provider==='uspto'){
  requireThat(!filters.length,'Remove literature filters');
  const base='https://api.uspto.gov/api/v1/patent/applications/';
  if(field==='application'){
   requireThat(/^(?:\d{8}|\d{2}\/\d{3},?\d{3})$/.test(query),'Use eight digits or 12/345,678');
   const number=query.replace(/\D/g,'');
   return {url:base+number,number};
  }
  requireThat(typeof field==='string'&&Object.hasOwn(patentFields,field),'Choose a patent search field');
  requireThat(field==='grant'?/^\d{6,8}$/.test(query):/^[\p{L}\p{N} '&.,-]+$/u.test(query),'Use a numeric grant number or a simple public phrase.');
  const params=new URLSearchParams({q:'applicationMetaData.'+patentFields[field]+':"'+query+'"',limit:'8',fields:'applicationNumberText,applicationMetaData'});
  return {url:base+'search?'+params};
 }
 const base='https://api.crossref.org/works';
 if(field==='doi'){
  const doi=query.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,'');
  requireThat(!filters.length&&/^10\.\d{4,9}\/\S+$/i.test(doi)&&!doi.split('/').some(p=>p==='.'||p==='..'),'Enter a DOI such as 10.1038/171737a0');
  return {url:base+'/'+doi.split('/').map(encodeURIComponent).join('/'),doi};
 }
 requireThat(['citation','author'].includes(field),'Choose a literature field');
 const params=new URLSearchParams({rows:'8',select:'title,DOI,issued,container-title,author,type,volume,issue,page,publisher'});
 params.set('query.'+(field==='citation'?'bibliographic':field),query);
 const dates=[];
 for(const name of filters){
  const value=input[name];
  requireThat(typeof value==='string'&&value&&value.length<=120&&clean(value)===value,'Invalid filter');
  if(['from','until'].includes(name)){
   requireThat(/^[12]\d{3}$/.test(value),'Use four-digit years');
   dates.push(name+'-pub-date:'+value+(name==='from'?'-01-01':'-12-31'));
  }else{
   requireThat(field!==name,'Remove duplicate filter');
   params.set(name==='journal'?'query.container-title':'query.author',value);
  }
 }
 requireThat(!input.from||!input.until||input.from<=input.until,'Check publication year order');
 if(dates.length)params.set('filter',dates.join(','));
 return {url:base+'?'+params};
}
function hit(title,source,fields,asOf,record){
 const entries=Object.entries(fields).map(([label,v])=>[label,clean(v)]).filter(([,v])=>v);
 return {title:clean(title),source,asOf,entries,detail:entries.map(([k,v])=>k+' · '+v).join('\n'),...(record?{record}:{})};
}
// A date the portfolio can store, or nothing.
export const isoDay=v=>{const m=String(v??'').match(/^(\d{4}-\d{2}-\d{2})/);return m?m[1]:''};
const appNumber=digits=>/^\d{8}$/.test(digits)?digits.slice(0,2)+'/'+digits.slice(2,5)+','+digits.slice(5):digits;
// Structured fields for "Add to portfolio" and "Update record". Only facts
// the office reported; empty values are left out so they never erase data.
function recordFrom(kind,data,owner){
 const out={};
 for(const [k,v] of Object.entries(data)){const c=clean(v);if(c)out[k]=c}
 return {kind,data:out,owner:clean(owner)};
}
// TSDR's JSON nests the same facts at different depths depending on the
// case, so read each one by name wherever it first appears.
export function find(value,names,depth=0){
 if(!value||typeof value!=='object'||depth>8)return undefined;
 for(const name of names)if(value[name]!==undefined&&value[name]!==null&&typeof value[name]!=='object')return value[name];
 for(const child of Object.values(value)){const hit=find(child,names,depth+1);if(hit!==undefined)return hit}
 return undefined;
}
import {noteSent} from './sentlog.js';
export async function lookup(input,{request=fetch,key,readKey=savedKey,log=request===fetch?noteSent:()=>{}}={}){
 const {url,number,doi,tsdr,unpaywall}=plan(input);
 const patent=input.provider==='uspto',headers={Accept:'application/json'};
 if(patent){
  const credential=(key===undefined?process.env.USPTO_API_KEY:key)??await readKey('uspto');
  requireThat(credential,'No USPTO key saved yet. Open Research > US patents > USPTO key and paste your key.',409);
  headers['X-API-KEY']=credential;
 }
 if(tsdr){
  const credential=(key===undefined?process.env.USPTO_TSDR_API_KEY:key)||await readKey('tsdr');
  requireThat(credential,'No TSDR key saved yet. Open Research > Trademarks > TSDR key and paste your key.',409);
  headers['USPTO-API-KEY']=credential;
 }

 try{
  const response=await request(url,{headers,redirect:'error',signal:AbortSignal.timeout(12000)});
  if(patent||tsdr)log(patent?'uspto':'tsdr',url,'Research search you ran',response.status);
  if(!response.ok){
   await response.body?.cancel();
   if(response.status===404&&(number||doi))return [];
   throw new Problem('Provider returned HTTP '+response.status+'. Check credentials, quota and availability.',424);
  }
  const parts=[];let size=0;
  for await(const chunk of response.body){
   size+=chunk.length;
   requireThat(size<=4*1024*1024,'Provider response exceeds 4 MiB.',413);
   parts.push(chunk);
  }
  const raw=JSON.parse(Buffer.concat(parts).toString('utf8'));
  const asOf=new Date().toISOString();
  if(tsdr){
   const mark=raw?.trademarks?.[0]??raw;
   const serial=String(find(mark,['serialNumber','serialNum'])??'').replace(/\D/g,'');
   const registration=String(find(mark,['usRegistrationNumber','registrationNumber'])??'').replace(/\D/g,'');
   requireThat(serial&&(tsdr==='serial'?serial===number:registration.replace(/^0+/,'')===number.replace(/^0+/,'')),'Unrecognized trademark response. Verify at the provider.',424);
   const text=find(mark,['markElement','markVerbalElementText','markText'])||'(no word mark)';
   const status=find(mark,['extStatusDesc','statusDescExt','tm5StatusDesc','statusDesc','status']);
   const owner=find(mark?.parties??mark,['partyName','ownerName']);
   const fields={Mark:text,Status:status,'Status date':isoDay(find(mark,['statusDate'])),Filed:isoDay(find(mark,['filingDate'])),
    Registration:registration,'Registered':isoDay(find(mark,['usRegistrationDate','registrationDate'])),Owner:owner};
   return [hit(text,'USPTO TSDR · US serial '+serial,fields,asOf,recordFrom('trademark',{title:text,mark:text,jurisdiction:'US',office:'USPTO',
    application:serial,filed:fields.Filed,status,registration,registered:fields.Registered},owner))];
  }
  if(patent){
   const list=raw.patentFileWrapperDataBag??(raw.applicationNumberText?[raw]:null);
   requireThat(Array.isArray(list)&&(!number||list.length===1&&list[0].applicationNumberText===number),'Unrecognized patent response. Verify at the provider.',424);
   return list.slice(0,8).map(x=>{
    const m=x.applicationMetaData;
    requireThat(m?.inventionTitle&&x.applicationNumberText,'Unrecognized patent response',424);
    return hit(m.inventionTitle,'USPTO ODP · US '+clean(x.applicationNumberText),{
     Applicant:m.firstApplicantName,Filed:m.filingDate,Status:m.applicationStatusDescriptionText,
     'Status date':m.applicationStatusDate,Grant:m.patentNumber,'Grant date':m.grantDate,
     'First inventor':m.firstInventorName,Examiner:m.examinerNameText,'Art unit':m.groupArtUnitNumber
    },asOf,recordFrom('patent',{title:m.inventionTitle,jurisdiction:'US',office:'USPTO',application:appNumber(clean(x.applicationNumberText)),
     filed:isoDay(m.filingDate),status:m.applicationStatusDescriptionText,grantNumber:m.patentNumber,granted:isoDay(m.grantDate)},m.firstApplicantName));
   });
  }
  if(unpaywall){
   requireThat(String(raw.doi||'').toLowerCase()===doi.toLowerCase(),'DOI mismatch',424);
   const best=raw.best_oa_location;
   if(!raw.is_oa||!best)return [];
   const link=best.url_for_pdf||best.url_for_landing_page||best.url;
   requireThat(/^https?:\/\//.test(link||''),'Unrecognized Unpaywall response',424);
   return [{...hit(raw.title||doi,'Unpaywall · DOI '+doi,{Version:best.version,Licence:best.license,Host:best.host_type==='repository'?'Repository':best.host_type==='publisher'?'Publisher':best.host_type,Where:best.repository_institution||raw.journal_name},asOf),url:link}];
  }
  if(doi)requireThat(raw.message.DOI?.toLowerCase()===doi.toLowerCase(),'DOI mismatch',424);
  return (doi?[raw.message]:raw.message.items).slice(0,8).filter(x=>x.DOI&&x.title?.[0]).map(x=>{
   const authors=x.author||[];
   return hit(x.title[0],'Crossref · DOI '+clean(x.DOI),{
    Authors:authors.slice(0,5).map(a=>a.name||[a.given,a.family].filter(Boolean).join(' ')).join(', ')+(authors.length>5?' et al.':''),
    Journal:x['container-title']?.[0],Published:x.issued?.['date-parts']?.[0]?.join('-'),
    Volume:x.volume,Issue:x.issue,Pages:x.page,Type:x.type,Publisher:x.publisher
   },asOf);
  });
 }catch(e){
  if(e instanceof Problem)throw e;
  throw new Problem('Lookup unavailable. Check connectivity and provider availability.',424);
 }
}
