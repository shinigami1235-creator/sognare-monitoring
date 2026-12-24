// Used only in the one-file trial: sample sheets, and storage that works inside a preview page.
const KEEP = "sognare-monitoring-trial";
const box = { checks: {}, people: {}, settings: {}, role: "employee" };
const keepBox = () => { try { localStorage.setItem(KEEP, JSON.stringify(box)); } catch { /* the preview may block storage: the trial still works until it's closed */ } };
Object.assign(store, {
  get: async key => box.settings[key],
  set: async (key, value) => { box.settings[key] = value; keepBox(); },
  allRaw: async name => Object.values(box[name]),
  putRaw: async (name, list) => { for (const r of list) box[name][r.id] = r; keepBox(); },
  open: async () => {
    try { Object.assign(box, JSON.parse(localStorage.getItem(KEEP))); } catch { /* nothing kept yet */ }
    if (!Object.keys(box.people).length) await addSamples();
  }
});
Sync.status = async () => ({ ok: true, text: "Trial" });

function scribble(points) {
  const c = el("canvas", { width: "200", height: "80" }), g = c.getContext("2d");
  g.lineWidth = 3; g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#1d2a5a";
  g.beginPath(); g.moveTo(points[0], points[1]);
  for (let i = 2; i + 3 < points.length; i += 4) g.quadraticCurveTo(points[i], points[i + 1], points[i + 2], points[i + 3]);
  g.stroke();
  return trimmed(c);
}
async function addSamples() {
  const people = [
    { id: "s1", name: "Staff 1", role: "staff", sig: scribble([20, 70, 25, 20, 40, 12, 80, 5, 60, 36, 45, 44, 30, 44, 60, 40, 80, 68, 100, 75, 110, 50, 125, 30, 130, 55, 150, 60, 180, 45]) },
    { id: "s2", name: "Staff 2", role: "staff", sig: scribble([15, 50, 30, 5, 50, 20, 60, 45, 35, 65, 25, 50, 60, 40, 80, 35, 90, 60, 105, 60, 110, 35, 125, 40, 130, 62, 160, 65, 185, 30]) },
    { id: "v1", name: "Supervisor", role: "supervisor", sig: scribble([25, 60, 40, 0, 60, 15, 70, 35, 30, 40, 20, 65, 60, 72, 90, 70, 95, 40, 110, 30, 115, 60, 130, 70, 140, 40, 160, 20, 185, 50]) }
  ].map(p => ({ ...p, active: true, updatedAt: "" }));
  await store.putRaw("people", people);
  const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(8, 5 + n, 0, 0); return d; };
  const stamp = (p, d) => ({ name: p.name, sig: p.sig, at: d.toISOString() });
  const make = (sheet, n, who, signed, notDone = [], remarks = "", note = "") => {
    const later = new Date(ago(n)); later.setHours(17, 20);
    return { id: `${sheet}-${n}`, sheetId: sheet, sheetName: SHEETS.find(s => s.id === sheet).name, day: dayOf(ago(n)), remarks, updatedAt: "",
      items: SHEETS.find(s => s.id === sheet).items.map(([id, name]) => ({ id, name, done: !notDone.includes(id) })),
      staff: stamp(people[who], ago(n)), supervisor: signed ? { ...stamp(people[2], later), note } : null };
  };
  await store.putRaw("checks", [
    make("before", 1, 0, false, ["molds"], "2 molds are cracked. We need replacements."), make("weekly", 2, 1, false),
    make("before", 2, 0, true), make("before", 3, 1, true, [], "Running low on dish soap.", "Bought 2 bottles."), make("before", 5, 0, true), make("before", 6, 0, true),
    make("weekly", 9, 0, true), make("weekly", 16, 0, true), make("monthly", 28, 1, true)
  ]);
}
function useRole(role) {
  box.role = role;
  keepBox();
  filling = null;
  for (const b of document.querySelectorAll("[data-role]")) b.setAttribute("aria-pressed", String(b.dataset.role === role));
  show(role === "supervisor" ? "review" : "sheets");
}
for (const b of document.querySelectorAll("[data-role]")) b.addEventListener("click", () => useRole(b.dataset.role));
