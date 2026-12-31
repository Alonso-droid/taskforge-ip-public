// Agreements and engagement templates. Original drafting for TaskForge IP.
// Starting points only: adapt to the deal, the governing law and the client.
import {register,text,date,memo,pick,letterFields,letterHead,letterClose,closingFields} from './forms.js';

const party = (key, label, group, from) => [
  text(key, label, {group, ...(from ? {from} : {})}),
  text(key + 'Entity', `${label}: entity type and state (optional)`, {group, help: 'For example: a Delaware corporation.'}),
  memo(key + 'Address', `${label}: address`, {group})
];
const named = key => `**{{${key}}}**{{?${key}Entity}}, {{${key}Entity}}{{/${key}Entity}}, with an address at {{${key}Address}}`;
const sign = (...keys) => keys.map(k => `**{{${k}}}**

By: ______________________________
Name:
Title:
Date:`).join('\n\n');
const law = [
  text('governingLaw', 'Governing law (state)', {group: 'Terms'}),
  date('effective', 'Effective date', {group: 'Terms', today: true})
];
const general = n => `# ${n}. General

${n}.1 This agreement is the parties’ entire agreement on its subject and replaces all earlier discussions about it. It may be changed only in a writing signed by both parties.
${n}.2 If any provision is unenforceable, the rest of the agreement continues, and the provision will be enforced to the maximum extent allowed.
${n}.3 A failure or delay in enforcing a right is not a waiver of it.
${n}.4 The laws of {{governingLaw}} govern this agreement, without regard to conflict-of-laws rules.
${n}.5 The agreement may be signed in counterparts and electronically. Each counterpart is an original.`;
const dtsa = `**Whistleblower immunity notice (18 U.S.C. § 1833(b)).** An individual will not be held criminally or civilly liable under any federal or state trade secret law for disclosing a trade secret (a) in confidence to a federal, state or local government official, directly or indirectly, or to an attorney, solely for the purpose of reporting or investigating a suspected violation of law; or (b) in a complaint or other document filed under seal in a lawsuit or other proceeding. An individual who files a lawsuit for retaliation for reporting a suspected violation of law may disclose the trade secret to their attorney and use it in the court proceeding, if they file any document containing the trade secret under seal and do not disclose it except under court order. Nothing in this agreement limits a person’s right to communicate with a government agency.`;
const carveOuts = {
  'California (Cal. Lab. Code § 2870)': 'California Labor Code § 2870',
  'Delaware (19 Del. C. § 805)': 'Delaware Code title 19, § 805',
  'Illinois (765 ILCS 1060/2)': '765 ILCS 1060/2',
  'Kansas (K.S.A. § 44-130)': 'Kansas Statutes § 44-130',
  'Minnesota (Minn. Stat. § 181.78)': 'Minnesota Statutes § 181.78',
  'New Jersey (N.J.S.A. § 34:1B-265)': 'New Jersey Statutes § 34:1B-265',
  'New York (N.Y. Lab. Law § 203-f)': 'New York Labor Law § 203-f',
  'North Carolina (N.C.G.S. § 66-57.1)': 'North Carolina General Statutes § 66-57.1',
  'Utah (Utah Code § 34-39-3)': 'Utah Code § 34-39-3',
  'Washington (RCW 49.44.140)': 'Revised Code of Washington § 49.44.140'
};

const confidentialityCore = (discloser, recipient, n) => `# ${n}. Confidential Information

${n}.1 **Confidential Information** means all non-public information that ${discloser} discloses to ${recipient} in connection with the Purpose, in any form, including technical data, inventions, know-how, source code, product plans, customer and supplier information, pricing and business plans, whether or not marked as confidential, if a reasonable person would understand it to be confidential.
${n}.2 Confidential Information does not include information that the receiving party can show by written records: (a) is or becomes public through no fault of the receiving party; (b) it knew without a duty of confidence before receiving it; (c) it receives from a third party without a duty of confidence; or (d) it develops independently without using the Confidential Information.

# ${n + 1}. Obligations

${n + 1}.1 The receiving party will use Confidential Information only for the Purpose, and will protect it with at least the care it uses for its own similar information, and no less than reasonable care.
${n + 1}.2 It may disclose Confidential Information only to its employees, officers, advisers and contractors who need to know it for the Purpose and who are bound by written or professional confidentiality duties at least as protective as this agreement. It is responsible for their compliance.
${n + 1}.3 If the law or a court requires disclosure, the receiving party may disclose only what is required, after giving the disclosing party prompt notice, where lawful, and reasonable help to seek protective treatment.
${n + 1}.4 The receiving party will not reverse engineer, decompile or analyze the composition of any samples or materials provided, except as the Purpose requires.
${n + 1}.5 On request, or when this agreement ends, the receiving party will return or destroy Confidential Information and confirm this in writing. It may keep copies required by law or kept in routine backups, which remain subject to this agreement.

# ${n + 2}. No License and No Obligation

${n + 2}.1 All Confidential Information remains the property of the disclosing party. Nothing in this agreement grants any license under any patent, copyright, trade secret or other right, except the limited right to use Confidential Information for the Purpose.
${n + 2}.2 Confidential Information is provided “as is”. Neither party must disclose any particular information or enter into any further agreement.`;

const ndaTerm = n => `# ${n}. Term and Remedies

${n}.1 This agreement covers disclosures made during {{disclosurePeriod}} from the Effective Date. The duties in it last for {{survival}} after each disclosure, except that duties for trade secrets last as long as the information remains a trade secret under applicable law.
${n}.2 Unauthorized use or disclosure may cause irreparable harm. The disclosing party may seek an injunction, in addition to any other remedy, without posting a bond where the law allows.`;
const ndaFields = [
  memo('purpose', 'Purpose of the disclosures', {group: 'Terms', help: 'For example: evaluating a possible license of the Company’s battery technology.'}),
  pick('disclosurePeriod', 'Disclosure period', ['one year', 'two years', 'three years'], {group: 'Terms'}),
  pick('survival', 'Confidentiality lasts', ['three years', 'five years', 'two years', 'seven years'], {group: 'Terms'}),
  ...law
];

export const dealForms = [
  {
    id: 'ndaMutual', area: 'Agreements', kind: 'Agreement', output: 'Agreement',
    title: 'Mutual confidentiality agreement (NDA)',
    summary: 'Two-way NDA for exploring a deal, collaboration or license.',
    tags: ['NDA', 'confidentiality', 'mutual', 'non-disclosure', 'CDA', 'trade secret'],
    guidance: 'Define the Purpose narrowly. If only one side will disclose, use the one-way agreement instead.',
    fields: [...party('partyA', 'First party', 'Parties', 'clientName'), ...party('partyB', 'Second party', 'Parties'), ...ndaFields],
    choices: [],
    body: `# Mutual Confidentiality Agreement

This agreement is made as of {{effective}} (the **Effective Date**) between ${named('partyA')}, and ${named('partyB')}. Each party may disclose Confidential Information (as defined below) and each may receive it.

The parties wish to exchange information for the following purpose: {{purpose}} (the **Purpose**).

${confidentialityCore('either party', 'the other', 1)}

${ndaTerm(4)}

${general(5)}

${sign('partyA', 'partyB')}`,
    dates: () => []
  },
  {
    id: 'ndaOneWay', area: 'Agreements', kind: 'Agreement', output: 'Agreement',
    title: 'One-way confidentiality agreement (NDA)',
    summary: 'NDA protecting one party’s disclosures, drafted for the discloser.',
    tags: ['NDA', 'confidentiality', 'unilateral', 'one-way', 'non-disclosure', 'discloser'],
    guidance: 'Use when only your client will disclose. If the other side may share information too, the mutual form is fairer and easier to sign.',
    fields: [...party('discloser', 'Disclosing party', 'Parties', 'clientName'), ...party('recipient', 'Receiving party', 'Parties'), ...ndaFields],
    choices: [
      {id: 'nonSolicit', label: 'Non-solicitation of employees', options: [
        ['None', ''],
        ['Twelve months', '\n\n# 5A. Employees\n\nFor twelve months after the Effective Date, the Recipient will not directly solicit for employment any employee of the Discloser it first met through the Purpose. General advertisements not aimed at those employees are allowed.']]}
    ],
    body: `# Confidentiality Agreement

This agreement is made as of {{effective}} (the **Effective Date**) between ${named('discloser')} (the **Discloser**), and ${named('recipient')} (the **Recipient**).

The Discloser is willing to disclose information to the Recipient for the following purpose: {{purpose}} (the **Purpose**). In these terms, “receiving party” means the Recipient and “disclosing party” means the Discloser.

${confidentialityCore('the Discloser', 'the Recipient', 1)}

${ndaTerm(4)}{{choice:nonSolicit}}

${general(5)}

${sign('discloser', 'recipient')}`,
    dates: () => []
  },
  {
    id: 'empIP', area: 'Agreements', kind: 'Agreement', output: 'Agreement',
    title: 'Employee confidentiality and invention assignment',
    summary: 'Confidentiality, assignment of inventions, prior inventions schedule, state carve-outs and the DTSA notice.',
    tags: ['employee', 'PIIA', 'CIIAA', 'invention assignment', 'confidentiality', 'DTSA', '2870'],
    guidance: 'Sign at hiring, before access to confidential information. Several states limit what an employer can claim and require written notice; check the employee’s state. Non-compete terms are not included and are heavily restricted in many states.',
    fields: [
      ...party('company', 'Company', 'Parties', 'clientName'),
      text('employee', 'Employee name', {group: 'Parties'}),
      pick('state', 'State law carve-out', ['None selected', ...Object.keys(carveOuts)], {group: 'Terms', help: 'The state whose invention assignment statute applies to the employee.'}),
      ...law
    ],
    choices: [],
    extra: v => ({statute: carveOuts[v.state] || ''}),
    body: `# Employee Confidentiality and Invention Assignment Agreement

This agreement is made as of {{effective}} between ${named('company')} (the **Company**), and **{{employee}}** (**I** or **me**). In return for my employment, the Company’s confidential information and other good and valuable consideration, I agree as follows.

# 1. Confidential Information

1.1 **Confidential Information** means non-public information about the Company’s business, technology, products, research, inventions, software, customers, suppliers, finances, personnel and plans, and non-public information that third parties entrust to the Company, in any form.
1.2 During and after my employment, I will hold Confidential Information in strict confidence, use it only to perform my work for the Company and not disclose it to anyone outside the Company without written authorization.
1.3 I will not bring to the Company, or use in my work, any confidential information or materials belonging to a former employer or anyone else.

# 2. Inventions

2.1 **Inventions** means inventions, discoveries, designs, developments, works of authorship, software, data, know-how and improvements, whether or not patentable or registrable, that I make, conceive or first reduce to practice, alone or with others, during my employment.
2.2 I will promptly disclose all Inventions to the Company and keep accurate written records of them, which belong to the Company.
2.3 I assign, and agree to assign, to the Company all my rights in all Inventions that (a) relate to the Company’s business or actual or demonstrably anticipated research or development, (b) result from work I perform for the Company, or (c) use the Company’s equipment, supplies, facilities or Confidential Information. Copyrightable works within the scope of my employment are works made for hire to the extent the law allows.
2.4 Section 2.3 does not apply to an Invention that qualifies fully for exclusion under {{?statute}}{{statute}}{{/statute}}{{!statute}}any applicable state law limiting the assignment of employee inventions{{/statute}}, which in general covers an invention I develop entirely on my own time without using the Company’s equipment, supplies, facilities or trade secret information, unless it relates to the Company’s business or anticipated research or development or results from my work for the Company. I will disclose such Inventions in confidence so the Company can confirm the exclusion applies. Attachment B sets out the statute’s notice where one is required.
2.5 I waive, to the extent the law allows, any moral rights in Inventions assigned to the Company.

# 3. Prior Inventions

Attachment A lists all inventions I made before my employment that I own or co-own and that relate to the Company’s business (**Prior Inventions**). If none are listed, there are none. If I incorporate a Prior Invention into Company work, I grant the Company a non-exclusive, perpetual, irrevocable, worldwide, royalty-free license, with the right to sublicense, to make, use, sell, copy, modify and otherwise exploit it as part of that work.

# 4. Helping Protect the Company’s Rights

During and after my employment, I will help the Company obtain, maintain and enforce rights in Inventions assigned to it, including by signing applications, assignments and declarations. The Company will pay my reasonable expenses. If I am unavailable or unwilling to sign, I appoint the Company and its officers as my attorneys-in-fact to sign those documents for me. This appointment is coupled with an interest and cannot be revoked.

# 5. Leaving the Company

When my employment ends, or earlier if asked, I will return all Company property and Confidential Information and delete Company information from personal devices and accounts after returning a copy. I will tell any new employer about my duties under this agreement.

# 6. Protected Rights

${dtsa}

# 7. Other Terms

7.1 This agreement does not change the at-will nature of my employment, if applicable, and continues after my employment ends.
7.2 The Company may seek an injunction to prevent breach, in addition to other remedies.
7.3 This agreement may be assigned by the Company to a successor. It binds my heirs and legal representatives.
7.4 The laws of {{governingLaw}} govern this agreement. If any provision is unenforceable, it will be limited to the minimum extent needed and the rest remains in effect.
7.5 This agreement is the entire agreement on its subject and may be changed only in a writing signed by me and an authorized officer of the Company.

${sign('company')}

**EMPLOYEE**

______________________________
{{employee}}
Date:

# Attachment A: Prior Inventions

Title, date and brief description (or write “None”):

______________________________________________

# Attachment B: State Law Notice

{{?statute}}This notice is given under {{statute}}. The provisions of this agreement requiring assignment of inventions do not apply to an invention that qualifies fully for exclusion under that law, as summarized in Section 2.4. Insert the statutory text here where the state requires it to be reproduced.{{/statute}}{{!statute}}No state-specific notice selected. Check the law of the employee’s state.{{/statute}}`,
    dates: () => []
  },
  {
    id: 'contractorIP', area: 'Agreements', kind: 'Agreement', output: 'Agreement',
    title: 'Contractor IP and confidentiality agreement',
    summary: 'Assigns deliverables from a consultant or freelancer, with a license to their background IP.',
    tags: ['contractor', 'consultant', 'freelancer', 'work made for hire', 'assignment', 'deliverables'],
    guidance: 'Without a written assignment, a contractor usually owns the copyright in what they create. Sign before work starts, or include consideration for a later signature.',
    fields: [
      ...party('company', 'Company', 'Parties', 'clientName'),
      ...party('contractor', 'Contractor', 'Parties'),
      memo('services', 'Services and deliverables', {group: 'Work'}),
      memo('background', 'Contractor’s background IP (optional)', {group: 'Work', help: 'Pre-existing tools, libraries or materials the contractor will reuse.'}),
      ...law
    ],
    choices: [
      {id: 'openSource', label: 'Open source in deliverables', options: [
        ['Only with approval', '3.4 The Contractor will not include open-source or third-party software in any Deliverable without the Company’s prior written approval of the component and its license.'],
        ['Permissive only', '3.4 The Contractor may include open-source components only under permissive licenses (such as MIT, BSD or Apache 2.0) and will list each one with its license on delivery. Licenses that could require the Company to disclose its own source code are not allowed without written approval.']]}
    ],
    body: `# Contractor Intellectual Property and Confidentiality Agreement

This agreement is made as of {{effective}} between ${named('company')} (the **Company**), and ${named('contractor')} (the **Contractor**). It applies to all services the Contractor performs for the Company, including those described here: {{services}}

# 1. Confidentiality

The Contractor will keep confidential all non-public information it receives from or about the Company, use it only to perform the services, and return or destroy it when the services end. These duties continue after this agreement ends. ${dtsa}

# 2. Ownership of Deliverables

2.1 **Deliverables** means everything the Contractor creates, alone or with others, in performing the services, including software, documents, designs, data, inventions and works of authorship, and all intellectual property rights in them.
2.2 Deliverables that are copyrightable are works made for hire for the Company to the extent the law allows. To the extent they are not, the Contractor assigns to the Company all right, title and interest in all Deliverables, effective on creation.
2.3 The Contractor waives any moral rights in the Deliverables and will obtain the same assignment and waiver from anyone it engages to help.
2.4 The Contractor will sign any further documents the Company reasonably requests to record or perfect its ownership, at the Company’s expense.

# 3. Background IP and Third-Party Materials

3.1 The Contractor keeps ownership of materials it owned before this agreement or develops independently of it{{?background}}, including: {{background}}{{/background}} (**Background IP**).
3.2 To the extent Background IP is included in a Deliverable, the Contractor grants the Company a non-exclusive, perpetual, irrevocable, worldwide, royalty-free, transferable license, with the right to sublicense, to use, copy, modify, distribute and otherwise exploit it as part of the Deliverable.
3.3 The Contractor confirms that the Deliverables will be original and will not, to its knowledge, infringe anyone’s rights.
{{choice:openSource}}

# 4. Independent Contractor

The Contractor is an independent contractor, not an employee, and is responsible for its own taxes and personnel.

${general(5)}

${sign('company', 'contractor')}`,
    dates: () => []
  },
  {
    id: 'founderIP', area: 'Agreements', kind: 'Agreement', output: 'Agreement',
    title: 'Founder technology assignment',
    summary: 'Moves a founder’s pre-formation technology and IP into a new company.',
    tags: ['founder', 'startup', 'technology assignment', 'contribution', 'formation'],
    guidance: 'Investors check this early. Describe the technology broadly, include domain names and code repositories, and confirm no former employer or university claims rights.',
    fields: [
      text('founder', 'Founder name', {group: 'Parties'}),
      ...party('company', 'Company', 'Parties', 'clientName'),
      memo('technology', 'Technology assigned', {group: 'Assets', help: 'Inventions, code, designs, data, domain names, social media handles, trademarks, applications.'}),
      text('consideration', 'Consideration', {group: 'Assets', help: 'For example: the issue of 4,000,000 shares of common stock under the stock purchase agreement of the same date.'}),
      memo('excluded', 'Excluded items (optional)', {group: 'Assets'}),
      ...law
    ],
    choices: [],
    body: `# Technology Assignment Agreement

This agreement is made as of {{effective}} between **{{founder}}** (the **Founder**) and ${named('company')} (the **Company**).

# 1. Assignment

1.1 In exchange for {{consideration}}, the Founder assigns to the Company all of the Founder’s right, title and interest in the following, and all intellectual property rights in them anywhere in the world, including the right to sue for past infringement (together, the **Assigned Technology**):

{{technology}}

1.2 The Assigned Technology also includes all related inventions, improvements, source and object code, documentation, data, know-how, patent applications, registrations and goodwill, whether made before or after the Effective Date and before the Company was formed.{{?excluded}}
1.3 The following are excluded: {{excluded}}{{/excluded}}

# 2. Founder Statements

The Founder confirms that, to the Founder’s knowledge: (a) the Founder owns the Assigned Technology and has not granted any rights in it to anyone else; (b) no former or current employer, university, sponsor or collaborator has any claim to it; and (c) the Assigned Technology does not infringe anyone else’s rights. The Founder will tell the Company promptly if any of these statements stops being true.

# 3. Further Assurances

The Founder will sign any documents and take any steps the Company reasonably requests to record, perfect, maintain or enforce its rights in the Assigned Technology, including patent and trademark assignments for recording, and will transfer all accounts, repositories and domain registrations.

${general(4)}

${sign('company')}

**FOUNDER**

______________________________
{{founder}}
Date:`,
    dates: () => []
  },
  {
    id: 'patentAssign', area: 'Agreements', kind: 'Assignment', output: 'Assignment',
    title: 'Patent assignment (recordable)',
    summary: 'Short-form assignment of patents and applications, ready to record at the USPTO.',
    tags: ['patent assignment', 'record', 'recordation', 'transfer', 'chain of title', '261'],
    guidance: 'Record within three months to protect against a later purchaser without notice (35 U.S.C. § 261). A notarized acknowledgment is prima facie evidence of execution.',
    fields: [
      ...party('assignor', 'Assignor', 'Parties', 'applicant'),
      ...party('assignee', 'Assignee', 'Parties'),
      memo('patents', 'Patents and applications', {group: 'Patents', help: 'Number, filing or issue date, title. One per line.'}),
      text('consideration', 'Consideration', {group: 'Patents', help: 'For example: $10 and other good and valuable consideration.'}),
      date('signed', 'Date of execution', {group: 'Signature', today: true})
    ],
    choices: [
      {id: 'notary', label: 'Acknowledgment', options: [
        ['Notary block', '\n\n# Acknowledgment\n\nState of ______________ )\nCounty of ____________ ) ss.\n\nOn ______________, before me, the undersigned notary public, personally appeared ______________, known to me or proved on satisfactory evidence to be the person whose name is signed above, and acknowledged that they signed it for the purposes stated, with authority to do so.\n\n______________________________\nNotary Public\nMy commission expires:'],
        ['No notary', '']]}
    ],
    body: `# Patent Assignment

For {{consideration}}, the receipt and sufficiency of which are acknowledged, ${named('assignor')} (**Assignor**), assigns to ${named('assignee')} (**Assignee**), and its successors and assigns, Assignor’s entire right, title and interest in and to:

(a) the patents and patent applications listed below (the **Patents**):

{{patents}}

(b) all inventions disclosed in the Patents; all provisional, nonprovisional, continuation, continuation-in-part, divisional, reissue, reexamination, extension and foreign counterpart applications and patents claiming priority from or sharing priority with any of them; and all rights of priority;

(c) all income, royalties and payments now or later due under the Patents; and

(d) all claims and causes of action for past, present and future infringement, with the right to sue for and keep all damages.

Assignor authorizes the Director of the US Patent and Trademark Office, and any foreign patent office, to issue any patent on the Patents to Assignee. Assignor will sign all further papers and give all testimony reasonably needed to perfect, record, prosecute and enforce Assignee’s rights, at Assignee’s expense.

Signed on {{signed}}.

${sign('assignor')}{{choice:notary}}`,
    dates: v => v.signed ? [
      {title: 'Record patent assignment at USPTO', months: 3, from: v.signed, trigger: 'Patent assignment signed', roll: false,
        basis: 'An unrecorded assignment is void against a later purchaser or mortgagee for value without notice unless recorded within three months of its date or before the later purchase (35 U.S.C. § 261). Suggested by the Patent assignment form.'}
    ] : []
  },
  {
    id: 'tmAssign', area: 'Agreements', kind: 'Assignment', output: 'Assignment',
    title: 'Trademark assignment (with goodwill)',
    summary: 'Assigns marks, registrations and the goodwill they symbolize, ready to record.',
    tags: ['trademark assignment', 'goodwill', 'record', 'Assignment Recordation', '1060'],
    guidance: 'A mark must be assigned with its goodwill. An intent-to-use application generally cannot be assigned before a statement of use, except to a successor to the related business (15 U.S.C. § 1060(a)(1)).',
    fields: [
      ...party('assignor', 'Assignor', 'Parties', 'clientName'),
      ...party('assignee', 'Assignee', 'Parties'),
      memo('marks', 'Marks, registrations and applications', {group: 'Marks', from: 'mark', help: 'Mark, registration or serial number, country. One per line.'}),
      text('consideration', 'Consideration', {group: 'Marks'}),
      date('signed', 'Date of execution', {group: 'Signature', today: true})
    ],
    choices: [],
    body: `# Trademark Assignment

For {{consideration}}, the receipt and sufficiency of which are acknowledged, ${named('assignor')} (**Assignor**), assigns to ${named('assignee')} (**Assignee**), and its successors and assigns, all of Assignor’s right, title and interest in and to:

(a) the trademarks, service marks, registrations and applications listed below, and all common-law rights in those marks (the **Marks**):

{{marks}}

(b) the goodwill of the business connected with the use of and symbolized by the Marks;

(c) all registrations, renewals and extensions of the Marks; and

(d) all claims and causes of action for past, present and future infringement or dilution of the Marks, with the right to sue for and keep all damages.

Assignor will sign any further documents reasonably needed to record this assignment in any trademark office and to perfect Assignee’s title, at Assignee’s expense.

Signed on {{signed}}.

${sign('assignor', 'assignee')}`,
    dates: v => v.signed ? [
      {title: 'Record trademark assignment at USPTO', months: 3, from: v.signed, trigger: 'Trademark assignment signed', roll: false,
        basis: 'An unrecorded assignment is void against a later purchaser for value without notice unless recorded within three months of the assignment or before the later purchase (15 U.S.C. § 1060(a)(4)). Suggested by the Trademark assignment form.'}
    ] : []
  },
  {
    id: 'crAssign', area: 'Agreements', kind: 'Assignment', output: 'Assignment',
    title: 'Copyright assignment',
    summary: 'Transfers copyright in identified works, including the right to sue for past infringement.',
    tags: ['copyright assignment', 'transfer', 'record', 'Copyright Office', '204', '205'],
    guidance: 'A transfer of copyright must be in writing and signed by the owner (17 U.S.C. § 204(a)). Recording with the Copyright Office within one month of signing gives priority over a later conflicting transfer (17 U.S.C. § 205(d)).',
    fields: [
      ...party('assignor', 'Assignor', 'Parties'),
      ...party('assignee', 'Assignee', 'Parties', 'clientName'),
      memo('works', 'Works assigned', {group: 'Works', from: 'workTitle', help: 'Title, type of work, author, year, registration number if any.'}),
      text('consideration', 'Consideration', {group: 'Works'}),
      pick('signedWhere', 'Signed', ['In the United States', 'Outside the United States'], {group: 'Signature'}),
      date('signed', 'Date of execution', {group: 'Signature', today: true})
    ],
    choices: [],
    body: `# Copyright Assignment

For {{consideration}}, the receipt and sufficiency of which are acknowledged, ${named('assignor')} (**Assignor**), assigns to ${named('assignee')} (**Assignee**), and its successors and assigns, all right, title and interest throughout the world in and to the following works (the **Works**):

{{works}}

including all copyrights and other rights in the Works, all registrations and applications, all renewals and extensions, all derivative works prepared by or for Assignor, and all claims and causes of action for past, present and future infringement, with the right to sue for and keep all damages.

Assignor waives, to the extent allowed by law, all moral rights in the Works and confirms that Assignor is the sole owner of the rights assigned and has not granted any license or other right in them that remains in effect.

Assignor will sign any further documents reasonably needed to record this assignment with the US Copyright Office or elsewhere.

Signed on {{signed}}.

${sign('assignor', 'assignee')}`,
    dates: v => v.signed ? [
      {title: 'Record copyright assignment', months: v.signedWhere === 'Outside the United States' ? 2 : 1, from: v.signed, trigger: 'Copyright assignment signed', roll: false, office: 'US Copyright Office',
        basis: 'Between conflicting transfers, the first one prevails if recorded within one month of execution in the US, or two months if executed abroad, or before the later transfer is recorded (17 U.S.C. § 205(d)). Suggested by the Copyright assignment form.'}
    ] : []
  },
  {
    id: 'patentLicense', area: 'Agreements', kind: 'License', output: 'Agreement',
    title: 'Patent license agreement (short form)',
    summary: 'Exclusive or non-exclusive patent license with field, territory, royalties, reports and audit.',
    tags: ['patent license', 'royalty', 'exclusive', 'non-exclusive', 'licensing', 'field of use'],
    guidance: 'Royalties for use after the last licensed patent expires are unenforceable unless tied to something else, such as know-how. An exclusive licensee may need the licensor to join any infringement suit.',
    fields: [
      ...party('licensor', 'Licensor', 'Parties', 'clientName'),
      ...party('licensee', 'Licensee', 'Parties'),
      memo('patents', 'Licensed patents', {group: 'Scope', help: 'Number, country, title. One per line.'}),
      text('field', 'Field of use', {group: 'Scope'}),
      text('territory', 'Territory', {group: 'Scope'}),
      text('upfront', 'Upfront fee', {group: 'Money'}),
      text('royalty', 'Royalty rate on Net Sales', {group: 'Money'}),
      text('minimum', 'Annual minimum royalty (optional)', {group: 'Money'}),
      pick('reportDays', 'Royalty reports due', ['45 days after each calendar quarter', '30 days after each calendar quarter', '60 days after each calendar quarter'], {group: 'Money'}),
      ...law
    ],
    choices: [
      {id: 'exclusivity', label: 'Exclusivity', options: [
        ['Non-exclusive', 'a non-exclusive'],
        ['Exclusive', 'an exclusive (even as to the Licensor)'],
        ['Sole', 'a sole (exclusive except as to the Licensor)']]},
      {id: 'sublicense', label: 'Sublicensing', options: [
        ['Not allowed', 'The Licensee may not grant sublicenses.'],
        ['With consent', 'The Licensee may grant sublicenses only with the Licensor’s prior written consent. Each sublicense must be consistent with this agreement, and the Licensee is responsible for its sublicensees.'],
        ['Allowed', 'The Licensee may grant sublicenses consistent with this agreement and will give the Licensor a copy of each within 30 days. The Licensee is responsible for its sublicensees.']]},
      {id: 'enforce', label: 'Enforcement', options: [
        ['Licensor controls', 'The Licensor has the first right, but no obligation, to enforce the Licensed Patents against infringers, at its expense, and keeps any recovery.'],
        ['Licensee may enforce', 'If the Licensor does not act within 90 days after notice of a substantial infringement in the Field, the exclusive Licensee may enforce the Licensed Patents at its own expense, with the Licensor joining as a party if needed. Recoveries are first used to reimburse costs; the Licensee pays the Licensor the royalty on the remainder as if it were Net Sales.']]}
    ],
    body: `# Patent License Agreement

This agreement is made as of {{effective}} (the **Effective Date**) between ${named('licensor')} (the **Licensor**), and ${named('licensee')} (the **Licensee**).

# 1. Definitions

1.1 **Licensed Patents** means the patents and applications listed here, and any patents issuing from them, including continuations, divisionals, reissues, reexaminations and extensions:

{{patents}}

1.2 **Licensed Product** means any product or service whose making, use, sale, offer for sale or import would, but for this license, infringe a Valid Claim in the country where it occurs.
1.3 **Valid Claim** means a claim of an issued, unexpired Licensed Patent that has not been held invalid or unenforceable in a final decision, or a claim of a pending application that has been pending for no more than five years.
1.4 **Net Sales** means amounts invoiced for Licensed Products by the Licensee and its affiliates and sublicensees, less customary trade discounts, returns, and sales taxes and shipping charges separately stated.
1.5 **Field** means {{field}}. **Territory** means {{territory}}.

# 2. License

2.1 The Licensor grants the Licensee {{choice:exclusivity}}, royalty-bearing license under the Licensed Patents to make, have made, use, sell, offer for sale and import Licensed Products in the Field in the Territory.
2.2 {{choice:sublicense}}
2.3 All rights not expressly granted are reserved. No license is implied under any other patent or know-how.

# 3. Payments

3.1 The Licensee will pay a non-refundable upfront fee of {{upfront}} within 30 days of the Effective Date.
3.2 The Licensee will pay a royalty of {{royalty}} of Net Sales of Licensed Products.{{?minimum}} If royalties for any calendar year are less than {{minimum}}, the Licensee will pay the difference with the report for the fourth quarter.{{/minimum}}
3.3 Royalties are due, with a written report showing Licensed Products sold, gross and Net Sales by country and the royalty calculation, {{reportDays}}.
3.4 The Licensee will keep complete records for three years after each report. Once a year, an independent accountant chosen by the Licensor may audit them on reasonable notice. If an underpayment exceeds 5 percent for any period, the Licensee will pay the audit cost as well as the shortfall with interest.
3.5 No royalty is due on a Licensed Product in a country after the last Valid Claim covering it there expires or is finally held invalid.

# 4. Patent Matters

4.1 The Licensor controls the prosecution and maintenance of the Licensed Patents.
4.2 Each party will tell the other promptly of any suspected infringement in the Field. {{choice:enforce}}
4.3 The Licensee will mark Licensed Products with the applicable patent numbers, or a virtual marking address, as permitted by 35 U.S.C. § 287(a).

# 5. Warranties and Liability

5.1 Each party confirms it has authority to enter into this agreement. The Licensor confirms it has the right to grant the license.
5.2 Otherwise, the Licensed Patents are licensed “as is”. The Licensor gives no warranty of validity or that Licensed Products will not infringe third-party rights.
5.3 Neither party is liable for indirect or consequential damages under this agreement, except for breach of confidentiality or the Licensee’s practice of the Licensed Patents outside the license.

# 6. Term and Termination

6.1 This agreement lasts until the last Valid Claim expires, unless terminated earlier.
6.2 Either party may terminate on written notice if the other materially breaches and does not cure within 60 days (30 days for non-payment).
6.3 The Licensor may terminate on written notice if the Licensee becomes insolvent or challenges the validity of a Licensed Patent, to the extent permitted by law.
6.4 On termination, all licenses end, except that the Licensee may sell inventory for 90 days subject to royalties. Accrued payment duties, records and audit rights survive.

${general(7)}

${sign('licensor', 'licensee')}`,
    dates: () => []
  },
  {
    id: 'tmLicense', area: 'Agreements', kind: 'License', output: 'Agreement',
    title: 'Trademark license agreement',
    summary: 'License to use a mark with the quality control the owner needs to keep its rights.',
    tags: ['trademark license', 'quality control', 'brand', 'naked license', 'royalty'],
    guidance: 'The owner must actually control the quality of licensed goods. A license without real control can cause the mark to be lost.',
    fields: [
      ...party('licensor', 'Licensor', 'Parties', 'clientName'),
      ...party('licensee', 'Licensee', 'Parties'),
      memo('marks', 'Licensed marks', {group: 'Scope', from: 'mark'}),
      memo('products', 'Licensed products or services', {group: 'Scope', from: 'goods'}),
      text('territory', 'Territory', {group: 'Scope'}),
      text('fee', 'Royalty or fee', {group: 'Money'}),
      pick('termYears', 'Initial term', ['three years', 'one year', 'two years', 'five years'], {group: 'Terms'}),
      ...law
    ],
    choices: [
      {id: 'exclusivity', label: 'Exclusivity', options: [['Non-exclusive', 'non-exclusive'], ['Exclusive', 'exclusive']]}
    ],
    body: `# Trademark License Agreement

This agreement is made as of {{effective}} between ${named('licensor')} (the **Licensor**), and ${named('licensee')} (the **Licensee**).

# 1. License

1.1 The Licensor grants the Licensee a {{choice:exclusivity}}, non-transferable license to use the following marks (the **Marks**) only on and in connection with the following products or services (the **Licensed Products**) in {{territory}}:

Marks: {{marks}}

Licensed Products: {{products}}

1.2 The Licensee may not sublicense, and may not use the Marks for any other goods or services or combine them with any other mark without the Licensor’s written approval.

# 2. Quality Control

2.1 Licensed Products must meet the Licensor’s quality standards and specifications as provided from time to time, and comply with all laws.
2.2 Before first use, and on request after that, the Licensee will submit samples of Licensed Products, packaging, labels and advertising for the Licensor’s written approval.
2.3 The Licensor may inspect the Licensee’s facilities and products on reasonable notice. The Licensee will correct any deficiency promptly.

# 3. Use of the Marks

3.1 The Licensee will use the Marks only in the form the Licensor approves, with the ® or ™ symbol as appropriate, and with any notice the Licensor requires, such as “{{marks}} is a trademark of {{licensor}}, used under license.”
3.2 All use of the Marks by the Licensee benefits the Licensor. The Licensee will not challenge the Licensor’s ownership of the Marks, or register any confusingly similar mark, domain name or social media account.
3.3 The Licensee will tell the Licensor promptly of any infringement it learns of. The Licensor decides whether to take action.

# 4. Payment

The Licensee will pay {{fee}}, with quarterly reports showing sales of Licensed Products. The Licensor may audit the Licensee’s records once a year.

# 5. Term and Termination

5.1 This agreement lasts {{termYears}} from the Effective Date and renews for successive one-year periods unless either party gives 90 days’ notice before renewal.
5.2 The Licensor may terminate on written notice if the Licensee breaches the quality or use provisions and does not cure within 30 days, or at once if the Licensee becomes insolvent or challenges the Marks.
5.3 On termination, the Licensee will stop all use of the Marks, except that it may sell existing approved inventory for 60 days.

# 6. Indemnity

The Licensee will defend and indemnify the Licensor against claims arising from Licensed Products, including product liability claims, and will carry adequate insurance naming the Licensor as an additional insured. The Licensor will defend and indemnify the Licensee against claims that the Licensee’s authorized use of the Marks infringes a third party’s trademark rights in the Territory.

${general(7)}

${sign('licensor', 'licensee')}`,
    dates: () => []
  },
  {
    id: 'coexist', area: 'Agreements', kind: 'Agreement', output: 'Agreement',
    title: 'Trademark coexistence agreement',
    summary: 'Lets two similar marks coexist with agreed limits, and supports a USPTO consent.',
    tags: ['coexistence', 'consent', 'likelihood of confusion', '2(d)', 'settlement'],
    guidance: 'Examining attorneys give more weight to a detailed agreement that explains why confusion is unlikely and what each side will do to avoid it, rather than a bare consent.',
    fields: [
      ...party('partyA', 'First party', 'Parties', 'clientName'),
      text('markA', 'First party’s mark', {group: 'Parties', from: 'mark'}),
      memo('goodsA', 'First party’s goods, services and channels', {group: 'Parties'}),
      ...party('partyB', 'Second party', 'Parties'),
      text('markB', 'Second party’s mark', {group: 'Parties'}),
      memo('goodsB', 'Second party’s goods, services and channels', {group: 'Parties'}),
      memo('differences', 'Why confusion is unlikely', {group: 'Terms', help: 'Different goods, buyers, channels, trade dress, house marks, geography.'}),
      memo('limits', 'Agreed limits on use', {group: 'Terms'}),
      ...law
    ],
    choices: [],
    body: `# Trademark Coexistence Agreement

This agreement is made as of {{effective}} between ${named('partyA')} (**{{partyA}}**), and ${named('partyB')} (**{{partyB}}**).

# 1. Background

{{partyA}} uses the mark **{{markA}}** for {{goodsA}}. {{partyB}} uses the mark **{{markB}}** for {{goodsB}}. The parties wish to avoid any dispute and believe that confusion between their marks is unlikely, for the reasons in Section 2.

# 2. Why Confusion Is Unlikely

{{differences}}

# 3. Undertakings

3.1 Each party will use its mark only as described in Section 1 and within these limits: {{limits}}
3.2 Each party consents to the other’s use and registration of its mark as described here, and will not oppose, seek to cancel or otherwise challenge it. Each will sign any consent the other reasonably needs for a trademark office, in the form attached or a similar form.
3.3 If either party learns of actual confusion, it will tell the other, and the parties will cooperate in good faith to stop it.
3.4 Neither party will use the other’s mark, or anything confusingly similar, as a domain name, keyword or social media handle without consent.

# 4. Term

This agreement continues for as long as either party uses its mark, and binds and benefits each party’s successors and assigns of the relevant mark and goodwill.

${general(5)}

${sign('partyA', 'partyB')}`,
    dates: () => []
  },
  {
    id: 'ideaLetter', area: 'Agreements', kind: 'Client letter', output: 'Response letter',
    title: 'Unsolicited idea submission response',
    summary: 'Return or decline an unsolicited idea without creating any obligation.',
    tags: ['unsolicited idea', 'submission', 'idea policy', 'reject', 'decline'],
    guidance: 'Send promptly, keep a copy, and do not circulate the submission to product teams.',
    fields: [
      date('letterDate', 'Date', {group: 'Letter', today: true}),
      text('company', 'Company', {group: 'Letter', from: 'clientName'}),
      text('submitter', 'Submitter', {group: 'Submission'}),
      text('greeting', 'Greeting (optional)', {group: 'Submission', help: 'How the letter opens after “Dear”. Left empty, the letter uses the name above exactly as entered.'}),
      memo('submitterAddress', 'Submitter address', {group: 'Submission'}),
      date('received', 'Date received', {group: 'Submission'}),
      text('subject', 'Short description of the submission', {group: 'Submission'}),
      text('sender', 'Signed by', {group: 'Letter'})
    ],
    choices: [
      {id: 'handling', label: 'What we did with it', options: [
        ['Returned unread', 'We are returning your materials. Apart from the person who opened your letter to identify its contents, no one has reviewed them, and we have kept no copies.'],
        ['Deleted', 'Your email has been deleted without being passed to anyone else in the company.'],
        ['Kept for records only', 'We are keeping one copy only as a record of what was received. It has not been shared with anyone involved in product development.']]}
    ],
    body: `{{letterDate}}

{{submitter}}
{{submitterAddress}}

**Re: Your submission received {{received}}: {{subject}}**

Dear {{submitter}}:

Thank you for your interest in {{company}}. It is {{company}}’s long-standing policy not to accept or consider ideas, suggestions or materials that it has not specifically asked for. The policy prevents misunderstandings if we develop products that seem similar to something submitted to us, which often happens because of our own work or that of others.

{{choice:handling}}

This letter does not create any relationship between us, and {{company}} has no obligation of confidentiality or compensation regarding your submission. If you have protected your idea with a patent or registered copyright, you are free to offer it to others.

We wish you success with your idea.

Sincerely,

{{sender}}
{{company}}`,
    dates: () => []
  },
  {
    id: 'engagement', area: 'Client intake and engagement', kind: 'Engagement letter', output: 'Engagement letter',
    title: 'Engagement letter (IP matter)',
    summary: 'Scope, staffing, fees, client duties, deadlines and how the engagement ends.',
    tags: ['engagement', 'retainer', 'fees', 'scope', 'conflict', 'new client'],
    guidance: 'Run the conflict check first. Check your state’s professional conduct rules for anything that must be in writing, especially for contingency or flat fees and advance retainers.',
    fields: [
      ...letterFields,
      memo('scope', 'Scope of the engagement', {group: 'Scope', help: 'For example: preparing, filing and prosecuting a US patent application for the client’s sensor housing.'}),
      memo('excluded', 'Not included (optional)', {group: 'Scope', help: 'For example: foreign filings, opinions on infringement, litigation.'}),
      text('team', 'Who will work on the matter', {group: 'Fees'}),
      text('rates', 'Hourly rates or flat fees', {group: 'Fees'}),
      text('retainer', 'Advance deposit (optional)', {group: 'Fees'}),
      text('estimate', 'Estimate (optional)', {group: 'Fees'}),
      ...closingFields
    ],
    choices: [
      {id: 'billing', label: 'Billing', options: [
        ['Hourly', 'We will charge for our time at the rates listed above, in increments of one-tenth of an hour, and for official fees and out-of-pocket costs at cost.'],
        ['Flat fee', 'We will charge the flat fees listed above for the defined tasks. Official fees, foreign associates’ charges and work outside those tasks are billed separately.'],
        ['Mixed', 'Defined tasks are billed at the flat fees listed above. Other work is billed by the hour at our standard rates. Official fees and out-of-pocket costs are billed at cost.']]}
    ],
    body: `${letterHead}
**Re: Engagement of {{firm}}; Our Ref.: {{ourRef}}**

Dear {{repName}}:

Thank you for choosing us to represent {{clientName}}. This letter confirms the terms of our engagement. Please read it carefully, and sign and return a copy if you agree.

# 1. Our client and the scope of work

Our client is {{clientName}} only, not its owners, officers, employees or affiliates unless we agree otherwise in writing. The engagement covers: {{scope}}{{?excluded}} The engagement does not include {{excluded}}; we would be glad to discuss any of these separately.{{/excluded}}

# 2. Staffing and fees

{{team}} will work on the matter. Rates and fees: {{rates}}. {{choice:billing}}{{?estimate}} Our current estimate is {{estimate}}. An estimate is not a cap: the work depends on what the patent office, other parties and the facts require.{{/estimate}}{{?retainer}} We ask for an advance deposit of {{retainer}}, held in our trust account and applied to final invoices.{{/retainer}} Invoices are due within 30 days. We may stop work, including paying official fees, if invoices remain unpaid, after giving you reasonable notice of any deadline at risk.

# 3. Your responsibilities

You agree to give us complete and accurate information, respond promptly to our requests, and tell us of changes in ownership, contact details or plans. For patent matters, everyone involved has a duty of candor to the USPTO and must share known material information with us. We rely on you to tell us about any public disclosure, sale or offer of an invention, since these can end the right to a patent.

# 4. Deadlines and instructions

We will docket the official deadlines we know about and remind you of them. Many deadlines cannot be extended. If we do not receive your instructions in time, we may be unable to act, and rights may be lost. We will not take action requiring fees or decisions without your instructions, except where we tell you in advance that we will act unless you tell us otherwise.

# 5. No guarantees

We cannot guarantee any result, including that a patent or registration will be granted, of a particular scope, or valid and enforceable.

# 6. Conflicts and confidentiality

We have checked for conflicts of interest based on the information you provided and found none that prevents us from acting. We will keep your information confidential as our professional duties require. We may communicate by unencrypted email and use secure cloud services unless you ask us not to.

# 7. Ending the engagement

You may end the engagement at any time. We may end it as our professional rules allow, including for non-payment, with reasonable notice. Unless ended earlier, the engagement ends when the work described above is complete. After it ends we have no duty to monitor deadlines or tell you of changes in the law, unless we agree in writing to continue. We will keep the file for the period our record policy provides and then may destroy it.

We look forward to working with you.

${letterClose}

**AGREED**

{{clientName}}

By: ______________________________
Name: {{repName}}
Title: {{repTitle}}
Date:`,
    dates: () => []
  }
];

register(...dealForms);
