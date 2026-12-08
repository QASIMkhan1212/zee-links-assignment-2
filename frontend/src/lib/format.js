const DAY_MS = 86400000;

export function parseDate(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDay(iso) {
  const d = parseDate(iso);
  if (!d) return "Unknown date";
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(iso) {
  const d = parseDate(iso);
  if (!d) return "Unknown date";
  return d.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

// Whole calendar days between now and the given timestamp (0 = today).
function daysAgo(iso) {
  const d = parseDate(iso);
  if (!d) return null;
  return Math.round((startOfDay(new Date()) - startOfDay(d)) / DAY_MS);
}

export function relativeDay(iso) {
  const n = daysAgo(iso);
  if (n === null) return "";
  if (n <= 0) return "Today";
  if (n === 1) return "Yesterday";
  if (n < 7) return `${n} days ago`;
  return formatDay(iso);
}

export function isWithinDays(iso, days) {
  const n = daysAgo(iso);
  return n !== null && n < days;
}

export function initialOf(name) {
  return (name || "?").trim().charAt(0).toUpperCase() || "?";
}
