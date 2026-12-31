// Trademark and copyright templates. Original drafting for TaskForge IP.
// Every date here is a suggestion: saved Unverified with its basis stated.
import {register,text,date,memo,pick,due,addDays,addMonths,letterFields,letterHead,letterClose,closingFields} from './forms.js';

const markFields = (group = 'Mark') => [
  text('mark', 'Mark', {group, from: 'mark'}),
  text('serial', 'US Serial No.', {group, from: 'tmApplication'}),
  text('classes', 'Classes', {group, from: 'classes'}),
  memo('goods', 'Goods and services', {group, from: 'goods'})
];
const tmRe = subject => `**Re: ${subject}, {{mark}}, US Serial No. {{serial}}, Class(es) {{classes}}; Our Ref.: {{ourRef}}{{?yourRef}}; Your Ref.: {{yourRef}}{{/yourRef}}**`;
const signature = `__________________
{{signer}}
{{?signerTitle}}{{signerTitle}}
{{/signerTitle}}{{?signerAddress}}{{signerAddress}}
{{/signerAddress}}{{?signerEmail}}{{signerEmail}}{{/signerEmail}}`;
const signerFields = group => [
  text('signer', 'Signed by', {group, from: 'counsel'}),
  text('signerTitle', 'Title or capacity (optional)', {group}),
  memo('signerAddress', 'Address', {group, from: 'firmAddress'}),
  text('signerEmail', 'Email and phone', {group})
];

export const markForms = [
  {
    id: 'tmClearance', area: 'Trademarks', kind: 'Client letter', output: 'Opinion letter',
    title: 'Trademark clearance report',
    summary: 'Report search results for a proposed mark with a risk rating and next steps.',
    tags: ['clearance', 'search', 'availability', 'likelihood of confusion', 'knockout'],
    guidance: 'State the scope of the search and its limits. A search cannot find every unregistered use, and risk is a judgment, not a guarantee.',
    fields: [
      ...letterFields,
      text('mark', 'Proposed mark', {group: 'Search', from: 'mark'}),
      memo('goods', 'Goods and services searched', {group: 'Search', from: 'goods'}),
      pick('scope', 'Search scope', ['Knockout search of USPTO records', 'Full search (USPTO, state, common law, domains)', 'Full search plus selected foreign registers'], {group: 'Search'}),
      text('vendor', 'Search vendor and report date (optional)', {group: 'Search'}),
      memo('closest', 'Closest references found', {group: 'Findings', help: 'Mark, owner, goods, status and why it matters.'}),
      memo('distinctiveness', 'Distinctiveness of the proposed mark', {group: 'Findings'}),
      memo('suggestions', 'Ways to reduce risk (optional)', {group: 'Findings'}),
      ...closingFields
    ],
    choices: [
      {id: 'risk', label: 'Overall risk', options: [
        ['Low', '**Low.** We found nothing that, in our view, presents a significant obstacle to use or registration.'],
        ['Moderate', '**Moderate.** The references below could lead to a refusal or an objection from their owners. Use and registration may be possible, but you should weigh the risk before investing in the brand.'],
        ['High', '**High.** At least one reference is close enough that we would expect a refusal or a dispute. We recommend choosing a different mark or getting consent first.']]}
    ],
    body: `${letterHead}
**Re: Clearance Search for {{mark}}; Our Ref.: {{ourRef}}{{?yourRef}}; Your Ref.: {{yourRef}}{{/yourRef}}**

Dear {{repName}}:

You asked us whether {{mark}} is available to use and register for:

{{goods}}

# Our conclusion

{{choice:risk}}

# What we searched

We reviewed a {{scope}}{{?vendor}} ({{vendor}}){{/vendor}}. No search is complete. Unregistered local uses, recent filings not yet in the databases, and marks with different spellings or meanings may not appear.

# Distinctiveness

{{distinctiveness}}

# Closest references

{{closest}}
{{?suggestions}}
# Reducing the risk

{{suggestions}}
{{/suggestions}}
# Next steps

If you decide to proceed, we recommend filing a US application promptly, since rights between competing applicants generally depend on who filed or used first. Please do not invest heavily in the mark until it has been filed and, ideally, examined.

This letter is based on the information available on the search date and is for your use only.

${letterClose}`,
    dates: () => []
  },
  {
    id: 'tmFiled', area: 'Trademarks', kind: 'Client letter', output: 'Reporting letter',
    title: 'Trademark application filed',
    summary: 'Confirm a US filing, the filing basis and what to expect during examination.',
    tags: ['application', 'intent to use', '1(b)', 'use based', '44(e)', 'Paris priority'],
    guidance: 'Use-based applications need a specimen showing the mark as actually used. Intent-to-use applications will need a statement of use later.',
    fields: [
      ...letterFields,
      ...markFields('Application'),
      date('filingDate', 'Filing date', {group: 'Application', from: 'tmFiled'}),
      text('owner', 'Applicant', {group: 'Application', from: 'applicant'}),
      pick('basis', 'Filing basis', ['Use in commerce, § 1(a)', 'Intent to use, § 1(b)', 'Foreign application, § 44(d)', 'Foreign registration, § 44(e)'], {group: 'Application'}),
      ...closingFields
    ],
    choices: [],
    extra: v => ({parisDue: addMonths(v.filingDate, 6), itu: /1\(b\)/.test(v.basis || '') ? 'yes' : ''}),
    body: `${letterHead}
${tmRe('Trademark Application Filed')}

Dear {{repName}}:

We filed an application with the US Patent and Trademark Office (USPTO) on {{filingDate}} to register {{mark}} in the name of {{owner}}, based on {{basis}}, for:

{{goods}}

The serial number is {{serial}}. A copy of the filing receipt is enclosed.

# What happens next

An examining attorney usually reviews the application several months after filing. If there are objections, we will receive an office action, which needs a response within three months. If the mark is approved, it is published in the Official Gazette, and anyone who believes they would be harmed has 30 days to oppose it or ask for more time.
{{?itu}}
Because the application is based on intent to use, the mark will not register until we file a statement of use showing actual use in commerce. We will remind you when that is due.
{{/itu}}
# Protecting the mark now

- Use the ™ symbol, not ®, until the mark registers.
- Use the mark consistently and keep dated examples of how it appears on products, packaging, websites and advertising.
- Tell us if you see a similar mark in use or if you expand into new products.
- To file abroad and claim this filing date, foreign applications must be filed by **{{parisDue}}**.

You may receive official-looking solicitations from private companies offering monitoring or registry services. They are not from the USPTO. Please send them to us before paying anything.

${letterClose}`,
    dates: v => v.filingDate ? [
      {title: 'Trademark: Paris priority deadline for foreign filings', months: 6, from: v.filingDate, trigger: 'US trademark application filed', office: 'Various',
        basis: 'Six-month Paris Convention priority period for trademarks (Paris Convention Art. 4C(1); 15 U.S.C. § 1126(d)). Suggested by the Trademark application filed form.'}
    ] : []
  },
  {
    id: 'tmPublished', area: 'Trademarks', kind: 'Client letter', output: 'Reporting letter',
    title: 'Trademark published for opposition',
    summary: 'Report publication in the Official Gazette and the 30-day opposition period.',
    tags: ['publication', 'Official Gazette', 'opposition', 'TTAB'],
    guidance: 'Third parties may file an opposition, or a request to extend time to oppose, within 30 days of publication.',
    fields: [
      ...letterFields,
      ...markFields('Application'),
      date('published', 'Publication date', {group: 'Publication'}),
      date('opposeBy', 'Opposition period ends', {group: 'Publication', compute: v => due(addDays(v.published, 30), 0), help: '30 days from publication. Verify.'}),
      ...closingFields
    ],
    choices: [
      {id: 'basis', label: 'Next step after publication', options: [
        ['Registration (use-based)', 'If no one opposes, the registration should issue about three months later.'],
        ['Notice of allowance (intent to use)', 'If no one opposes, the USPTO will issue a notice of allowance about two months later. The mark registers once we file an accepted statement of use.']]}
    ],
    body: `${letterHead}
${tmRe('Published for Opposition')}

Dear {{repName}}:

Good news: the examining attorney approved the application, and the mark was published in the USPTO’s Official Gazette on {{published}}.

Publication gives others the chance to object. Anyone who believes they would be harmed by the registration may file an opposition with the Trademark Trial and Appeal Board, or ask for more time to do so, by **{{opposeBy}}**. We will monitor the record and tell you at once if that happens.

{{choice:basis}}

${letterClose}`,
    dates: v => v.published ? [
      {title: 'Opposition period ends', days: 30, from: v.published, trigger: 'Mark published for opposition', office: 'USPTO (TTAB)',
        basis: 'Opposition or extension request due within 30 days of publication (15 U.S.C. § 1063(a); 37 C.F.R. § 2.101, § 2.102). Suggested by the Trademark published form.'}
    ] : []
  },
  {
    id: 'tmOpposed', area: 'Trademarks', kind: 'Client letter', output: 'Reporting letter',
    title: 'Opposition filed against client’s mark',
    summary: 'Report a TTAB opposition, the answer date and the options: defend, settle or amend.',
    tags: ['opposition', 'TTAB', 'answer', 'inter partes', 'settlement'],
    guidance: 'The Board sets the answer date in its institution order, normally 40 days from the order. Check the order and the trial schedule.',
    fields: [
      ...letterFields,
      ...markFields('Application'),
      text('opposer', 'Opposer', {group: 'Opposition'}),
      text('proceeding', 'Opposition No.', {group: 'Opposition'}),
      date('instituted', 'Institution order date', {group: 'Opposition'}),
      date('answerDue', 'Answer due', {group: 'Opposition', compute: v => due(addDays(v.instituted, 40), 0), help: 'Usually 40 days from the institution order. Verify against the order.'}),
      memo('grounds', 'Grounds pleaded', {group: 'Opposition', help: 'For example: likelihood of confusion with Reg. No. …; mere descriptiveness; lack of bona fide intent to use.'}),
      memo('assessment', 'Our assessment', {group: 'Assessment'}),
      text('budget', 'Budget through trial (optional)', {group: 'Assessment'}),
      ...closingFields
    ],
    choices: [
      {id: 'recommend', label: 'Our recommendation', options: [
        ['Answer and explore settlement', 'We recommend filing an answer to protect your position while we contact the opposer’s counsel about a settlement, such as a coexistence agreement or a narrowed description of goods.'],
        ['Defend through trial', 'We recommend defending the application. In our view the opposition is weak for the reasons above.'],
        ['Amend or abandon', 'We recommend narrowing the goods to avoid the conflict or, if that is not commercially acceptable, considering a different mark. Abandoning the application without the opposer’s consent results in judgment against you.']]}
    ],
    body: `${letterHead}
${tmRe('Opposition No. {{proceeding}}')}

Dear {{repName}}:

{{opposer}} has filed an opposition against the application. The Trademark Trial and Appeal Board instituted the proceeding on {{instituted}}. Our answer is due by **{{answerDue}}**. If no answer is filed, the Board may enter default judgment and refuse registration.

# The opposition

{{grounds}}

# Our assessment

{{assessment}}

# Options

{{choice:recommend}}{{?budget}} We estimate the cost of defending through trial at {{budget}}; most oppositions settle well before then.{{/budget}}

An opposition is like a short lawsuit with written evidence. It decides only whether the mark can be registered, not whether you may use it, but the opposer may raise use issues separately.

${letterClose}`,
    dates: v => v.instituted ? [
      {title: 'TTAB opposition: answer due', days: 40, from: v.instituted, trigger: 'Opposition instituted', office: 'USPTO (TTAB)',
        basis: 'Answer due as set in the institution order, normally 40 days from its date (37 C.F.R. § 2.105(a); TBMP 310.03). Suggested by the Opposition filed form.'}
    ] : []
  },
  {
    id: 'tmWatch', area: 'Trademarks', kind: 'Client letter', output: 'Advice letter',
    title: 'Watch notice: conflicting application',
    summary: 'Report a similar third-party filing and the options before the opposition window closes.',
    tags: ['watch', 'monitoring', 'letter of protest', 'extension of time to oppose', 'conflict'],
    guidance: 'A letter of protest is usually most effective before publication. After publication, the opposition or extension deadline is 30 days.',
    fields: [
      ...letterFields,
      text('mark', 'Client’s mark', {group: 'Client mark', from: 'mark'}),
      text('regNumber', 'Client’s registration or serial number', {group: 'Client mark', from: 'registration'}),
      text('theirMark', 'Conflicting mark', {group: 'Conflicting filing'}),
      text('theirOwner', 'Applicant', {group: 'Conflicting filing'}),
      text('theirSerial', 'Serial No.', {group: 'Conflicting filing'}),
      memo('theirGoods', 'Goods and services', {group: 'Conflicting filing'}),
      date('theirPublished', 'Publication date (if published)', {group: 'Conflicting filing'}),
      memo('assessment', 'Our assessment', {group: 'Assessment'}),
      ...closingFields
    ],
    choices: [
      {id: 'recommend', label: 'Our recommendation', options: [
        ['Extension of time to oppose', 'We recommend requesting an extension of time to oppose. It costs little, preserves your rights and gives us time to contact the applicant.'],
        ['Letter of protest', 'Because the application has not yet been published, we recommend a letter of protest asking the examining attorney to consider your registration as a bar to registration.'],
        ['Demand letter', 'We recommend writing to the applicant to ask them to withdraw or narrow the application.'],
        ['Monitor', 'We do not consider the filing a serious threat. We recommend monitoring it and acting only if the applicant’s use expands.']]}
    ],
    body: `${letterHead}
**Re: Conflicting Application, {{theirMark}}, US Serial No. {{theirSerial}}; Your Mark {{mark}}; Our Ref.: {{ourRef}}{{?yourRef}}; Your Ref.: {{yourRef}}{{/yourRef}}**

Dear {{repName}}:

Our watch service identified the application below, which may conflict with your mark {{mark}} ({{regNumber}}).

- Mark: {{theirMark}}
- Applicant: {{theirOwner}}
- Serial No.: {{theirSerial}}
- Goods and services: {{theirGoods}}
{{?theirPublished}}- Published: {{theirPublished}}. An opposition or extension request is due by **{{opposeBy}}**.
{{/theirPublished}}
# Our assessment

{{assessment}}

# Recommendation

{{choice:recommend}}

Please let us know how you would like to proceed. Rights not asserted now may be harder to enforce later.

${letterClose}`,
    extra: v => ({opposeBy: due(addDays(v.theirPublished, 30), 0)}),
    dates: v => v.theirPublished ? [
      {title: 'Deadline to oppose or extend (third-party mark)', days: 30, from: v.theirPublished, trigger: 'Conflicting mark published', office: 'USPTO (TTAB)',
        basis: 'Opposition or extension request due within 30 days of publication (15 U.S.C. § 1063(a); 37 C.F.R. § 2.102). Suggested by the Watch notice form.'}
    ] : []
  },
  {
    id: 'tmMaintain', area: 'Trademarks', kind: 'Client letter', output: 'Reminder letter',
    title: 'Trademark maintenance reminder',
    summary: 'Remind the client that a Section 8, Section 15 or renewal filing window is opening.',
    tags: ['Section 8', 'Section 9', 'renewal', 'Section 15', 'incontestable', 'maintenance'],
    guidance: 'The declaration must cover only goods and services currently in use. Deleting goods after filing can cost a fee and an audit may require extra specimens.',
    fields: [
      ...letterFields,
      text('mark', 'Mark', {group: 'Registration', from: 'mark'}),
      text('regNumber', 'US Reg. No.', {group: 'Registration', from: 'registration'}),
      date('regDate', 'Registration date', {group: 'Registration', from: 'registered'}),
      memo('goods', 'Goods and services', {group: 'Registration', from: 'goods'}),
      pick('filing', 'Filing due', ['Section 8 (sixth year)', 'Sections 8 and 9 renewal (tenth year)', 'Sections 8 and 9 renewal (twentieth year)'], {group: 'Filing'}),
      ...closingFields
    ],
    choices: [
      {id: 'sec15', label: 'Section 15', options: [
        ['Offer Section 15', 'If the mark has been in continuous use for five years since registration and is not involved in any dispute, we can also file a Section 15 declaration, which makes the registration incontestable on several grounds.'],
        ['Not applicable', '']]}
    ],
    extra: v => {
      const y = {'Section 8 (sixth year)': 6, 'Sections 8 and 9 renewal (tenth year)': 10, 'Sections 8 and 9 renewal (twentieth year)': 20}[v.filing] || 6;
      return {opens: addMonths(v.regDate, (y - 1) * 12), dueBy: due(v.regDate, y * 12), graceEnd: due(v.regDate, y * 12 + 6)};
    },
    body: `${letterHead}
**Re: {{filing}}, {{mark}}, US Reg. No. {{regNumber}}; Our Ref.: {{ourRef}}{{?yourRef}}; Your Ref.: {{yourRef}}{{/yourRef}}**

Dear {{repName}}:

To keep this registration alive, a {{filing}} filing can be made from **{{opens}}** and is due by **{{dueBy}}**. It can still be filed with a surcharge until **{{graceEnd}}**. After that the registration is cancelled and cannot be revived.

The filing must state, under penalty of perjury, that the mark is in use for each of the listed goods and services, with a current example of use for each class. The registration currently covers:

{{goods}}

Please tell us which of these goods and services are still sold under the mark, and send a recent photo or screenshot showing the mark in use for each class. Any goods no longer offered must be deleted. Claiming goods that are not in use can make the registration vulnerable.

{{choice:sec15}}

${letterClose}`,
    dates: v => {
      if (!v.regDate) return [];
      const y = {'Section 8 (sixth year)': 6, 'Sections 8 and 9 renewal (tenth year)': 10, 'Sections 8 and 9 renewal (twentieth year)': 20}[v.filing] || 6;
      const basis = 'Declaration of use and, at ten-year intervals, renewal (15 U.S.C. §§ 1058, 1059; 37 C.F.R. §§ 2.160, 2.182). Six-month grace period with surcharge. Suggested by the Trademark maintenance reminder form.';
      return [
        {title: `${v.filing}: window opens`, months: (y - 1) * 12, from: v.regDate, trigger: 'Registration date', roll: false, basis},
        {title: `${v.filing}: due`, months: y * 12, from: v.regDate, trigger: 'Registration date', basis},
        {title: `${v.filing}: grace period ends`, months: y * 12 + 6, from: v.regDate, trigger: 'Registration date', basis}
      ];
    }
  },
  {
    id: 'dmcaTakedown', area: 'Copyright', kind: 'Notice', output: 'Takedown notice',
    title: 'DMCA takedown notice',
    summary: 'Ask an online service to remove infringing material, with every element § 512(c)(3) requires.',
    tags: ['DMCA', 'takedown', '512', 'online', 'infringement', 'notice and takedown'],
    guidance: 'Send to the service provider’s designated agent listed in the Copyright Office DMCA directory. Consider fair use before sending: a knowingly false notice exposes the sender to damages (17 U.S.C. § 512(f)).',
    fields: [
      date('letterDate', 'Date', {group: 'Notice', today: true}),
      text('provider', 'Service provider', {group: 'Notice'}),
      text('agent', 'Designated agent and address or email', {group: 'Notice'}),
      text('owner', 'Copyright owner', {group: 'Work', from: 'clientName'}),
      memo('work', 'Copyrighted work(s)', {group: 'Work', from: 'workTitle', help: 'Title, author, and a link or registration number if available. A representative list is allowed for many works on one site.'}),
      memo('material', 'Infringing material and exact location (URLs)', {group: 'Infringement'}),
      memo('explain', 'How it infringes (optional)', {group: 'Infringement'}),
      ...signerFields('Signature')
    ],
    choices: [
      {id: 'capacity', label: 'Sender is', options: [
        ['Owner', 'the copyright owner'],
        ['Authorized agent', 'authorized to act on behalf of the copyright owner']]}
    ],
    body: `{{letterDate}}

{{provider}}
Attn: Designated Copyright Agent
{{agent}}

**Re: Notice of Copyright Infringement under 17 U.S.C. § 512(c)**

I am {{choice:capacity}}, {{owner}}. I write to report material on your service that infringes copyright and to ask that you remove it or disable access to it promptly.

**1. Copyrighted work.** {{work}}

**2. Infringing material and its location.** {{material}}{{?explain}}

{{explain}}{{/explain}}

**3. Contact information.** {{signer}}{{?signerAddress}}, {{signerAddress}}{{/signerAddress}}{{?signerEmail}}, {{signerEmail}}{{/signerEmail}}.

**4. Good-faith statement.** I have a good-faith belief that use of the material in the manner complained of is not authorized by the copyright owner, its agent or the law.

**5. Accuracy and authority.** The information in this notice is accurate and, under penalty of perjury, I am authorized to act on behalf of the owner of an exclusive right that is allegedly infringed.

Please confirm when the material has been removed. This notice is without prejudice to any rights or remedies of {{owner}}, all of which are reserved.

${signature}`,
    dates: () => []
  },
  {
    id: 'dmcaCounter', area: 'Copyright', kind: 'Notice', output: 'Counter-notification',
    title: 'DMCA counter-notification',
    summary: 'Ask a service to restore material removed by mistake, with the § 512(g)(3) statements.',
    tags: ['DMCA', 'counter notice', 'counter-notification', '512(g)', 'restore'],
    guidance: 'The sender consents to federal court jurisdiction and accepts service from the complaining party. Material is usually restored 10 to 14 business days after the provider receives this notice unless the complainant files suit.',
    fields: [
      date('letterDate', 'Date', {group: 'Notice', today: true}),
      text('provider', 'Service provider', {group: 'Notice'}),
      text('agent', 'Designated agent and address or email', {group: 'Notice'}),
      text('subscriber', 'Subscriber (the person whose material was removed)', {group: 'Subscriber', from: 'clientName'}),
      memo('material', 'Material removed and where it appeared before removal', {group: 'Material'}),
      text('reference', 'Takedown reference or ticket number (optional)', {group: 'Material'}),
      memo('reason', 'Why the removal was a mistake (optional)', {group: 'Material', help: 'For example: licensed use, own original work, fair use, wrong material identified.'}),
      pick('location', 'Subscriber is located', ['In the United States', 'Outside the United States'], {group: 'Subscriber'}),
      text('phone', 'Telephone', {group: 'Subscriber'}),
      ...signerFields('Signature')
    ],
    choices: [],
    extra: v => ({inUs: v.location === 'In the United States' ? 'yes' : '', abroad: v.location === 'Outside the United States' ? 'yes' : ''}),
    body: `{{letterDate}}

{{provider}}
Attn: Designated Copyright Agent
{{agent}}

**Re: Counter-Notification under 17 U.S.C. § 512(g)(3){{?reference}}, Ref. {{reference}}{{/reference}}**

On behalf of {{subscriber}}, this is a counter-notification about material your service removed or disabled in response to a copyright complaint.

**1. Material removed and its former location.** {{material}}{{?reason}}

{{reason}}{{/reason}}

**2. Statement under penalty of perjury.** I swear, under penalty of perjury, that I have a good-faith belief that the material was removed or disabled as a result of mistake or misidentification of the material to be removed or disabled.

**3. Consent to jurisdiction.** {{?inUs}}I consent to the jurisdiction of the Federal District Court for the judicial district in which my address is located{{/inUs}}{{?abroad}}I consent to the jurisdiction of any judicial district in which {{provider}} may be found{{/abroad}}, and I will accept service of process from the person who provided the original notification or that person’s agent.

**4. Contact information.** {{subscriber}}{{?signerAddress}}, {{signerAddress}}{{/signerAddress}}, telephone {{phone}}{{?signerEmail}}, {{signerEmail}}{{/signerEmail}}.

Please restore the material as provided in 17 U.S.C. § 512(g)(2)(C).

${signature}`,
    dates: () => []
  },
  {
    id: 'crPermission', area: 'Copyright', kind: 'Client letter', output: 'Permission request',
    title: 'Copyright permission request',
    summary: 'Ask a rights holder for a license, with a countersignature block that becomes the grant.',
    tags: ['permission', 'license', 'clearance', 'image', 'excerpt', 'release'],
    guidance: 'Describe the use precisely. A countersigned letter is a written license; check that the signer actually owns or controls the rights.',
    fields: [
      date('letterDate', 'Date', {group: 'Letter', today: true}),
      text('holder', 'Rights holder', {group: 'Rights holder'}),
      text('greeting', 'Greeting (optional)', {group: 'Rights holder', help: 'How the letter opens after “Dear”. Left empty, the letter uses the name above exactly as entered.'}),
      memo('holderAddress', 'Rights holder address', {group: 'Rights holder'}),
      text('requester', 'Requesting organization', {group: 'Requester', from: 'clientName'}),
      memo('work', 'Work and the portion to be used', {group: 'Use', from: 'workTitle'}),
      memo('use', 'Where and how it will be used', {group: 'Use', help: 'Product or publication, media, print run or audience, edits or adaptations.'}),
      text('territory', 'Territory', {group: 'Use'}),
      text('term', 'Duration', {group: 'Use'}),
      text('credit', 'Credit line', {group: 'Use'}),
      text('fee', 'Fee offered (optional)', {group: 'Use'}),
      ...signerFields('Signature')
    ],
    choices: [
      {id: 'exclusive', label: 'Exclusivity', options: [['Non-exclusive', 'non-exclusive'], ['Exclusive', 'exclusive']]}
    ],
    body: `{{letterDate}}

{{holder}}
{{holderAddress}}

**Re: Request for Permission to Use “{{work}}”**

Dear {{holder}}:

{{requester}} would like your permission to use the following material:

{{work}}

**Proposed use.** {{use}}

We ask for a {{choice:exclusive}}, irrevocable license to reproduce, distribute and display the material as described above, in {{territory}}, for {{term}}, including in later editions, versions and promotional materials for that use. We will credit the material as follows: {{credit}}.{{?fee}} We offer a fee of {{fee}}, payable on signature.{{/fee}}

By signing below, you confirm that you own or control the rights needed to grant this permission and that our use will not infringe the rights of anyone else. If you do not control all the rights, please tell us who does.

Please sign and return a copy of this letter. Thank you for considering our request.

${signature}

**AGREED AND GRANTED**

{{holder}}

By: __________________ Name: ____________ Title: ____________ Date: ________`,
    dates: () => []
  }
];

register(...markForms);
