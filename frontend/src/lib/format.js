export const APP_TIMEZONE = 'Asia/Karachi';

export function safeTimezone(timeZone = APP_TIMEZONE) {
  const candidate = String(timeZone || '').trim();
  if (!candidate) return APP_TIMEZONE;
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: candidate });
    return candidate;
  } catch {
    return APP_TIMEZONE;
  }
}
export function formatTime12Hour(timeStr) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(timeStr || '').trim());
  if (!match) return String(timeStr || '');
  const hour24 = Number(match[1]);
  const minute = match[2];
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 || 12;
  return `${hour12}:${minute} ${period}`;
}
export function formatDateTime12Hour(value = new Date(), timeZone = APP_TIMEZONE) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: safeTimezone(timeZone),
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(date);
}
export function today(timeZone = 'Asia/Karachi', date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: safeTimezone(timeZone),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}
export function nextHalfHourTime(timeZone = 'Asia/Karachi') {
  const future = new Date(Date.now() + 30 * 60000);
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: safeTimezone(timeZone),
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  })
    .format(future)
    .replace(/^24:/, '00:');
}
export function addDays(value, days) {
  const date = new Date(value + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
export function dateLabel(value, options = {}) {
  return new Date(value + 'T12:00:00Z').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...options
  });
}
export const number = (value) =>
  new Intl.NumberFormat('en', { maximumFractionDigits: 1 }).format(value || 0);
export function unit(metric, units) {
  return metric === 'runTime'
    ? 'min'
    : ['weight', 'lift'].includes(metric)
      ? units === 'imperial'
        ? 'lb'
        : 'kg'
      : units === 'imperial'
        ? 'in'
        : 'cm';
}
export function displayValue(value, metric, units) {
  if (value == null) return '';
  return units === 'imperial'
    ? Number(
        (['weight', 'lift'].includes(metric)
          ? value * 2.2046226218
          : metric === 'runTime'
            ? value
            : value / 2.54
        ).toFixed(2)
      )
    : value;
}
export function storedValue(value, metric, units) {
  return units === 'imperial'
    ? Number(
        (['weight', 'lift'].includes(metric)
          ? Number(value) / 2.2046226218
          : metric === 'runTime'
            ? Number(value)
            : Number(value) * 2.54
        ).toFixed(4)
      )
    : Number(value);
}
export const metricLabels = {
  weight: 'Body weight',
  waist: 'Waist',
  chest: 'Chest',
  hips: 'Hips',
  runTime: 'Run time',
  lift: 'Personal lift'
};
export const NAME_REGEX = /^[A-Za-z]+(?:\s+[A-Za-z]+)*$/;
export const NAME_PATTERN = ' *[A-Za-z]+( +[A-Za-z]+)* *';
export const NAME_TITLE = 'Only letters and spaces are allowed (no numbers).';
export function sanitizeName(value) {
  return String(value ?? '').replace(/[^A-Za-z ]/g, '');
}
