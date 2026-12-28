<script setup>
  // A piece of general information on RVCAT that is useful only once (e.g. where the usage of each resource
  // is shown): it appears, highlighted, the first time that it is shown in each version of RVCAT, and it goes
  // after MS, or at once with a key or a click. Not in a lesson: its cards explain what they need.
  // localStorage tipsSeen: { name: the version of RVCAT in which the tip was shown }
  import { ref, onMounted, onUnmounted, inject } from 'vue'
  import { RVCAT_VERSION } from '@/common'

  // (tag: the element, with the class of the place: nothing of it is left when the tip goes)
  const props = defineProps({ name: { type: String, required: true }, ms: { type: Number, default: 5000 }, tag: { type: String, default: 'span' } })
  defineOptions({ inheritAttrs: false })     // (the class and the id go to the element of the tip)
  const KEY = 'tipsSeen'
  const simState = inject('simulationState', null)
  const shown = ref(false)
  let timer = null

  function hide() {
    shown.value = false
    clearTimeout(timer)
    window.removeEventListener('keydown', hide, true)
    window.removeEventListener('pointerdown', hide, true)
  }
  onMounted(() => {
    if (simState?.lesson) return
    let seen = {}
    try { seen = JSON.parse(localStorage.getItem(KEY) || '{}') } catch { /* none seen */ }
    if (seen[props.name] === RVCAT_VERSION) return
    try { localStorage.setItem(KEY, JSON.stringify({ ...seen, [props.name]: RVCAT_VERSION })) } catch { /* ignore */ }
    shown.value = true
    timer = setTimeout(hide, props.ms)
    window.addEventListener('keydown', hide, true)
    window.addEventListener('pointerdown', hide, true)
  })
  onUnmounted(hide)
</script>

<template>
  <Transition name="first-time-tip">
    <component :is="tag" v-if="shown" v-bind="$attrs" role="status"><span class="first-time-tip"><slot /></span></component>
  </Transition>
</template>

<style scoped>
  .first-time-tip {
    display:       inline-block;
    padding:       2px 8px;
    background:    #fff3c4;
    border:        1px solid #e0a800;
    border-radius: 4px;
    color:         #3d2f00;
    font-weight:   600;
  }
  .first-time-tip-leave-active { transition: opacity 0.6s ease; }
  .first-time-tip-leave-to     { opacity: 0; }
</style>
