// European Patent Office and WIPO (PCT and Madrid) templates. Original
// drafting for TaskForge IP. Every date here is a suggestion: saved
// Unverified with its basis stated, never moved for weekends or holidays,
// and in the office's own time zone.
import {register,text,date,memo,pick,addMonths,endOfMonth,later,letterFields,letterHead,letterClose,closingFields} from './forms.js';

const EPO = {jurisdiction: 'EP', office: 'EPO', zone: 'Europe/Berlin',
  closing: 'If the last day falls on a day when an EPO filing office is closed, the period extends to the next day they are all open (EPC Rule 134(1)); check the EPO’s list of closing days.'};
const PCT = {jurisdiction: 'WO', office: 'WIPO (PCT)', zone: 'Europe/Zurich',
  closing: 'If the last day falls on a day when the International Bureau or the office concerned is closed, the period ends on the next day it is open (PCT Rule 80.5).'};
const MADRID = {jurisdiction: 'WO', office: 'WIPO (Madrid)', zone: 'Europe/Zurich',
  closing: 'If the last day falls on a day when the International Bureau is closed, the period ends on the next day it is open (Madrid Common Regulations Rule 4(4)).'};

const epFields = (group = 'Application') => [
  text('epNumber', 'EP application no.', {group}),
  date('filingDate', 'Filing date', {group, from: 'filed'}),
  text('appTitle', 'Title', {group, from: 'patentTitle'}),
  text('applicant', 'Applicant', {group, from: 'applicant'})
];
const epRe = subject => `**Re: ${subject}, European Patent Application No. {{epNumber}}, “{{appTitle}}”, {{applicant}}; Our Ref.: {{ourRef}}{{?yourRef}}; Your Ref.: {{yourRef}}{{/yourRef}}**`;
const years = Array.from({length: 18}, (_, i) => String(i + 3));

// Patent year N starts on the (N-1)th anniversary of filing; its fee is due on
// the last day of that month, with six more months on payment of a surcharge.
export const epRenewalDue = (filed, year) => endOfMonth(addMonths(filed, 12 * (Number(year) - 1)));
export const epRenewalGrace = (filed, year) => endOfMonth(addMonths(epRenewalDue(filed, year), 6));

export const europeForms = [
  {
    id: 'epSearch', area: 'Patents', kind: 'Client letter', output: 'Reporting letter',
    title: 'European search report received',
    summary: 'Report the EPO search report and opinion and ask whether to request examination.',
    tags: ['EPO', 'European', 'search report', 'search opinion', 'examination request', 'designation fee', 'Rule 70'],
    guidance: 'The examination fee, the designation fee and the reply to the search opinion are all due six months after the Bulletin mentions the search report. For a Euro-PCT application where the EPO was not the searching authority, or where it was, different periods apply (EPC Rules 159 and 161).',
    fields: [
      ...letterFields,
      ...epFields(),
      date('mentionDate', 'Date the Bulletin mentioned the search report', {group: 'Search'}),
      date('examDue', 'Examination request due', {group: 'Search', compute: v => addMonths(v.mentionDate, 6), help: 'Six months from the mention. Not moved for EPO closing days. Verify.'}),
      memo('searchSummary', 'Search report and opinion in brief', {group: 'Search'}),
      text('examCost', 'Estimated cost of examination and reply (optional)', {group: 'Search'}),
      ...closingFields
    ],
    choices: [
      {id: 'advice', label: 'Recommendation', options: [
        ['Proceed', 'We recommend requesting examination and filing amendments that respond to the search opinion.'],
        ['Discuss', 'The citations are significant. We suggest a short call to decide whether amended claims would still cover what matters commercially before you commit to examination.'],
        ['Let it lapse', 'If the European market is no longer a priority, the application can be allowed to lapse by not paying the fees. Please tell us so that we stop work.']]}
    ],
    body: `${letterHead}
${epRe('European Search Report')}

Dear {{repName}}:

The European Patent Office has issued its search report and written opinion on this application. The European Patent Bulletin mentioned the search report on {{mentionDate}}.

# What the search found

{{searchSummary}}

# Next step

To keep the application alive, the examination fee and the designation fee must be paid, and a reply to the search opinion filed, by **{{examDue}}**. {{choice:advice}}{{?examCost}} We estimate the cost at {{examCost}}.{{/examCost}}

${letterClose}`,
    dates: v => v.mentionDate ? [
      {title: 'EP examination request, designation fee and reply to search opinion', months: 6, from: v.mentionDate, trigger: 'Search report mentioned in the European Patent Bulletin', ...EPO,
        basis: 'Six months from the Bulletin mention of the European search report to request examination and pay its fee (EPC Art. 94(1), Rule 70(1)), pay the designation fee (Rule 39(1)) and reply to the search opinion (Rule 70a(1)). Different periods apply to many Euro-PCT applications (Rules 159, 161). Suggested by the European search report form.'}
    ] : []
  },
  {
    id: 'epGrantIntent', area: 'Patents', kind: 'Client letter', output: 'Decision letter',
    title: 'EPO intention to grant (Rule 71(3))',
    summary: 'Report the text the EPO intends to grant and ask for approval, fees and claim translations.',
    tags: ['EPO', 'European', 'Rule 71(3)', 'intention to grant', 'grant fee', 'translations', 'allowance'],
    guidance: 'The four-month period cannot be extended. Missing it means the application is deemed withdrawn, although further processing is available for a fee. Divisionals must be filed while the application is still pending.',
    fields: [
      ...letterFields,
      ...epFields(),
      date('commDate', 'Date of the Rule 71(3) communication', {group: 'Grant'}),
      date('grantDue', 'Reply due', {group: 'Grant', compute: v => addMonths(v.commDate, 4), help: 'Four months from the date the communication bears, not extendable. Verify.'}),
      text('grantFees', 'Grant and publishing fees and translation cost', {group: 'Grant'}),
      memo('changes', 'Examiner’s amendments to the text (optional)', {group: 'Grant'}),
      ...closingFields
    ],
    choices: [
      {id: 'instruct', label: 'Instructions', options: [
        ['Ask for approval', 'Please confirm that we may approve the text, pay the fees and file the translations.'],
        ['Proceed unless told otherwise', 'We will approve the text, pay the fees and file the translations unless we hear from you otherwise one month before the due date.']]}
    ],
    body: `${letterHead}
${epRe('Intention to Grant')}

Dear {{repName}}:

We are pleased to report that the European Patent Office has issued a communication dated {{commDate}} stating that it intends to grant a patent.
{{?changes}}
# Changes made by the examiner

{{changes}}
{{/changes}}
# What is needed and by when

By **{{grantDue}}**, which cannot be extended, we must approve the text, pay the grant and publishing fees and file a translation of the claims into the other two EPO languages. The total is about {{grantFees}}. {{choice:instruct}}

If you would like claims of a different scope, a divisional application must be filed before the grant is mentioned in the European Patent Bulletin.

After grant, the patent must be validated in each country you choose, or registered as a Unitary Patent, within short deadlines. We will write to you about that separately.

${letterClose}`,
    dates: v => v.commDate ? [
      {title: 'EP Rule 71(3) reply: approve text, pay grant fee, file claim translations (not extendable)', months: 4, from: v.commDate, trigger: 'Rule 71(3) communication', ...EPO,
        basis: 'Four months from the Rule 71(3) communication to approve the text, pay the fee for grant and publishing and file the claim translations (EPC Rule 71(3)). Not extendable; further processing is available (Art. 121, Rule 135). Since 1 November 2023 the communication is deemed delivered on the date it bears (Rule 126(2)). Suggested by the EPO intention to grant form.'}
    ] : []
  },
  {
    id: 'epGranted', area: 'Patents', kind: 'Client letter', output: 'Decision letter',
    title: 'European patent granted: validation or Unitary Patent',
    summary: 'Report the grant and ask whether to register unitary effect and which countries to validate.',
    tags: ['EPO', 'European', 'grant', 'validation', 'Unitary Patent', 'unitary effect', 'UPC', 'opposition'],
    guidance: 'The request for unitary effect must be filed within one month of the mention of grant. National validation deadlines are set by each country, most commonly three months. Third parties can oppose for nine months.',
    fields: [
      ...letterFields,
      ...epFields(),
      text('grantNumber', 'EP patent no.', {group: 'Grant', from: 'grantNumber'}),
      date('mentionDate', 'Date the Bulletin mentioned the grant', {group: 'Grant', from: 'granted'}),
      date('unitaryDue', 'Unitary effect request due', {group: 'Grant', compute: v => addMonths(v.mentionDate, 1), help: 'One month from the mention of grant. Verify.'}),
      date('validationDue', 'Usual national validation date', {group: 'Grant', compute: v => addMonths(v.mentionDate, 3), help: 'Three months in most countries; some differ. Verify for each country.'}),
      text('countries', 'Recommended countries', {group: 'Recommendation'}),
      text('cost', 'Estimated cost (optional)', {group: 'Recommendation'}),
      ...closingFields
    ],
    choices: [
      {id: 'route', label: 'Recommendation', options: [
        ['Unitary Patent plus others', 'We recommend registering the patent as a Unitary Patent, which covers the participating EU countries with one renewal fee, and validating separately in {{countries}}.'],
        ['National validations only', 'We recommend validating in {{countries}} only. With a short list of countries this is usually cheaper than a Unitary Patent.'],
        ['Ask the client', 'Please tell us which countries matter to you, and we will recommend the cheapest route.']]}
    ],
    body: `${letterHead}
${epRe('Grant of European Patent{{?grantNumber}} No. {{grantNumber}}{{/grantNumber}}')}

Dear {{repName}}:

We are pleased to report that the European patent was granted. The grant was mentioned in the European Patent Bulletin on {{mentionDate}}.

# Choosing where the patent takes effect

A European patent has no effect until it is registered as a Unitary Patent or validated country by country. {{choice:route}}{{?cost}} We estimate the cost at {{cost}}.{{/cost}}

- A request for unitary effect must be filed by **{{unitaryDue}}**. This date cannot be extended.
- Most countries require validation by **{{validationDue}}**. A few differ, and some require a translation.

Renewal fees are then paid each year to each country, or once to the EPO for a Unitary Patent.

# Opposition

Anyone may oppose the patent at the EPO for nine months from the mention of grant. Please tell us if you would like us to watch the register for oppositions.

${letterClose}`,
    dates: v => v.mentionDate ? [
      {title: 'Request for unitary effect (not extendable)', months: 1, from: v.mentionDate, trigger: 'Mention of grant in the European Patent Bulletin', ...EPO,
        basis: 'One month from the mention of grant to request unitary effect (Regulation (EU) No 1257/2012, Art. 9(1)(g); Rules relating to Unitary Patent Protection, Rule 6(1)). Not extendable. Suggested by the European patent granted form.'},
      {title: 'National validation of European patent (usual date)', months: 3, from: v.mentionDate, trigger: 'Mention of grant in the European Patent Bulletin', ...EPO, office: 'Various',
        basis: 'Three months from the mention of grant is the most common national validation period (EPC Art. 65 and national law). Several countries set other periods or need no filing. Check each country. Suggested by the European patent granted form.',
        closing: 'Each country applies its own closing days; check the rules of the office where you file.'},
      {title: 'EP opposition period ends', months: 9, from: v.mentionDate, trigger: 'Mention of grant in the European Patent Bulletin', ...EPO,
        basis: 'Any third party may oppose within nine months of the mention of grant (EPC Art. 99(1)). Suggested by the European patent granted form.'}
    ] : []
  },
  {
    id: 'epRenewal', area: 'Patents', kind: 'Client letter', output: 'Reminder letter',
    title: 'European renewal fee reminder',
    summary: 'Remind the client of the next EPO renewal fee on a pending application and its grace period.',
    tags: ['EPO', 'European', 'renewal fee', 'annuity', 'annual fee', 'Rule 51'],
    guidance: 'Renewal fees on a pending European application are paid to the EPO from the third year until the year the grant is mentioned; after that they are paid to each country. Fees fall due on the last day of the month of the filing anniversary.',
    fields: [
      ...letterFields,
      ...epFields(),
      pick('year', 'Patent year', years, {group: 'Renewal'}),
      date('feeDue', 'Renewal fee due', {group: 'Renewal', compute: v => epRenewalDue(v.filingDate, v.year), help: 'Last day of the month of the filing anniversary. Verify.'}),
      date('graceEnd', 'Last day with surcharge', {group: 'Renewal', compute: v => epRenewalGrace(v.filingDate, v.year), help: 'Six months later, with an additional fee. Verify.'}),
      text('fee', 'Renewal fee amount', {group: 'Renewal'}),
      ...closingFields
    ],
    choices: [
      {id: 'instruct', label: 'Instructions', options: [
        ['Ask for instructions', 'Please confirm that we should pay this fee.'],
        ['Pay unless told otherwise', 'We will pay this fee unless we hear from you otherwise two weeks before the due date.']]}
    ],
    body: `${letterHead}
${epRe('Renewal Fee for Year {{year}}')}

Dear {{repName}}:

The renewal fee for year {{year}} of this European application, about {{fee}}, is due by **{{feeDue}}**. {{choice:instruct}}

If the fee is not paid by then, it can still be paid until **{{graceEnd}}** with an additional fee of 50%. After that the application is deemed withdrawn.

${letterClose}`,
    dates: v => v.filingDate && v.year ? [
      {title: `EP renewal fee, year ${v.year}`, due: epRenewalDue(v.filingDate, v.year), from: v.filingDate, trigger: 'European filing date', ...EPO,
        basis: `Renewal fee for patent year ${v.year} due on the last day of the month containing the filing anniversary (EPC Art. 86(1), Rule 51(1)). For a Euro-PCT application the year-3 fee is not due before the end of the 31-month period (Rule 159(1)(g)). Payable to the EPO only up to the year in which grant is mentioned (Art. 86(2)). Suggested by the European renewal fee form.`},
      {title: `EP renewal fee, year ${v.year}: last day with surcharge`, due: epRenewalGrace(v.filingDate, v.year), from: v.filingDate, trigger: 'European filing date', ...EPO,
        basis: 'The renewal fee may still be paid with an additional fee until the last day of the sixth month after the due date (EPC Rule 51(2)); the application is otherwise deemed withdrawn (Art. 86(1)). Suggested by the European renewal fee form.'}
    ] : []
  },
  {
    id: 'pctSearch', area: 'Patents', kind: 'Client letter', output: 'Reporting letter',
    title: 'PCT international search report received',
    summary: 'Report the international search and ask about Article 19 amendments or a demand for examination.',
    tags: ['PCT', 'WIPO', 'international search report', 'written opinion', 'Article 19', 'Chapter II', 'demand', 'IPER'],
    guidance: 'Both periods run to whichever is later: a set time from the transmittal of the search report, or a set number of months from priority. National phase entry at 30 or 31 months is not affected.',
    fields: [
      ...letterFields,
      text('pctNumber', 'PCT application number', {group: 'PCT'}),
      date('priorityDate', 'Priority date', {group: 'PCT', from: 'priorityDate'}),
      text('appTitle', 'Title', {group: 'PCT', from: 'patentTitle'}),
      date('transmittal', 'Date the search report was transmitted', {group: 'PCT'}),
      date('art19Due', 'Article 19 amendments due', {group: 'PCT', compute: v => later(addMonths(v.transmittal, 2), addMonths(v.priorityDate, 16)), help: 'Later of 2 months from transmittal or 16 months from priority. Verify.'}),
      date('demandDue', 'Demand for examination due', {group: 'PCT', compute: v => later(addMonths(v.transmittal, 3), addMonths(v.priorityDate, 22)), help: 'Later of 3 months from transmittal or 22 months from priority. Verify.'}),
      memo('searchSummary', 'Search report and written opinion in brief', {group: 'PCT'}),
      ...closingFields
    ],
    choices: [
      {id: 'advice', label: 'Recommendation', options: [
        ['No action now', 'The written opinion is favorable enough that we recommend no amendments or demand now. We will deal with any objections in the national phase.'],
        ['Article 19 amendments', 'We recommend amending the claims under Article 19. The amended claims are published with the application and can help with provisional rights.'],
        ['Demand for examination', 'We recommend filing a demand for international preliminary examination, with amendments and arguments, to obtain a more favorable report before the national phase.']]}
    ],
    body: `${letterHead}
**Re: International Search Report, PCT Application No. {{pctNumber}}, “{{appTitle}}”, priority date {{priorityDate}}; Our Ref.: {{ourRef}}{{?yourRef}}; Your Ref.: {{yourRef}}{{/yourRef}}**

Dear {{repName}}:

The International Searching Authority transmitted its search report and written opinion on {{transmittal}}.

# What the search found

{{searchSummary}}

# Options and deadlines

- Amendments to the claims under Article 19 may be filed by **{{art19Due}}**.
- A demand for international preliminary examination may be filed by **{{demandDue}}**.

{{choice:advice}}

National phase entry is still due 30 months from priority in most countries and 31 months at the European Patent Office.

${letterClose}`,
    dates: v => {
      if (!v.transmittal || !v.priorityDate) return [];
      return [
        {title: 'PCT Article 19 amendments', due: later(addMonths(v.transmittal, 2), addMonths(v.priorityDate, 16)), from: v.transmittal, trigger: 'International search report transmitted', ...PCT,
          basis: 'Article 19 amendments may be filed within two months of transmittal of the international search report or 16 months from priority, whichever is later (PCT Art. 19; Rule 46.1). Suggested by the PCT international search report form.'},
        {title: 'PCT demand for international preliminary examination', due: later(addMonths(v.transmittal, 3), addMonths(v.priorityDate, 22)), from: v.transmittal, trigger: 'International search report transmitted', ...PCT,
          basis: 'A demand may be filed within three months of transmittal of the search report and written opinion or 22 months from priority, whichever is later (PCT Art. 31; Rule 54bis.1(a)). Suggested by the PCT international search report form.'}
      ];
    }
  },
  {
    id: 'madridReg', area: 'Trademarks', kind: 'Client letter', output: 'Reporting letter',
    title: 'International trademark registration (Madrid)',
    summary: 'Report a new international registration, its five-year dependency and the ten-year renewal.',
    tags: ['Madrid', 'WIPO', 'international registration', 'trademark', 'dependency', 'central attack', 'renewal'],
    guidance: 'For five years the international registration depends on the basic US application or registration: if that is cancelled or limited, so is the international registration. Renewal is every ten years, with a six-month grace period.',
    fields: [
      ...letterFields,
      text('mark', 'Mark', {group: 'Mark', from: 'mark'}),
      text('irNumber', 'International registration no.', {group: 'Mark'}),
      date('irDate', 'International registration date', {group: 'Mark'}),
      text('basic', 'Basic US application or registration no.', {group: 'Mark', from: 'registration'}),
      text('designations', 'Countries designated', {group: 'Mark'}),
      date('dependencyEnd', 'Dependency ends', {group: 'Dates', compute: v => addMonths(v.irDate, 60), help: 'Five years from the international registration date. Verify.'}),
      date('renewalDue', 'Renewal due', {group: 'Dates', compute: v => addMonths(v.irDate, 120), help: 'Ten years from the international registration date. Verify.'}),
      ...closingFields
    ],
    choices: [],
    body: `${letterHead}
**Re: International Registration No. {{irNumber}}, {{mark}}; Our Ref.: {{ourRef}}{{?yourRef}}; Your Ref.: {{yourRef}}{{/yourRef}}**

Dear {{repName}}:

We are pleased to report that WIPO registered the mark {{mark}} on {{irDate}} under International Registration No. {{irNumber}}, designating {{designations}}. Each country now examines the mark under its own law and may issue a provisional refusal within 12 or 18 months. We will report any refusal and its deadline.

# Five-year dependency

Until **{{dependencyEnd}}**, the international registration depends on US {{basic}}. If the US application or registration is refused, cancelled or limited in that time, the international registration falls with it to the same extent. Please tell us at once of any challenge to the US mark.

# Renewal

The international registration must be renewed by **{{renewalDue}}**, and every ten years after that. Renewal is possible up to six months late with a surcharge.

${letterClose}`,
    dates: v => v.irDate ? [
      {title: 'Madrid dependency period ends', months: 60, from: v.irDate, trigger: 'International registration date', ...MADRID,
        basis: 'For five years from the international registration date its protection depends on the basic application or registration (Madrid Protocol Art. 6(3)). Suggested by the International trademark registration form.'},
      {title: 'Madrid international registration renewal', months: 120, from: v.irDate, trigger: 'International registration date', ...MADRID,
        basis: 'International registrations last ten years and may be renewed from six months before expiry (Madrid Protocol Art. 6(1), 7(1); Common Regulations Rule 30(1)(a)). Suggested by the International trademark registration form.'},
      {title: 'Madrid renewal: last day with surcharge', months: 126, from: v.irDate, trigger: 'International registration date', ...MADRID,
        basis: 'Renewal may be made up to six months after expiry with a surcharge (Madrid Protocol Art. 7(4); Common Regulations Rule 30(1)(b)). Suggested by the International trademark registration form.'}
    ] : []
  }
];

register(...europeForms);
