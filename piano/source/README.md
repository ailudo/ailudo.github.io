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
