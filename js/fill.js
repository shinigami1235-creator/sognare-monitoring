"use strict";
// The Sheets screen: pick a sheet, tap what's done, add remarks, sign.

let filling = null; // { sheet, old, ticks, remarks, person }

const draftKey = sheet => "draft:" + sheet.id;
const draftOf = async sheet => { const d = await store.get(draftKey(sheet)); return d && d.day === today() ? d : null; };

async function openSheet(sheet, old) {
  const from = old ? { ticks: old.items.filter(i => i.done).map(i => i.id), remarks: old.remarks } : await draftOf(sheet) || { ticks: [], remarks: "" };
  const staff = data.people.filter(p => p.role === "staff");
  filling = { sheet, old, ticks: new Set(from.ticks), remarks: from.remarks, person: old ? staff.find(p => p.name === old.staff.name) : staff.length === 1 ? staff[0] : null };
  refresh();
  scrollTo(0, 0);
}
// Ticks are kept while the cleaning is going on, even if the tablet restarts.
function keepDraft() {
  if (!filling.old) store.set(draftKey(filling.sheet), { day: today(), ticks: [...filling.ticks], remarks: filling.remarks }).catch(e => toast(`Not saved: ${e.message}`));
}

async function renderSheets() {
  if (filling) return renderForm();
  const cards = [];
  for (const s of SHEETS) {
    const state = sheetStatus(s, data.checks, today()), draft = await draftOf(s);
    const started = draft && draft.ticks.length;
    cards.push(el("button", { type: "button", class: "sheet", onclick: () => openSheet(s) },
      el("strong", {}, s.name), el("span", { class: "muted" }, EVERY[s.every]),
      el("span", { class: "state " + stateClass(s, state) }, started ? `${draft.ticks.length} of ${s.items.length} ticked` : state.text),
      el("span", { class: "go" }, started ? "Continue" : "Open")));
  }
  const waiting = data.checks.filter(c => !c.supervisor);
  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
  const notes = data.checks.filter(c => c.supervisor && c.supervisor.note && new Date(c.supervisor.at) > weekAgo);
  if (filling) return; // a sheet was opened while the drafts were loading
  $("sheets").replaceChildren(el("div", { class: "narrow" },
    el("div", { class: "stack" }, el("h2", {}, longDay(today())), cards),
    notes.length > 0 && el("div", { class: "stack" }, el("h2", {}, "Notes from the supervisor"), notes.map(c => el("div", { class: "card" }, el("b", {}, `${c.sheetName}, ${shortDay(c.day)}`), el("p", {}, c.supervisor.note)))),
    waiting.length > 0 && el("div", { class: "stack" }, el("h2", {}, "Waiting for the supervisor"), waiting.map(c => el("div", { class: "card" },
      el("b", {}, `${c.sheetName}, ${shortDay(c.day)}`), itemList(c), c.remarks && el("p", {}, `Remarks: ${c.remarks}`),
      el("div", { class: "signs" }, signature(c.staff), el("button", { type: "button", onclick: () => openSheet(SHEETS.find(s => s.id === c.sheetId) || { id: c.sheetId, name: c.sheetName, items: [] }, c) }, "Change")))))));
}

function renderForm() {
  const f = filling, items = f.old ? f.old.items.map(i => [i.id, i.name]) : f.sheet.items;
  const save = el("button", { type: "button", class: "primary big", onclick: submit });
  const label = () => { const left = items.length - f.ticks.size; save.textContent = left ? `Sign with ${left} not done` : "Sign"; };
  const people = el("div", {});
  const pick = p => { f.person = p; people.replaceChildren(peopleChips("staff", p, pick)); };
  pick(f.person);
  label();
  let saving = false;
  async function submit() {
    if (saving) return;
    if (!f.ticks.size && !f.remarks.trim()) return toast("Tap what's done or write a remark");
    if (!f.person) return toast("Tap your name");
    const now = f.old && data.checks.find(c => c.id === f.old.id);
    if (now && now.supervisor) { filling = null; refresh(); return toast("The supervisor already signed this sheet"); }
    saving = true;
    try {
      await store.saveCheck(f.sheet, f.old, { ticks: f.ticks, remarks: f.remarks.trim(), person: f.person });
      if (!f.old) await store.set(draftKey(f.sheet), null);
      filling = null;
      refresh();
      scrollTo(0, 0);
      toast(`Signed by ${f.person.name}`);
    } catch (e) { toast(`Not saved: ${e.message}`); }
    saving = false;
  }
  $("sheets").replaceChildren(el("div", { class: "narrow" },
    el("button", { type: "button", class: "back", onclick: () => { filling = null; refresh(); } }, "Back"),
    el("div", { class: "stack" },
      el("div", {}, el("h2", {}, f.sheet.name), el("p", { class: "muted" }, longDay(f.old ? f.old.day : today()))),
      el("div", { class: "tiles" }, items.map(([id, name]) => el("button", { type: "button", class: "tile", "aria-pressed": String(f.ticks.has(id)), onclick: e => {
        if (f.ticks.has(id)) f.ticks.delete(id); else f.ticks.add(id);
        e.currentTarget.setAttribute("aria-pressed", String(f.ticks.has(id)));
        label();
        keepDraft();
      } }, name))),
      el("div", {}, el("label", { for: "remarks" }, "Remarks"),
        el("textarea", { id: "remarks", rows: "3", maxlength: "1000", placeholder: "Example: sink drain is slow", value: f.remarks, oninput: e => { f.remarks = e.target.value; keepDraft(); } })),
      el("div", {}, el("label", {}, "Cleaned by"), people)),
    el("div", { class: "save" }, save)));
}
