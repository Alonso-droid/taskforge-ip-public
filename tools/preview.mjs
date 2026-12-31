import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,basename} from 'node:path';
import {Workspace} from '../src/workspace.js';
import {seed} from '../src/demo.js';
const root=mkdtempSync(join(tmpdir(),'tf-preview-'));
const read=file=>readFileSync(new URL('../web/'+file,import.meta.url),'utf8');
let w,fixture;
try{
 w=new Workspace(join(root,'demo.sqlite'));seed(w);
 const data=w.all();
 fixture=JSON.stringify({data,log:Object.fromEntries(data.map(r=>[r.id,w.history(r.id)]))}).replaceAll('<','\\u003c');
}finally{w?.close();rmSync(root,{recursive:true,force:true})}
let js='const modules={};\n';
for(const file of ['../legacy/src/dates.js','model.js','calendar.js','time.js','views.js','gaps.js','watch.js','references.js','oaread.js','oareview.js','document.js','letter.js','practice.js','library.js','forms.js','forms-patent.js','forms-marks.js','forms-deals.js','forms-disputes.js','forms-europe.js','packs.js','appearance.js','studio.js','guide.js','handoff.js','timer.js','app.js']){
 const names=[];
 let s=read(file).replace(/^import \{(.+?)\} from '(.+?)';/gm,(_,items,path)=>`const {${items.replaceAll(' as ',':')}}=modules['${basename(path)}'];`)
 .replace(/^export (function|const) (\w+)/gm,(_,type,name)=>{names.push(name);return type+' '+name});
 if(file==='app.js'){
  s=s.replace(/async function exportOffice[\s\S]*?async function searchPublic/,'function exportOffice(){notify("Open TaskForge on your computer to export")} function downloadOffice(){notify("Open TaskForge on your computer to export")} async function searchPublic');s=s.replace(/async function importFile[\s\S]*?\n}\n/,"function importFile(){notify('Import requires the local app.')}\n");s=s.replace(/async function restoreOffsite[\s\S]*?\n}\n/,"function restoreOffsite(){notify('Restore requires the local app.')}\n");s=s.slice(0,s.indexOf('async function transfer'))+"function transfer(){notify('File actions require the local app.')}";
  s=s.replace(/const token=[\s\S]*?let month=/,()=>`const fixture=${fixture};const localStorage={getItem(){return null},setItem(){}};
 let month=`).replace(/async function api[\s\S]*?const queryActive/,`async function api(path='',body){
 if(path.includes('storage'))return {preview:true,path:'Offline preview · temporary page only',versions:4};
 if(path.includes('profile'))return {firm:'',counsel:'',address:'',email:'',phone:'',zone:''};
 if(path.includes('backups'))return {preview:true,items:[]};
 if(body)throw Error('Read-only preview. Open TaskForge on your computer to save.');
 if(path.includes('history'))return fixture.log[path.split('/').pop()];
 return path.includes('mode')?{value:'demo'}:fixture.data;
}
const queryActive`).replaceAll('Sample workspace','Read-only preview').replace("case 'export':{","case 'export':notify('Export requires the app.');break;case 'disabled':{");
 }
 js+="modules['"+basename(file)+"']=(()=>{\n"+s+"\nreturn {"+names.join(',')+"};})();\n";
}
if(/fetch\(|sessionStorage|<\/script/i.test(js))throw Error('Unexpected external code');
new Function(js);
const css=read('app.css')+'input[type=file]{display:none}.drop{display:none}body:before{content:"Read-only preview · Sample records · Open TaskForge on your computer to save changes";display:block;text-align:center;background:#233860;color:white;padding:6px;font-size:12px} @media(min-width:901px){body:before{margin-left:232px}}';
const html=read('index.html').replace(/<link rel=.*<\/script>/,()=>`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'"><style>${css}</style>`).replace('</body>',()=>'<script>'+js+'</script></body>');
writeFileSync(new URL('../TaskForge-IP-Preview.html',import.meta.url),html);
