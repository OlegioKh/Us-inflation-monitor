#!/usr/bin/env python3
"""Monthly refresh of data/. Standard library only, no API keys.

Official sources: BLS public API (CPI), BLS relative-importance tables (CPI weights),
BEA NIPA flat file (PCE), New York Fed Markets API (EFFR and target range), FHFA (house prices).
If a source fails, its old columns are kept and the run says so.
"""
import csv, datetime as D, html, json, os, re, sys, time, urllib.request
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / 'data'
UA = 'us-inflation-monitor (+https://github.com/%s)' % os.environ.get('GITHUB_REPOSITORY', 'local')
TODAY = D.datetime.now(D.timezone.utc).date().isoformat()
START = 2005
CPI = dict(x.split('=') for x in (
    'all=SA0 core=SA0L1E shelter=SAH1 rent=SEHA oer=SEHC foodhome=SAF11 meat=SAF112 beef=SEFC eggs=SEFH dairy=SEFJ '
    'foodaway=SEFV medical=SAM meddrugs=SAM1 medserv=SAM2 transserv=SAS4 carins=SETE carrepair=SETD airfare=SETG01 '
    'newcars=SETA01 usedcars=SETA02 gasoline=SETB01 energy=SA0E electricity=SEHF01 coregoods=SACL1E coreserv=SASLE '
    'apparel=SAA educomm=SAE recreation=SAR').split())
PCE = dict(x.split('=') for x in (
    'total=DPCER core=DPCCR housing=DHSGR lodging=DACCR foodhome=DTFDR foodaway=DFSER energy=DNRGR newcars=DNMVR '
    'usedcars=DNPVR health=DHLCR drugs=DPHMR medequip=DTAER transserv=DTRSR carins=DTINR portfolio=DPMIR software=DCPSR finance=DFNLR').split())
TOP = dict(pce_all='DPCERG', pce_core='DPCCRG', pce_core_mkt='DPCXRG', pce_supercore='IA001260')
WEIGHTS = dict(food_home='Food at home', food_away='Food away from home', shelter='Shelter', energy='Energy',
    vehicles='New and used motor vehicles', newcars='New vehicles', usedcars='Used cars and trucks',
    transserv='Transportation services', medical='Medical care', apparel='Apparel', recreation='Recreation',
    educomm='Education and communication', core='All items less food and energy', meat='Meats, poultry, fish, and eggs',
    rent='Rent of primary residence', oer="Owners' equivalent rent of primary residence",
    gasoline='Gasoline (all types)', carins='Motor vehicle insurance')


def get(url, body=None, tries=3):
    for n in range(tries):
        try:
            rq = urllib.request.Request(url, json.dumps(body).encode() if body else None,
                                        {'User-Agent': UA, 'Content-Type': 'application/json'} if body else {'User-Agent': UA})
            with urllib.request.urlopen(rq, timeout=180) as r:
                return r.read().decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            if e.code < 500 or n == tries - 1: raise      # a refusal is final: no retries, no workarounds
        except OSError:
            if n == tries - 1: raise
        time.sleep(20 * (n + 1))


def fetch_bls():
    ids, out, year = ['CUSR0000' + s for s in CPI.values()], {}, int(TODAY[:4])
    for part in (ids[:14], ids[14:]):
        for a in range(START, year + 1, 10):
            j = json.loads(get('https://api.bls.gov/publicAPI/v1/timeseries/data/',
                               dict(seriesid=part, startyear=str(a), endyear=str(min(a + 9, year)))))
            if j['status'] != 'REQUEST_SUCCEEDED': raise RuntimeError('BLS: %s' % j.get('message'))
            for s in j['Results']['series']:
                for d in s['data']:
                    if d['period'] < 'M13' and d['value'] not in ('', '-'):
                        out.setdefault(s['seriesID'], {})[d['year'] + '-' + d['period'][1:]] = float(d['value'])
            time.sleep(1)
    return {'cpi_' + k: out['CUSR0000' + s] for k, s in CPI.items()}


def fetch_bea():
    want = {v: k for k, v in TOP.items()}
    for k, s in PCE.items():
        want[s + 'C'] = 'n_' + k
        if k not in ('total', 'core'): want[s + 'G'] = 'p_' + k
    out = {c: {} for c in want.values()}
    for m in re.finditer(r'^(\w+),(\d{4})M(\d\d),"?([\d.,-]+)"?\s*$', get('https://apps.bea.gov/national/Release/TXT/NipaDataM.txt'), re.M):
        if m[1] in want and int(m[2]) >= START:
            v = float(m[4].replace(',', '')); out[want[m[1]]][m[2] + '-' + m[3]] = int(v) if v == int(v) and m[1].endswith('C') else v
    if not all(out.values()): raise RuntimeError('BEA: missing series %s' % [k for k, v in out.items() if not v])
    return out


def fetch_rates():
    j = json.loads(get('https://markets.newyorkfed.org/api/rates/unsecured/effr/search.json?startDate=2004-12-27&endDate=' + TODAY))
    rows = sorted((r['effectiveDate'], r['percentRate'], r.get('targetRateFrom'), r.get('targetRateTo')) for r in j['refRates'])
    ff, lo, hi, acc, i, cur = {}, {}, {}, {}, 0, None
    d, last = D.date.fromisoformat(rows[0][0]), D.date.fromisoformat(rows[-1][0])
    while d <= last:                                     # calendar-day average, as in FEDFUNDS
        while i < len(rows) and rows[i][0] <= d.isoformat(): cur = rows[i]; i += 1
        k = d.isoformat()[:7]; acc.setdefault(k, []).append(cur[1])
        lo[k], hi[k] = cur[2], cur[2] if cur[3] is None else cur[3]
        d += D.timedelta(1)
    for k, v in acc.items():
        if (last + D.timedelta(4)).isoformat()[:7] > k: ff[k] = round(sum(v) / len(v), 2)
    return dict(fedfunds=ff, target_lo=lo, target_hi=hi)


def fetch_fhfa():
    out = {}
    for m in re.finditer(r'^traditional,purchase-only,monthly,[^,]*,United States,USA,(\d{4}),(\d+),[^,]*,([\d.]+)',
                         get('https://www.fhfa.gov/hpi/download/monthly/hpi_master.csv'), re.M):
        if int(m[1]) >= START: out['%s-%02d' % (m[1], int(m[2]))] = float(m[3])
    if len(out) < 200: raise RuntimeError('FHFA: only %d months' % len(out))
    return dict(hpi=out)


def update_weights():
    path = DATA / 'weights.csv'; rows = list(csv.DictReader(path.open())); year = str(int(TODAY[:4]) - 1)
    if any(r['year'] == year for r in rows): return 'have %s' % year
    page = get('https://www.bls.gov/cpi/tables/relative-importance/%s.htm' % year, tries=1); found = {}
    for tr in re.findall(r'<tr.*?</tr>', page, re.S | re.I):
        c = [re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', x))).strip().replace('\u2019', "'") for x in re.findall(r'<t[hd].*?</t[hd]>', tr, re.S | re.I)]
        if len(c) > 1 and re.fullmatch(r'\d+\.\d+', c[1]): found.setdefault(re.sub(r'\s*\(\d+\)$', '', c[0]), c[1])
    new = {k: found.get(v) for k, v in WEIGHTS.items()}
    if not all(new.values()): raise RuntimeError('weights: missing %s' % [k for k, v in new.items() if not v])
    if not 70 < float(new['core']) < 90: raise RuntimeError('weights: implausible core %s' % new['core'])
    rows.append(dict(year=year, **new)); write(path, list(rows[0]), rows)
    return 'added %s' % year


def write(path, cols, rows):
    with path.open('w', newline='') as f:
        w = csv.DictWriter(f, cols, lineterminator='\n'); w.writeheader()
        w.writerows({k: '' if r.get(k) is None else r[k] for k in cols} for r in rows)


def yoy(rows, col, month):
    ix = {r['month']: i for i, r in enumerate(rows)}; prev = '%d%s' % (int(month[:4]) - 1, month[4:])
    def level(m):
        if m not in ix: return None
        i = ix[m]; v = rows[i].get(col)
        if v in (None, '') and 0 < i < len(rows) - 1:    # October 2025 was never collected
            a, b = rows[i - 1].get(col), rows[i + 1].get(col)
            return (float(a) * float(b)) ** .5 if a and b else None
        return float(v) if v not in (None, '') else None
    a, b = level(month), level(prev)
    return round((a / b - 1) * 100, 3) if a and b else None


def brief(rows):
    UK = 'січні лютому березні квітні травні червні липні серпні вересні жовтні листопаді грудні'.split()
    EN = 'January February March April May June July August September October November December'.split()
    lc = [r['month'] for r in rows if r.get('cpi_core')][-1]; lp = [r['month'] for r in rows if r.get('pce_core')][-1]
    back = lambda m: rows[[r['month'] for r in rows].index(m) - 1]['month']
    c, c0, p, p0 = yoy(rows, 'cpi_core', lc), yoy(rows, 'cpi_core', back(lc)), yoy(rows, 'pce_core', lp), yoy(rows, 'pce_core', back(lp))
    e = lambda v, d=1: '%.*f' % (d, v); u = lambda v, d=1: e(v, d).replace('.', ',')
    def move(a, b):
        z = round(a, 1) - round(b, 1)
        return ('зріс до', 'rose to') if z > .04 else ('знизився до', 'eased to') if z < -.04 else ('лишився на рівні', 'held at')
    now, hist = rows[-1], [(r['month'], float(r['target_hi'])) for r in rows]
    ch = [(m, round(v - hist[i][1], 2)) for i, (m, v) in enumerate(hist[1:]) if v != hist[i][1]][-1]
    lo, hi = float(now['target_lo']), float(now['target_hi']); m = lambda x: int(x[5:]) - 1
    uk = (f"Core CPI у {UK[m(lc)]} {move(c, c0)[0]} {u(c)}% за рік, Core PCE у {UK[m(lp)]} {move(p, p0)[0]} {u(p)}%. "
          f"Ціль ФРС — 2% за загальним PCE. Ставка {u(lo, 2)}–{u(hi, 2)}%: востаннє її {'підвищили' if ch[1] > 0 else 'знизили'} "
          f"на {u(abs(ch[1]), 2)} п.п. у {UK[m(ch[0])]} {ch[0][:4]}.")
    en = (f"Core CPI {move(c, c0)[1]} {e(c)}% a year in {EN[m(lc)]}; core PCE {move(p, p0)[1]} {e(p)}% in {EN[m(lp)]}. "
          f"The Fed's goal is 2% on headline PCE. The rate is {e(lo, 2)}–{e(hi, 2)}%, last {'raised' if ch[1] > 0 else 'cut'} "
          f"by {e(abs(ch[1]), 2)} pp in {EN[m(ch[0])]} {ch[0][:4]}.")
    if '2025-10' < lc < '2025-13' or '2026-10' <= lc <= '2027-03':
        uk += ' Річний CPI поки трохи неточний: у жовтні 2025 ціни не збирали через зупинку уряду.'
        en += ' Annual CPI is slightly off for now: no prices were collected in October 2025 because of the government shutdown.'
    return dict(month=lc, uk=uk, en=en)


def main():
    path = DATA / 'monthly.csv'; old = list(csv.DictReader(path.open())); cols = list(old[0]); cols += [c for c in ('n_finance', 'p_finance') if c not in cols]; prev = {r['month']: r for r in old}
    new, failed = {}, []
    for name, fn in (('BLS', fetch_bls), ('BEA', fetch_bea), ('New York Fed', fetch_rates), ('FHFA', fetch_fhfa)):
        try: new.update(fn()); print('ok  ', name)
        except Exception as e: failed.append(name); print('FAIL', name, '-', e)
    if len(failed) == 4: sys.exit('Every source failed; data left as it was.')
    months = sorted(set(prev) | {m for c in new.values() for m in c if m >= '%d-01' % START}); rows, lost = [], []
    for m in months:
        r = {'month': m}
        for c in cols[1:]:
            was = (prev.get(m) or {}).get(c) or None
            r[c] = new[c].get(m) if c in new else was
            if c in new and was is not None and r[c] is None: lost.append('%s %s' % (c, m))
        rows.append(r)
    if lost: sys.exit('Values disappeared at the source, nothing written: %s' % lost[:10])
    while rows and not rows[-1].get('target_hi'): rows.pop()
    write(path, cols, rows)
    try: print('weights:', update_weights())
    except Exception as e: failed.append('CPI weights'); print('FAIL CPI weights -', e, '(normal until BLS publishes the new table)')
    v = [r for r in csv.DictReader((DATA / 'vintages.csv').open()) if r['vintage'] != TODAY]
    for m in [r['month'] for r in rows if r.get('pce_core')][-18:]:
        v.append(dict(vintage=TODAY, month=m, pce_core=yoy(rows, 'pce_core', m), cpi_core=yoy(rows, 'cpi_core', m)))
    write(DATA / 'vintages.csv', ['vintage', 'month', 'pce_core', 'cpi_core'], v)
    b = brief(rows); log = json.loads((DATA / 'brief.json').read_text('utf8'))
    log = [x for x in log if x['month'] != b['month']] + [b]
    (DATA / 'brief.json').write_text(json.dumps(log, ensure_ascii=False, indent=1) + '\n', 'utf8')
    print(b['uk']); print(b['en'])
    core = [f for f in failed if f != 'CPI weights']
    if core: print('::warning::Not refreshed this time: ' + ', '.join(core))


if __name__ == '__main__':
    main()
