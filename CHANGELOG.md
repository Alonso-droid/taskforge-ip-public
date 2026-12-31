# 0.17.0 • Firm-style letters, reading office actions, missing deadlines

- **Letters look like a firm's letters.** Every letter template now has one
  shared layout in the preview, the drafting studio, the printed PDF and
  Word: letterhead with a rule, date and delivery line, the privilege
  legend, the address block, a Re: block with each part on its own line,
  key dates as a ruled table, small-caps headings, real bulleted and
  numbered lists, a signature space, enclosures and copies. Printed and
  Word letters carry a footer with the firm, our reference and "Page X of
  Y", and the closing never starts a page alone. Word letters use named
  styles (Letter Heading, Letter Re and so on), so a firm can restyle
  them from Word's Styles pane.
- Letter forms have an optional **Greeting**, so a letter to Ms. Jordan
  Example can open "Dear Ms. Example:". TaskForge never guesses a title or
  surname; left empty, the name is used as entered.
- The note on letter forms now opens with "You are responsible for what
  goes out under your name." It is shown on screen only.
- **Add office action** is the main button on each matter. Choose the
  PDF (or drop it on the matter), and TaskForge saves it to the matter,
  reads it and opens the review. If the matter has no patent record yet,
  the review offers to create one from the application number it read,
  for you to check first. The Final office action letter also offers
  **Fill this in from the PDF**. Other things to add (task, deadline,
  note, file, memo, letter) are under one **Add** menu.
- **Less hunting.** The top **New** button asks what to add: a matter, a
  client, a deadline, a task, a letter or a possible new client. Workspace
  opens on **Letters & forms** (the tabs are now Letters & forms, Blank
  documents, My templates and Notebook). Under Matters, Organizations is
  now **Clients**. The Guidance box and the help banner at the top of
  every page are gone; the walkthrough is still in **Start here**.
- The office action review now says how the scan was read: by
  text-recognition software (Tesseract OCR) on this computer, with no
  generative AI and nothing sent anywhere, and that OCR can misread
  letters, numbers and dates.
- **Read the text of an office action** on this computer (new, and the
  part to check most carefully): use **Add office action**, or choose
  **Read the text** next to a PDF already on file. Each value (number, dates, final or not, reply
  period, claims, rejections, cited authorities) can be clicked to see it
  highlighted on the scanned page, beside a short summary of the action.
  Disagreements come first and you pick; values read once from an unclear
  line are marked; a note (not printed) on the letter says when its dates
  rest on your choice. Rules printed on every USPTO summary form are listed
  apart from what the examiner cites. **Start the reporting letter** fills the letter form, marking each value "from the
  scan". Uses the included Tesseract engine (Apache-2.0); nothing is sent.
  Checked on two real actions and one made-up one, which is too few for an
  accuracy figure.
- **New at the USPTO** is now a tick list grouped by what each item asks of
  you: tick the ones to act on and **Add tasks**.
- **Cited references** on each office event: paste the list, and each
  reference shows as On file, Available (with links that open in your
  browser) or You need to get it. Nothing is looked up automatically.
- **Find at Crossref** and **Find a free copy (Unpaywall)** for cited
  literature, each only after showing exactly what is sent. Unpaywall uses
  the email address you type, and stays off if you leave it blank.

- **Downloads with Node.js included** for Windows, Mac (Apple silicon and
  Intel) and Linux. The release build fetches the official Node.js from
  nodejs.org and checks its SHA-256 before packing it. The start files use
  it when present.
- **Keys are optional.** Each US patent and mark has **Open at the USPTO**
  and **I checked this today** (a dated note). The key panels say what a
  key can and cannot do and list every request sent with it, without the
  key itself.

- **Today > New at the USPTO (optional, off by default).** If you choose
  to save your own free USPTO keys and tick the agreement box, TaskForge
  asks the USPTO once a day about your open US applications (Open Data
  Portal transactions) and marks (TSDR status). Only the numbers and your
  key are sent, one request at a time; it stops at the first HTTP 429 or
  refused key. New events are listed with their next step, to tick and
  add as tasks; nothing is written to your records by itself.
  Every check is logged. Tested only with made-up USPTO answers so far,
  not yet against the live USPTO.

- **Off-site backup.** Storage & backups can copy one backup file a day to
  a folder you choose (OneDrive, Dropbox, Google Drive, iCloud or a USB
  drive), keeping the newest 30. With **Encrypt the copy** on, the file is
  encrypted on your computer with your passphrase (AES-256-GCM, scrypt)
  before it reaches the folder. **Restore from a backup file** opens one.
- Backups now also run from the daily job (morning reminders or off-site
  backup), so a day without opening TaskForge still gets one.

- **Today > Missing deadlines** lists open patents and trademarks with no
  open deadline, active matters with nothing on the docket, and office
  events from the last six months with no response date. Each row offers
  the maintenance form (granted US patents, registered US marks), **Add
  deadline** linked to the record, or **No deadline needed**, which adds
  the tag `no-deadline`. The Today overview shows the count.

# 0.16.0 • Ready for the public

- The version number is right again. Downloads 0.9.0 to 0.15.0 all said
  0.8.0 inside the app. The release build now writes the release's own
  version into the download, and a test keeps the numbers in step.
- The welcome screen, START-HERE and the top of the README say plainly that
  TaskForge is not legal advice, that suggested dates are Unverified, and
  that it is not connected to the USPTO, EPO or WIPO.
- Client intake: clearer wording for the stage of a patent matter, USPTO
  proceedings and timing. The expired covered business method review is gone.
- The top bar no longer cuts off the ＋ New button on narrower windows.
- Security, recovery, status and architecture notes match the current app.
  Old test logs from 0.5.0 are removed.
- Sections below that said Unreleased now carry the release they shipped in.
  0.9.0 was published after 0.11.0, so those two are out of number order.

# 0.16.0 • Reminders include tasks and name what is due

- Morning reminders now count tasks that are overdue, due today or due in
  the next 7 days, not only docket deadlines. Before this, adding or
  finishing a task never changed the notification.
- The notification names up to three of the most urgent items, for
  example "Most urgent: Office action reply (Dec 18); Call client (task,
  Dec 15)". On Windows both lines now show in full.
- On Windows each new reminder replaces the previous one instead of
  stacking up in the notification centre.

# 0.15.0 • EPO and WIPO date rules

- **Six new templates for Europe and WIPO:** European search report,
  EPO intention to grant (Rule 71(3)), European grant with validation or
  Unitary Patent, European renewal fee, PCT international search report,
  and international trademark registration (Madrid).
- They suggest docket dates as usual, always Unverified with their basis:
  the EPO examination request and designation fee (6 months), the Rule
  71(3) reply (4 months, not extendable), the unitary effect request
  (1 month), the usual national validation date (3 months), the opposition
  period (9 months), EP renewal fees (last day of the anniversary month,
  plus 6 months with surcharge), PCT Article 19 amendments and demand
  (whichever period is later), and Madrid dependency (5 years) and renewal
  (10 years, plus 6 months with surcharge).
- EPO and WIPO dates are saved in the office's time zone (Munich or
  Geneva) and are not moved for US holidays. The basis names the rule that
  extends a period when the office is closed (EPC Rule 134, PCT Rule 80.5,
  Madrid Common Regulations Rule 4(4)).

# 0.15.0 • Payments and balances, leaner download

- **Payments received.** An issued invoice now has **Record payment**
  (date, amount, method, reference). Part payments are kept and listed on
  the invoice, which shows **Balance due**. When the balance reaches zero
  the invoice turns **Paid**; removing a payment returns it to Issued. An
  invoice with payments cannot be voided until they are removed.
- **Owed by client.** Invoices shows each client's unpaid balance split
  into current, 1–30, 31–60 and over 60 days late, and the total owed on
  issued invoices.
- **Leaner download.** The release no longer includes the old 0.1 server
  and command line (legacy/src/server.js, legacy/src/cli.js,
  legacy/package.json). The small legacy helpers TaskForge still uses to
  import a 0.1 task file stay in.

# 0.15.0 • Records stay current, trademark status, docket report

- **Add to portfolio or update from a look-up.** A US patent result from
  the Open Data Portal now offers **Add to portfolio**, or **Update** when
  the application or grant number matches a patent you already have. The
  confirmation lists each changed field (old → new); nothing changes
  without it, and the old values stay in the record's history. A new
  record links to the owner when that organization is already in your
  contacts.
- **Trademark status in TaskForge.** Research > Trademarks checks one US
  application by serial or registration number through the USPTO TSDR
  service and offers the same Add or Update. TSDR needs its own free key
  from the USPTO API Key Manager (account.uspto.gov/api-manager), saved
  from the same page and kept in the computer's secure storage under its
  own name. The patent key is unchanged.
- **Docket report.** Today > Docket (and Unverified, Overdue and Source
  review) has **Docket report · Word**: open dates matching the current
  filters, overdue first, then one section per week, with matter,
  responsible person and whether each date is verified. Filter by
  responsible person for a per-person report.

# 0.15.0 • Reminders, spreadsheet import, portfolio columns

- **Morning reminders.** Firm settings > Morning reminders asks your
  computer's own scheduler (Task Scheduler on Windows, launchd on a Mac,
  cron on Linux) to check the docket once a day, even when TaskForge is
  closed, and show one desktop notification when a date is overdue, due in
  the next 7 days or still unverified. Windows catches up a missed check
  when the computer is back on; a Mac also checks at login. Send a test now
  shows a notification straight away. Nothing leaves the computer and the
  workspace is not changed. Starting TaskForge from a new folder (after an
  update) moves the daily job to that folder.
- **Import spreadsheet** (Help & settings) brings in matters, patents,
  trademarks, deadlines, clients and contacts from Excel (.xlsx) or CSV.
  TaskForge matches common column names (Attorney Docket No., Serial Number,
  Filing Date, Patent No., Owner and so on), shows every row with what will
  be created, linked or skipped, and saves only when you choose Import. A
  backup is made first and the whole file goes in at once or not at all.
  Rows that repeat a matter reference or application number are skipped.
  Imported deadlines are always Unverified, with the file and row as their
  source. Blank templates are one click away.
- **Portfolio columns.** All IP assets, Patents, Trademarks and Other IP now
  show the number (application, grant or registration), filing date, office
  status, matter and owner, and the next linked deadline with an Overdue or
  Unverified flag. Filter by office status, or sort by next deadline or
  filing date.
- Status, backlog and architecture notes brought up to date.

# 0.13.0 • Simpler download, start and stop

- To stop TaskForge, close its window. The window's title says so, and
  the start-up message shows it in a box; Ctrl+C is no longer mentioned.
  If someone presses Ctrl+C anyway, TaskForge says it stopped and that
  the window can be closed.
- Double-clicking Start-TaskForge while TaskForge is already running no
  longer starts a second copy on the same workspace. The new window says
  it is already running and how to find it.
- The release download shows only what users need: Start-TaskForge,
  START-HERE.txt, the read-only preview, the USPTO-Key helper, README,
  CHANGELOG, LICENSE, SECURITY and RECOVERY, plus the app folders.
  Developer notes and the sample-workspace launchers stay in the
  repository.
- README, START-HERE and the release notes say which file to download
  and to ignore GitHub's Source code links.

# 0.13.0 • Timer in the top bar, invoices per client

- The running timer now sits in the top bar on every page. Timers › opens
  a side panel with the adjust buttons, Move time, naming the current
  timer, a new timer and recent timers. On wide screens the page makes room
  for the panel instead of being covered.
- Starting a timer from a matter opens the panel with the cursor in "What
  are you working on?".
- Invoices rebuilt: ＋ New invoice asks who to bill, lists that client's
  matters with their unbilled time, lets you tick the matters and entries,
  limit the dates, enter a rate for time without one, and add costs and
  disbursements (office fees, courier, translation). One invoice can cover
  several matters for the same client and shows a subtotal per matter.
- The Invoices page shows unbilled time grouped by client with a Draft
  invoice button per matter and Bill all for a client, and lists invoices
  with client, matters, total and status, filterable by client and status.
- The time log can be filtered by client.
- Invoices made before this change still open and export.
- Matter desk: a newly saved matter opens straight away, and every matter
  appears as a chip under the picker, newest first, with a ＋ New matter
  button.
- The firm name in the sidebar and on Today uses the app's own typeface in
  spaced capitals instead of the serif.

# 0.9.0 • Time and billing

- New Time & billing area. Start a timer for any matter (or for no matter
  and assign it later) from the matter desk, the Time page or the timer
  dock.
- Timer dock on every page: compact shows the running time, matter and
  Pause or Resume; expanded adds quick buttons to add or subtract 15 s,
  30 s, 1 min or 6 min, any other amount ("2m", "1:15", "45s") with an
  optional reason, Move time to another matter, a new timer and recent
  timers. The expanded dock sits in its own column on wide screens.
- One timer runs at a time: starting another pauses the first, so the same
  minutes are never counted twice. Clocks are computed from stored start
  times, so closing the browser or the computer sleeping loses nothing.
- Move time: take a call's minutes off the running entry and put them on
  another matter or an existing entry. Both entries record the move, when it
  was made and why.
- Add time manually for work already done.
- Time log with filters by matter, dates and status. Each entry shows its
  work sessions (clock in and out) and every change with its reason. Export
  as a Word report, Excel, a CSV summary, a CSV of every session and change,
  or print/PDF.
- Draft invoices from a matter's unbilled time: lines are frozen copies,
  billed time is locked, Mark issued when sent, Discard a draft or Void an
  invoice to free its time. Export as Word, Excel, CSV or print/PDF.
- Billing settings: default hourly rate, per-matter rates, per-entry rates,
  billing increment (exact, 1, 6, 10 or 15 minutes, rounded up per entry),
  currency, payment terms and an invoice note.
- Schema 2 is unchanged: time entries and invoices are notes tagged
  time:entry and time:invoice, with history snapshots for every change.
  Billing settings use billing.* keys in the settings table.
# 0.11.0 • Drafting studio, notices and research

- Word memos export with real Word styles (Title, Heading 1 and 2, bulleted
  and numbered lists, Quote), a title block with the date, a footer with the
  title and page numbers, and highlighted [bracketed] prompts. Blank lines no
  longer become empty paragraphs. Letters keep the existing letter layout.
- Excel exports have a navy header row that is frozen, filterable and
  repeated on printed pages, banded and bordered rows, columns sized to
  their content, text-formatted cells, a sheet named after the draft and a
  landscape, one-page-wide print setup.
- PowerPoint slides have a consistent layout: navy edge, heading over a teal
  rule, real bullets and sub-bullets, and a footer with the deck title and
  slide number.
- The editor has a formatting toolbar (headings, lists, quote, bold,
  italic; slides and bullets for PowerPoint). The preview now shows the
  document or slides as they will export, including the title.
- The Excel editor is a spreadsheet grid with column letters, row numbers
  and a header row. Paste a block of cells into it, press Enter to move
  down, and add or remove rows and columns. The plain-text source is under
  "Paste or edit as plain text".

- Standing notices (template disclaimers, suggested dates, research) use a
  quiet gray side-rule instead of a yellow box. Real warnings, such as a
  possible conflict match, keep the warning color.
- Color themes now also change badges, status pills, icons and links, not
  only the sidebar and buttons.
- Research has Trademarks and Copyright tabs: what each official source
  covers, how to search it, a TSDR status shortcut by serial number, and
  Log a search to keep a dated research note. US patents also lists other
  patent databases.

# 0.8.0 • Appearance

- Seven color themes (Harbor, Evergreen, Oxblood, Graphite, Plum, Ocean,
  Sand), each with a light and dark version. Harbor is the original look.
- Light, dark, or match the computer's setting.
- Text size (Small, Standard, Large, Larger) and Compact spacing.
- Optional firm name under the logo in the sidebar.
- Letter font and size in Firm settings, used for Word letter downloads and
  the letter preview. Only fonts from a fixed list are accepted.
- Appearance choices are kept in the browser only; the old light or dark
  choice carries over.
- USPTO key: save or remove it in Research > US patents, with a plain
  explanation of what the Open Data Portal is, what is sent and where the
  key is kept. No terminal needed.
- Possible new client form: saves a contact tagged "prospect" with a
  conflict heads-up and an optional follow-up task, without opening a
  matter. Contacts can be filtered to possible new clients.
- Letters: a Send as choice (email or printed letter) changes the
  letterhead, address block and sign-off. Optional paragraphs you can switch
  on or off, including summary, client action items, cost estimate and
  letter-specific paragraphs. Print or save as PDF, Download Word and Open
  in email app straight from the form.
- Add buttons on every list page (Docket, Contacts and others), including
  when the list is empty.
- More disclaimers: Forms, Templates, each form, suggested dates, conflict
  heads-up, research results, Word downloads, and an "Important" section in
  Start here.
- The matter page offers a template picker instead of a long list of links.

# 0.8.0 • Template library

- 37 new templates, all original drafting, for 44 in total. Patents:
  application filed, non-final action, restriction, missing parts, notice
  of allowance, maintenance fee reminder, abandonment, foreign filing, PCT
  national phase, prior art request and invention disclosure form.
  Trademarks and copyright: clearance report, application filed, published,
  opposition received, watch notice, maintenance reminder, DMCA takedown,
  DMCA counter-notification and permission request. Agreements: mutual and
  one-way NDAs, employee and contractor IP agreements, founder assignment,
  patent, trademark and copyright assignments, patent and trademark
  licenses, coexistence and idea submission response. Disputes:
  cease-and-desist, response to a demand, patent notice and litigation
  hold. Plus an engagement letter.
- New suggested dates: office action periods chosen from the action,
  issue fee, maintenance windows, petition to withdraw abandonment, Paris
  and PCT deadlines, opposition and TTAB answer dates, assignment recording
  dates and demand letter reply dates. Dates for several offices are not
  moved for US holidays.
- The Patent issued and Final office action letters are rewritten in
  original wording.
- Forms page: sections by area, a search box and a type filter.
- Templates tab: eight checklists and memos and three spreadsheets.
- Template packs live in web/forms-patent.js, forms-marks.js,
  forms-deals.js and forms-disputes.js and register with web/forms.js.
- Schema 2 and dependencies unchanged.

# 0.7.0 • Ready to share

- One design system (web/app.css) replaces the three stylesheets: the same
  navy sidebar and mint accent, calmer surfaces, consistent buttons, focus
  rings, sticky headers and a matching dark theme.
- Firm settings: firm name, address, signing counsel, email, phone and time
  zone. Letters print the firm letterhead automatically.
- Storage & backups: Back up now and Restore as a new workspace from the
  app. Start-up makes one automatic backup a day and keeps the newest 30.
  A restore never overwrites the current file and opens next time.
- Welcome screen for a new, empty workspace.
- No terminal needed for everyday use: Start-TaskForge, Start-Sample and
  USPTO-Key launchers for Windows (.cmd) and Mac (.command). The launcher
  explains a missing or old Node.js, opens the browser and prefers the same
  port each run.
- Security: constant-time token check; 20 wrong tokens a minute then a
  pause (HTTP 429). SECURITY.md gains a reporting policy and threat model.
- Open-source kit: MIT LICENSE, CONTRIBUTING, code of conduct, issue and
  pull request templates that warn against client data, tests on Windows,
  macOS and Linux in GitHub Actions, and tagged releases that publish a zip
  with its SHA-256.
- README rewritten as a step-by-step install guide with no commands to
  type. Developer commands moved to CONTRIBUTING.md.
- Fix: the legacy JSON store retries a save briefly on Windows when another
  process is reading the file, instead of failing with EPERM.
- Schema 2 and dependencies unchanged.

# 0.6.0 • Forms & letters

- New Workspace > Forms & letters: Patent issued, Final office action,
  Trademark office action, Trademark registered, Notice of allowance (intent
  to use) and Copyright registration letters, plus a Client intake that
  covers patents, trademarks, copyrights, trade secrets, deals and disputes.
- Forms fill from the chosen matter and its linked client, contact, patent,
  trademark and inventor. Alternative paragraphs are chosen from lists.
  Blanks are highlighted in the live preview.
- Suggested docket dates for every form, moved past weekends and US federal
  holidays, each with its legal basis, always saved as Unverified.
- Client intake runs a name-variant conflict check, can reuse an existing
  client or adverse party, and creates client, contact, adverse party,
  matter, intake note and deadlines in one step.
- Word export has a letter layout with bold text and no title heading.
- Matter desk links straight to each letter. Start here is a practice
  routine instead of a demo tour.
- Start-TaskForge.cmd and `npm start` open your own workspace in the
  browser. The sample workspace is Start-Sample.cmd or `npm run sample`.
- Clearer record forms: a label for each record type, "Save task" style
  buttons, capitalized choices, no internal IDs in pickers, an icon for the
  theme switch and a close icon on dialogs.
- Preview renamed TaskForge-IP-Preview.html. Schema 2 and dependencies
  unchanged.

# 0.5.0 • Guided evaluation

- Five main destinations, direct matter workspace and optional tips.
- Eight built-in templates, seven response prompts and reusable local copies.
- Filtered all-day calendar file exports and explicit email composer handoff.
- New independent demo-v5.sqlite, unchanged schema and dependencies.

# 0.4.1 • Research evaluation

- Optional user-scoped USPTO credential setup and removal.
- Separate literature and patent search forms, exact DOI matching,
  narrower filters, metadata cards and offline examples.
- Collapsible navigation groups and shorter overview queues.
- Schema 2 and demo-v4.sqlite unchanged. No new npm dependencies.

# 0.4.0 • 2026-12-17 • evaluation

- Platform-neutral startup, custom demo directory, built-in walkthrough and storage panel.
- Linked notebook, task follow-up, memo conversion and a revised practice overview.
- Local drafts and DOCX, XLSX and PPTX downloads. No native Office integration or reverse sync.
- Confirmed public queries through Crossref and USPTO ODP adapters. No background requests to providers.
- Schema 2 retained. No new npm dependencies. Older demos remain separate.

# 0.3.0 • 2026-12-17 • evaluation

- New practice overview, icon navigation, responsive workspaces and an interactive offline preview.
- Managed evidence revisions, digest checks, verified downloads and integrated snapshots.
- Patent family relationships, prosecution timeline and asset-specific assignment history.
- Version-specific FTO screenings, claim element comparisons, agreement terms and obligations.
- Schema 2 requires explicit upgrade-copy. Retain the old client for schema 1 backups.
- Demo records and file versions roll back together if initialization fails.
- No new npm packages. Windows acceptance and live browser validation remain pending.

# Changes

## 0.2.1 • 17 December 2026 • Manual docket review

- Added a Monday-first monthly calendar, narrow-screen day list, direct
  date capture, source-review queue and filtered CSV export.
- Reject empty verification bases including whitespace. Flag legacy
  verification gaps without modifying stored data. Reopening requires fresh
  verification and clears unchanged closure evidence from the current row.
- Froze schema 1 DDL. No new schema or migration. Added ten regression
  checks and a Windows launcher for isolated Edge verification.
- No change to the legal automation or confidentiality boundary.

## 0.2.0 • 17 December 2026 • TaskForge IP evaluation build

- SQLite schema 1, transactional typed records, directed roles, activity
  snapshots, version conflicts and archive. Legacy task import is explicit.
- Local browser workspace, practice overview, inbox, manual docket, search,
  filters, theme, linked detail dialogs and synthetic assignment demonstration.
- Per-run API bearer token, strict loopback authority, CSP and static allowlist.
- Backup to a new folder and verified restore to a new database.
- Root CLI uses TASKFORGE_DB and Node 24.14+ on the tested major line.
  Clear requires --yes and --count N. Delete archives. Original JSON is
  never automatically imported. The new HTTP interface replaces /api/tasks
  and /api/stats. Existing clients require adaptation. The old server is
  not started by root commands.
- Added SQLite, application, HTTP, recovery, selector and simulated UI tests.
  No npm packages, hosted services or model runtime were added.

## Earlier releases

See legacy/CHANGELOG.md for 0.1.0–0.1.2 and legacy/AUDIT.md for previous
failures. The historical tests and documentation refer to the old product.
