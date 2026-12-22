// Patent prosecution templates. Original drafting for TaskForge IP.
// Every date here is a suggestion: saved Unverified with its basis stated.
import {register,text,date,memo,pick,due,addMonths,letterFields,letterHead,letterClose,closingFields} from './forms.js';

const months = v => parseInt(v, 10) || 0;
const appFields = (group = 'Application') => [
  text('appNumber', 'US Appl. No.', {group, from: 'application'}),
  date('filingDate', 'Filing date', {group, from: 'filed'}),
  text('appTitle', 'Title', {group, from: 'patentTitle'}),
  text('inventor', 'First-named inventor', {group, from: 'inventor'})
];
const reLine = '**Re: {{subject}}, US Appl. No. {{appNumber}}, filed {{filingDate}}, “{{appTitle}}”, {{inventor}}; Our Ref.: {{ourRef}}{{?yourRef}}; Your Ref.: {{yourRef}}{{/yourRef}}**';
const re = subject => reLine.replace('{{subject}}', subject);
const disclosureDuty = `# Duty of disclosure

Everyone substantively involved in the application, including each inventor, must tell the USPTO about information they know to be material to patentability until the patent issues (37 C.F.R. § 1.56). Please send us any new references, test results, sales or publications that may be relevant, including art cited against related applications here or abroad.`;

export const patentForms = [
  {
    id: 'pFiled', area: 'Patents', kind: 'Client letter', output: 'Reporting letter',
    title: 'Patent application filed',
    summary: 'Confirm a provisional, nonprovisional, design or PCT filing and set out the next deadlines.',
    tags: ['provisional', 'PCT', 'design', 'foreign filing', 'priority', 'filing receipt'],
    guidance: 'Check the filing receipt for errors in names, titles and priority claims. Foreign filing dates run from the earliest priority date, not from this filing.',
    fields: [
      ...letterFields,
      pick('appType', 'Type of application', ['Nonprovisional (utility)', 'Provisional', 'Design', 'PCT international'], {group: 'Application'}),
      ...appFields(),
      date('priorityDate', 'Earliest priority date (if earlier)', {group: 'Application', from: 'priorityDate',
        help: 'Leave blank when this application is the first filing.'}),
      text('applicant', 'Applicant', {group: 'Application', from: 'applicant'}),
      pick('entity', 'Fee status claimed', ['undiscounted', 'small entity', 'micro entity'], {group: 'Application'}),
      pick('publication', 'Publication', ['Will publish at 18 months', 'Nonpublication request filed'], {group: 'Application',
        when: ['appType', 'Nonprovisional (utility)']}),
      memo('missing', 'Items still to file (optional)', {group: 'Application', help: 'For example: signed declarations, assignment, formal drawings, IDS.'}),
      ...closingFields
    ],
    choices: [
      {id: 'receipt', label: 'Filing receipt', options: [
        ['Enclosed', 'The USPTO’s filing receipt is enclosed. Please check the names, title and any priority claims, and tell us of any error so we can request a corrected receipt.'],
        ['To follow', 'The USPTO will issue an official filing receipt in the coming weeks. We will send it to you on arrival.']]}
    ],
    extra: v => {
      const first = v.priorityDate || v.filingDate;
      return {
        foreignDue: addMonths(first, v.appType === 'Design' ? 6 : 12),
        nonprovDue: due(v.filingDate, 12),
        nationalDue: addMonths(first, 30),
        typeText: {'Nonprovisional (utility)': 'nonprovisional utility', 'Provisional': 'provisional', 'Design': 'design', 'PCT international': 'international (PCT)'}[v.appType] || '',
        isProv: v.appType === 'Provisional' ? 'yes' : '',
        isPct: v.appType === 'PCT international' ? 'yes' : '',
        notPct: v.appType !== 'PCT international' ? 'yes' : ''
      };
    },
    body: `${letterHead}
${re('Patent Application Filed')}

Dear {{repName}}:

We filed the above {{typeText}} application with the US Patent and Trademark Office (USPTO) on {{filingDate}} on behalf of {{applicant}}, claiming {{entity}} fee status. {{choice:receipt}}
{{?missing}}
We still need to file: {{missing}}. We will contact you about each item.
{{/missing}}
# What happens next

{{?publication}}The application will be examined in turn, which usually takes one to three years for a first action. {{publication}}.

{{/publication}}{{?isProv}}**Provisional application.** A provisional application is never examined and expires after 12 months. A nonprovisional application claiming its benefit must be filed by **{{nonprovDue}}**. Only what the provisional describes receives its filing date, so please tell us about improvements as they arise.

{{/isProv}}{{?notPct}}**Foreign protection.** To claim priority abroad from this filing, foreign or international (PCT) applications must be filed by **{{foreignDue}}**. Most countries require absolute novelty, so please do not publish or sell before we have discussed foreign filing.

{{/notPct}}{{?isPct}}**National phase.** The international application keeps open more than 150 countries. National and regional phase applications are generally due by **{{nationalDue}}** (30 months from priority; 31 months at the European Patent Office and several other offices). We will write to you well before then.

{{/isPct}}**Foreign filing license.** Because the invention was made in the United States, no application may be filed abroad until the USPTO grants a foreign filing license, usually shown on the filing receipt, or six months have passed since this filing (35 U.S.C. § 184).

${disclosureDuty}

${letterClose}`,
    dates: v => {
      const first = v.priorityDate || v.filingDate;
      if (!v.filingDate) return [];
      const out = [];
      if (v.appType === 'Provisional') out.push({title: 'Nonprovisional claiming provisional benefit due', months: 12, from: v.filingDate, trigger: 'Provisional filed',
        basis: 'Nonprovisional must be filed within 12 months of the provisional to claim its benefit (35 U.S.C. § 119(e)(1); 37 C.F.R. § 1.78(a)). Suggested by the Patent application filed form.'});
      if (v.appType === 'PCT international') out.push({title: 'PCT national stage entry (30 months)', months: 30, from: first, trigger: 'Earliest priority date', office: 'Various',
        basis: 'National stage entry generally due 30 months from the priority date (PCT Art. 22, 39; 35 U.S.C. § 371). Some offices allow 31 months. Suggested by the Patent application filed form.'});
      else out.push({title: v.appType === 'Design' ? 'Foreign design filing priority deadline' : 'Foreign / PCT filing priority deadline', months: v.appType === 'Design' ? 6 : 12, from: first, trigger: 'Earliest priority date', office: 'Various',
        basis: v.appType === 'Design' ? 'Paris Convention priority period for industrial designs is six months (Paris Convention Art. 4C(1)). Suggested by the Patent application filed form.'
          : 'Paris Convention priority period for patents is 12 months (Paris Convention Art. 4C(1); 35 U.S.C. § 119(a)). Suggested by the Patent application filed form.'});
      return out;
    }
  },
  {
    id: 'pNonFinal', area: 'Patents', kind: 'Client letter', output: 'Reporting letter',
    title: 'Non-final office action',
    summary: 'Report a first or non-final rejection, outline the response and ask for instructions.',
    tags: ['office action', 'rejection', '102', '103', '112', '101', 'response'],
    guidance: 'Confirm the response period stated on the action. Most non-final actions set three months, extendable to six with fees.',
    fields: [
      ...letterFields,
      ...appFields(),
      date('mailed', 'Office action mailing date', {group: 'Dates'}),
      pick('period', 'Response period stated in the action', ['3 months', '2 months', '1 month'], {group: 'Dates'}),
      date('dueDate', 'Due date without extension fees', {group: 'Dates', compute: v => due(v.mailed, months(v.period)), help: 'Suggested from the mailing date and the stated period. Verify.'}),
      date('finalDate', 'Latest date with extensions', {group: 'Dates', compute: v => due(v.mailed, 6), help: 'Six months from mailing (35 U.S.C. § 133). Verify.'}),
      text('pending', 'Pending claims', {group: 'Summary'}),
      text('rejected', 'Rejected claims', {group: 'Summary'}),
      text('allowedClaims', 'Allowed or allowable claims (optional)', {group: 'Summary'}),
      memo('rejections', 'Rejections in brief', {group: 'Summary', help: 'One line per ground, for example: Claims 1–10 obvious over Smith in view of Lee (§ 103).'}),
      memo('objections', 'Objections and formal matters (optional)', {group: 'Summary'}),
      memo('assessment', 'Our assessment', {group: 'Recommendation'}),
      memo('plan', 'Proposed response', {group: 'Recommendation', help: 'Arguments, amendments, declarations or an interview.'}),
      text('fee', 'Estimated cost (optional)', {group: 'Recommendation'}),
      ...closingFields
    ],
    choices: [
      {id: 'action', label: 'Action type', options: [['First action', 'first office action'], ['Later non-final action', 'non-final office action']]},
      {id: 'interview', label: 'Examiner interview', options: [
        ['Recommend one', 'We also recommend a telephone or video interview with the examiner before filing, which often clarifies what amendment would be acceptable.'],
        ['Not needed', '']]},
      {id: 'silence', label: 'If no instructions arrive', options: [
        ['Ask again', ''],
        ['Warn of abandonment', ' If we have no instructions by the due date, we will take no action and the application will become abandoned.']]}
    ],
    body: `${letterHead}
${re('Office Action')}

Dear {{repName}}:

The USPTO mailed a {{choice:action}} on {{mailed}} in this application. A copy is enclosed. Our response is due by **{{dueDate}}**. The date can be extended month by month, for increasing fees, up to **{{finalDate}}**.{{choice:silence}}

# The action in brief

Claims {{pending}} are pending and Claims {{rejected}} are rejected.{{?allowedClaims}} Claims {{allowedClaims}} are allowed or would be allowable.{{/allowedClaims}}

{{rejections}}
{{?objections}}
{{objections}}
{{/objections}}
# Our assessment

{{assessment}}

# Proposed response

{{plan}}{{choice:interview}}{{?fee}} We estimate the cost of the response at {{fee}}.{{/fee}}

Please send us your instructions, ideally a month before the due date, so we have time to prepare a draft for your review.

${disclosureDuty}

${letterClose}`,
    dates: v => v.mailed ? [
      {title: 'Office action response due (no extension fees)', months: months(v.period), from: v.mailed, trigger: 'Non-final office action mailed',
        basis: `Shortened statutory period of ${v.period} as stated in the action (37 C.F.R. § 1.134). Extendable for fees under 37 C.F.R. § 1.136(a). Suggested by the Non-final office action form.`},
      {title: 'Office action response: six-month statutory limit', months: 6, from: v.mailed, trigger: 'Non-final office action mailed',
        basis: 'Application abandoned if no reply within six months (35 U.S.C. § 133). Suggested by the Non-final office action form.'}
    ] : []
  },
  {
    id: 'pRestriction', area: 'Patents', kind: 'Client letter', output: 'Reporting letter',
    title: 'Restriction or election requirement',
    summary: 'Explain the groups the examiner identified, the election to make and divisional options.',
    tags: ['restriction', 'election of species', 'divisional', 'unity of invention'],
    guidance: 'An election is required even if we traverse. Non-elected claims can be pursued later in a divisional application filed while this application is pending.',
    fields: [
      ...letterFields,
      ...appFields(),
      date('mailed', 'Requirement mailing date', {group: 'Dates'}),
      pick('period', 'Response period stated', ['2 months', '3 months', '1 month'], {group: 'Dates'}),
      date('dueDate', 'Due date without extension fees', {group: 'Dates', compute: v => due(v.mailed, months(v.period)), help: 'Suggested. Verify.'}),
      memo('groups', 'Groups or species identified', {group: 'Requirement', help: 'For example: Group I, Claims 1–9, a composition; Group II, Claims 10–15, a method of use.'}),
      text('recommendGroup', 'Group or species we recommend electing', {group: 'Requirement'}),
      memo('why', 'Why that election', {group: 'Requirement'}),
      ...closingFields
    ],
    choices: [
      {id: 'traverse', label: 'With or without traverse', options: [
        ['Without traverse', 'We recommend electing without traverse. The requirement appears reasonable, and arguing against it would add cost with little chance of success.'],
        ['With traverse', 'We recommend electing with traverse, meaning we make the election but argue that the requirement is improper. If the examiner maintains it, the argument preserves the issue for a petition.']]}
    ],
    body: `${letterHead}
${re('Restriction Requirement')}

Dear {{repName}}:

The USPTO mailed a restriction requirement on {{mailed}}. The examiner considers that the claims cover more than one invention and requires us to choose one to examine first. Our reply is due by **{{dueDate}}**, extendable for fees.

# The groups

{{groups}}

# Our recommendation

We recommend electing **{{recommendGroup}}**. {{why}}

{{choice:traverse}}

# The other inventions are not lost

Claims we do not elect are withdrawn, not abandoned. They can be pursued in one or more divisional applications, which must be filed while this application is still pending. A divisional application filed as a result of this requirement is protected against double-patenting rejections based on this application (35 U.S.C. § 121). Please consider which of the other groups matter commercially.

${letterClose}`,
    dates: v => v.mailed ? [
      {title: 'Restriction requirement: reply due', months: months(v.period), from: v.mailed, trigger: 'Restriction requirement mailed',
        basis: `Period of ${v.period} as stated in the requirement (37 C.F.R. § 1.143; MPEP 817). Extendable for fees under 37 C.F.R. § 1.136(a), up to six months. Suggested by the Restriction requirement form.`}
    ] : []
  },
  {
    id: 'pMissingParts', area: 'Patents', kind: 'Client letter', output: 'Reporting letter',
    title: 'Notice to file missing parts',
    summary: 'Ask the client for declarations, fees or papers the USPTO says are missing.',
    tags: ['missing parts', 'declaration', 'oath', 'surcharge', 'incomplete'],
    guidance: 'The notice usually sets two months, extendable for fees. A late declaration can sometimes be filed until the issue fee is paid, if an application data sheet names the inventors. Check the notice.',
    fields: [
      ...letterFields,
      ...appFields(),
      date('mailed', 'Notice mailing date', {group: 'Dates'}),
      pick('period', 'Period stated in the notice', ['2 months', '3 months', '1 month'], {group: 'Dates'}),
      date('dueDate', 'Due date without extension fees', {group: 'Dates', compute: v => due(v.mailed, months(v.period)), help: 'Suggested. Verify.'}),
      memo('items', 'What is missing', {group: 'Notice', help: 'For example: filing and search fees and surcharge; signed inventor declarations; English translation.'}),
      memo('fromClient', 'What we need from the client', {group: 'Notice'}),
      text('fees', 'Official fees and surcharge (optional)', {group: 'Notice'}),
      ...closingFields
    ],
    choices: [],
    body: `${letterHead}
${re('Notice to File Missing Parts')}

Dear {{repName}}:

The USPTO mailed a notice on {{mailed}} stating that the following items are needed to complete the application:

{{items}}

The items are due by **{{dueDate}}**. Later filing is possible with extension fees, but please treat this date as firm.{{?fees}} The official fees, including any surcharge, total {{fees}}.{{/fees}}

# What we need from you

{{fromClient}}

Please return the signed documents by email as PDF files. Electronic signatures in the form /First Last/ are accepted for most papers; we will tell you if an original signature is needed.

${letterClose}`,
    dates: v => v.mailed ? [
      {title: 'Missing parts reply due', months: months(v.period), from: v.mailed, trigger: 'Notice to file missing parts mailed',
        basis: `Period of ${v.period} as set in the notice (37 C.F.R. § 1.53(f)). Extendable for fees under 37 C.F.R. § 1.136(a). Suggested by the Notice to file missing parts form.`}
    ] : []
  },
  {
    id: 'pAllowance', area: 'Patents', kind: 'Client letter', output: 'Reporting letter',
    title: 'Notice of allowance (patent)',
    summary: 'Report allowance, the non-extendable issue fee date and the last chance to file continuations.',
    tags: ['allowance', 'issue fee', 'continuation', 'allowed'],
    guidance: 'The issue fee period of three months cannot be extended. Any continuation or divisional must be filed before the patent issues.',
    fields: [
      ...letterFields,
      ...appFields(),
      date('mailed', 'Notice of allowance mailing date', {group: 'Dates'}),
      date('feeDue', 'Issue fee due', {group: 'Dates', compute: v => due(v.mailed, 3), help: 'Three months from mailing, not extendable. Verify.'}),
      text('allowedClaims', 'Allowed claims', {group: 'Allowance'}),
      text('issueFee', 'Issue fee amount', {group: 'Allowance'}),
      memo('reasons', 'Examiner’s reasons for allowance (optional)', {group: 'Allowance'}),
      memo('changes', 'Examiner’s amendment (optional)', {group: 'Allowance'}),
      ...closingFields
    ],
    choices: [
      {id: 'continuation', label: 'Continuation advice', options: [
        ['Ask the client', 'Before the issue fee is paid, please consider whether you would like to pursue claims of a different scope, for example to cover competitor products or later improvements. A continuation application must be filed before this patent issues.'],
        ['Recommend a continuation', 'We recommend filing a continuation application before the issue fee is paid, so that a family member remains pending to pursue claims of a different scope.'],
        ['Not needed', '']]},
      {id: 'instruct', label: 'Issue fee instructions', options: [
        ['Ask for instructions', 'Please confirm that we should pay the issue fee.'],
        ['Pay unless told otherwise', 'We will pay the issue fee unless we hear from you otherwise two weeks before the due date.']]}
    ],
    body: `${letterHead}
${re('Notice of Allowance')}

Dear {{repName}}:

We are pleased to report that the USPTO mailed a notice of allowance on {{mailed}}. Claims {{allowedClaims}} are allowed. A copy of the notice is enclosed.

# Issue fee

The issue fee of {{issueFee}} is due by **{{feeDue}}**. This date **cannot be extended**. If the fee is not paid in time, the application is abandoned. {{choice:instruct}} The patent usually issues a few weeks after payment.
{{?changes}}
# Examiner’s amendment

The examiner made the following changes, which we agreed to: {{changes}}
{{/changes}}{{?reasons}}
# Reasons for allowance

The examiner stated: {{reasons}} Reasons for allowance can affect how the claims are read later. Let us know if you have any concerns.
{{/reasons}}
# Before the patent issues

{{choice:continuation}}

If anyone becomes aware of new prior art before the patent issues, please tell us at once. It may still be possible to have it considered.

${letterClose}`,
    dates: v => v.mailed ? [
      {title: 'Issue fee due (not extendable)', months: 3, from: v.mailed, trigger: 'Notice of allowance mailed',
        basis: 'Issue fee due three months from mailing of the notice of allowance; the period cannot be extended (35 U.S.C. § 151; 37 C.F.R. § 1.311). Suggested by the Notice of allowance (patent) form.'}
    ] : []
  },
  {
    id: 'pMaintenance', area: 'Patents', kind: 'Client letter', output: 'Reminder letter',
    title: 'Maintenance fee reminder',
    summary: 'Remind the client of an upcoming 3.5, 7.5 or 11.5-year fee and its grace period.',
    tags: ['maintenance fee', 'annuity', 'renewal', 'expire'],
    guidance: 'Applies to utility patents only. Design and plant patents have no maintenance fees.',
    fields: [
      ...letterFields,
      text('patentNumber', 'US Patent No.', {group: 'Patent', from: 'grantNumber'}),
      date('issueDate', 'Issue date', {group: 'Patent', from: 'granted'}),
      text('appTitle', 'Title', {group: 'Patent', from: 'patentTitle'}),
      pick('stage', 'Which fee', ['3.5 years', '7.5 years', '11.5 years'], {group: 'Fee'}),
      date('opens', 'Payment window opens', {group: 'Fee', compute: v => due(v.issueDate, {'3.5 years': 36, '7.5 years': 84, '11.5 years': 132}[v.stage] || 36), help: 'Suggested. Verify.'}),
      date('dueDate', 'Due without surcharge', {group: 'Fee', compute: v => due(v.issueDate, {'3.5 years': 42, '7.5 years': 90, '11.5 years': 138}[v.stage] || 42), help: 'Suggested. Verify.'}),
      date('graceEnd', 'Last day with surcharge', {group: 'Fee', compute: v => due(v.issueDate, {'3.5 years': 48, '7.5 years': 96, '11.5 years': 144}[v.stage] || 48), help: 'Suggested. Verify.'}),
      text('fee', 'Fee amount (optional)', {group: 'Fee'}),
      ...closingFields
    ],
    choices: [
      {id: 'ask', label: 'Our request', options: [
        ['Ask whether to pay', 'Please tell us whether to pay this fee. If you no longer need the patent, for example because the product has been discontinued, letting it lapse saves the fee.'],
        ['Pay unless told otherwise', 'We will pay the fee when the window opens unless you tell us otherwise.']]}
    ],
    body: `${letterHead}
**Re: Maintenance Fee, US Patent No. {{patentNumber}}, “{{appTitle}}”, issued {{issueDate}}; Our Ref.: {{ourRef}}{{?yourRef}}; Your Ref.: {{yourRef}}{{/yourRef}}**

Dear {{repName}}:

The {{stage}} maintenance fee for this patent can be paid from **{{opens}}** and is due by **{{dueDate}}**.{{?fee}} The official fee is {{fee}}.{{/fee}} If it is not paid by then, it can still be paid with a surcharge until **{{graceEnd}}**. After that the patent expires.

{{choice:ask}}

Reinstating an expired patent requires a petition showing that the delay was unintentional, and extra fees. It is not guaranteed, and rights acquired by others in the meantime may limit what can be enforced.

${letterClose}`,
    dates: v => {
      if (!v.issueDate) return [];
      const [o, d, g] = {'3.5 years': [36, 42, 48], '7.5 years': [84, 90, 96], '11.5 years': [132, 138, 144]}[v.stage] || [36, 42, 48];
      const basis = 'Utility patent maintenance fees (35 U.S.C. § 41(b); 37 C.F.R. § 1.362). Suggested by the Maintenance fee reminder form.';
      return [
        {title: `Maintenance fee (${v.stage}): window opens`, months: o, from: v.issueDate, trigger: 'Patent issued', basis},
        {title: `Maintenance fee (${v.stage}): due without surcharge`, months: d, from: v.issueDate, trigger: 'Patent issued', basis},
        {title: `Maintenance fee (${v.stage}): last day with surcharge`, months: g, from: v.issueDate, trigger: 'Patent issued', basis}
      ];
    }
  },
  {
    id: 'pAbandoned', area: 'Patents', kind: 'Client letter', output: 'Reporting letter',
    title: 'Notice of abandonment',
    summary: 'Report an abandonment, explain revival and the petition to withdraw the holding.',
    tags: ['abandonment', 'revival', 'petition', 'unintentional'],
    guidance: 'If the client never received the action, a petition to withdraw the holding of abandonment is generally due within two months of the notice. Revival for unintentional delay requires a prompt petition, the missing reply and the fee.',
    fields: [
      ...letterFields,
      ...appFields(),
      date('noticeDate', 'Notice of abandonment mailing date', {group: 'Abandonment'}),
      memo('cause', 'Why the application went abandoned', {group: 'Abandonment', help: 'For example: no reply to the office action mailed …'}),
      text('petitionFee', 'Petition fee (optional)', {group: 'Abandonment'}),
      ...closingFields
    ],
    choices: [
      {id: 'route', label: 'Recommended route', options: [
        ['Revive (unintentional)', 'We recommend filing a petition to revive the application on the ground that the entire delay was unintentional (37 C.F.R. § 1.137(a)). The petition must be filed with the missing reply and the petition fee, and should be filed promptly. Please confirm that the delay was not deliberate; a deliberate decision to let the application lapse cannot be cured this way.'],
        ['Withdraw the holding', 'We believe the abandonment was the Office’s error, because {{cause}}. We recommend a petition asking the USPTO to withdraw the holding of abandonment, which carries no fee if granted on that basis.'],
        ['Let it lapse', 'As you have told us the application is no longer needed, we recommend taking no action.']]}
    ],
    body: `${letterHead}
${re('Notice of Abandonment')}

Dear {{repName}}:

The USPTO mailed a notice on {{noticeDate}} stating that the application is abandoned. {{cause}}

# Options

{{choice:route}}{{?petitionFee}} The official petition fee is {{petitionFee}}.{{/petitionFee}}

Please give us your instructions as soon as possible. Delay can make revival harder and can reduce patent term. Any third party that began using the invention while the application was abandoned may also acquire rights that limit enforcement.

${letterClose}`,
    dates: v => v.noticeDate ? [
      {title: 'Petition to withdraw holding of abandonment', months: 2, from: v.noticeDate, trigger: 'Notice of abandonment mailed',
        basis: 'Petition to withdraw the holding of abandonment should be filed within two months of the notice (37 C.F.R. § 1.181(f); MPEP 711.03(c)). A revival petition under 37 C.F.R. § 1.137(a) has no fixed date but must be filed promptly. Suggested by the Notice of abandonment form.'}
    ] : []
  },
  {
    id: 'pForeign', area: 'Patents', kind: 'Client letter', output: 'Decision letter',
    title: 'Foreign filing decision',
    summary: 'Ask for a decision on PCT, direct national or no foreign filing before the priority year ends.',
    tags: ['foreign filing', 'PCT', 'Paris', 'EPO', 'priority', 'international'],
    guidance: 'Send this at least two months before the priority deadline. Foreign counsel need time to prepare translations and formal papers.',
    fields: [
      ...letterFields,
      ...appFields('Priority application'),
      date('priorityDate', 'Earliest priority date', {group: 'Priority application', from: 'priorityDate'}),
      date('deadline', 'Priority deadline', {group: 'Priority application', compute: v => addMonths(v.priorityDate || v.filingDate, 12), help: '12 months from the earliest priority date, not adjusted for holidays. Verify.'}),
      date('instructBy', 'Please instruct us by', {group: 'Priority application'}),
      text('countries', 'Countries the client has mentioned (optional)', {group: 'Markets'}),
      memo('markets', 'Commercial notes (optional)', {group: 'Markets', help: 'Where the product will be made, sold or licensed; competitors’ locations.'}),
      text('pctCost', 'Estimated PCT cost (optional)', {group: 'Costs'}),
      text('directCost', 'Estimated direct filing cost (optional)', {group: 'Costs'}),
      ...closingFields
    ],
    choices: [
      {id: 'recommend', label: 'Our recommendation', options: [
        ['PCT application', 'We recommend an international (PCT) application. It costs much less now than filing in each country, and postpones the main costs and the choice of countries until 30 or 31 months from the priority date, while you assess the market and receive an international search report.'],
        ['Direct national filings', 'We recommend filing directly in {{countries}}. With a short list of countries, direct filing can be cheaper overall than a PCT application and leads to earlier grants.'],
        ['No foreign filing', 'If foreign markets are not important, you may decide not to file abroad. After the deadline it will usually be impossible to obtain foreign patents for this invention once the US application publishes.']]}
    ],
    body: `${letterHead}
${re('Foreign Filing Decision')}

Dear {{repName}}:

Applications in other countries that claim priority from this application must be filed by **{{deadline}}**. Please give us your instructions by **{{instructBy}}** so that we and our foreign associates have time to prepare.

# Options

1. **International (PCT) application.** One filing that keeps open more than 150 countries for a further 18 months.
2. **Direct national or regional applications**, for example the European Patent Office, China, Japan or Canada.
3. **No foreign filing.**

{{choice:recommend}}
{{?markets}}
**Your markets.** {{markets}}
{{/markets}}{{?pctCost}}
**Costs.** A PCT application would cost about {{pctCost}}.{{?directCost}} Direct filing in the countries above would cost about {{directCost}}.{{/directCost}} Later national phase costs, including translations, are significant and depend on the countries chosen.
{{/pctCost}}
Most countries require absolute novelty. Please avoid any public disclosure of new developments before we have discussed them.

${letterClose}`,
    dates: v => (v.priorityDate || v.filingDate) ? [
      {title: 'Foreign / PCT priority deadline', months: 12, from: v.priorityDate || v.filingDate, trigger: 'Earliest priority date', office: 'Various',
        basis: '12-month Paris Convention priority period (Paris Convention Art. 4C; PCT Art. 8; 35 U.S.C. § 119(a)). Suggested by the Foreign filing decision form.'}
    ] : []
  },
  {
    id: 'pNational', area: 'Patents', kind: 'Client letter', output: 'Decision letter',
    title: 'PCT national phase instructions',
    summary: 'Ask which countries to enter at 30 or 31 months and what is needed for each.',
    tags: ['PCT', 'national phase', 'national stage', '30 months', '31 months', 'EPO'],
    guidance: 'Most offices allow 30 months; the EPO and several others allow 31. Late entry is possible in some countries with restoration, but should never be relied on.',
    fields: [
      ...letterFields,
      text('pctNumber', 'PCT application number', {group: 'PCT'}),
      date('priorityDate', 'Priority date', {group: 'PCT', from: 'priorityDate'}),
      text('appTitle', 'Title', {group: 'PCT', from: 'patentTitle'}),
      date('thirty', '30-month date', {group: 'PCT', compute: v => addMonths(v.priorityDate, 30), help: 'Not adjusted for holidays. Verify.'}),
      date('thirtyOne', '31-month date', {group: 'PCT', compute: v => addMonths(v.priorityDate, 31), help: 'Not adjusted for holidays. Verify.'}),
      memo('searchResult', 'International search report and opinion in brief', {group: 'PCT'}),
      text('countries', 'Recommended countries and regions', {group: 'Recommendation'}),
      text('cost', 'Estimated entry cost (optional)', {group: 'Recommendation'}),
      date('instructBy', 'Please instruct us by', {group: 'Recommendation'}),
      ...closingFields
    ],
    choices: [],
    body: `${letterHead}
**Re: National Phase Entry, PCT Application No. {{pctNumber}}, “{{appTitle}}”, priority date {{priorityDate}}; Our Ref.: {{ourRef}}{{?yourRef}}; Your Ref.: {{yourRef}}{{/yourRef}}**

Dear {{repName}}:

The international phase of this application is ending. To continue protection in individual countries, national or regional phase applications must be filed by **{{thirty}}** in most countries, including the United States, and by **{{thirtyOne}}** at the European Patent Office and several other offices.

# Where things stand

{{searchResult}}

# Our recommendation

We recommend entering {{countries}}.{{?cost}} We estimate the total cost of entry, including official fees, foreign associates and translations, at {{cost}}.{{/cost}} Costs continue in each country through examination and annual renewal fees.

Please give us your instructions by **{{instructBy}}**. Countries not entered by the deadline will be lost.

${letterClose}`,
    dates: v => v.priorityDate ? [
      {title: 'PCT national phase: 30-month date', months: 30, from: v.priorityDate, trigger: 'PCT priority date', office: 'Various',
        basis: '30 months from priority for national phase entry in most designated offices, including the US (PCT Art. 22(1), 39(1); 35 U.S.C. § 371(b)). Suggested by the PCT national phase form.'},
      {title: 'PCT national phase: 31-month date (EPO and others)', months: 31, from: v.priorityDate, trigger: 'PCT priority date', office: 'Various',
        basis: '31 months from priority for regional phase entry at the EPO (EPC Rule 159(1)) and several national offices. Suggested by the PCT national phase form.'}
    ] : []
  },
  {
    id: 'pPriorArt', area: 'Patents', kind: 'Client letter', output: 'Request letter',
    title: 'Prior art and disclosure request',
    summary: 'Explain the duty of disclosure to inventors and ask for references to cite in an IDS.',
    tags: ['IDS', 'information disclosure', 'duty of candor', '1.56', 'prior art'],
    guidance: 'Send at filing and remind the client whenever related applications receive search reports or office actions.',
    fields: [
      ...letterFields,
      ...appFields(),
      memo('related', 'Related applications to monitor (optional)', {group: 'Application'}),
      date('replyBy', 'Please reply by', {group: 'Application'}),
      ...closingFields
    ],
    choices: [],
    body: `${letterHead}
${re('Duty of Disclosure and Request for Prior Art')}

Dear {{repName}}:

Everyone substantively involved in preparing or prosecuting a US patent application, including each inventor, owes the USPTO a duty of candor. They must disclose information they know to be material to patentability until the patent issues (37 C.F.R. § 1.56). Failing to do so can make the whole patent unenforceable, even if the claims are valid.

# What to send us

Please send us, by **{{replyBy}}**:

- Patents, publications, product literature and web pages that any inventor or colleague knows and that relate to the invention, even if you think they are different.
- Information about your own earlier products, sales, offers, demonstrations or publications.
- Search reports, office actions and cited references from related applications here or abroad{{?related}}, including {{related}}{{/related}}.
- Anything that contradicts a statement made in the application, such as test results.

When in doubt, send it to us. We will decide what to cite in an information disclosure statement (IDS). Earlier citation also costs less: an IDS filed after a first action or after allowance may need a fee or a statement about when the information was learned.

This duty continues until the patent issues. Please keep sending us relevant information as you learn it.

${letterClose}`,
    dates: () => []
  },
  {
    id: 'pDisclosure', area: 'Patents', kind: 'Form', output: 'Invention disclosure',
    title: 'Invention disclosure form',
    summary: 'Capture what the inventors made, how it works, who contributed and what has been disclosed.',
    tags: ['invention disclosure', 'IDF', 'inventors', 'conception', 'record'],
    guidance: 'Ask the inventors to complete this before the drafting meeting. Disclosure dates drive the US grace period and foreign bars.',
    fields: [
      text('appTitle', 'Working title', {group: 'Invention', from: 'patentTitle'}),
      date('submitted', 'Date submitted', {group: 'Invention', today: true}),
      memo('inventors', 'Contributors (name, employer, citizenship, contribution)', {group: 'People'}),
      memo('problem', 'Problem solved', {group: 'Invention'}),
      memo('solution', 'How the invention solves it', {group: 'Invention'}),
      memo('details', 'How it works, with examples and alternatives', {group: 'Invention', help: 'Include ranges, materials, steps and variations that would also work. Attach drawings, data or code.'}),
      memo('advantages', 'Advantages over existing approaches', {group: 'Invention'}),
      memo('closest', 'Closest known products, patents or papers', {group: 'Prior art'}),
      date('conceived', 'Date first conceived (approximate)', {group: 'Dates'}),
      date('builtDate', 'Date first built or tested (optional)', {group: 'Dates'}),
      date('disclosedDate', 'Earliest disclosure outside the company (optional)', {group: 'Dates', help: 'Publications, talks, posters, demos, websites, grant applications, theses.'}),
      memo('disclosedHow', 'How and to whom it was disclosed', {group: 'Dates'}),
      date('offerDate', 'Earliest sale or offer for sale (optional)', {group: 'Dates'}),
      memo('funding', 'Government grants, sponsors or collaborators', {group: 'Rights', help: 'Federal funding triggers Bayh-Dole reporting obligations.'}),
      memo('agreements', 'NDAs, joint development or material transfer agreements', {group: 'Rights'}),
      memo('commercial', 'Products and timing where it will be used', {group: 'Commercial'})
    ],
    choices: [],
    body: `**CONFIDENTIAL · PREPARED AT THE REQUEST OF COUNSEL**

# Invention disclosure: {{appTitle}}

Submitted: {{submitted}}

# Contributors

{{inventors}}

Inventorship is a legal question decided by who contributed to the claims as filed. Listing a name here does not decide it.

# The invention

**Problem.** {{problem}}

**Solution.** {{solution}}

**How it works.** {{details}}

**Advantages.** {{advantages}}

# Closest prior art

{{closest}}

# Key dates

- Conceived: {{conceived}}
{{?builtDate}}- First built or tested: {{builtDate}}
{{/builtDate}}{{?disclosedDate}}- First disclosed outside the company: {{disclosedDate}}. {{disclosedHow}}
{{/disclosedDate}}{{?offerDate}}- First sale or offer: {{offerDate}}
{{/offerDate}}{{!disclosedDate}}{{!offerDate}}- No public disclosure, sale or offer known.
{{/offerDate}}{{/disclosedDate}}
# Rights and agreements

{{?funding}}**Funding and collaborators.** {{funding}}

{{/funding}}{{?agreements}}**Agreements.** {{agreements}}

{{/agreements}}# Commercial plans

{{commercial}}`,
    dates: v => [
      v.disclosedDate && {title: 'US grace period ends (disclosure)', months: 12, from: v.disclosedDate, trigger: 'Disclosure reported on invention disclosure form', roll: false,
        basis: 'One-year US grace period for the inventor’s own disclosure (35 U.S.C. § 102(b)(1)(A)). Absolute-novelty countries may already be barred. Suggested by the Invention disclosure form.'},
      v.offerDate && {title: 'US grace period ends (sale or offer)', months: 12, from: v.offerDate, trigger: 'Sale or offer reported on invention disclosure form', roll: false,
        basis: 'One-year US grace period from the inventor’s own sale or offer for sale (35 U.S.C. § 102(b)(1)). Suggested by the Invention disclosure form.'}
    ].filter(Boolean)
  }
];

register(...patentForms);
