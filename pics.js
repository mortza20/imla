// Photos for the word card: the lead picture of the Wikipedia article on a concrete noun. Loaded online, nothing is stored but links.
window.Pics = (() => {
  const API = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=pageimages|pageprops|info&inprop=url&ppprop=disambiguation&piprop=thumbnail&pithumbsize=500&titles=';
  const OK = /^https:\/\/(upload|thumb)\.wikimedia\.org\//;
  const on = !window.claude?.use && !!window.NOUNS;           // the Claude page cannot load outside pictures
  const load = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  let memo = load('imla:pics3');
  const base = w => [w, w.replace(/s$/, ''), w.replace(/es$/, ''), w.replace(/ies$/, 'y')].find(x => NOUNS.has(x));
  async function get(w) {
    if (w in memo) return memo[w] || null;
    const j = await (await fetch(API + encodeURIComponent(w[0].toUpperCase() + w.slice(1)))).json(), p = j.query?.pages?.[0];
    const ok = p?.thumbnail && !p.pageprops && OK.test(p.thumbnail.source) && /^https:\/\/en\.wikipedia\.org\//.test(p.fullurl);
    const ks = Object.keys(memo); if (ks.length > 500) for (const k of ks.slice(0, 100)) delete memo[k];
    memo[w] = ok ? { src: p.thumbnail.source, page: p.fullurl, title: p.title, w } : 0; keep('imla:pics3', memo); return memo[w] || null;
  }
  // The lead photo plus up to two more from the same article
  async function album(w) {
    const p = await get(w); if (!p) return [];
    const out = [{ ...p }];
    try {
      const j = await (await fetch('https://en.wikipedia.org/api/rest_v1/page/media-list/' + encodeURIComponent(p.title.replace(/ /g, '_')))).json();
      for (const m of j.items || []) {
        if (out.length > 2) break;
        const s = m.srcset?.[0]?.src; if (m.type !== 'image' || m.leadImage || !m.showInGallery || !s || !/\.jpe?g/i.test(m.title)) continue;
        const u = s.startsWith('//') ? 'https:' + s : s; if (OK.test(u)) out.push({ ...p, src: u });
      }
    } catch { /* the lead photo is enough */ }
    return out;
  }
  return { on, album, base: w => on ? base(w) : null };
})();
