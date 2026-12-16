<script setup>
  // The conclusions of the student, before the ones of the lesson (src/selfCheck.js): write them (or
  // not), compare them idea by idea, and then the card shows the conclusions of the lesson.
  import { ref, computed, nextTick } from 'vue'
  import { t } from '@/i18n'
  import { sentences, allMarked, countLevel, markComplete, marksForRecord } from '@/selfCheck'

  const props = defineProps({
    check:     { type: Object, required: true },
    state:     { type: Object, default: () => ({}) },
    rt:        { type: Function, required: true },     // text of the card -> HTML in the language
    recording: { type: Boolean, default: false },      // the record of the lesson is on
  })
  const emit = defineEmits(['change', 'event'])
  const change = (data) => emit('change', { ...props.state, ...data })

  const draft   = computed({ get: () => props.state.draft ?? '', set: (v) => change({ draft: v }) })
  const ideas   = computed(() => props.check.ideas ?? [])
  const phrases = computed(() => sentences(props.state.text))
  const marks   = computed(() => props.state.marks ?? [])
  const canClose = computed(() => sentences(draft.value).length > 0)
  const rootEl = ref(null)

  function closeText() {
    const text = draft.value.trim()
    change({ text, draft: '', marks: [] })
    emit('event', { step: 'text', text })
    nextTick(() => rootEl.value?.querySelector('.self-level')?.focus({ preventScroll: true }))
  }
  function skip() {
    change({ skipped: true })
    emit('event', { step: 'skip' })
  }

  // the idea that waits for its sentence
  const waiting = computed(() => marks.value.findIndex(m => m && !markComplete(m)))
  function mark(k, level) {
    const list = ideas.value.map((_, i) => marks.value[i] ?? null)
    // (only one idea waits at a time; with only one sentence in the text, there is nothing to choose)
    if (waiting.value >= 0 && waiting.value !== k) list[waiting.value] = null
    list[k] = level === 'no' ? { level } : { level, phrase: list[k]?.phrase ?? (phrases.value.length === 1 ? 0 : null) }
    change({ marks: list })
  }
  function choosePhrase(i) {
    if (waiting.value < 0) return
    change({ marks: marks.value.map((m, k) => (k === waiting.value ? { ...m, phrase: i } : m)) })
  }
  const complete = computed(() => allMarked(marks.value, ideas.value.length))
  function finish() {
    change({ done: true })
    emit('event', { step: 'marks', marks: marksForRecord(marks.value, props.state.text) })
  }
  const LEVELS = computed(() => [['yes', '✓ ' + t('It is there')], ['part', '≈ ' + t('In part')], ['no', '✗ ' + t('It is not')]])
  const levelText = (m) => LEVELS.value.find(([l]) => l === m?.level)?.[1] ?? ''
</script>

<template>
  <div class="self-check" id="self-check" ref="rootEl">
    <!-- 1. The text of the student -->
    <template v-if="!state.text && !state.skipped">
      <div class="step-description" v-html="rt(check.prompt)"></div>
      <textarea id="self-check-text" v-model="draft" rows="6" maxlength="3000" :aria-label="t('Your conclusions')"
                :placeholder="t('Your conclusions, in your own words')" @keydown.stop></textarea>
      <p class="self-note">{{ recording ? t('When you go on, the text is closed, and it is kept in the record of the lesson, for your teacher.')
                                        : t('When you go on, the text is closed. It stays in this browser: nobody else sees it.') }}</p>
      <div class="self-actions">
        <button class="tutorial-btn" id="self-check-skip" data-track="self-check-skip" @click="skip">{{ t('I prefer not to write them') }}</button>
        <button class="tutorial-btn tutorial-btn-primary" id="self-check-close" data-track="self-check-close" :disabled="!canClose" @click="closeText">{{ t('Compare them with the ones of the lesson') }}</button>
      </div>
    </template>

    <!-- 2. The comparison, idea by idea -->
    <template v-else-if="state.text && !state.done">
      <div class="self-title">{{ t('Your text') }}</div>
      <div class="self-text" id="self-check-phrases" :class="{ asking: waiting >= 0 }">
        <button v-for="(p, i) in phrases" :key="i" class="self-phrase" :data-track="`self-phrase-${i}`" :disabled="waiting < 0" @click="choosePhrase(i)">{{ p }}</button>
      </div>
      <div class="self-title">{{ t('Is each idea of the lesson in your text?') }}</div>
      <ol class="self-ideas">
        <li v-for="(idea, k) in ideas" :key="k" :class="{ now: waiting === k }">
          <div v-html="rt(idea)"></div>
          <div class="self-levels">
            <button v-for="[level, label] in LEVELS" :key="level" class="self-level" :class="[level, { chosen: marks[k]?.level === level }]"
                    :id="`self-check-${k}-${level}`" :data-track="`self-check-${k}-${level}`" :aria-pressed="marks[k]?.level === level" @click="mark(k, level)">{{ label }}</button>
          </div>
          <div v-if="waiting === k" class="self-ask" role="status">👆 {{ t('Click, in your text, the sentence that says it. If you do not find it, the idea is not there.') }}</div>
          <div v-else-if="Number.isInteger(marks[k]?.phrase)" class="self-quote">«{{ phrases[marks[k].phrase] }}»</div>
        </li>
      </ol>
      <div class="self-actions">
        <button class="tutorial-btn tutorial-btn-primary" id="self-check-finish" data-track="self-check-finish" :disabled="!complete" @click="finish">{{ t('See the conclusions of the lesson') }}</button>
      </div>
    </template>

    <!-- 3. With the conclusions of the lesson: the own ones, folded -->
    <details v-else-if="state.done" class="self-done" id="self-check-done">
      <summary>{{ t('Your conclusions: {yes} of {n} ideas, and {part} in part', { yes: countLevel(marks, 'yes'), n: ideas.length, part: countLevel(marks, 'part') }) }}</summary>
      <p class="self-own">{{ state.text }}</p>
      <ul><li v-for="(idea, k) in ideas" :key="k"><b>{{ levelText(marks[k]) }}:</b> <span v-html="rt(idea)"></span></li></ul>
    </details>
  </div>
</template>

<style scoped>
  .self-check { text-align: left; }
  #self-check-text { width: 100%; box-sizing: border-box; font: inherit; font-size: 1.02rem; padding: 8px; border: 1px solid #b0a060; border-radius: 6px; resize: vertical; }
  .self-note { margin: 4px 0 8px; color: #666; font-size: 0.88rem; }
  .self-actions { display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap; margin: 8px 0; }
  .self-title { font-weight: 700; margin: 8px 0 4px; }
  .self-text { padding: 8px 10px; background: white; border: 2px solid #ddd; border-radius: 6px; max-height: 26vh; overflow-y: auto; }
  .self-text.asking { border-color: #ff9800; }
  .self-phrase { display: inline; font: inherit; text-align: left; background: none; border: none; border-radius: 4px; padding: 1px 3px; color: #222; cursor: default; }
  .asking .self-phrase { cursor: pointer; background: #fff3d6; margin: 1px; }
  .asking .self-phrase:hover, .asking .self-phrase:focus-visible { background: #ffd180; outline: none; }
  .self-ideas { margin: 0; padding-left: 1.4em; }
  .self-ideas li { margin-bottom: 8px; padding: 4px 6px; border-radius: 6px; }
  .self-ideas li.now { background: #fff3d6; }
  .self-levels { display: flex; gap: 8px; margin-top: 4px; flex-wrap: wrap; }
  .self-level { font: inherit; font-size: 0.92rem; padding: 3px 12px; border: 1.5px solid #9db8e8; border-radius: 14px; background: white; color: #1a4fb3; cursor: pointer; }
  .self-level:hover, .self-level:focus-visible { background: #e8f0ff; }
  .self-level.chosen { color: white; }
  .self-level.yes.chosen { background: #2e7d32; border-color: #2e7d32; }
  .self-level.part.chosen { background: #b26a00; border-color: #b26a00; }
  .self-level.no.chosen { background: #8e1b1b; border-color: #8e1b1b; }
  .self-ask { margin-top: 4px; color: #8a4f00; font-size: 0.92rem; }
  .self-quote { margin-top: 4px; color: #555; font-style: italic; font-size: 0.92rem; }
  .self-done { margin: 10px 0; padding: 6px 10px; background: white; border: 1px solid #e0cf8a; border-radius: 6px; }
  .self-done summary { cursor: pointer; font-weight: 600; }
  .self-own { white-space: pre-wrap; margin: 6px 0; }
  .self-done ul { margin: 0; padding-left: 1.2em; }
</style>
