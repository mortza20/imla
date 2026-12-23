// Photos for sentences: the lead picture of the Wikipedia article on a concrete noun. Loaded online, nothing is stored but links.
window.Pics = (() => {
  const API = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=pageimages|pageprops|info&inprop=url&ppprop=disambiguation&piprop=thumbnail&pithumbsize=500&titles=';
  const on = !window.claude?.use && !!window.NOUNS;           // the Claude page cannot load outside pictures
  const load = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  let memo = load('imla:pics2'), off = load('imla:nopics');
  const base = w => [w, w.replace(/s$/, ''), w.replace(/es$/, ''), w.replace(/ies$/, 'y')].find(x => NOUNS.has(x));
  // last noun first: the end of an English sentence usually carries its picture
  const words = en => !on ? [] : [...new Set((en.toLowerCase().match(/[a-z]+/g) || []).map(base).filter(Boolean))].filter(w => !off[w] && memo[w] !== 0).sort((a, b) => b.length - a.length);
  async function get(w) {
    if (w in memo) return memo[w] || null;
    const j = await (await fetch(API + encodeURIComponent(w[0].toUpperCase() + w.slice(1)))).json(), p = j.query?.pages?.[0];
    const ok = p?.thumbnail && !p.pageprops && /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(p.thumbnail.source) && /^https:\/\/en\.wikipedia\.org\//.test(p.fullurl);
    const ks = Object.keys(memo); if (ks.length > 500) for (const k of ks.slice(0, 100)) delete memo[k];
    memo[w] = ok ? { src: p.thumbnail.source, page: p.fullurl, title: p.title, w } : 0; keep('imla:pics2', memo); return memo[w] || null;
  }
  async function find(en) { for (const w of words(en).slice(0, 3)) { try { const p = await get(w); if (p) return p; } catch { return null; } } return null; }
  return { on, words, find, get, base: w => on ? base(w) : null, hide(w) { off[w] = 1; keep('imla:nopics', off); } };
})();
