
CREATE TABLE migrations(version INTEGER PRIMARY KEY, applied TEXT NOT NULL) STRICT;
CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT NOT NULL) STRICT;
INSERT INTO settings VALUES('mode','personal');
CREATE TABLE records(
 id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('task','matter','project','organization','person','patent','trademark','asset','deadline','note','question','document','assignment','event','fto','screening','element','agreement','obligation')),
 title TEXT NOT NULL CHECK(length(trim(title))>0), description TEXT NOT NULL,
 source TEXT NOT NULL, assessment TEXT NOT NULL, tags TEXT NOT NULL,
 sensitivity TEXT NOT NULL CHECK(sensitivity IN ('Standard','Restricted')),
 created TEXT NOT NULL, modified TEXT NOT NULL, version INTEGER NOT NULL CHECK(version>0),
 deleted INTEGER NOT NULL CHECK(deleted IN(0,1)), UNIQUE(id,kind)
) STRICT;
CREATE TABLE ip_task(
   id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'task' CHECK(kind='task'),
   priority TEXT NOT NULL CHECK(priority IN ('medium','high','low')),due TEXT,state TEXT NOT NULL CHECK(state IN ('Open','Waiting','Blocked','Done')),completedAt TEXT, FOREIGN KEY(id,kind) REFERENCES records(id,kind) , CHECK((state='Done')=(completedAt IS NOT NULL))) STRICT;
CREATE TABLE ip_matter(
   id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'matter' CHECK(kind='matter'),
   number TEXT,practice TEXT,status TEXT NOT NULL CHECK(status IN ('Active','On hold','Closed')),scope TEXT, FOREIGN KEY(id,kind) REFERENCES records(id,kind) ) STRICT;
CREATE TABLE ip_project(
   id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'project' CHECK(kind='project'),
   phase TEXT,objectives TEXT,deliverable TEXT, FOREIGN KEY(id,kind) REFERENCES records(id,kind) ) STRICT;
CREATE TABLE ip_organization(
   id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'organization' CHECK(kind='organization'),
   entity TEXT,aliases TEXT,email TEXT,address TEXT, FOREIGN KEY(id,kind) REFERENCES records(id,kind) ) STRICT;
CREATE TABLE ip_person(
   id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'person' CHECK(kind='person'),
   position TEXT,aliases TEXT,email TEXT,address TEXT, FOREIGN KEY(id,kind) REFERENCES records(id,kind) ) STRICT;
CREATE TABLE ip_patent(
   id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'patent' CHECK(kind='patent'),
   jurisdiction TEXT,office TEXT,application TEXT,filed TEXT,status TEXT,form TEXT,publication TEXT,published TEXT,grantNumber TEXT,granted TEXT,kindCode TEXT,family TEXT,priorityDate TEXT,technology TEXT, FOREIGN KEY(id,kind) REFERENCES records(id,kind) ) STRICT;
CREATE TABLE ip_trademark(
   id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'trademark' CHECK(kind='trademark'),
   jurisdiction TEXT,office TEXT,application TEXT,filed TEXT,status TEXT,mark TEXT,form TEXT,registration TEXT,registered TEXT,basis TEXT,classes TEXT,goods TEXT,specimen TEXT,renewal TEXT, FOREIGN KEY(id,kind) REFERENCES records(id,kind) ) STRICT;
CREATE TABLE ip_asset(
   id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'asset' CHECK(kind='asset'),
   category TEXT,jurisdiction TEXT,identifier TEXT,status TEXT,protection TEXT, FOREIGN KEY(id,kind) REFERENCES records(id,kind) ) STRICT;
CREATE TABLE ip_deadline(
   id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'deadline' CHECK(kind='deadline'),
   category TEXT,due TEXT,zone TEXT,jurisdiction TEXT,office TEXT,trigger TEXT,triggerDate TEXT,basis TEXT,responsible TEXT,verification TEXT NOT NULL CHECK(verification IN ('Unverified','Verified')),reviewer TEXT,verifiedAt TEXT,state TEXT NOT NULL CHECK(state IN ('Open','Completed','Superseded')),evidence TEXT, FOREIGN KEY(id,kind) REFERENCES records(id,kind) , CHECK(due IS NOT NULL AND zone IS NOT NULL), CHECK(verification!='Verified' OR (verifiedAt IS NOT NULL AND reviewer IS NOT NULL))) STRICT;
CREATE TABLE ip_note(
   id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'note' CHECK(kind='note'),
   category TEXT NOT NULL CHECK(category IN ('Note','Meeting','Research','Decision','Instructions','Event','Issue')), FOREIGN KEY(id,kind) REFERENCES records(id,kind) ) STRICT;
CREATE TABLE ip_question(
   id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'question' CHECK(kind='question'),
   area TEXT,status TEXT NOT NULL CHECK(status IN ('Open','Investigating','Answered')), FOREIGN KEY(id,kind) REFERENCES records(id,kind) ) STRICT;
CREATE TABLE ip_document(
   id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'document' CHECK(kind='document'),
   reference TEXT,versionLabel TEXT,dated TEXT, FOREIGN KEY(id,kind) REFERENCES records(id,kind) ) STRICT;
CREATE TABLE ip_assignment(
   id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'assignment' CHECK(kind='assignment'),
   status TEXT NOT NULL CHECK(status IN ('Proposed','Executed','Submitted','Recorded','Disputed')),executed TEXT,effective TEXT,recorded TEXT,jurisdiction TEXT,recordation TEXT,interest TEXT,outstanding TEXT, FOREIGN KEY(id,kind) REFERENCES records(id,kind) ) STRICT;
CREATE TABLE links(
 seq INTEGER PRIMARY KEY, owner TEXT NOT NULL REFERENCES records(id), target TEXT NOT NULL REFERENCES records(id),
 role TEXT NOT NULL, basis TEXT NOT NULL, CHECK(owner<>target), UNIQUE(owner,target,role)
) STRICT;
CREATE TABLE history(
 seq INTEGER PRIMARY KEY, id TEXT NOT NULL REFERENCES records(id), version INTEGER NOT NULL,
 action TEXT NOT NULL, at TEXT NOT NULL, snapshot TEXT NOT NULL CHECK(json_valid(snapshot)), UNIQUE(id,version)
) STRICT;
CREATE INDEX lookup ON records(kind,deleted,title COLLATE NOCASE);
CREATE INDEX deadlines ON ip_deadline(due,verification);
CREATE INDEX taskDates ON ip_task(due);
CREATE INDEX byTarget ON links(target);
CREATE UNIQUE INDEX matterRef ON ip_matter(number COLLATE NOCASE) WHERE number IS NOT NULL;
CREATE UNIQUE INDEX patentRef ON ip_patent(jurisdiction COLLATE NOCASE,application COLLATE NOCASE) WHERE jurisdiction IS NOT NULL AND application IS NOT NULL;
CREATE UNIQUE INDEX markRef ON ip_trademark(jurisdiction COLLATE NOCASE,application COLLATE NOCASE) WHERE jurisdiction IS NOT NULL AND application IS NOT NULL;

CREATE TABLE ip_event(
 id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'event' CHECK(kind='event'),
 eventDate TEXT,
 category TEXT,
 office TEXT,
 reference TEXT,
 FOREIGN KEY(id,kind) REFERENCES records(id,kind)) STRICT;

CREATE TABLE ip_fto(
 id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'fto' CHECK(kind='fto'),
 product TEXT,
 release TEXT,
 territory TEXT,
 asOf TEXT,
 status TEXT NOT NULL CHECK(status IN ('Scoping','Screening','Mapping','Review','Closed')),
 scope TEXT,
 strategy TEXT,
 FOREIGN KEY(id,kind) REFERENCES records(id,kind)) STRICT;

CREATE TABLE ip_screening(
 id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'screening' CHECK(kind='screening'),
 status TEXT NOT NULL CHECK(status IN ('Unreviewed','Chart claims','Monitor','Set aside')),
 asOf TEXT,
 claims TEXT,
 reason TEXT,
 FOREIGN KEY(id,kind) REFERENCES records(id,kind)) STRICT;

CREATE TABLE ip_element(
 id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'element' CHECK(kind='element'),
 claim TEXT,
 position TEXT,
 language TEXT,
 feature TEXT,
 pinpoint TEXT,
 status TEXT NOT NULL CHECK(status IN ('Unassessed','Possible match','Difference','Uncertain')),
 FOREIGN KEY(id,kind) REFERENCES records(id,kind)) STRICT;

CREATE TABLE ip_agreement(
 id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'agreement' CHECK(kind='agreement'),
 category TEXT NOT NULL CHECK(category IN ('License','NDA','Collaboration','Other')),
 status TEXT NOT NULL CHECK(status IN ('Draft','Negotiating','Active','Expired','Terminated')),
 effective TEXT,
 expires TEXT,
 territory TEXT,
 exclusivity TEXT,
 scope TEXT,
 terms TEXT,
 FOREIGN KEY(id,kind) REFERENCES records(id,kind)) STRICT;

CREATE TABLE ip_obligation(
 id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'obligation' CHECK(kind='obligation'),
 category TEXT NOT NULL CHECK(category IN ('Reporting','Payment','Notice','Audit','Renewal','Other')),
 clause TEXT,
 responsible TEXT,
 amount TEXT,
 frequency TEXT,
 state TEXT NOT NULL CHECK(state IN ('Open','Waiting','Satisfied','Waived')),
 evidence TEXT,
 FOREIGN KEY(id,kind) REFERENCES records(id,kind)) STRICT;

CREATE TABLE evidence(
 document TEXT NOT NULL REFERENCES ip_document(id),
 revision INTEGER NOT NULL CHECK(revision>0),
 name TEXT NOT NULL, digest TEXT NOT NULL CHECK(length(digest)=64),
 size INTEGER NOT NULL CHECK(size BETWEEN 1 AND 16777216),
 added TEXT NOT NULL, content BLOB NOT NULL CHECK(length(content)=size),
 PRIMARY KEY(document,revision), UNIQUE(document,digest)
) STRICT;
CREATE TRIGGER no_edit BEFORE UPDATE ON evidence BEGIN SELECT RAISE(ABORT,'Immutable evidence'); END;
CREATE TRIGGER no_delete BEFORE DELETE ON evidence BEGIN SELECT RAISE(ABORT,'Immutable evidence'); END;
CREATE INDEX eventDates ON ip_event(eventDate);
CREATE INDEX contractDates ON ip_agreement(expires);
