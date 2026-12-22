import {resolve,join} from 'node:path';
import {homedir} from 'node:os';
import {existsSync} from 'node:fs';
import {main} from '../src/cli.js';

// Sample workspace with example records, kept apart from your own workspace.
// Never inherits TASKFORGE_DB.
const folder=resolve(process.argv[2]||join(homedir(),'.taskforge-ip'));
const db=join(folder,'demo-v5.sqlite');
process.env.TASKFORGE_DB=db;
console.log('Sample workspace • local SQLite file',db);
if(!existsSync(db))await main(['demo']);
await main(['demo-serve']);
