# Security

TaskForge IP is a single-user application that runs on your own computer.
It holds privileged client information, so treat it like any client file.
It has had no independent security review.

## Reporting a vulnerability

Please do not open a public issue. Use **Security > Report a vulnerability**
on the GitHub repository (private vulnerability reporting), or the "Report a
security problem privately" link on the new-issue page. Include the version,
your operating system, the steps to reproduce and synthetic data only. Never
send real client records, screenshots of real matters or your private
address. The maintainer aims to acknowledge reports within 7 days. There is
no bug bounty.

Supported versions: the latest release only.

## Threat model in brief

| Who or what | What TaskForge does about it | What you must do |
| --- | --- | --- |
| Other websites open in your browser | Loopback only, exact Host and Origin checks, fetch-metadata checks, no CORS, strict CSP, per-run token | Keep your browser updated |
| Other people on your network | Listens on 127.0.0.1 only; nothing is reachable from another machine | Never forward, tunnel or proxy the port |
| Other programs on your computer guessing the token | 256-bit random token, constant-time comparison, 20 wrong tries a minute then a pause | Keep malware off the machine |
| Someone with your user account or your disk | Nothing; the workspace and backups are plain SQLite | Full-disk encryption (BitLocker or FileVault), a private account, a screen lock |
| Lost or broken drive | Daily automatic backup on start and from the daily job, Back up now, restore into a new file, and an optional daily off-site copy to a folder you choose | Turn on the off-site backup, or copy backups to a separate drive |
| A cloud service holding the off-site copy | The copy is encrypted before it leaves the workspace folder: AES-256-GCM, key from your passphrase by scrypt (N=2^17, r=8, p=1), header authenticated, checksum checked on restore | Keep encryption on for cloud folders; use a long passphrase and write it down away from the computer |
| A malicious copy of TaskForge | Nothing inside the app can detect it | Download only from the official repository or its Releases page and check the SHA-256 file |
| Mistaken deadlines | Every calculated date is saved Unverified with its basis | Verify every date against the source |

## Downloads

Each release download is built from a tagged version of the code and comes
with a `.sha256` file. Downloads are not signed. TaskForge has no npm dependencies, no install step and
no auto-updater, so nothing else is downloaded when it runs. The only network
requests it ever makes are research look-ups you confirm one by one.

## Boundaries

~~~mermaid
flowchart TD
    Terminal[Private terminal] -->|URL fragment| Tab[Local browser tab]
    Tab -->|Bearer token + browser checks| HTTP[Loopback API]
    HTTP -->|Validated operations| Domain[Workspace service]
    CLI[Local CLI] --> Domain
    Domain --> DB[(Plaintext SQLite)]
    DB --> Snapshot[Private backup folder]
~~~

The listener is IPv4 127.0.0.1 only. The static application shell is public
on loopback. Record data, history, workspace mode and writes require a
random 32-byte bearer token per server run. It travels in the printed URL
fragment, is removed from the displayed URL and lives in sessionStorage.
It can leak via terminal output, clipboard, browser extensions, same-origin
code, screenshots or a compromised account. Close the tab and stop the
server to invalidate the token. Prefer a fresh port. No identity provider,
user separation or fine-grained permissions exist.

Host must match the literal bound IPv4 address and port. Origin must match
when present. Foreign fetch metadata, duplicate security headers, ambiguous
JSON, JSON bodies over 1,000,000 bytes and paths outside the static allowlist
are rejected. CSP allows same-origin scripts, styles and connections only,
blocks framing and form submission. No CORS grants. No CDN, telemetry, AI,
patent lookup, public network listener or external data request is required.
Do not proxy, forward, expose or tunnel this service.

The UI escapes record text and does not open arbitrary paths, HTML or
uploaded files inline. Files require the same session on upload and download.
Uploads up to 16 MiB per request are buffered in memory. Concurrent requests
can exhaust resources. Extension, prefix and TXT checks do not prove safety.
Downloads are attachments. Treat them as untrusted, even with a matching
digest. No access separation for archived versions. The offline preview
embeds only synthetic data and uses inline scripts, unlike the live server.
SQL values use parameters.
Column and table names derive from controlled field definitions. Updates
require record versions in HTTP. History and archives are recoverable and
mutable by anyone with database access. Handling labels do not control access.
A verifier name is an assertion by a single user, not proof of identity.

## Residual risks

The database, journals, manifest, original JSON, history and backups are
plaintext. Use a private OS account, restricted directory ACLs, device
encryption and separately protected backups. POSIX modes do not configure
Windows ACLs. Encryption of the live workspace (SQLCipher or similar)
and managed key recovery would require a separate design and testing. Only
off-site backup copies are encrypted, with Node's built-in AES-256-GCM and
scrypt; the passphrase sits in the operating system's secure storage (or
the TASKFORGE_BACKUP_PASSPHRASE variable), so anyone who can use your
account can make or open copies. A forgotten passphrase cannot be recovered.
No upload scanner, general request rate limiting (only wrong tokens are slowed down), comprehensive resource quota, automatic
retention or irreversible purge. The complete active and archived dataset
reaches the authorized tab. External local processes with disk access can
bypass the UI and modify history. Treat the installation and workspace as
trusted. Do not restore untrusted SQLite files.

A stalled request may have committed. Inspect records before resubmitting
a creation. CLI operates with filesystem permissions and bypasses HTTP.
Only use root commands. The old 0.1 server and command line are kept in
the source repository for regression tests only and are not in the
download. Morning reminders are a convenience, not a guarantee: they need
the computer on and its scheduler working. Keep an independent
authoritative docket.

If data may have leaked, stop the service, restrict access, preserve evidence
and follow your incident procedure. Report problems privately as described
under Reporting a vulnerability.

## Export and optional verification

Docket CSV export requires a confirmation with the row count. Values are
quoted, embedded quotes escaped and common formula prefixes neutralized.
Spreadsheet programs can still coerce text or interpret data differently.
Review before opening and use explicit text import. Downloads include
sensitive source and evidence text if entered. No encryption or password
protection is applied. Protect or remove downloads independently.

The optional Windows test starts a temporary Edge profile with background
networking and sync disabled by flags. Browser or OS policy can affect
network behavior. Only synthetic data should ever be used. The temporary
copy has test code appended to its UI module. The ordinary server never
exposes a test endpoint. Private URLs must not be shared in reports.

## Optional research and drafts

Authenticated GET /api/storage discloses the selected absolute path, file
counts, content size and a credential-present flag. This path may reveal a
username. Redact it before sharing. Use the account credential helper or a private server environment. Never package a populated working folder.

POST /api/lookup requires the session and an explicit confirmation field.
The app asks before sending public queries. A bearer holder can submit that
field directly. Only three fixed HTTPS hosts are supported:
api.crossref.org, api.uspto.gov and tsdrapi.uspto.gov. Redirects fail.
The provider sees the query, IP and connection metadata. Each USPTO
host receives only its own configured key. Limit queries to public data. Requests have a
12-second timeout and 4 MiB response limit. External text remains untrusted.
No automatic writes, polling of remote sources or retrieval of returned URLs.

Office exports use generated XML and fixed ZIP paths. The application does
not invoke Office or open paths. Spreadsheet entries are inline strings.
Keep exports private. Browser downloads and external editors may use synced
locations. Disable unwanted cloud features separately. The preview contains
only synthetic data and has no outbound API or file endpoint.

## Credential scope

Credential commands run locally in a terminal. Windows stores an encrypted
DPAPI string at .taskforge-ip/uspto.dpapi under the home directory. macOS
and Linux use an OS-managed entry. Do not share the entire home data folder.
SQLite backups omit the credential. All trusted releases and workspaces
running as this OS account can use the same credential, including demos.
A compromised account, privileged process, malicious app version or stolen
session can misuse access. This is not user authentication or a separate
trust boundary. The key must exist briefly in server memory and is sent
only as the USPTO request header.

## Saving the key from the app

Research > US patents > USPTO key lets the user paste the key instead of
using a terminal. The browser posts it once to POST /api/uspto-key, which
requires the session token and the same loopback, origin and JSON checks as
every other endpoint. The server checks the format (16 to 200 letters,
digits and . _ ~ -) and passes the key to the OS store on standard input:
`security -i` on macOS, `secret-tool store` on Linux, and PowerShell with
DPAPI on Windows, where it reaches PowerShell through that process's own environment. It never appears in a command line, the workspace, a
backup, a log or an error message. The endpoint can report whether a key is
saved (status), save it and remove it. It never returns the key. The
status check runs only when the US patents tab is opened, not on startup,
and does not claim the key is valid. The USPTO-Key launcher remains as an
alternative for users who prefer not to paste the key into a browser.

## Calendar and email

The local iCalendar export includes stable record identifiers, dates,
version numbers and a generic label unless titles are selected. CLASS
PRIVATE does not control provider sharing. Use private destinations only.
Calendar apps can sync and share imported events. A mailto handoff exposes
subject, body and optional address to the configured handler and possibly
system logs, browsing history or external provider storage. Clipboard text
may sync. No silent sends or calendar writes. Avoid sensitive content.
Private notes and templates stay in plaintext SQLite snapshots. Remove
case-specific text manually before reusing a draft across matters.

## TSDR key and look-up updates

The TSDR key is a second credential with its own entry in the operating
system's secret store (service `org.taskforge.ip.tsdr`, or `tsdr.dpapi` on
Windows) and its own override, `USPTO_TSDR_API_KEY`. It is sent only to
tsdrapi.uspto.gov, in the `USPTO-API-KEY` header, with a status check the
user confirms; only the serial or registration number is sent. Adding or
updating a record from a look-up goes through the normal versioned save
after a confirmation that lists every changed field, so history keeps the
previous values. Empty office values never erase existing data.

## Morning reminders and spreadsheet import

Morning reminders are off until you turn them on. Turning them on registers
one job with the computer's own scheduler for your user account only, with
the least privileges (Task Scheduler with an interactive token on Windows, a
LaunchAgent on macOS, your user crontab on Linux). The job runs
tools/remind.mjs with the Node.js and TaskForge paths saved in
`.taskforge-ip/reminders.json`. It opens the workspace, reads open
deadlines and tasks, shows one notification and writes the time and counts of its
last run to `.taskforge-ip/reminders-last.json`. It makes no network
connection and writes nothing to the workspace. Notification text includes
the title of the most urgent date, which can appear on a locked screen;
turn off lock-screen notifications if that matters. Text reaches the
notification as arguments or environment variables, never as script code.
The sample workspace cannot turn reminders on.

Spreadsheet import needs the session token like any upload, accepts files up
to 8 MB and 5,000 rows, reads only the first sheet of a workbook, and limits
decompressed size. Nothing is written until the user confirms; a backup is
made first and every row is saved in one transaction through the normal
validation, with history.

## Firm settings and backups

Firm settings (name, signing counsel, address, email, phone, time zone) are
plain text in the workspace settings table and appear in letters. They need
the session token like any record. Backups made from the app or at start-up
go to a `backups` folder beside the workspace file; automatic copies older
than the newest 30 are deleted. A restore from the app only ever writes a new
`-restored-` file and records its path in `.taskforge-ip/config.json` in your
user folder so the launcher opens it next time. The previous workspace file is
never changed. Backup names from the browser must match a strict pattern and
cannot point outside the backups folder. Backups are as sensitive as the
workspace: copy them only to drives you control.
