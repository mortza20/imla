// Word games, used by both the website and the phone app. The host passes in the words, speech, and what counts as a mistake.
window.Games = function (root, X) {
  const el = (t, c, s) => { const x = document.createElement(t); if (c) x.className = c; if (s != null) x.textContent = s; return x; };
  const btn = (t, fn, c) => { const b = el('button', c, t); b.type = 'button'; b.onclick = fn; return b; };
  const G = X.gloss, LS = X.LS, now = () => performance.now(), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, shuffle = l => l.map(w => [w, Math.random()]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  const NAMES = { cross: 'متقاطعة', bomb: 'متقاطعة بالقنابل', scratch: 'سكراتش', rain: 'مطر الكلمات' };
  const opt = Object.assign({ k: 'cross', src: 'mix', cross: '8', bomb: '4', scratch: '6', rain: '1', hearts: '3' }, LS.get('games', {})), keep = () => LS.set('games', opt);
  const SIZE = { cross: ['الحجم', [['8', 'صغيرة'], ['15', 'كبيرة']]], bomb: ['القنابل', [['8', '8، سهلة'], ['4', '4، وسط'], ['2', '2، صعبة']]], scratch: ['الشبكة', [['6', '6 كلمات'], ['10', '10 كلمات'], ['15', '15 كلمة'], ['21', '21 كلمة']]], rain: ['السرعة', [['0', 'هادئة'], ['1', 'وسط'], ['2', 'سريعة']]] };
  let game = null, sureT = 0;

  // ---- choosing words: his own mistakes first, then harder spellings, never two of one family or one meaning
  const stem = w => w.slice(0, Math.max(4, Math.ceil(w.length * .6)));
  function choose(n, share = .8, old = new Set(), max = 10) {
    const L = X.words(), used = new Set(), out = [], ok = w => L.has(w) && w.length <= max;
    const take = (list, to) => { for (const w of list) { if (out.length >= to) break; const s = stem(w); if (used.has(s) || used.has(G[w])) continue; used.add(s); used.add(G[w]); out.push(w); } };
    if (opt.src === 'mix') take(shuffle(X.hard().filter(ok)), Math.round(n * share)); if (opt.src === 'fav') take(shuffle(X.favs().filter(ok)), n);
    const lvl = +opt.src || 0, rest = shuffle([...L.keys()].filter(w => ok(w) && !old.has(w) && (!lvl || L.get(w).l === lvl))).slice(0, 400).sort((a, b) => X.tricky(b) + b.length / 9 - X.tricky(a) - a.length / 9);
    take(shuffle(rest.slice(0, 170)), n); return out;
  }

  // ---- frame
  root.classList.add('gm'); const bar = el('div', 'gbar'), tabs = el('div', 'seg gtabs'), body = el('div', 'gbody'); if (X.tabs) root.append(tabs); root.append(bar, body);
  const pickBox = (label, list, val, fn) => { const l = el('label', '', label + ' '), s = el('select'); for (const [v, t] of list) s.append(new Option(t, v)); s.value = val; s.onchange = () => fn(s.value); l.append(s); return l; };
  const fresh = el('button', '', 'لعبة جديدة');
  const calmDown = () => { clearTimeout(sureT); sureT = 0; fresh.textContent = 'لعبة جديدة'; fresh.classList.remove('sure'); };
  fresh.onclick = () => { if (game.live() && !sureT) { fresh.textContent = 'أكيد؟ دوس مرة ثانية'; fresh.classList.add('sure'); sureT = setTimeout(calmDown, 5000); return; } calmDown(); game.fresh(); };
  function show(k) {
    game?.stop?.(); calmDown(); opt.k = k; keep(); root.dataset.g = k; X.theme?.(k); if (X.tabs) tabs.replaceChildren(...Object.entries(NAMES).map(([g, t]) => { const b = btn(t, () => g !== opt.k && show(g)); b.setAttribute('aria-pressed', g === k); return b; }));
    const again = () => { keep(); if (game.option) game.option(); else if (!game.live()) game.fresh(); else game.say?.('الاختيار ينطبق من تبدي لعبة جديدة.'); };
    bar.replaceChildren(pickBox('الكلمات', [['mix', 'أخطائي وكلمات جديدة'], ['fav', 'المفضلة'], ['1', 'B1'], ['2', 'B2'], ['3', 'C1']], opt.src, v => { opt.src = v; again(); }), pickBox(SIZE[k][0], SIZE[k][1], opt[k], v => { opt[k] = v; again(); }), ...(k === 'rain' ? [pickBox('القلوب', [['8', '8، سهلة'], ['5', '5، وسط'], ['3', '3، صعبة']], opt.hearts, v => { opt.hearts = v; again(); })] : []), fresh);
    body.replaceChildren(); game = ({ cross: crossword, bomb: crossword, scratch, rain })[k](k); X.keys?.();
  }

  // ---- crossword, plain and with bombs
  function crossword(kind) {
    const bombs = kind === 'bomb', store = bombs ? 'crossb' : 'cross'; let cw, word = 0, spot = 0, moved = false; const sq = new Map();
    const wrap = el('div', 'cwrap'), main = el('div'), clue = el('div', 'cq'), img = el('img', 'cp'), txt = el('div'), cd = el('p', 'cd'), cm = el('p', 'cm'), cx = el('p', 'cx en'), ca = el('p', 'soft'), end = el('div', 'ce'), endT = el('p', 'cm'), lives = el('div', 'lives'), cb = el('div', 'cb'), cn = el('p', 'cn'), acts = el('div', 'gacts'), lists = el('div', 'clues'), cl = [el('div'), el('div')];
    img.alt = ''; cn.setAttribute('role', 'status'); txt.append(cd, cm, cx, ca); clue.append(img, txt); end.append(endT, el('p', 'soft', 'دوس على أي كلمة بالقائمة حتى تفتح بطاقتها.')); cx.lang = 'en';
    ['أفقي', 'عمودي'].forEach((t, d) => { const s = el('section'); s.append(el('h3', '', t), cl[d]); lists.append(s); });
    const ci = X.kb ? null : typeBox('حرف'); main.append(clue, end); if (bombs) main.append(lives); main.append(cb, cn, acts); wrap.append(main, lists); body.append(wrap);
    const focus = () => ci?.focus({ preventScroll: true }), keepIt = () => LS.set(store, cw), path = o => Array.from(o.w, (_, i) => (o.x + (o.d ? 0 : i)) + ',' + (o.y + (o.d ? i : 0))), typed = o => path(o).map(k => cw.t[k] || ' ').join(''), say = (t, c = '') => { cn.textContent = t; cn.className = 'cn ' + c; };
    const back = fn => () => { fn(); if (!cw.over) focus(); }, alive = () => Object.keys(cw.b || {}).filter(k => cw.b[k] === 1), done = () => cw.words.every(x => typed(x) === x.w), held = k => bombs && cw.words.some((o, i) => cw.lock[i] && path(o).includes(k));
    acts.append(btn(bombs ? 'ثبّت الكلمة' : 'تحقّق', back(submit), X.go), btn('اسمعها', back(() => X.speak(cw.words[word].w, .85))), btn('ببطء', back(() => X.speak(cw.words[word].w, .5))), ...(bombs ? [btn('اكشف الكلمة بقنبلة', back(() => reveal(true)))] : [btn('اكشف حرف', back(() => reveal(false))), btn('اكشف الكلمة', back(() => reveal(true)))]));
    function make() {
      const want = bombs ? 10 : +opt.cross, big = want > 10, p = Cross.build(choose(want * 2 + 6, want * .8 / (want * 2 + 6), new Set(cw ? cw.words.map(o => o.w) : [])), want, big ? 15 : 11, big ? 14 : bombs ? 11 : 10), L = X.words();
      for (const o of p.words) o.id = L.get(o.w).ids.map(X.sentence).sort((a, b) => a.en.length - b.en.length)[0].id;
      cw = { words: p.words, cols: p.cols, rows: p.rows, t: {}, by: {}, given: {}, miss: {}, red: {}, over: 0 };
      if (bombs) { cw.b = {}; cw.lock = {}; cw.n = +opt.bomb; const turns = shuffle(cw.words.map((_, i) => i)); for (let i = 0, t = 0; i < cw.n && t < 400; t++) { const o = cw.words[turns[t % turns.length]], k = path(o)[Math.floor(Math.random() * o.w.length)], [x, y] = k.split(',').map(Number), close = Object.keys(cw.b).some(q => { const [a, b] = q.split(','); return Math.max(Math.abs(a - x), Math.abs(b - y)) < (t < 200 ? 2 : 1); }); if (!close) { cw.b[k] = 1; i++; } } }
      select(0); keepIt(); board(); if (bombs) say('اكتب الكلمة ودوس "ثبّت الكلمة". إذا غلط، تنفجر قنبلة وتمسح الحروف اللي يمها.');
    }
    function select(w, s) { word = w; const p = path(cw.words[w]); spot = s ?? Math.max(0, p.findIndex(k => !cw.t[k])); }
    function board() {
      cb.style.setProperty('--c', cw.cols); cb.style.setProperty('--r', cw.rows); sq.clear(); const cells = new Map();
      cw.words.forEach((o, i) => path(o).forEach((k, j) => { const c = cells.get(k) || { w: [] }; c.w.push([i, j]); if (!j) c.n = o.n; cells.set(k, c); }));
      const kids = [...cells].map(([k, c]) => { const [x, y] = k.split(','), b = el('div', 'sq'), l = el('b'); b.style.gridColumn = +x + 1; b.style.gridRow = +y + 1; b.style.setProperty('--i', +x + +y); if (c.n) b.append(el('sup', '', c.n)); if (cw.b?.[k]) b.append(el('u', 'bm')); b.append(l); sq.set(k, { b, l, w: c.w });
        b.onclick = () => { const here = c.w.findIndex(x => x[0] === word && x[1] === spot), n = here >= 0 ? c.w[(here + 1) % c.w.length] : c.w.find(x => x[0] === word) || c.w[0]; select(n[0], n[1]); draw(); focus(); }; return b; });
      cb.replaceChildren(...(ci ? [ci] : []), ...kids); cl.forEach((box, d) => box.replaceChildren(...cw.words.map((o, i) => [o, i]).filter(x => x[0].d === d).map(([o, i]) => { const b = btn('', () => { if (cw.over) return X.card(o.w); moved = true; select(i); draw(); X.speak(o.w, .8); focus(); }); b.dataset.i = i; b.append(el('b', '', o.n), el('span', '', G[o.w]), el('small', '', o.w.length + (o.w.length < 11 ? ' حروف' : ' حرف'))); return b; }))); say(''); draw();
    }
    function draw() {
      const o = cw.words[word], p = path(o), at = p[spot]; for (const [k, c] of sq) { c.l.textContent = cw.t[k] || ''; c.b.className = 'sq' + (p.includes(k) && !cw.over ? ' in' : '') + (k === at && !cw.over ? ' at' : '') + (cw.red[k] ? ' red' : '') + (cw.given[k] ? ' giv' : '') + (held(k) ? ' held' : '') + (cw.b?.[k] === 1 ? ' live' : cw.b?.[k] ? ' burnt' : '') + (cw.over === 1 ? ' won' : ''); }
      const c = sq.get(at).b; if (ci) { ci.style.gridColumn = c.style.gridColumn; ci.style.gridRow = c.style.gridRow; ci.hidden = !!cw.over; }
      for (const box of cl) for (const b of box.children) { const w = cw.words[b.dataset.i]; b.setAttribute('aria-current', !cw.over && +b.dataset.i === word); b.classList.toggle('full', bombs ? !!cw.lock[b.dataset.i] : !typed(w).includes(' ')); if (cw.over) b.children[1].textContent = w.w + '، ' + G[w.w]; }
      if (moved) { moved = false; const r = c.getBoundingClientRect(), v = X.view?.() || { top: 90, bottom: innerHeight - 20 }; if (r.top < v.top || r.bottom > v.bottom) cb.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      if (bombs) { const n = alive().length; lives.replaceChildren(...Array.from({ length: cw.n }, (_, i) => el('u', 'bm' + (i < n ? '' : ' off'))), el('span', '', n ? 'باقي ' + n + ' من ' + cw.n : 'انفجرن كلهن')); }
      clue.hidden = !!cw.over; end.hidden = !cw.over; acts.hidden = !!cw.over; X.keys?.(); if (cw.over) return;
      cd.textContent = o.n + ' ' + (o.d ? 'عمودي ↓' : 'أفقي →') + '، ' + o.w.length + (o.w.length < 11 ? ' حروف' : ' حرف'); cm.textContent = G[o.w]; const s = X.sentence(o.id), i = Pics.symbol(o.w), url = i && !i.label ? i.src : '';
      cx.replaceChildren(...(s ? s.en.split(/(\s+)/).map(w => Engine.key(w).k === o.w ? el('i', '', w.replace(/[A-Za-z]/g, '_')) : w) : [])); ca.textContent = s ? s.ar : ''; img.hidden = !url || url === img.dataset.bad; if (url && img.src !== url) { img.onerror = () => { img.dataset.bad = url; img.hidden = true; }; img.src = url; }
    }
    function letter(ch) {
      const o = cw.words[word], p = path(o), k = p[spot]; moved = true; say(''); if (!cw.given[k] && !held(k)) { cw.t[k] = ch; cw.by[k] = word; delete cw.red[k]; }
      if (spot < p.length - 1) spot++; else if (!bombs) { const n = cw.words.findIndex((x, i) => i > word && typed(x).includes(' ')); if (n >= 0 && !typed(o).includes(' ')) select(n); }
      if (done()) return won(); keepIt(); draw();
    }
    function erase() { const p = path(cw.words[word]), free = k => !cw.given[k] && !held(k); if ((!cw.t[p[spot]] || !free(p[spot])) && spot) spot--; const k = p[spot]; if (free(k)) { delete cw.t[k]; delete cw.by[k]; delete cw.red[k]; } keepIt(); draw(); }
    // A finished wrong word: a slip in its spelling is a mistake, another word altogether is only a wrong guess
    function judge(o, i, got, wrong) { if (!wrong.some(k => cw.by[k] === i)) return 0; if (!Cross.slip(got, o.w)) return 2; if (!cw.miss[o.w]) { cw.miss[o.w] = 1; X.miss(o.w, got); } return 1; }
    function submit() { if (!cw.over) bombs ? lock() : mark(); }
    function mark() {
      let slips = 0, other = 0, any = false; cw.red = {};
      cw.words.forEach((o, i) => { const got = typed(o), wrong = path(o).filter((k, j) => cw.t[k] && cw.t[k] !== o.w[j]); if (got.trim()) any = true; for (const k of wrong) cw.red[k] = 1; if (!wrong.length || got.includes(' ')) return; const j = judge(o, i, got, wrong); if (j === 1) slips++; if (j === 2) other++; });
      keepIt(); draw(); if (!any) return say('اكتب كلمة وحدة على الأقل أول.', 'no'); const empty = cw.words.filter(o => typed(o).includes(' ')).length, red = Object.keys(cw.red).length;
      say(red ? (slips ? 'الأحمر غلط، والكلمات اللي إملاؤها غلط راحت لأخطائك.' : other ? 'الأحمر غلط، يمكن المقصود كلمة ثانية. اسمعها.' : 'الحروف الحمراء غلط.') : 'كلشي كتبته صح.' + (empty ? ' باقي ' + (empty === 1 ? 'كلمة وحدة.' : empty === 2 ? 'كلمتين.' : empty + ' كلمات.') : ''), red ? 'no' : 'ok');
    }
    function lock() {
      const o = cw.words[word], got = typed(o), p = path(o); if (got.includes(' ')) return say('كمّل الكلمة أول.', 'no'); cw.red = {};
      if (got === o.w) { cw.lock[word] = 1; say('صح، انقفلت الكلمة.', 'ok'); const n = cw.words.findIndex((_, i) => !cw.lock[i]); if (n >= 0) select(cw.words.findIndex((_, i) => i > word && !cw.lock[i]) >= 0 ? cw.words.findIndex((_, i) => i > word && !cw.lock[i]) : n); keepIt(); return draw(); }
      const wrong = p.filter((k, j) => cw.t[k] !== o.w[j]), j = judge(o, word, got, wrong); for (const k of wrong) cw.red[k] = 1;
      const inside = p.find(k => cw.b[k] === 1), [x, y] = p[spot].split(','), far = k => { const [a, b] = k.split(','); return Math.hypot(a - x, b - y); }; blast(inside || alive().sort((a, b) => far(a) - far(b))[0]);
      if (alive().length) say('انفجرت قنبلة! ' + (j === 1 ? 'والكلمة راحت لأخطائك. ' : j === 2 ? 'يمكن المقصود كلمة ثانية، اسمعها. ' : '') + 'الأحمر غلط، والحروف اللي يم القنبلة انمسحت.', 'no');
    }
    function blast(k) {
      cw.b[k] = 2; const [x, y] = k.split(',').map(Number), hitc = [...sq.keys()].filter(q => { const [a, b] = q.split(','); return Math.abs(a - x) < 2 && Math.abs(b - y) < 2; });
      for (const q of hitc) { delete cw.t[q]; delete cw.by[q]; delete cw.given[q]; delete cw.red[q]; } cw.words.forEach((o, i) => { if (path(o).some(q => hitc.includes(q))) delete cw.lock[i]; });
      X.buzz?.(2); if (!alive().length) return lost(k); select(word); keepIt(); draw(); boom(k, hitc);
    }
    function boom(k, cells) { if (calm) return; for (const q of cells) sq.get(q).b.animate([{ transform: 'scale(1)', background: '#ff8a3d' }, { transform: `scale(1.25) rotate(${Math.random() * 30 - 15}deg)`, background: '#ffd84d', offset: .3 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' }); cb.animate([0, -9, 8, -6, 4, 0].map(v => ({ transform: `translate(${v}px,${-v / 2}px)` })), { duration: 380 }); const f = el('i', 'fire'); f.style.gridColumn = sq.get(k).b.style.gridColumn; f.style.gridRow = sq.get(k).b.style.gridRow; cb.append(f); setTimeout(() => f.remove(), 700); }
    function reveal(all) {
      const o = cw.words[word], p = path(o); if (bombs) { if (cw.lock[word]) return; if (alive().length < 2) return say('باقي قنبلة وحدة، فما تگدر تكشف.', 'no'); }
      cw.miss['?' + o.w] = 1; for (const [j, k] of p.entries()) if (all || j === spot) { cw.t[k] = o.w[j]; cw.given[k] = 1; delete cw.red[k]; }
      if (bombs) { cw.lock[word] = 1; const own = new Set(p), safe = k => { const [x, y] = k.split(','); return ![...own].some(q => { const [a, b] = q.split(','); return Math.abs(a - x) < 2 && Math.abs(b - y) < 2; }); }, l = alive(), b = l.find(safe); if (b) blast(b); else { cw.b[l[0]] = 2; keepIt(); draw(); } say('انكشفت الكلمة، وراحت قنبلة.'); }
      if (done()) return won(); if (!all && spot < p.length - 1) spot++; keepIt(); draw();
    }
    function finish(over) {
      const n = cw.words.length, alone = cw.words.filter((o, i) => !cw.miss[o.w] && !cw.miss['?' + o.w] && (over === 1 || cw.lock[i])), slips = cw.words.filter(o => cw.miss[o.w]).length; cw.over = over; cw.red = {}; for (const o of alone) X.good(o.w); X.bump({ w: over === 1 ? n : alone.length + slips, h: over === 1 ? n : alone.length + slips, e: slips });
      return { n, alone: alone.length };
    }
    function won() { const r = finish(1), left = bombs ? alive().length : 0; endT.textContent = bombs ? 'نجيت! ' + (left === 1 ? 'وباقي قنبلة وحدة بس.' : 'وباقي ' + left + ' قنابل ما انفجرن.') : r.alone === r.n ? 'حليتها كلها وحدك!' : 'حليتها! ' + r.alone + ' من ' + r.n + ' بدون غلط ولا مساعدة.'; keepIt(); draw(); X.buzz?.(1); X.settle?.(); end.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    function lost(k) { const ok = Object.keys(cw.lock).length; finish(2); for (const o of cw.words) path(o).forEach((q, j) => { cw.t[q] = o.w[j]; }); endT.textContent = 'انفجرن كل القنابل! ثبّتت ' + ok + ' من ' + cw.words.length + '.'; say(''); keepIt(); draw(); boom(k, [...sq.keys()]); X.settle?.(); end.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    const step = (dx, dy) => { const [x, y] = path(cw.words[word])[spot].split(',').map(Number); for (let n = 1; n < 16; n++) { const c = sq.get((x + dx * n) + ',' + (y + dy * n)); if (!c) continue; const w = c.w.find(a => cw.words[a[0]].d === (dx ? 0 : 1)) || c.w[0]; select(w[0], w[1]); return draw(); } };
    const old = LS.get(store, null); if (old?.words?.length && !old.over && old.words.every(o => G[o.w] && X.sentence(o.id)) && (!bombs || old.b && old.lock)) { cw = old; select(0); board(); } else make();
    return {
      typing: () => !cw.over, enter: bombs ? 'ثبّت' : 'تحقّق', live: () => !cw.over && Object.keys(cw.t).length > 0, fresh: () => { make(); focus(); }, say,
      key(k, shift) {
        if (cw.over) return false; const A = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
        if (/^[a-z]$/.test(k)) letter(k); else if (A) step(...A); else if (k === 'Backspace') erase(); else if (k === 'Enter') submit(); else if (k === 'F2') X.speak(cw.words[word].w, .85); else if (k === 'F4') X.speak(cw.words[word].w, .5);
        else if (k === ' ') { const c = sq.get(path(cw.words[word])[spot]); if (c.w.length > 1) { const n = c.w.find(a => a[0] !== word); select(n[0], n[1]); draw(); } }
        else if (k === 'Tab' && (shift ? word > 0 : word < cw.words.length - 1)) { select(word + (shift ? -1 : 1)); draw(); } else return false; return true;
      },
    };
  }
  // The invisible box that takes typing on a computer
  function typeBox(label) {
    const i = el('input', 'ci'); i.setAttribute('aria-label', label); for (const [k, v] of Object.entries({ autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false' })) i.setAttribute(k, v);
    i.addEventListener('input', () => { const v = i.value; i.value = ''; if (/[\u0600-\u06ff]/.test(v)) return game.say?.('الكيبورد على العربي، بدّله للإنجليزي (Alt + Shift).', 'no'); const c = v.toLowerCase().replace(/[^a-z]/g, '')[0]; if (c) game.key(c); });
    i.addEventListener('paste', e => e.preventDefault());
    i.addEventListener('keydown', e => { e.stopPropagation(); if (e.ctrlKey || e.metaKey || e.isComposing || e.altKey || /^[a-z]$/i.test(e.key)) return; if (e.key === 'Enter' && e.repeat || game.key(e.key, e.shiftKey)) e.preventDefault(); }); return i;
  }

  // ---- scratch cards: a word and its meaning are a pair
  function scratch() {
    let cards = [], open = [], lock = false, tries = 0, playing = false, timers = [], last = null; const top = el('div', 'sinfo'), msg = el('p', 'cn'), clock = el('div', 'clock'), fill = el('i'), grid = el('div', 'sgrid'), foot = el('div', 'gacts'); msg.setAttribute('role', 'status'); clock.append(fill); top.append(msg, clock); body.append(top, grid, foot);
    const later = (fn, ms) => timers.push(setTimeout(fn, ms)), stop = () => { timers.forEach(clearTimeout); timers = []; playing = false; }, pairs = () => +opt.scratch;
    function deal() {
      stop(); open = []; lock = true; tries = 0; const n = pairs(), ws = choose(n, .6, new Set(cards.map(c => c.w)), 10), narrow = grid.clientWidth < 620, cols = narrow ? { 6: 3, 10: 4, 15: 5, 21: 6 }[n] : { 6: 4, 10: 5, 15: 6, 21: 7 }[n]; grid.style.setProperty('--c', cols); grid.dataset.n = n;
      cards = shuffle(ws.flatMap(w => [{ w, en: 1 }, { w, en: 0 }])); foot.replaceChildren(); clock.hidden = false;
      grid.replaceChildren(...cards.map((c, i) => { const b = c.b = el('button', 'sc'), t = el('span', c.en ? 'en' : '', c.en ? c.w : G[c.w].split('،')[0]); b.type = 'button'; c.cv = el('canvas'); c.i = i; b.append(t, c.cv); b.setAttribute('aria-label', 'بطاقة ' + (i + 1)); b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (touch(c)) reveal(c); } }; return b; }));
      for (const c of cards) { const t = c.b.firstChild; for (let f = c.en ? 26 : 21; f > 10; f--) { t.style.fontSize = f + 'px'; if (t.scrollWidth <= c.b.clientWidth - 10 && t.offsetHeight <= c.b.clientHeight - 8) break; } }
      const ms = { 6: 5, 10: 9, 15: 14, 21: 20 }[n] * 1000; msg.className = 'cn'; msg.textContent = 'احفظ أماكنها، راح تختفي بعد ' + ms / 1000 + (ms > 10000 ? ' ثانية.' : ' ثواني.'); if (fill.animate) fill.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: ms, fill: 'forwards' });
      later(() => { clock.hidden = true; for (const c of cards) foil(c, c.i * 14); lock = false; playing = true; tell(); }, ms);
    }
    const found = () => cards.filter(c => c.ok).length / 2, tell = t => { msg.textContent = (t ? t + ' ' : 'حك كلمة وحك معناها. ') + 'لگيت ' + found() + ' من ' + pairs() + '، والمحاولات ' + tries + '.'; };
    function foil(c, wait = 0) {
      const v = c.cv, d = Math.min(2, devicePixelRatio || 1), w = c.b.clientWidth, h = c.b.clientHeight; v.width = w * d; v.height = h * d; const g = c.g = v.getContext('2d'); g.scale(d, d); g.globalCompositeOperation = 'source-over';
      const s = g.createLinearGradient(0, 0, w, h); s.addColorStop(0, '#c9ccd6'); s.addColorStop(.45, '#f3f4f8'); s.addColorStop(.6, '#dcdfe8'); s.addColorStop(1, '#b4b8c6'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff70'; g.lineWidth = 5; for (let x = -h; x < w; x += 18) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.stroke(); }
      c.hit = new Set(); c.shown = false; c.b.classList.add('foil'); if (!calm) v.animate([{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: wait, fill: 'backwards' });
    }
    function touch(c) { if (!playing || lock || c.ok || c.shown) return false; if (!open.includes(c)) { if (open.length === 2) return false; open.push(c); if (open.length === 2 && !open[0].shown) reveal(open[0]); } return true; }
    function reveal(c) { if (c.shown) return; c.shown = true; c.b.classList.remove('foil'); c.g.clearRect(0, 0, 1e4, 1e4); if (open.length === 2 && open.every(x => x.shown)) compare(); }
    function compare() {
      const [a, b] = open; tries++; lock = true; if (a.w === b.w && a.en !== b.en) { a.ok = b.ok = true; a.b.classList.add('ok'); b.b.classList.add('ok'); open = []; lock = false; X.speak(a.w, .85); X.buzz?.(1); if (found() === pairs()) return done(); return tell('صح!'); }
      a.b.classList.add('no'); b.b.classList.add('no'); tell(a.en === b.en ? (a.en ? 'كلمتين إنجليزي.' : 'معنيين عربي.') : 'مو معناها.'); later(() => { for (const c of [a, b]) { c.b.classList.remove('no'); foil(c); } open = []; lock = false; }, 1300);
    }
    function done() { playing = false; X.settle?.(); const n = pairs(), best = LS.get('scratch' + n, 0), rec = !best || tries < best; if (rec) LS.set('scratch' + n, tries); msg.className = 'cn big'; msg.textContent = 'لگيتهن كلهن بـ ' + tries + ' محاولة.' + (rec ? best ? ' هذا أحسن رقم إلك!' : '' : ' أحسن رقم إلك ' + best + '.'); foot.replaceChildren(btn('هسه اكتبهن بالسماع', () => X.drill([...new Set(cards.map(c => c.w))].slice(0, 10)), X.go), btn('لعبة ثانية', deal)); }
    // scratching: the coin follows the pointer; a card opens once enough of it is rubbed off
    const at = e => { for (const c of cards) { const r = c.b.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return [c, e.clientX - r.left, e.clientY - r.top, r]; } };
    function rub(e) { const h = at(e); if (!h) { last = null; return; } const [c, x, y, r] = h; if (!touch(c)) { last = null; return; } const g = c.g, w = Math.max(20, r.height * .36); g.globalCompositeOperation = 'destination-out'; g.lineWidth = w; g.lineCap = 'round'; const p = last && last.c === c ? last : { x, y: y + .1 }; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(x, y); g.stroke(); const steps = Math.ceil(Math.hypot(x - p.x, y - p.y) / 6) + 1; for (let i = 0; i <= steps; i++) { const a = p.x + (x - p.x) * i / steps, b = p.y + (y - p.y) * i / steps; for (let q = 0; q < 40; q++) { const cx = (q % 8 + .5) * r.width / 8, cy = (Math.floor(q / 8) + .5) * r.height / 5; if (Math.hypot(cx - a, cy - b) < w / 2 + 3) c.hit.add(q); } } last = { c, x, y }; if (c.hit.size >= 20) { last = null; reveal(c); } }
    let down = false; grid.onpointerdown = e => { if (e.pointerType === 'mouse' && e.button) return; down = true; last = null; if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId); rub(e); }; grid.onpointermove = e => { if (!down) return; for (const q of e.getCoalescedEvents?.() || []) rub(q); rub(e); }; const up = () => { down = false; last = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
    function ready() { stop(); cards = []; grid.replaceChildren(); clock.hidden = true; msg.className = 'cn'; msg.textContent = 'كل كلمة إلها بطاقة، ومعناها ببطاقة ثانية. تشوفهن شوية، بعدين يتغطن. حك كلمة وحك معناها: إذا صح تبقى مكشوفة، وإذا غلط تتغطى.'; foot.replaceChildren(btn('ابدأ', deal, X.go)); }
    ready(); return { typing: () => false, live: () => playing && tries > 0, fresh: deal, say: t => { msg.textContent = t; }, key: () => false, stop: () => { stop(); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); }, peek: () => cards };
  }

  // ---- word rain: meanings fall, the English word stops them
  function rain() {
    const LV = [[19, 4.6], [14, 3.4], [10, 2.5]]; let drops = [], buf = '', full = +opt.hearts, lives = full, score = 0, missed = [], hits = [], raf = 0, prev = 0, wait = 0, pool = [], on = false, paused = false, speed = 1; const top = el('div', 'rtop'), hearts = el('span', 'hearts'), sc = el('b'), best = el('span', 'soft'), sky = el('div', 'sky'), cover = el('div', 'cover'), line = el('div', 'rline en'), msg = el('p', 'cn'); msg.setAttribute('role', 'status'); top.append(hearts, sc, best);
    const ci = X.kb ? null : typeBox('اكتب الكلمة الإنجليزية'), focus = () => ci?.focus({ preventScroll: true }); sky.append(cover); body.append(top, sky, line, msg); if (ci) { line.append(ci); sky.onclick = line.onclick = focus; sky.onmousedown = line.onmousedown = e => { if (!e.target.closest('button')) e.preventDefault(); }; ci.onblur = () => { if (on && !paused) hold(); }; } const say = (t, c = '') => { msg.textContent = t; msg.className = 'cn ' + c; };
    const out = el('span'); line.append(out); const show = () => { out.textContent = buf || ' '; hearts.textContent = '♥'.repeat(lives) + '♡'.repeat(full - lives); hearts.style.fontSize = full > 5 ? '22px' : ''; sc.textContent = score; for (const d of drops) d.e.classList.toggle('aim', !!buf && d.w.startsWith(buf)); };
    function refill() { const live = new Set(drops.map(d => d.w)); pool = choose(24, .5, new Set([...hits.slice(-60), ...live]), 9).filter(w => !live.has(w)); pool = shuffle(pool); }
    function spawn() {
      if (!pool.length) refill(); let i = pool.findIndex(w => !drops.some(d => d.w[0] === w[0])); if (i < 0) i = 0; const w = pool.splice(i, 1)[0]; if (!w) return; const e = el('div', 'drop'); e.append(el('span', '', G[w].split('،')[0]), el('small', 'en', w[0] + ' ' + '_ '.repeat(w.length - 1).trim())); sky.append(e);
      const W = sky.clientWidth, dw = e.offsetWidth; let x = 0, gap = -1; for (let t = 0; t < 8; t++) { const q = Math.random() * Math.max(1, W - dw - 12) + 6, g = Math.min(...drops.filter(d => d.y < 130).map(d => Math.abs(d.x + d.dw / 2 - q - dw / 2)), 999); if (g > gap) { gap = g; x = q; } } const d = { w, e, x, dw, y: -60 }; e.style.transform = `translate(${x}px,${d.y}px)`; drops.push(d); show();
    }
    function frame(t) {
      raf = 0; if (!on || paused) return; const dt = Math.min(.05, (t - prev) / 1000); prev = t; const H = sky.clientHeight, [fall, every] = LV[+opt.rain]; wait -= dt; if (wait <= 0 || !drops.length) { spawn(); wait = every / speed; }
      for (const d of [...drops]) { d.y += (H + 10) / fall * speed * dt; d.e.style.transform = `translate(${d.x}px,${d.y}px)`; if (d.y > H - d.e.offsetHeight) land(d); if (!on) return; } raf = requestAnimationFrame(frame);
    }
    function land(d) { drops = drops.filter(x => x !== d); d.e.classList.add('fell'); d.e.querySelector('small').textContent = d.w; const e = d.e; setTimeout(() => e.remove(), 1900); missed.push(d.w); lives--; X.buzz?.(2); if (buf && d.w.startsWith(buf)) buf = ''; show(); if (!lives) over(); }
    function match() { const d = drops.filter(x => x.w === buf).sort((a, b) => b.y - a.y)[0]; if (!d) return; drops = drops.filter(x => x !== d); buf = ''; score++; hits.push(d.w); speed = Math.min(2.2, 1 + score * .018); X.good(d.w); d.e.querySelector('small').textContent = d.w; d.e.classList.add('hit'); const e = d.e; setTimeout(() => e.remove(), 520); X.speak(d.w, 1); X.buzz?.(1); say(''); }
    function begin() { drops.forEach(d => d.e.remove()); sky.querySelectorAll('.drop').forEach(x => x.remove()); drops = []; buf = ''; lives = full = +opt.hearts; score = 0; missed = []; hits = []; speed = 1; wait = 0; pool = []; on = true; paused = false; cover.hidden = true; say(''); show(); focus(); prev = now(); if (!X.kb && line.getBoundingClientRect().bottom > innerHeight || top.getBoundingClientRect().top < 60) sky.scrollIntoView({ block: 'center', behavior: 'smooth' }); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); X.keys?.(); }
    function hold() { if (!on || paused) return; paused = true; cancelAnimationFrame(raf); raf = 0; cover.hidden = false; cover.replaceChildren(el('p', 'cm', 'موقفة'), btn('كمّل', resume, X.go)); }
    function resume() { paused = false; cover.hidden = true; focus(); prev = now(); raf = requestAnimationFrame(frame); }
    function over() {
      on = false; cancelAnimationFrame(raf); raf = 0; const k = slot(), b = LS.get(k, 0), rec = score > b; if (rec) LS.set(k, score); X.bump({ w: score, h: 0, e: 0 }); X.settle?.(); drops.forEach(d => d.e.remove()); drops = []; buf = ''; show(); record(); const ws = [...new Set(missed)], l = el('div', 'gacts'); l.append(...ws.map(w => btn(w + '، ' + G[w].split('،')[0], () => X.card(w))));
      cover.hidden = false; cover.replaceChildren(el('p', 'cm', (score ? 'وگفت ' + (score === 1 ? 'كلمة وحدة' : score === 2 ? 'كلمتين' : score + (score < 11 ? ' كلمات' : ' كلمة')) : 'ما لحگت هالمرة') + (rec && b ? '، رقم جديد!' : '')), el('p', '', 'هاي اللي وصلت للأرض:'), l, btn('لعبة ثانية', begin, X.go), btn('درّبني على إملائها', () => X.drill(ws))); X.keys?.();
    }
    const slot = () => 'rain' + opt.rain + (full === 3 ? '' : 'h' + full), record = () => { const b = LS.get(slot(), 0); best.textContent = b ? 'أحسن رقم ' + b : ''; }, vis = () => { if (document.hidden) hold(); }; document.addEventListener('visibilitychange', vis);
    const intro = () => { full = lives = +opt.hearts; score = 0; show(); record(); cover.hidden = false; cover.replaceChildren(el('p', 'cm', 'معاني الكلمات تنزل من فوق'), el('p', '', 'اكتب الكلمة الإنجليزية قبل ما توصل للأرض. يبين إلك أول حرف وعدد الحروف. عندك ' + full + ' قلوب، والسرعة تزيد شوية شوية.'), btn('ابدأ', begin, X.go)); }; intro();
    return { option: () => on ? say('الاختيار ينطبق من تبدي لعبة جديدة.') : intro(), typing: () => on, enter: 'امسح', live: () => on && score > 0, fresh: begin, say, hold, stop: () => { on = false; cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis); }, drops: () => drops.map(d => d.w),
      key(k) { if (k === 'Escape') { hold(); return true; } if (!on || paused) return false; if (/^[a-z]$/.test(k)) { if (buf.length < 12) buf += k; match(); } else if (k === 'Backspace') buf = buf.slice(0, -1); else if (k === 'Enter' || k === ' ') buf = ''; else return false; show(); return true; } };
  }

  return { show, start: () => { if (!game) show(opt.k); }, key: (k, s) => game?.key(k, s), typing: () => !!game?.typing(), enter: () => game?.enter || '', pause: () => game?.hold?.(), stop: () => { game?.stop?.(); game = null; }, names: NAMES, test: () => game };
};
