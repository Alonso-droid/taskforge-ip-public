import {escapeHtml as h} from './views.js';

export const starters=[
 ['docx','Office action response','Organize amendments, objections and claim-specific replies.',`# Application details
[Application number] • [Title] • [Docket reference]
[Inventor] • [Examiner and art unit] • [Action date and type]
# Response overview
[State what changed and identify each outstanding issue.]
# Amendments and support
[Identify each changed claim, specification passage or drawing. Cite original support and check the marked version against the prior text.]
# Objections and formal matters
[Match each objection to a correction or explanation.]
# Remarks
[Insert a separate argument block for each ground and claim group. Identify any dependent claims requiring separate treatment.]
# Requested action
[Specify the requested disposition and identify enclosures.]
[Check current instructions, dates, fees, signature and filing format independently. Remove all drafting prompts.]`],
 ['docx','Examiner interview plan','Prepare the agenda and preserve follow-up decisions.',`# Objective
[Application, participants, proposed date and issues]
# Discussion
[Identify disputed wording, the cited passage and a specific question.]
[Alternative amendment and support. Explain the trade-off.]
# After the call
[Record what was discussed, distinguish proposals from agreements and assign follow-up. Check any separate recordkeeping obligations.]`],
 ['xlsx','Claim and reference chart','Test each limitation against cited evidence.','Claim\tLimitation\tReference\tPinpoint\tExaminer position\tResponse\tSupport\tNext step\n1\t[Exact text]\t[Document]\t[Paragraph]\t[Mapping]\t[Analysis]\t[Record]\t[Owner]'],
 ['pptx','Patent strategy briefing','Guide a product team through a decision.',`Decision for the team
[Product, markets and planned release]
[What must be decided today?]
---
Technical contribution
[Describe the problem and alternatives]
[Highlight the feature under review]
---
Portfolio and coverage
[Map relevant filings to product features]
[Identify assumptions and gaps]
---
Third-party landscape
[Separate scope of own rights from clearance work]
[Identify unresolved claims and searches]
---
Decision and follow-up
[Options, cost assumptions and recommendations]
[Decision owner and review date]`],
 ['pptx','Copyright use and permissions','Walk a team through a practical reuse scenario.',`Can we publish this material?
[Identify the image, text or recording and proposed use]
[Ask the audience what they would check]
---
Trace the source
[Creator, commissioning terms and chain of rights]
[Record where the original and any agreement are stored]
---
Assess permission
[Compare territory, channel, editing rights and term with intended use]
[Flag questions requiring individual review]
---
Release decision
[Choose clearance, replacement or escalation]
[Identify who records permission and tracks restrictions]`],
 ['docx','Copyright clearance memo','Document rights, uncertainty and release conditions.',`# Proposed use
[Work, source, creator, modifications, audience, territory and channels]
# Rights record
[Ownership evidence, license scope, attribution, term, restrictions and any missing consents]
# Analysis
[Compare the proposed use to supporting documents. Identify unresolved questions and alternatives.]
# Decision log
[Reviewer, conditions, approval date, evidence location and next check]`],
 ['docx','Patentability search and opinion checklist','Scope a search, review results and record the opinion basis.',`# Invention and scope
[Invention summary, key features that might distinguish it, and the claims or claim concepts to be tested]
[Jurisdictions of interest and the date the search must be current to]
# Before searching
- [ ] Inventor interview held; earliest disclosure, sale and offer dates recorded
- [ ] Known references from the inventors and competitors collected
- [ ] Search classes (CPC) and keyword sets agreed, including synonyms and older terminology
- [ ] Non-patent sources chosen: journals, standards, product literature, theses, conference papers
# Reviewing results
- [ ] Each reference charted against each key feature, with pinpoint citations
- [ ] Publication and effective filing dates checked against the invention's priority date
- [ ] Grace-period disclosures (35 U.S.C. § 102(b)(1)) separated from third-party art
- [ ] Closest references and combinations identified for § 103 analysis
# Opinion
[Conclusion on novelty and non-obviousness, recommended claim scope, and risks]
[Limits: search is not exhaustive; unpublished applications cannot be found; foreign law may differ]
[Reviewer, date and file location of the search record]`],
 ['docx','Freedom-to-operate review checklist','Plan and document an FTO review for a product launch.',`# Product and markets
[Product, version, features and components; where it will be made, sold and used; launch date]
# Scope of the review
- [ ] Features to be cleared agreed with the business, with technical documents collected
- [ ] Jurisdictions and the date the search is current to
- [ ] Published applications included, and plan to monitor them until grant
- [ ] Competitors and known assertion entities listed
# Search and triage
- [ ] Search strategy recorded (classes, keywords, assignees)
- [ ] Each hit triaged: expired, lapsed, not in market, clearly not relevant, needs claim review
- [ ] Status, term, maintenance fees and legal events checked for each patent needing review
# Claim analysis
- [ ] Claims construed using the specification and prosecution history
- [ ] Each element compared with the product, with technical sources cited
- [ ] Doctrine of equivalents and prosecution history estoppel considered
- [ ] Invalidity positions noted where non-infringement is unclear
# Outcome
[Risk rating per patent, design-around options, licensing or challenge options, and monitoring plan]
[Privilege: prepared at the request of counsel; circulation limited to: ]`],
 ['docx','IP due diligence checklist','Review a target company’s IP before an acquisition or investment.',`# Deal
[Target, transaction type, key products and the IP the deal depends on]
# Ownership
- [ ] Schedule of patents, applications, marks, copyrights and domains, with owners of record
- [ ] Chain of title checked; gaps or unrecorded assignments listed
- [ ] Employee and contractor invention assignments in place for all key contributors
- [ ] Founders' pre-formation IP assigned to the company
- [ ] University, government or sponsor rights (Bayh-Dole march-in, licenses back)
# Validity and scope
- [ ] Status and deadlines for every asset; fees paid; no lapses
- [ ] Key patents reviewed for scope against products and competitors
- [ ] Office actions, oppositions, IPRs and other challenges
# Agreements
- [ ] Inbound and outbound licenses: exclusivity, change-of-control and anti-assignment clauses
- [ ] Royalties, milestones and most-favored terms
- [ ] Open-source components and license compliance
- [ ] Settlement agreements, covenants not to sue, standards commitments
# Disputes and risk
- [ ] Pending and threatened claims; demand letters received in the last six years
- [ ] Freedom-to-operate opinions held by the target
- [ ] Trade secret protection: NDAs, access controls, departures to competitors
# Findings
[Issues by severity, proposed fixes before closing, and representations or indemnities to seek]`],
 ['docx','Trade secret protection program checklist','Audit how a client identifies and protects its confidential information.',`# What is secret
[Categories of trade secrets: formulas, processes, source code, customer data, pricing, plans. Owner of each category.]
# Agreements
- [ ] Employees and contractors sign confidentiality and invention assignment agreements
- [ ] Agreements include the whistleblower immunity notice (18 U.S.C. § 1833(b))
- [ ] NDAs in place before disclosures to partners, suppliers and investors
# Access and handling
- [ ] Access limited by role; accounts removed promptly at departure
- [ ] Confidential documents marked; sensitive repositories logged
- [ ] Rules for personal devices, cloud tools and generative AI services
- [ ] Visitor and facility controls where physical secrets exist
# People
- [ ] Training at onboarding and annually
- [ ] Exit interviews with written reminders and return of materials
- [ ] Process for hiring from competitors without importing their secrets
# Response
- [ ] Plan for suspected misappropriation: preserve evidence, investigate, consider a TRO
[Gaps found, priority and owner]`],
 ['docx','Open-source software review checklist','Check open-source use in a product before release or a deal.',`# Product
[Product, distribution model (SaaS, downloadable, embedded device), and release date]
# Inventory
- [ ] Software bill of materials generated, including transitive dependencies
- [ ] License identified for each component, with version
# License review
- [ ] Permissive licenses (MIT, BSD, Apache 2.0): notices and NOTICE files included
- [ ] Copyleft licenses (GPL, LGPL, MPL, EPL): how the component is linked, modified and distributed
- [ ] Network copyleft (AGPL) in any service reachable by users
- [ ] Licenses with patent terms, field limits or non-commercial restrictions
# Compliance
- [ ] Attribution and license texts delivered with the product
- [ ] Source code offers made where required
- [ ] Contributions back to projects approved under the company's policy
# Findings
[Components to replace, notices to add, policy changes, and owner of each action]`],
 ['docx','Patent application filing checklist','Make sure a new application is complete before filing.',`# Application
[Title, inventors, applicant, priority claims and filing route (US, PCT, other)]
# Before filing
- [ ] Specification, claims, abstract and drawings final and consistent (reference numerals, terminology)
- [ ] Claims reviewed against the invention disclosure and the closest prior art
- [ ] Inventorship determined claim by claim
- [ ] Application data sheet: inventors, residences, applicant, correspondence, priority and benefit claims
- [ ] Assignment and declarations ready for signature
- [ ] Entity status confirmed (undiscounted, small, micro)
- [ ] Sequence listing, deposit of biological material or government interest statement if needed
- [ ] Foreign filing license or six-month rule considered for foreign filings
- [ ] Nonpublication request only if no foreign filing is planned
# After filing
- [ ] Filing receipt checked for errors
- [ ] Priority and foreign deadlines docketed and verified
- [ ] IDS prepared within three months of filing
- [ ] Client report sent (use Forms & letters > Patent application filed)`],
 ['docx','Trademark clearance and filing checklist','Clear a new mark and prepare a clean application.',`# The mark
[Mark, logo or stylization, goods and services, launch markets and date]
# Clearance
- [ ] Knockout search of USPTO records for identical and close marks
- [ ] Full search: state registers, common law, domains, app stores, social media
- [ ] Foreign searches for launch markets
- [ ] Distinctiveness assessed (generic, descriptive, suggestive, arbitrary, fanciful)
- [ ] Meaning in other languages checked
# Application
- [ ] Owner is the entity that controls the nature and quality of the goods
- [ ] Filing basis chosen: use (specimen ready) or intent to use
- [ ] Identification of goods taken from the ID Manual where possible
- [ ] Dates of first use confirmed with evidence
- [ ] Drawing matches the mark as used
# After filing
- [ ] Paris priority deadline for foreign filings docketed (six months)
- [ ] Watch service set up
- [ ] Client report sent (use Forms & letters > Trademark application filed)`],
 ['docx','Infringement claim chart memo','Compare a patent claim with an accused product, element by element.',`# Patent and product
[Patent number, claim(s) analyzed, product name and version, sources examined]
# Claim construction
[Disputed terms, proposed meanings and support from the specification and prosecution history]
# Element-by-element comparison
[Claim element 1] | [Product feature and evidence] | [Literal / equivalent / absent]
[Claim element 2] | [Product feature and evidence] | [Literal / equivalent / absent]
# Indirect infringement
[Inducement and contributory infringement: knowledge, intent, component sales]
# Conclusion
[Assessment and the evidence still needed. Privileged and confidential: prepared at the request of counsel.]`],
 ['xlsx','IP portfolio register','Track every right with status, owner and next deadline.','Type\tReference\tTitle or mark\tJurisdiction\tOwner\tStatus\tFiled\tGranted\tNext action\tNext date\tResponsible\tNotes\nPatent\t[Number]\t[Title]\t[Country]\t[Owner]\t[Pending / granted / lapsed]\t[Date]\t[Date]\t[Action]\t[Date]\t[Name]\t[ ]\nTrademark\t[Number]\t[Mark]\t[Country]\t[Owner]\t[Status]\t[Date]\t[Date]\t[Action]\t[Date]\t[Name]\t[ ]'],
 ['xlsx','Royalty statement','Quarterly royalty report for a license agreement.','Period\tCountry\tProduct\tUnits\tGross sales\tDeductions\tNet sales\tRoyalty rate\tRoyalty due\tNotes\n[Quarter]\t[Country]\t[Product]\t[0]\t[0.00]\t[0.00]\t[0.00]\t[0%]\t[0.00]\t[ ]'],
 ['xlsx','Prior art tracker','Log references for searches and information disclosure statements.','Reference\tType\tDate\tSource\tRelevant to\tCited in IDS\tIDS date\tCited by examiner\tNotes\n[Number or citation]\t[Patent / publication / product]\t[Date]\t[Who found it]\t[Application or claim]\t[Yes / No]\t[Date]\t[Yes / No]\t[ ]'],
 ['docx','Office action received','Prepare an email requesting instructions.',`Dear [name],

We received the [type of action] dated [date] concerning [application and reference]. The main issues are [brief summary].

We recommend [approach] because [reason]. An alternative is [option and trade-off].

Please confirm [decision requested] by [internal instruction date]. The separately verified response date is [date and time zone].

Best regards,
[sender]`,'email'],
 ['docx','Permission request','Draft a message to a potential rights holder.',`Dear [name],

We would like to use [identify work and excerpt] in [project]. The proposed use covers [media, audience, territory, term and edits].

Please confirm whether you can authorize this use and advise us of any conditions, credit requirements or fees. We will await written confirmation before proceeding.

Best regards,
[sender]`,'email']
];
export const argumentsBank=[
 ['§ 101 · Eligibility','The action characterizes [claim] as [identified concept]. The claim also requires [specific operations]. Explain how those operations interact in [technical setting], citing [claim text] and [specification]. Address the examiner’s treatment of the combination and identify any remaining factual disputes.'],
 ['§ 102 · Anticipation','The action relies on [reference and pinpoint] for [limitation]. That passage describes [actual disclosure]. Compare it with [precise claim relationship]. If the action relies on inherency, test whether [alternative result] is consistent with the cited teaching and explain the supporting evidence.'],
 ['§ 103 · Combination','The proposed combination changes [feature of the starting reference] by [specific modification]. The stated reason is [rationale]. Compare that reason with [source and operating conditions]. Separately address the expected result, technical uncertainty and any contrary evidence.'],
 ['§ 103 · Comparative evidence','Identify [closest comparator] and explain why it was chosen. Compare [measured result] under [matched conditions]. Connect the effect to [claimed feature] and explain what the data do and do not support across the claimed range.'],
 ['§ 112(a) · Written description','For [disputed scope], map the claim to [as-filed paragraphs, figures and examples]. Explain which features connect the embodiments and how the disclosure supports the particular combination. Address gaps raised in [action page].'],
 ['§ 112(a) · Enablement','Identify what a skilled reader would need to do to practice [scope]. Separate the disclosed protocol, routine adjustments and unresolved experiments. Compare representative embodiments and limits of predictability against the specific objection.'],
 ['§ 112(b) · Clarity','The action identifies [term] as unclear because [reason]. Compare competing readings against the surrounding claim language and [intrinsic support]. Explain whether clarification is needed and record the scope consequences of any proposed amendment.']
];
export function templates(rows,{button}){
 const custom=rows.filter(r=>!r.deleted&&r.kind==='note'&&/^office:(docx|xlsx|pptx) template$/.test(r.tags));
 return `<p>Start with an editable copy. Replace bracketed prompts and verify every citation. Nothing is filed or sent.</p>
 <p class="notice"><b>Note:</b> Starting points only, not legal advice. Check every statement and citation against current law and the facts before use.</p>
 ${custom.length?'<h2>My templates</h2>'+custom.map(r=>button('reuse',r.title,r.id)).join(' '):''}
 ${['Documents','Spreadsheets','Presentations','Email'].map((group,j)=>`<section class="card"><h2>${group}</h2>${starters.map(([fmt,t,desc,,mail],i)=>((mail?3:['docx','xlsx','pptx'].indexOf(fmt))===j)?`<div class="item"><div class="grow"><b>${h(t)}</b><p>${h(desc)}</p></div>${button('starter','Use template',String(i))}</div>`:'').join('')}</section>`).join('')}`;
}
