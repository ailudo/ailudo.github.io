import re, json, sys
import xml.etree.ElementTree as ET
ET.register_namespace('', 'http://www.w3.org/2000/svg'); ET.register_namespace('xlink', 'http://www.w3.org/1999/xlink')
def incipit(svg_path, json_path, upto_bar, out):
    d = json.load(open(json_path)); cut = d['bars'][str(upto_bar)][0] - 0.8
    root = ET.parse(svg_path).getroot()
    vb = [float(v) for v in root.get('viewBox').split()]
    for el in list(root):
        if any(x.tag.endswith('line') and float(x.get('x2', 0)) - float(x.get('x1', 0)) > 60 for x in el.iter()): continue   # staff lines, kept and shortened below
        tr = next((x.get('transform') for x in el.iter() if x.get('transform')), '')
        m = re.search(r'translate\(([-\d.]+)', tr)
        if m and float(m.group(1)) > cut: root.remove(el)
    for el in root.iter():
        for a in ('id', 'class'): el.attrib.pop(a, None)
    root.set('viewBox', f'0 {vb[1]} {cut + 0.6} {vb[3]}'); root.attrib.pop('preserveAspectRatio', None)
    # staff lines: shorten to the cut
    for el in root.iter():
        if el.tag.endswith('line') and el.get('x2') and float(el.get('x2')) > cut: el.set('x2', str(cut - 1))
    ET.ElementTree(root).write(out, encoding='unicode')
    s = open(out).read().replace('currentColor', '#1A1C22'); open(out, 'w').write(s)
    print(out, len(s))
O = '/home/claude/piano/site/out'
incipit(f'{O}/nocturne/nocturne.svg', f'{O}/nocturne/nocturne.json', 3, f'{O}/nocturne/incipit.svg')
incipit(f'{O}/mozart-k545/allegro.svg', f'{O}/mozart-k545/allegro.json', 3, f'{O}/mozart-k545/incipit.svg')
incipit(f'{O}/jingle-bells/jingle.svg', f'{O}/jingle-bells/jingle.json', 3, f'{O}/jingle-bells/incipit.svg')
