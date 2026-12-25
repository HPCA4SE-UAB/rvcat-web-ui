// The glossary of RVCAT, common to all the lessons and to the help windows: public/glossary.json
// ({ terms: { key: { term, forms, def } } }, see its "about"). A tutorial may add terms of its own
// ("glossary" of the tutorial), that take the place of the common ones with the same key.
import { shallowRef, computed } from 'vue'

export const commonGlossary = shallowRef({})
export const lessonGlossary = shallowRef(null)      // the terms of the tutorial in progress (optional)
export const glossary = computed(() => ({ ...commonGlossary.value, ...(lessonGlossary.value ?? {}) }))

export async function loadGlossary() {
  try {
    const res = await fetch('./glossary.json')
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
    commonGlossary.value = (await res.json()).terms ?? {}
  } catch (e) { console.warn('📖⚠️ Cannot load the glossary (glossary.json)', e) }
}
