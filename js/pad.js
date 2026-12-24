"use strict";
// Signature pad, the same one as the Log Book.

function signaturePad(canvas) {
  const ctx = canvas.getContext("2d");
  let drawing = false, hasInk = false, last = null;
  function setup() {
    ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#1d2a5a";
  }
  setup();
  function point(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * canvas.width / r.width, y: (e.clientY - r.top) * canvas.height / r.height };
  }
  canvas.addEventListener("pointerdown", e => {
    e.preventDefault(); canvas.setPointerCapture(e.pointerId);
    drawing = true; last = point(e);
    ctx.beginPath(); ctx.arc(last.x, last.y, 1.4, 0, Math.PI * 2); ctx.fillStyle = ctx.strokeStyle; ctx.fill();
    hasInk = true;
  });
  canvas.addEventListener("pointermove", e => {
    if (!drawing) return;
    e.preventDefault();
    const p = point(e);
    ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    last = p; hasInk = true;
  });
  const end = () => { drawing = false; };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  return {
    clear() { ctx.clearRect(0, 0, canvas.width, canvas.height); hasInk = false; setup(); },
    isEmpty() { return !hasInk; },
    toDataUrl() { return trimmed(canvas); }
  };
}

// Crops the empty space around a signature so it fits neatly in the log and on paper.
function trimmed(canvas) {
  const ctx = canvas.getContext("2d");
  const { width: w, height: h } = canvas;
  const data = ctx.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[(y * w + x) * 4 + 3] > 0) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  if (x1 < x0) return canvas.toDataURL("image/png");
  const m = 6;
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(w - 1, x1 + m); y1 = Math.min(h - 1, y1 + m);
  const out = document.createElement("canvas");
  const sw = x1 - x0 + 1, sh = y1 - y0 + 1;
  const k = Math.min(1, 90 / sh, 300 / sw); // keep stored signatures small
  out.width = Math.max(1, Math.round(sw * k)); out.height = Math.max(1, Math.round(sh * k));
  out.getContext("2d").drawImage(canvas, x0, y0, sw, sh, 0, 0, out.width, out.height);
  return out.toDataURL("image/png");
}
