\version "2.24.0"
\language "english"

\header {
  title = "Jingle Bells"
  subtitle = "with a little swing, for beginners"
  composer = "James Lord Pierpont (1857)"
  arranger = "arr. Studio AI Ludo"
}

global = { \key c \major \time 4/4 }

chordSymbols = \chordmode {
  c1:6 a:m7 d:m7 g:7
  f:maj7 c:6 d:7 g:7
  c:6 a:m7 d:m7 g:7
  f:7 c:6 g:7 c:6
  d:m7 df:7 c:6.9
}

% Right hand: the melody, never leaving the C position (C=1 D=2 E=3 F=4 G=5)
upper = {
  \global
  \tempo "Swing" 4 = 100
  e'4-3\mf e' e'2
  e'4 e' e'2
  e'4 g'-5 c'4.-1 d'8-2
  \acciaccatura ef'8-2 e'1-3
  f'4-4 f' f'4. f'8
  f'4 e'-3 e' e'8 e'
  e'4 d'-2 d' e'-3
  d'2-2 g'-5
  e'4-3 e' e'2
  e'4 e' e'2
  e'4 g'-5 c'4.-1 d'8-2
  \acciaccatura ef'8-2 e'1-3
  f'4-4 f' f'4. f'8
  f'4 e'-3 e' e'8 e'
  g'4-5 g' f'-4 d'-2
  c'1-1
  \bar "||"
  e'4-3^"Tag" g'-5 c'4.-1 d'8-2
  \acciaccatura ef'8-2 e'2.-3 r4
  <d'-2 e'-3 g'-5>1\fermata
  \bar "|."
}

% Left hand: two-note jazz shells (5 on the bottom note, 1 on the top) in a Charleston rhythm
lower = {
  \global \clef bass
  <c-5 a-1>4.\mp <c a>8 r2
  <a,-5 g-1>4. <a, g>8 r2
  <d-5 c'-1>4. <d c'>8 r2
  <g,-5 f-1>4. <g, f>8 r2
  <f,-5 e-1>4. <f, e>8 r2
  <c-5 a-1>4. <c a>8 r2
  <d-5 c'-1>4. <d c'>8 r2
  <g,-5 f-1>4. <g, f>8 r2
  <c-5 a-1>4. <c a>8 r2
  <a,-5 g-1>4. <a, g>8 r2
  <d-5 c'-1>4. <d c'>8 r2
  <g,-5 f-1>4. <g, f>8 r2
  <f,-5 ef-1>4. <f, ef>8 r2
  <c-5 a-1>4. <c a>8 r2
  <g,-5 f-1>4. <g, f>8 r2
  <c-5 a-1>2 r2
  <d-5 c'-1>4. <d c'>8 r2
  <df-5 cf'-1>2. r4
  <c-5 a-1>1\fermata
}

\score {
  <<
    \new ChordNames \chordSymbols
    \new PianoStaff <<
      \new Staff = "upper" \upper
      \new Staff = "lower" \lower
    >>
  >>
  \layout {}
}
