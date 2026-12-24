"use strict";
// Starts the app and switches screens.

const SCREENS = { review: renderReview, sheets: renderSheets, history: renderHistory, settings: renderSettings };
let tab = "sheets";

function refresh() {
  if (tab === "review" && !canAcknowledge()) return show("sheets");
  const n = data.checks.filter(c => !c.supervisor).length, button = $("tabs").querySelector("[data-tab=review]");
  button.hidden = !canAcknowledge();
  button.replaceChildren("To sign", ...(n ? [el("span", { class: "count" }, String(n))] : []));
  // While a sheet is being filled in, news from other devices waits until it's signed or closed.
  if (tab === "sheets" && filling && $("remarks") && document.activeElement === $("remarks")) return;
  return SCREENS[tab]();
}
function show(next) {
  tab = next;
  for (const name of Object.keys(SCREENS)) $(name).hidden = name !== tab;
  for (const b of $("tabs").children) if (b.dataset.tab === tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  refresh();
}

(async () => {
  for (const b of $("tabs").children) b.addEventListener("click", () => show(b.dataset.tab));
  try { await store.start(); }
  catch (e) { $("sheets").replaceChildren(el("p", { class: "error" }, `This browser can't save sheets: ${e.message}`)); return; }
  Sync.start();
  if (window.TRIAL) return useRole(box.role);
  show(SYNC_ON && Sync.session && canAcknowledge() ? "review" : "sheets"); // the supervisor's phone opens on what needs signing
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !$("dialog").open) refresh(); });
  matchMedia("(max-width: 760px)").addEventListener("change", () => { if (tab === "history") refresh(); });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) navigator.serviceWorker.register("service-worker.js");
})();
