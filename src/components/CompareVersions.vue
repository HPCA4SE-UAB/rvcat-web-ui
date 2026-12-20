<script setup>
  // Does another version of the program give the same results? (an executable program: unrolled, with SIMD...)
  // RVCAT executes both with the same N, without time, and compares the final values of the registers and
  // arrays of "results" (data of the program), or of the arrays that they write (functional.compare).
  import { computed, inject, onMounted, onUnmounted, ref, toRaw, watch } from 'vue'
  import { t, fmtNum } from '@/i18n'
  import { useRVCAT_Api } from '@/rvcatAPI'
  import { executionFields, isExecutable } from '@/common'
  import { formatValue } from '@/values'

  const props = defineProps({
    process:   { type: Object, required: true },        // the program simulated
    n:         { type: Number, required: true },
    execution: { type: Object, required: true },        // (a new one: the comparison is done again)
  })
  const { registerHandler } = inject('worker')
  const simState = inject('simulationState')
  const { compareExecutions } = useRVCAT_Api()

  const stored = (name) => { try { return JSON.parse(localStorage.getItem(`program.${name}`) ?? 'null') } catch { return null } }
  const programOf = (p) => ({ instruction_list: toRaw(p.instruction_list), rep: p.rep ?? 1, epilogue: p.epilogue ?? [], ...executionFields(toRaw(p)) })

  // the executable programs of the list (in a lesson, only its programs)
  const names = ref([])
  function findPrograms() {
    const all = simState.lesson ? [...simState.lesson.programs, ...(simState.lesson.extraPrograms ?? [])]
      : Object.keys(localStorage).filter(k => k.startsWith('program.')).map(k => k.slice('program.'.length)).sort()
    names.value = all.filter(name => name !== props.process.name && isExecutable(stored(name)))
  }

  const other = ref(''), result = ref(null), failed = ref('')
  let cleanup = null
  async function request() {
    result.value = null
    failed.value = ''
    const program = other.value && stored(other.value)
    if (!program) return
    try {
      await compareExecutions(JSON.stringify(programOf(props.process)), JSON.stringify(programOf(program)), props.n)
    } catch (error) { failed.value = String(error?.message ?? error) }
  }
  onMounted(() => {
    findPrograms()
    cleanup = registerHandler('get_comparison', (data, dataType) => {
      if (dataType === 'error') { failed.value = String(data).trim().split('\n').at(-1); return }
      result.value = JSON.parse(data)
    })
  })
  onUnmounted(() => cleanup?.())
  watch(() => props.execution, () => { findPrograms(); if (!names.value.includes(other.value)) other.value = ''; request() })

  const verdict = computed(() => {
    const r = result.value
    if (failed.value) return { kind: 'bad', text: failed.value }
    if (!r) return null
    if (r.error) return { kind: 'bad', text: `${r.program === 'a' ? props.process.name : other.value}: ${r.error}` }
    if (r.result === null) return { kind: 'none', text: t('Nothing to compare: these programs write no array, and they do not say which registers are their results.') }
    if (r.result === 'equal') return { kind: 'good', text: '✓ ' + t('The same results') }
    if (r.result === 'close') return { kind: 'good', text: '✓ ' + t('The same results, except for the rounding: the FLOAT operations are done in another order') }
    if (r.results.every(x => x.result === 'missing')) return { kind: 'none', text: t('The results of these programs are not the same variables: they are not versions of the same program.') }
    return { kind: 'bad', text: '✗ ' + t('The results are different') }
  })
  const rows = computed(() => (result.value?.results ?? []).map(r => {
    const name = r.kind === 'array' && r.at !== undefined ? `${r.name}[${r.at}]` : r.name
    let values = r.at !== undefined ? { a: formatValue(r.a, r.type), b: formatValue(r.b, r.type) } : null
    if (r.result !== 'equal' && values && values.a === values.b) values = { a: String(r.a), b: String(r.b) }       // (all their digits)
    const note = r.result === 'missing' ? t('only in one of the versions, or with another size')
      : r.result === 'equal' ? (r.kind === 'array' ? t('{n} equal elements', { n: r.elements }) : t('equal'))
      : [r.kind === 'array' ? t('{d} of {n} elements differ', { d: r.differ, n: r.elements }) : '',
         r.max_rel ? t('relative difference {r}', { r: r.max_rel.toExponential(1) }) : ''].filter(Boolean).join(' · ')
    return { ...r, shown: name, values, note }
  }))
</script>

<template>
  <div v-if="names.length" class="exec-group compare-versions" id="compare-versions">
    <label class="compare-title" :title="t('Both programs are executed with the same N, and their final values are compared: to check that a version that you have transformed is right')">
      {{ t('Are the results the same as those of') }}
      <select id="compare-versions-select" v-model="other" @focus="findPrograms" @change="request">
        <option value="">—</option>
        <option v-for="name in names" :key="name" :value="name">{{ name }}</option>
      </select>?
    </label>
    <div v-if="verdict" id="compare-versions-result" role="status">
      <span :class="['compare-verdict', verdict.kind]">{{ verdict.text }}</span>
      <table v-if="rows.length" class="compare-table">
        <thead><tr><th></th><th class="prog">{{ process.name }}</th><th class="prog">{{ other }}</th><th></th></tr></thead>
        <tbody>
          <tr v-for="r in rows" :key="r.name" :class="r.result">
            <td>{{ r.shown }}</td><td>{{ r.values?.a ?? '' }}</td><td>{{ r.values?.b ?? '' }}</td><td class="compare-note">{{ r.note }}</td>
          </tr>
          <tr v-if="result.a"><td class="compare-note">{{ t('instructions') }}</td><td>{{ fmtNum(result.a.instructions) }}</td><td>{{ fmtNum(result.b.instructions) }}</td><td></td></tr>
        </tbody>
      </table>
      <div v-if="result?.inputs?.length" class="compare-verdict bad">⚠ {{ t('The initial values of {names} are not the same in both programs.', { names: result.inputs.join(', ') }) }}</div>
    </div>
  </div>
</template>

<style scoped>
  .compare-versions { margin: 6px 0; }
  .compare-title { color: #444; font-style: italic; }
  .compare-title select { font: inherit; font-style: normal; max-width: 14em; }
  .compare-verdict { display: inline-block; margin: 4px 0; font-weight: 600; }
  .compare-verdict.good { color: #2e7d32; }
  .compare-verdict.bad { color: #b3261e; }
  .compare-verdict.none { color: #555; font-weight: normal; }
  .compare-table { border-collapse: collapse; }
  .compare-table th { font-weight: 600; text-align: right; }
  .compare-table td, .compare-table th { padding: 1px 12px 1px 0; }
  .compare-table td { font-family: monospace; text-align: right; }
  .compare-table td:first-child { text-align: left; font-weight: bold; }
  .compare-table tr.different td, .compare-table tr.missing td { color: #b3261e; }
  .compare-table td.compare-note { font-family: inherit; font-weight: normal; text-align: left; color: #555; }
</style>
