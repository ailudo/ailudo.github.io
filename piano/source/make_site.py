import json, os, shutil, html, re
T = open('/home/claude/piano/site/shell.tpl').read()
OUT = '/home/claude/piano/site/out'
SAMPLES = 'Piano samples: Salamander Grand.'
pieces = [
  dict(slug='jingle-bells', title='Jingle Bells, with a little swing: practise with MIDI', h1='Jingle Bells, with a little swing', composer='Pierpont',
       desc="A beginner's Jingle Bells with jazz chords and a swing feel. Practise it with the score, a lit keyboard and a MIDI piano.",
       credit='Tune by James Lord Pierpont (1857), public domain. Arrangement by Studio AI Ludo, licensed <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>. ' + SAMPLES,
       movements=[dict(key='jingle', label='Jingle Bells', file='jingle', swing=True)],
       src='/home/claude/piano/jingle/out'),
  dict(slug='nocturne', title='Nocturne Op. 9 No. 2: practise with MIDI', h1='Nocturne in E-flat major, Op. 9 No. 2', composer='Chopin',
       desc="Practise Chopin's Nocturne in E-flat major, Op. 9 No. 2 with the real score, a lit keyboard and a MIDI piano.",
       credit='Score from the <a href="https://www.mutopiaproject.org/" target="_blank" rel="noopener">Mutopia Project</a>, after the 1881 Schirmer edition, licensed <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>. ' + SAMPLES,
       movements=[dict(key='nocturne', label='Nocturne', file='nocturne')],
       src='/home/claude/piano/app'),
  dict(slug='mozart-k545', title='Sonata facile, K. 545: practise with MIDI', h1='Sonata facile in C major, K. 545', composer='Mozart',
       desc="Practise Mozart's Sonata facile in C major, K. 545 with the real score, a lit keyboard and a MIDI piano.",
       credit='Score from the <a href="https://www.mutopiaproject.org/" target="_blank" rel="noopener">Mutopia Project</a>, engraved from an IMSLP source, licensed <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>. ' + SAMPLES,
       movements=[dict(key='allegro', label='I. Allegro', file='allegro'), dict(key='andante', label='II. Andante', file='andante'), dict(key='rondo', label='III. Rondo', file='rondo')],
       src='/home/claude/piano/mozart'),
]
for p in pieces:
    d = os.path.join(OUT, p['slug']); os.makedirs(d, exist_ok=True)
    mv = ''
    if len(p['movements']) > 1:
        mv = '\n    <nav id="mvts" aria-label="Movements">' + ''.join(f'<a href="?m={m["key"]}" data-m="{m["key"]}">{html.escape(m["label"])}</a>' for m in p['movements']) + '</nav>'
    cfg = dict(movements=p['movements'])
    page = (T.replace('{TITLE}', html.escape(p['title'])).replace('{DESC}', html.escape(p['desc'] + ' An AI project by Studio AI Ludo.'))
             .replace('{H1}', html.escape(p['h1'])).replace('{COMPOSER}', p['composer']).replace('{MVTS}', mv)
             .replace('{CREDIT}', p['credit']).replace('{CONFIG}', json.dumps(cfg, ensure_ascii=False)))
    open(os.path.join(d, 'index.html'), 'w').write(page)
    for m in p['movements']:
        for ext in ('svg', 'json'): shutil.copy(os.path.join(p['src'], f"{m['file']}.{ext}"), d)
for f in ('player.js', 'player.css'): shutil.copy(f'/home/claude/piano/site/{f}', OUT)
print(sorted(os.listdir(OUT)), [sorted(os.listdir(os.path.join(OUT, p['slug']))) for p in pieces])
