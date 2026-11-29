<script setup>
  // Replay of the record of a student (author mode), in the simulator: the lesson is started for a
  // student "replay-…" (without record), and this bar plays the events of the record: it goes to the
  // cards of the student, marks each click on the element clicked, repeats on the simulator the
  // clicks on its buttons and the changes of its controls (if "repeat the actions" is on), and writes
  // and submits again in the card the answers of the student. The state of the simulator may differ
  // from the one of the student (what is not recorded: the text written, the keys, the pointer).
  import { t, localized } from '@/i18n'
  import { ref, computed, inject, onBeforeUnmount } from 'vue'
  import { replay, replayEvents, waitBefore, seekPlan, cardMarks, describeEvent, mmss, NOT_REPEATED, NOT_REPEATED_IDS } from '@/lessonReplay'

  const emit = defineEmits(['close'])
  const simState = inject('simulationState')

  const events = computed(() => replayEvents(replay.log))
  const n = computed(() => events.value.length)
  const pos = ref(0)                    // the next event to apply (the current one is pos - 1)
  const playing = ref(false)
  const busy = ref(false)               // going to an event
  const speed = ref(4)
  const shorten = ref(true)             // no wait longer than 3 s
  const repeat = ref(true)              // repeat the clicks and the changes on the simulator
  const waiting = ref(0)                // seconds until the next event
  const note = ref('')                  // what the replay could not do with the current event
  let token = 0

  const steps = computed(() => { try { return JSON.parse(localStorage.getItem(`tutorial.${simState.lesson?.tutorial}`))?.steps ?? [] } catch { return [] } })
  const cardTitle = (id) => {
    const s = steps.value.find(x => x.id === id)
    return s?.title ? String(localized(s.title)).replace(/<[^>]*>/g, '') : id ?? ''
  }
  const current = computed(() => events.value[pos.value - 1] ?? null)
  const currentCard = computed(() => {
    for (let i = pos.value - 1; i >= 0; i--) if (events.value[i].type === 'card') return events.value[i].card
    return null
  })
  const marks = computed(() => cardMarks(events.value).map(m => ({ ...m, left: n.value > 1 ? (100 * m.index) / (n.value - 1) : 0, title: cardTitle(m.card) })))
  const sleep = (ms) => new Promise(r => setTimeout(r, ms))

  // ---- the element of an event, and its mark ----------------------------------------------------
  function find(target) {
    if (!target) return null
    let el = null
    try { el = document.querySelector(`[data-track="${CSS.escape(target)}"]`) ?? document.getElementById(target) } catch { return null }
    const r = el?.getBoundingClientRect()
    return r && r.width > 0 && r.height > 0 ? el : null
  }
  const ring = ref(null)                // { top, left, width, height, text, bad }
  let ringTimer = null
  function mark(el, text, bad = false) {
    if (!el) return
    const r = el.getBoundingClientRect()
    ring.value = { top: r.top - 4, left: r.left - 4, width: r.width + 8, height: r.height + 8, text, bad }
    clearTimeout(ringTimer)
    ringTimer = setTimeout(() => { ring.value = null }, 1400)
  }
  const cardEl = () => document.querySelector('.question-overlay, .tutorial-overlay')
  const repeatable = (el) => repeat.value && el && !NOT_REPEATED.some(sel => el.closest(sel))

  // ---- one event --------------------------------------------------------------------------------
  async function apply(e, fast = false) {
    note.value = ''
    switch (e.type) {
      case 'card':
        // going to an event: the card as not seen yet (no answer nor help of an earlier pass of the replay)
        if (fast) {
          simState.lessonReplayCard = { card: e.card, kind: 'reset', nonce: Date.now() + Math.random() }
          if (simState.lesson?.done?.[e.card]?.help) {
            const rest = Object.fromEntries(Object.entries(simState.lesson.done[e.card]).filter(([k]) => k !== 'help'))
            simState.lesson.done = { ...simState.lesson.done, [e.card]: rest }
          }
          await sleep(50)
        }
        if (simState.lesson?.tutorial) simState.lessonTutorial = { id: simState.lesson.tutorial, action: 'jump', stepId: e.card, nonce: Date.now() }
        await sleep(fast ? 350 : 600)
        return
      case 'click': {
        const el = find(e.target)
        if (!el) { note.value = t('not visible now'); return }
        if (!fast) mark(el, '🖱', !!e.disabled)
        if (!e.disabled && !NOT_REPEATED_IDS.has(e.target) && repeatable(el) && el.matches('button, summary, [role=button]') && !el.disabled) {
          el.click()
          await sleep(fast ? 150 : 50)
        }
        return
      }
      case 'change': {
        const el = find(e.target)
        if (!el) { note.value = t('not visible now'); return }
        if (!fast) mark(el, '✎')
        if (!repeatable(el) || !el.matches('input, select') || e.value === undefined) return
        if (el.type === 'checkbox' || el.type === 'radio') el.checked = e.value === true || e.value === 'true'
        else el.value = e.value
        el.dispatchEvent(new Event('input', { bubbles: true }))
        el.dispatchEvent(new Event('change', { bubbles: true }))
        await sleep(fast ? 150 : 50)
        return
      }
      case 'answer':
      case 'help':
        simState.lessonReplayCard = { card: e.card, kind: e.type, value: e.value, help: e.kind, nonce: Date.now() + Math.random() }
        await sleep(fast ? 150 : 100)
        if (!fast) mark(cardEl(), e.type === 'answer' ? (e.correct ? '✓' : '✗') : '?', e.type === 'answer' && !e.correct)
        return
      case 'predict': {
        const el = find(`ct-predict-${e.predicted}`)
        if (!fast) mark(el, e.ok ? '✓' : '✗', !e.ok)
        if (el && repeat.value && !el.disabled) { el.click(); await sleep(fast ? 120 : 50) }
        else if (!el) note.value = t('not visible now')
        return
      }
      case 'timeline-pin':
        if (!fast) mark(document.getElementById('timeline-panel') ?? find('right-panel'), '📌')
        return
      default:
    }
  }

  // ---- the player -------------------------------------------------------------------------------
  async function play() {
    if (pos.value >= n.value) await seek(0)
    const my = ++token
    playing.value = true
    while (token === my && pos.value < n.value) {
      const ms = waitBefore(events.value, pos.value, { speed: speed.value, cap: shorten.value ? 3000 : 0 })
      const until = performance.now() + ms
      while (token === my && performance.now() < until) {
        waiting.value = Math.ceil((until - performance.now()) / 1000)
        await sleep(Math.min(100, until - performance.now()))
      }
      waiting.value = 0
      if (token !== my) return
      await apply(events.value[pos.value])
      if (token !== my) return
      pos.value++
    }
    if (token === my) playing.value = false
  }
  function pause() { token++; playing.value = false; waiting.value = 0 }
  // the state after the event k: from the card of the event, its events applied quickly
  async function seek(k) {
    pause()
    if (busy.value || !n.value) return
    k = Math.max(0, Math.min(n.value - 1, k))
    busy.value = true
    try {
      const plan = seekPlan(events.value, k)
      if (plan.card >= 0) await apply(events.value[plan.card], true)
      for (const i of plan.apply) await apply(events.value[i], i !== k)
      pos.value = k + 1
    } finally { busy.value = false }
  }
  async function next() {
    pause()
    if (busy.value || pos.value >= n.value) return
    busy.value = true
    try { await apply(events.value[pos.value]); pos.value++ } finally { busy.value = false }
  }
  const nextCard = () => { const m = marks.value.find(x => x.index >= pos.value); if (m) seek(m.index) }
  const prevCard = () => { const m = [...marks.value].reverse().find(x => x.index < pos.value - 1); seek(m ? m.index : 0) }
  function close() { pause(); emit('close') }
  onBeforeUnmount(() => { pause(); clearTimeout(ringTimer) })
</script>

<template>
  <Teleport to="body">
    <div class="rp-bar" id="lesson-replay">
      <div class="rp-row">
        <b class="rp-who" :title="t('Replay of the record of a student, in the simulator (author mode)')">⟲ {{ replay.log?.studentId || t('student') }}</b>
        <button id="replay-prev-card" @click="prevCard" :disabled="busy" :title="t('Previous card')">⏮</button>
        <button id="replay-prev" @click="seek(pos - 2)" :disabled="busy || pos < 2" :title="t('Previous event')">◀</button>
        <button id="replay-play" class="rp-play" @click="playing ? pause() : play()" :disabled="busy" :title="playing ? t('Pause') : t('Play')">{{ playing ? '⏸' : '▶' }}</button>
        <button id="replay-next" @click="next" :disabled="busy || pos >= n" :title="t('Next event')">▶|</button>
        <button id="replay-next-card" @click="nextCard" :disabled="busy" :title="t('Next card')">⏭</button>
        <select id="replay-speed" v-model.number="speed" :title="t('Speed')">
          <option v-for="s in [1, 2, 4, 8, 16]" :key="s" :value="s">{{ s }}×</option>
        </select>
        <label :title="t('No wait longer than 3 s (the time the student thought, or was away)')"><input type="checkbox" id="replay-shorten" v-model="shorten"> {{ t('waits ≤ 3 s') }}</label>
        <label :title="t('Repeat on the simulator the clicks on its buttons, the changes of its controls and the predictions; off: only mark them')"><input type="checkbox" id="replay-repeat" v-model="repeat"> {{ t('repeat the actions') }}</label>
        <span class="rp-count">{{ pos }} / {{ n }}</span>
        <button id="replay-close" class="rp-close" @click="close" :title="t('End the replay (and the lesson)')">✕</button>
      </div>
      <div class="rp-track">
        <input id="replay-scrub" type="range" min="0" :max="Math.max(0, n - 1)" :value="Math.max(0, pos - 1)" :disabled="busy"
               @change="seek(Number($event.target.value))" />
        <i v-for="m in marks" :key="m.index" class="rp-mark" :style="{ left: `calc(${m.left}% )` }" :title="m.title" @click="seek(m.index)"></i>
      </div>
      <div class="rp-now" id="replay-now">
        <template v-if="current">
          <span class="rp-time">{{ mmss(current.t) }}</span>
          <span class="rp-card">{{ cardTitle(currentCard) }}</span>
          <span :class="'rp-ev rp-' + current.type">{{ describeEvent(current, t, cardTitle) }}</span>
          <span v-if="note" class="rp-note">· {{ note }}</span>
        </template>
        <span v-else class="rp-note">{{ t('Press ▶ to replay the record from its start (the actions of the student are repeated; what was not recorded, as the text written or the keys, may make the state differ).') }}</span>
        <span v-if="waiting > 1" class="rp-note"> · {{ t('next event in {s} s', { s: waiting }) }}</span>
        <span v-if="busy" class="rp-note"> · {{ t('going to the event…') }}</span>
      </div>
    </div>
    <div v-if="ring" class="rp-ring" :class="{ bad: ring.bad }" :style="{ top: ring.top + 'px', left: ring.left + 'px', width: ring.width + 'px', height: ring.height + 'px' }">
      <span>{{ ring.text }}</span>
    </div>
  </Teleport>
</template>

<style scoped>
  .rp-bar { position: fixed; left: 50%; bottom: 8px; transform: translateX(-50%); z-index: 2500; width: min(1000px, 96vw);
            background: #fffdf5; border: 2px solid #b26a00; border-radius: 8px; box-shadow: 0 4px 18px rgba(0,0,0,0.25); padding: 4px 10px 6px; font-size: 0.85rem; }
  .rp-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .rp-row button { border: 1px solid #d9b26a; background: #fff; border-radius: 4px; cursor: pointer; padding: 1px 7px; min-width: 2em; }
  .rp-row button:disabled { opacity: 0.4; cursor: default; }
  .rp-row .rp-play { background: #b26a00; color: #fff; border-color: #b26a00; font-weight: 700; }
  .rp-who { color: #8a4f00; margin-right: 6px; }
  .rp-count { margin-left: auto; color: #666; font-variant-numeric: tabular-nums; }
  .rp-close { border: none !important; font-size: 1.1em; }
  .rp-track { position: relative; margin: 3px 0 1px; }
  .rp-track input { width: 100%; margin: 0; }
  .rp-mark { position: absolute; top: -3px; width: 3px; height: 8px; margin-left: -1px; background: #b26a00; cursor: pointer; }
  .rp-now { display: flex; gap: 8px; align-items: baseline; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .rp-time { font-variant-numeric: tabular-nums; color: #666; }
  .rp-card { font-weight: 700; color: #1a4fb3; max-width: 22em; overflow: hidden; text-overflow: ellipsis; }
  .rp-ev { overflow: hidden; text-overflow: ellipsis; }
  .rp-answer, .rp-predict { color: #1a4fb3; font-weight: 600; }
  .rp-note { color: #777; font-size: 0.92em; }
  .rp-ring { position: fixed; z-index: 2600; pointer-events: none; border: 3px solid #b26a00; border-radius: 6px; box-shadow: 0 0 0 4px rgba(178,106,0,0.25);
             animation: rp-pulse 0.7s ease-out; }
  .rp-ring.bad { border-color: #c62828; box-shadow: 0 0 0 4px rgba(198,40,40,0.25); }
  .rp-ring span { position: absolute; top: -1.4em; left: -3px; background: #b26a00; color: #fff; border-radius: 4px; padding: 0 5px; font-size: 0.8rem; }
  .rp-ring.bad span { background: #c62828; }
  @keyframes rp-pulse { from { transform: scale(1.25); opacity: 0.3; } to { transform: scale(1); opacity: 1; } }
</style>
