// The 3D keyboard. Keys float in the opening, dock into a keyboard while scrolling, react to typing, and spell the hard words.
window.Stage = (() => {
  const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const POP = ['#ff9e7a', '#8f9bff', '#dcf58a', '#ffa9cf', '#7fe0cb'], ROWS = ['qwertyuiop', "asdfghjkl'", 'zxcvbnm,.?'];
  let T, R, scene, cam, cv, on = false, W = 0, H = 0, keys = [], tiles = [], box, slab, part = 0, order = [], wave = -1, dirty = true, word = '', marks = [], hero = 'write';
  const m = { x: 0, y: 0, tx: 0, ty: 0 }, tex = {}, badKeys = new Set();
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
  const seedy = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  function letter(ch) {
    if (tex[ch]) return tex[ch];
    const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.font = '700 ' + (ch.length > 1 ? 40 : 104) + 'px "Atkinson Hyperlegible",Verdana,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(ch, 80, 112);
    const t = new T.CanvasTexture(c); t.anisotropy = 8; return tex[ch] = t;
  }
  function capGeo(w = 1) {
    const s = .8, a = w * .9 - .1 - .5 + .0, sh = new T.Shape(), hw = w / 2 - .1, hh = .4, r = .14;
    sh.moveTo(-hw + r, -hh); sh.lineTo(hw - r, -hh); sh.quadraticCurveTo(hw, -hh, hw, -hh + r); sh.lineTo(hw, hh - r); sh.quadraticCurveTo(hw, hh, hw - r, hh); sh.lineTo(-hw + r, hh); sh.quadraticCurveTo(-hw, hh, -hw, hh - r); sh.lineTo(-hw, -hh + r); sh.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    const g = new T.ExtrudeGeometry(sh, { depth: .36, bevelEnabled: true, bevelThickness: .09, bevelSize: .07, bevelSegments: 5, curveSegments: 8 });
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 - .2 * clamp((p.getZ(i) + .09) / .54), dx = (w - 1) / 2, x = p.getX(i), e = Math.sign(x) * Math.max(0, Math.abs(x) - dx); p.setX(i, x - e + e * k); p.setY(i, p.getY(i) * k); }
    g.computeVertexNormals(); return g;
  }
  function make(ch, geo, i) {
    const g = new T.Group(), body = new T.Mesh(geo, new T.MeshStandardMaterial({ color: '#ffffff', roughness: .34, metalness: .02 }));
    const face = new T.Mesh(new T.PlaneGeometry(.62, .62), new T.MeshBasicMaterial({ map: letter(ch), transparent: true, color: '#111111', depthWrite: false })); face.position.z = .462;
    g.add(body, face); scene.add(g);
    return { g, body, face, ch, i, base: '#ffffff', p: 0, v: 0, hot: 0, hue: '#ffffff', c: new T.Color('#ffffff') };
  }
  const dark = h => { const c = new T.Color(h); return c.r * .3 + c.g * .59 + c.b * .11 < .52; };
  function start() {
    T = window.THREE; cv = $('gl');
    try { R = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch { return fail(); }
    scene = new T.Scene(); cam = new T.PerspectiveCamera(28, 1, 10, 9000);
    scene.add(new T.HemisphereLight('#ffffff', '#8f8fa8', .78)); const a = new T.DirectionalLight('#ffffff', .72); a.position.set(-500, 900, 900); const b = new T.DirectionalLight('#ffe2cf', .22); b.position.set(900, -200, 500); scene.add(a, b);
    const geo = capGeo(1); ROWS.forEach((r, y) => [...r].forEach((ch, x) => { const k = make(ch, geo, keys.length); k.gx = x - 4.5 + [0, .22, .5][y]; k.gy = 1.5 - y; keys.push(k); }));
    const sp = make(' ', capGeo(5.4), keys.length); sp.gx = .2; sp.gy = -1.5; sp.wide = 1; keys.push(sp);
    for (let i = 0; i < 14; i++) tiles.push(make('a', geo, i));
    const sh = new T.Shape(), hw = 5.6, hh = 2.3, r = .4; sh.moveTo(-hw + r, -hh); sh.lineTo(hw - r, -hh); sh.quadraticCurveTo(hw, -hh, hw, -hh + r); sh.lineTo(hw, hh - r); sh.quadraticCurveTo(hw, hh, hw - r, hh); sh.lineTo(-hw + r, hh); sh.quadraticCurveTo(-hw, hh, -hw, hh - r); sh.lineTo(-hw, -hh + r); sh.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    slab = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: true, bevelThickness: .1, bevelSize: .1, bevelSegments: 4 }), new T.MeshStandardMaterial({ color: '#565a72', roughness: .55 })); scene.add(slab);
    order = keys.map((k, i) => [seedy(i + 3), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    on = true; document.documentElement.classList.add('gl'); size(); paint(); spell();
    if (!calm) addEventListener('wheel', wheel, { passive: false });
    addEventListener('resize', size); addEventListener('scroll', () => { dirty = true; }, { passive: true });
    addEventListener('pointermove', e => { m.tx = e.clientX / W * 2 - 1; m.ty = e.clientY / H * 2 - 1; }, { passive: true });
    document.fonts?.ready.then(() => { for (const k in tex) delete tex[k]; for (const k of [...keys, ...tiles]) k.face.material.map = letter(k.ch); dirty = true; });
    requestAnimationFrame(loop);
  }
  const fail = () => document.documentElement.classList.add('nogl');
  function size() { W = document.documentElement.clientWidth; H = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, W < 700 ? 1.6 : 2)); R.setSize(W, H, false); cam.aspect = W / H; cam.position.z = H / 2 / Math.tan(14 * Math.PI / 180); cam.updateProjectionMatrix(); dirty = true; }
  function hue(k, h) { k.base = h; }
  function paint() { const n = Math.round(clamp(part) * keys.length); order.forEach((id, i) => hue(keys[id], i < n ? POP[i % POP.length] : '#ffffff')); dirty = true; }
  function spell() { const w = (word || 'necessary').slice(0, 14); tiles.forEach((k, i) => { const ch = w[i]; k.on = !!ch; if (ch && k.ch !== ch) { k.ch = ch; k.face.material.map = letter(ch); } k.markd = marks[i]; }); dirty = true; }
  let q, e1, v1, tilt;
  function put(k, x, y, z, s, rx, ry, rz) { k.g.position.set(x, y, z); k.g.scale.setScalar(Math.max(.001, s)); k.g.rotation.set(rx, ry, rz); }
  const rect = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2 - W / 2, y: H / 2 - (r.top + r.height / 2), w: r.width, h: r.height, top: r.top, bottom: r.bottom }; };
  let last = 0;
  // The wheel moves in jumps, so the page glides to where it points. Page and keys then move in the same frame.
  let glide = false, to = 0, pos = 0, flow = null;
  function wheel(e) {
    if (e.ctrlKey || e.shiftKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY) || document.querySelector('dialog[open]')) return;
    for (let x = e.target; x && x !== document.body; x = x.parentElement) if (x.scrollHeight > x.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(x).overflowY)) return;
    e.preventDefault(); if (!glide) { pos = to = scrollY; glide = true; }
    to = clamp(to + e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? H : 1), 0, document.documentElement.scrollHeight - H);
  }
  function loop(now) {
    requestAnimationFrame(loop); if (document.hidden) return;
    const dt = Math.min(.04, (now - last) / 1000 || .016); last = now;
    if (glide) { if (Math.abs(scrollY - pos) > 60) glide = false; else { pos += (to - pos) * (1 - Math.exp(-dt * 8.5)); if (Math.abs(to - pos) < .4) { pos = to; glide = false; } scrollTo({ top: pos, behavior: 'instant' }); dirty = true; } }
    const ox = m.x, oy = m.y; m.x += (m.tx - m.x) * Math.min(1, dt * 6); m.y += (m.ty - m.y) * Math.min(1, dt * 6);
    const h = rect($('hero')), kb = rect($('stage-kb')), wd = rect($('stage-word')), wv = rect($('stage-wave')), t = now / 1000;
    const heroOn = h.bottom > 0, wordOn = wd.top < H && wd.bottom > 0, waveOn = wv.top < H && wv.bottom > 0;
    let busy = dirty || heroOn || waveOn || Math.abs(ox - m.x) + Math.abs(oy - m.y) > .0008 || wave >= 0;
    if (wave >= 0) { wave += dt * 1.5; if (wave > 2.4) wave = -1; }
    for (const k of [...keys, ...tiles]) { if (k.p || k.v || k.hot) busy = true; k.v += (-k.p * 420 - k.v * 24) * dt; k.p += k.v * dt; if (Math.abs(k.p) < .002 && Math.abs(k.v) < .02) k.p = k.v = 0; k.hot = Math.max(0, k.hot - dt * 1.9); }
    const aim = clamp(-h.top / Math.max(1, h.h - 10)); flow = flow === null || Math.abs(aim - flow) < .0006 ? aim : flow + (aim - flow) * (1 - Math.exp(-dt * 11)); if (flow !== aim) busy = true;
    if (!busy) return; dirty = false;
    const go = ease(flow), past = kb.bottom < 0;                // hero to keyboard
    const u = Math.min(kb.w / 11.6, kb.h / 4.15), tx = -.86 + m.y * .07, ry = m.x * .16, narrow = W < 700;
    if (!tilt) tilt = new T.Group(); tilt.position.set(kb.x, kb.y + kb.h * .05, 0); tilt.rotation.set(tx, ry, 0); tilt.scale.setScalar(u); tilt.updateMatrixWorld();
    v1 ||= new T.Vector3();
    keys.forEach((k, i) => {
      const a = seedy(i), b = seedy(i + 50), c = seedy(i + 99);
      if (past) {                                                                               // ribbon above the texts
        const n = i / (keys.length - 1), s = wv.w / (narrow ? 13 : 20), ph = n * 9 + t * (calm ? 0 : .7) + wv.top * .004;
        put(k, wv.x + (n - .5) * wv.w * 1.12, wv.y + Math.sin(ph) * wv.h * .24, Math.cos(ph) * 120, k.wide ? s * .3 : s, Math.sin(ph) * .7 + m.y * .3, Math.cos(ph) * .8 + m.x * .4, Math.sin(ph) * .3);
      } else {
        const lift = wave >= 0 ? Math.max(0, Math.sin(clamp((wave - (k.gx + 5) * .09) * 2.6) * Math.PI)) * .9 : 0;
        v1.set(k.gx, k.gy, .3 - k.p * .3 + lift).applyMatrix4(tilt.matrixWorld);
        const d = clamp(go * 1.35 - a * .35), fl = calm ? 0 : Math.sin(t * (.5 + b * .6) + a * 9), ang = a * Math.PI * 2, rad = .3 + b * .32;
        const hx = h.x + Math.cos(ang) * W * rad + m.x * -40 * (c + .3), hy = h.y + h.h * .12 + Math.sin(ang) * h.h * rad * .62 + fl * 16 + m.y * 30 * (c + .3), hz = -900 + c * 800, hs = Math.min(W, 1300) * (k.wide ? .03 : .05 + .035 * b);
        put(k, mix(hx, v1.x, d), mix(hy, v1.y, d) + Math.sin(d * Math.PI) * 60 * (b - .5), mix(hz, v1.z, d), mix(hs, u * .98, d), mix((a - .5) * 2.4 + fl * .2 - m.y * .5, tx, d), mix((b - .5) * 2.4 + m.x * .8 + (calm ? 0 : t * .12 * (c - .5)), ry, d), mix((c - .5) * 2.2, 0, d));
      }
      const wrong = badKeys.has(k.ch); k.c.lerp(new T.Color(wrong ? '#ff5a70' : k.hot > 0 ? k.hue : k.base), k.hot > .7 || wrong ? .5 : .16); if (Math.abs(k.c.r - k.body.material.color.r) + Math.abs(k.c.g - k.body.material.color.g) + Math.abs(k.c.b - k.body.material.color.b) > .004) dirty = true;
      k.body.material.color.copy(k.c); k.face.material.color.set(k.c.r * .3 + k.c.g * .59 + k.c.b * .11 < .52 ? '#ffffff' : '#111111');
    });
    slab.visible = go > .55 && !past; const sl = ease(clamp((go - .55) / .45)); v1.set(0, 0, -.18).applyMatrix4(tilt.matrixWorld); slab.position.set(v1.x, v1.y - (1 - sl) * H * .5, v1.z); slab.rotation.set(tx, ry, 0); slab.scale.setScalar(u);
    const n = heroOn && !wordOn ? hero.length : tiles.filter(k => k.on).length;
    tiles.forEach((k, i) => {
      const a = seedy(i + 7), b = seedy(i + 31);
      if (heroOn && !wordOn) {
        const ch = hero[i]; k.g.visible = !!ch && go < .98; if (!ch) return; if (k.ch !== ch) { k.ch = ch; k.face.material.map = letter(ch); k.stale = 1; }
        const s = narrow ? W / 3.5 : Math.min(W / 6.6, H / 3.3), f = calm ? 0 : Math.sin(t * .9 + i * 1.1), gx = narrow ? (i % 3 - (i < 3 ? 1 : .5)) * s * 1.02 : (i - (n - 1) / 2) * s * 1.02, gy = narrow ? (i < 3 ? .52 : -.52) * s * 1.05 : 0;
        const d = ease(clamp(go * 1.7 - i * .1));
        put(k, mix(h.x + gx, kb.x + (i - 2) * u, d), mix(h.y + h.h * (narrow ? .17 : .13) + gy + f * 14 + (i % 2 ? -1 : 1) * s * .07, kb.y, d), mix(120, 0, d), s * (1 - d), -.32 + m.y * .55 + f * .06, m.x * .75 + (i - 2) * -.07, (i % 2 ? -1 : 1) * .06 + d * 2);
        k.body.material.color.set(['#ffffff', '#dcf58a', '#ffffff', '#8f9bff', '#ffffff'][i]); k.face.material.color.set('#26262f'); return;
      }
      if (k.stale) { k.stale = 0; spell(); }
      k.g.visible = k.on && wordOn; if (!k.g.visible) return;
      const s = Math.min(wd.w / (n * 1.03 + .3), wd.h * .62), d = ease(clamp((H - wd.top) / (H * .72) * 1.25 - i * .025)), sc = calm ? 1 : d;
      put(k, mix(wd.x + (a - .5) * W * 1.3, wd.x + (i - (n - 1) / 2) * s * 1.03, sc), mix(wd.y + (b - .3) * H * .9, wd.y + (k.markd ? s * .1 : 0) - k.p * s * .2, sc), mix(-500, k.markd ? 60 : 0, sc), s, mix(a * 5, -.42 + m.y * .5, sc), mix(b * 5, m.x * .65, sc), mix((a - .5) * 4, 0, sc));
      k.body.material.color.set(k.markd ? '#dcf58a' : '#ffffff'); k.face.material.color.set('#26262f');
    });
    R.render(scene, cam);
  }
  const at = ch => keys.find(k => k.ch === ({ '’': "'", '!': '?' }[ch] || ch.toLowerCase()));
  return {
    mount() { if (window.THREE) return start(); const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'; s.onload = start; s.onerror = fail; document.head.append(s); },
    set(p) { if (p !== part) { part = p; if (on) paint(); } },
    press(ch, ok) { if (!on || !ch) return; const k = at(ch); if (!k) return; k.v = calm ? 0 : 17; k.hot = 1; k.hue = ok === null ? '#8f9bff' : ok ? '#b9e84a' : '#ff5a70'; dirty = true; },
    bad(list) { badKeys.clear(); for (const c of list) badKeys.add(c); dirty = true; },
    finish() { if (on && !calm) wave = 0; },
    word(w, mk) { if (w === word) return; word = w; marks = mk || []; if (on) { spell(); tiles.forEach((k, i) => { k.v = 6 + i; }); } },
  };
})();
