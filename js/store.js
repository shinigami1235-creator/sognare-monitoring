"use strict";
// Everything saved on this device goes through here (IndexedDB). Screens read the lists in `data` and change them through `store`.

const data = { checks: [], people: [] };

const store = {
  db: null,
  open() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open("sognare-monitoring", 1);
      req.onupgradeneeded = () => {
        for (const name of ["checks", "people"]) req.result.createObjectStore(name, { keyPath: "id" });
        req.result.createObjectStore("settings");
      };
      req.onsuccess = () => { store.db = req.result; resolve(); };
      req.onerror = () => reject(req.error);
    });
  },
  tx(names, mode, fn) {
    return new Promise((resolve, reject) => {
      const t = store.db.transaction(names, mode);
      const out = fn(t);
      t.oncomplete = () => resolve(out && out.result);
      t.onerror = t.onabort = () => reject(t.error || new Error("Not saved"));
    });
  },
  get: key => store.tx("settings", "readonly", t => t.objectStore("settings").get(key)),
  set: (key, value) => store.tx("settings", "readwrite", t => { t.objectStore("settings").put(value, key); }),
  allRaw: name => store.tx(name, "readonly", t => t.objectStore(name).getAll()),
  putRaw: (name, list) => store.tx(name, "readwrite", t => { for (const r of list) t.objectStore(name).put(r); }),

  async load() {
    data.checks = (await store.allRaw("checks")).sort(byNewest);
    data.people = (await store.allRaw("people")).filter(p => p.active).sort((a, b) => a.name.localeCompare(b.name));
  },
  async start() { await store.open(); await store.load(); },
  async save(name, record) {
    await store.putRaw(name, [{ ...record, updatedAt: new Date().toISOString(), dirty: true }]);
    await store.load();
    Sync.soon();
  },

  // A signature is copied into the sheet, so changing or removing the person later leaves signed sheets as they were.
  sign: person => ({ name: person.name, sig: person.sig, at: new Date().toISOString() }),
  saveCheck(sheet, old, { ticks, remarks, person }) {
    const items = old ? old.items.map(i => ({ ...i, done: ticks.has(i.id) })) : sheet.items.map(([id, name]) => ({ id, name, done: ticks.has(id) }));
    return store.save("checks", { ...(old || { id: crypto.randomUUID(), sheetId: sheet.id, sheetName: sheet.name, day: dayOf(new Date()) }), items, remarks, staff: store.sign(person), supervisor: null });
  },
  acknowledge: (check, person, note) => store.save("checks", { ...check, supervisor: { ...store.sign(person), note } }),
  savePerson: person => store.save("people", { id: crypto.randomUUID(), active: true, ...person })
};
