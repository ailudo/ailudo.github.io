import re, json, sys
from fractions import Fraction as F
svg = open(sys.argv[1]).read()
out_svg, out_json = sys.argv[2], sys.argv[3]
OPT = json.loads(sys.argv[4]) if len(sys.argv) > 4 else {}
PICKUP = F(OPT.get('pickup', '1/8'))          # length of the pick-up bar, 0 if none
W = OPT.get('secPerWhole', 8 * 60 / 132)      # seconds per whole note at the reference tempo
MARKUP_ORN = OPT.get('markupOrnaments', [[2, 72], [15, 77]])
PAD_TOP = OPT.get('padTop', 9)
FILL_FINGERS = OPT.get('fillFingers', False)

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

GRACE = 0.5
def sec(m, g): return float(m) * W + float(g) * W * GRACE

# pickup is bar 0
for n in notes:
    if PICKUP and n['m'] < PICKUP: n['b'] = 0

if FILL_FINGERS:   # carry each hand's last printed finger for a pitch forward (fixed hand positions)
    last = {}
    for n in sorted(notes, key=lambda n: (n['m'], n['g'])):
        k = (n['h'], n['p'])
        if n['f']: last[k] = n['f']
        elif k in last: n['f'] = last[k]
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
for bar, pitch in MARKUP_ORN:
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
if PICKUP:
    first = next(st for st in S if st['b'] >= 1)
    bars.setdefault(1, [first['x'] - 3, first['t']]); bars[0] = [0, 0]
else:
    bars[1] = [0, 0]
# repeat signs can renumber nothing, but make sure every bar that has notes has an entry
for st in S:
    bars.setdefault(st['b'], [st['x'] - 2, st['t']])

# crop viewBox to content
ys = [n['y'] for n in notes]
xs = [float(x) for x in re.findall(r'translate\(([-\d.]+), [-\d.]+\)', svg)]
y0, y1 = min(ys) - PAD_TOP, max(ys) + 6
x1 = max(xs) + 6
svg = re.sub(r'<svg ([^>]*?)width="[^"]*" height="[^"]*" viewBox="[^"]*"',
             lambda mm: f'<svg {mm.group(1)}viewBox="0 {y0:.3f} {x1:.3f} {y1 - y0:.3f}" preserveAspectRatio="xMinYMid meet"', svg, 1)
# strip data attributes we no longer need (keep id/class)
svg = re.sub(r' data-\w="[^"]*"', '', svg)
svg = re.sub(r'<style type="text/css">.*?</style>', '', svg, flags=re.S)
open(out_svg, 'w').write(svg)
json.dump(dict(secPerWhole=W, firstBar=0 if PICKUP else 1, lastBar=max(st['b'] for st in S), steps=S, bars={str(k): v for k, v in sorted(bars.items())},
               width=x1, cont=list(conts)), open(out_json, 'w'), separators=(',', ':'))
print('steps', len(S), 'bars', len(bars), 'viewBox h', y1 - y0, 'w', x1, 'duration s', S[-1]['t'])
