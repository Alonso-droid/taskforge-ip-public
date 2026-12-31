import {letterLayout, letterHtml} from './letter.js';
// Forms and letters: structured legal forms with merge fields, alternative
// paragraphs and suggested (always unverified) docket dates.
//
// Template syntax used in each form body:
//   {{key}}               value of a field, or [FIELD LABEL] when empty
//   {{?key}}...{{/key}}   include the text only when the field has a value
//   {{!key}}...{{/key}}   include the text only when the field is empty
//   {{choice:id}}         the option the user picked for a choice
//   **text**              bold in the Word export
//   # Heading             heading line
// Pure functions only. Safe to import from Node tests and the browser.
import {escapeHtml as h,related} from './views.js';

// ---------- Dates ----------

const iso = /^(\d{4})-(\d{2})-(\d{2})$/;

export function addMonths(value, months) {
  const m = iso.exec(value || '');
  if (!m) return '';
  const year = Number(m[1]), month = Number(m[2]) - 1 + months, dayOfMonth = Number(m[3]);
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const d = new Date(Date.UTC(year, month, Math.min(dayOfMonth, last)));
  return d.toISOString().slice(0, 10);
}

export function addDays(value, days) {
  if (!iso.test(value || '')) return '';
  const d = new Date(value + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// US federal holidays (5 U.S.C. § 6103) with Saturday/Sunday observance.
// Inauguration Day and closures announced by the Office are not included.
function nth(year, month, weekday, n) {
  const d = new Date(Date.UTC(year, month, 1));
  while (d.getUTCDay() !== weekday) d.setUTCDate(d.getUTCDate() + 1);
  d.setUTCDate(d.getUTCDate() + 7 * (n - 1));
  return d;
}
function lastWeekday(year, month, weekday) {
  const d = new Date(Date.UTC(year, month + 1, 0));
  while (d.getUTCDay() !== weekday) d.setUTCDate(d.getUTCDate() - 1);
  return d;
}
function observed(d) {
  const o = new Date(d);
  if (o.getUTCDay() === 6) o.setUTCDate(o.getUTCDate() - 1);
  if (o.getUTCDay() === 0) o.setUTCDate(o.getUTCDate() + 1);
  return o;
}
export function federalHolidays(year) {
  const fixed = [[0, 1], [5, 19], [6, 4], [10, 11], [11, 25]].map(([m, d]) => observed(new Date(Date.UTC(year, m, d))));
  const floating = [nth(year, 0, 1, 3), nth(year, 1, 1, 3), lastWeekday(year, 4, 1), nth(year, 8, 1, 1), nth(year, 9, 1, 2), nth(year, 10, 4, 4)];
  const nextNewYear = observed(new Date(Date.UTC(year + 1, 0, 1)));
  return new Set([...fixed, ...floating, nextNewYear].map(d => d.toISOString().slice(0, 10)).filter(s => s.startsWith(String(year))));
}

// Roll forward past weekends and US federal holidays (35 U.S.C. § 21(b)).
export function nextBusinessDay(value) {
  if (!iso.test(value || '')) return '';
  const d = new Date(value + 'T00:00:00Z');
  const closed = () => d.getUTCDay() === 0 || d.getUTCDay() === 6 || federalHolidays(d.getUTCFullYear()).has(d.toISOString().slice(0, 10));
  while (closed()) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
export const due = (value, months) => nextBusinessDay(addMonths(value, months));

// Last day of the month that contains the date (EPO renewal fees, EPC Rule 51).
export function endOfMonth(value) {
  const m = iso.exec(value || '');
  if (!m) return '';
  return new Date(Date.UTC(Number(m[1]), Number(m[2]), 0)).toISOString().slice(0, 10);
}
// The later of two dates, for "whichever expires later" periods (PCT Rules 46.1, 54bis.1).
export const later = (...dates) => dates.every(d => iso.test(d || '')) ? dates.sort().at(-1) : '';

export function longDate(value) {
  if (!iso.test(value || '')) return value || '';
  return new Intl.DateTimeFormat('en-US', {timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric'})
    .format(new Date(value + 'T00:00:00Z'));
}

// ---------- Field helpers ----------

export const text = (key, label, extra = {}) => ({key, label, type: 'text', ...extra});
export const date = (key, label, extra = {}) => ({key, label, type: 'date', ...extra});
export const memo = (key, label, extra = {}) => ({key, label, type: 'textarea', ...extra});
export const pick = (key, label, options, extra = {}) => ({key, label, type: 'select', options, ...extra});
export const yesNo = (key, label, extra = {}) => pick(key, label, ['', 'No', 'Yes'], extra);

export const areas = ['Patent', 'Trademark', 'Copyright', 'Trade secret', 'Licensing or transaction', 'Dispute or enforcement'];

// How the document goes out. "Email" drops the printed letterhead and
// address block and signs off like an email; the letter versions print in
// full and can be saved as PDF.
export const sendOptions = ['Letter by mail', 'Letter as PDF attachment', 'Email', 'Letter by courier', 'Client portal'];
export const letterFields = [
  pick('delivery', 'Send as', sendOptions, {group: 'Letter',
    help: 'Email: no letterhead or address block, email sign-off. Letter: full letterhead, signature line; print it or save it as PDF.'}),
  date('letterDate', 'Date', {group: 'Letter', today: true}),
  text('counsel', 'Signing counsel', {group: 'Letter', from: 'counsel'}),
  text('firm', 'Firm name (letterhead)', {group: 'Letter', from: 'firm'}),
  memo('firmAddress', 'Firm address (letterhead)', {group: 'Letter', from: 'firmAddress'}),
  text('firmEmail', 'Firm email (signature)', {group: 'Letter', from: 'firmEmail'}),
  text('firmPhone', 'Firm phone (signature)', {group: 'Letter', from: 'firmPhone'}),
  text('clientName', 'Client name', {group: 'Client', from: 'clientName'}),
  text('repName', 'Client representative', {group: 'Client', from: 'repName'}),
  text('repTitle', 'Representative title', {group: 'Client', from: 'repTitle'}),
  text('greeting', 'Greeting (optional)', {group: 'Client', help: 'How the letter opens after “Dear”, for example “Ms. Example” or “Jordan”. Left empty, the letter uses the name above exactly as entered.'}),
  text('ourRef', 'Our reference', {group: 'Client', from: 'ourRef'}),
  text('yourRef', 'Client reference', {group: 'Client'})
];

export const letterHead = `{{!isEmail}}{{?firm}}**{{firm}}**
{{/firm}}{{?firmAddress}}{{firmAddress}}
{{/firmAddress}}{{?firm}}
{{/firm}}{{letterDate}}
{{sendLine}}
{{/isEmail}}**ATTORNEY-CLIENT PRIVILEGED · CONFIDENTIAL**
{{!isEmail}}
{{repName}}
{{repTitle}}
{{clientName}}
{{/isEmail}}`;

// Paragraphs any letter can switch on. Client letters get the first set,
// letters to other parties the second. See withOptions below.
export const clientOptions = [
  {id: 'summary', label: 'Start with a short summary of what matters', fields: [memo('keyPoints', 'Summary (one or two sentences)', {group: 'Optional paragraphs'})]},
  {id: 'need', label: 'What we need from the client, and by when', fields: [memo('neededFromClient', 'What we need from the client', {group: 'Optional paragraphs'}), date('replyBy', 'Reply by', {group: 'Optional paragraphs'})]},
  {id: 'costs', label: 'Cost estimate', fields: [text('costEstimate', 'Our estimated fees', {group: 'Optional paragraphs'}), text('govFees', 'Government fees (optional)', {group: 'Optional paragraphs'})]},
  {id: 'forward', label: 'Ask the client not to forward it (privilege)'},
  {id: 'receipt', label: 'Ask the client to confirm receipt'},
  {id: 'call', label: 'Invite a call', on: true}
];
export const partyOptions = [
  {id: 'receipt', label: 'Ask the recipient to confirm receipt'},
  {id: 'noWaiver', label: 'Reserve all rights (no waiver)', on: true},
  {id: 'counsel', label: 'Ask them to pass this to their lawyer'}
];

export const letterClose = `{{?opt_need}}
# What we need from you

{{neededFromClient}}{{?replyBy}} Please reply by **{{replyBy}}**.{{/replyBy}}
{{/opt_need}}{{?opt_costs}}
# Estimated cost

We estimate our fees for this work at {{costEstimate}}{{?govFees}}, plus government fees of about {{govFees}}{{/govFees}}. This is an estimate, not a fixed quote. The final figure depends on what the work turns out to involve, and we will tell you before we go meaningfully over it.
{{/opt_costs}}{{?opt_forward}}
Please do not forward this {{docWord}} outside your organization. Sharing it with others can waive attorney-client privilege.
{{/opt_forward}}{{?opt_counsel}}
If you are represented by a lawyer, please pass this {{docWord}} to them and ask them to contact us.
{{/opt_counsel}}{{?opt_noWaiver}}
This {{docWord}} does not set out every fact or right that may be relevant. Our client reserves all of its rights and remedies, and nothing here waives any of them.
{{/opt_noWaiver}}{{?opt_receipt}}
Please confirm that you received this {{docWord}}.
{{/opt_receipt}}{{?opt_call}}
If it would help to talk this through, please call me{{?firmPhone}} at {{firmPhone}}{{/firmPhone}}{{?firmEmail}} or email me at {{firmEmail}}{{/firmEmail}}.
{{/opt_call}}
{{?isEmail}}Best regards,

{{counsel}}
{{?firm}}{{firm}}
{{/firm}}{{?firmPhone}}{{firmPhone}}
{{/firmPhone}}{{?firmEmail}}{{firmEmail}}
{{/firmEmail}}{{/isEmail}}{{!isEmail}}Very truly yours,

__________________
{{counsel}}
{{/isEmail}}{{?attachments}}
{{enclosureWord}}: {{attachments}}{{/attachments}}{{?cc}}
cc: {{cc}}{{/cc}}`;

export const closingFields = [
  memo('attachments', 'Enclosures or attachments', {group: 'Closing'}),
  text('cc', 'cc', {group: 'Closing'})
];

// Words that change between an email and a printed letter.
export function sendWords(values) {
  const email = values.delivery === 'Email';
  const line = {
    'Letter by mail': 'By first-class mail', 'Letter as PDF attachment': 'By email (PDF attachment)', 'Letter by courier': 'By courier',
    'Client portal': 'Uploaded to the client portal', 'Email and courier': 'By email and courier', 'Courier': 'By courier', 'Certified mail': 'By certified mail'
  }[values.delivery] || (values.delivery ? 'By ' + String(values.delivery).toLowerCase() : '');
  return {...(email ? {isEmail: 'yes'} : {}), sendLine: line, docWord: email ? 'email' : 'letter', enclosureWord: email ? 'Attachments' : 'Enclosures'};
}

// Add the optional-paragraph switches and their fields to a letter. Forms can
// also list their own optional paragraphs in form.optional.
export function withOptions(form) {
  if (form.optionsReady) return form;
  const correspondence = form.fields.some(f => f.key === 'delivery') && /\{\{\?opt_need\}\}/.test(form.body || '');
  const common = !correspondence ? [] : /client letter|engagement/i.test(form.kind || '') ? clientOptions : partyOptions;
  form.optional = [...(form.optional || []), ...common];
  for (const o of form.optional) {
    form.fields.push(text('opt_' + o.id, o.label, {group: 'Optional paragraphs', optional: true, initial: o.on ? 'yes' : ''}));
    for (const f of o.fields || []) form.fields.push({...f, when: ['opt_' + o.id, 'yes']});
  }
  form.optionsReady = true;
  return form;
}

// Shown wherever templates, letters or suggested dates appear.
export const templateNoticeLead = 'You are responsible for what goes out under your name.';
export const templateNotice = 'This template is a starting point, not legal advice. Most templates are for US practice; a few are for the European Patent Office (EPO) and WIPO. Check every statement, date, fee and citation against current law, the official record and your client’s facts before you send anything. ' + templateNoticeLead;

// Plain text for an email body: no ** markers, headings as their own lines.
export function emailParts(text) {
  const lines = String(text).split('\n');
  const re = lines.findIndex(l => /^\*\*Re:/.test(l));
  const subject = re >= 0 ? lines[re].replace(/\*\*/g, '').replace(/^Re:\s*/, '').trim() : '';
  const body = lines.filter((_, i) => i !== re).map(l => l.replace(/^# /, '').replace(/\*\*(.+?)\*\*/g, '$1'))
    .join('\n').replace(/^\s+/, '').replace(/\n{3,}/g, '\n\n');
  return {subject, body};
}

// ---------- Forms ----------

export const forms = [
  {
    id: 'issued',
    optional: [
      {id: 'foreign', label: 'Related applications in other countries', fields: [memo('foreignApps', 'Foreign counterparts and their status', {group: 'Optional paragraphs'})]},
      {id: 'continuation', label: 'Keep a continuation option open', on: true},
      {id: 'enforce', label: 'If someone may be copying the invention'},
      {id: 'records', label: 'Update ownership and inventor records'}
    ],
    area: 'Patents', kind: 'Client letter',
    title: 'Patent issued',
    summary: 'Report a newly issued US patent, its term, PTA and any errors to correct.',
    output: 'Reporting letter',
    guidance: 'Use the same identifying data in all correspondence about this patent. Include the entire priority chain when there are several parent applications.',
    fields: [
      ...letterFields,
      text('patentNumber', 'US Patent No.', {group: 'Patent', from: 'grantNumber'}),
      date('issueDate', 'Issue date', {group: 'Patent', from: 'granted'}),
      text('inventor', 'First-named inventor', {group: 'Patent', from: 'inventor'}),
      text('appTitle', 'Title', {group: 'Patent', from: 'patentTitle'}),
      text('appNumber', 'US Appl. No.', {group: 'Patent', from: 'application'}),
      date('filingDate', 'Filing date', {group: 'Patent', from: 'filed'}),
      text('pctInfo', 'National stage of (PCT, optional)', {group: 'Patent'}),
      text('benefitInfo', 'Claims the benefit of (optional)', {group: 'Patent'}),
      text('patentee', 'Applicant / patentee', {group: 'Patent', from: 'applicant'}),
      text('assignee', 'Assignee (optional)', {group: 'Patent'}),
      date('notificationDate', 'Issue notification date', {group: 'Patent'}),
      date('benefitDate', 'Earliest US benefit filing date (optional)', {group: 'Term', from: 'priorityDate'}),
      text('benefitApp', 'Benefit Appl. No. (optional)', {group: 'Term'}),
      text('ptaDays', 'PTA days granted', {group: 'Term'}),
      text('correctPta', 'Our PTA calculation (days)', {group: 'Term'}),
      date('ptaDeadline', 'PTA reconsideration deadline', {group: 'Term', compute: v => due(v.issueDate, 2),
        help: 'Suggested as two months from the issue date (37 C.F.R. § 1.705(b)), moved past weekends and holidays. Verify.'}),
      text('tdRefs', 'Terminal disclaimer over (optional)', {group: 'Term'}),
      text('frontPageInfo', 'Front-page error: information type (optional)', {group: 'Errors'}),
      text('frontPageError', 'Front-page error: description', {group: 'Errors'}),
      text('claimNumbers', 'Claim error: claim numbers (optional)', {group: 'Errors'}),
      text('claimError', 'Claim error: description', {group: 'Errors'}),
      ...closingFields
    ],
    choices: [
      {id: 'enclosure', label: 'Patent document', options: [
        ['Copy enclosed', 'A copy of the patent is enclosed.'],
        ['Original enclosed', 'The ribbon copy of the patent is enclosed. Please keep it with your important corporate records.'],
        ['We keep the original', 'We are keeping the ribbon copy in our file and enclose a copy for your records.']]},
      {id: 'term', label: 'Term measured from', options: [
        ['Filing date', 'the US filing date'],
        ['Earlier benefit date', 'the {{benefitDate}} filing date of Appl. No. {{benefitApp}}, the earliest US application it relies on']]},
      {id: 'pta', label: 'PTA position', options: [
        ['No review without instructions', 'The Office calculated {{ptaDays}} days of patent term adjustment (PTA). Checking that figure takes a separate review of the prosecution history, which we will do only if you ask us to.'],
        ['Recommend reconsideration', 'The Office calculated {{ptaDays}} days of patent term adjustment (PTA). By our count the patent should receive {{correctPta}} days. We recommend asking the Office to reconsider. That request must be filed within two months of the issue date, so by **{{ptaDeadline}}**. {{choice:ptaAction}}'],
        ['We will review and report', 'The Office calculated {{ptaDays}} days of patent term adjustment (PTA). We will check that figure against the prosecution history and write to you with what we find.']]},
      {id: 'ptaAction', label: 'If recommending reconsideration', options: [
        ['Ask for instructions', 'Please tell us promptly whether you would like us to file the request.'],
        ['File unless told otherwise', 'We will prepare and file the request unless we hear from you otherwise.']]},
      {id: 'review', label: 'Our review', options: [
        ['Entire patent', 'the whole patent, including the specification, drawings and claims'],
        ['Front page and claims only', 'the front page and the claims. We have not checked the specification or drawings, and will do so only on your instructions']]}
    ],
    body: `${letterHead}
**Re: US Patent No. {{patentNumber}}, “{{appTitle}}”, {{inventor}} (US Appl. No. {{appNumber}}, filed {{filingDate}}{{?pctInfo}}, national stage of {{pctInfo}}{{/pctInfo}}{{?benefitInfo}}, claiming benefit of {{benefitInfo}}{{/benefitInfo}}); Our Ref.: {{ourRef}}{{?yourRef}}; Your Ref.: {{yourRef}}{{/yourRef}}**

Dear {{repName}}:

Good news: the US Patent and Trademark Office (USPTO) granted US Patent No. {{patentNumber}} on {{issueDate}} to {{patentee}}.{{?assignee}} The patent is assigned to {{assignee}}.{{/assignee}} {{choice:enclosure}} We also enclose the Office’s issue notification dated {{notificationDate}}.

# Term

The patent can be enforced from its issue date. Its term ends 20 years after {{choice:term}}{{?ptaDays}}, extended by {{ptaDays}} days of patent term adjustment for Office delays{{/ptaDays}}, provided maintenance fees are paid.{{?tdRefs}} Because a terminal disclaimer filed during prosecution ties this patent to {{tdRefs}}, it cannot outlast that patent and is typically enforceable only while both patents are commonly owned.{{/tdRefs}}
{{?ptaDays}}
{{choice:pta}}
{{/ptaDays}}
# Checking the printed patent

We have checked {{choice:review}}. Printing errors do occur, so please read the patent yourself as well, paying particular attention to names, the title and the claims.
{{?frontPageInfo}}
The front page shows an error in the {{frontPageInfo}}: {{frontPageError}}. We will ask the USPTO to issue a certificate of correction.
{{/frontPageInfo}}{{?claimNumbers}}
Claim(s) {{claimNumbers}}: {{claimError}}. We will ask the USPTO to issue a certificate of correction.
{{/claimNumbers}}
# Keeping the patent in force

Maintenance fees are due 3½, 7½ and 11½ years after the issue date. Each can be paid in the six months before its due date, or in the six months after with a surcharge. If a fee is missed, the patent expires. We have docketed these dates and will remind you before each window opens.

# Using the patent

You may now mark patented products with the patent number, or with a virtual marking web address that lists it. Proper marking helps preserve damages for past infringement (35 U.S.C. § 287(a)). Please let us know before you send anyone a letter about this patent, so we can review it with you.

{{?opt_foreign}}
# Related applications abroad

This patent does not protect the invention outside the United States. The status of the related applications is: {{foreignApps}}. Grant here does not guarantee grant elsewhere, as each office examines on its own.
{{/opt_foreign}}{{?opt_continuation}}
# Pursuing more claims

If your products or plans have moved on since the claims were written, you can still pursue different or broader claims in a continuation application, but only while a related application is pending. Once this family has no pending application, that option is gone. Please tell us soon if you would like to discuss it.
{{/opt_continuation}}{{?opt_enforce}}
# If someone may be copying the invention

If you learn of a product that may use the patented invention, please do not contact the company yourself. Send us what you know, and we will help you decide whether and how to raise it. A letter sent too early or worded too strongly can give the other side the right to sue you first, in a court of its choosing.
{{/opt_enforce}}{{?opt_records}}
# Keeping records up to date

Please tell us if the patent is sold or licensed, if your company changes its name, or if an inventor’s address changes. Assignments should be recorded at the USPTO within three months to protect against later buyers.
{{/opt_records}}

${letterClose}`,
    dates: v => [
      v.ptaDays && v.issueDate && {title: 'PTA reconsideration request', months: 2, from: v.issueDate, trigger: 'Patent issued',
        basis: 'Two months from issue date for a request for reconsideration of PTA (37 C.F.R. § 1.705(b)). Suggested by the Patent issued form.'},
      ...[[42, '3.5'], [90, '7.5'], [138, '11.5']].map(([months, label]) => v.issueDate && {
        title: `Maintenance fee (${label} years)`, months, from: v.issueDate, trigger: 'Patent issued',
        basis: `Utility patent maintenance fee due ${label} years after grant (35 U.S.C. § 41(b)). Payment window opens six months earlier; a six-month surcharge grace period follows. Not applicable to design or plant patents.`})
    ].filter(Boolean)
  },
  {
    id: 'finalOA',
    optional: [
      {id: 'continuation', label: 'Consider a continuation application', on: true},
      {id: 'foreign', label: 'Effect on foreign counterparts', fields: [memo('foreignApps', 'Related foreign applications', {group: 'Optional paragraphs'})]},
      {id: 'product', label: 'Ask how the claims fit the client’s products'}
    ],
    area: 'Patents', kind: 'Client letter',
    title: 'Final office action',
    summary: 'Report a final rejection, explain the options and ask for instructions.',
    output: 'Reporting letter',
    guidance: 'Prosecution is closed after a final action. State the response options, your recommendation and the dates clearly. Ask for written instructions.',
    fields: [
      ...letterFields,
      text('appNumber', 'US Appl. No.', {group: 'Application', from: 'application'}),
      date('filingDate', 'Filing date', {group: 'Application', from: 'filed'}),
      text('appTitle', 'Title', {group: 'Application', from: 'patentTitle'}),
      text('inventor', 'First-named inventor', {group: 'Application', from: 'inventor'}),
      date('priorLetter', 'Our most recent reporting letter', {group: 'Application'}),
      date('mailed', 'Final action mailing date', {group: 'Dates'}),
      date('twoMonth', 'Two-month response date', {group: 'Dates', compute: v => due(v.mailed, 2),
        help: 'Suggested. Responding by this date keeps the advisory action timing benefit. Verify.'}),
      date('threeMonth', 'Three-month due date', {group: 'Dates', compute: v => due(v.mailed, 3),
        help: 'Suggested shortened statutory period. Extendable up to six months total with fees. Verify.'}),
      date('pastResponse', 'Our previous response filed (optional)', {group: 'Summary'}),
      text('pending', 'Pending claims', {group: 'Summary'}),
      text('withdrawn', 'Withdrawn claims (optional)', {group: 'Summary'}),
      text('allowedClaims', 'Allowed claims (optional)', {group: 'Summary'}),
      text('objectedClaims', 'Objected-to claims (optional)', {group: 'Summary'}),
      text('baseClaims', 'Objected claims would be allowable if rewritten with claims', {group: 'Summary'}),
      text('rejected', 'Rejected claims', {group: 'Summary'}),
      text('newRefs', 'New references cited (optional)', {group: 'Summary'}),
      pick('statute', 'Rejection under 35 U.S.C. §', ['103', '102', '101', '112(a)', '112(b)'], {group: 'Rejection'}),
      text('rejClaims', 'Rejected claims for this ground', {group: 'Rejection'}),
      text('primaryRef', 'Primary reference (optional)', {group: 'Rejection'}),
      text('secondaryRef', 'Secondary references (optional)', {group: 'Rejection'}),
      text('pages', 'Detailed action pages', {group: 'Rejection'}),
      memo('examinerPosition', 'Examiner’s position in brief', {group: 'Rejection'}),
      memo('moreRejections', 'Other rejections (optional)', {group: 'Rejection'}),
      text('odpRefs', 'Double patenting over (optional)', {group: 'Rejection'}),
      memo('reasons', 'Why we recommend this', {group: 'Recommendation'}),
      memo('arguments', 'Argument summary (if responding)', {group: 'Recommendation'}),
      memo('amendments', 'Proposed amendments (optional)', {group: 'Recommendation'}),
      ...closingFields
    ],
    choices: [
      {id: 'kind', label: 'Rejection is', options: [
        ['Maintained', 'Repeated rejection. The examiner was not persuaded by our last response and repeats the earlier reasoning.'],
        ['New ground', 'New ground of rejection. The examiner relies on new reasoning but treats it as made necessary by our amendment, which is why the action could be made final.']]},
      {id: 'basis', label: 'Statutory basis wording', options: [
        ['Obvious', 'obvious'], ['Anticipated', 'anticipated'], ['Patent ineligible', 'directed to ineligible subject matter'],
        ['Not enabled', 'not enabled'], ['Lacking written description', 'not supported by an adequate written description'], ['Indefinite', 'indefinite']]},
      {id: 'recommend', label: 'Our recommendation', options: [
        ['Examiner interview first', 'Our first step would be to ask the examiner for an interview to test which amendments or arguments might lead to allowance. Examiners are not required to grant interviews after a final action, so we will report back and confirm the next step once we know whether one will take place.'],
        ['Respond and argue', 'We recommend filing an after-final response that argues the claims are patentable{{?amendments}} and makes limited amendments: {{amendments}}{{/amendments}}{{!amendments}}.{{/amendments}}{{?arguments}} In outline, we would argue that {{arguments}}{{/arguments}} If the examiner is not persuaded, we will advise you on continued examination or appeal.'],
        ['Accept allowed claims', 'We recommend accepting the claims the examiner has allowed or indicated as allowable, so that a patent can issue promptly. Broader or different claims can still be pursued in a continuation application filed before this patent issues.'],
        ['File an RCE', 'We recommend filing a request for continued examination (RCE) with amendments and arguments. An RCE reopens prosecution, so the examiner must consider our new submission in full.'],
        ['Notice of appeal', 'We recommend filing a notice of appeal to the Patent Trial and Appeal Board. The issues are now clearly defined, and further argument before the examiner is unlikely to change the outcome.'],
        ['Allow abandonment', 'As you have told us that this subject matter is no longer of interest, we will take no action and the application will become abandoned after the deadline.']]},
      {id: 'silence', label: 'If no instructions arrive', options: [
        ['Say nothing', ''],
        ['Warn of abandonment', ' If we do not receive instructions before the deadline, we will take no action and the application will become abandoned. Abandonment may not be reversible.']]}
    ],
    body: `${letterHead}
**Re: Final Office Action in US Appl. No. {{appNumber}}, filed {{filingDate}}, “{{appTitle}}”, {{inventor}}; Our Ref.: {{ourRef}}{{?yourRef}}; Your Ref.: {{yourRef}}{{/yourRef}}**

Dear {{repName}}:

{{?priorLetter}}Following our letter of {{priorLetter}}, we{{/priorLetter}}{{!priorLetter}}We{{/priorLetter}} enclose the final office action the USPTO mailed on {{mailed}} in this application. This letter summarizes the action, explains your options and asks for your instructions.{{choice:silence}}

# Key dates

- **{{twoMonth}}**: recommended date for our response. Replying within two months limits extension fees if the examiner answers with an advisory action.
- **{{threeMonth}}**: due date without extension fees.
- Up to three further months are available by paying extension fees, but no later than six months from the mailing date.

# What “final” means

A final action closes ordinary prosecution. Before the deadline we must do one of the following: file a response that resolves the rejections or narrows the issues for appeal, file a request for continued examination (RCE), file a notice of appeal, or let the application lapse. Amendments filed after a final action are entered only at the examiner’s discretion.

# Summary of the action

Claims {{pending}} are pending{{?withdrawn}}; Claims {{withdrawn}} are withdrawn{{/withdrawn}}{{?allowedClaims}}; Claims {{allowedClaims}} are allowed{{/allowedClaims}}{{?objectedClaims}}; Claims {{objectedClaims}} are objected to{{/objectedClaims}}; and Claims {{rejected}} are rejected.{{?pastResponse}} The action responds to our submission filed {{pastResponse}}.{{/pastResponse}}
{{?newRefs}}
The examiner cites new references: {{newRefs}}. Please look through them and tell us if anything about them stands out to you.
{{/newRefs}}{{?allowedClaims}}
**Allowable subject matter.** Claims {{allowedClaims}} are allowed.{{?objectedClaims}} Claims {{objectedClaims}} would be allowable if rewritten in independent form with the limitations of Claims {{baseClaims}}.{{/objectedClaims}}
{{/allowedClaims}}{{!allowedClaims}}
**Allowable subject matter.** None at this stage.
{{/allowedClaims}}
**{{choice:kind}}** At pages {{pages}} of the action, Claims {{rejClaims}} are rejected under 35 U.S.C. § {{statute}} as {{choice:basis}}{{?primaryRef}} over {{primaryRef}}{{?secondaryRef}} combined with {{secondaryRef}}{{/secondaryRef}}{{/primaryRef}}. In short, the examiner’s position is that {{examinerPosition}}
{{?moreRejections}}
{{moreRejections}}
{{/moreRejections}}{{?odpRefs}}
**Double patenting.** The examiner also rejects claims for obviousness-type double patenting over {{odpRefs}}. This can usually be resolved with a terminal disclaimer once the claims are otherwise allowable.
{{/odpRefs}}
# Our recommendation

{{choice:recommend}}{{?reasons}} Our reasons: {{reasons}}{{/reasons}}

Once you approve the approach, we will send you a draft before anything is filed.

# Other points

- **Patent term.** A response filed after the three-month date can reduce any patent term adjustment the application has earned.
- **Duty of disclosure.** Everyone involved in the application must continue to tell the USPTO about information material to patentability (37 C.F.R. § 1.56). Please send us anything new you or the inventors learn about, including references cited in related cases.

{{?opt_continuation}}
# Keeping options open

Whatever route we take, you can file a continuation application while this one is still pending. That keeps a later chance to pursue claims the examiner has not yet accepted, without holding up claims that are ready to issue.
{{/opt_continuation}}{{?opt_foreign}}
# Related applications abroad

The examiner’s references and reasoning may come up again in the related applications: {{foreignApps}}. We will keep the arguments consistent across countries, since statements made in one office can be used against you in another.
{{/opt_foreign}}{{?opt_product}}
# How this fits your products

Claims are most valuable when they cover what you sell or plan to sell, and what competitors would need to copy. Before we settle the amendments, please tell us which features matter most commercially and whether your product plans have changed.
{{/opt_product}}

${letterClose}`,
    dates: v => v.mailed ? [
      {title: 'Final OA: two-month response date', months: 2, from: v.mailed, trigger: 'Final office action mailed',
        basis: 'Response within two months of a final rejection preserves the advisory action timing benefit (MPEP 706.07(f)). Suggested by the Final office action form.'},
      {title: 'Final OA: three-month due date', months: 3, from: v.mailed, trigger: 'Final office action mailed',
        basis: 'Three-month shortened statutory period set in the action (37 C.F.R. § 1.134). Extendable with fees (37 C.F.R. § 1.136(a)). Suggested by the Final office action form.'},
      {title: 'Final OA: six-month statutory bar', months: 6, from: v.mailed, trigger: 'Final office action mailed',
        basis: 'Maximum statutory period; the application is abandoned if no proper reply is filed (35 U.S.C. § 133). Suggested by the Final office action form.'}
    ] : []
  },
  {
    id: 'tmOA',
    optional: [
      {id: 'evidence', label: 'Ask for evidence of use or acquired distinctiveness'},
      {id: 'consent', label: 'Suggest a consent or coexistence agreement'},
      {id: 'abroad', label: 'Effect on filings abroad'}
    ],
    area: 'Trademarks', kind: 'Client letter',
    title: 'Trademark office action',
    summary: 'Report a USPTO refusal or requirement, the response date and your recommendation.',
    output: 'Reporting letter',
    guidance: 'For actions issued on or after December 3, 2022, the response period is three months, extendable once by three months for a fee. Confirm the period stated in the action.',
    fields: [
      ...letterFields,
      text('mark', 'Mark', {group: 'Application', from: 'mark'}),
      text('serial', 'US Serial No.', {group: 'Application', from: 'tmApplication'}),
      date('filingDate', 'Filing date', {group: 'Application', from: 'tmFiled'}),
      text('classes', 'Classes', {group: 'Application', from: 'classes'}),
      text('attorneyName', 'Examining attorney (optional)', {group: 'Application'}),
      date('issued', 'Office action issue date', {group: 'Dates'}),
      date('dueDate', 'Response due', {group: 'Dates', compute: v => due(v.issued, 3), help: 'Suggested as three months from issue. Verify.'}),
      date('extendedDate', 'Extended due date (with extension)', {group: 'Dates', compute: v => due(v.issued, 6), help: 'Suggested as six months from issue if the extension is filed and paid. Verify.'}),
      memo('issues', 'Refusals and requirements', {group: 'Issues', help: 'For example: likelihood of confusion under § 2(d) with Reg. No. …; mere descriptiveness under § 2(e)(1); specimen refusal; identification of goods; disclaimer.'}),
      memo('assessment', 'Our assessment', {group: 'Issues'}),
      text('fee', 'Estimated cost of response', {group: 'Issues'}),
      ...closingFields
    ],
    choices: [
      {id: 'action', label: 'Type of action', options: [['Nonfinal', 'a nonfinal office action'], ['Final', 'a final office action'], ['Suspension', 'a suspension letter'], ['Examiner’s amendment', 'an examiner’s amendment']]},
      {id: 'recommend', label: 'Our recommendation', options: [
        ['Respond with arguments', 'We recommend filing a response arguing against the refusal. {{?assessment}}{{assessment}}{{/assessment}}'],
        ['Amend the application', 'We recommend amending the application to satisfy the requirements. {{?assessment}}{{assessment}}{{/assessment}}'],
        ['Request extension', 'We recommend requesting the three-month extension to allow time to gather evidence or negotiate a consent agreement. {{?assessment}}{{assessment}}{{/assessment}}'],
        ['Allow abandonment', 'Given the strength of the refusal, we recommend allowing the application to lapse and considering a different mark or a narrower filing. {{?assessment}}{{assessment}}{{/assessment}}']]}
    ],
    body: `${letterHead}
**Re: Office Action, US Trademark Application Serial No. {{serial}}, {{mark}}, Class(es) {{classes}}, filed {{filingDate}}; Our Ref.: {{ourRef}}{{?yourRef}}; Your Ref.: {{yourRef}}{{/yourRef}}**

Dear {{repName}}:

The US Patent and Trademark Office issued {{choice:action}} on {{issued}} in the above application{{?attorneyName}}. The examining attorney is {{attorneyName}}{{/attorneyName}}. A copy is enclosed.

The response is due by **{{dueDate}}**. We can extend this date once, to **{{extendedDate}}**, by filing an extension request and paying the official fee before the original due date. If no response is filed, the application will be abandoned.

# Refusals and requirements

{{issues}}

# Our recommendation

{{choice:recommend}}{{?fee}} We estimate the cost of this response at {{fee}}.{{/fee}}

Please send us your instructions by **{{dueDate}}**, and preferably a few weeks earlier so we have time to prepare the response.

{{?opt_evidence}}
# Evidence that may help

If you have advertising, sales figures, press coverage or customer statements that show buyers link the mark with you, please send them. Evidence like this can make the difference when an examiner says a mark is descriptive or confusingly similar.
{{/opt_evidence}}{{?opt_consent}}
# Talking to the other owner

Where the refusal rests on someone else’s registration, a written consent from that owner, explaining why confusion is unlikely, often persuades the examiner. We can approach the owner discreetly if you would like, after we discuss what you could offer in return.
{{/opt_consent}}{{?opt_abroad}}
# Filings abroad

Any application abroad that relies on this US application may be affected by the outcome. If you plan to file in other countries, tell us now: some deadlines run from the US filing date and cannot be extended.
{{/opt_abroad}}

${letterClose}`,
    dates: v => v.issued ? [
      {title: 'Trademark OA: response due', months: 3, from: v.issued, trigger: 'Trademark office action issued',
        basis: 'Three-month response period for office actions issued on or after December 3, 2022 (37 C.F.R. § 2.62(a)). Suggested by the Trademark office action form.'},
      {title: 'Trademark OA: extended due date', months: 6, from: v.issued, trigger: 'Trademark office action issued',
        basis: 'Latest date if a single three-month extension is requested and paid before the original deadline (37 C.F.R. § 2.62(a)(2)). Suggested by the Trademark office action form.'}
    ] : []
  },
  {
    id: 'tmReg',
    optional: [
      {id: 'watch', label: 'Offer a trademark watch service'},
      {id: 'abroad', label: 'Protecting the mark in other countries'},
      {id: 'customs', label: 'Record the registration with US Customs'}
    ],
    area: 'Trademarks', kind: 'Client letter',
    title: 'Trademark registered',
    summary: 'Report a new US registration, proper use of ® and the maintenance schedule.',
    output: 'Reporting letter',
    guidance: 'Give the client the full maintenance schedule now. Missed Section 8 and 9 filings cancel the registration.',
    fields: [
      ...letterFields,
      text('mark', 'Mark', {group: 'Registration', from: 'mark'}),
      text('regNumber', 'US Reg. No.', {group: 'Registration', from: 'registration'}),
      date('regDate', 'Registration date', {group: 'Registration', from: 'registered'}),
      text('classes', 'Classes', {group: 'Registration', from: 'classes'}),
      memo('goods', 'Goods and services', {group: 'Registration', from: 'goods'}),
      text('owner', 'Registrant', {group: 'Registration', from: 'applicant'}),
      ...closingFields
    ],
    choices: [
      {id: 'register', label: 'Register', options: [['Principal Register', 'Principal Register'], ['Supplemental Register', 'Supplemental Register']]},
      {id: 'certificate', label: 'Certificate', options: [['Electronic only', 'The USPTO now issues registration certificates electronically. A copy is enclosed.'], ['Original enclosed', 'The registration certificate is enclosed.']]}
    ],
    body: `${letterHead}
**Re: Trademark Registered, {{mark}}, US Reg. No. {{regNumber}}, Class(es) {{classes}}; Our Ref.: {{ourRef}}{{?yourRef}}; Your Ref.: {{yourRef}}{{/yourRef}}**

Dear {{repName}}:

We are pleased to report that the US Patent and Trademark Office registered the mark {{mark}} on the {{choice:register}} on {{regDate}}, Registration No. {{regNumber}}, in the name of {{owner}}, for:

{{goods}}

{{choice:certificate}}

# Using the registration symbol

You may now use the ® symbol with the mark for the registered goods and services. Use the mark consistently as registered, as an adjective followed by the generic name of the product, and keep dated records of use.

# Keeping the registration alive

- Declaration of use (Section 8): due between the fifth and sixth anniversaries, i.e., by **{{sec8}}**.
- Declaration of use and renewal (Sections 8 and 9): due between the ninth and tenth anniversaries, i.e., by **{{renewal}}**, and every ten years after that.
- Each filing has a six-month grace period with a surcharge. Missing it cancels the registration.
- After five years of continuous use you may also file a Section 15 declaration of incontestability.

We will remind you before each window opens. Please let us know if you stop using the mark for any of the listed goods or services, or if ownership changes.

{{?opt_watch}}
# Watching for similar marks

A registration does not stop the USPTO from accepting a similar mark later. We can watch new filings and tell you when one may conflict with yours, so that you can oppose it in time. The deadline to oppose is short, so it pays to know early.
{{/opt_watch}}{{?opt_abroad}}
# Other countries

This registration covers the United States only. If you sell or plan to sell abroad, we can protect the mark there through national filings or a single international application under the Madrid Protocol.
{{/opt_abroad}}{{?opt_customs}}
# Stopping counterfeits at the border

Recording the registration with US Customs and Border Protection lets officers detain imported goods that bear a counterfeit of the mark. If counterfeits are a concern, we can handle the recordation.
{{/opt_customs}}

${letterClose}`,
    extra: v => ({sec8: due(v.regDate, 72), renewal: due(v.regDate, 120)}),
    dates: v => v.regDate ? [
      {title: 'Trademark: Section 8 declaration due', months: 72, from: v.regDate, trigger: 'Registration issued',
        basis: 'Section 8 declaration due between the 5th and 6th anniversary of registration, six-month grace with surcharge (15 U.S.C. § 1058). Suggested by the Trademark registered form.'},
      {title: 'Trademark: Section 8 and 9 renewal due', months: 120, from: v.regDate, trigger: 'Registration issued',
        basis: 'Combined Section 8 declaration and Section 9 renewal due between the 9th and 10th anniversary, six-month grace with surcharge (15 U.S.C. §§ 1058, 1059). Suggested by the Trademark registered form.'}
    ] : []
  },
  {
    id: 'tmNOA',
    optional: [
      {id: 'useNow', label: 'Ask whether the mark is already in use'},
      {id: 'watch', label: 'Offer a trademark watch service'}
    ],
    area: 'Trademarks', kind: 'Client letter',
    title: 'Notice of allowance (intent to use)',
    summary: 'Explain the statement of use deadline and the extension schedule.',
    output: 'Reporting letter',
    guidance: 'A statement of use or an extension request is due every six months. Up to five extensions are allowed, 36 months in total from the notice of allowance.',
    fields: [
      ...letterFields,
      text('mark', 'Mark', {group: 'Application', from: 'mark'}),
      text('serial', 'US Serial No.', {group: 'Application', from: 'tmApplication'}),
      text('classes', 'Classes', {group: 'Application', from: 'classes'}),
      date('noaDate', 'Notice of allowance date', {group: 'Dates'}),
      date('souDate', 'Statement of use or first extension due', {group: 'Dates', compute: v => due(v.noaDate, 6), help: 'Suggested as six months from the notice of allowance. Verify.'}),
      date('finalDate', 'Final date after all extensions', {group: 'Dates', compute: v => due(v.noaDate, 36), help: 'Suggested as 36 months from the notice of allowance. Verify.'}),
      ...closingFields
    ],
    choices: [
      {id: 'use', label: 'Is the mark in use?', options: [
        ['Ask the client', 'Please tell us whether you are now using the mark in commerce for all of the listed goods and services, and send us the date of first use and a photo or screenshot showing the mark as used.'],
        ['In use, file SOU', 'Because you have told us the mark is in use, we will prepare a statement of use for your review. Please send us a current photo or screenshot showing the mark on the goods or in advertising for the services.'],
        ['Not in use, extend', 'Because the mark is not yet in use, we will file a request for a six-month extension of time unless you instruct otherwise.']]}
    ],
    body: `${letterHead}
**Re: Notice of Allowance, {{mark}}, US Serial No. {{serial}}, Class(es) {{classes}}; Our Ref.: {{ourRef}}{{?yourRef}}; Your Ref.: {{yourRef}}{{/yourRef}}**

Dear {{repName}}:

The US Patent and Trademark Office issued a Notice of Allowance on {{noaDate}} for the above intent-to-use application. This means the mark has been approved, but it will not register until we file a statement of use showing that the mark is in use in commerce.

The statement of use, or a request for a six-month extension, is due by **{{souDate}}**. Up to five extensions may be requested, each for six months. The final date to file the statement of use is **{{finalDate}}**. If nothing is filed by a deadline, the application is abandoned.

{{choice:use}}

{{?opt_useNow}}
# Is the mark in use yet?

If you already sell goods or provide services under the mark in commerce that crosses state lines, please tell us the date of first use and send a photo or screenshot showing the mark as customers see it. We can then file the statement of use right away rather than requesting extensions.
{{/opt_useNow}}{{?opt_watch}}
# Watching for similar marks

We can watch new filings and tell you when someone applies for a mark that may conflict with yours, so that you can oppose it in time.
{{/opt_watch}}

${letterClose}`,
    dates: v => v.noaDate ? [
      {title: 'ITU: statement of use or extension due', months: 6, from: v.noaDate, trigger: 'Notice of allowance issued',
        basis: 'Statement of use or extension request due six months from the notice of allowance (15 U.S.C. § 1051(d); 37 C.F.R. § 2.88, § 2.89). Suggested by the Notice of allowance form.'},
      {title: 'ITU: final statement of use date', months: 36, from: v.noaDate, trigger: 'Notice of allowance issued',
        basis: 'Outside date after five six-month extensions, 36 months from the notice of allowance. Suggested by the Notice of allowance form.'}
    ] : []
  },
  {
    id: 'crReg',
    optional: [
      {id: 'notice', label: 'How to use a copyright notice'},
      {id: 'online', label: 'Taking down copies found online'},
      {id: 'transfer', label: 'Record transfers and licenses'}
    ],
    area: 'Copyright', kind: 'Client letter',
    title: 'Copyright registration',
    summary: 'Report a filed or issued copyright registration and what it allows the client to do.',
    output: 'Reporting letter',
    guidance: 'The effective date of registration is the date the Copyright Office received a complete application, deposit and fee.',
    fields: [
      ...letterFields,
      text('workTitle', 'Title of the work', {group: 'Work', from: 'workTitle'}),
      text('workType', 'Type of work', {group: 'Work'}),
      text('claimant', 'Copyright claimant', {group: 'Work', from: 'applicant'}),
      text('authors', 'Authors', {group: 'Work'}),
      date('published', 'Date of first publication (optional)', {group: 'Work'}),
      text('caseNumber', 'Service request or registration number', {group: 'Registration', from: 'identifier'}),
      date('effective', 'Effective date of registration', {group: 'Registration'}),
      ...closingFields
    ],
    choices: [
      {id: 'status', label: 'Status', options: [
        ['Application filed', 'We filed the application to register the copyright in this work with the US Copyright Office. Once registered, the effective date will be the date the Office received the complete application, deposit and fee, {{effective}}.'],
        ['Registration issued', 'The US Copyright Office registered the copyright in this work, Registration No. {{caseNumber}}, with an effective date of registration of {{effective}}. The certificate is enclosed.']]}
    ],
    body: `${letterHead}
**Re: Copyright Registration, “{{workTitle}}”; Our Ref.: {{ourRef}}{{?yourRef}}; Your Ref.: {{yourRef}}{{/yourRef}}**

Dear {{repName}}:

{{choice:status}}

The registration names {{claimant}} as claimant{{?authors}} and {{authors}} as author{{/authors}}{{?published}}, with first publication on {{published}}{{/published}}.

# What registration gives you

- You may sue for infringement of a US work only after the Copyright Office registers it or refuses registration (17 U.S.C. § 411(a)).
- Statutory damages and attorney fees are available only for infringement that began after the effective date of registration, or within three months of first publication if registered by then (17 U.S.C. § 412).
- A registration made within five years of publication is evidence that the copyright is valid (17 U.S.C. § 410(c)).

Please let us know if you learn of any unauthorized copying, or if you plan to publish new versions that may need their own registration.

{{?opt_notice}}
# Copyright notice

A notice is optional but useful, because it tells the world who owns the work and makes it harder for a copier to claim innocent infringement. The usual form is © followed by the year of first publication and the owner’s name, for example “© [YEAR OF FIRST PUBLICATION] {{clientName}}”.
{{/opt_notice}}{{?opt_online}}
# Copies found online

If you find the work copied online, most websites and platforms remove it on receipt of a proper takedown notice. Send us the links and we will prepare the notice, so that it meets the legal requirements and does not overstate your claim.
{{/opt_online}}{{?opt_transfer}}
# Transfers and licenses

If you sell the copyright or grant an exclusive license, record the document with the Copyright Office. Recording protects the buyer or licensee against conflicting later transfers.
{{/opt_transfer}}

${letterClose}`,
    dates: v => v.published && !v.effective ? [
      {title: 'Copyright: register within three months of publication', months: 3, from: v.published, trigger: 'First publication', roll: false,
        basis: 'Registration within three months of first publication preserves statutory damages and fees (17 U.S.C. § 412). Suggested by the Copyright registration form.'}
    ] : []
  },
  {
    id: 'intake',
    area: 'Client intake and engagement', kind: 'Intake',
    title: 'Client intake',
    summary: 'Patents, trademarks, copyrights, trade secrets, deals and disputes. Runs a conflict check and opens the matter.',
    output: 'Intake record',
    intake: true,
    guidance: 'Complete the conflict check before discussing confidential details. Saving creates the client, contact and matter records and keeps the full answers as a linked note.',
    fields: [
      date('intakeDate', 'Intake date', {group: 'Firm', today: true}),
      text('intakeAttorney', 'Intake attorney', {group: 'Firm'}),
      text('managingAttorney', 'Managing attorney', {group: 'Firm'}),
      pick('engagement', 'Engagement letter', ['', 'Not sent', 'Sent', 'Signed'], {group: 'Firm'}),
      pick('feeAgreement', 'Fee agreement', ['', 'Hourly', 'Flat fee', 'Contingency', 'Hybrid', 'To be agreed'], {group: 'Firm'}),
      text('retainer', 'Retainer', {group: 'Firm'}),
      text('estimate', 'Estimated preparation and prosecution costs', {group: 'Firm'}),
      text('clientName', 'Potential client name', {group: 'Client', required: true}),
      text('employer', 'Employer (if an individual)', {group: 'Client'}),
      memo('clientAddress', 'Residence or principal office address', {group: 'Client'}),
      pick('entityType', 'Entity type', ['', 'Individual', 'Corporation', 'LLC', 'Partnership', 'University', 'Nonprofit', 'Government', 'Other'], {group: 'Client'}),
      text('incorporation', 'State of incorporation or organization', {group: 'Client'}),
      pick('employees', 'Number of employees', ['', '1', '2–24', '25–500', 'More than 500'], {group: 'Client',
        help: 'Helps assess small or micro entity status for USPTO fees.'}),
      text('website', 'Website', {group: 'Client'}),
      text('clientCode', 'Client ID code', {group: 'Client'}),
      text('contactName', 'Contact name', {group: 'Contact'}),
      text('contactTitle', 'Contact title', {group: 'Contact'}),
      text('email', 'Email', {group: 'Contact'}),
      text('workPhone', 'Work phone', {group: 'Contact'}),
      text('mobilePhone', 'Mobile phone', {group: 'Contact'}),
      text('relatedName', 'Related entity or business partner', {group: 'Conflicts'}),
      memo('relatedAddress', 'Related entity address and type', {group: 'Conflicts'}),
      text('adverseName', 'Adverse party', {group: 'Conflicts'}),
      memo('adverseAddress', 'Adverse party address and type', {group: 'Conflicts'}),
      pick('area', 'Main area of IP', ['', ...areas], {group: 'Matter', required: true}),
      pick('technology', 'Technology area', ['', 'Life science', 'Chemical', 'Electrical, computer, internet, AI', 'Medical device', 'Mechanical', 'Consumer products', 'Media and entertainment', 'Other'], {group: 'Matter'}),
      memo('summary', 'What the client needs, in a sentence or two', {group: 'Matter'}),
      pick('involves', 'Stage of the patent matter', ['', 'Granted patent', 'Application on file', 'Not filed yet'], {group: 'Matter', when: ['area', 'Patent']}),
      yesNo('soleOwner', 'Sole owner of the invention, application or patent?', {group: 'Matter'}),
      memo('owners', 'If not, identify the other owners', {group: 'Matter', when: ['soleOwner', 'No']}),
      text('patentNumber', 'Issued patent number', {group: 'Matter', when: ['involves', 'Granted patent']}),
      pick('postGrant', 'USPTO proceeding on the patent', ['', 'None', 'Certificate of correction', 'Reissue', 'Reexamination', 'Inter partes review (IPR)', 'Post-grant review (PGR)', 'Supplemental examination', 'Other'], {group: 'Matter', when: ['involves', 'Granted patent']}),
      text('appNumber', 'Application serial number', {group: 'Matter', when: ['involves', 'Application on file']}),
      date('appFiled', 'Application filing date', {group: 'Matter', when: ['involves', 'Application on file']}),
      yesNo('rejected', 'Any USPTO rejection so far?', {group: 'Matter', when: ['involves', 'Application on file']}),
      memo('rejection', 'Statutory basis of the rejection', {group: 'Matter', when: ['rejected', 'Yes']}),
      date('responseDate', 'Response date stated in the action', {group: 'Matter', when: ['rejected', 'Yes']}),
      yesNo('soleInventor', 'Is the client the sole inventor?', {group: 'Matter', when: ['involves', 'Not filed yet']}),
      memo('inventors', 'Other inventors, citizenship and contact details', {group: 'Matter', when: ['soleInventor', 'No']}),
      yesNo('disclosed', 'Any public disclosure, sale or offer yet?', {group: 'Matter', when: ['involves', 'Not filed yet']}),
      date('disclosureDate', 'Earliest disclosure or offer date', {group: 'Matter', when: ['disclosed', 'Yes'],
        help: 'Drives the US one-year grace period. Many other countries require absolute novelty.'}),
      memo('disclosureDetails', 'Circumstances of the disclosure or offer', {group: 'Matter', when: ['disclosed', 'Yes']}),
      text('mark', 'Mark (word or description of logo)', {group: 'Trademark', when: ['area', 'Trademark']}),
      memo('goods', 'Goods and services', {group: 'Trademark', when: ['area', 'Trademark']}),
      pick('tmStatus', 'Current status', ['', 'Not yet used', 'In use, unregistered', 'Application pending', 'Registered', 'Being opposed or challenged'], {group: 'Trademark', when: ['area', 'Trademark']}),
      date('firstUse', 'Date of first use anywhere', {group: 'Trademark', when: ['area', 'Trademark']}),
      date('firstCommerce', 'Date of first use in commerce', {group: 'Trademark', when: ['area', 'Trademark']}),
      text('tmSerial', 'Serial or registration number', {group: 'Trademark', when: ['area', 'Trademark']}),
      yesNo('clearance', 'Has a clearance search been done?', {group: 'Trademark', when: ['area', 'Trademark']}),
      text('tmCountries', 'Countries of interest', {group: 'Trademark', when: ['area', 'Trademark']}),
      text('workTitle', 'Title of the work', {group: 'Copyright', when: ['area', 'Copyright']}),
      pick('workType', 'Type of work', ['', 'Literary (including software)', 'Visual art', 'Photograph', 'Music or sound recording', 'Audiovisual', 'Architectural', 'Other'], {group: 'Copyright', when: ['area', 'Copyright']}),
      text('authors', 'Authors', {group: 'Copyright', when: ['area', 'Copyright']}),
      yesNo('forHire', 'Work made for hire?', {group: 'Copyright', when: ['area', 'Copyright']}),
      text('created', 'Year of creation', {group: 'Copyright', when: ['area', 'Copyright']}),
      date('published', 'Date of first publication (if any)', {group: 'Copyright', when: ['area', 'Copyright'],
        help: 'Registering within three months of publication preserves statutory damages and fees (17 U.S.C. § 412).'}),
      text('crReg', 'Registration number (if any)', {group: 'Copyright', when: ['area', 'Copyright']}),
      memo('secret', 'What is kept confidential (general description only)', {group: 'Trade secret', when: ['area', 'Trade secret']}),
      memo('measures', 'Protection measures (NDAs, access limits, marking)', {group: 'Trade secret', when: ['area', 'Trade secret']}),
      text('counterparty', 'Counterparty', {group: 'Transaction', when: ['area', 'Licensing or transaction']}),
      pick('dealType', 'Type of deal', ['', 'License in', 'License out', 'Assignment or purchase', 'Joint development', 'NDA', 'Other'], {group: 'Transaction', when: ['area', 'Licensing or transaction']}),
      date('dealDate', 'Target signing date', {group: 'Transaction', when: ['area', 'Licensing or transaction']}),
      pick('disputeRole', 'Client is', ['', 'Asserting rights', 'Accused of infringement', 'Opposing or cancelling a registration', 'Defending a registration'], {group: 'Dispute', when: ['area', 'Dispute or enforcement']}),
      text('forum', 'Court, TTAB, PTAB or other forum', {group: 'Dispute', when: ['area', 'Dispute or enforcement']}),
      date('served', 'Date the complaint or notice was served', {group: 'Dispute', when: ['area', 'Dispute or enforcement'],
        help: 'A federal complaint generally requires an answer within 21 days of service (Fed. R. Civ. P. 12(a)). Verify for the forum.'}),
      text('inventionTitle', 'Title of the invention', {group: 'Invention', when: ['area', 'Patent']}),
      text('crossRef', 'Cross-reference to related applications', {group: 'Invention', when: ['area', 'Patent']}),
      text('priorityDoc', 'Priority document', {group: 'Invention', when: ['area', 'Patent']}),
      date('priorityDate', 'Priority date', {group: 'Invention', when: ['area', 'Patent']}),
      text('government', 'Government-sponsored R&D', {group: 'Invention', when: ['area', 'Patent']}),
      text('sequence', 'Sequence listing', {group: 'Invention', when: ['area', 'Patent']}),
      memo('field', 'Technical field', {group: 'Invention', when: ['area', 'Patent']}),
      memo('background', 'Background art', {group: 'Invention', when: ['area', 'Patent']}),
      memo('disclosure', 'Disclosure of the invention', {group: 'Invention', when: ['area', 'Patent']}),
      yesNo('agreements', 'Do any agreements affect the rights?', {group: 'Rights'}),
      memo('agreementDetails', 'Identify and describe the agreements', {group: 'Rights', when: ['agreements', 'Yes']}),
      yesNo('otherRights', 'Does another entity claim rights?', {group: 'Rights'}),
      memo('otherRightsDetails', 'Identify the entity and the situation', {group: 'Rights', when: ['otherRights', 'Yes']}),
      yesNo('funding', 'Did another entity fund development?', {group: 'Rights'}),
      memo('fundingDetails', 'Identify the funder and the terms', {group: 'Rights', when: ['funding', 'Yes']}),
      yesNo('priorArt', 'Aware of any prior art?', {group: 'Rights'}),
      memo('priorArtDetails', 'Identify the prior art', {group: 'Rights', when: ['priorArt', 'Yes']}),
      yesNo('foreign', 'Interested in protection outside the US?', {group: 'Rights'}),
      pick('trademark', 'Trademark also involved', ['', 'None', 'Registered trademark', 'Common law trademark in use', 'Intent-to-use mark'], {group: 'Other IP'}),
      pick('copyright', 'Copyright also involved', ['', 'None', 'Registered copyright', 'Unregistered, published', 'Unregistered, not published'], {group: 'Other IP'}),
      memo('otherInfo', 'Other relevant information and dates', {group: 'Background'}),
      yesNo('otherAttorneys', 'Have other attorneys worked on this matter?', {group: 'Background'}),
      memo('otherAttorneysDetails', 'Identify them and describe their work', {group: 'Background', when: ['otherAttorneys', 'Yes']}),
      yesNo('documents', 'Documents that explain the situation?', {group: 'Background', help: 'If yes, ask for copies and save them as Documents linked to the matter.'}),
      yesNo('noAccess', 'Is the client missing any key documents?', {group: 'Background'}),
      memo('noAccessDetails', 'Which documents, and why they matter', {group: 'Background', when: ['noAccess', 'Yes']}),
      pick('urgency', 'When is help needed?', ['', 'Within days', 'Within two weeks', 'This month', 'No fixed date'], {group: 'Background'}),
      memo('outcome', 'Preferred outcome', {group: 'Background'})
    ],
    choices: [],
    dates: v => [
      v.disclosed === 'Yes' && v.disclosureDate && v.area === 'Patent' && {title: 'US grace period ends (public disclosure)', months: 12, from: v.disclosureDate, trigger: 'Public disclosure or offer for sale', roll: false,
        basis: 'One-year US grace period from the inventor’s own disclosure (35 U.S.C. § 102(b)(1)). Absolute-novelty countries may already be barred. Suggested by the Client intake form.'},
      v.area === 'Copyright' && v.published && !v.crReg && {title: 'Copyright: register within three months of publication', months: 3, from: v.published, trigger: 'First publication', roll: false,
        basis: 'Registration within three months of first publication preserves statutory damages and attorney fees for earlier infringement (17 U.S.C. § 412). Suggested by the Client intake form.'},
      v.area === 'Dispute or enforcement' && v.served && {title: 'Answer or response to complaint', days: 21, from: v.served, trigger: 'Complaint served',
        basis: 'Answer generally due 21 days after service of a federal complaint (Fed. R. Civ. P. 12(a)(1)(A)(i)); 60 days if service was waived. Check the forum and any stipulated extension. Suggested by the Client intake form.'},
      v.rejected === 'Yes' && v.responseDate && {title: 'Office action response (from intake)', due: v.responseDate, trigger: 'Office action reported at intake',
        basis: 'Response date reported by the client at intake. Confirm against the office action itself.'}
    ].filter(Boolean)
  }
  ,{
    id: 'prospect',
    area: 'Client intake and engagement', kind: 'Intake',
    title: 'Possible new client',
    summary: 'Record someone who contacted you before they become a client. Gives a conflict heads-up and saves them as a contact, without opening a matter.',
    output: 'Contact record',
    intake: true, prospect: true,
    tags: ['prospect', 'lead', 'inquiry', 'potential client', 'conflict'],
    guidance: 'Take only names and a short description of the need until conflicts are cleared. Do not take confidential details yet. The name check below is a heads-up from this workspace only: you must run and record your own conflict check.',
    fields: [
      date('intakeDate', 'First contact', {group: 'Possible client', today: true}),
      text('clientName', 'Name (person or company)', {group: 'Possible client', required: true}),
      pick('entityType', 'Type', ['', 'Individual', 'Corporation', 'LLC', 'Partnership', 'University', 'Nonprofit', 'Government', 'Other'], {group: 'Possible client'}),
      text('contactName', 'Contact person (if a company)', {group: 'Possible client'}),
      text('contactTitle', 'Contact person’s title', {group: 'Possible client'}),
      text('email', 'Email', {group: 'Possible client'}),
      text('workPhone', 'Phone', {group: 'Possible client'}),
      memo('clientAddress', 'Address', {group: 'Possible client'}),
      text('referral', 'How they found you', {group: 'Possible client'}),
      pick('area', 'What kind of work', ['', ...areas], {group: 'Their need'}),
      memo('summary', 'What they need, in a sentence or two (no confidential details yet)', {group: 'Their need'}),
      text('adverseName', 'Other side or opposing party (if any)', {group: 'Names to check'}),
      text('relatedName', 'Related companies, owners or partners', {group: 'Names to check'}),
      pick('status', 'Where things stand', ['New inquiry', 'Waiting to hear back', 'Consultation booked', 'Engagement letter sent', 'Declined by us', 'Declined by them'], {group: 'Follow-up'}),
      date('followUp', 'Follow up by', {group: 'Follow-up'}),
      pick('conflictReview', 'Your conflict review', ['Not reviewed yet', 'Reviewed: nothing found', 'Reviewed: possible conflict, see notes', 'Cleared after review'], {group: 'Follow-up',
        help: 'Your own conclusion after running your firm’s conflict procedure. TaskForge does not decide this.'}),
      memo('notes', 'Notes', {group: 'Follow-up'})
    ],
    choices: []
  }
];

forms.forEach(withOptions);

export const formById = id => forms.find(f => f.id === id);

// Template packs (web/forms-*.js) add their forms here when imported.
export function register(...list) {
  for (const form of list) {
    if (forms.some(f => f.id === form.id)) throw Error('Duplicate form id ' + form.id);
    forms.push(withOptions(form));
  }
  return list.length;
}

// Areas shown as sections on the Forms page, in this order.
export const formAreas = ['Patents', 'Trademarks', 'Copyright', 'Agreements', 'Disputes and enforcement', 'Client intake and engagement'];

// ---------- Values ----------

const find = (rows, record, role, kinds) => rows.find(r => !r.deleted && kinds.includes(r.kind) &&
  (record.links.some(l => l.target === r.id && (!role || l.role === role)) ||
   r.links.some(l => l.target === record.id && (!role || l.role === role))));

// Gather merge values from a matter and its directly linked records.
// Firm profile values used when no matter-specific value exists.
export function profileContext(profile = {}) {
  return Object.fromEntries(Object.entries({firm: profile.firm, firmAddress: profile.address, counsel: profile.counsel, firmEmail: profile.email, firmPhone: profile.phone}).filter(([, v]) => v));
}

export function context(rows, matter, profile) {
  const base = profileContext(profile);
  if (!matter) return base;
  return {...base, ...matterContext(rows, matter)};
}

function matterContext(rows, matter) {
  const client = find(rows, matter, 'Client', ['organization', 'person']);
  const rep = client && (client.kind === 'person' ? client : find(rows, client, null, ['person']));
  const responsible = find(rows, matter, 'Responsible', ['person']);
  const patent = find(rows, matter, null, ['patent']);
  const mark = find(rows, matter, null, ['trademark']);
  const other = find(rows, matter, null, ['asset']);
  const inventor = patent && find(rows, patent, 'Inventor', ['person']);
  const applicant = patent && find(rows, patent, 'Applicant', ['organization', 'person']);
  return Object.fromEntries(Object.entries({
    ourRef: matter.number,
    clientName: client?.title,
    repName: rep?.title,
    repTitle: rep?.position,
    counsel: responsible?.title,
    patentTitle: patent?.title,
    application: patent?.application,
    filed: patent?.filed,
    grantNumber: patent?.grantNumber,
    granted: patent?.granted,
    priorityDate: patent?.priorityDate,
    inventor: inventor?.title,
    applicant: applicant?.title || client?.title,
    mark: mark?.mark || mark?.title,
    tmApplication: mark?.application,
    tmFiled: mark?.filed,
    registration: mark?.registration,
    registered: mark?.registered,
    classes: mark?.classes,
    goods: mark?.goods,
    workTitle: other?.title,
    identifier: other?.identifier
  }).filter(([, v]) => v));
}

export function initial(form, ctx = {}, today = '') {
  const values = {};
  for (const f of form.fields) {
    if (f.from && ctx[f.from]) values[f.key] = ctx[f.from];
    else if (f.today) values[f.key] = today;
    else if (f.optional) values[f.key] = f.initial || '';
    else if (f.type === 'select' && f.options[0]) values[f.key] = f.options[0];
  }
  return withComputed(form, values, new Set());
}

// Recompute derived dates unless the user overrode them.
export function withComputed(form, values, overridden) {
  const out = {...values};
  for (const f of form.fields) if (f.compute && !overridden.has(f.key)) out[f.key] = f.compute(out) || '';
  return out;
}

export function visible(field, values, all = []) {
  if (!field.when) return true;
  const [key, want] = field.when;
  const parent = all.find(f => f.key === key);
  if (parent && !visible(parent, values, all)) return false;
  return [].concat(want).includes(values[key]);
}

// ---------- Rendering ----------

export function render(form, values, choices = {}) {
  const fieldMap = Object.fromEntries(form.fields.map(f => [f.key, f]));
  const has = k => Boolean(String(values[k] ?? '').trim()) && (!fieldMap[k] || visible(fieldMap[k], values, form.fields));
  values = {...values, ...sendWords(values), ...(form.extra?.(values) || {})};
  let s = form.intake ? intakeText(form, values) : form.body;
  if (form.optional?.some(o => o.id === 'summary')) s = s.replace(/^(Dear [^\n]*\n\n)/m, '$1{{?opt_summary}}**In short:** {{keyPoints}}\n\n{{/opt_summary}}');
  for (let i = 0; i < 5 && s.includes('{{choice:'); i++) {
    s = s.replace(/\{\{choice:(\w+)\}\}/g, (_, id) => {
      const c = form.choices.find(x => x.id === id);
      return c ? (c.options.find(o => o[0] === choices[id]) || c.options[0])[1] : '';
    });
  }
  for (let i = 0; i < 5 && /\{\{[?!]/.test(s); i++) {
    s = s.replace(/\{\{([?!])(\w+)\}\}((?:(?!\{\{[?!]\2\}\})[\s\S])*?)\{\{\/\2\}\}/g,
      (_, op, key, inner) => (op === '?') === has(key) ? inner : '');
  }
  s = s.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    const f = fieldMap[key];
    if (!has(key)) return '[' + (f?.label || key).replace(/ \(optional\)$/, '').toUpperCase() + ']';
    return f?.type === 'date' || iso.test(values[key]) ? longDate(values[key]) : String(values[key]).trim();
  });
  // The greeting the user typed replaces the name in "Dear …:". TaskForge
  // never guesses a title or a surname.
  const greeting = String(values.greeting ?? '').trim().replace(/^Dear\s+/i, '').replace(/[:,]$/, '').trim();
  if (greeting && fieldMap.greeting) s = s.replace(/^Dear [^\n]*?([:,])$/m, (_, end) => `Dear ${greeting}${end}`);
  return s.replace(/\n{3,}/g, '\n\n').trim();
}

function intakeText(form, values) {
  let out = '# ' + form.title + '\n';
  let group = '';
  for (const f of form.fields) {
    if (!visible(f, values, form.fields)) continue;
    if (f.group !== group) { group = f.group; out += `\n# ${group}\n`; }
    out += `${f.label}: {{?${f.key}}}{{${f.key}}}{{/${f.key}}}{{!${f.key}}}—{{/${f.key}}}\n`;
  }
  return out;
}

export const openPrompts = text => (text.match(/\[[A-Z0-9][^\]\n]*\]/g) || []).length;

// ---------- Suggested docket dates ----------

export function suggestedDates(form, values) {
  return (form.dates?.(values) || []).map(d => {
    const raw = d.due || (d.days ? addDays(d.from, d.days) : addMonths(d.from, d.months));
    // Dates for several offices are not rolled: each office has its own closing days.
    // Nor are EPO or WIPO dates: d.closing names the rule that extends them instead.
    const several = d.office === 'Various' && !d.closing;
    const due = d.roll === false || several || d.closing || d.due ? raw : nextBusinessDay(raw);
    const moved = due !== raw;
    return {
      title: d.title, due, zone: d.zone || 'America/New_York', category: 'Suggested', jurisdiction: d.jurisdiction || 'US', office: d.office || 'USPTO', trigger: d.trigger, triggerDate: d.from || null,
      basis: d.basis + (moved ? ` Calculated ${raw} falls on a weekend or federal holiday; moved to the next business day (USPTO: 35 U.S.C. § 21(b), 37 C.F.R. § 2.196; courts: Fed. R. Civ. P. 6(a)).` : '') +
        (several ? ' Not moved for weekends or holidays, because each office applies its own closing days; check the rules of the office where you file.' : '') +
        (d.closing ? ` Not moved for weekends or holidays. ${d.closing}` : ' Office closures and Inauguration Day are not checked.') +
        ' Verify against the source before relying on this date.'
    };
  }).filter(d => d.due);
}

// ---------- Conflict check ----------

const norm = v => String(v || '').normalize('NFKC').toLowerCase()
  .replace(/\b(inc|llc|ltd|corp|corporation|co|company|gmbh|plc|sa|ag|limited)\b/g, '')
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Inclusive on purpose: a false alarm costs a minute, a missed conflict costs far more.
// Names match when every word of the shorter name shares its first three letters
// with a word of the longer one ("Nacre Labs" matches "Nacre Laboratories").
function similar(a, b) {
  if (a === b || a.includes(b) || b.includes(a) && a.length >= 3) return true;
  const stems = n => n.split(' ').filter(w => w.length >= 3).map(w => w.slice(0, 3));
  const [short, long] = [stems(a), stems(b)].sort((x, y) => x.length - y.length);
  return short.length > 0 && short.every(w => long.includes(w));
}

export function conflicts(rows, parties) {
  const hits = [];
  for (const [side, name] of parties) {
    const q = norm(name);
    if (q.length < 3) continue;
    for (const r of rows) {
      if (r.deleted || !['organization', 'person'].includes(r.kind)) continue;
      const names = [r.title, ...(r.aliases || '').split(/[;,\n]/)].map(norm).filter(Boolean);
      if (!names.some(n => similar(n, q))) continue;
      const roles = rows.filter(m => !m.deleted && m.kind !== 'note').flatMap(m =>
        m.links.filter(l => l.target === r.id).map(l => `${l.role} on ${m.title}${m.number ? ' (' + m.number + ')' : ''}`));
      hits.push({side, name, record: r, roles});
    }
  }
  return hits;
}

// Records to create from a completed intake.
export function intakeRecords(values) {
  const v = k => String(values[k] ?? '').trim();
  const person = v('entityType') === 'Individual';
  const today = v('intakeDate');
  const scope = [v('summary'), v('involves'), v('technology') && 'Technology: ' + v('technology'), v('outcome') && 'Preferred outcome: ' + v('outcome')].filter(Boolean).join('\n');
  return {
    client: {kind: person ? 'person' : 'organization', data: {title: v('clientName'), entity: person ? undefined : v('entityType') || null,
      email: v('email') || null, address: v('clientAddress') || null, source: 'Client intake ' + today}},
    contact: !person && v('contactName') ? {kind: 'person', data: {title: v('contactName'), position: v('contactTitle') || null, email: v('email') || null, source: 'Client intake ' + today}} : null,
    adverse: v('adverseName') ? {kind: 'organization', data: {title: v('adverseName'), address: v('adverseAddress') || null, source: 'Adverse party named at intake ' + today}} : null,
    matter: {kind: 'matter', data: {title: [v('clientName'), v('mark') || v('workTitle') || v('inventionTitle') || v('counterparty') || v('area') || 'New matter'].join(' · '),
      number: v('clientCode') || null, practice: v('area') || 'Intellectual property', status: 'Active', scope: scope || null, source: 'Client intake ' + today}}
  };
}

// Contact record for a possible new client. Tagged so the Contacts page can
// list possible clients separately.
export function prospectRecord(values) {
  const v = k => String(values[k] ?? '').trim();
  const person = !v('entityType') || v('entityType') === 'Individual';
  const lines = [
    'Possible new client · ' + (v('status') || 'New inquiry'),
    v('contactName') && 'Contact: ' + v('contactName') + (v('contactTitle') ? ', ' + v('contactTitle') : ''),
    v('workPhone') && 'Phone: ' + v('workPhone'),
    v('referral') && 'Found us through: ' + v('referral'),
    v('area') && 'Work: ' + v('area'),
    v('summary') && 'Need: ' + v('summary'),
    v('adverseName') && 'Other side: ' + v('adverseName'),
    v('relatedName') && 'Related: ' + v('relatedName'),
    v('followUp') && 'Follow up by: ' + v('followUp'),
    'Conflict review: ' + (v('conflictReview') || 'Not reviewed yet'),
    v('notes')
  ].filter(Boolean);
  return {kind: person ? 'person' : 'organization', data: {
    title: v('clientName'), ...(person ? {} : {entity: v('entityType')}),
    email: v('email') || null, address: v('clientAddress') || null,
    description: lines.join('\n'), source: 'Possible new client entered ' + v('intakeDate'),
    tags: 'prospect', sensitivity: 'Restricted'}};
}

// ---------- HTML ----------

// Words a search on the Forms page matches against.
export const formTerms = f => [f.title, f.summary, f.area, f.kind, f.output, ...(f.tags || [])].join(' ').toLowerCase();

// True when every word of the query starts a word in the terms.
export function matchesTerms(terms, query) {
  const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  return words.every(w => new RegExp('(^|[^\\p{L}\\p{N}])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'u').test(terms));
}

export function formsPage({button}) {
  const areas = [...formAreas, ...new Set(forms.map(f => f.area).filter(a => !formAreas.includes(a)))];
  const kinds = [...new Set(forms.map(f => f.kind || f.output))];
  const action = f => f.intake ? 'Start intake' : /agreement|assignment|license|notice|policy/i.test(f.kind || '') ? 'Draft' : f.kind === 'Checklist' ? 'Open' : 'Fill in';
  return `<p>Fill in a form once and the details flow into the document. Fields from the chosen matter and your Firm settings fill in automatically. You choose between alternative wording and switch optional paragraphs on or off. Each letter can go out as an <b>email</b> or a <b>printed letter</b> (print, save as PDF or Word). Nothing is filed or sent by TaskForge.</p>
  <p class="notice"><b>Note:</b> ${h(templateNotice)}</p>
  <div class="row formFilter"><label class="grow">Find a template<input id="formSearch" type="search" placeholder="Try: NDA, allowance, cease, assignment, DMCA" autocomplete="off"></label>
  <label>Type<select id="formKind"><option value="">All types</option>${kinds.map(k => `<option>${h(k)}</option>`).join('')}</select></label></div>
  <p id="formNone" hidden>No template matches. Try a shorter word.</p>
  ${areas.map(a => {
    const list = forms.filter(f => (f.area || 'Other') === a);
    return list.length ? `<section class="card" data-form-area><h2>${h(a)} <small>${list.length}</small></h2>${list.map(f =>
    `<div class="item" data-form-terms="${h(formTerms(f))}" data-form-kind="${h(f.kind || f.output)}"><div class="grow"><b>${h(f.title)}</b> <small class="badge">${h(f.kind || f.output)}</small>${f.fields.some(x => x.key === 'delivery') ? ' <small class="badge plain">Email or printed letter</small>' : /agreement|assignment|license/i.test(f.kind || '') ? ' <small class="badge plain">Document to sign</small>' : ''}<p>${h(f.summary)}</p></div>${button('form', action(f), f.id)}</div>`).join('')}</section>` : '';
  }).join('')}`;
}

export function filler(form, state, rows, {button, options}) {
  const matters = rows.filter(r => !r.deleted && r.kind === 'matter');
  const groups = [...new Set(form.fields.map(f => f.group))];
  const field = f => {
    if (!visible(f, state.values, form.fields)) return '';
    const v = state.values[f.key] ?? '';
    const attrs = `name="${f.key}" data-form-field="1"`;
    const auto = f.from && state.filled?.has(f.key) ? ' <small class="auto">from matter</small>' : '';
    const scan = state.scanned?.[f.key] ? ` <small class="auto scan">from the scan, page ${state.scanned[f.key]} · check it</small>` : '';
    const suggested = f.compute && !state.overridden.has(f.key) && v ? ' <small class="auto">suggested</small>' : '';
    if (f.optional) return `<label class="check"><input type="checkbox" ${attrs} value="yes" ${v === 'yes' ? 'checked' : ''}> ${h(f.label)}</label>`;
    const tag = f.type === 'select' ? `<select ${attrs}>${options(f.options.map(o => [o, o || 'Choose…']), v)}</select>`
      : f.type === 'textarea' ? `<textarea ${attrs} rows="3">${h(v)}</textarea>`
      : `<input ${attrs} type="${f.type === 'date' ? 'date' : 'text'}" value="${h(v)}" ${f.required ? 'required' : ''}>`;
    return `<label class="${f.type === 'textarea' ? 'full' : ''}">${h(f.label)}${f.required ? ' *' : ''}${auto}${scan}${suggested}${tag}${f.help ? `<small>${h(f.help)}</small>` : ''}</label>`;
  };
  const choices = form.choices.length ? `<details open><summary>Choose the wording</summary><div class="grid">${form.choices.map(c =>
    `<label>${h(c.label)}<select data-choice="${c.id}">${options(c.options.map(o => [o[0], o[0]]), state.choices[c.id] || c.options[0][0])}</select></label>`).join('')}</div></details>` : '';
  // Reporting letters on an office action can be filled from the PDF itself.
  const fromPdf = ['finalOA', 'pNonFinal'].includes(form.id) && !state.scanned ? `<div class="oafill"><p><b>Have the office action PDF?</b> TaskForge can read it on this computer and fill in this letter for you to check.</p><label class="button filepick primary">Fill this in from the PDF<input type="file" data-oafile="${h(state.matter || '')}" accept=".pdf,.png,.jpg,.jpeg"></label></div>` : '';
  return `<form id="filler">
  ${fromPdf}
  ${form.prospect ? `<p class="notice"><b>Note:</b> ${h('This saves a contact only. It does not open a matter, run a conflict check or create an attorney-client relationship.')}</p>` : `<p class="notice duty"><b>${h(templateNoticeLead)}</b> ${h(templateNotice.slice(0, -templateNoticeLead.length - 1))} This note is for you and is not printed or sent.</p>`}
  <p>${h(form.guidance)}</p>
  ${form.intake ? '<h2>Conflict heads-up</h2><p class="tip">TaskForge compares the names you enter with the people and organizations already in this workspace, including former names. It is a heads-up, not a conflict check: it cannot see other systems, spelling it does not recognize, or relationships nobody recorded. You must run your firm’s own conflict procedure and decide.</p><div id="conflicts"></div>' : `<div class="row picker"><label class="grow">Matter<select id="formMatter">${options([['', 'No matter · fill in by hand'], ...matters.map(m => [m.id, [m.number, m.title].filter(Boolean).join(' · ')])], state.matter || '')}</select></label></div>`}
  <div class="writerLayout docx"><div>
  ${groups.map((g, i) => `<details ${i < 2 || g === 'Optional paragraphs' || form.fields.some(f => f.group === g && state.scanned?.[f.key]) ? 'open' : ''}><summary>${h(g)}</summary><div class="grid">${form.fields.filter(f => f.group === g).map(field).join('')}</div></details>`).join('')}
  ${choices}
  </div><div><div class="row spread"><b>${h(form.output)} preview <span id="formMode" class="badge"></span></b><small id="formCount"></small></div><div id="formPreview" class="letter"></div></div></div>
  ${form.prospect ? '<div id="formDates" hidden></div>' : '<h2>Suggested docket dates</h2><div id="formDates"></div>'}
  <div class="actions">${button('close', 'Cancel')}${form.prospect ? '<button class="primary">Save as possible new client</button>' : form.intake ? button('intakeDraft', 'Open as draft') + '<button class="primary">Create client and matter</button>' : button('formPrint', 'Print or save as PDF') + button('formWord', 'Download Word') + (form.fields.some(f => f.key === 'delivery') ? button('formEmail', 'Open in email app') : '') + '<button class="primary">Open in drafting studio</button>'}</div>
  </form>`;
}

export function datesHtml(list, canAdd, button) {
  if (!list.length) return '<p>No dates suggested yet. Enter the trigger dates above.</p>';
  return `<p class="notice"><b>Note:</b> Suggestions only, saved as <b>Unverified</b>. TaskForge does not know every rule, extension, office closure or local practice. Check every date against the source and your own docketing rules before relying on it.</p>
  ${list.map((d, i) => `<label class="check"><input type="checkbox" data-date="${i}" checked> <b>${h(longDate(d.due))}</b> · ${h(d.title)}<br><small>${h(d.basis)}</small></label>`).join('')}
  ${canAdd ? button('addDates', 'Add checked dates to docket') : '<p><small>Choose a matter to add these dates to the docket.</small></p>'}`;
}

export function conflictsHtml(hits, link) {
  if (!hits.length) return '<p class="tip">No name matches in this workspace. That does not mean there is no conflict. Follow your firm’s full conflict procedure and record your conclusion.</p>';
  return `<p class="warn">Heads-up: ${hits.length} possible match${hits.length === 1 ? '' : 'es'}. Review each one yourself before going further. A match is not a conflict, and no match is not clearance.</p>${hits.map(x =>
    `<div class="card"><b>${h(x.side)}: ${h(x.name)}</b> matches ${link(x.record)}<br><small>${h(x.roles.join(' · ') || 'No linked matters')}</small></div>`).join('')}`;
}

// Used by the drafting preview and Word export for letter bold text.
export const isMatterLinked = (rows, matter, r) => related(matter, r);

// Paper-style HTML for a letter or memo: headings, **bold**, highlighted [PROMPTS].
// Letters get the shared letter layout (web/letter.js); anything else, such
// as an invoice, keeps the plain paper.
export function paperHtml(text, opts = {}) {
  const L = letterLayout(text);
  if (L.salutation && (L.legend || L.re.length || L.closing)) return '<section class="paper letterpaper">' + letterHtml(text, opts) + '</section>';
  const inline = line => h(line)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\[([^\]\n]+)\]/g, '<mark>[$1]</mark>');
  const notes = (opts.notes || []).length ? `<div class="pnote" role="note"><b>Note for you, not printed or sent.</b> ${opts.notes.map(h).join(' ')}</div>` : '';
  return notes + '<section class="paper">' + String(text).split('\n').slice(0, 3000).map(line =>
    line.startsWith('# ') ? '<h2>' + inline(line.slice(2)) + '</h2>' : inline(line)).join('\n') + '</section>';
}
