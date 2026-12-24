// Puts the app in one file with sample sheets, for showing it before it goes live. node tools/build-trial.mjs out.html
// The trial keeps its sheets in that browser only. The Staff tablet and Supervisor's phone buttons switch between the two devices.
import { readFileSync, writeFileSync } from "node:fs";
const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const page = read("index.html");
const names = [...page.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
const scripts = names.map(n => (n === "js/app.js" ? read("tools/trial.js") + "\n" : "") + read(n)).join("\n").replaceAll('"use strict";', "").replaceAll("</script", "<\\/script");
const body = page.slice(page.indexOf("<header>"), page.indexOf('<script src="')).replace("<header>", `<div class="trial" role="group" aria-label="Device"><span>Trial with sample sheets. Show it as:</span><button type="button" data-role="employee">Staff tablet</button><button type="button" data-role="supervisor">Supervisor's phone</button></div>\n<header>`);
writeFileSync(process.argv[2], `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sognare Monitoring trial</title>
<meta name="claude:search" content="A trial of a cleaning checklist app for a chocolate kitchen. Staff tap each item when it's clean, add remarks and sign, then the supervisor signs to acknowledge. Brown and cream tablet layout with large tap tiles. Also called a monitoring sheet, cleaning log or sanitation checklist.">
<style>${read("style.css")}
:root[data-theme] { color-scheme: light; }
.trial { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; padding: 8px 16px; background: #f0dcb4; font-size: 14px; }
.trial button[aria-pressed=true] { background: var(--cocoa-dark); border-color: var(--cocoa-dark); color: #fff; font-weight: 600; }
@media (max-width: 760px) { .trial span { width: 100%; } .trial button { flex: 1; } }
</style>
</head>
<body>
${body}<script>
"use strict";
window.TRIAL = true;
${scripts}
</script>
</body>
</html>
`);
