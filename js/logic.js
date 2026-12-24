"use strict";
// Dates, due dates and the list of sheets. No page or storage code here, so node can test it.

// Copied from the paper logbook on Dec 24 2026. To add a sheet, add a line. `every`: "use" (before each production day), "week" or "month".
// Never reuse or change an id: saved sheets point at it. Names can change, since each saved sheet keeps the names it was signed with.
const SHEETS = [
  { id: "before", name: "Cleaning before manufacturing", every: "use", items: [["scraper", "Scraper"], ["spatula", "Spatula"], ["bowl", "Bowl"], ["molds", "Molds"], ["tables", "Tables"]] },
  { id: "weekly", name: "Weekly cleaning", every: "week", items: [["floor", "Floor"], ["tables", "Tables"], ["sink", "Sink"]] },
  { id: "monthly", name: "General cleaning", every: "month", items: [["glass", "Glass window"], ["ceiling", "Ceiling"], ["walls", "Walls"], ["floor", "Floor"], ["tables", "Tables"], ["sink", "Sink"]] }
];
const EVERY = { use: "Before each production day", week: "Every week", month: "Every month" };

const pad2 = n => String(n).padStart(2, "0");
const dayOf = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const dateOf = day => { const [y, m, d] = day.split("-").map(Number); return new Date(y, m - 1, d); };
const shortDay = day => dateOf(day).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const longDay = day => dateOf(day).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const monthName = month => dateOf(month + "-01").toLocaleDateString("en-US", { month: "long", year: "numeric" });

// First day of the week (Monday) or month that `day` is in.
function periodStart(every, day) {
  if (every === "month") return day.slice(0, 8) + "01";
  if (every !== "week") return day;
  const d = dateOf(day);
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return dayOf(d);
}
const missed = check => check.items.filter(i => !i.done);
// { done, text } for a sheet as of `day`.
function sheetStatus(sheet, checks, day) {
  const last = checks.filter(c => c.sheetId === sheet.id && c.day <= day).sort(byNewest)[0];
  const when = { use: "today", week: "this week", month: "this month" }[sheet.every];
  if (last && last.day >= periodStart(sheet.every, day)) {
    const n = missed(last).length;
    return { done: !n, text: `Done ${when}${last.day === day ? "" : `, ${shortDay(last.day)}`}${n ? `, ${n} not done` : ""}` };
  }
  if (sheet.every === "use") return { done: false, text: last ? `Last done ${shortDay(last.day)}` : "Not done yet" }; // not every day is a production day
  return { done: false, text: `Not done ${when}${last ? `. Last done ${shortDay(last.day)}` : ""}` };
}
const byNewest = (a, b) => (a.day + a.staff.at < b.day + b.staff.at ? 1 : -1);
// Column names for a list of saved sheets: today's items first, then any older ones.
function columns(sheet, checks) {
  const cols = new Map(sheet.items);
  for (const c of checks) for (const i of c.items) if (!cols.has(i.id)) cols.set(i.id, i.name);
  return [...cols];
}
if (typeof module !== "undefined") module.exports = { SHEETS, dayOf, periodStart, sheetStatus, columns, missed };
