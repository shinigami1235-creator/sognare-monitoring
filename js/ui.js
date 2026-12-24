"use strict";
// Pieces every screen uses.

const $ = id => document.getElementById(id);

// el("button", { class: "primary", onclick: fn }, "Save"). Text always goes in as text.
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (k === "value" || k === "checked") node[k] = v;
    else node.setAttribute(k, v === true ? "" : v);
  }
  node.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
  return node;
}

function toast(text) {
  $("toast").textContent = text;
  $("toast").classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $("toast").classList.remove("show"), 3200);
}

// Opens the dialog with a form. `submit` returns an error text to keep it open, or nothing to close it.
function openDialog({ title, body, yes, submit, wide, danger, cancel = "Cancel" }) {
  const d = $("dialog"), error = el("p", { class: "error", role: "alert" });
  let saving = false;
  const form = el("form", { novalidate: true, onsubmit: async e => {
    e.preventDefault();
    if (saving) return;
    saving = true;
    try {
      const problem = await submit();
      if (problem) error.textContent = problem; else if (d.contains(form)) d.close();
    } catch (err) { error.textContent = `Not saved: ${err.message}`; }
    saving = false;
  } }, el("h2", {}, title), body, error,
  el("div", { class: "buttons" }, yes && el("button", { type: "submit", class: danger ? "primary danger-fill" : "primary" }, yes), el("button", { type: "button", onclick: () => d.close() }, cancel)));
  d.className = wide ? "wide" : "";
  d.replaceChildren(form);
  if (!d.open) d.showModal();
}

function printArea(...nodes) {
  $("print-area").replaceChildren(...nodes);
  window.print();
}

const clock = at => new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const today = () => dayOf(new Date());
const signature = (s, extra) => el("div", { class: "sig" }, el("img", { src: s.sig, alt: `Signature of ${s.name}` }), el("span", {}, s.name), el("small", {}, `${shortDay(dayOf(new Date(s.at)))}, ${clock(s.at)}`), extra);

const stateClass = (sheet, state) => state.done ? "good" : sheet.every === "use" && !state.text.startsWith("Done") ? "muted" : "warn";

// The ticked and not ticked items of a saved sheet.
const itemList = check => el("ul", { class: "items" }, check.items.map(i => el("li", { class: i.done ? "yes" : "no" }, i.name, !i.done && el("b", {}, "Not done"))));

// A row of names with saved signatures. pick(person) runs on a tap.
function peopleChips(role, chosen, pick) {
  return el("div", { class: "chips" },
    data.people.filter(p => p.role === role).map(p => el("button", { type: "button", "aria-pressed": String(!!chosen && chosen.id === p.id), onclick: () => pick(p) }, el("img", { src: p.sig, alt: "" }), p.name)),
    el("button", { type: "button", class: "add", onclick: () => addPerson(role, pick) }, "Add a name"));
}

function addPerson(role, then) {
  const name = el("input", { id: "person-name", maxlength: "60", autocomplete: "off" });
  const canvas = el("canvas", { width: "640", height: "240", "aria-label": "Signature pad" });
  const pad = signaturePad(canvas);
  openDialog({
    title: role === "staff" ? "Add staff" : "Add supervisor", yes: "Save signature",
    body: [el("label", { for: "person-name" }, "Name"), name, el("div", { class: "row" }, el("label", {}, "Sign inside the box"), el("button", { type: "button", class: "push", onclick: pad.clear }, "Clear")), canvas],
    submit: async () => {
      const n = name.value.trim();
      if (!n) return "Type a name.";
      if (data.people.some(p => p.role === role && p.name.toLowerCase() === n.toLowerCase())) return `${n} is already saved.`;
      if (pad.isEmpty()) return "Sign inside the box.";
      const person = { id: crypto.randomUUID(), name: n, role, sig: pad.toDataUrl() };
      await store.savePerson(person);
      $("dialog").close();
      then(person);
    }
  });
  name.focus();
}
