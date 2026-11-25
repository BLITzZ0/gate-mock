/* Tiny dependency-free SVG charts. */
window.GPC = (function () {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function line(pts, o) {
    o = Object.assign({ w: 640, h: 220, max: 100, ref: null, refLabel: '' }, o || {});
    if (!pts.length) return '<p class="mute">No data yet.</p>';
    const L = 38, R = 12, T = 12, B = 28, W = o.w - L - R, H = o.h - T - B;
    const xs = i => L + (pts.length === 1 ? W / 2 : i * W / (pts.length - 1)), ys = v => T + H - Math.max(0, Math.min(o.max, v)) / o.max * H;
    let s = `<svg viewBox="0 0 ${o.w} ${o.h}" style="width:100%;max-width:${o.w}px">`;
    for (let g = 0; g <= 4; g++) { const v = o.max * g / 4, y = ys(v); s += `<line x1="${L}" x2="${o.w - R}" y1="${y}" y2="${y}" stroke="#e1e6ef"/><text x="${L - 5}" y="${y + 4}" font-size="10" text-anchor="end" fill="#667085">${Math.round(v)}</text>`; }
    if (o.ref != null) { const y = ys(o.ref); s += `<line x1="${L}" x2="${o.w - R}" y1="${y}" y2="${y}" stroke="#c0392b" stroke-dasharray="5 4"/><text x="${o.w - R}" y="${y - 4}" font-size="10" text-anchor="end" fill="#c0392b">${esc(o.refLabel)}</text>`; }
    s += `<polyline fill="none" stroke="#1f5fbf" stroke-width="2.5" points="${pts.map((p, i) => xs(i) + ',' + ys(p.y)).join(' ')}"/>`;
    pts.forEach((p, i) => { s += `<circle cx="${xs(i)}" cy="${ys(p.y)}" r="4" fill="#1f5fbf"><title>${esc(p.x)}: ${p.y}</title></circle>`; if (pts.length <= 14 || i % Math.ceil(pts.length / 14) === 0) s += `<text x="${xs(i)}" y="${o.h - 8}" font-size="10" text-anchor="middle" fill="#667085">${esc(p.x)}</text>`; });
    return s + '</svg>';
  }
  // items: [{v, color, title}]; ref = reference value drawn as dashed line
  function bars(items, o) {
    o = Object.assign({ w: 700, h: 150, ref: null, refLabel: '' }, o || {});
    if (!items.length) return '';
    const L = 30, B = 18, T = 8, H = o.h - B - T, W = o.w - L - 6, max = Math.max(1, ...items.map(i => i.v), o.ref || 0) * 1.1, bw = W / items.length;
    let s = `<svg viewBox="0 0 ${o.w} ${o.h}" style="width:100%;max-width:${o.w}px"><line x1="${L}" x2="${o.w}" y1="${T + H}" y2="${T + H}" stroke="#aab4c8"/>`;
    items.forEach((it, i) => { const h = it.v / max * H; s += `<rect x="${L + i * bw + 1}" y="${T + H - h}" width="${Math.max(1, bw - 2)}" height="${h}" fill="${it.color}"><title>${esc(it.title || '')}</title></rect>`; if (items.length <= 40 || i % 5 === 4) s += `<text x="${L + i * bw + bw / 2}" y="${o.h - 4}" font-size="9" text-anchor="middle" fill="#667085">${i + 1}</text>`; });
    if (o.ref != null) { const y = T + H - o.ref / max * H; s += `<line x1="${L}" x2="${o.w}" y1="${y}" y2="${y}" stroke="#c0392b" stroke-dasharray="5 4"/><text x="${L + 2}" y="${y - 3}" font-size="9" fill="#c0392b">${esc(o.refLabel)}</text>`; }
    return s + '</svg>';
  }
  const stack = (c, w, u) => { const t = c + w + u || 1; return `<div class="bar" title="${c} correct, ${w} wrong, ${u} unattempted"><i class="c" style="width:${c / t * 100}%"></i><i class="w" style="width:${w / t * 100}%"></i><i class="u" style="width:${u / t * 100}%"></i></div>`; };
  return { line, bars, stack, esc };
})();
