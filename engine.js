// Pure logic: comparing what was typed with the sentence, review schedule, merging progress.
const Engine = (() => {
  const PAIRS = 'color colour,favorite favourite,neighbor neighbour,neighbors neighbours,neighborhood neighbourhood,behavior behaviour,honor honour,labor labour,humor humour,flavor flavour,rumor rumour,harbor harbour,center centre,theater theatre,meter metre,liter litre,traveling travelling,traveled travelled,traveler traveller,canceled cancelled,realize realise,realized realised,apologize apologise,apologized apologised,recognize recognise,recognized recognised,organize organise,organized organised,organization organisation,emphasized emphasised,memorize memorise,criticize criticise,criticized criticised,gray grey,program programme,catalog catalogue,jewelry jewellery,defense defence,license licence,practice practise,tire tyre,pajamas pyjamas,mom mum,airplane aeroplane,skillful skilful,ok okay'.split(',').map(p => p.split(' '));
  const ALT = {};
  for (const [a, b] of PAIRS) { ALT[a] = b; ALT[b] = a; }
  const q = s => s.replace(/[’‘`´]/g, "'");
  // Letters that count, with their positions in the raw word
  function key(raw, strict) {
    raw = q(raw);
    const at = []; let k = '';
    for (let i = 0; i < raw.length; i++) {
      const c = raw[i];
      if (strict || /[\p{L}\p{N}]/u.test(c) || (c === "'" && /[a-z]/i.test(raw[i - 1] || '') && /[a-z]/i.test(raw[i + 1] || ''))) { k += strict ? c : c.toLowerCase(); at.push(i); }
    }
    return { k, at };
  }
  const words = s => s.split(/\s+/).filter(Boolean);
  // Edit path from typed a to target b. free: the word is unfinished, so b's tail costs nothing.
  function path(a, b, free) {
    const n = a.length, m = b.length, D = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      if (!i || !j) { D[i][j] = i + j; continue; }
      let v = Math.min(D[i - 1][j - 1] + (a[i - 1] !== b[j - 1]), D[i - 1][j] + 1, D[i][j - 1] + 1);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, D[i - 2][j - 2] + 1);
      D[i][j] = v;
    }
    let j = free ? 0 : m;
    if (free) for (let x = 0; x <= m; x++) if (D[n][x] < D[n][j] || (D[n][x] === D[n][j] && x > j && x <= n + 1)) j = x;
    const cost = D[n][j], bad = new Set(), kinds = new Set();
    let i = n;
    while (i || j) {
      if (i && j && a[i - 1] === b[j - 1] && D[i][j] === D[i - 1][j - 1]) { i--; j--; }
      else if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] && D[i][j] === D[i - 2][j - 2] + 1) { bad.add(i - 1).add(i - 2); kinds.add('swap'); i -= 2; j -= 2; }
      else if (i && j && D[i][j] === D[i - 1][j - 1] + 1) { bad.add(i - 1); kinds.add('wrong'); i--; j--; }
      else if (i && D[i][j] === D[i - 1][j] + 1) { bad.add(i - 1); kinds.add('extra'); i--; }
      else { if (n) bad.add(Math.min(i, n - 1)); kinds.add('missing'); j--; }
    }
    return { cost, bad: [...bad], kinds: [...kinds] };
  }
  // Compare typed text with the sentence. final: treat the last word as finished.
  function check(text, target, { strict = false, final = false } = {}) {
    const T = words(target).map(r => { const k = key(r, strict).k; return { raw: r, forms: ALT[k] ? [k, ALT[k]] : [k] }; });
    const W = [];
    for (const m of text.matchAll(/\S+/g)) {
      const k = key(m[0], strict);
      if (!k.k) continue;
      W.push({ raw: m[0], start: m.index, end: m.index + m[0].length, ...k, open: !final && m.index + m[0].length === text.length });
    }
    const pair = (w, t) => {
      let best = null;
      for (const f of t.forms) {
        const whole = w.k === f, ok = whole || (w.open && f.startsWith(w.k));
        const p = ok ? { cost: 0, bad: [], kinds: [] } : path(w.k, f, w.open);
        if (!best || p.cost < best.cost || (whole && !best.whole)) best = { ...p, ok, whole };
      }
      const r = best.cost / Math.max(w.k.length, w.open ? 1 : t.forms[0].length);
      best.c = best.ok ? 0 : w.open ? .7 : r > .45 ? 1.2 : .15 + r;
      return best;
    };
    const n = W.length, m = T.length, D = Array.from({ length: n + 1 }, () => Array(m + 1).fill(Infinity)), B = D.map(r => r.map(() => 0)), P = W.map(w => T.map(t => pair(w, t)));
    D[0][0] = 0;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      if (i && j && D[i - 1][j - 1] + P[i - 1][j - 1].c < D[i][j]) { D[i][j] = D[i - 1][j - 1] + P[i - 1][j - 1].c; B[i][j] = 1; }
      if (i && D[i - 1][j] + .95 < D[i][j]) { D[i][j] = D[i - 1][j] + .95; B[i][j] = 2; }
      if (j && D[i][j - 1] + .8 < D[i][j]) { D[i][j] = D[i][j - 1] + .8; B[i][j] = 3; }
    }
    let i = n, j = final ? m : 0;
    if (!final) for (let x = 0; x <= m; x++) if (D[n][x] < D[n][j] - 1e-9) j = x;
    const out = [], state = Array(m).fill('todo');
    let skipped = [];
    for (const w of W) out.push({ start: w.start, end: w.end, raw: w.raw, bad: [], kinds: [], t: -1, issue: 'extra', before: [] });
    while (i || j) {
      const b = B[i][j];
      if (b === 1) {
        const p = P[i - 1][j - 1], o = out[i - 1], w = W[i - 1];
        Object.assign(o, { t: j - 1, bad: p.bad.map(x => w.at[x]), kinds: p.kinds, issue: p.ok ? '' : 'wrong' });
        state[j - 1] = p.whole ? 'ok' : p.ok ? 'part' : 'bad';
        if (skipped.length && i < n) out[i].before = skipped;
        skipped = []; i--; j--;
      } else if (b === 2) { if (skipped.length && i < n) out[i].before = skipped; skipped = []; i--; }
      else { state[j - 1] = 'skip'; skipped.unshift(j - 1); j--; }
    }
    if (skipped.length && n) out[0].before = skipped;
    // a word still being typed is no proof that the one before it was skipped
    const last = W[n - 1];
    if (last && last.open && state[out[n - 1].t] !== 'ok') { for (const x of out[n - 1].before) state[x] = 'todo'; out[n - 1].before = []; }
    return { tokens: out, state, done: state.every(s => s === 'ok') && out.every(o => o.issue !== 'extra') };
  }
  const STEPS = [1, 3, 7, 14];           // days until a sentence comes back
  const MASTER = STEPS.length, WORD_OK = 3;
  function grade(r, clean, today, now) {
    if (!clean) return { b: 0, d: today + STEPS[0], n: (r ? r.n : 0) + 1, t: now };
    if (!r || r.b >= MASTER || r.d > today) return r;
    const b = r.b + 1;
    return { b, d: b >= MASTER ? 0 : today + STEPS[b], n: r.n, t: now };
  }
  const blank = () => ({ seen: {}, rev: {}, words: {}, days: {}, prefs: {} });
  // Merge two copies of the progress; the order never matters, so two computers cannot lose each other's work
  function merge(a, b) {
    const o = blank();
    for (const s of [a, b]) {
      if (!s) continue;
      Object.assign(o.seen, s.seen);
      for (const p of ['rev', 'words', 'prefs']) for (const [k, v] of Object.entries(s[p] || {})) if (!o[p][k] || v.t > o[p][k].t) o[p][k] = v;
      for (const [d, devs] of Object.entries(s.days || {})) for (const [dev, c] of Object.entries(devs)) {
        const x = (o.days[d] ||= {})[dev] ||= { c: 0, g: 0, w: 0, e: 0, h: 0 };
        for (const f in x) x[f] = Math.max(x[f], c[f] || 0);
      }
    }
    return o;
  }
  const same = (a, b) => a === b || (a && b && typeof a === 'object' && typeof b === 'object' && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => same(a[k], b[k])));
  const diff = (loc, rem) => Object.fromEntries(Object.entries(loc).filter(([k, v]) => !same(v, (rem || {})[k])));
  // Which spelling habit is behind a mistake: looks at the first letter that went wrong
  function habit(target, bad) {
    const t = q(target).toLowerCase(), b = q(bad).toLowerCase().replace(/[^a-z']/g, '');
    let m = 0; while (m < t.length && m < b.length && t[m] === b[m]) m++;
    if (!b || t === b || m > t.length) return '';
    const near = t.slice(Math.max(0, m - 1), m + 2), V = /[aeiouy]/;
    if (t[m] === "'" || b[m] === "'") return 'apos';
    if (/ie|ei/.test(near) && (!b[m] || /[ie]/.test(b[m]))) return 'ie';
    if (m && (t[m] === t[m - 1] || b[m] === b[m - 1])) return 'double';
    if (b[m] && b[m + 1] && b[m] === t[m + 1] && b[m + 1] === t[m]) return 'swap';
    if (/^(kn|wr|wh|gn|ps|rh)/.test(t) && m < 2 || /mb$|mn$|bt|gh|lk|st(en|le)|sc[ei]|gu[ae]|kn|wr/.test(t.slice(Math.max(0, m - 1), m + 3)) || /^e($|s$|ly|ment|ful|less)/.test(t.slice(m))) return 'silent';
    if (t.length > 5 && /^.{0,2}(able|ible|ance|ence|ant|ent|tion|sion|cian|ary|ery|ory|ous|or|er|ar)s?$/.test(t.slice(Math.max(0, m - 2))) ) return 'ending';
    if (t[m] && b[m] && V.test(t[m]) && V.test(b[m])) return 'vowel';
    if (/[cskzqgjfvp]/.test(t[m] || '') && /[cskzqgjfvp]/.test(b[m] || '')) return 'sound';
    return 'other';
  }
  const HAS = { apos: /[a-z]'[a-z]/, ie: /ie|ei/, double: /([a-z])\1/, silent: /^(kn|wr|wh|ps|gn)|mb$|mn$|bt|gh|sc[ei]|[a-z]{3}e(ly|ment|ful)$/, ending: /[a-z]{2}(able|ible|ance|ence|tion|sion|ary|ery|ory|ous)s?$/, sound: /c[eiy]|ck|ph|que/, swap: /^[a-z]{8,}$/, vowel: /^[a-z]{8,}$/ };
  const id = s => { let x = 5381; for (const c of s) x = (Math.imul(x, 33) ^ c.charCodeAt(0)) >>> 0; return x.toString(36); };
  return { habit, HAS, check, key, words, grade, merge, blank, diff, id, MASTER, WORD_OK };
})();
if (typeof module !== 'undefined') module.exports = Engine;
