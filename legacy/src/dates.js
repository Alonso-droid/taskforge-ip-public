// Local midnight without an offset is the original CLI's date-only encoding.
const calendar = /^(\d{4}-\d\d-\d\d)(?:T00:00:00)?$/;
const iso = /^(\d{4}-\d\d-\d\d)(?:T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)?)?$/;

export function validDate(value) {
  if (typeof value !== 'string') return false;
  const match = iso.exec(value);
  if (!match || !Number.isFinite(Date.parse(value))) return false;
  return new Date(match[1]).toISOString().slice(0,10) === match[1];
}

export function deadline(value) {
  const day = calendar.exec(value);
  if (!day) return Date.parse(value);
  // Advance the calendar before converting to local time. Some zones
  // skipped a full day, so constructing local midnight first can roll twice.
  const [year, month, date] = day[1].split('-').map(Number);
  const next = new Date(0);
  next.setHours(0, 0, 0, 0);
  next.setFullYear(year, month - 1, date + 1);
  return next.getTime() - 1;
}
