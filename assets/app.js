(() => {
const P = () => dash.params(), en = () => P().lang === 'en', T = (u, e) => (en() ? e : u);
const K = (i) => dash.colors[i % dash.colors.length], MUT = 'var(--cds-chart-muted)', FG = 'var(--color-fg)';
const num = (v) => (v === null || v === undefined || v === '' || isNaN(+v) ? null : +v);
const f = (v, d = 1, sg) => { const x = num(v); if (x === null) return '—'; let s = Math.abs(x).toFixed(d); const z = +s === 0; if (!en()) s = s.replace('.', ','); return (x < 0 && !z ? '−' : sg && !z ? '+' : '') + s; };
const MU = ['січень', 'лютий', 'березень', 'квітень', 'травень', 'червень', 'липень', 'серпень', 'вересень', 'жовтень', 'листопад', 'грудень'], MS = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];
const ME = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const mon = (m) => (en() ? ME : MU)[+m.slice(5) - 1] + ' ' + m.slice(0, 4);
const ms = (m) => (en() ? ME[+m.slice(5) - 1].slice(0, 3) : MS[+m.slice(5) - 1]) + ' ' + m.slice(0, 4);
const dt = (m) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1, 1));
const ok = (id) => { const d = dash.data(id); return d.status === 'ok' && Array.isArray(d.data) && d.data.length ? d.data : null; };
const done = (el) => el.classList.remove('dash-skeleton');
const mk = (t, txt, c) => { const e = document.createElement(t); if (txt !== undefined) e.textContent = txt; if (c) e.className = c; return e; };
const fail = (el, ids) => { const s = ids.map((i) => dash.data(i).status); if (s.includes('loading')) return; done(el); el.replaceChildren(mk('p', T('Дані не завантажилися. Оновіть сторінку.', 'The data did not load. Refresh the page.'), 'mut')); };
const word = {hike: ['підвищення', 'raising', '▲'], cut: ['зниження', 'cutting', '▼'], hold: ['пауза', 'on hold', '=']};

// controls: only listen and set classes / values
const root = document.querySelectorAll('.inf');
root.forEach((r) => { [0, 1, 2, 3, 4].forEach((i) => r.style.setProperty('--k' + i, K(i))); });
document.querySelectorAll('.inf [data-p]').forEach((b) => b.addEventListener('click', () => { dash.setParams({[b.dataset.p]: b.dataset.v}); if (b.dataset.p === 'lang') { try { localStorage.setItem('inf-lang', b.dataset.v); } catch (e) {} } sync(); }));
document.querySelectorAll('.inf [data-go]').forEach((b) => b.addEventListener('click', () => { document.querySelectorAll('#' + b.dataset.go).forEach((s) => s.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start'})); dash.setLink(b.dataset.go); }));
document.querySelectorAll('.inf [data-slide]').forEach((s) => s.addEventListener('input', () => dash.setParams({[s.dataset.slide]: +s.value})));
const WK = ['shelter', 'food', 'cafe', 'energy', 'transport', 'medical', 'clothes', 'fun', 'study'];
document.querySelectorAll('.inf [data-pre]').forEach((b) => b.addEventListener('click', () => { const v = b.dataset.pre.split(',').map(Number); dash.setParams(Object.fromEntries(WK.map((k, i) => ['w_' + k, v[i]]))); sync(); }));
function sync() {
  const p = P();
  root.forEach((r) => r.classList.toggle('L-en', p.lang === 'en'));
  document.querySelectorAll('.inf [data-p]').forEach((b) => { const on = String(p[b.dataset.p]) === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  document.querySelectorAll('.inf [data-slide]').forEach((s) => { if (document.activeElement !== s || +s.value !== +p[s.dataset.slide]) s.value = p[s.dataset.slide]; });
  const cur = WK.map((k) => p['w_' + k]).join(',');
  document.querySelectorAll('.inf [data-pre]').forEach((b) => { b.classList.toggle('on', b.dataset.pre === cur); b.setAttribute('aria-pressed', b.dataset.pre === cur); });
}
try { const l = localStorage.getItem('inf-lang'); if (l && l !== P().lang) dash.setParams({lang: l}); } catch (e) {}
dash.onData(sync);
dash.onData(() => { const d = ok('revs'), h = !d || !d.some((r) => r.n > 1); document.querySelectorAll('.inf [data-revs]').forEach((e) => { e.hidden = h; }); });

// headline text
const N = () => (ok('now') || [])[0];
const say = (name, fn) => dash.draw(name, (el) => { const n = N(); if (dash.data('now').status !== 'loading') done(el); el.textContent = n ? fn(n) : '—'; });
const pc = (v, d) => f(v, d) + '%', rng = (n) => f(n.lo, 2) + '–' + f(n.hi, 2) + '%';
const ph = {hike: ['її підвищує', 'raising it'], cut: ['її знижує', 'cutting it'], hold: ['тримає її без змін', 'holding it steady']};
say('l_cpi', (n) => pc(n.cpi_core)); say('l_pce', (n) => pc(n.pce_core)); say('l_cpim', (n) => mon(n.cpi_core_m)); say('l_pcem', (n) => mon(n.pce_core_m)); say('l_rate', rng);
say('l_phase', (n) => T(...ph[n.phase]));
const chg = (c) => (n) => mon(n[c + '_m']) + '; ' + (num(n[c + '_d']) === null ? '' : f(n[c + '_d'], 1, 1) + T(' п.п. за 3 місяці', ' pp in 3 months'));
say('k_cpi', (n) => pc(n.cpi_core)); say('k_cpi_d', chg('cpi_core')); say('k_pce', (n) => pc(n.pce_core)); say('k_pce_d', chg('pce_core'));
say('k_rate', rng); say('k_rate_d', (n) => (n.phase === 'hold' ? T('без змін з: ', 'unchanged since ') + ms(n.phase_start) : f(n.phase_move, 2, 1) + T(' п.п. від початку фази, ', ' pp since the phase began in ') + ms(n.phase_start)));
say('k_real', (n) => f(n.real, 2, 1)); say('k_spread', (n) => f(n.spread, 2, 1)); say('k_spread_d', (n) => mon(n.spread_m) + T(', п.п.', ', pp'));
say('s_mean', (n) => f(n.spread_mean, 2, 1)); say('s_now', (n) => f(n.spread, 2, 1));
const B = () => { const b = ok('brief'); return b && b[b.length - 1]; };
dash.draw('brief', (el) => { const b = B(); el.textContent = b ? (en() ? b.en : b.uk) : '—'; });
dash.draw('brief_m', (el) => { const b = B(); el.textContent = b ? ms(b.month) : '—'; });

// chart frame with tooltip
function frame(el, H, m, label) {
  done(el); el.replaceChildren();
  const W = Math.max(260, el.clientWidth);
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', label);
  const tip = mk('div', '', 'tip'); tip.style.display = 'none'; el.append(tip);
  const show = (x, y, head, rows) => {
    tip.replaceChildren(mk('strong', head));
    rows.forEach(([c, l, v]) => { const d = mk('div'), i = mk('i'); i.style.background = c || 'transparent'; d.append(i, mk('span', l), mk('b', v)); tip.append(d); });
    tip.style.display = ''; const k = el.clientWidth / W, w = tip.offsetWidth; let px = x * k + 14; if (px + w > el.clientWidth) px = x * k - w - 14;
    tip.style.left = Math.max(0, px) + 'px'; tip.style.top = Math.max(0, Math.min(y, H - tip.offsetHeight)) + 'px';
  };
  return {svg, W, H, m, show, hide: () => { tip.style.display = 'none'; }};
}
function yAxis(F, y, n = 5, d) {
  const t = y.ticks(n), g = F.svg.append('g');
  t.forEach((v) => {
    g.append('line').attr('x1', F.m.l).attr('x2', F.W - F.m.r).attr('y1', y(v)).attr('y2', y(v)).style('stroke', v === 0 ? 'var(--cds-chart-axis)' : 'var(--cds-chart-grid)');
    g.append('text').attr('x', F.m.l - 8).attr('y', y(v) + 4).attr('text-anchor', 'end').text(f(v, d ?? (t[1] - t[0] < 1 ? 1 : 0)));
  });
}
function xAxis(F, x) {
  const [a, b] = x.domain().map((q) => q.getUTCFullYear()), px = (F.W - F.m.l - F.m.r) / (b - a + 1), st = [1, 2, 4, 5, 10].find((s) => s * px > 44) || 10;
  for (let q = a; q <= b; q++) { const X = x(new Date(Date.UTC(q, 0, 1))); if (q % st === 0 && X >= F.m.l - 1 && X < F.W - F.m.r - 12) F.svg.append('text').attr('x', X).attr('y', F.H - F.m.b + 18).attr('text-anchor', 'middle').text(q); }
}
function hover(F, x, rows, fn) {
  const t = F.m.t, b = F.H - F.m.b, ln = F.svg.append('line').attr('y1', t).attr('y2', b).style('stroke', 'var(--cds-chart-reference)').style('display', 'none');
  const ts = rows.map((r) => +dt(r.month));
  F.svg.append('rect').attr('x', F.m.l).attr('y', t).attr('width', F.W - F.m.l - F.m.r).attr('height', b - t).style('fill', 'transparent')
    .on('pointermove pointerdown', (ev) => { const p = d3.pointer(ev, F.svg.node()), i = d3.bisectCenter(ts, +x.invert(p[0])), r = rows[i]; if (!r) return; const X = x(dt(r.month)); ln.attr('x1', X).attr('x2', X).style('display', ''); const [h, l] = fn(r); F.show(X, p[1], h, l); })
    .on('pointerleave', () => { ln.style('display', 'none'); F.hide(); });
}
const path = (F, rows, x, y, c, col, w = 2) => F.svg.append('path').attr('d', d3.line().defined((r) => num(r[c]) !== null).x((r) => x(dt(r.month))).y((r) => y(+r[c]))(rows)).style('fill', 'none').style('stroke', col).style('stroke-width', w).style('stroke-linejoin', 'round');
const end = (m) => { const d = dt(m); d.setUTCMonth(d.getUTCMonth() + 1); return d; };

// chart 1
dash.draw('c_rates', (el) => {
  const all = ok('yoy'), cy = ok('cycles'); if (!all || !cy) return fail(el, ['yoy', 'cycles']);
  const rows = +P().span >= 20 ? all : all.slice(-12 * +P().span), F = frame(el, 400, {l: 34, r: 14, t: 30, b: 28}, T('Core CPI, Core PCE і ставка ФРС', 'Core CPI, core PCE and the Fed rate'));
  const x = d3.scaleUtc([dt(rows[0].month), end(rows[rows.length - 1].month)], [F.m.l, F.W - F.m.r]);
  const vals = rows.flatMap((r) => [r.cpi_core, r.pce_core, r.ff]).filter((v) => v !== null), y = d3.scaleLinear([Math.min(0, d3.min(vals)), d3.max(vals) * 1.04], [F.H - F.m.b, F.m.t]);
  cy.forEach((c) => {
    const a = Math.max(x(dt(c.start)), F.m.l), b = x(end(c.end)); if (b <= F.m.l) return;
    if (c.kind !== 'hold') F.svg.append('rect').attr('x', a).attr('y', F.m.t).attr('width', b - a).attr('height', F.H - F.m.b - F.m.t).style('fill', `color-mix(in srgb, var(${c.kind === 'hike' ? '--color-bad' : '--color-ok'}) 11%, transparent)`);
    const s = word[c.kind][2] + ' ' + T(word[c.kind][0], word[c.kind][1]); const wide = b - a > s.length * 7;
    if (wide || (b - a > 12 && c.kind !== 'hold')) F.svg.append('text').attr('x', (a + b) / 2).attr('y', F.m.t - 10).attr('text-anchor', 'middle').text(wide ? s : word[c.kind][2]);
  });
  yAxis(F, y, 6); xAxis(F, x);
  F.svg.append('line').attr('x1', F.m.l).attr('x2', F.W - F.m.r).attr('y1', y(2)).attr('y2', y(2)).style('stroke', 'var(--cds-chart-reference)').style('stroke-dasharray', '4 4');
  F.svg.append('text').attr('x', F.W - F.m.r - 4).attr('y', y(2) + 15).attr('text-anchor', 'end').text(T('ціль 2%', '2% target'));
  F.svg.append('path').attr('d', d3.line().defined((r) => r.ff !== null).x((r) => x(dt(r.month))).y((r) => y(r.ff)).curve(d3.curveStepAfter)(rows)).style('fill', 'none').style('stroke', FG).style('stroke-width', 1.6);
  path(F, rows, x, y, 'cpi_core', K(0), 2.4); path(F, rows, x, y, 'pce_core', K(1), 2.4);
  rows.filter((r) => r.est && r.cpi_core !== null).forEach((r) => F.svg.append('circle').attr('cx', x(dt(r.month))).attr('cy', y(r.cpi_core)).attr('r', 4).style('fill', 'var(--color-bg)').style('stroke', K(0)).style('stroke-width', 2));
  cy.forEach((c, i) => { const r = rows.find((q) => q.month === c.start); if (!i || !r || r.ff === null) return; F.svg.append('circle').attr('cx', x(dt(r.month))).attr('cy', y(r.ff)).attr('r', 4.5).style('fill', FG).style('stroke', 'var(--color-bg)').style('stroke-width', 2); });
  hover(F, x, rows, (r) => { const c = cy.find((q) => q.start <= r.month && r.month <= q.end); return [mon(r.month), [[K(0), 'Core CPI' + (r.est ? T(' (оцінка)', ' (estimate)') : ''), f(r.cpi_core, 2) + (r.cpi_core === null ? '' : '%')], [K(1), 'Core PCE', f(r.pce_core, 2) + (r.pce_core === null ? '' : '%')], [FG, T('Ставка', 'Rate'), f(r.ff, 2) + (r.ff === null ? '' : '%')]].concat(c ? [['', T('Фаза', 'Phase'), T(word[c.kind][0], word[c.kind][1])]] : [])]; });
});
dash.draw('t_cycles', (tb) => {
  const d = ok('cycles'); tb.replaceChildren(); if (!d) return;
  d.slice().reverse().forEach((c) => { const tr = tb.insertRow(); tr.dataset.key = c.id; const w = word[c.kind];
    tr.insertCell().textContent = `${w[2]} ${T(w[0], w[1])}, ${ms(c.start)} – ${c.open ? T('триває', 'ongoing') : ms(c.end)}`;
    [[c.months, 0], [c.rate0, 2], [c.rate1, 2], [c.cpi0, 1], [c.cpi1, 1], [c.pce0, 1], [c.pce1, 1]].forEach(([v, q]) => { tr.insertCell().textContent = f(v, q); }); });
});

// chart 2
const parts = () => [['shelter', K(0), T('житло', 'shelter')], ['medical', K(1), T('медицина', 'medical')], ['transport', K(2), T('авто і транспорт', 'cars, transport')], ['foodaway', K(3), T('кафе', 'eating out')], ['assets', K(4), T('інвестпослуги, софт', 'investment, software')], ['other', MUT, T('інше', 'other')]];
dash.draw('c_spread', (el) => {
  const d = ok('gap'); if (!d) return fail(el, ['gap']);
  const thr = +P().thr, F = frame(el, 280, {l: 40, r: 14, t: 12, b: 28}, T('Спред Core CPI мінус Core PCE', 'Core CPI minus core PCE'));
  const x = d3.scaleUtc([dt(d[0].month), end(d[d.length - 1].month)], [F.m.l, F.W - F.m.r]), ex = d3.extent(d, (r) => r.spread), y = d3.scaleLinear([Math.min(-1.05, ex[0]), Math.max(1.1, ex[1])], [F.H - F.m.b, F.m.t]);
  yAxis(F, y, 5); xAxis(F, x);
  const bw = Math.max(1, (F.W - F.m.l - F.m.r) / d.length - .6);
  F.svg.append('g').selectAll('rect').data(d).join('rect').attr('x', (r) => x(dt(r.month))).attr('width', bw).attr('y', (r) => Math.min(y(0), y(r.spread))).attr('height', (r) => Math.abs(y(r.spread) - y(0))).style('fill', (r) => (r.spread > 0 ? K(0) : K(1))).style('opacity', (r) => (Math.abs(r.spread) >= thr ? 1 : .3));
  [thr, -thr].forEach((v) => F.svg.append('line').attr('x1', F.m.l).attr('x2', F.W - F.m.r).attr('y1', y(v)).attr('y2', y(v)).style('stroke', 'var(--cds-chart-reference)').style('stroke-dasharray', '4 4'));
  hover(F, x, d, (r) => [mon(r.month), [[r.spread > 0 ? K(0) : K(1), T('Спред, п.п.', 'Spread, pp'), f(r.spread, 2, 1)]]]);
});
dash.draw('c_parts', (el) => {
  const d = ok('gap'); if (!d) return fail(el, ['gap']);
  const ps = parts(), F = frame(el, 320, {l: 40, r: 14, t: 12, b: 28}, T('Внески статей у спред', 'Contributions to the spread'));
  const st = d3.stack().keys(ps.map((p) => p[0])).offset(d3.stackOffsetDiverging)(d);
  const x = d3.scaleUtc([dt(d[0].month), end(d[d.length - 1].month)], [F.m.l, F.W - F.m.r]), y = d3.scaleLinear([d3.min(st, (s) => d3.min(s, (q) => q[0])), d3.max(st, (s) => d3.max(s, (q) => q[1]))], [F.H - F.m.b, F.m.t]).nice();
  yAxis(F, y, 6); xAxis(F, x); const bw = Math.max(1, (F.W - F.m.l - F.m.r) / d.length - .5);
  st.forEach((s, i) => F.svg.append('g').style('fill', ps[i][1]).selectAll('rect').data(s).join('rect').attr('x', (q) => x(dt(q.data.month))).attr('width', bw).attr('y', (q) => y(q[1])).attr('height', (q) => Math.max(0, y(q[0]) - y(q[1]))));
  path(F, d, x, y, 'spread', 'var(--color-bg)', 4); path(F, d, x, y, 'spread', FG, 1.8);
  hover(F, x, d, (r) => [mon(r.month), [[FG, T('Спред, п.п.', 'Spread, pp'), f(r.spread, 2, 1)]].concat(ps.map((p) => [p[1], p[2], f(r[p[0]], 2, 1)]))]);
});
dash.draw('t_ep', (tb) => {
  const q = dash.data('episodes'); tb.replaceChildren(); if (q.status !== 'ok') return;
  if (!q.data.length) { const c = tb.insertRow().insertCell(); c.colSpan = 9; c.textContent = T('За 20 років таких епізодів довших за три місяці не було.', 'No such episode lasted three months in 20 years.'); return; }
  q.data.slice().reverse().forEach((e) => { const tr = tb.insertRow(); tr.dataset.key = e.start; tr.insertCell().textContent = ms(e.start) + ' – ' + ms(e.end); ['avg', 'peak', 'shelter', 'medical', 'transport', 'foodaway', 'assets', 'other'].forEach((k) => { tr.insertCell().textContent = f(e[k], 2, 1); }); });
});

// basket
const cats = () => [['shelter', K(0), T('Житло', 'Shelter')], ['medical', K(1), T('Медицина', 'Medical care')], ['transserv', K(2), T('Транспортні послуги', 'Transport services')], ['food_away', K(3), T('Кафе і ресторани', 'Eating out')], ['food_home', K(4), T('Продукти', 'Groceries')], ['energy', K(5), T('Енергія', 'Energy')], ['newcars', K(6), T('Нові авто', 'New cars')], ['usedcars', K(7), T('Вживані авто', 'Used cars')], ['other', MUT, T('Решта', 'Everything else')]];
const bk = () => { const d = ok('basket'); if (!d) return null; const r = d.filter((q) => num(q.c_shelter) !== null && num(q.e_shelter) !== null); return r[Math.round(+P().yr / 100 * (r.length - 1))]; };
dash.draw('yr_l', (el) => { const r = bk(); el.textContent = r ? mon(r.month) : '—'; });
dash.draw('c_basket', (el) => {
  const r = bk(); if (!r) return fail(el, ['basket']);
  const F = frame(el, 150, {l: 40, r: 2, t: 8, b: 4}, T('Склад кошиків CPI і PCE', 'CPI and PCE baskets')), x = d3.scaleLinear([0, 100], [F.m.l, F.W - F.m.r]);
  [['c_', 'CPI', 10], ['e_', 'PCE', 80]].forEach(([p, n, y]) => {
    F.svg.append('text').attr('x', 0).attr('y', y + 34).style('fill', FG).style('font-weight', 500).text(n); let a = 0;
    cats().forEach(([k, c, l]) => { const v = num(r[p + k]), X = x(a), w = x(a + v) - X; a += v;
      F.svg.append('rect').attr('x', X).attr('y', y).attr('width', Math.max(0, w - 2)).attr('height', 58).attr('rx', 3).style('fill', c).on('pointermove pointerdown', (ev) => F.show(d3.pointer(ev, F.svg.node())[0], y, l, [[c, n, f(v) + '%']])).on('pointerleave', F.hide);
      const s = f(v, 0) + '%'; if (w > 40) { const tx = F.svg.append('text').attr('x', X + (w - 2) / 2).attr('y', y + 34).attr('text-anchor', 'middle').style('pointer-events', 'none').style('fill', '#fff').style('font-weight', 600).style('paint-order', 'stroke').style('stroke', 'rgba(0,0,0,.45)').style('stroke-width', 3).text(w > l.length * 7.5 + 45 ? l + ' ' + s : s); } });
  });
});
dash.draw('t_basket', (tb) => {
  const r = bk(); tb.replaceChildren(); if (!r) return;
  cats().forEach(([k, c, l]) => { const tr = tb.insertRow(), a = tr.insertCell(), i = mk('i'); i.style.cssText = `display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:8px;vertical-align:-1px;background:${c}`; a.append(i, l);
    ['c_', 'e_'].forEach((p) => { const s = mk('span', f(r[p + k])); s.dataset.source = 'basket'; s.dataset.field = p + k; s.dataset.where = 'month=' + r.month; tr.insertCell().append(s); }); });
});
function line(el, rows, defs, H, label, zero) {
  const F = frame(el, H, {l: 38, r: 14, t: 10, b: 28}, label), x = d3.scaleUtc([dt(rows[0].month), end(rows[rows.length - 1].month)], [F.m.l, F.W - F.m.r]);
  const v = rows.flatMap((r) => defs.map((d) => num(r[d[0]]))).filter((q) => q !== null), lo = d3.min(v), hi = d3.max(v), pad = (hi - lo) * .08 || 1;
  const y = d3.scaleLinear([zero ? Math.min(0, lo - pad) : Math.max(0, lo - pad), hi + pad], [F.H - F.m.b, F.m.t]);
  yAxis(F, y, 5); xAxis(F, x); defs.forEach((d) => path(F, rows, x, y, d[0], d[1], d[3] || 2));
  hover(F, x, rows, (r) => [mon(r.month), defs.map((d) => [d[1], d[2], f(r[d[0]], 1) + (num(r[d[0]]) === null ? '' : '%')])]);
}
const CP = {shelter: 'cpi_shelter', food_home: 'cpi_foodhome', meat: 'cpi_meat', food_away: 'cpi_foodaway', medical: 'cpi_medical', transserv: 'cpi_transserv', newcars: 'cpi_newcars', usedcars: 'cpi_usedcars', energy: 'cpi_energy'};
dash.draw('c_catp', (el) => { const d = ok('yoy'); if (!d) return fail(el, ['yoy']); line(el, d, [['cpi_core', MUT, 'Core CPI', 1.6], [CP[P().cat] || 'cpi_shelter', K(0), T('Ця стаття', 'This category'), 2.2]], 264, T('Зміна ціни статті', 'Category price change'), true); });
dash.draw('c_catw', (el) => { const d = ok('basket'); if (!d) return fail(el, ['basket']); const c = P().cat, has = num(d[20]['e_' + c]) !== null; line(el, d, [['c_' + c, K(0), 'CPI']].concat(has ? [['e_' + c, K(1), 'PCE']] : []), 240, T('Вага статті', 'Category weight')); });
dash.draw('heat', (el) => {
  const d = ok('cats'), cy = ok('cycles'); if (!d || !cy) return fail(el, ['cats', 'cycles']);
  const M = P().metric, L = [['shelter', 'Житло', 'Shelter'], ['rent', 'оренда', 'rent', 1], ['oer', 'умовна оренда власників', 'owners’ equivalent rent', 1], ['food_home', 'Продукти', 'Groceries'], ['meat', 'м’ясо, риба, яйця', 'meat, fish, eggs', 1], ['food_away', 'Кафе і ресторани', 'Eating out'], ['medical', 'Медицина', 'Medical care'], ['transserv', 'Транспортні послуги', 'Transport services'], ['carins', 'автострахування', 'car insurance', 1], ['newcars', 'Нові авто', 'New cars'], ['usedcars', 'Вживані авто', 'Used cars'], ['energy', 'Енергія', 'Energy'], ['gasoline', 'бензин', 'petrol', 1]];
  const tb = mk('table'), h = tb.createTHead().insertRow(); h.append(mk('th', T('Стаття', 'Category')), mk('th', T('Усі 20 років', 'All 20 years')));
  cy.forEach((c) => { const t = mk('th'); t.append(word[c.kind][2] + ' ' + c.start.slice(2).replace('-', '.').replace(/(\d+)\.(\d+)/, '$2.$1'), mk('br'), '– ' + (c.open ? T('тепер', 'now') : c.end.slice(5) + '.' + c.end.slice(2, 4))); h.append(t); });
  const b = tb.createTBody();
  L.forEach(([k, u, e, sub]) => { const tr = b.insertRow(), c0 = tr.insertCell(); c0.textContent = T(u, e); if (sub) c0.className = 'in'; const base = num(d.find((r) => r.cat === k && r.phase === 0)[M]);
    [{id: 0}].concat(cy).forEach((c) => { const v = num(d.find((r) => r.cat === k && r.phase === c.id)[M]), td = tr.insertCell(), s = mk('span', f(v, 1)); s.dataset.source = 'cats'; s.dataset.field = M; s.dataset.where = `cat=${k}&phase=${c.id}`; td.append(s);
      if (v === null) return; const z = M === 'price' ? v - 2 : c.id ? (v / base - 1) * 20 : 0, p = Math.min(1, Math.abs(z) / 8) * 50; td.style.background = `color-mix(in srgb, ${z > 0 ? (M === 'price' ? 'var(--color-bad)' : K(0)) : (M === 'price' ? 'var(--color-ok)' : K(1))} ${p.toFixed(0)}%, transparent)`; }); });
  done(el); el.replaceChildren(tb);
});
const IT = {all: ['Усе разом (CPI)', 'Everything (CPI)'], rent: ['Оренда', 'Rent'], beef: ['Яловичина', 'Beef'], eggs: ['Яйця', 'Eggs'], dairy: ['Молочне', 'Dairy'], foodhome: ['Продукти разом', 'All groceries'], foodaway: ['Кафе і ресторани', 'Eating out'], electricity: ['Електрика', 'Electricity'], gasoline: ['Бензин', 'Petrol'], carins: ['Автострахування', 'Car insurance'], carrepair: ['Ремонт авто', 'Car repair'], airfare: ['Авіаквитки', 'Air fares'], newcars: ['Нові авто', 'New cars'], usedcars: ['Вживані авто', 'Used cars'], medserv: ['Лікарі та лікарні', 'Doctors, hospitals'], meddrugs: ['Ліки', 'Medicines'], apparel: ['Одяг', 'Clothing'], educomm: ['Навчання і зв’язок', 'Education, phone'], recreation: ['Дозвілля', 'Recreation']};
dash.draw('c_prices', (el) => {
  const q = ok('prices'); if (!q) return fail(el, ['prices']);
  const d = q.slice().sort((a, b) => b.change - a.change), rh = 27, F = frame(el, d.length * rh + 8, {l: 138, r: 56, t: 4, b: 4}, T('Зміна цін', 'Price change'));
  const lo = Math.min(0, d3.min(d, (r) => r.change)), x = d3.scaleLinear([lo, Math.max(1, d3.max(d, (r) => r.change))], [F.m.l + (lo < 0 ? 46 : 0), F.W - F.m.r]);
  d.forEach((r, i) => { const y = i * rh + 6, me = r.item === 'all', n = T(...IT[r.item]);
    F.svg.append('text').attr('x', F.m.l - 10).attr('y', y + 14).attr('text-anchor', 'end').style('fill', FG).style('font-weight', me ? 600 : 400).text(n);
    F.svg.append('rect').attr('x', Math.min(x(0), x(r.change))).attr('y', y).attr('width', Math.abs(x(r.change) - x(0))).attr('height', 19).attr('rx', 3).style('fill', me ? FG : K(0)).on('pointermove pointerdown', (ev) => F.show(d3.pointer(ev, F.svg.node())[0], y, n, [['', ms(r.from) + ' → ' + ms(r.to), f(r.change, 1, 1) + '%'], ['', T('було $100, стало', '$100 became'), '$' + Math.round(100 + r.change)]])).on('pointerleave', F.hide);
    F.svg.append('text').attr('x', r.change < 0 ? x(r.change) - 6 : x(r.change) + 6).attr('y', y + 14).attr('text-anchor', r.change < 0 ? 'end' : 'start').style('fill', FG).text(f(r.change, 0, 1) + '%'); });
});

// personal
const last = () => { const d = ok('mine'); return d && d[d.length - 1]; };
const me = (n, k, fn) => dash.draw(n, (el) => { const r = last(); el.textContent = r && num(r[k]) !== null ? fn(r[k]) : '—'; if (r) el.dataset.where = 'month=' + r.month; });
me('m_me', 'mine', pc); me('m_of', 'official', pc); const usd = (v) => '$' + Math.round(v); me('m_cost', 'cost', usd); me('m_cost0', 'cost_official', usd);
WK.forEach((k) => dash.draw('sv_' + k, (el) => { const p = P(), t = WK.reduce((s, q) => s + +p['w_' + q], 0); el.textContent = t ? Math.round(p['w_' + k] / t * 100) + '%' : '—'; }));
dash.draw('c_mine', (el) => { const d = ok('mine'); if (!d) return fail(el, ['mine']); line(el, d, [['official', MUT, T('Загальний CPI', 'All-items CPI')], ['mine', K(0), T('Ваш кошик', 'Your basket'), 2.4]], 260, T('Особиста та офіційна інфляція', 'Personal and official inflation'), true); });

// rent lag
const months = (n) => { if (en()) return n + (n === 1 ? ' month' : ' months'); const a = n % 10, b = n % 100; return n + (a === 1 && b !== 11 ? ' місяць' : a > 1 && a < 5 && (b < 12 || b > 14) ? ' місяці' : ' місяців'); };
dash.draw('lag_l', (el) => { const d = ok('lag'), r = d && d[+P().lag]; el.textContent = months(+P().lag) + (r ? T(', збіг ', ', fit ') + f(r.corr, 2) : ''); });
dash.draw('lag_best', (el) => { const d = ok('lag'); if (!d) { el.textContent = '—'; return; } const b = d.reduce((p, q) => (q.corr > p.corr ? q : p)); el.textContent = months(b.lag) + T(' (кореляція ', ' (correlation ') + f(b.corr, 2) + ')'; });
dash.draw('c_lag', (el) => {
  const d = ok('yoy'); if (!d) return fail(el, ['yoy']); const L = +P().lag, add = (m, n) => { const q = dt(m); q.setUTCMonth(q.getUTCMonth() + n); return q.toISOString().slice(0, 7); };
  const at = Object.fromEntries(d.map((r) => [r.month, r])), n = d.length + L, rows = []; for (let i = 0; i < n; i++) { const m = add(d[0].month, i); rows.push({month: m, s: at[m] ? at[m].cpi_shelter : null, h: at[add(m, -L)] ? at[add(m, -L)].hpi : null}); }
  while (rows.length && rows[rows.length - 1].s === null && rows[rows.length - 1].h === null) rows.pop();
  const F = frame(el, 300, {l: 40, r: 40, t: 22, b: 28}, T('Житло в CPI та зсунуті ціни на будинки', 'CPI shelter and shifted house prices')), x = d3.scaleUtc([dt(rows[0].month), end(rows[rows.length - 1].month)], [F.m.l, F.W - F.m.r]);
  // both lines are standardised so one axis serves both
  const z = (k) => { const v = rows.map((r) => r[k]).filter((q) => q !== null), a = d3.mean(v), b = d3.deviation(v); rows.forEach((r) => { r['z' + k] = r[k] === null ? null : (r[k] - a) / b; }); }; z('s'); z('h');
  const v = rows.flatMap((r) => [r.zs, r.zh]).filter((q) => q !== null), y = d3.scaleLinear(d3.extent(v), [F.H - F.m.b, F.m.t]).nice();
  F.svg.append('line').attr('x1', F.m.l).attr('x2', F.W - F.m.r).attr('y1', y(0)).attr('y2', y(0)).style('stroke', 'var(--cds-chart-axis)');
  xAxis(F, x); path(F, rows, x, y, 'zh', K(2), 2.2); path(F, rows, x, y, 'zs', K(0), 2.2);
  hover(F, x, rows, (r) => [mon(r.month), [[K(0), T('Житло в CPI', 'CPI shelter'), f(r.s) + (r.s === null ? '' : '%')], [K(2), T('Будинки, ', 'Houses, ') + ms(add(r.month, -L)), f(r.h) + (r.h === null ? '' : '%')]]]);
});

// signals
dash.draw('t_sig', (tb) => {
  const d = ok('signals'); tb.replaceChildren(); if (!d) return;
  const S = {
    gap: [T('Core CPI проти Core PCE', 'Core CPI vs core PCE'), (v) => (v < -.2 ? T('PCE гарячіший за CPI. ФРС бачить більшу проблему, ніж новини про CPI, тож ставка може лишатися високою довше, ніж очікують за CPI.', 'PCE runs hotter than CPI. The Fed sees a bigger problem than CPI headlines suggest, so rates may stay higher than CPI alone implies.') : v > .5 ? T('CPI помітно вищий. Частину тепла створює житло, а для ФРС картина спокійніша.', 'CPI is well above PCE. Some of that heat is shelter; the Fed sees a calmer picture.') : T('Обидва індекси розповідають майже ту саму історію.', 'Both gauges tell much the same story.'))],
    pace: [T('Core PCE: темп за 3 місяці проти річного', 'Core PCE: 3-month pace vs 12-month'), (v) => (v > .25 ? T('Ціни прискорюються: річний показник ще не показав усього.', 'Prices are speeding up: the annual rate has yet to show it all.') : v < -.25 ? T('Ціни сповільнюються: річний показник дивиться в минуле.', 'Prices are slowing: the annual rate looks backwards.') : T('Темп рівний, різких змін немає.', 'The pace is steady.'))],
    split: [T('Послуги проти товарів (Core CPI)', 'Services vs goods (core CPI)'), (v) => (v > 2 ? T('Інфляцію тримають послуги, а вони залежать від зарплат і дешевшають повільно.', 'Services hold inflation up; they follow wages and cool slowly.') : v < 0 ? T('Гарячіші товари: шукайте причину в поставках, митах або попиті на авто.', 'Goods run hotter: look to supply, tariffs or car demand.') : T('Послуги й товари дорожчають подібно.', 'Goods and services rise at similar rates.'))],
    rent: [T('Ціни на будинки проти житла в CPI', 'House prices vs CPI shelter'), (v) => (v < -1 ? T('Ринок холодніший за індекс. За історією лагу це натяк, що житло в CPI може сповільнитися.', 'The market is cooler than the index. If the lag holds, CPI shelter may slow.') : v > 2 ? T('Ринок гарячіший за індекс: житло в CPI може прискоритися через рік-півтора.', 'The market is hotter than the index: CPI shelter may pick up in a year or so.') : T('Ринок і індекс близькі.', 'Market and index are close.'))],
    market: [T('Ринковий Core PCE проти звичайного', 'Market-based vs regular core PCE'), (v) => (Math.abs(v) > .25 ? T('Розрахункові ціни викривлюють картину, дивіться на ринковий варіант.', 'Imputed prices distort the picture; watch the market-based version.') : T('Розрахункові ціни мало впливають: інфляцію видно і в тому, за що справді платять.', 'Imputed prices matter little: inflation shows in what people actually pay.'))],
    head: [T('Загальний PCE проти базового', 'Headline vs core PCE'), (v) => (v > .3 ? T('Їжа та енергія додають зверху. Люди відчувають більшу інфляцію, ніж показує базова.', 'Food and energy add on top. People feel more inflation than core shows.') : v < -.3 ? T('Їжа та енергія тягнуть униз, базова інфляція стійкіша, ніж здається.', 'Food and energy pull down; core is stickier than it looks.') : T('Їжа та енергія майже не змінюють картини.', 'Food and energy change little.'))],
    real: [T('Ставка ФРС проти Core PCE', 'Fed rate vs core PCE'), (v) => (v < 0 ? T('Реальна ставка від’ємна: політика підігріває економіку.', 'The real rate is negative: policy is stimulating.') : v < 1.2 ? T('Реальна ставка близька до нейтральної: гальмо натиснуте лише трохи.', 'The real rate is near neutral: the brake is only lightly on.') : T('Реальна ставка висока: політика стримує економіку.', 'The real rate is high: policy is restraining the economy.'))]
  };
  d.forEach((r) => { const s = S[r.id], tr = tb.insertRow(); tr.dataset.key = r.id; const a = tr.insertCell(); a.className = 'w'; a.textContent = s[0]; tr.insertCell().textContent = f(r.a, 2); tr.insertCell().textContent = f(r.b, 2); tr.insertCell().textContent = f(r.diff, 2, 1); const w = tr.insertCell(); w.className = 'w'; w.textContent = s[1](r.diff); });
});
dash.draw('rev_note', (el) => { const d = ok('revs'); if (!d) { el.textContent = '—'; return; } const c = d.filter((r) => Math.abs(r.diff) >= .05), s = d.map((r) => r.first_on).sort()[0]; el.textContent = T('Сторінка запам’ятовує річний Core PCE при кожному оновленні й показує, як BEA змінює минуле. Журнал ведеться з ', 'The page records annual core PCE at every update and shows how BEA rewrites the past. The log began on ') + s.split('-').reverse().join('.') + '. ' + (c.length ? '' : d.some((r) => r.n > 1) ? T('Помітних ревізій відтоді ще не було.', 'No notable revisions since then.') : T('Перше порівняння з’явиться після наступного оновлення.', 'The first comparison appears after the next update.')); });
dash.draw('t_rev', (tb) => { const d = ok('revs'); tb.replaceChildren(); if (!d) return; d.filter((r) => r.n > 1).slice(0, 12).forEach((r) => { const tr = tb.insertRow(); tr.dataset.key = r.month; tr.insertCell().textContent = ms(r.month); tr.insertCell().textContent = f(r.first, 2); tr.insertCell().textContent = f(r.last, 2); tr.insertCell().textContent = f(r.diff, 2, 1); }); });
})();
