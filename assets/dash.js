// Small runtime: loads data/*.csv|json, runs the calculations in calc.js and the drawings in app.js.
(() => {
  const FILES = {monthly: 'data/monthly.csv', weights: 'data/weights.csv', vintages: 'data/vintages.csv', brief: 'data/brief.json', profiles: 'data/profiles.csv'};
  const P = {lang: 'uk', span: '20', thr: '0.5', base: '2020-01', lag: 0, cat: 'shelter', metric: 'price', yr: 100,
    w_shelter: 28, w_food: 10, w_cafe: 7, w_energy: 8, w_transport: 9, w_medical: 10, w_clothes: 3, w_fun: 6, w_study: 5, w_goods: 14};
  const raw = {}, calcs = {}, cache = {}, draws = {}, listeners = [];
  let booted = false;
  const none = (status, calc) => ({status, data: calc ? null : []});
  const parse = (t) => { const L = t.trim().split(/\r?\n/), h = L[0].split(','); return L.slice(1).map((l) => { const c = l.split(','); return Object.fromEntries(h.map((k, i) => [k, c[i] === '' || c[i] === undefined ? null : c[i]])); }); };
  function data(id) {
    if (id in FILES) return raw[id] || none('loading');
    const c = calcs[id]; if (!c) return none('missing');
    if (cache[id]) return cache[id];
    const inp = c.inputs.map(data), bad = inp.find((d) => d.status !== 'ok');
    if (bad) return none(bad.status, true);
    try { return (cache[id] = {status: 'ok', data: c.fn(...inp.map((d) => d.data))}); } catch (e) { console.error(id, e); return (cache[id] = none('error', true)); }
  }
  const drawOne = (n) => document.querySelectorAll(`[data-draw="${n}"]`).forEach((el) => { try { draws[n](el); } catch (e) { console.error(n, e); } });
  const hidden = (el) => el.closest('[hidden]');
  function run() {
    listeners.forEach((f) => { try { f(); } catch (e) { console.error(e); } });
    document.querySelectorAll('[data-draw]').forEach((el) => { const f = draws[el.dataset.draw]; if (f && !hidden(el)) { try { f(el); } catch (e) { console.error(el.dataset.draw, e); } } });
  }
  let queued = 0;
  const later = () => { if (booted && !queued) queued = requestAnimationFrame(() => { queued = 0; run(); }); };
  window.dash = {
    colors: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `var(--series-${i + 1})`),
    data, params: () => ({...P}),
    setParams: (o) => { Object.assign(P, o); Object.keys(calcs).forEach((k) => { if (/dash\.params\(/.test(calcs[k].fn.toString())) delete cache[k]; }); if (o.lang) document.documentElement.lang = P.lang; later(); },
    calc: (id, o) => { calcs[id] = o; },
    draw: (n, f) => { if (f) draws[n] = f; else drawOne(n); },
    onData: (f) => { listeners.push(f); f(); },
    setLink: (n) => history.replaceState(null, '', '#' + n)
  };
  addEventListener('DOMContentLoaded', async () => {
    await Promise.all(Object.entries(FILES).map(async ([id, url]) => {
      try { const r = await fetch(url, {cache: 'no-cache'}); if (!r.ok) throw Error(r.status); raw[id] = {status: 'ok', data: url.endsWith('json') ? await r.json() : parse(await r.text())}; } catch (e) { console.error(url, e); raw[id] = none('error'); }
    }));
    booted = true; run();
    let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; later(); } });
    if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  });
})();
