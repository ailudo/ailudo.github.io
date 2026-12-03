"""Add the app layer to /piano: icons, manifest, links in every page head, and sw.js with the list of files to keep offline."""
import os, json, hashlib, shutil, re
OUT = '/home/claude/piano/site/out'
os.makedirs(f'{OUT}/icons', exist_ok=True)
for f in ['icon-192.png', 'icon-512.png', 'icon-maskable-192.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon-64.png']:
    shutil.copy(f'/home/claude/piano/pwa/{f}', f'{OUT}/icons/{f}')
shutil.copy('/home/claude/piano/site/manifest.webmanifest', OUT)
HEAD = '''<link rel="manifest" href="{r}manifest.webmanifest">
<meta name="theme-color" content="#161A2E">
<link rel="icon" type="image/png" href="{r}icons/favicon-64.png">
<link rel="apple-touch-icon" href="{r}icons/apple-touch-icon.png">
<script>if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('{r}sw.js', {{ scope: '{r}' }}).catch(() => {{}}));</script>
'''
files = []
for root, dirs, fs in os.walk(OUT):
    dirs[:] = [d for d in dirs if d != 'source']
    for f in fs:
        rel = os.path.relpath(os.path.join(root, f), OUT)
        if f == 'index.html':
            depth = rel.count('/')
            r = '../' * depth if depth else ''
            s = open(os.path.join(root, f)).read()
            s = re.sub(r'<link rel="manifest".*?</script>\n', '', s, flags=re.S)
            s = s.replace('</head>', HEAD.format(r=r or './') + '</head>', 1)
            open(os.path.join(root, f), 'w').write(s)
            rel = rel[:-len('index.html')] or './'
            if rel != './': rel = './' + rel
        elif f == 'sw.js': continue
        else: rel = './' + rel
        files.append(rel)
files.sort()
h = hashlib.sha1(open('/home/claude/piano/site/sw.template.js', 'rb').read())
for root, dirs, fs in sorted(os.walk(OUT)):
    for f in sorted(fs):
        if f != 'sw.js': h.update(open(os.path.join(root, f), 'rb').read())
sw = open('/home/claude/piano/site/sw.template.js').read().replace('__VERSION__', h.hexdigest()[:10]).replace('__FILES__', json.dumps(files, indent=2))
open(f'{OUT}/sw.js', 'w').write(sw)
print(len(files), 'files to keep offline; version', h.hexdigest()[:10])
