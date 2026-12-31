# Migration and recovery runbook

Use README.md for exact PowerShell commands. Test on disposable copies
and review the database path in each terminal. Stop mixed-version clients.
Never run old and new writers against one file.

## JSON to SQLite

1. Identify the selected legacy task file and keep the original unchanged.
   Preview reads bytes, rejects malformed UTF-8, ambiguous keys, structural
   errors and duplicate IDs, then checks every row against the new task
   model. Inspect the first structural error or the reported row errors on
   a separate copy. Unknown fields and colliding active or archived IDs stop
   the batch. Entity matching by similar title is intentionally absent.
2. Preview reports the count, SHA-256 of source bytes and number of exact
   local T00:00:00 suffixes. Legacy semantics treat these as calendar days.
   No time conversion occurs. Verify ambiguous dates with the owner. Stop
   if the old midnight represented a precise instant. Bare days remain
   calendar days. Offset timestamps retain their literal values.
3. Import revalidates the hash and saves the pre-import database plus exact
   original.json in a new backup directory. It rechecks the input, inserts
   the entire batch with its history under one immediate transaction, reads
   each row back and compares ID, title, description, priority, due, done,
   creation and completion timestamps. It verifies the net task count before
   committing. The legacy root nextId counter is obsolete and retained in
   original.json only. Duplicate IDs abort instead of merging.
4. A killed uncommitted transaction is recovered by SQLite. Check status,
   list and backup before retrying. A disconnect after commit may leave a
   successful import. Do not assume that failure to receive a response means
   nothing changed. No writes should overlap the backup-to-import interval.
5. To revert immediately, restore the pre-import folder to a new path, check
   the reports, then select it. If any later changes occurred, preserve the
   current database in another verified backup first. Compare by ID, version,
   history and links. Reconcile changes on a separate copy under manual
   review, including new records, archives and deadline revisions. The old
   JSON cannot represent IP data. There is no automatic reverse migration.

## Backup scope and checks

VACUUM INTO produces a separate SQLite snapshot with committed content.
Integrity, foreign keys, schema identity, subtype presence and the latest
history pointer are checked. The manifest includes title-free counts, schema,
workspace mode, time and SHA-256. The completed directory is renamed from
a unique partial folder. A partial folder signals an interrupted or failed
backup and must not be assumed usable. Keep the last known good backup.

Restoration stages the snapshot beside the destination, verifies the hash
and counts, runs the checks and exclusively links the checked file to a new
path. A collision, unsupported filesystem or verification failure should
leave existing data alone. An interrupted restore may leave partial files.
Do not reuse a path with SQLite journal or WAL sidecars. A checksum detects
accidental alteration but does not authenticate a maliciously replaced
manifest. Restore only trusted backups. Test restoration on the target
filesystem before relying on it. No physical power-loss guarantee.

All database records, references, history, role links and demo mode are
included. Browser theme, session token, CLI environment and external files
are excluded. Back up referenced files separately. Use encrypted storage,
keep a disconnected copy, rotate only after verifying a newer restore and
apply your retention policy. The app keeps the newest 30 automatic
backups and never deletes ones you made with Back up now. Never copy a
running database by itself, delete live journal files or treat the snapshot
as encrypted. Avoid network shares and synchronized folders for live stores.

## Schema 1 to 2 rehearsal

Stop writers. With 0.2.1, back up a trusted synthetic workspace, restore
to a fresh path and check its status. With 0.3.0 use that restored database
as the input. Run from the new project folder. Example in PowerShell for
a disposable old copy in the current folder.

~~~powershell
node src/cli.js upgrade-copy .\old-demo-copy.sqlite .\new-demo-copy.sqlite
if ($LASTEXITCODE -eq 0) {
  $env:TASKFORGE_DB = (Resolve-Path .\new-demo-copy.sqlite).Path
  node src/cli.js status
}
~~~

The tool opens schema 1 read-only, checks SQLite integrity and foreign keys,
copies all existing tables into a new schema 2 workspace and compares rows.
Inspection precedes exclusive publication by hard link. Ensure free space
for both workspaces and backups. A crash may leave a partial staging file.
A successful copy preserves old assertions, even if semantically incomplete.
Review counts, history, relationships and sample records before switching.
Old document references have zero managed versions. No paths are followed.
To roll back, stop writers and resume with the old client and original file.
Changes made to the new copy require separate manual reconciliation.
Use the matching application version for restoring older backup formats.

Schema 2 backups include every stored file revision. Inspection checks
content digest, length, basic file validation and the latest document
snapshot metadata. This does not validate every historical assertion.
