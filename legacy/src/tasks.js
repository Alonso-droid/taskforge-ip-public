import { deadline } from './dates.js';
// Pure task logic: filtering, sorting, and overdue detection.
// No I/O here so everything is easy to unit-test.

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

/** True if the task has a due date strictly before `now`. */
export function isOverdue(task, now = new Date()) {
  return Boolean(task.due) && task.done === false && deadline(task.due) < now;
}

/**
 * Filter tasks.
 * @param {Array} tasks
 * @param {{state?: 'open'|'done'|'all', priority?: string, overdue?: boolean, query?: string}} [filters]
 */
export function filterTasks(tasks, filters = {}, now = new Date()) {
  const { state = 'open', priority, overdue, query } = filters;
  return tasks.filter((t) => {
    if (state === 'open' && t.done) return false;
    if (state === 'done' && !t.done) return false;
    if (priority && t.priority !== priority) return false;
    if (overdue && !isOverdue(t, now)) return false;
    if (query) {
      const q = query.toLowerCase();
      const hay = `${t.title} ${t.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/**
 * Sort tasks.
 * @param {Array} tasks
 * @param {'created'|'due'|'priority'|'title'|'completed'} [sort='created']
 * @param {boolean} [desc=false]
 */
export function sortTasks(tasks, sort = 'created', desc = false) {
  const dir = desc ? -1 : 1;
  const sorted = [...tasks].sort((a, b) => {
    switch (sort) {
      case 'due': {
        if (a.due === null && b.due === null) return 0;
        if (a.due === null) return 1; // no-due last (ascending)
        if (b.due === null) return -1;
        return dir * (deadline(a.due) - deadline(b.due));
      }
      case 'priority':
        return dir * (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
      case 'title':
        return dir * a.title.localeCompare(b.title);
      case 'completed':
        return dir * (new Date(a.completedAt || 0) - new Date(b.completedAt || 0));
      case 'created':
      default:
        return dir * (new Date(a.createdAt) - new Date(b.createdAt));
    }
  });
  return sorted;
}

/** Compact stats for the `stats` command. */
export function summarize(tasks, now = new Date()) {
  const open = tasks.filter((t) => !t.done);
  return {
    total: tasks.length,
    open: open.length,
    done: tasks.length - open.length,
    overdue: open.filter((t) => isOverdue(t, now)).length,
    highPriorityOpen: open.filter((t) => t.priority === 'high').length,
  };
}
