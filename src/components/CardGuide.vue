<script setup>
  // The guide of a card ("guide": { "stops": [...] }): it leads the eyes of the student over the
  // simulator, one stop after the other, at the pace of the student. Everything is dark but what the
  // stop points at (its "targets", a hole for each selector), with a message next to it. A stop goes on:
  //  - with its button (Understood);
  //  - with "pick": the student clicks the right element of "options". Each element has its reply
  //    ("replies", by order); after the right one, the button goes on;
  //  - with "click": true: the student clicks the target itself, and the click is passed to it.
  // The panels under the dark layer get no events: the elements to click are covered by buttons. In the
  // record of the student, the click on the target itself has its name (data-track): the replay repeats it.
  import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
  import { t } from '@/i18n'
  import { unionRect, placeBox } from '@/cardGuide'

  const props = defineProps({
    stops: { type: Array, required: true },
    rt:    { type: Function, required: true },     // text of the card -> HTML in the language
  })
  const emit = defineEmits(['done', 'event'])

  const PAD = 5
  const k = ref(0)
  const stop = computed(() => props.stops[k.value] ?? {})
  const size = ref({ w: window.innerWidth, h: window.innerHeight, top: 0 })
  const holes = ref([])          // a rectangle for each selector of the stop
  const marks = ref([])          // frames inside the holes ("mark")
  const picks = ref([])          // the elements that can be clicked
  const picked = ref(null)       // { index, right }
  const started = ref(false)     // the first hole closes in from the whole window
  const boxEl = ref(null), rootEl = ref(null)
  const boxPlace = ref({ left: 0, top: 0, side: 'right' })

  const visible = (selector) => {
    try { return [...document.querySelectorAll(selector)].filter(e => e.getClientRects().length > 0) } catch { return [] }
  }
  const rectOf = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height } }
  const pad = (r) => ({ x: r.x - PAD, y: r.y - PAD, w: r.w + 2 * PAD, h: r.h + 2 * PAD })
  const targets = computed(() => [].concat(stop.value.targets ?? []))

  // The places are measured all the time: the window, the size of the text or the panels can change
  function measure() {
    const bar = document.getElementById('lesson-bar') ?? document.querySelector('header')
    size.value = { w: window.innerWidth, h: window.innerHeight, top: Math.max(0, bar?.getBoundingClientRect().bottom ?? 0) }
    holes.value = targets.value.map(s => unionRect(visible(s).map(rectOf))).filter(Boolean).map(pad)
    marks.value = [].concat(stop.value.mark ?? []).map(s => unionRect(visible(s).map(rectOf))).filter(Boolean)
    const list = stop.value.pick ? visible(stop.value.pick.options) : stop.value.click ? visible(targets.value[0]).slice(0, 1) : []
    picks.value = list.map(el => ({ ...rectOf(el), id: el.id, text: el.textContent.trim().replace(/\s+/g, ' ') }))
    const b = boxEl.value?.getBoundingClientRect()
    if (b) boxPlace.value = placeBox(unionRect(holes.value), { w: b.width, h: b.height }, size.value)
  }
  const shownHoles = computed(() => started.value ? holes.value
    : holes.value.map(() => ({ x: 0, y: size.value.top, w: size.value.w, h: size.value.h - size.value.top })))

  // from the first hole to the second one: e.g. a line of C and its instructions
  const link = computed(() => {
    if (!stop.value.link || holes.value.length < 2) return ''
    const [a, b] = holes.value
    const x1 = a.x + a.w, y1 = a.y + a.h / 2, x2 = b.x + b.w, y2 = b.y + b.h / 2, out = Math.max(x1, x2) + 46
    return `M ${x1 + 2} ${y1} C ${out} ${y1}, ${out} ${y2}, ${x2 + 6} ${y2}`
  })

  const reply = computed(() => picked.value ? stop.value.pick?.replies?.[picked.value.index] : null)
  // (without anything to click, the button goes on)
  const waiting = computed(() => picks.value.length > 0 && ((!!stop.value.pick && !picked.value?.right) || !!stop.value.click))

  async function show(n) {
    k.value = n
    picked.value = null
    await nextTick()
    for (const s of targets.value) visible(s)[0]?.scrollIntoView({ block: 'nearest' })
    measure()
    await nextTick()
    measure()
    rootEl.value?.querySelector(waiting.value ? '.guide-pick' : '#guide-next')?.focus({ preventScroll: true })
  }
  function next() {
    if (waiting.value) return
    if (k.value + 1 < props.stops.length) show(k.value + 1)
    else emit('done')
  }
  async function choose(index) {
    if (stop.value.click) {
      const el = visible(targets.value[0])[0]
      emit('done')
      await nextTick()
      el?.click()
      return
    }
    if (picked.value?.right) return
    const right = index === stop.value.pick.right
    picked.value = { index, right }
    emit('event', { stop: k.value, pick: index, right })
    await nextTick()
    measure()
    if (right) rootEl.value?.querySelector('#guide-next')?.focus({ preventScroll: true })
  }

  // the keys stay in the guide: Tab goes round its buttons, and the arrows move over the elements to click
  function keys(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || !rootEl.value) return
    if (/^F\d+$/.test(e.key)) return
    // (the bar of the lesson, the header and their dialogs, e.g. a comment for the teacher, keep their keys)
    if (document.activeElement?.closest('#lesson-bar, header, .lesson-overlay') || document.querySelector('.lesson-overlay')) return
    const inside = rootEl.value.contains(document.activeElement)
    if (inside && (e.key === 'Enter' || e.key === ' ')) { e.stopPropagation(); return }
    e.preventDefault()
    e.stopPropagation()
    const step = e.key === 'Tab' ? (e.shiftKey ? -1 : 1) : e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
    const buttons = [...rootEl.value.querySelectorAll('button:not(:disabled)')]
    if (!step || !buttons.length) return
    const now = buttons.indexOf(document.activeElement)
    buttons[now < 0 ? 0 : (now + step + buttons.length) % buttons.length].focus({ preventScroll: true })
  }
  let timer = null, opening = null
  onMounted(async () => {
    window.addEventListener('keydown', keys, true)
    timer = setInterval(measure, 150)
    opening = setTimeout(() => { started.value = true }, 80)
    await show(0)
  })
  onUnmounted(() => { window.removeEventListener('keydown', keys, true); clearInterval(timer); clearTimeout(opening) })
  watch(k, (n) => emit('event', { stop: n }), { immediate: true })
</script>

<template>
  <div class="tutorial-guide" id="tutorial-guide" ref="rootEl" role="dialog" aria-modal="true" aria-labelledby="guide-text"
       :style="{ top: `${size.top}px` }">
    <svg class="guide-dark" :width="size.w" :height="size.h">
      <defs>
        <mask id="guide-mask" maskUnits="userSpaceOnUse" x="0" y="0" :width="size.w" :height="size.h">
          <rect x="0" :y="size.top" :width="size.w" :height="size.h" fill="white" />
          <rect v-for="(h, i) in shownHoles" :key="i" class="guide-hole" rx="6" fill="black"
                :style="{ x: `${h.x}px`, y: `${h.y}px`, width: `${h.w}px`, height: `${h.h}px` }" />
        </mask>
        <marker id="guide-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#ff9800" />
        </marker>
      </defs>
      <rect x="0" :y="size.top" :width="size.w" :height="size.h" fill="rgba(15, 23, 42, 0.72)" mask="url(#guide-mask)" />
      <rect v-for="(h, i) in shownHoles" :key="'f' + i" class="guide-hole guide-frame" rx="6"
            :style="{ x: `${h.x}px`, y: `${h.y}px`, width: `${h.w}px`, height: `${h.h}px` }" />
      <rect v-for="(m, i) in marks" :key="'m' + i" class="guide-mark" rx="3" :x="m.x" :y="m.y" :width="m.w" :height="m.h" />
      <path v-if="link" class="guide-link" :d="link" marker-end="url(#guide-arrow)" />
    </svg>
    <button v-for="(p, i) in picks" :key="i" class="guide-pick" :data-k="i" :aria-label="p.text"
            :data-track="stop.click && p.id ? p.id : `guide-pick-${i}`"
            :class="{ right: picked?.index === i && picked.right, wrong: picked?.index === i && !picked.right }"
            :disabled="!!picked?.right"
            :style="{ left: `${p.x}px`, top: `${p.y}px`, width: `${p.w}px`, height: `${p.h}px` }" @click="choose(i)"></button>
    <div class="guide-box" id="guide-box" ref="boxEl" :style="{ left: `${boxPlace.left}px`, top: `${boxPlace.top}px` }">
      <div class="guide-text" id="guide-text" v-html="rt(stop.text)"></div>
      <div v-if="stop.pick" class="guide-question" v-html="rt(stop.pick.question)"></div>
      <div aria-live="polite">
        <div v-if="reply" class="guide-reply" id="guide-reply" :class="picked.right ? 'right' : 'wrong'">
          {{ picked.right ? '✓' : '✗' }} <span v-html="rt(reply)"></span>
        </div>
      </div>
      <div class="guide-actions">
        <span class="guide-count">{{ k + 1 }} / {{ stops.length }}</span>
        <button v-if="!waiting" class="guide-next" id="guide-next" data-track="guide-next" @click="next">{{ t('Understood') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
  .tutorial-guide { position: fixed; left: 0; right: 0; bottom: 0; z-index: 3300; }
  .guide-dark { position: fixed; left: 0; top: 0; pointer-events: none; }
  .guide-hole { transition: x 0.45s ease, y 0.45s ease, width 0.45s ease, height 0.45s ease; }
  .guide-frame { fill: none; stroke: #ff9800; stroke-width: 3; }
  .guide-mark { fill: none; stroke: #ff9800; stroke-width: 2.5; stroke-dasharray: 6 3; }
  .guide-link { fill: none; stroke: #ff9800; stroke-width: 4; }
  .guide-pick {
    position: fixed; padding: 0; margin: 0; background: transparent; border: 2px solid transparent;
    border-radius: 4px; cursor: pointer; box-sizing: border-box;
  }
  .guide-pick:hover:not(:disabled), .guide-pick:focus-visible { border-color: #1a4fb3; background: rgba(26, 79, 179, 0.15); outline: none; }
  .guide-pick.right:disabled { border-color: #2e7d32; background: rgba(46, 125, 50, 0.25); }
  .guide-pick.wrong:not(:disabled) { border-color: #c62828; background: rgba(198, 40, 40, 0.15); }
  .guide-box {
    position: fixed; width: min(480px, calc(100vw - 24px)); max-height: calc(100vh - 90px); overflow-y: auto;
    box-sizing: border-box; background: white; color: #222; text-align: left;
    border: 3px solid #ff9800; border-radius: 10px; padding: 14px 18px; font-size: 1.25rem; line-height: 1.4;
    box-shadow: 0 10px 36px rgba(0, 0, 0, 0.5);
  }
  .guide-box :deep(p) { margin: 0 0 8px; }
  .guide-question { margin-top: 6px; padding-top: 8px; border-top: 1px solid #ddd; }
  .guide-box :deep(.asm) {
    display: flex; flex-wrap: wrap; gap: 2px 12px; align-items: center; margin: 6px 0 10px;
    padding: 8px 10px; background: #f3f6fb; border-radius: 6px; font-size: 1.1rem;
  }
  .guide-box :deep(code) { font-family: Consolas, monospace; white-space: nowrap; }
  .guide-reply { margin-top: 8px; padding: 6px 10px; border-radius: 6px; font-size: 1.1rem; }
  .guide-reply.right { background: #e6f4e7; color: #1b5e20; }
  .guide-reply.wrong { background: #fdecea; color: #8e1b1b; }
  .guide-actions { display: flex; align-items: center; justify-content: space-between; margin-top: 10px; min-height: 2.2em; }
  .guide-count { color: #666; font-size: 0.9rem; }
  .guide-next {
    background: #1a4fb3; color: white; border: none; border-radius: 6px; padding: 8px 18px; font-size: 1.1rem;
    font-weight: 600; cursor: pointer;
  }
  .guide-next:hover { background: #153f8f; }
  .guide-next:focus-visible { outline: 3px solid #ff9800; outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { .guide-hole { transition: none; } }
</style>
