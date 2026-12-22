import {writeFileVersion} from './evidence.js';
import {requireThat} from './validation.js';
export function seed(w){
 return w.atomic(()=>{
  requireThat(!w.db.prepare('SELECT 1 FROM records').get(),'Demo requires an empty workspace');
  w.db.exec("UPDATE settings SET value='demo' WHERE key='mode'");
  function add(kind,title,data={},...references){
   const links=references.map(([role,item])=>({role,target:item.id,basis:'Synthetic training file'}));
   return w.write({kind,data:{title,source:'Illustrative data only',...data},links});
  }
  const future=n=>new Date(Date.now()+86400000*n).toISOString().slice(0,10);
  const org=add('organization','Nacre Laboratories',{entity:'Research company'});
  const buyer=add('organization','Harbor Formulations',{entity:'Manufacturer'});
  const person=add('person','Alex Reed',{position:'Research lead'},['Member',org]);
  const matter=add('matter','Barrier film • US prosecution',{number:'NC-104',practice:'Patent prosecution'},['Client',org]);
  const prior=add('patent','Film-forming base',{jurisdiction:'US',application:'DEMO-P0',form:'Provisional',filed:'2025-01-14'});
  const pat=add('patent','Water-resistant barrier film',{jurisdiction:'US',application:'DEMO-P1',form:'Nonprovisional',filed:'2026-01-10',family:'Film • 01'},['Related',matter],['Inventor',person],['Claims priority to',prior]);
  const markCase=add('matter','Tideglass • clearance and filing',{number:'NC-207',practice:'Trademark'},['Client',org]);
  const mark=add('trademark','TIDEGLASS',{mark:'TIDEGLASS',jurisdiction:'US',classes:'003',goods:'Non-medicated skin preparations',application:'DEMO-T1',renewal:future(320)},['Applicant',org],['Related',markCase]);
  const event=add('note','Office action received',{category:'Event'},['Related',pat],['Related',matter]);
  const doc=add('document','Office action • reference',{reference:'Synthetic file OA-01'},['Supports',event]);
  const dl=add('deadline','Review response date',{category:'Response',zone:'America/New_York',due:future(6),jurisdiction:'US',responsible:'Alex Reed',basis:'Training scenario only'},['Related',matter],['Concerns',pat],['Evidence',doc]);
  add('task','Outline response options',{priority:'high',due:future(2)},['Related',dl],['Related',matter]);
  const transaction=add('assignment','Film portfolio transfer',{interest:'Draft schedule • scope under review',outstanding:'Confirm signatures and exceptions'},['Assignor',org],['Assignee',buyer],['Affected asset',pat],['Affected asset',mark]);
  add('task','Request signed transfer schedule',{state:'Waiting'},['Follow-up',transaction]);
  add('deadline','Check outstanding signatures',{due:future(-1),zone:'UTC',category:'Internal',basis:'Example internal calendar',verification:'Verified',reviewer:'Demo reviewer'},['Related',transaction]);
  add('asset','Process inventory • metadata only',{category:'Confidential know-how',sensitivity:'Restricted'},['Related',org]);
  add('project','Launch review',{objectives:'Collect supporting evidence'},['Related',markCase]);
  add('question','Which product variants need clearance?');
  add('task','Review new research requests');
  const priority=add('patent','Humidity barrier • blend platform',{jurisdiction:'US',application:'DEMO-P2',form:'Provisional',filed:'2025-04-02',family:'Film • 01'});
  w.write({id:pat.id,version:pat.version,links:[...pat.links,{target:priority.id,role:'Claims priority to',basis:'Synthetic priority statement'}]});
  const intl=add('patent','Water-resistant barrier film • PCT',{jurisdiction:'WO',application:'DEMO-WO',form:'PCT',filed:'2026-01-11',family:'Film • 01'},['Claims priority to',prior],['Claims priority to',priority]);
  add('event','Search report',{eventDate:'2026-08-11',category:'International search',office:'Demo authority'},['Prosecution',intl],['Evidence',doc]);
  add('event','First examination report',{eventDate:'2026-11-23',category:'Office action',office:'US'},['Prosecution',pat],['Evidence',doc],['Related',dl]);
  const instrument=add('document','Film portfolio • transfer schedule',{reference:'Schedule A',dated:'2026-10-04'},['Supports',transaction]);
  const studio=add('organization','Coastline Research',{entity:'Research collaborator'});
  add('assignment','Initial rights transfer',{status:'Recorded',effective:'2025-05-02',executed:'2025-05-06',recorded:'2025-06-02',recordation:'SIM-0412',interest:'Original filing and related rights'},['Assignor',studio],['Assignee',org],['Affected asset',pat],['Evidence',instrument]);
  const ref=add('patent','Flexible coating compositions',{jurisdiction:'US',grantNumber:'SIM-825',filed:'2022-07-18',status:'Needs status check'});
  const product=add('fto','Tideglass launch review',{product:'Barrier serum',release:'Pilot 03',territory:'US · CA',asOf:'2026-12-10',status:'Mapping',scope:'Leave-on formulations only',strategy:'Film formation and dispersion terms. Illustrative records only.'},['Client',buyer],['Related',matter]);
  const screen=add('screening','Coating claims',{status:'Chart claims',claims:'1, 6',reason:'Compare film composition and process.'},['Under review',product],['Screened patent',ref]);
  add('screening','Base formulation',{status:'Monitor',claims:'Pending',reason:'Check publication status'},['Under review',product],['Screened patent',prior]);
  const notes=add('document','Pilot 03 • evaluation notes',{reference:'Lab simulation 03',dated:'2026-12-05'});
  add('element','Film component',{claim:'1',position:'1a',language:'a flexible film-forming layer',feature:'Polymer blend in pilot batch',status:'Possible match',pinpoint:'Pilot notes v1, line 1'},['Claim chart',screen],['Evidence',notes]);
  add('element','Dispersion step',{claim:'1',position:'1b',language:'an aqueous dispersion',feature:'Carrier identity requires confirmation',status:'Uncertain',pinpoint:'Pilot notes v1, line 2'},['Claim chart',screen],['Evidence',notes]);
  add('task','Confirm pilot batch carrier',{priority:'high',due:future(3)},['Follow-up',product]);
  const license=add('agreement','Tideglass • field-of-use license',{effective:'2026-06-01',expires:'2029-06-01',territory:'US',exclusivity:'Non-exclusive',status:'Active',scope:'Personal care products',terms:'Quarterly reporting under section 4'},['Licensor',org],['Licensee',buyer],['Licensed asset',mark],['Licensed asset',pat]);
  const report=add('obligation','Quarterly sales report',{clause:'4.1',frequency:'Quarterly',responsible:'A. Reed'},['Agreement',license]);
  add('obligation','Royalty reconciliation',{category:'Payment',clause:'4.2',frequency:'Quarterly',amount:'See fictional schedule B',responsible:'Finance'},['Agreement',license]);
  add('deadline','Submit license report',{category:'Contractual',zone:'America/New_York',due:future(12),basis:'Manually entered training date',jurisdiction:'US',responsible:'A. Reed',verification:'Verified',reviewer:'QA'},['Related',report]);
  add('task','Request quarterly figures',{due:future(5)},['Follow-up',report]);

 writeFileVersion(w,notes.id,1,'pilot-notes.txt',Buffer.from('Pilot batch contains a polymer blend.\nCarrier identity unconfirmed.\nSynthetic example only.'));
 writeFileVersion(w,instrument.id,1,'schedule.txt',Buffer.from('Example schedule A. Review copy.'));
 writeFileVersion(w,instrument.id,2,'schedule.txt',Buffer.from('Example schedule A. Revised list of rights. No legal effect.'));
 writeFileVersion(w,doc.id,1,'communication.txt',Buffer.from('Fictional training document. No official correspondence.'));
 return 'Created synthetic workspace';
 });
}
