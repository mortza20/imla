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
  // A drawn symbol for nearly every word, abstract ones included. label: the related word it was drawn for
  function symbol(w) {
    const v = !window.claude?.use && Object.hasOwn(window.SYMBOLS || {}, w) && SYMBOLS[w]; if (!v) return null;
    const [id, label = ''] = v.split(':'); return { src: `https://static.arasaac.org/pictograms/${id}/${id}_500.png`, label };
  }
  return { on, get, symbol, base: w => on ? base(w) : null };
})();
