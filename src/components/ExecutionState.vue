<script setup>
  // The state at the end of the functional execution of an executable program (a program with
  // data): the registers (named variables), the outcome of each branch and the first elements of
  // each array. RVCAT gives it in results.execution (docs/functional-execution.md).
  import { t } from '@/i18n'
  import { computed, reactive, ref, watch } from 'vue'
  import { formatValue } from '@/values'
  import { hasLabels } from '@/controlFlow'
  import { decodeHistory, outcomeText } from '@/branchPrediction'
  import CompareVersions from '@/components/CompareVersions.vue'

  const props = defineProps({
    execution:    { type: Object, required: true },
    instructions: { type: Array,  default: () => [] },
    process:      { type: Object, default: null },        // the program, to compare it with other versions
    n:            { type: Number, default: 0 },
  })

  const STORAGE_KEY = 'executionStateOptions'
  const options = reactive({ open: true })
  try { Object.assign(options, JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')) } catch { /* defaults */ }
  watch(options, () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(options)) } catch { /* not saved */ } })

  const labels = computed(() => hasLabels(props.instructions))
  const registers = computed(() => Object.entries(props.execution.registers ?? {})
    .map(([name, r]) => ({ name, type: r.type, value: formatValue(r.value, r.type) })))

  const branches = computed(() => Object.entries(props.execution.branches ?? {})
    .map(([index, b]) => {
      const k = Number(index)
      return { index: k, text: props.instructions[k]?.text ?? '',
               taken: b.taken, executed: b.executed,
               percent: b.executed ? Math.round(100 * b.taken / b.executed) : 0,
               wrong: b.mispredicted ?? null,
               wrongPercent: b.executed ? Math.round(1000 * (b.mispredicted ?? 0) / b.executed) / 10 : 0,
               history: decodeHistory(b.history) }
    }))
  const LETTERS = 32     // a trace up to this length has large boxes, with T (taken) or N (not taken)
  // The execution of a branch pointed in its strip: what its counter predicted, and what happened
  const pointed = ref({ index: -1, k: -1 })
  function pointStrip(event, b) {
    const k = event.target.dataset?.k
    pointed.value = k === undefined ? { index: -1, k: -1 } : { index: b.index, k: Number(k) }
  }
  const pointedText = (b) => {
    const h = pointed.value.index === b.index ? b.history[pointed.value.k] : null
    return h ? `#${pointed.value.k}: ${outcomeText(h.counter, h.taken)}` : ''
  }

  const SHOWN = 16
  const arrays = computed(() => (props.execution.arrays ?? []).map(a => {
    const n = a.dims?.length === 2 ? a.dims[0] * a.dims[1] : a.dims?.[0]
    return {
      name: a.name, type: a.type,
      shape: a.dims?.length === 2 ? `${a.dims[0]}×${a.dims[1]}` : String(n ?? a.values.length),
      base: '0x' + Number(a.base).toString(16),
      values: a.values.slice(0, SHOWN).map(v => formatValue(v, a.type)),
      more: a.truncated || a.values.length > SHOWN,
    }
  }))
</script>

<template>
  <div class="execution-state" id="execution-state">
    <button class="exec-toggle" id="execution-state-toggle" @click="options.open = !options.open"
            :title="t('The values computed by the program (an executable program: its data are real)')">
      {{ options.open ? '▾' : '▸' }} {{ t('Functional execution') }}
      <span class="exec-summary">
        <template v-if="!labels">{{ t('{n} iterations', { n: execution.iterations?.toLocaleString('en-US') }) }} ·</template>
        <template v-else-if="execution.operations">{{ t('{n} algorithmic operations', { n: execution.operations.toLocaleString('en-US') }) }} ·</template>
        {{ t('{n} instructions', { n: execution.instructions?.toLocaleString('en-US') }) }}
      </span>
    </button>
    <div v-if="options.open" class="exec-body">
      <div class="exec-group" id="execution-registers">
        <div class="exec-title" :title="t('Each named variable is a register of the processor: its value at the end of the loop')">
          {{ t('Registers (final values)') }}
        </div>
        <div class="exec-regs">
          <span v-for="r in registers" :key="r.name" class="exec-reg" :title="r.type">
            <span class="reg-name">{{ r.name }}</span> = <span class="reg-value">{{ r.value }}</span>
          </span>
        </div>
      </div>
      <CompareVersions v-if="process" :process="process" :n="n" :execution="execution" />
      <div v-if="branches.length" class="exec-group" id="execution-branches">
        <div class="exec-title">{{ t('Branches') }}</div>
        <div v-for="b in branches" :key="b.index" class="exec-branch" :data-branch="b.index">
          <span class="branch-text">{{ b.index }}: {{ b.text }}</span>
          <span :title="t('Times the branch was taken, of the times it was executed')">{{ t('taken {taken} of {executed} ({p}%)', { taken: b.taken.toLocaleString('en-US'),
                     executed: b.executed.toLocaleString('en-US'), p: b.percent }) }}</span>
          <span v-if="b.wrong !== null" class="branch-wrong prediction-part">{{ t('mispredicted {m} ({p}%)', { m: b.wrong.toLocaleString('en-US'), p: b.wrongPercent }) }}</span>
          <div v-if="b.history.length" class="branch-strip" :class="{ letters: b.history.length <= LETTERS }" @mouseover="pointStrip($event, b)" @mouseleave="pointStrip({ target: {} }, b)">
            <span v-for="(h, k) in b.history" :key="k" :data-k="k" :class="{ taken: h.taken, wrong: h.wrong }">{{ b.history.length <= LETTERS ? (h.taken ? 'T' : 'N') : '' }}</span>
            <template v-if="b.executed > b.history.length">…</template>
          </div>
          <div v-if="b.history.length" class="branch-pointed prediction-part">{{ pointedText(b) }}</div>
        </div>
        <div v-if="branches.some(b => b.history.length)" class="branch-legend">
          <span class="branch-strip"><span class="taken"></span></span> {{ t('taken') }} ·
          <span class="branch-strip"><span></span></span> {{ t('not taken') }}
          <span class="prediction-part">· <span class="branch-strip"><span class="taken wrong"></span><span class="wrong"></span></span> {{ t('mispredicted') }} ·
          {{ t('one box for each execution; point at it to see the 2-bit counter') }}</span>
        </div>
      </div>
      <div v-if="arrays.length" class="exec-group" id="execution-arrays">
        <div class="exec-title">{{ t('Arrays in memory (first elements)') }}</div>
        <div v-for="a in arrays" :key="a.name" class="exec-array">
          <span class="array-head" :title="t('Elements {shape} of {type}, from address {base}', a)">
            {{ a.name }}[{{ a.shape }}] {{ a.type }} @{{ a.base }}:
          </span>
          <span class="array-values">{{ a.values.join(', ') }}{{ a.more ? ', …' : '' }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
  .execution-state { margin: 6px 0; font-size: 0.9em; }
  .exec-toggle {
    background: none; border: none; padding: 2px 0; cursor: pointer; font-weight: bold;
    font-size: inherit; color: inherit; text-align: left;
  }
  .exec-summary { font-weight: normal; color: #555; margin-left: 6px; }
  .exec-body { padding-left: 14px; }
  .exec-group { margin: 4px 0; }
  .exec-title { color: #444; font-style: italic; }
  .exec-regs { display: flex; flex-wrap: wrap; gap: 2px 14px; font-family: monospace; }
  .reg-name { font-weight: bold; }
  .exec-branch { display: flex; flex-wrap: wrap; gap: 0 12px; margin-bottom: 4px; }
  /* the executions of a branch, in order: the colour is the outcome, and the mark below, a misprediction */
  .branch-strip { display: inline-flex; flex-wrap: wrap; gap: 2px 0; max-height: 110px; overflow-y: auto; line-height: 1; }
  .exec-branch .branch-strip { flex-basis: 100%; }
  .branch-strip > span {
    width: 8px; height: 16px; box-sizing: border-box; background: #cfdcf0;
    border-right: 1px solid white; border-bottom: 5px solid white;
  }
  .branch-strip > .taken { background: #2f5fa8; }
  .branch-strip > .wrong { border-bottom-color: #e65100; }
  .branch-strip.letters > span { width: 20px; height: 26px; text-align: center; font: 600 13px/20px Consolas, monospace; color: #222; }
  .branch-strip.letters > .taken { color: white; }
  .exec-branch .branch-strip > span:hover { outline: 1px solid black; }
  .branch-pointed { flex-basis: 100%; min-height: 1.3em; }
  .branch-legend { color: #555; }
  .branch-legend .branch-strip { vertical-align: middle; }
  .branch-text { font-family: monospace; }
  .exec-array { font-family: monospace; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .array-head { font-weight: bold; margin-right: 4px; }
</style>
