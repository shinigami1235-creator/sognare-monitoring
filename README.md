# Sognare Monitoring

Cleaning sheets for the kitchen, copied from the paper logbook. Staff tap what's done, add remarks and sign. The supervisor reads each sheet on her phone and signs to acknowledge it.

| Sheet | How often | Items |
|---|---|---|
| Cleaning before manufacturing | Before each production day | Scraper, spatula, bowl, molds, tables |
| Weekly cleaning | Every week | Floor, tables, sink |
| General cleaning | Every month | Glass window, ceiling, walls, floor, tables, sink |

## Staff

1. Tap a sheet, then tap each item once it's clean. Ticks stay saved until the end of the day.
2. Write anything the supervisor needs to know in Remarks.
3. Tap your name and press **Sign**. The first time, press **Add a name** and sign inside the box.

A signed sheet can be changed until the supervisor signs it.

## Supervisor

1. Open **To sign** and read the items and remarks.
2. Press **Sign**, add a note to staff if needed and press **Sign** again.

**History** shows a month of one sheet with both signatures. **Print** makes an A4 page of it.

## Sync

Run `supabase/monitoring.sql` in the Sognare Supabase project, then set `SYNC_ON` to true in `js/sync.js`. Each device registers in **Settings** and is approved in the Log Book's Sync box on the supervisor's phone. Press **Make supervisor** there for the phone that signs to acknowledge.
