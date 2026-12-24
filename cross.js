// Lays words out as a crossword. Pure: takes words in order of importance, returns the best of many tries.
(() => {
  const D = [[1, 0], [0, 1]];           // 0 across, 1 down
  function fits(g, w, x, y, d) {        // -> number of crossings, or -1 when it cannot go there
    const [dx, dy] = D[d], at = (a, b) => g.get(a + ',' + b); let cross = 0;
    if (at(x - dx, y - dy) || at(x + dx * w.length, y + dy * w.length)) return -1;
    for (let i = 0; i < w.length; i++) {
      const a = x + dx * i, b = y + dy * i, c = at(a, b);
      if (c) { if (c.l !== w[i] || c.d[d]) return -1; cross++; } else if (at(a + dy, b + dx) || at(a - dy, b - dx)) return -1;
    }
    return cross;
  }
  function put(g, w, x, y, d) { for (let i = 0; i < w.length; i++) { const k = (x + D[d][0] * i) + ',' + (y + D[d][1] * i), c = g.get(k) || { l: w[i], d: [0, 0] }; c.d[d] = 1; g.set(k, c); } }
  function attempt(words, want, cols, rows, rnd) {
    const g = new Map(), out = []; let x0 = 0, y0 = 0, x1 = 0, y1 = 0, crossings = 0, left = words.map((w, i) => ({ w, s: w.length * .5 - i * .25 + rnd() * 5 })).sort((a, b) => b.s - a.s).map(x => x.w);
    const add = (w, x, y, d) => { put(g, w, x, y, d); out.push({ w, x, y, d }); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + D[d][0] * (w.length - 1)); y1 = Math.max(y1, y + D[d][1] * (w.length - 1)); };
    add(left.shift(), 0, 0, 0);
    for (let pass = 0; pass < 2; pass++) for (const w of [...left]) {
      if (out.length >= want) break; let best = null;
      for (const [k, c] of g) for (let i = 0; i < w.length; i++) if (c.l === w[i] && !(c.d[0] && c.d[1])) {
        const d = c.d[0] ? 1 : 0, [cx, cy] = k.split(',').map(Number), x = cx - D[d][0] * i, y = cy - D[d][1] * i;
        const W = Math.max(x1, x + D[d][0] * (w.length - 1)) - Math.min(x0, x) + 1, H = Math.max(y1, y + D[d][1] * (w.length - 1)) - Math.min(y0, y) + 1; if (W > cols || H > rows) continue;
        const n = fits(g, w, x, y, d); if (n < 1) continue; const s = n * 14 - W * H * .12 - Math.abs(W - H) * .4 + rnd() * 3; if (!best || s > best.s) best = { s, x, y, d, n };
      }
      if (best) { add(w, best.x, best.y, best.d); crossings += best.n; left = left.filter(v => v !== w); }
    }
    return { words: out.map(o => ({ ...o, x: o.x - x0, y: o.y - y0 })), cols: x1 - x0 + 1, rows: y1 - y0 + 1, crossings };
  }
  function build(words, want, cols, rows, rnd = Math.random, tries = 60) {
    let best = null; const rank = new Map(words.map((w, i) => [w, words.length - i]));
    for (let t = 0; t < tries; t++) { const p = attempt(words, want, cols, rows, rnd), s = p.words.length * 30 + p.crossings * 9 - p.cols * p.rows * .3 + p.words.reduce((n, o) => n + rank.get(o.w), 0) * .8; if (!best || s > best.s) best = { ...p, s }; }
    // Standard numbering: left to right, top to bottom; across and down starting in one square share a number
    const starts = [...new Set(best.words.map(o => o.y * 100 + o.x))].sort((a, b) => a - b); for (const o of best.words) o.n = starts.indexOf(o.y * 100 + o.x) + 1;
    best.words.sort((a, b) => a.d - b.d || a.n - b.n); delete best.s; return best;
  }
  // A wrong word is a spelling slip when it is mostly right; otherwise it was simply another word
  const slip = (typed, w) => { let bad = 0; for (let i = 0; i < w.length; i++) if (typed[i] !== w[i]) bad++; return bad > 0 && bad <= Math.max(1, Math.floor(w.length * .4)); };
  const api = { build, slip }; if (typeof module !== 'undefined') module.exports = api; else window.Cross = api;
})();
