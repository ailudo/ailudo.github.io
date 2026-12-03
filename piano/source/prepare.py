"""Prepare a Mutopia LilyPond file for the piano player: upgrade, tag, lay out on one line, build data."""
import re, subprocess, sys, json, os, shutil
src, outdir, name, opts = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
work = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work'); os.makedirs(work, exist_ok=True)
ly = os.path.join(work, name + '.ly'); shutil.copy(src, ly)
subprocess.run(['convert-ly', '-e', ly], capture_output=True)
s = open(ly).read()
s = re.sub(r'(\\version "[^"]+")', r'\1\n\\include "../tagger.ily"', s, count=1)
# name the two staves so the tagger knows the hands
k = 0
def staff(m):
    global k; k += 1
    return '\\new Staff = "%s" ' % ('upper' if k == 1 else 'lower') if k <= 2 else m.group(0)
s = re.sub(r'\\new Staff\s*(?==|\{|<<|\\with)', staff, s)
s = re.sub(r'\\new Staff = "(upper|lower)" = "[^"]*"', r'\\new Staff = "\1"', s)
s = re.sub(r'\\break\b', '', s)
s = re.sub(r'\\layout\s*\{', r'\\layout { \\context { \\Voice \\consists #note-tagger } \\context { \\Staff \\consists #bar-tagger } ', s, count=1)
s = re.sub(r'\\set\s+PianoStaff\.instrumentName\s*=\s*"[^"]*"', '', s)
s += '''
\\paper { page-breaking = #ly:one-line-breaking  bookTitleMarkup = ##f scoreTitleMarkup = ##f
  indent = 0 left-margin = 2 right-margin = 2 top-margin = 2 bottom-margin = 2 }
\\header { tagline = ##f copyright = ##f }
'''
open(ly, 'w').write(s)
r = subprocess.run(['lilypond', '-dbackend=svg', '-dno-point-and-click', '-o', os.path.join(work, name), ly], capture_output=True, text=True, cwd=work)
errs = [l for l in r.stderr.splitlines() if 'error' in l.lower()]
print('\n'.join(errs[:10]) or 'lilypond ok')
os.makedirs(outdir, exist_ok=True)
subprocess.run([sys.executable, '-W', 'ignore', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build_data.py'),
                os.path.join(work, name + '.svg'), os.path.join(outdir, name + '.svg'), os.path.join(outdir, name + '.json'), opts], check=True)
