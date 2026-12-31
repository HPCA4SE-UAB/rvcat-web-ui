<script setup>
import { provide } from 'vue'
import { useWorker } from './useWorker'
import SimulatorView from './views/SimulatorView.vue'
import PinnedDetail  from './components/PinnedDetail.vue'

provide('worker', useWorker())
</script>

<template>
    <SimulatorView />
    <PinnedDetail />
</template>

<style>
  /* Names in the texts of lessons: a program (<span class="prog">Base</span>) and a processor (<span class="cpu">L1-CPU</span>),
     each with its own font and a quiet colour: different from the text, without catching the eye; never broken
     at its hyphen (CondMove-random) */
  .prog { font-family: ui-monospace, Consolas, 'Courier New', monospace; font-size: 0.95em; color: #2f5d50; white-space: nowrap; }
  .cpu  { font-family: Georgia, 'Times New Roman', serif; font-variant-numeric: lining-nums; color: #5b4a6e; white-space: nowrap; }
  button .prog, button .cpu { color: inherit; }   /* (on a coloured button: its colour) */
  .question-header .prog, .question-header .cpu { color: inherit; }   /* (on the coloured header of a question: white) */
  /* a table in a card of a lesson (or in a stop of its animation) goes centred */
  .tutorial-tooltip table, .guide-box table { margin-left: auto; margin-right: auto; }
  /* no last line of a few letters in a paragraph of a card, when the card cannot be wider (src/cardFit.js) */
  .tutorial-tooltip p, .guide-box p { text-wrap: pretty; }

  /* The page never scrolls: the application fills the window and each panel scrolls inside */
  html {
    height:   100%;
    overflow: hidden;
  }

  body {
    font-family: 'Trebuchet MS', sans-serif;
    font-size:  initial;
    height:     100%;
    margin:     0;
    padding:    0;
    overflow:   hidden;
    background: #e3e3e3;
  }

  ::-webkit-scrollbar {
    width: 0.75vh;
    height:0.75vh;
  }
  ::-webkit-scrollbar-track {
    width:10px;
    background:none;
  }
  ::-webkit-scrollbar-thumb {
    background:rgb(167, 167, 167);
    border-radius:10px;
    height:0.75vh;
  }
  ::-webkit-scrollbar-thumb:hover {
    background: #8b8b8b;
  }

  .main {
    height:   100%;
    width:    100%;
    box-sizing: border-box;   /* the padding stays inside the 100% */
    overflow: auto;
    padding:  1px;
    z-index:  10;
    position: relative;
    background:    white;
    border-radius: 5px;
    box-shadow:    0 1px 0 rgba(0,0,0,0.08);
  }

  /* while the gutter between the panels is dragged */
  body.dragging-gutter { cursor: col-resize; user-select: none; }
  body.dragging-gutter canvas, body.dragging-gutter svg { pointer-events: none; }

  .header {
    display:     flex;
    align-items: center;
    padding:     5px;
    justify-content: space-between;
  }

  /* the Processor and the Program panels: a card each one, with its title on a coloured strip */
  #process-panel { padding: 4px; box-sizing: border-box; }
  #process-panel > .side-card {
    border: 1px solid #8fa3c2; border-radius: 7px; background: #eff1f4; overflow: clip;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.18);
  }
  #process-panel > .side-card + .side-card { margin-top: 8px; }
  #process-panel > .side-card > .header { background: #d3dff2; border-bottom: 1px solid #8fa3c2; padding: 3px 5px; }
  #process-panel > .side-card > .header .header-title { color: #0b2e5c; }
  /* the Program panel takes at most the height left in the column: the C code stays in view, and the table of
     instructions scrolls inside (a guide brings its marked rows near the code); with a tall Processor panel
     above, it keeps some rows (min-height), and the whole column scrolls */
  #process-panel > #program-card { flex: 0 1 auto; min-height: 300px; display: flex; flex-direction: column; }
  #process-panel > #program-card > * { flex-shrink: 0; }
  #process-panel > #program-card > .program-container { flex: 1 1 auto; min-height: 120px; }

  .section-title-and-info {
    display:     flex;
    align-items: center;
    gap:         3px;
    flex-wrap:   nowrap;
    white-space: nowrap;
    margin-right: 6px;
  }

  .header-title {
    font-size:    1.125rem;
    font-weight:  600;
    margin-right: 5px;
  }

  .dropdown-wrapper {
    display:       flex;
    overflow:      auto;
    align-items:   center;
    flex-wrap:     nowrap;
    gap:           0.4rem;
    margin-top:    5px;
    margin-bottom: 5px;
  }
  .dropdown-header {
    all:         unset;  /* button reset */
    width:       auto;
    cursor:      pointer;
    background:  #f3f3f3;
    padding:     6px 10px;
    display:     inline-flex;
    align-items: center;
    gap:         0.4rem;
    font-size:   1.0rem;
  }
  .dropdown-header:hover {
    background: #eaeaea;
  }
  .dropdown-title {
    flex:      1;
    font-size: 1.0rem;
    overflow:  hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .arrow {
    opacity:   0.8;
    font-size: 0.85em;
  }

  .iters-group {
    display:     inline-flex;
    align-items: center;
    gap:         0px;
    margin-top:  3px;
    margin-left: auto;
  }

  .iters-label {
    font-size:  1rem;
    font-weight: normal;
    color: black;
    text-align: center;
    transition: all 0.3s ease;
  }

  .iters-label.highlight {
    font-weight: bold;
    color: #ff6b00;
  }

  .iters-label.highlight-blue {
    font-weight: bold;
    color: #0066cc;
  }

  .iters-label.highlight-green {
    font-weight: bold;
    color: #00aa00;
  }

  .blue-button {
    background: #e6f0ff;
    color:      #1a4fb3;
    border:     1px solid #7aa2e3;
    padding:    3px 6px;
    font-size:  0.875rem;
    line-height:   1.2;
    border-radius: 6px;
    cursor:        pointer;
    font-weight:   600;
    white-space:   nowrap;
    flex-shrink:   1;
    max-height:   fit-content;
    max-width:    fit-content;

    transition:
      background 0.15s ease,
      color 0.15s ease,
      box-shadow 0.15s ease,
      transform 0.05s ease;
  }
  .blue-button.active {
    background:   #1a4fb3;
    border-color: #1a4fb3;
    color:        white;
    box-shadow:   inset 0 0 0 1px rgba(255,255,255,0.4);
  }
  .blue-button:active {
    transform: translateY(1px);
  }
  .blue-button:hover {
    background: #006fb9;
    color:      white;
  }
  .blue-button[disabled] {
    opacity: 0.5;
    cursor:  default;
  }
  .small-btn {
    padding: 3px 0px;
  }

  /* Toggle buttons (show/hide something) look different from action buttons:
     pill shape, white when off (○), light blue when on (✔). */
  .blue-button.toggle-button {
    border-radius: 999px;
    background:    #ffffff;
    color:         #1a4fb3;
    border:        1px solid #9db7e3;
    font-weight:   600;
    padding:       3px 10px;
  }
  .blue-button.toggle-button:not(.active)::before {
    content: '○ ';
    color:   #8a9bb8;
  }
  .blue-button.toggle-button.active {
    background:   #dbe7ff;
    border-color: #1a4fb3;
    color:        #0d3a8c;
    box-shadow:   none;
  }
  .blue-button.toggle-button:hover {
    background: #eef3fd;
    color:      #0d3a8c;
  }

  input {
    font-size: 1rem;
  }

  .modal-overlay {
    position:   fixed;
    top:        0; left: 0; right: 0; bottom: 0;
    background: rgba(0,0,0,0.5);
    display:    flex;
    align-items:     center;
    justify-content: center;
    z-index:         1000;
  }
  .modal         {
    background:    white;
    padding:       20px;
    border-radius: 8px;
    width:         30%;
    position:      relative;
    box-shadow:  0 2px 10px rgba(0,0,0,0.3);
    background:  rgba(255,255,255);
    z-index:     1000;
  }
  .modal-actions {
    display:     flex;
    justify-content: flex-end;
    gap:        10px;
    margin-top: 20px;
  }
  .error {
    color:  red;
    margin: 6px 0;
  }

  .fold-enter-active, .fold-leave-active {
    transition: max-height 0.25s ease, opacity 0.2s ease;
    overflow:   hidden;
  }
  .fold-enter-from, .fold-leave-to {
    max-height: 0;
    opacity:    0;
  }
  .fold-enter-to, .fold-leave-from {
    max-height: 500px;
    opacity:    1;
  }

  .info-icon {
    display:      inline-flex;
    align-items:  center;
    cursor:       pointer;
  }
  .info-img {
    height: 16px;
    width:  16px;
  }

</style>
