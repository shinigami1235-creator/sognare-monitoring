# Sognare Monitoring
- The sheets and their items are `SHEETS` in `js/logic.js`. Never change or reuse an id.
- One file per screen in `js/`. Shared pieces go in `js/ui.js`.
- Only `js/store.js` (and the sync session in `js/sync.js`) touches storage.
- Staff can change a sheet until the supervisor signs it. After that it never changes. `supabase/monitoring.sql` enforces it.
- Text goes on the page through `el()`, never `innerHTML`. Scripts are plain, no modules.
- Cache names start with `monitoring-`. Bump `CACHE_VERSION` in `service-worker.js` on every change.
- Sync uses the Sognare Supabase project (`ms_` tables) and the Log Book's approved devices and roles. Test it on a local database, never with made-up sheets on the live one.
