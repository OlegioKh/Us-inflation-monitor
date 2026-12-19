// Calculations. Each fn is self-contained: readers see its text in Sources.
dash.calc('yoy', {
  inputs: ['monthly'],
  title: 'Річні темпи, % · 12-month changes, %',
  description: 'Зміна кожного індексу за 12 місяців. Пропущений жовтень 2025 у CPI заповнено середнім геометричним сусідніх місяців; такі точки мають est = 1. · 12-month change of every index; the missing October 2025 CPI is the geometric mean of its neighbours and flagged est = 1.',
  fn: (monthly) => {
    const num = (v) => (v === null || v === undefined || v === '' ? null : +v);
    const cols = Object.keys(monthly[0]).filter((c) => /^(cpi_|pce_|p_|hpi)/.test(c));
    const lev = {}, est = {};
    cols.forEach((c) => {
      lev[c] = monthly.map((r) => num(r[c])); est[c] = {};
      lev[c].forEach((v, i) => {
        const a = lev[c][i - 1], b = lev[c][i + 1];
        if (v === null && a && b && i < monthly.length - 1) { lev[c][i] = Math.sqrt(a * b); est[c][i] = 1; }
      });
    });
    const r3 = (v) => (v === null ? null : Math.round(v * 1000) / 1000);
    const out = [];
    for (let i = 12; i < monthly.length; i++) {
      const o = {month: monthly[i].month, ff: num(monthly[i].fedfunds), lo: num(monthly[i].target_lo), hi: num(monthly[i].target_hi)};
      cols.forEach((c) => { const a = lev[c][i], b = lev[c][i - 12]; o[c] = a && b ? r3((a / b - 1) * 100) : null; });
      o.est = est.cpi_core[i] || est.cpi_core[i - 12] ? 1 : 0;
      o.spread = o.cpi_core === null || o.pce_core === null ? null : r3(o.cpi_core - o.pce_core);
      ['cpi_core', 'pce_core'].forEach((c) => { const a = lev[c][i], b = lev[c][i - 3]; o[c + '_3m'] = a && b ? r3((Math.pow(a / b, 4) - 1) * 100) : null; });
      o.real = o.pce_core === null ? null : r3((o.hi + o.lo) / 2 - o.pce_core);
      out.push(o);
    }
    return out;
  }
});

dash.calc('cycles', {
  inputs: ['monthly', 'yoy'],
  title: 'Фази ставки ФРС · Fed rate phases',
  description: 'Зміни верхньої межі цільової ставки в один бік із перервами до 12 місяців — це одна фаза; між ними пауза. Фаза триває, якщо остання зміна була менше ніж 6 місяців тому. · Same-direction target changes no more than 12 months apart form one phase; pauses lie between.',
  fn: (monthly, yoy) => {
    const m = monthly.filter((r) => r.month >= '2005-12').map((r) => ({month: r.month, hi: +r.target_hi}));
    const ch = [];
    for (let i = 1; i < m.length; i++) if (m[i].hi !== m[i - 1].hi) ch.push({i, d: Math.sign(m[i].hi - m[i - 1].hi)});
    const g = [];
    ch.forEach((c) => { const l = g[g.length - 1]; if (l && l.d === c.d && c.i - l.b <= 12) l.b = c.i; else g.push({d: c.d, a: c.i, b: c.i}); });
    const ph = []; let at = 1;
    g.forEach((x, k) => {
      if (x.a > at) ph.push({d: 0, a: at, b: x.a - 1});
      const open = k === g.length - 1 && m.length - 1 - x.b < 6;
      const b = open ? m.length - 1 : x.b;
      ph.push({d: x.d, a: x.a, b, open: open ? 1 : 0}); at = b + 1;
    });
    if (at <= m.length - 1) ph.push({d: 0, a: at, b: m.length - 1, open: 1});
    const by = Object.fromEntries(yoy.map((r) => [r.month, r]));
    const near = (i, c) => { for (let k = i; k >= 1; k--) { const r = by[m[k].month]; if (r && r[c] !== null) return r[c]; } return null; };
    return ph.map((p, n) => ({id: n + 1, kind: p.d > 0 ? 'hike' : p.d < 0 ? 'cut' : 'hold', start: m[p.a].month, end: m[p.b].month, months: p.b - p.a + 1, open: p.open || 0,
      rate0: m[p.a - 1].hi, rate1: m[p.b].hi, move: Math.round((m[p.b].hi - m[p.a - 1].hi) * 100) / 100,
      cpi0: near(p.a, 'cpi_core'), cpi1: near(p.b, 'cpi_core'), pce0: near(p.a, 'pce_core'), pce1: near(p.b, 'pce_core')}));
  }
});

dash.calc('basket', {
  inputs: ['monthly', 'weights'],
  title: 'Ваги статей у кошиках, % · Basket weights, %',
  description: 'CPI: офіційні ваги BLS за грудень, пересунуті за відносними цінами до кожного місяця. PCE: частка статті в номінальних витратах. · CPI: December BLS relative importance moved by relative prices; PCE: share of nominal spending.',
  fn: (monthly, weights) => {
    const num = (v) => (v === null || v === undefined || v === '' ? null : +v);
    const S = {shelter: 'cpi_shelter', food_home: 'cpi_foodhome', food_away: 'cpi_foodaway', energy: 'cpi_energy', newcars: 'cpi_newcars', usedcars: 'cpi_usedcars', transserv: 'cpi_transserv', medical: 'cpi_medical', meat: 'cpi_meat', rent: 'cpi_rent', oer: 'cpi_oer', gasoline: 'cpi_gasoline', carins: 'cpi_carins', core: 'cpi_core'};
    const P = {shelter: ['housing', 'lodging'], food_home: ['foodhome'], food_away: ['foodaway'], energy: ['energy'], newcars: ['newcars'], usedcars: ['usedcars'], transserv: ['transserv', 'carins'], medical: ['health', 'drugs', 'medequip']};
    const W = Object.fromEntries(weights.map((r) => [r.year, r]));
    const at = Object.fromEntries(monthly.map((r) => [r.month, r]));
    const main = Object.keys(P), r2 = (v) => (v === null ? null : Math.round(v * 1000) / 1000);
    return monthly.filter((r) => r.month >= '2006-01' && (num(r.cpi_all) || num(r.n_total))).map((r) => {
      let y = +r.month.slice(0, 4) - 1; while (!W[y] && y > 2004) y--;
      const b = at[y + '-12'], w = W[y], o = {month: r.month};
      Object.keys(S).forEach((k) => {
        const p = num(r[S[k]]), p0 = num(b[S[k]]), a = num(r.cpi_all), a0 = num(b.cpi_all);
        o['c_' + k] = p && p0 && a && a0 && num(w[k]) ? r2(num(w[k]) * (p / p0) / (a / a0)) : null;
      });
      const tot = num(r.n_total);
      main.forEach((k) => { o['e_' + k] = tot ? r2(P[k].reduce((s, c) => s + num(r['n_' + c]), 0) / tot * 100) : null; });
      o.e_core = tot ? r2(num(r.n_core) / tot * 100) : null;
      o.e_assets = tot ? r2((num(r.n_portfolio) + num(r.n_software)) / tot * 100) : null;
      o.c_other = o.c_shelter === null ? null : r2(100 - main.reduce((s, k) => s + o['c_' + k], 0));
      o.e_other = tot ? r2(100 - main.reduce((s, k) => s + o['e_' + k], 0)) : null;
      return o;
    });
  }
});

dash.calc('gap', {
  inputs: ['monthly', 'weights', 'basket', 'yoy'],
  title: 'Що складає спред, п.п. · What makes the spread, pp',
  description: 'Оцінка: частка статті в базовому кошику рік тому × (річна зміна її ціни − середня базова інфляція), для CPI мінус те саме для PCE. Стаття впливає на спред, лише коли дорожчає не так, як усе інше. «Інше» — залишок: методика, формула, дрібні статті. · Estimate: core-basket share a year ago × (price change − average core inflation), CPI minus PCE; "other" is the residual.',
  fn: (monthly, weights, basket, yoy) => {
    const num = (v) => (v === null || v === undefined || v === '' ? null : +v);
    const M = Object.fromEntries(monthly.map((r) => [r.month, r])), B = Object.fromEntries(basket.map((r) => [r.month, r]));
    const w05 = weights.find((r) => r.year === '2005');
    const r3 = (v) => Math.round(v * 1000) / 1000;
    const ago = (m) => (+m.slice(0, 4) - 1) + m.slice(4);
    return yoy.filter((r) => r.spread !== null).map((r) => {
      let b = B[ago(r.month)], m0 = M[ago(r.month)];
      if (b && b.c_shelter === null) b = B[(+r.month.slice(0, 4) - 1) + '-09'];
      const core = b ? b.c_core : +w05.core, cw = (k) => (b ? b['c_' + k] : +w05[k]);
      const mid = (r.cpi_core + r.pce_core) / 2;
      const c = (k, p) => cw(k) / core * (r[p] - mid);
      const e = (ks) => ks.reduce((s, k) => s + num(m0['n_' + k]) / num(m0.n_core) * (r['p_' + k] - mid), 0);
      const o = {month: r.month, spread: r.spread,
        shelter: r3(c('shelter', 'cpi_shelter') - e(['housing', 'lodging'])),
        medical: r3(c('medical', 'cpi_medical') - e(['health', 'drugs', 'medequip'])),
        transport: r3(c('newcars', 'cpi_newcars') + c('usedcars', 'cpi_usedcars') + c('transserv', 'cpi_transserv') - e(['newcars', 'usedcars', 'transserv', 'carins'])),
        foodaway: r3(-e(['foodaway'])),
        finance: r3(-e(['finance'])),
        software: r3(-e(['software']))};
      // own price change of each part, %, taken from the index where the part weighs more
      const r1 = (v) => Math.round(v * 10) / 10, cs = ['newcars', 'usedcars', 'transserv'], em = ['health', 'drugs', 'medequip'];
      const avg = (ks, w, p) => r1(ks.reduce((s, k) => s + w(k) * r[p(k)], 0) / ks.reduce((s, k) => s + w(k), 0));
      o.p_shelter = r1(r.cpi_shelter); o.p_foodaway = r1(r.p_foodaway); o.p_finance = r1(r.p_finance); o.p_software = r1(r.p_software);
      o.p_transport = avg(cs, cw, (k) => 'cpi_' + k); o.p_medical = avg(em, (k) => num(m0['n_' + k]), (k) => 'p_' + k);
      o.other = r3(o.spread - o.shelter - o.medical - o.transport - o.foodaway - o.finance - o.software);
      return o;
    });
  }
});

dash.calc('episodes', {
  inputs: ['gap'],
  title: 'Епізоди широкого спреду · Wide-spread episodes',
  description: 'Періоди, коли |спред| більший за вибраний поріг; перерви до 3 місяців зшиваються, епізоди коротші за 3 місяці пропущено. Внески — середні за епізод. · Runs where |spread| exceeds the chosen threshold; breaks up to 3 months are bridged.',
  fn: (gap) => {
    const thr = +(dash.params().thr ?? 0.5), out = [], keys = ['shelter', 'medical', 'transport', 'foodaway', 'finance', 'software', 'other'];
    const idx = (m) => +m.slice(0, 4) * 12 + +m.slice(5);
    let cur = null;
    const push = () => { if (cur && cur.n >= 3) out.push(cur); };
    gap.forEach((r) => {
      if (Math.abs(r.spread) < thr) return;
      const s = Math.sign(r.spread);
      if (cur && cur.s === s && idx(r.month) - idx(cur.b) <= 4) { cur.b = r.month; cur.n++; } else { push(); cur = {s, a: r.month, b: r.month, n: 1}; }
    });
    push();
    return out.map((e) => {
      const rs = gap.filter((r) => r.month >= e.a && r.month <= e.b), avg = (k) => Math.round(rs.reduce((s, r) => s + r[k], 0) / rs.length * 100) / 100;
      const pk = rs.reduce((p, r) => (Math.abs(r.spread) > Math.abs(p.spread) ? r : p));
      const o = {start: e.a, end: e.b, months: rs.length, sign: e.s, peak: pk.spread, peak_month: pk.month, avg: avg('spread')};
      keys.forEach((k) => { o[k] = avg(k); });
      return o;
    });
  }
});

dash.calc('cats', {
  inputs: ['monthly', 'cycles', 'basket'],
  title: 'Статті витрат за фазами ставки · Categories by rate phase',
  description: 'Для кожної статті і фази: зміна ціни в CPI у перерахунку на рік та середня вага у двох кошиках. · For each category and phase: annualised CPI price change and average weight in both baskets.',
  fn: (monthly, cycles, basket) => {
    const num = (v) => (v === null || v === undefined || v === '' ? null : +v);
    const S = {shelter: 'cpi_shelter', rent: 'cpi_rent', oer: 'cpi_oer', food_home: 'cpi_foodhome', meat: 'cpi_meat', food_away: 'cpi_foodaway', medical: 'cpi_medical', transserv: 'cpi_transserv', carins: 'cpi_carins', newcars: 'cpi_newcars', usedcars: 'cpi_usedcars', energy: 'cpi_energy', gasoline: 'cpi_gasoline'};
    const out = [], r2 = (v) => (v === null || !isFinite(v) ? null : Math.round(v * 100) / 100);
    const all = [{id: 0, start: '2006-01', end: monthly[monthly.length - 1].month}].concat(cycles);
    Object.keys(S).forEach((k) => all.forEach((c) => {
      let a = null, b = null;
      monthly.forEach((r, i) => { const v = num(r[S[k]]); if (!v) return; if (r.month < c.start) a = {i, v}; if (r.month <= c.end) b = {i, v}; });
      const inb = basket.filter((r) => r.month >= c.start && r.month <= c.end);
      const mean = (f) => { const v = inb.map((r) => r[f]).filter((x) => x !== null && x !== undefined); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
      out.push({cat: k, phase: c.id, price: a && b && b.i > a.i ? r2((Math.pow(b.v / a.v, 12 / (b.i - a.i)) - 1) * 100) : null, cpiw: r2(mean('c_' + k)), pcew: r2(mean('e_' + k))});
    }));
    return out;
  }
});

dash.calc('prices', {
  inputs: ['monthly'],
  title: 'Наскільки подорожчало · Price change since the chosen month',
  description: 'Зміна індексів CPI від вибраного місяця до останнього доступного, %. · CPI index change from the chosen month to the latest, %.',
  fn: (monthly) => {
    const base = String(dash.params().base || '2020-01');
    const K = ['all', 'rent', 'beef', 'eggs', 'dairy', 'foodhome', 'foodaway', 'electricity', 'gasoline', 'carins', 'carrepair', 'airfare', 'newcars', 'usedcars', 'medserv', 'meddrugs', 'apparel', 'educomm', 'recreation'];
    const b = monthly.find((r) => r.month === base) || monthly[0];
    const last = monthly.filter((r) => r.cpi_all !== null && r.cpi_all !== '').pop();
    return K.map((k) => ({item: k, from: b.month, to: last.month, change: Math.round((last['cpi_' + k] / b['cpi_' + k] - 1) * 1000) / 10}));
  }
});

dash.calc('lag', {
  inputs: ['yoy'],
  title: 'Житло: зв’язок із лагом · Housing: correlation by lag',
  description: 'Кореляція річної зміни цін на будинки (FHFA HPI) з річною зміною житла в CPI через 0–30 місяців. · Correlation of house-price growth with CPI shelter 0–30 months later.',
  fn: (yoy) => {
    const out = [];
    for (let L = 0; L <= 30; L++) {
      const p = [];
      for (let i = L; i < yoy.length; i++) if (yoy[i].cpi_shelter !== null && yoy[i - L].hpi !== null) p.push([yoy[i - L].hpi, yoy[i].cpi_shelter]);
      const n = p.length, mx = p.reduce((s, q) => s + q[0], 0) / n, my = p.reduce((s, q) => s + q[1], 0) / n;
      let a = 0, b = 0, c = 0; p.forEach(([x, y]) => { a += (x - mx) * (y - my); b += (x - mx) ** 2; c += (y - my) ** 2; });
      out.push({lag: L, corr: Math.round(a / Math.sqrt(b * c) * 1000) / 1000, n});
    }
    return out;
  }
});

dash.calc('mine', {
  inputs: ['yoy', 'monthly'],
  title: 'Особиста інфляція · Personal inflation',
  description: 'Річні зміни цін статей CPI, зважені на частки з повзунків. · 12-month CPI category changes weighted by the slider shares.',
  fn: (yoy, monthly) => {
    const K = {shelter: 'cpi_shelter', food: 'cpi_foodhome', cafe: 'cpi_foodaway', energy: 'cpi_energy', transport: 'cpi_transserv', medical: 'cpi_medical', clothes: 'cpi_apparel', fun: 'cpi_recreation', study: 'cpi_educomm', goods: 'cpi_coregoods'};
    const P = dash.params(), w = Object.keys(K).map((k) => Math.max(0, +(P['w_' + k] ?? 0))), t = w.reduce((a, b) => a + b, 0);
    const c = Object.values(K), b0 = monthly.find((r) => r.month === '2020-01'), at = Object.fromEntries(monthly.map((r) => [r.month, r]));
    return yoy.filter((r) => r.cpi_all !== null).map((r) => {
      const m = at[r.month], lv = m.cpi_all !== '' && m.cpi_all !== null;
      return {month: r.month, official: r.cpi_all, mine: t ? Math.round(c.reduce((s, k, i) => s + w[i] / t * r[k], 0) * 100) / 100 : null,
        cost: t && lv ? Math.round(c.reduce((s, k, i) => s + w[i] / t * m[k] / b0[k], 0) * 1000) : null, cost_official: lv ? Math.round(m.cpi_all / b0.cpi_all * 1000) : null};
    });
  }
});

dash.calc('now', {
  inputs: ['yoy', 'cycles', 'gap', 'basket'],
  title: 'Останні значення · Latest values',
  description: 'Останні доступні місяці та зміна за три місяці, п.п. · Latest available months and the change over three months, pp.',
  fn: (yoy, cycles, gap, basket) => {
    const r2 = (v) => Math.round(v * 100) / 100;
    const L = (c, k) => { const a = yoy.filter((r) => r[c] !== null); return a[a.length - 1 - (k || 0)]; };
    const o = {};
    ['cpi_core', 'pce_core', 'cpi_all', 'pce_all', 'cpi_shelter', 'cpi_coregoods', 'cpi_coreserv', 'pce_supercore', 'pce_core_mkt', 'real', 'hpi', 'cpi_core_3m', 'pce_core_3m'].forEach((c) => {
      const a = L(c), i = yoy.indexOf(a); o[c] = a[c]; o[c + '_m'] = a.month; o[c + '_d'] = yoy[i - 3][c] === null ? null : r2(a[c] - yoy[i - 3][c]);
    });
    const g = gap.filter((r) => !yoy.find((y) => y.month === r.month).est).pop();
    const same = yoy.filter((r) => r.cpi_core !== null && r.pce_core !== null && !r.est).pop();
    Object.assign(o, {spread: same.spread, spread_m: same.month, spread_cpi: same.cpi_core, spread_pce: same.pce_core, spread_mean: r2(gap.reduce((s, r) => s + r.spread, 0) / gap.length)});
    ['shelter', 'medical', 'transport', 'foodaway', 'finance', 'software', 'other'].forEach((k) => { o['g_' + k] = g[k]; });
    const y = yoy[yoy.length - 1], c = cycles[cycles.length - 1];
    o.real = r2((y.hi + y.lo) / 2 - o.pce_core);
    Object.assign(o, {lo: y.lo, hi: y.hi, rate_m: y.month, phase: c.kind, phase_start: c.start, phase_move: c.move});
    const b = basket.filter((r) => r.c_shelter !== null).pop(), e = basket.filter((r) => r.e_shelter !== null).pop();
    Object.assign(o, {w_cpi: r2(b.c_shelter / b.c_core * 100), w_pce: r2(e.e_shelter / e.e_core * 100)});
    return [o];
  }
});

dash.calc('signals', {
  inputs: ['now'],
  title: 'Сигнали · Signals',
  description: 'Різниця між двома показниками, п.п. · Difference between two readings, pp.',
  fn: (now) => {
    const n = now[0], r = (v) => Math.round(v * 100) / 100;
    return [
      {id: 'gap', a: n.spread_cpi, b: n.spread_pce, diff: n.spread},
      {id: 'pace', a: n.pce_core_3m, b: n.pce_core, diff: r(n.pce_core_3m - n.pce_core)},
      {id: 'split', a: n.cpi_coreserv, b: n.cpi_coregoods, diff: r(n.cpi_coreserv - n.cpi_coregoods)},
      {id: 'rent', a: n.hpi, b: n.cpi_shelter, diff: r(n.hpi - n.cpi_shelter)},
      {id: 'market', a: n.pce_core_mkt, b: n.pce_core, diff: r(n.pce_core_mkt - n.pce_core)},
      {id: 'head', a: n.cpi_all, b: n.cpi_core, diff: r(n.cpi_all - n.cpi_core)},
      {id: 'real', a: r((n.lo + n.hi) / 2), b: n.pce_core, diff: n.real}
    ];
  }
});

dash.calc('revs', {
  inputs: ['vintages'],
  title: 'Ревізії Core PCE · Core PCE revisions',
  description: 'Для кожного місяця: перше записане тут значення і поточне. · For each month: the first value recorded here and the current one.',
  fn: (vintages) => {
    const by = {};
    vintages.forEach((r) => { if (r.pce_core !== null && r.pce_core !== '') (by[r.month] = by[r.month] || []).push(r); });
    return Object.keys(by).sort().reverse().map((m) => {
      const v = by[m].sort((a, b) => (a.vintage < b.vintage ? -1 : 1)), f = v[0], l = v[v.length - 1];
      return {month: m, first: +f.pce_core, first_on: f.vintage, last: +l.pce_core, diff: Math.round((l.pce_core - f.pce_core) * 100) / 100, n: v.length};
    });
  }
});

dash.calc('drivers', {
  inputs: ['gap'],
  title: 'Хто тягне різницю зараз · What drives the gap now',
  description: 'Середній внесок кожної статті в різницю CPI − PCE за останні 12 місяців, п.п. · Average contribution to the CPI − PCE gap over the last 12 months, pp.',
  fn: (gap) => {
    const rs = gap.slice(-12);
    return ['spread', 'shelter', 'medical', 'transport', 'foodaway', 'finance', 'software', 'other'].map((k) => ({part: k, avg: Math.round(rs.reduce((s, r) => s + r[k], 0) / rs.length * 100) / 100}));
  }
});

dash.calc('feel', {
  inputs: ['yoy', 'basket', 'weights'],
  title: 'Загальна й базова інфляція · Headline and core inflation',
  description: 'Загальний CPI, базовий CPI і різниця між ними, п.п. Частина енергії = її частка рік тому × (зміна її ціни − базова інфляція); решта — їжа. · All-items CPI, core CPI and the gap; energy part = its share a year ago × (its price change − core), the rest is food.',
  fn: (yoy, basket, weights) => {
    const B = Object.fromEntries(basket.map((r) => [r.month, r])), w05 = +weights.find((r) => r.year === '2005').energy, r2 = (v) => Math.round(v * 100) / 100;
    return yoy.filter((r) => r.cpi_all !== null && r.cpi_core !== null).map((r) => {
      const y = +r.month.slice(0, 4) - 1, b = B[y + r.month.slice(4)] || null, w = b && b.c_energy !== null ? b.c_energy : b ? B[y + '-09'].c_energy : w05;
      const gap = r.cpi_all - r.cpi_core, en = w / 100 * (r.cpi_energy - r.cpi_core);
      return {month: r.month, all: r.cpi_all, core: r.cpi_core, gap: r2(gap), energy: r2(en), food: r2(gap - en), p_food: r.cpi_foodhome, p_energy: r.cpi_energy};
    });
  }
});

dash.calc('level', {
  inputs: ['monthly'],
  title: 'Скільки коштує те, що у січні 2020 коштувало $100 · What cost $100 in January 2020',
  description: 'Індекси CPI, перераховані так, що січень 2020 = 100. · CPI indexes rebased to January 2020 = 100.',
  fn: (monthly) => {
    const b = monthly.find((r) => r.month === '2020-01'), K = {all: 'cpi_all', food: 'cpi_foodhome', gas: 'cpi_gasoline'};
    return monthly.filter((r) => r.month >= '2019-01' && r.cpi_gasoline !== null && r.cpi_gasoline !== '').map((r) => {
      const o = {month: r.month};
      Object.keys(K).forEach((k) => { const v = r[K[k]]; o[k] = v === null || v === '' ? null : Math.round(v / b[K[k]] * 1000) / 10; });
      return o;
    });
  }
});
