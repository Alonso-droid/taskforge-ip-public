// Stable SQL column keys. A schema change also requires a database migration.
const date = label => [label, 'date'];
const memo = label => [label, 'textarea'];
const pick = (label,...values) => [label,values];
const common = {jurisdiction:['Jurisdiction'], office:['Office'], application:['Application no.'],
  filed:date('Filing date'), status:['Reported status']};
const party = {aliases:['Aliases / former names'], email:['Email'], address:memo('Address')};
export const types = {
 task:['Task',{priority:pick('Priority','medium','high','low'), due:['Task due','due'],
   state:pick('Status','Open','Waiting','Blocked','Done'),completedAt:['Completed','system']}],
 matter:['Matter',{number:['Matter reference'], practice:['Practice / engagement'],status:pick('Stage','Active','On hold','Closed'),scope:memo('Scope / instructions')}],
 project:['Project',{phase:['Phase'],objectives:memo('Objectives'),deliverable:['Deliverable']}],
 organization:['Organization',{entity:['Entity type'],...party}],
 person:['Contact',{position:['Role / position'],...party}],
 patent:['Patent',{...common, form:['Application type'], publication:['Publication no.'],published:date('Publication date'),
  grantNumber:['Grant no.'], granted:date('Grant date'),kindCode:['Kind code'],family:['Family reference'],priorityDate:date('Priority date'),technology:['Technology']}],
 trademark:['Trademark',{...common,mark:['Mark text'],form:['Mark type'],registration:['Registration no.'],registered:date('Registration date'),
  basis:['Filing basis'],classes:['Classes'],goods:memo('Goods and services'),specimen:['Specimen reference'],renewal:date('Reported renewal date')}],
 asset:['Other IP asset',{category:['Category / right type'],jurisdiction:['Jurisdiction'],identifier:['External reference'],status:['Reported status'],protection:memo('Protection measures / metadata only')}],
 deadline:['Deadline',{category:['Deadline type'],due:date('Manual deadline'),zone:['IANA time zone'],jurisdiction:['Jurisdiction'],office:['Forum / office'],
  trigger:['Triggering event'],triggerDate:date('Event date'),basis:memo('Basis / extensions'),responsible:['Responsible person'],
  verification:pick('Verification','Unverified','Verified'),reviewer:['Verified by'],verifiedAt:['Verification time','system'],
  state:pick('Disposition','Open','Completed','Superseded'),evidence:['Completion evidence / replacement reference']}],
 note:['Note',{category:pick('Note type','Note','Meeting','Research','Decision','Instructions','Event','Issue')}],
 question:['Research question',{area:['Research area'],status:pick('Stage','Open','Investigating','Answered')}],
 event:['Prosecution event',{eventDate:date('Event date'),category:['Event type'],office:['Office'],reference:['Communication reference']}],
 fto:['FTO review',{product:['Product'],release:['Version / configuration'],territory:['Markets'],asOf:date('Search cutoff'),status:pick('Review stage','Scoping','Screening','Mapping','Review','Closed'),scope:memo('Scope and exclusions'),strategy:memo('Search strategy / databases')}],
 screening:['Patent screening',{status:pick('Disposition','Unreviewed','Chart claims','Monitor','Set aside'),asOf:date('Status checked'),claims:['Claims under review'],reason:memo('Screening rationale')}],
 element:['Claim element',{claim:['Claim no.'],position:['Element label'],language:memo('Claim language'),feature:memo('Product feature'),pinpoint:['Evidence pinpoint'],status:pick('Analyst mapping','Unassessed','Possible match','Difference','Uncertain')}],
 agreement:['Agreement',{category:pick('Agreement type','License','NDA','Collaboration','Other'),status:pick('Agreement stage','Draft','Negotiating','Active','Expired','Terminated'),effective:date('Effective date'),expires:date('End date'),territory:['Territory'],exclusivity:['Exclusivity'],scope:memo('Licensed rights and restrictions'),terms:memo('Commercial terms')}],
 obligation:['Obligation',{category:pick('Type','Reporting','Payment','Notice','Audit','Renewal','Other'),clause:['Clause'],responsible:['Responsible party'],amount:['Amount / currency or formula'],frequency:['Frequency / trigger'],state:pick('Status','Open','Waiting','Satisfied','Waived'),evidence:['Performance evidence / waiver']}],
 document:['Document',{reference:['Local reference / citation'],versionLabel:['Document version'],dated:date('Document date')}],
 assignment:['Assignment',{status:pick('Stage','Proposed','Executed','Submitted','Recorded','Disputed'),executed:date('Execution date'),effective:date('Effective date'),
  recorded:date('Recordation date'),jurisdiction:['Recordation jurisdiction'],recordation:['Recordation ID'],interest:memo('Transferred interests / exceptions'),outstanding:['Outstanding actions']}]
};
export const shared={title:['Title / name'],description:memo('Description / factual notes'),source:['Source / provenance'],assessment:memo('Professional assessment'),tags:['Tags'],sensitivity:pick('Handling','Standard','Restricted')};
export const roles=['Related','Client','Responsible','Member','Inventor','Applicant','Reported owner','Assignor','Assignee','Affected asset','Claims priority to','Continuation of','Divisional of','National phase of','Evidence','Supports','Follow-up','Concerns','Under review','Screened patent','Claim chart','Agreement','Licensor','Licensee','Counterparty','Licensed asset','Prosecution','CIP of','Foreign counterpart'];
export const assets=['patent','trademark','asset'];
export function fields(kind){return {...shared,...types[kind][1]}}
export function day(zone) {
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone||undefined,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 return ['year','month','day'].map(k=>parts.find(p=>p.type===k).value.padStart(2,'0')).join('-');
}

// Blank templates, one per kind. Every header here is recognised by
// mapColumns in src/importer.js.
export const importTemplates = {
  matter: ['Matter reference', 'Title', 'Client', 'Practice area', 'Stage', 'Notes'],
  patent: ['Title', 'Matter', 'Jurisdiction', 'Application no.', 'Filing date', 'Reported status', 'Application type', 'Publication no.', 'Grant no.', 'Grant date', 'Priority date', 'Family reference', 'Owner', 'Notes'],
  trademark: ['Mark', 'Matter', 'Jurisdiction', 'Application no.', 'Filing date', 'Reported status', 'Registration no.', 'Registration date', 'Classes', 'Filing basis', 'Goods and services', 'Reported renewal date', 'Owner', 'Notes'],
  deadline: ['Title', 'Due date', 'Time zone', 'Matter', 'Application no.', 'Deadline type', 'Responsible person', 'Basis', 'Triggering event', 'Event date', 'Notes'],
  organization: ['Name', 'Entity type', 'Email', 'Address', 'Notes'],
  person: ['Name', 'Organization', 'Role / position', 'Email', 'Address', 'Notes']
};
