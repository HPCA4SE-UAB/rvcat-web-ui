<script setup>
  // The state at the end of the functional execution of an executable program (a program with
  // data): the registers (named variables), the outcome of each branch and the first elements of
  // each array. RVCAT gives it in results.execution (docs/functional-execution.md).
  import { t } from '@/i18n'
  import { computed, reactive, watch } from 'vue'

  const props = defineProps({
    execution:    { type: Object, required: true },
    instructions: { type: Array,  default: () => [] },
  })

  const STORAGE_KEY = 'executionStateOptions'
  const options = reactive({ open: true })
  try { Object.assign(options, JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')) } catch { /* defaults */ }
  watch(options, () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(options)) } catch { /* not saved */ } })

  const isFloat = type => type === 'single' || type === 'double'

  // A value as the program sees it: integers as they are, floats with 6 significant digits
  function format(value, type) {
    if (typeof value === 'string') return value                     // NaN, inf, -inf
    if (typeof value !== 'number') return String(value)
    if (!isFloat(type)) return String(value)
    if (value === 0) return '0.0'
    const text = Number(value.toPrecision(6)).toString()
    return /[.eE]/.test(text) ? text : text + '.0'
  }

  const registers = computed(() => Object.entries(props.execution.registers ?? {})
    .map(([name, r]) => ({ name, type: r.type, value: format(r.value, r.type) })))

  const branches = computed(() => Object.entries(props.execution.branches ?? {})
    .map(([index, b]) => {
      const k = Number(index)
      return { index: k, text: props.instructions[k]?.text ?? '',
               taken: b.taken, executed: b.executed,
               percent: b.executed ? Math.round(100 * b.taken / b.executed) : 0 }
    }))

  const SHOWN = 16
  const arrays = computed(() => (props.execution.arrays ?? []).map(a => {
    const n = a.dims?.length === 2 ? a.dims[0] * a.dims[1] : a.dims?.[0]
    return {
      name: a.name, type: a.type,
      shape: a.dims?.length === 2 ? `${a.dims[0]}×${a.dims[1]}` : String(n ?? a.values.length),
      base: '0x' + Number(a.base).toString(16),
      values: a.values.slice(0, SHOWN).map(v => format(v, a.type)),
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
        {{ t('{n} iterations', { n: execution.iterations?.toLocaleString('en-US') }) }} ·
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
      <div v-if="branches.length" class="exec-group" id="execution-branches">
        <div class="exec-title">{{ t('Branches') }}</div>
        <div v-for="b in branches" :key="b.index" class="exec-branch"
             :title="t('Times the branch was taken, of the times it was executed')">
          <span class="branch-text">{{ b.index }}: {{ b.text }}</span>
          <span>{{ t('taken {taken} of {executed} ({p}%)', { taken: b.taken.toLocaleString('en-US'),
                     executed: b.executed.toLocaleString('en-US'), p: b.percent }) }}</span>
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
  .exec-branch { display: flex; gap: 12px; }
  .branch-text { font-family: monospace; }
  .exec-array { font-family: monospace; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .array-head { font-weight: bold; margin-right: 4px; }
</style>
