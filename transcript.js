// Turns a pasted transcript (YouTube panel, .srt, .vtt or plain text) into sentences of a length that can be typed.
const Transcript = (() => {
  const TIME = /^\s*[\[(]?\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d+)?[\])]?\s*(?:(?:\d+\s*(?:hours?|minutes?|seconds?)\s*,?\s*)+)?/i;
  const ABBR = /\b(?:Mr|Mrs|Ms|Dr|Prof|St|vs|etc|e\.g|i\.e|[A-Z])\.$/;
  const START = new Set('and but so because if when while which who where although though however then or that until after before unless since'.split(' '));
  const HANG = new Set("the a an of to in on at for with from by my your his her its our their this these those and or but so because if that is are was were be very i i'm you're we're he's she's it's we they he she you as than not one two three four five six seven eight nine ten hundred some any no every about under over into".split(' '));
  const n = s => s.split(/\s+/).filter(Boolean).length, bare = w => w.toLowerCase().replace(/[^a-z']/g, '');
  function lines(text) {
    const out = [];
    for (let l of text.replace(/\r/g, '').replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, '').split('\n')) {
      if (/-->/.test(l) || /^\s*(WEBVTT|Kind:|Language:|NOTE\b)/.test(l) || /^\s*\d+\s*$/.test(l)) continue;
      l = l.replace(TIME, '').replace(/<[^>]*>/g, '').replace(/\[[^\]]*\]|\([^)]*\)|[♪♫]/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"')
        .replace(/^\s*(?:>>+|-+)\s*/, '').replace(/^\s*(?:Speaker \d+|[A-Z][A-Z .]{1,24}):\s+/, '')
        .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘`´]/g, "'").replace(/["“”«»*_#|]/g, '').replace(/\s*[—–]\s*|\s-+\s/g, ' ').replace(/\.{2,}/g, '.').replace(/…/g, '.');
      l = l.split(/\s+/).filter(w => /[a-z0-9]/i.test(w)).join(' ');
      if (l && /[a-z]/i.test(l) && !/[\u0600-\u06ff]/.test(l)) out.push(l);
    }
    return out;
  }
  // Pieces of 7 to 13 words, cut before a joining word where there is one
  function chop(ws, ends) {
    const out = []; let i = 0;
    while (i < ws.length) {
      let left = ws.length - i, take = left;
      if (left > 14) {
        const max = left < 20 ? Math.ceil(left / 2) + 1 : 13; take = 0;
        for (let k = 6; k <= max && !take; k++) if (/[,;:]$/.test(ws[i + k - 1])) take = k;
        for (let k = 7; k <= max && !take; k++) if (START.has(bare(ws[i + k]))) take = k;
        for (let k = max; k >= 6 && !take; k--) if (ends?.has(i + k) && !HANG.has(bare(ws[i + k - 1]))) take = k;
        if (!take) { take = max; while (take > 6 && HANG.has(bare(ws[i + take - 1]))) take--; }
      }
      out.push(ws.slice(i, i + take).join(' ')); i += take;
    }
    return out;
  }
  // Lists of lines or quotes: each one stays whole. If the page has quotation marks, only what is inside them counts.
  function each(text) {
    text = text.replace(/\r/g, ''); const q = [...text.matchAll(/[“"]([^“”"\n]{2,220})[”"]/g)].map(m => m[1]);
    const seen = new Set();
    return (q.length > 2 ? q : text.split('\n').map(l => l.replace(/^\s*[•·*\-–]+\s*/, ''))).flatMap(l => lines(l)).map(l => l.replace(/[,;:]$/, '')).filter(l => { const k = l.toLowerCase(), c = n(l); if (c < 2 || c > 26 || seen.has(k)) return false; seen.add(k); return true; });
  }
  function split(text, whole) {
    if (whole) return each(text);
    const L = lines(text), all = L.join(' '), total = n(all);
    if (!total) return [];
    let S = [];
    if ((all.match(/[.?!](?=\s|$)/g) || []).length >= total / 45) {
      let cur = '';
      for (const w of all.split(' ')) { cur += (cur ? ' ' : '') + w; if (/[.?!]$/.test(w) && !ABBR.test(cur)) { S.push(cur); cur = ''; } }
      if (cur) S.push(cur);
      const M = [];
      for (const s of S) { const p = M[M.length - 1]; if (p && (n(p) < 4 || n(s) < 3) && n(p) + n(s) <= 14) M[M.length - 1] = p + ' ' + s; else M.push(s); }
      S = M.flatMap(s => chop(s.split(' ')));
    } else {
      const ws = [], ends = new Set();
      for (const l of L) { ws.push(...l.split(' ')); ends.add(ws.length); }
      S = chop(ws, ends);
    }
    const seen = new Set();
    return S.map(s => s.replace(/[,;:]$/, '')).filter(s => { const k = s.toLowerCase(); if (seen.has(k) || n(s) < 2) return false; seen.add(k); return true; });
  }
  return { split };
})();
if (typeof module !== 'undefined') module.exports = Transcript;
