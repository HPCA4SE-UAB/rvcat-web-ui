<script setup>
  // The terms of the glossary (src/glossary.js: public/glossary.json, and the terms of the tutorial in progress).
  // In a text, <u data-term="key">words</u> is underlined; a click on it shows the definition (see place), and a
  // click anywhere else (or Esc) closes it. It works in the cards, the guide and the help windows. The other
  // terms inside a definition are underlined too: a click on one shows its definition in the same box, and
  // the ◀ button goes back to the previous term.
  import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
  import { localized, locale, t } from '@/i18n'
  import { glossary } from '@/glossary'
  import { linkTerms } from '@/glossaryLinks'

  const shown = ref(null)        // { key, left, top, width, placed }
  const box = ref(null)
  const history = ref([])        // the terms shown before, in the same box
  const entry = computed(() => (shown.value ? glossary.value[shown.value.key] : null))
  // the definition, with the other terms underlined (not the term itself)
  const def = computed(() => {
    if (!entry.value) return ''
    const others = { ...glossary.value }
    delete others[shown.value.key]
    return linkTerms(localized(entry.value.def), others, locale.value)
  })

  // The place of the box. The definition is a parenthesis in the activity: it may cover anything, but all
  // of it must be seen at once (no scroll) and near the centre of the screen; if it can, it does not cover
  // the card of the lesson. The widths tried go from 32rem to 52rem (longer lines are hard to read): the
  // place nearest the centre, outside the card, with any of them, if it is near the centre (its middle at
  // most a quarter of the window from the middle of the window); or else, at the centre, the narrowest
  // width from 36rem with which the whole text fits in the window.
  const MARGIN = 12
  function cardRect() {
    for (const el of document.querySelectorAll('.guide-box, .tutorial-tooltip, .question-panel')) {
      const r = el.getBoundingClientRect()
      if (r.width && r.height && !el.matches('.tooltip-hidden, .question-measuring')) return r
    }
    return null
  }
  async function place() {
    await nextTick()
    const el = box.value
    if (!el || !shown.value) return
    const vw = window.innerWidth, vh = window.innerHeight
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
    const maxW = vw - 2 * MARGIN, maxH = vh - 2 * MARGIN
    const lo = MARGIN, hiX = vw - MARGIN, hiY = vh - MARGIN
    const c = cardRect()
    // the place nearest the centre inside a free region [x0,x1]×[y0,y1], or null if the box does not fit
    const fit = (w, h, x0, x1, y0, y1) => {
      if (x1 - x0 < w || y1 - y0 < h) return null
      const cx = (vw - w) / 2, cy = (vh - h) / 2
      const left = Math.min(Math.max(cx, x0), x1 - w), top = Math.min(Math.max(cy, y0), y1 - h)
      return { left, top, w, d: Math.hypot(left + w / 2 - vw / 2, top + h / 2 - vh / 2) }
    }
    el.style.maxHeight = 'none'
    let free = null, fallback = null
    for (let k = 32; k <= 52; k += 2) {
      const w = Math.min(k * rem, maxW)
      el.style.width = `${w}px`
      const h = el.scrollHeight
      if (!fallback && (k >= 36 || w >= maxW) && (h <= maxH || w >= maxW || k === 52)) fallback = { w, h: Math.min(h, maxH) }
      if (c && h <= maxH) {
        for (const o of [fit(w, h, lo, c.left - MARGIN, lo, hiY), fit(w, h, c.right + MARGIN, hiX, lo, hiY),
                         fit(w, h, lo, hiX, lo, c.top - MARGIN), fit(w, h, lo, hiX, c.bottom + MARGIN, hiY)])
          if (o && Math.abs(o.left + w / 2 - vw / 2) <= vw / 4 && Math.abs(o.top + h / 2 - vh / 2) <= vh / 4 && (!free || o.d < free.d - 1)) free = o
      }
      if (w >= maxW) break
    }
    const best = free ?? { w: fallback.w, left: Math.max(lo, (vw - fallback.w) / 2), top: Math.max(lo, (vh - fallback.h) / 2) }
    el.style.width = `${best.w}px`
    el.style.maxHeight = ''
    shown.value = { ...shown.value, left: best.left, top: best.top, width: best.w, placed: true }
  }
  async function show(key) {
    shown.value = { ...(shown.value ?? {}), key, placed: false }
    await place()
    box.value?.scrollTo?.(0, 0)
  }
  async function open(el) {
    const key = el.dataset.term
    if (!glossary.value[key]) return
    if (box.value?.contains(el)) {             // a term of a definition: in the same box
      if (key === shown.value.key) return
      history.value = [...history.value, shown.value.key]
    } else history.value = []
    await show(key)
  }
  async function back() {
    if (!history.value.length || !shown.value) return
    const key = history.value[history.value.length - 1]
    history.value = history.value.filter((_, i) => i < history.value.length - 1)
    await show(key)
  }
  function click(e) {
    const el = e.target.closest?.('[data-term]')
    if (el && glossary.value[el.dataset.term]) {
      e.preventDefault()
      e.stopPropagation()
      open(el)
    } else if (shown.value && !box.value?.contains(e.target)) shown.value = null
  }
  // (before the guide, that takes the keys)
  function keys(e) { if (shown.value && e.key === 'Escape') { e.stopPropagation(); shown.value = null } }
  onMounted(() => { window.addEventListener('click', click, true); window.addEventListener('keydown', keys, true) })
  onUnmounted(() => { window.removeEventListener('click', click, true); window.removeEventListener('keydown', keys, true) })
</script>

<template>
  <Teleport to="body">
    <div v-if="shown && entry" ref="box" class="glossary-popover" id="glossary-popover" role="tooltip" :style="{ left: `${shown.left ?? 0}px`, top: `${shown.top ?? 0}px`, width: shown.width ? `${shown.width}px` : null, visibility: shown.placed ? 'visible' : 'hidden' }">
      <div class="glossary-term">
        <button v-if="history.length" class="glossary-back" id="glossary-back" :title="t('Back to the previous term')"
                @click.stop="back">◀ {{ localized(glossary[history[history.length - 1]]?.term) }}</button>
        <span>{{ localized(entry.term) }}</span>
      </div>
      <div class="glossary-def" v-html="def"></div>
    </div>
  </Teleport>
</template>

<style>
  [data-term] { text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 3px; cursor: help; }
  [data-term]:hover { color: #1565c0; }
  .glossary-popover { position: fixed; z-index: 20000; box-sizing: border-box; width: min(36rem, calc(100vw - 24px)); max-height: calc(100vh - 24px); overflow-y: auto; padding: 12px 16px;
                      background: #fffde7; color: #222; border: 1px solid #f9a825; border-radius: 8px;
                      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.35); font-size: 1.05rem; line-height: 1.4; text-align: left; }
  .glossary-term { font-weight: bold; color: #1565c0; margin-bottom: 4px; display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
  .glossary-back { font: inherit; font-size: 0.85em; font-weight: normal; color: #555; background: #fff8c4; border: 1px solid #f9a825;
                   border-radius: 6px; padding: 1px 8px; cursor: pointer; }
  .glossary-back:hover { background: #fff3a0; color: #1565c0; }
  .glossary-def p { margin: 0 0 6px; }
  .glossary-def p:last-child { margin-bottom: 0; }
</style>
