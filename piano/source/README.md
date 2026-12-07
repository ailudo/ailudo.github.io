# Score sources for the piano pages

Each piece is a Mutopia Project engraving, licensed CC BY-SA 3.0; the derived SVG and JSON files are shared under the same licence.

- Chopin, Nocturne Op. 9 No. 2 (after G. Schirmer, 1881) in `../nocturne/`
- Mozart, Sonata facile K. 545, three movements (from an IMSLP source) in `../mozart-k545/`
- Jingle Bells (James Lord Pierpont, 1857, public domain), a beginner arrangement with jazz chords and swing by Studio AI Ludo, in `../jingle-bells/`; its source is `jingle.ly` here, built with `{"pickup":"0","secPerWhole":2.4,"padTop":17,"fillFingers":true}`

The pages share one player: `../player.js` and `../player.css`. Each piece folder has a small `index.html` made by `make_site.py` from `shell.tpl`, and an `incipit.svg` (the opening bars for the cover on the shelf) made by `incipit.py`.

To add a piece from Mutopia:

    python3 prepare.py path/to/piece.ly OUTDIR name '{"pickup":"0","secPerWhole":2.0,"markupOrnaments":[]}'

`pickup` is the length of any pick-up bar in whole notes, `secPerWhole` sets the Listen tempo.

## Nocturne notes

The Nocturne score is the Mutopia Project engraving of Chopin's Nocturne in E-flat major, Op. 9 No. 2
(after G. Schirmer, New York, 1881), licensed CC BY-SA 3.0. The derived files here
(`nocturne.svg`, `nocturne.json`) are shared under the same licence.

- `build.ly`: the Mutopia file upgraded to LilyPond 2.24, laid out on one line, with two engravers added
- `tagger.ily`: the engravers that tag every note head with pitch, timing, hand, fingering, ties and ornaments
- `build_data.py`: turns the tagged SVG into `nocturne.svg` (cropped) and `nocturne.json` (the practice steps)

Rebuild:

    lilypond -dbackend=svg -dno-point-and-click -o strip build.ly
    python3 build_data.py strip.svg ../nocturne/nocturne.svg ../nocturne/nocturne.json

## The Mac app

`/piano` is an installable web app: `manifest.webmanifest`, icons in `../icons/`, and `../sw.js`, which keeps every
page, score and (once fetched) the piano samples and fonts available offline. After changing pages or adding a piece,
run `make_site.py`, copy `shelf.html` to the output's `index.html`, then run `app/pwa.py`: it adds the app links to
every page and rewrites `sw.js` with the new file list and a new version, so installed apps pick up the change.

## Microphone mode

`player.js` can listen through the microphone instead of MIDI (for iPad, or any piano without MIDI). The score
already knows which notes come next, so it only confirms them: a note counts when its fundamental and first
harmonics rise clearly (one attack can satisfy only one step), rises explained by a lower note's overtones or by the
chord just played are ignored, and once one note of a chord is heard the rest only need to be sounding.
`mictest/render.py` synthesises piano performances as WAV files (right, wrong, soft, bright, pedalled, noisy) and
`mictest/evaluate.py` plays them through the detector with `piano.micTest(url)` and scores every step as on time,
late or early.
