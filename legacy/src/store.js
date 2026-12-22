import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseUniqueJson } from './json.js';
import { validDate } from './dates.js';

const PRIORITIES = ['low', 'medium', 'high'];
export class ValidationError extends Error {}
export class MissingTask extends Error {}
export class BusyError extends Error {}
export class CommittedError extends Error {
  constructor(cause) {
    super('Change committed but lock cleanup failed. Check the store before retrying.', {cause});
  }
}

function validate(fields, allowed) {
  if (!fields || typeof fields !== 'object' || Array.isArray(fields) ||
      Object.keys(fields).some(key => !allowed.includes(key))) {
    throw new ValidationError('invalid task fields');
  }
  if ('title' in fields && (typeof fields.title !== 'string' || !fields.title.trim() ||
      /[\x00-\x1f\x7f-\x9f\u2028\u2029]/.test(fields.title))) {
    throw new ValidationError('task title must be a non-empty single line string');
  }
  if ('description' in fields && typeof fields.description !== 'string')
    throw new ValidationError('description must be a string');
  if ('priority' in fields && !PRIORITIES.includes(fields.priority))
    throw new ValidationError('invalid priority');
  if ('due' in fields && fields.due !== null && !validDate(fields.due))
    throw new ValidationError('invalid due date');
  if ('done' in fields && typeof fields.done !== 'boolean')
    throw new ValidationError('done must be boolean');
}

const options = ['description','priority','due'];
const editable = [...options,'title','done'];
export function createTask(title, opts = {}) {
  validate(opts, options);
  validate({title}, ['title']);
  return {
    id: randomUUID(), title: title.trim(), description: '', priority: 'medium',
    due: null, ...opts, done: false, createdAt: new Date().toISOString(), completedAt: null,
  };
}

function checkData(data) {
  if (!Array.isArray(data?.tasks)) throw new Error('missing tasks array');
  const ids = new Set();
  for (const t of data.tasks) {
    if (typeof t?.id !== 'string' || !/^[\w-]+$/.test(t.id) || /^\d+$/.test(t.id) || ids.has(t.id) ||
        !editable.every(k => Object.hasOwn(t,k)) || !validDate(t.createdAt) ||
        (t.done ? !validDate(t.completedAt) : t.completedAt !== null)) {
      throw new Error('invalid or duplicate stored task');
    }
    ids.add(t.id);
    validate(t, Object.keys(t));
  }
  return data;
}

// Windows refuses to rename over a file another process is reading
// (EPERM, EACCES or EBUSY). Retry briefly, as graceful-fs does, instead of
// failing the write. Other platforms rename atomically on the first try.
async function renameOver(from, to) {
  for (let attempt = 1; ; attempt++) {
    try { return await fs.rename(from, to); }
    catch (err) {
      if (process.platform !== 'win32' || !['EPERM','EACCES','EBUSY'].includes(err.code) || attempt >= 400) throw err;
      // A reader holds the file for well under a millisecond, so retry quickly
      // with jitter rather than backing off and holding the writer lock.
      await new Promise(resolve => setTimeout(resolve, 1 + Math.random() * 3));
    }
  }
}

async function replace(file, data) {
  const tmp = file + '.' + randomUUID() + '.tmp';
  const handle = await fs.open(tmp,'wx',0o600);
  try {
    try {
      await handle.writeFile(JSON.stringify(data,null,2) + '\n');
      await handle.sync();
    } finally {
      await handle.close();
    }
    await renameOver(tmp,file);
  } catch (err) {
    await fs.rm(tmp,{force:true});
    throw err;
  }
}

export class TaskStore {
  constructor(filePath) {
    this.filePath = path.resolve(filePath);
  }

  async load() {
    try {
      const bytes = await fs.readFile(this.filePath);
      return checkData(parseUniqueJson(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
    } catch (err) {
      if (err.code === 'ENOENT') return {nextId:1,tasks:[]};
      throw new Error('Cannot read task store: ' + err.message,{cause:err});
    }
  }

  async list() {
    return (await this.load()).tasks;
  }

  // One cooperative lock covers the entire read/modify/replace operation.
  // Never steal a lock on elapsed time alone. A paused writer may resume.
  async #change(change) {
    const lock = this.filePath + '.lock';
    await fs.mkdir(path.dirname(lock),{recursive:true,mode:0o700});
    for (let i=0; ; i++) {
      try {
        await fs.mkdir(lock,{mode:0o700});
        break;
      } catch (err) {
        // On Windows a lock folder that another writer is removing is briefly
        // "delete pending" and mkdir reports EPERM. Treat that as still locked.
        const busy = err.code === 'EEXIST' || (process.platform === 'win32' && ['EPERM','EACCES'].includes(err.code));
        if (!busy) throw err;
        if (i >= 200) throw new BusyError('Store locked. Check recovery instructions in README.');
        await sleep(10 + Math.random()*25);
      }
    }
    let committed = false;
    try {
      const data = await this.load();
      const result = change(data);
      await replace(this.filePath,checkData(data));
      committed = true;
      return result;
    } finally {
      try {
        await fs.rmdir(lock);
      } catch (err) {
        if (committed) throw new CommittedError(err);
        throw err;
      }
    }
  }

  async add(title, opts = {}) {
    const task = createTask(title, opts);
    return this.#change(data => {
      data.tasks.push(task);
      return task;
    });
  }

  async update(id, patch = {}) {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch))
      throw new ValidationError('invalid task fields');
    // Capture primitive field values before waiting for the writer lock.
    patch = {...patch};
    validate(patch,editable);
    if (!Object.keys(patch).length) throw new ValidationError('empty patch');
    return this.#change(data => {
      const task = data.tasks.find(t => t.id === id);
      if (!task) throw new MissingTask('task not found');
      if ('done' in patch && patch.done !== task.done)
        task.completedAt = patch.done ? new Date().toISOString() : null;
      Object.assign(task,patch);
      task.title = task.title.trim();
      return task;
    });
  }

  async remove(id) {
    return this.#change(data => {
      const index = data.tasks.findIndex(t => t.id === id);
      if (index < 0) throw new MissingTask('task not found');
      data.tasks.splice(index,1);
    });
  }

  async clear() {
    return this.#change(data => { data.tasks = []; data.nextId = 1; });
  }

}

/** Default store location: ~/.taskforge/tasks.json (override with TASKFORGE_FILE). */
export function defaultStorePath() {
  const fromEnv = process.env.TASKFORGE_FILE;
  if (fromEnv) return path.resolve(fromEnv);
  const home = process.env.HOME || process.env.USERPROFILE || '.';
  return path.join(home, '.taskforge', 'tasks.json');
}

export { PRIORITIES };
