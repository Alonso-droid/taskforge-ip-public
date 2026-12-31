// Dispute and enforcement templates. Original drafting for TaskForge IP.
// Demand letters carry legal risk (declaratory judgment, bad-faith assertion
// statutes, anti-SLAPP). Each form's guidance says what to check before sending.
import {register,text,date,memo,pick,addDays,letterFields,letterHead,letterClose,closingFields} from './forms.js';

const recipientFields = [
  text('recipient', 'Recipient', {group: 'Recipient'}),
  text('recipientContact', 'Attention (optional)', {group: 'Recipient'}),
  memo('recipientAddress', 'Recipient address', {group: 'Recipient'})
];
const recipientHead = `{{!isEmail}}{{?firm}}**{{firm}}**
{{/firm}}{{?firmAddress}}{{firmAddress}}
{{/firmAddress}}{{?firm}}
{{/firm}}{{letterDate}}
{{sendLine}}
{{/isEmail}}
{{recipient}}
{{?recipientContact}}Attn: {{recipientContact}}
{{/recipientContact}}{{recipientAddress}}
`;
const senderFields = [
  date('letterDate', 'Letter date', {group: 'Letter', today: true}),
  pick('delivery', 'Send as', ['Email and courier', 'Certified mail', 'Courier', 'Email'], {group: 'Letter',
    help: 'Email: no letterhead, email sign-off. The other choices print the full letter; print it or save it as PDF.'}),
  text('counsel', 'Signing counsel', {group: 'Letter', from: 'counsel'}),
  text('firm', 'Firm name (letterhead)', {group: 'Letter', from: 'firm'}),
  memo('firmAddress', 'Firm address (letterhead)', {group: 'Letter', from: 'firmAddress'}),
  text('firmEmail', 'Firm email (signature)', {group: 'Letter', from: 'firmEmail'}),
  text('firmPhone', 'Firm phone (signature)', {group: 'Letter', from: 'firmPhone'}),
  text('clientName', 'Our client', {group: 'Letter', from: 'clientName'}),
  text('ourRef', 'Our reference', {group: 'Letter', from: 'ourRef'}),
  text('greeting', 'Greeting (optional)', {group: 'Letter', help: 'How the letter opens after “Dear”, for example “Mr. Sample” or “Sir or Madam”. Left empty, the letter uses the recipient’s name exactly as entered.'})
];
const responseDays = pick('replyDays', 'Reply requested within', ['14 days', '10 days', '21 days', '30 days'], {group: 'Letter'});
const replyBy = v => addDays(v.letterDate, parseInt(v.replyDays, 10) || 14);

export const disputeForms = [
  {
    id: 'ceaseDesist', area: 'Disputes and enforcement', kind: 'Demand letter', output: 'Demand letter',
    title: 'Cease-and-desist letter',
    summary: 'Demand that a third party stop infringing a trademark or copyright, or misusing confidential information.',
    tags: ['cease and desist', 'C&D', 'demand', 'infringement', 'trademark', 'copyright', 'trade secret'],
    guidance: 'Before sending, confirm ownership and priority, gather evidence of the use, and consider the recipient’s likely reaction, including a declaratory judgment action in its home court. Do not overstate the claim. For patents, use the patent notice letter.',
    fields: [
      ...senderFields,
      ...recipientFields,
      pick('right', 'Right asserted', ['Trademark', 'Copyright', 'Confidential information'], {group: 'Claim'}),
      text('mark', 'Client’s mark', {group: 'Claim', from: 'mark', when: ['right', 'Trademark']}),
      text('regNumber', 'Registration number(s) (optional)', {group: 'Claim', from: 'registration', when: ['right', 'Trademark']}),
      text('since', 'Client has used the mark since', {group: 'Claim', when: ['right', 'Trademark']}),
      text('theirMark', 'Mark or name the recipient uses', {group: 'Claim', when: ['right', 'Trademark']}),
      text('work', 'Copyrighted work', {group: 'Claim', from: 'workTitle', when: ['right', 'Copyright']}),
      text('crReg', 'Copyright registration (optional)', {group: 'Claim', when: ['right', 'Copyright']}),
      memo('secretDuty', 'Source of the duty of confidence', {group: 'Claim', when: ['right', 'Confidential information'], help: 'For example: the NDA dated …, or employment agreement of a former employee.'}),
      memo('conduct', 'What the recipient is doing', {group: 'Claim', help: 'Products, websites, dates and how you learned of it.'}),
      memo('demands', 'Demands', {group: 'Demands', help: 'For example: stop use within 30 days, withdraw Application No. …, transfer the domain, account for sales.'}),
      responseDays,
      ...closingFields
    ],
    choices: [
      {id: 'tone', label: 'Tone', options: [
        ['Firm', 'Our client takes the protection of its rights seriously and is prepared to enforce them.'],
        ['Cooperative', 'Our client would prefer to resolve this amicably and believes that a prompt business solution is in both parties’ interests.']]}
    ],
    extra: v => ({replyBy: replyBy(v)}),
    body: `${recipientHead}
**Re: {{right}} rights of {{clientName}}; Our Ref.: {{ourRef}}**

Dear {{recipient}}:

We represent {{clientName}} in intellectual property matters. We write about the following activity:

{{conduct}}
{{?mark}}
Our client owns the mark {{mark}}{{?regNumber}}, registered with the US Patent and Trademark Office under No. {{regNumber}}{{/regNumber}}, and has used it{{?since}} since {{since}}{{/since}}. Your use of {{theirMark}} for related goods or services is likely to cause confusion with our client’s mark, and so infringes its rights under the Lanham Act, 15 U.S.C. §§ 1114 and 1125(a), and state law.
{{/mark}}{{?work}}
Our client owns the copyright in {{work}}{{?crReg}}, registered under No. {{crReg}}{{/crReg}}. Copying, distributing, displaying or adapting that work without permission infringes our client’s exclusive rights under the Copyright Act, 17 U.S.C. § 106.
{{/work}}{{?secretDuty}}
You received our client’s confidential information subject to a duty of confidence: {{secretDuty}} Using or disclosing that information outside that duty may constitute breach of contract and misappropriation of trade secrets under the Defend Trade Secrets Act, 18 U.S.C. § 1836, and state law.
{{/secretDuty}}
{{choice:tone}} We therefore ask that you:

{{demands}}

Please confirm in writing by **{{replyBy}}** that you will do so. Please also preserve all documents and data relating to this matter, including electronic records, as they may be relevant to any proceeding.

This letter is not a complete statement of the facts or of our client’s rights, all of which are reserved.

${letterClose}`,
    dates: v => v.letterDate ? [
      {title: 'Reply requested to cease-and-desist letter', days: parseInt(v.replyDays, 10) || 14, from: v.letterDate, trigger: 'Demand letter sent', roll: false, office: 'None (party deadline)',
        basis: 'Reply date set in our own letter; it is not a legal deadline. Diary a follow-up. Suggested by the Cease-and-desist form.'}
    ] : []
  },
  {
    id: 'cdResponse', area: 'Disputes and enforcement', kind: 'Client letter', output: 'Response letter',
    title: 'Response to a demand letter',
    summary: 'Answer a cease-and-desist or patent notice: deny, clarify, negotiate or ask for information.',
    tags: ['response', 'cease and desist', 'demand', 'reply', 'denial', 'patent notice'],
    guidance: 'Every statement may become evidence. Avoid admissions, keep facts general, and consider whether a reply could strengthen willfulness or jurisdiction arguments. Put a litigation hold in place first.',
    fields: [
      ...senderFields,
      ...recipientFields,
      date('theirLetter', 'Date of their letter', {group: 'Their letter'}),
      text('theirClient', 'Party they represent', {group: 'Their letter'}),
      text('theirRights', 'Rights asserted', {group: 'Their letter'}),
      memo('position', 'Our position in brief', {group: 'Response', help: 'For example: different goods and channels; prior use since 2015; the patent does not read on the product because …'}),
      memo('requests', 'Information we ask for (optional)', {group: 'Response'}),
      ...closingFields
    ],
    choices: [
      {id: 'stance', label: 'Stance', options: [
        ['Deny', 'Having reviewed the matter, our client does not agree that it infringes any right of your client, and it does not intend to change its activities.'],
        ['Need more information', 'Your letter does not give enough information for our client to evaluate the allegations. Before our client can respond substantively, please provide the information listed below.'],
        ['Open to discussion', 'Without admitting any liability, our client is willing to discuss whether a practical resolution is possible.']]}
    ],
    body: `${recipientHead}
**Re: Your letter of {{theirLetter}} on behalf of {{theirClient}}; Our Ref.: {{ourRef}}**

Dear {{recipient}}:

We represent {{clientName}} and respond to your letter of {{theirLetter}}, which asserts {{theirRights}}.

{{choice:stance}}

{{position}}
{{?requests}}
Please provide:

{{requests}}
{{/requests}}
This letter is written for the purpose of discussion. It does not waive any of our client’s rights, defenses or claims, all of which are reserved, and is not an admission of any kind.

${letterClose}`,
    dates: () => []
  },
  {
    id: 'patentNotice', area: 'Disputes and enforcement', kind: 'Demand letter', output: 'Notice letter',
    title: 'Patent notice letter',
    summary: 'Give actual notice of a patent to a third party, or invite licensing discussions.',
    tags: ['patent notice', 'actual notice', '287', 'licensing', 'infringement', 'assertion'],
    guidance: 'A specific charge of infringement by a specific product gives actual notice for damages (35 U.S.C. § 287(a)) but also makes a declaratory judgment suit likely. Many states penalize bad-faith patent assertion letters: include the patent number, owner and the specific products, and have a factual basis for each claim.',
    fields: [
      ...senderFields,
      ...recipientFields,
      text('patents', 'Patent number(s)', {group: 'Patent', from: 'grantNumber'}),
      text('owner', 'Patent owner', {group: 'Patent', from: 'applicant'}),
      memo('products', 'Specific products or services', {group: 'Accused products'}),
      memo('claims', 'Claims and how they read (optional)', {group: 'Accused products', help: 'A short claim chart can be enclosed.'}),
      responseDays,
      ...closingFields
    ],
    choices: [
      {id: 'mode', label: 'Kind of letter', options: [
        ['Licensing invitation', 'Our client is making the patent portfolio available for license and believes it may be of interest to you, given your {{products}}. We would welcome a discussion about licensing terms.'],
        ['Notice of infringement', 'Our client believes that your {{products}} infringe at least the claims identified below. This letter is notice of that infringement under 35 U.S.C. § 287(a).{{?claims}}\n\n{{claims}}{{/claims}}']]}
    ],
    extra: v => ({replyBy: replyBy(v)}),
    body: `${recipientHead}
**Re: US Patent No(s). {{patents}}; Our Ref.: {{ourRef}}**

Dear {{recipient}}:

We represent {{owner}}, the owner of US Patent No(s). {{patents}}. Copies are enclosed.

{{choice:mode}}

Please let us hear from you by **{{replyBy}}**. Please also preserve all documents and data relating to the design, sale and marketing of the products identified above.

Our client’s rights are fully reserved.

${letterClose}`,
    dates: v => v.letterDate ? [
      {title: 'Reply requested to patent notice letter', days: parseInt(v.replyDays, 10) || 14, from: v.letterDate, trigger: 'Patent notice sent', roll: false, office: 'None (party deadline)',
        basis: 'Reply date set in our own letter; it is not a legal deadline. Damages for a non-marking patentee may run from actual notice (35 U.S.C. § 287(a)). Suggested by the Patent notice letter form.'}
    ] : []
  },
  {
    id: 'litHold', area: 'Disputes and enforcement', kind: 'Notice', output: 'Hold notice',
    title: 'Litigation hold notice',
    summary: 'Tell client personnel to preserve documents and data relevant to a dispute.',
    tags: ['litigation hold', 'preservation', 'legal hold', 'ESI', 'spoliation', 'discovery'],
    guidance: 'Send as soon as litigation is reasonably anticipated. Suspend auto-delete for the people and systems listed, and get written acknowledgments. Reissue periodically.',
    fields: [
      date('letterDate', 'Date', {group: 'Notice', today: true}),
      text('company', 'Company', {group: 'Notice', from: 'clientName'}),
      text('matterName', 'Matter', {group: 'Notice'}),
      text('from', 'Sent by (legal contact)', {group: 'Notice', from: 'counsel'}),
      memo('recipients', 'Recipients or groups', {group: 'Scope'}),
      memo('topics', 'Subjects covered', {group: 'Scope', help: 'Products, projects, people, customers and time period.'}),
      memo('systems', 'Systems and places to preserve', {group: 'Scope', help: 'Email, chat, shared drives, code repositories, lab notebooks, phones.'}),
      date('since', 'Covers documents from', {group: 'Scope'})
    ],
    choices: [],
    body: `**PRIVILEGED AND CONFIDENTIAL · LEGAL HOLD NOTICE · DO NOT FORWARD**

{{letterDate}}

To: {{recipients}}
From: {{from}}
Re: Preservation of documents and data: {{matterName}}

{{company}} is involved in, or expects, a legal dispute: {{matterName}}. The law requires us to preserve all documents and data that may be relevant. **Effective immediately, do not delete, discard, change or overwrite any of the materials described below**, even if our normal policies would allow it.

# What to keep

Everything, in any form, created or received since {{since}}, relating to:

{{topics}}

“Documents and data” is meant broadly: email, chat and text messages, voicemail, drafts, notes, spreadsheets, presentations, source code and commit history, lab notebooks, photos, calendars and files on personal devices or accounts used for work.

# Where it may be

{{systems}}

# What to do

- Do not delete or edit anything covered, and turn off any automatic deletion you control.
- Do not move covered materials to new locations or devices, or create new documents discussing this matter, except at the request of counsel.
- Tell {{from}} about other people or places that may hold relevant material, and before any device is replaced or an account closed.
- Confirm that you have read and will follow this notice by replying to {{from}}.

This notice stays in force until you are told in writing that it has been lifted. Do not discuss this matter with anyone outside the company. Questions should go to {{from}}.`,
    dates: () => []
  }
];

register(...disputeForms);
