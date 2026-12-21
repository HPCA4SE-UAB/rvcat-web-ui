// After `vite build --mode students`: keeps in dist only the lessons of "studentLessons" of
// index.json (the others are not listed and not published), and lists only those.
import { readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'

const dist  = resolve(import.meta.dirname, '..', 'dist')
const file  = join(dist, 'index.json')
const index = JSON.parse(readFileSync(file, 'utf8'))
const keep  = index.studentLessons
if (!Array.isArray(keep) || !keep.length) { console.error('❌ index.json has no "studentLessons"'); process.exit(1) }

index.lesson = keep
delete index.studentLessons
writeFileSync(file, JSON.stringify(index, null, 2))
for (const f of readdirSync(join(dist, 'lesson'))) {
  if (!keep.includes(f.replace(/\.json$/, ''))) rmSync(join(dist, 'lesson', f))
}
console.log(`✅ Students' distribution: lessons ${keep.join(', ')}`)
