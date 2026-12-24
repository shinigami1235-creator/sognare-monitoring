const test = require("node:test"), assert = require("node:assert");
const { SHEETS, periodStart, sheetStatus, columns } = require("../js/logic.js");
const sheet = id => SHEETS.find(s => s.id === id);
const check = (id, day, notDone = []) => ({ sheetId: id, day, staff: { at: day + "T08:00:00Z" }, items: sheet(id).items.map(([i, name]) => ({ id: i, name, done: !notDone.includes(i) })) });

test("a week starts on Monday and a month on the 1st", () => {
  assert.equal(periodStart("week", "2026-12-24"), "2026-12-21");
  assert.equal(periodStart("week", "2026-12-21"), "2026-12-21");
  assert.equal(periodStart("week", "2027-01-03"), "2026-12-28");
  assert.equal(periodStart("month", "2026-12-24"), "2026-12-01");
});
test("status says when a sheet was last done", () => {
  const s = (id, list) => sheetStatus(sheet(id), list, "2026-12-24");
  assert.deepEqual(s("weekly", [check("weekly", "2026-12-22")]), { done: true, text: "Done this week, Dec 22" });
  assert.deepEqual(s("weekly", [check("weekly", "2026-12-20")]), { done: false, text: "Not done this week. Last done Dec 20" });
  assert.deepEqual(s("before", [check("before", "2026-12-24", ["bowl"])]), { done: false, text: "Done today, 1 not done" });
  assert.deepEqual(s("before", [check("before", "2026-12-22")]), { done: false, text: "Last done Dec 22" });
  assert.deepEqual(s("monthly", []), { done: false, text: "Not done this month" });
});
test("ids are unique, and columns keep items that were since removed", () => {
  assert.equal(new Set(SHEETS.map(s => s.id)).size, SHEETS.length);
  for (const s of SHEETS) assert.equal(new Set(s.items.map(i => i[0])).size, s.items.length);
  const old = check("weekly", "2026-12-22"); old.items.push({ id: "fan", name: "Fan", done: true });
  assert.deepEqual(columns(sheet("weekly"), [old]).map(c => c[1]), ["Floor", "Tables", "Sink", "Fan"]);
});
