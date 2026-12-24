"use strict";
// The To sign screen on the supervisor's phone: read each signed sheet, then sign to acknowledge it.

function renderReview() {
  const waiting = data.checks.filter(c => !c.supervisor).sort((a, b) => byNewest(b, a)); // oldest first
  $("review").replaceChildren(el("div", { class: "narrow" },
    el("div", { class: "stack" }, el("h2", {}, waiting.length ? "Sheets to sign" : "No sheets to sign"),
      waiting.map(c => el("article", { class: "card" },
        el("div", {}, el("h3", {}, c.sheetName), el("p", { class: "muted" }, longDay(c.day))),
        itemList(c),
        c.remarks && el("p", { class: "remarks" }, el("b", {}, "Remarks"), c.remarks),
        el("div", { class: "signs" }, signature(c.staff), el("button", { type: "button", class: "primary", onclick: () => acknowledge(c) }, "Sign"))))),
    el("div", { class: "stack" }, el("h2", {}, "Cleaning status"),
      el("div", { class: "card" }, SHEETS.map(s => { const state = sheetStatus(s, data.checks, today()); return el("div", {}, el("b", {}, s.name), el("p", { class: stateClass(s, state) }, state.text)); })))));
}

function acknowledge(check) {
  const list = data.people.filter(p => p.role === "supervisor");
  let person = list.length === 1 ? list[0] : null;
  const note = el("textarea", { id: "sup-note", rows: "2", maxlength: "1000", placeholder: "Optional" });
  const people = el("div", {});
  // Adding a name uses the same dialog, so this one opens again after it with the new name picked.
  const pick = p => {
    person = p;
    people.replaceChildren(peopleChips("supervisor", p, pick));
    if (!$("dialog").open) open();
  };
  const open = () => openDialog({
    title: "Sign to acknowledge", yes: "Sign",
    body: [el("p", {}, `${check.sheetName}, ${shortDay(check.day)}, signed by ${check.staff.name}`), el("div", {}, el("label", {}, "Supervisor"), people), el("div", {}, el("label", { for: "sup-note" }, "Note to staff"), note)],
    submit: async () => {
      if (!person) return "Tap your name.";
      const now = data.checks.find(c => c.id === check.id);
      if (now.staff.at !== check.staff.at || now.supervisor) { refresh(); return "This sheet was changed. Close this and read it again."; }
      await store.acknowledge(now, person, note.value.trim());
      $("dialog").close();
      refresh();
      toast("Signed");
    }
  });
  pick(person);
}
