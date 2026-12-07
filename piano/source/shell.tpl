<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{TITLE}</title>
<meta name="description" content="{DESC}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Spectral:ital,wght@0,400;0,600;1,400&family=Atkinson+Hyperlegible:wght@400;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../player.css">
</head>
<body>
<div id="app">
  <header>
    <a id="back" href="../">All pieces</a>
    <h1>{H1}<span>{COMPOSER}</span></h1>{MVTS}
    <div id="where" aria-live="polite">Bar <b id="barNo">0</b> of <span id="barTotal"></span></div>
    <div id="midi"><i></i><span id="midiName">No MIDI keyboard</span><button id="midiBtn" type="button">Connect</button><button id="micBtn" type="button">Use microphone</button><span id="micMeter" aria-hidden="true"><b></b></span></div>
  </header>

  <div id="controls">
    <div class="group"><div class="seg" role="group" aria-label="Mode">
      <button type="button" data-mode="wait" aria-pressed="true">Wait for me</button>
      <button type="button" data-mode="listen" aria-pressed="false">Listen</button>
    </div></div>
    <div class="group"><span class="lbl">Hands</span><div class="seg" role="group" aria-label="Hands">
      <button type="button" data-hand="B" aria-pressed="true">Both</button>
      <button type="button" data-hand="R" aria-pressed="false">Right</button>
      <button type="button" data-hand="L" aria-pressed="false">Left</button>
    </div></div>
    <div class="group" id="otherGroup"><span class="lbl">Other hand</span><div class="seg" role="group" aria-label="Other hand">
      <button type="button" data-other="play" aria-pressed="true">Play it for me</button>
      <button type="button" data-other="mute" aria-pressed="false">Silent</button>
    </div></div>
    <div class="group"><label><input type="checkbox" id="loopOn"> Loop bars</label>
      <input type="number" id="loopA" min="0" max="33" value="1" aria-label="Loop from bar"> to
      <input type="number" id="loopB" min="0" max="33" value="4" aria-label="Loop to bar"></div>
    <div class="group"><label class="lbl" for="tempo">Tempo</label><input type="range" id="tempo" min="30" max="120" value="80"><span id="tempoVal">80%</span></div>
    <div class="group"><label class="lbl" for="sound">App sound</label><select id="sound">
      <option value="laptop">Laptop</option><option value="piano">Through my piano</option><option value="off">Off</option></select></div>
    <div class="group" id="micGroup" hidden><label class="lbl" for="micSens">Mic sensitivity</label><input type="range" id="micSens" min="0" max="100" value="50"></div>
    <div class="group"><button class="btn" id="restart" type="button">Start again</button></div>
    <div id="stats" aria-live="polite"></div>
  </div>

  <div id="score" title="Click a note to start from there">
    <div id="strip"><div id="cursor"></div></div>
    <div class="hint">Click or tap any note to start there. Arrow keys step, space plays.</div>
  </div>
  <div id="bars" aria-label="Bars"></div>
  <div id="fall"><canvas id="fallC" aria-hidden="true"></canvas><div id="msg"></div></div>
  <div id="keys"><canvas id="keysC" aria-label="Piano keyboard: click a key to play it"></canvas></div>
  <footer>{CREDIT} An AI project by <a href="../../">Studio AI Ludo</a>.</footer>
</div>

<script>window.PIECE = {CONFIG};</script>
<script src="../player.js"></script>
</body>
</html>
