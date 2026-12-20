<script setup>
  // The terms of the glossary of a lesson ("glossary" of the tutorial: { key: { term: T, def: T } }). In a text,
  // <u data-term="key">words</u> is underlined; a click on it shows the definition next to it, and a click
  // anywhere else (or Esc) closes it. It works in the cards, the guide and the help.
  import { ref, onMounted, onUnmounted, nextTick } from 'vue'
  import { localized } from '@/i18n'

  const props = defineProps({ glossary: { type: Object, default: () => ({}) } })
  const shown = ref(null)        // { term, def, left, top }
  const box = ref(null)

  async function open(el) {
    const entry = props.glossary?.[el.dataset.term]
    if (!entry) return
    const r = el.getBoundingClientRect()
    shown.value = { term: localized(entry.term), def: localized(entry.def), left: r.left, top: r.bottom + 6, above: r.top }
    await nextTick()
    const b = box.value?.getBoundingClientRect()
    if (!b) return
    const left = Math.max(8, Math.min(r.left, window.innerWidth - b.width - 8))
    const top = r.bottom + 6 + b.height > window.innerHeight - 8 ? Math.max(8, r.top - 6 - b.height) : r.bottom + 6
    shown.value = { ...shown.value, left, top }
  }
  function click(e) {
    const el = e.target.closest?.('[data-term]')
    if (el && props.glossary?.[el.dataset.term]) {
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
    <div v-if="shown" ref="box" class="glossary-popover" role="tooltip" :style="{ left: `${shown.left}px`, top: `${shown.top}px` }">
      <div class="glossary-term">{{ shown.term }}</div>
      <div class="glossary-def" v-html="shown.def"></div>
    </div>
  </Teleport>
</template>

<style>
  [data-term] { text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 3px; cursor: help; }
  [data-term]:hover { color: #1565c0; }
  .glossary-popover { position: fixed; z-index: 20000; max-width: min(560px, calc(100vw - 16px)); max-height: 70vh; overflow-y: auto; padding: 10px 14px;
                      background: #fffde7; color: #222; border: 1px solid #f9a825; border-radius: 8px;
                      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25); font-size: 1rem; line-height: 1.4; text-align: left; }
  .glossary-term { font-weight: bold; color: #1565c0; margin-bottom: 4px; }
  .glossary-def p { margin: 0 0 6px; }
  .glossary-def p:last-child { margin-bottom: 0; }
</style>
