import re, json, sys
from fractions import Fraction as F
svg = open(sys.argv[1]).read()
out_svg, out_json = sys.argv[2], sys.argv[3]

notes = []
for m in re.finditer(r'<g id="(n\d+)" class="nh"([^>]*)>\s*(?:<a[^>]*>\s*)?<g transform="translate\(([-\d.]+), ([-\d.]+)\)">', svg):
    a = dict(re.findall(r'(data-\w)="([^"]*)"', m.group(2)))
    notes.append(dict(id=m.group(1), p=int(a['data-p']), m=F(a['data-m']), g=F(a['data-g']), d=F(a['data-d']),
                      h='R' if a['data-s'] == 'upper' else 'L', f=int(a['data-f']) if a['data-f'] else 0,
                      t=a['data-t'] == '1', o=a.get('data-o') == '1', b=int(a['data-b']), x=float(m.group(3)), y=float(m.group(4))))
print('notes', len(notes))

# tie continuations: same pitch + hand starting exactly where a tied note ends
idx = {(n['p'], n['h'], n['m']): n for n in notes if n['g'] == 0}
for n in notes:
    n['cont'] = False
for n in notes:
    if n['t']:
        c = idx.get((n['p'], n['h'], n['m'] + n['d']))
        if c: c['cont'] = True; n['d'] += c['d']
print('continuations', sum(n['cont'] for n in notes))

W = 8 * 60 / 132   # seconds per whole note at quaver = 132
GRACE = 0.5
def sec(m, g): return float(m) * W + float(g) * W * GRACE

# pickup is bar 0
for n in notes:
    if n['m'] < F(1, 8): n['b'] = 0

steps = {}
for n in notes:
    if n['cont']: continue
    steps.setdefault((n['m'], n['g']), []).append(n)
keys = sorted(steps)
S = []
for k in keys:
    ns = sorted(steps[k], key=lambda n: n['p'])
    S.append(dict(t=round(sec(*k), 4), x=round(min(n['x'] for n in ns) + 0.6, 3), b=ns[0]['b'],
                  grace=k[1] != 0, o=any(n['o'] for n in ns),
                  n=[dict(id=n['id'], p=n['p'], h=n['h'], f=n['f'], d=round(float(n['d']) * W, 4)) for n in ns]))
# ornaments printed as markup (turn in bar 2, trill in bar 15) that the engraver cannot see
for bar, pitch in [(2, 72), (15, 77)]:
    for st in S:
        if st['b'] == bar and any(n['p'] == pitch and n['h'] == 'R' for n in st['n']):
            st['o'] = True; break
conts = {}
for n in notes:
    if n['cont']:
        conts[n['id']] = True

# bar line x positions (first staff instance per bar number)
bars = {}
for m in re.finditer(r'<g class="bl" data-b="(\d+)" data-m="([^"]+)">\s*<g transform="translate\(([-\d.]+), ([-\d.]+)\)">', svg):
    b = int(m.group(1)); bars.setdefault(b, [float(m.group(3)), float(sec(F(m.group(2)), 0))])
bars[1] = [S[1]['x'] - 3, sec(F(1, 8), 0)]  # first full bar (no barline before it)
bars[0] = [0, 0]

# crop viewBox to content
ys = [n['y'] for n in notes]
xs = [float(x) for x in re.findall(r'translate\(([-\d.]+), [-\d.]+\)', svg)]
y0, y1 = min(ys) - 9, max(ys) + 6
x1 = max(xs) + 6
svg = re.sub(r'<svg ([^>]*?)width="[^"]*" height="[^"]*" viewBox="[^"]*"',
             lambda mm: f'<svg {mm.group(1)}viewBox="0 {y0:.3f} {x1:.3f} {y1 - y0:.3f}" preserveAspectRatio="xMinYMid meet"', svg, 1)
# strip data attributes we no longer need (keep id/class)
svg = re.sub(r' data-\w="[^"]*"', '', svg)
svg = re.sub(r'<style type="text/css">.*?</style>', '', svg, flags=re.S)
open(out_svg, 'w').write(svg)
json.dump(dict(title='Nocturne in E-flat major, Op. 9 No. 2', composer='Frédéric Chopin',
               secPerWhole=W, steps=S, bars={str(k): v for k, v in sorted(bars.items())},
               width=x1, cont=list(conts)), open(out_json, 'w'), separators=(',', ':'))
print('steps', len(S), 'bars', len(bars), 'viewBox h', y1 - y0, 'w', x1, 'duration s', S[-1]['t'])
