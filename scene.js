// The city by the river. Its houses get electricity from the learner's correct sentences.
window.Scene = (() => {
  const NS = 'http://www.w3.org/2000/svg', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, r = (a, b) => a + rnd() * (b - a);
  const W = 2400, C = W / 2, G = 408;            // width, waterline
  const TONE = [['#3b1850', '#2c1040'], ['#4a1f58', '#371446'], ['#33143f', '#250c31'], ['#542559', '#3e1848']];
  const homes = [];
  function house(x, w, h) {
    const y = G - h, [face, shade] = TONE[Math.floor(rnd() * 4)], arch = rnd() < .45, n = homes.length;
    let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${face}"/><rect x="${x + w * .78}" y="${y}" width="${w * .22}" height="${h}" fill="${shade}"/><rect x="${x - 3}" y="${y - 5}" width="${w + 6}" height="7" fill="${shade}"/>`;
    const roof = rnd();
    if (roof < .3) s += `<rect x="${x + w * .2}" y="${y - 25}" width="22" height="14" rx="3" fill="${shade}"/><path d="M${x + w * .2 + 3} ${y - 11}v7m16-7v7" stroke="${shade}" stroke-width="3"/>`;
    else if (roof < .55) s += `<path d="M${x + w * .5} ${y - 5}v-12" stroke="${shade}" stroke-width="3"/><path d="M${x + w * .5 - 11} ${y - 25}a13 13 0 0 0 20 15z" fill="${shade}"/>`;
    else if (roof < .7) s += `<path d="M${x + w * .3} ${y - 5}v-34m-9 8h18m-14 9h10" stroke="${shade}" stroke-width="2.5"/>`;
    let win = ''; const cols = Math.max(2, Math.floor((w - 10) / 21)), gap = w / cols;
    for (let wy = y + 15; wy < G - 26; wy += 29) for (let c = 0; c < cols; c++) {
      const wx = x + gap * c + gap / 2 - 5.5, off = rnd() < .22;
      win += arch ? `<path class="${off ? 'x' : 'o'}" d="M${wx} ${wy + 17}v-11a5.5 6 0 0 1 11 0v11z"/>` : `<rect class="${off ? 'x' : 'o'}" x="${wx}" y="${wy}" width="11" height="15" rx="1"/>`;
    }
    if (w > 66 && rnd() < .6) { const by = y + 40, bx = x + w * .3, bw = w * .4; win += `<path d="M${bx - 4} ${by}h${bw + 8}v32h-${bw + 8}z" fill="${shade}"/>` + [0, 1, 2, 3].map(i => `<rect class="o" x="${bx + i * bw / 4 + 1}" y="${by + 5}" width="${bw / 4 - 3}" height="22" rx="3"/>`).join(''); }
    homes.push({ x: x + w / 2, y: y + 20 });
    const glow = `<ellipse class="ref" cx="${x + w / 2}" cy="${G + 44}" rx="${w * .3}" ry="42"/>`;
    return [`<g class="h" data-n="${n}">${s}${win}</g>`, `<g class="h" data-n="${n}">${glow}</g>`];
  }
  function palm(x, y, k, lean) {
    const tx = x + lean, ty = y - 190 * k; let f = '';
    for (let i = 0; i < 11; i++) { const a = -Math.PI * (.04 + .092 * i) , L = r(74, 96) * k, ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * .55 + 34 * k, mx = tx + Math.cos(a) * L * .55, my = ty + Math.sin(a) * L * .8 - 8 * k; f += `<path d="M${tx} ${ty}Q${mx} ${my} ${ex} ${ey}Q${mx} ${my + 17 * k} ${tx} ${ty + 6 * k}z"/>`; }
    return `<g fill="#14071f"><path d="M${x - 8 * k} ${y}Q${x + lean * .3} ${y - 90 * k} ${tx - 4 * k} ${ty}h${8 * k}Q${x + lean * .3 + 13 * k} ${y - 90 * k} ${x + 9 * k} ${y}z"/>${f}<circle cx="${tx - 7 * k}" cy="${ty + 13 * k}" r="${7 * k}" fill="#7a2a3e"/><circle cx="${tx + 8 * k}" cy="${ty + 14 * k}" r="${8 * k}" fill="#8f3344"/></g>`;
  }
  function draw() {
    let far = '', near = '', water = '', x = -10;
    while (x < W + 20) { const w = r(40, 100), h = r(50, 135); far += `<rect x="${x}" y="${G - h}" width="${w + 2}" height="${h}"/>`; x += w; }
    for (const [cx, k] of [[C - 860, .9], [C - 550, 1], [C + 210, 1.25], [C + 590, .8], [C + 980, 1]]) far += `<path d="M${cx - 34 * k} ${G - 120 * k}c-14-46 20-58 ${34 * k}-${76 * k}c${34 * k - 20} ${18 * k} ${48 * k} ${30 * k} ${34 * k} ${76 * k}z"/><rect x="${cx + 58 * k}" y="${G - 236 * k}" width="${12 * k}" height="${236 * k}"/><path d="M${cx + 53 * k} ${G - 236 * k}h${22 * k}l-${11 * k}-${34 * k}z"/>`;
    x = 6;
    while (x < W - 30) {
      if (x > C - 135 && x < C && !near.includes('tile')) {       // the tiled dome in the middle
        const c = C, y = G - 128; homes.push({ x: c, y: y - 40 }); const n = homes.length - 1;
        near += `<g class="h tile" data-n="${n}"><rect x="${c - 84}" y="${y}" width="168" height="128" fill="#3a1650"/><rect x="${c + 40}" y="${y}" width="44" height="128" fill="#2b0f3f"/><rect x="${c - 90}" y="${y - 8}" width="180" height="10" fill="#2b0f3f"/><rect x="${c - 44}" y="${y - 30}" width="88" height="24" fill="#157a80"/><path d="M${c - 48} ${y - 30}c-22-62 24-84 48-116c24 32 70 54 48 116z" fill="#1aa3a0"/><path d="M${c} ${y - 146}c24 32 70 54 48 116h-30c20-50-2-84-18-116z" fill="#0f6f7a"/><path d="M${c - 45} ${y - 62}q45 16 90 0M${c - 40} ${y - 84}q40 15 80 0" fill="none" stroke="#8ff0df" stroke-width="3" opacity=".7"/><path d="M${c} ${y - 146}v-20" stroke="#ffdf8a" stroke-width="4"/><path d="M${c - 5} ${y - 178}a9 9 0 1 0 12 4a8 8 0 0 1-12-4z" fill="#ffdf8a"/><path class="o" d="M${c - 24} ${G}v-66q0-26 24-38q24 12 24 38v66z"/>${[-64, 52].map(d => `<path class="o" d="M${c + d - 8} ${G - 34}v-34q0-12 10-17q10 5 10 17v34z"/>`).join('')}</g>`;
        water += `<g class="h" data-n="${n}"><ellipse class="ref" cx="${c}" cy="${G + 48}" rx="50" ry="48"/></g>`; x = C + 92; continue;
      }
      const w = Math.min(r(54, 96), x < C - 92 ? Math.max(40, C - 92 - x) : 99), h = r(84, 196) * (Math.abs(x - C) < 260 ? .82 : 1), [a, b] = house(x, w, h); near += a; water += b; x += w + r(1, 5);
    }
    const lamp = (x, y) => `<g class="lamp"><circle cx="${x}" cy="${y}" r="15" class="halo"/><circle cx="${x}" cy="${y}" r="4.5" class="o"/></g>`;
    const D = G + 34; let br = '', L = '';
    const span = (a, b, dip) => { const m = (a + b) / 2; br += `<path d="M${a} ${D - 104}Q${m} ${D - 104 + dip * 2} ${b} ${D - 104}" fill="none" stroke="#1a0a2a" stroke-width="5"/>`; for (let i = 1; i < 12; i++) { const t = i / 12, X = a + (b - a) * t, Y = D - 104 + dip * 4 * t * (1 - t); br += `<path d="M${X} ${Y}V${D}" stroke="#1a0a2a" stroke-width="1.6"/>`; if (i % 3 === 0) L += lamp(X, Y + 3); } };
    span(C - 240, C + 240, 44); br += `<path d="M${C - 240} ${D - 104}L${C - 470} ${D}M${C + 240} ${D - 104}L${C + 470} ${D}" stroke="#1a0a2a" stroke-width="5"/>`;
    for (const t of [C - 240, C + 240]) { br += `<path d="M${t - 13} ${D + 38}V${D - 112}h26V${D + 38}z" fill="#1a0a2a"/><path d="M${t - 18} ${D - 118}h36v9h-36z" fill="#2a1240"/>`; L += lamp(t, D - 126); }
    br += `<rect x="${C - 600}" y="${D}" width="1200" height="12" fill="#1a0a2a"/><rect x="${C - 600}" y="${D}" width="1200" height="3" fill="#a24a63"/>`;
    const stars = Array.from({ length: 110 }, () => `<circle cx="${r(0, W)}" cy="${r(0, 210)}" r="${r(.7, 2.1)}" opacity="${r(.35, .95)}"/>`).join('');
    const ripples = Array.from({ length: 52 }, () => { const X = r(0, W), Y = r(G + 12, 540), w = r(20, 90); return `<path d="M${X} ${Y}h${w}" stroke-width="${r(1, 2.6)}" opacity="${r(.15, .5)}"/>`; }).join('');
    return `<svg xmlns="${NS}" viewBox="0 0 ${W} 540" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>
<linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d0d3b"/><stop offset=".42" stop-color="#5b1f63"/><stop offset=".72" stop-color="#c74f6a"/><stop offset="1" stop-color="#ffab73"/></linearGradient>
<linearGradient id="wa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d3a62"/><stop offset=".35" stop-color="#431a55"/><stop offset="1" stop-color="#190d2e"/></linearGradient>
<radialGradient id="su"><stop offset="0" stop-color="#ffe3b0"/><stop offset=".25" stop-color="#ffc98a" stop-opacity=".75"/><stop offset="1" stop-color="#ff9a6b" stop-opacity="0"/></radialGradient>
<radialGradient id="rf"><stop offset="0" stop-color="#ffd98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffb45e" stop-opacity="0"/></radialGradient></defs>
<rect width="${W}" height="${G}" fill="url(#sk)"/><g fill="#fff3dc" class="stars">${stars}</g>
<path transform="translate(${C - 660})" d="M356 66a44 44 0 1 0 50 62a38 38 0 0 1-50-62z" fill="#fff0cf"/><circle cx="${C + 330}" cy="${G - 26}" r="210" fill="url(#su)"/>
<g fill="#ffb68a" opacity=".32" transform="translate(${C - 800})"><path d="M60 214q90-26 190-8q60-24 150 6q-160 18-340 2zM1180 176q120-30 250-4q70-14 130 8q-190 22-380-4zM640 120q80-18 170-2q50-8 90 8q-130 14-260-6z"/></g>
<g fill="#8a3563" opacity=".8">${far}</g>${near}
<rect y="${G}" width="${W}" height="140" fill="url(#wa)"/>${water}<g stroke="#ffb68a">${ripples}</g>${br}${L}
<g transform="translate(${C - 1480})"><g class="boat"><path d="M1106 494q64 24 134-4l12-10q-6 38-46 40h-58q-32-2-42-26z" fill="#14071f"/><path d="M1168 502v-46m-10 46q0-34 10-34t11 34z" stroke="#14071f" stroke-width="4" fill="#14071f"/><circle cx="1222" cy="474" r="22" class="halo on"/><circle cx="1222" cy="474" r="5" fill="#ffdf8a"/></g></g>
${palm(C - 700, 548, 1.5, 34)}${palm(C - 800, 552, 1.15, -14)}${palm(C - 1090, 550, 1.35, 30)}${palm(C + 700, 550, 1.55, -40)}${palm(C + 800, 552, 1.2, 18)}${palm(C + 1100, 550, 1.4, -26)}
<g class="fly"></g></svg>`;
  }
  let box, svg, order = [], lit = -1;
  function mount(el) {
    box = el; box.innerHTML = draw(); svg = box.firstChild;
    order = homes.map((h, i) => [Math.abs(h.x - C) * .6 + ((i * 7919) % 97) * 5, i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  }
  const all = n => svg.querySelectorAll(`.h[data-n="${n}"]`);
  // part: share of today's goal that is done, 0 to 1
  function set(part) {
    if (!svg) return;
    const n = part <= 0 ? 0 : Math.max(1, Math.round(Math.min(1, part) * order.length));
    if (n === lit) return;
    order.forEach((h, i) => all(h).forEach(g => { g.classList.toggle('on', i < n); g.classList.toggle('new', lit >= 0 && i >= lit && i < n); }));
    const lamps = svg.querySelectorAll('.lamp'); lamps.forEach((l, i) => l.classList.toggle('on', i < Math.floor(part * lamps.length + 1e-6)));
    box.classList.toggle('full', part >= 1); lit = n;
  }
  // a spark runs from the writing line to a house
  function spark(good = true) {
    if (!svg || calm || document.hidden) return;
    const h = homes[order[Math.max(0, Math.min(order.length - 1, good ? lit : 0))]], f = svg.querySelector('.fly'), c = document.createElementNS(NS, 'circle'), t0 = performance.now();
    c.setAttribute('r', 7); c.setAttribute('fill', good ? '#ffe9a8' : '#ff5c7a'); f.append(c);
    if (f.children.length > 6) f.firstChild.remove();
    const step = t => { const p = Math.min(1, (t - t0) / 620), e = p * p * (3 - 2 * p); c.setAttribute('cx', C + (h.x - C) * e); c.setAttribute('cy', 545 + (h.y - 545) * e - Math.sin(p * Math.PI) * 60); c.setAttribute('opacity', p > .85 ? (1 - p) / .15 : 1); if (p < 1 && c.isConnected) requestAnimationFrame(step); else c.remove(); };
    requestAnimationFrame(step);
  }
  function trip() { if (!box || calm) return; box.classList.remove('trip'); void box.offsetWidth; box.classList.add('trip'); }
  return { mount, set, spark, trip };
})();
