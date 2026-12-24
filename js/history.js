"use strict";
// The History screen: one sheet for one month, laid out like the paper logbook.

const shown = { sheet: SHEETS[0].id, month: "" };

function renderHistory() {
  const months = [...new Set([today().slice(0, 7), ...data.checks.map(c => c.day.slice(0, 7))])].sort().reverse();
  if (!months.includes(shown.month)) shown.month = months[0];
  const sheet = SHEETS.find(s => s.id === shown.sheet);
  const list = data.checks.filter(c => c.sheetId === sheet.id && c.day.startsWith(shown.month)).reverse();
  const choose = (key, label, options) => el("select", { "aria-label": label, onchange: e => { shown[key] = e.target.value; renderHistory(); } }, options.map(([v, t]) => el("option", { value: v, selected: v === shown[key] }, t)));
  $("history").replaceChildren(
    el("div", { class: "bar" }, el("div", {}, choose("sheet", "Sheet", SHEETS.map(s => [s.id, s.name]))), el("div", {}, choose("month", "Month", months.map(m => [m, monthName(m)]))),
      !window.TRIAL && el("button", { type: "button", disabled: !list.length, onclick: () => printArea(el("h1", {}, `Sognare: ${sheet.name}, ${monthName(shown.month)}`), logTable(sheet, list)) }, "Print")),
    !list.length ? el("p", { class: "card" }, `No sheets signed in ${monthName(shown.month)}.`)
      : matchMedia("(max-width: 760px)").matches ? el("div", { class: "stack" }, [...list].reverse().map(logCard)) : el("div", { class: "scroll" }, logTable(sheet, list)));
}
// On a phone each sheet is a card, newest first.
const logCard = c => el("article", { class: "card" }, el("h3", {}, longDay(c.day)), itemList(c), c.remarks && el("p", { class: "remarks" }, el("b", {}, "Remarks"), c.remarks),
  el("div", { class: "signs" }, signature(c.staff), c.supervisor ? signature(c.supervisor) : el("span", { class: "muted" }, "Supervisor hasn't signed yet")), c.supervisor && c.supervisor.note && el("p", {}, `Note from the supervisor: ${c.supervisor.note}`));

function logTable(sheet, list) {
  const cols = columns(sheet, list), td = (props, ...c) => el("td", props, ...c);
  return el("table", { class: "log" },
    el("thead", {}, el("tr", {}, ["Date", ...cols.map(c => c[1]), "Remarks", "Staff", "Supervisor"].map(h => el("th", { scope: "col" }, h)))),
    el("tbody", {}, list.map(c => el("tr", {},
      td({}, el("b", {}, shortDay(c.day))),
      cols.map(([id]) => { const i = c.items.find(x => x.id === id); return td({}, i ? el("span", { class: i.done ? "tick" : "tick no" }, i.done ? "Done" : "Not done") : ""); }),
      td({ class: "rem" }, el("span", {}, c.remarks)),
      td({}, signature(c.staff)),
      td({}, c.supervisor ? signature(c.supervisor, c.supervisor.note && el("small", {}, `Note: ${c.supervisor.note}`)) : el("span", { class: "muted" }, "Not signed yet"))))));
}
