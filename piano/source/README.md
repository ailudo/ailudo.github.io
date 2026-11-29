# Score source for the Nocturne practice page

The score is the Mutopia Project engraving of Chopin's Nocturne in E-flat major, Op. 9 No. 2
(after G. Schirmer, New York, 1881), licensed CC BY-SA 3.0. The derived files here
(`nocturne.svg`, `nocturne.json`) are shared under the same licence.

- `build.ly`: the Mutopia file upgraded to LilyPond 2.24, laid out on one line, with two engravers added
- `tagger.ily`: the engravers that tag every note head with pitch, timing, hand, fingering, ties and ornaments
- `build_data.py`: turns the tagged SVG into `nocturne.svg` (cropped) and `nocturne.json` (the practice steps)

Rebuild:

    lilypond -dbackend=svg -dno-point-and-click -o strip build.ly
    python3 build_data.py strip.svg ../nocturne.svg ../nocturne.json
