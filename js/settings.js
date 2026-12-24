"use strict";
// The Settings screen: saved signatures and sync.

async function showSync() {
  const s = await Sync.status();
  $("sync").textContent = s.text;
  $("sync").classList.toggle("ok", s.ok);
  renderSyncPanel(s);
}
// Drawn apart from the rest of Settings, since it changes by itself while someone may be typing.
function renderSyncPanel(status) {
  const panel = $("sync-panel"), typing = $("dev-name");
  if (!panel || !SYNC_ON || (typing && typing.value && !Sync.session)) return;
  const s = Sync.session;
  const name = el("input", { id: "dev-name", maxlength: "40", placeholder: "Kitchen tablet", "aria-label": "Device name" });
  const register = async e => {
    if (!name.value.trim()) return toast("Type a name for this device");
    e.target.disabled = true;
    try { await Sync.register(name.value.trim()); } catch (err) { toast(`Couldn't register: ${err.message}`); }
    e.target.disabled = false;
    showSync();
  };
  const asking = s && Sync.member === false && Sync.known;
  panel.replaceChildren(el("h2", {}, "Sync"), el("p", {}, status.text),
    ...[!s || (Sync.member === false && !Sync.known) ? [el("p", { class: "muted" }, "Register the tablet and the supervisor's phone to see the same sheets on both."), el("div", { class: "row" }, name, el("button", { type: "button", class: "primary", onclick: register }, "Register this device"))]
      : asking ? [el("p", { class: "code" }, s.code || ""), el("p", {}, "On the supervisor's phone, open the Log Book, press Sync, find this code and press Approve. If this is the supervisor's phone, press Make supervisor too."), el("div", {}, el("button", { type: "button", onclick: () => Sync.run() }, "Check again"))]
        : el("div", {}, el("button", { type: "button", onclick: () => Sync.run() }, "Sync now"))].flat());
}

function renderSettings() {
  const group = (role, title) => el("div", { class: "panel" }, el("h2", {}, title),
    data.people.filter(p => p.role === role).map(p => el("div", { class: "row" }, el("div", { class: "sig" }, el("img", { src: p.sig, alt: `Signature of ${p.name}` }), el("span", {}, p.name)),
      el("button", { type: "button", class: "danger push", onclick: () => openDialog({ title: `Remove ${p.name}?`, yes: "Remove", danger: true, body: el("p", {}, "Sheets already signed keep this signature."), submit: async () => { await store.savePerson({ ...p, active: false }); renderSettings(); } }) }, "Remove"))),
    el("div", {}, el("button", { type: "button", onclick: () => addPerson(role, renderSettings) }, "Add a name")));
  $("settings").replaceChildren(el("div", { class: "narrow" }, group("staff", "Staff signatures"), canAcknowledge() && group("supervisor", "Supervisor signatures"),
    el("div", { class: "panel", id: "sync-panel", hidden: !SYNC_ON })));
  showSync();
}
