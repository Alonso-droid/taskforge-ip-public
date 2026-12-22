# TaskForge IP

A private practice workspace for intellectual property work: patents,
trademarks, copyrights, trade secrets, licensing and disputes. It runs on
your own computer, keeps everything in one file you control, and needs no
cloud account, subscription or sign-in.

**No typing commands.** You install one free program (Node.js), download
TaskForge, and double-click to start. Everything else happens in your
browser.

> **Please read.** TaskForge is an organizing tool for practitioners. It is
> not legal advice, not a law firm and not a substitute for your own
> docketing system, and using it creates no attorney-client relationship.
> Every date it suggests is a calculation saved as **Unverified**. Rules,
> closures and extensions change, and it can be wrong or incomplete: check
> each date against the statute, the office's notice and the official record.
> Date rules cover the US, the EPO and WIPO only. TaskForge is an
> independent project, not affiliated with or endorsed by the USPTO, EPO,
> WIPO or any other office. It is free and comes with no warranty (see
> [LICENSE](LICENSE)).

## Install (about 5 minutes, once)

### 1. Install Node.js

TaskForge runs on Node.js, a free program from the OpenJS Foundation.

1. Go to **[nodejs.org](https://nodejs.org/en/download)**.
2. Download the installer marked **LTS** for your computer (Windows
   Installer `.msi`, or macOS Installer `.pkg`).
3. Open it and click through with the default choices.

If you already have Node.js, TaskForge checks the version for you when it
starts and tells you if it is too old (it needs 24.14 or later).

### 2. Download TaskForge

1. Open the **[latest release] (https://github.com/Alonso-droid/taskforge-ip-public/releases)**.
2. Under **Assets**, click **`TaskForge-IP-public-v.0.1.0.zip`**. That is the
   only file you need. Ignore the `.sha256` file (it is for checking the
   download, see [Privacy and security](#privacy-and-security)) and the two **Source code** links
   that GitHub adds to every release.
3. Unzip it to a permanent place, for example your **Documents** folder.
   On Windows, right-click the zip and choose **Extract All** first; do not
   run TaskForge from inside the zip.

The folder holds one file to click, **Start-TaskForge**, plus a short
**START-HERE.txt**. The `src`, `web`, `tools` and `legacy` folders are the
app itself; leave them alone.

### 3. Start TaskForge

**Windows:** open the folder and double-click **Start-TaskForge.cmd**.
If Windows asks "Do you want to run this file?", click **Run**. If a blue
"Windows protected your PC" box appears, click **More info**, then
**Run anyway**.

**Mac:** open the folder and double-click **Start-TaskForge.command**.
The first time, macOS may say it cannot verify the file. Click **Done**,
open **System Settings > Privacy & Security**, scroll down and click
**Open Anyway** next to Start-TaskForge.command, then confirm. You only do
this once.

A small window opens and your browser shows your workspace. Leave that
small window open while you work; its title says **TaskForge IP - close
this window to stop**.

**To stop TaskForge, close that window.** No keys to press. On a Mac,
click **Terminate** if it asks. Anything you saved stays saved. Next time,
double-click the same file again; your work is still there. If you
double-click it while TaskForge is already running, the new window tells
you so and does not start a second copy; just close it.

Tip: make a shortcut. On Windows, right-click Start-TaskForge.cmd and
choose **Send to > Desktop (create shortcut)**. On a Mac, right-click
it, choose **Make Alias** and move the alias to your Desktop.

### Want to look around first?

**TaskForge-IP-Preview.html** in the download opens a read-only tour in
any browser. No install needed.

If you work from a copy of this repository rather than the release
download, **Start-Sample** (`.cmd` on Windows, `.command` on Mac) opens a
separate sample workspace with example matters. It is left out of the
release download to keep that folder simple.

## First steps

1. **Firm settings** (left menu): enter your firm name, address and signing
   counsel. Every letter uses them. Turn on **Morning reminders** on the
   same page.
2. **Import spreadsheet** (left menu), if you already keep a docket or
   portfolio in Excel: bring in clients, matters, rights and deadlines.
3. **Forms & letters > Client intake**: run the conflict check and open your
   first matter.
4. **Portfolio**: add the patents, trademarks or other rights and link them
   to the matter.
5. **Matters > Matter desk**: pick the matter and use **Report to the
   client** to fill in a letter. Add the suggested dates, then verify each one.
6. **Today**: work through overdue and unverified dates every morning.

## What it does

| Area | What you do there |
| --- | --- |
| **Today** | Overdue and unverified deadlines, open tasks, the docket and a month calendar. |
| **Matters** | The matter desk shows everything linked to one matter: tasks, deadlines, notes, documents, the client and the IP. Report to the client from here in one click. |
| **Portfolio** | Patents and families, trademarks, other rights, chain of title, licensing obligations and documents with file versions. The list shows each right's number, filing date, office status, matter, owner and next deadline. |
| **Research** | Crossref literature and USPTO patent look-ups, and freedom-to-operate reviews with claim charts. |
| **Workspace** | Forms & letters, templates, drafting with Word, Excel and PowerPoint export, and the notebook. |
| **Time & billing** | Matter timers with a compact or expanded timer on every page, add or subtract time, move time between matters, a detailed time log and draft invoices, all exportable. |

### Time & billing

Start a timer from a matter (▶ Start timer) or from the timer in the top
bar, which stays on every page. Open Timers › to add or subtract
15 seconds, 30 seconds, 1 minute or 6 minutes, or any amount with a reason,
and to move time to another matter: for example, a 15-minute call from
another client in the middle of research. Only one timer runs at a time.
Every session and change is kept with its date, time and reason, so when a
client asks how long something took and when, Time & billing > Timers & log
filtered to their matter exports the answer as Word, Excel, CSV or PDF.

Invoices go to one client and can cover several of that client's matters.
Choose ＋ New invoice, pick the client, tick the matters and time, add any
costs such as office fees, and TaskForge builds a draft using the rates and
billing increment from Invoices > Billing settings. Billing rules
differ by state and by fee agreement (for example, California requires
bills to state the rate and basis and to be provided within 10 days of a
client's request). TaskForge does not check them: review each invoice before
sending.

Once an invoice is issued, **Record payment** logs each payment (date,
amount, method, reference). The invoice shows the balance due and turns
Paid when nothing is left. Invoices > Owed by client lists each client's
unpaid balance by how late it is (current, 1–30, 31–60, over 60 days).

### Forms & letters

50 templates, written for TaskForge, grouped by area and searchable by
name or keyword (try "NDA", "allowance" or "DMCA"). Pick one, choose the
matter, and the known details fill in: client, representative, references,
application and registration numbers, dates and inventors, plus your firm
name and address from Firm settings. Choose between alternative paragraphs,
watch the document build in the preview, then open it in the drafting studio
to finish, save and export to Word.

| Area | Templates |
| --- | --- |
| **Patents** | Application filed, non-final and final office actions, restriction requirement, missing parts, notice of allowance, patent issued, maintenance fee reminder, abandonment and revival, foreign filing decision, PCT national phase, prior art request, invention disclosure form. Europe and WIPO: European search report, EPO intention to grant (Rule 71(3)), European grant with validation or Unitary Patent, European renewal fee, PCT international search report |
| **Trademarks** | Clearance report, application filed, office action, published for opposition, opposition filed against the client, watch notice, notice of allowance (intent to use), registered, maintenance reminder, international registration (Madrid) |
| **Copyright** | Registration, DMCA takedown notice, DMCA counter-notification, permission request |
| **Agreements** | Mutual and one-way NDAs, employee confidentiality and invention assignment (with state carve-outs and the DTSA notice), contractor IP agreement, founder technology assignment, patent, trademark and copyright assignments, patent license, trademark license, coexistence agreement, unsolicited idea response |
| **Disputes** | Cease-and-desist letter, response to a demand letter, patent notice letter, litigation hold notice |
| **Intake and engagement** | Client intake with conflict check, engagement letter |

Templates that start a clock suggest docket dates: office action and
allowance periods, maintenance windows, Paris and PCT deadlines, opposition
periods, recording dates for assignments and reply dates for demand letters.
EPO and WIPO templates suggest the EPO examination request, Rule 71(3)
reply, unitary effect request, validation, opposition period and renewal
fees (last day of the anniversary month, plus the six-month surcharge
period), PCT Article 19 and demand periods (whichever is later), and the
Madrid dependency and renewal dates. These are saved in the office's time
zone and are not moved for closing days: the basis names the rule that
extends them, so check the office's calendar.

The **Templates** tab adds checklists and spreadsheets: patentability search,
freedom to operate, IP due diligence, trade secret program, open-source
review, application filing, trademark clearance, infringement claim chart,
IP portfolio register, royalty statement and prior art tracker.

Templates are starting points written for US practice, with some EPO and
WIPO letters. They are not legal advice. Check each one against
current law, office practice and the facts before use.

Every suggested date shows its legal basis and is saved as **Unverified**.
US dates are moved past weekends and US federal holidays; dates that apply
in several countries are not moved, because each office has its own closing
days. Check each one against the
source and mark it verified with your name before relying on it. Office
closures and Inauguration Day are not checked.

**Client intake** covers every area of IP and only asks the questions that
apply. It runs a conflict check against your existing clients, contacts and
adverse parties as you type, offers to reuse an existing record instead of
creating a duplicate, and then creates the client, contact, adverse party,
matter, a restricted intake note and any suggested deadlines in one step.

### Docket rules

- Deadlines are entered by you or suggested by a form. Each records its
  time zone, source, basis and responsible person.
- A deadline is verified only with a reviewer, source and basis. Changing
  the date or basis resets verification.
- Finishing a task never closes a deadline. Closing a deadline needs
  completion evidence. Open deadlines cannot be archived.
- Unverified and Source review list every date that still needs checking.

### Keyboard

Press `/` to search and `N` to create a record. The half-circle button
switches between light and dark.

### Possible new clients and conflicts

**Matters > Contacts > Possible new client** records someone who got in
touch before they hire you. It gives a name heads-up against the people and
organizations already in your workspace, saves them as a contact tagged
"prospect", and can add a follow-up task. It does not open a matter. When
they hire you, use **Client intake**. The heads-up is not a conflict check:
run your firm's own procedure and record your conclusion.

### Letters: email or printed

Every letter in **Forms & letters** has a **Send as** choice. **Email** drops
the letterhead and address block and signs off like an email; the letter
choices print in full. Switch optional paragraphs on or off (summary, what
you need from the client, cost estimate, privilege reminder and
letter-specific ones), then **Print or save as PDF**, **Download Word**,
**Open in email app**, or open it in the drafting studio to edit further.

### Appearance

**Firm settings > Appearance** changes the look on this computer:

- Seven color themes (Harbor, Evergreen, Oxblood, Graphite, Plum, Ocean,
  Sand), each with a light and dark version.
- Light, dark, or match your computer.
- Text size from Small to Larger, and a Compact spacing option that fits
  more on screen.
- Show or hide the firm name under the logo.

**Firm settings > Letter font and Letter text size** set the font and size
of letters you download as Word files, and the font of the on-screen letter
preview. These are saved with your firm details.

## Morning reminders

TaskForge only shows deadlines while it is open, so turn on a daily
reminder: **Firm settings > Morning reminders**, tick **Remind me every
day at**, pick a time and choose **Save**. Your computer then checks the
docket once a day, even when TaskForge is closed, and shows one
notification if a deadline or task is overdue or due in the next 7 days,
or a deadline is still unverified. It names up to three of the most urgent
items, and each new notification replaces the previous one instead of
piling up. **Send a test now** shows the same notification straight away,
built from your docket as it is at that moment.

- **Windows** adds a task called "TaskForge IP reminders" to Task
  Scheduler. If the computer was off or asleep at that time, it checks as
  soon as it is back on. A console window may flash briefly when it runs.
- **Mac** adds a login item (launchd). It also checks each time you log
  in. The first notification may ask you to allow notifications from
  Script Editor.
- **Linux** adds one line to your crontab. Notifications need
  `notify-send`.

The reminder reads your workspace and changes nothing in it. To stop, untick
the box and choose Save. If you update TaskForge into a new folder, starting
it once moves the reminder to the new folder. A reminder is a prompt, not a
docketing system: keep checking Today and verify every date.

## Import from a spreadsheet

**Import spreadsheet** (left menu) brings in work you already keep in Excel
or another docketing tool's export. Choose what the file holds (matters,
patents, trademarks, deadlines, clients or contacts), then pick the file
(.xlsx or .csv). **Download a blank template** gives you the expected
columns, but your own column names usually work: TaskForge recognises
names such as Attorney Docket No., Serial Number, Filing Date, Patent No.,
Owner, Due Date and Responsible.

Nothing is saved until you have seen the preview. It lists every row with
what will be created, which matter or owner it links to, and why a row is
skipped (no title, a date it cannot read, or a matter reference or
application number that already exists). Choose **Import** to save. A
backup is made first, and the whole file goes in at once or not at all.

Import in this order so records link up: clients, matters, patents and
trademarks, then deadlines. A **Matter** column links a row to the matter
with that reference. Owners and clients that do not exist yet are added as
organizations. Imported deadlines are always **Unverified**, with the file
and row as their source: check each one before relying on it.

## Backups

TaskForge makes a backup by itself once a day when you start it, and keeps
the newest 30. You can also open **Storage & backups** in the left menu and
click **Back up now** at any time.

To go back to a backup, click **Restore as a new workspace** next to it.
TaskForge never overwrites your current file: it creates a new one from the
backup and opens it the next time you start. Your previous workspace stays
where it was.

Backups sit in a `backups` folder next to your workspace. That protects
against mistakes, not against a failed drive, so copy that folder to an
external drive or another safe place now and then. Storage & backups shows
the exact folder.

Your workspace lives in a hidden **.taskforge-ip** folder in your user
folder (`C:\Users\<you>\.taskforge-ip` on Windows, `/Users/<you>/.taskforge-ip`
on a Mac).

## Updating

Download the new release, unzip it into a new folder and start it from there.
Your workspace and backups live in your user folder, not in the TaskForge
folder, so they carry over. Delete the old TaskForge folder once you are
happy.

## Drafting studio

Workspace > Drafting writes Word memos, Excel matrices and PowerPoint
briefings. Each opens with a live preview laid out like the export.

- **Word**: use the toolbar or type `# Heading`, `## Subheading`, `- bullet`,
  `1. numbered`, `> quote`, `**bold**` and `*italic*`. The download uses
  real Word styles (Title, Heading 1 and 2, lists, Quote), so the headings
  appear in Word's navigation pane and the whole memo can be restyled from
  the Styles pane. It has a title block with the date and a footer with the
  title and page numbers. Text in `[brackets]` stays highlighted until you
  replace it. Letters from Forms & letters keep the plain letter layout.
- **Excel**: edit the grid, or paste a block of cells from Excel into it.
  Row 1 is the header: bold on navy, frozen, filterable and repeated on
  every printed page. Columns are sized to their content, rows are banded
  and every value is stored as text, so identifiers keep leading zeros and
  nothing becomes a formula. Prints landscape, one page wide.
- **PowerPoint**: the first line of each slide is its heading and each
  further line is a bullet (`  - ` for a sub-bullet). Slides have a
  consistent layout with the deck title and slide number in the footer.

## Calendar and email

**Docket report · Word** (on Docket, Unverified, Overdue and Source
review) downloads the open dates that match your filters as a Word report:
overdue first, then one section per week, each date with its matter,
responsible person and whether it is verified. Filter by Responsible first
for one person's report.

From Today, choose Calendar or Docket and **Export open dates** to download
an all-day `.ics` file for Google Calendar, Outlook or Proton Calendar. A
single deadline can be exported from its record with **Calendar copy**.
Imports are one-way: later edits do not sync, and importing twice creates
duplicates.

In the drafting studio, **Email handoff** opens your mail app with the
subject and body filled in for you to review and send. Nothing is sent
automatically.

## Research

Literature search (Crossref) needs nothing. USPTO patent look-ups use the
USPTO Open Data Portal, the Patent Office's free public data service, which
needs a free personal API key:

1. Sign in at [data.uspto.gov](https://data.uspto.gov/) with a free
   USPTO.gov account (the USPTO asks you to verify your identity once).
2. Copy the API key from your account page.
3. In TaskForge, open **Research > US patents > USPTO key**, paste it and
   choose **Save key**. Choose **Remove saved key** to forget it.

A patent result offers **Add to portfolio**, or **Update** when it matches
a patent you already have; you see every changed field before anything is
saved, and the old values stay in the record's history.

**Research > Trademarks** checks the status of one US application by serial
or registration number through the USPTO's TSDR service, with the same Add
or Update. TSDR needs its own free key, separate from the patent key: sign
in at account.uspto.gov/api-manager with the same USPTO.gov account,
request a TSDR API key, then paste it on that page and choose **Save key**.

Trademark clearance and copyright searches run on the official sites (USPTO
Trademark Search, TSDR, the Copyright Public Records System and others).
**Research > Trademarks** and **Research > Copyright** explain what each
covers and how to search it, open it in a new tab, and let you log each
search as a dated research note.

The key is kept in your computer's own secure storage (Windows encrypted
storage, macOS Keychain or the Linux keyring), never in your workspace or
backups. If you prefer not to paste it into the browser, double-click
**USPTO-Key** (`.cmd` or `.command`) in the TaskForge folder instead. Every
query asks before it leaves your computer, and only the application number
or search phrase is sent.

## Privacy and security

- **Your data stays on your computer.** No telemetry, no account, no cloud.
  Nothing leaves unless you confirm a research query or export a file.
- **Only you can reach it.** TaskForge listens only to your own computer
  (127.0.0.1), and each run uses a new private key in the browser address.
  Wrong keys are slowed down. Do not share the address.
- **Protect the computer.** TaskForge does not encrypt its file. Turn on
  BitLocker (Windows) or FileVault (Mac), use your own user account and lock
  the screen when you step away.
- **Nothing is lost by accident.** History and archive keep every version.
- **Reminders stay local.** The daily check runs on your computer through
  its own scheduler and only shows a notification.
- **Download only from the official repository.** Each release has a
  SHA-256 checksum file.

TaskForge helps you manage your practice; it does not give legal advice.
Calculated dates are suggestions until you verify them against the source.
See [SECURITY.md](SECURITY.md) for the full picture and how to report a problem privately.

## Troubleshooting

| What you see | What to do |
| --- | --- |
| "TaskForge IP needs Node.js" and a web page opens | Install Node.js (step 1), then double-click Start-TaskForge again. |
| "needs Node.js 24.14 or later. This computer has …" | Install the current LTS from nodejs.org, then start again. |
| The browser shows "Open TaskForge with the address it printed" | Close the browser tab and the small window, then double-click Start-TaskForge again. |
| The browser did not open | Copy the address shown in the small window into your browser. |
| "TaskForge IP is already running in another window" | Use the browser tab that is already open, or close the other TaskForge window and start again. Close this window either way. |
| Windows asks "Terminate batch job (Y/N)?" | You pressed Ctrl+C, which is not needed. Type Y, or just close the window. |
| "Too many attempts" | Wait one minute, then start TaskForge again. |
| Nothing happens on a Mac | Follow the **Open Anyway** step under Start TaskForge. |
| No morning notification | Choose **Send a test now** in Firm settings. If nothing shows, allow notifications for PowerShell (Windows) or Script Editor (Mac) in the system notification settings. The card shows when the last check ran. |
| An import row says it is not a date | Write dates as 2026-03-15, 3/15/2026 or Mar 15, 2026, or format the column as a date in Excel. |

## For developers and contributors

See [CONTRIBUTING.md](https://github.com/Alonso-droid/taskforge-ip/blob/main/CONTRIBUTING.md) for the command line, tests and how to propose changes,
and AGENTS.md before handing the code to an AI assistant. TaskForge has no
npm dependencies and no build step. Licensed under the MIT License.
