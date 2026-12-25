// The lesson files: the ones of public/lesson (distributed with RVCAT), or the file of the variable
// LESSON (a lesson being written):  LESSON=path/to/lesson.json npx vitest run --reporter=default src/lessonFiles.test.js
// The warnings are printed; the errors make the test fail.
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve, dirname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import process from 'node:process'
import { checkLessonFile } from './lessonCheck'

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public')
const names = (dir) => readdirSync(join(PUBLIC, dir)).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5))
const known = { programs: names('program'), processors: names('processor'),
                glossary: JSON.parse(readFileSync(join(PUBLIC, 'glossary.json'), 'utf8')).terms }
const files = process.env.LESSON ? [resolve(process.env.LESSON)] : names('lesson').map(n => join(PUBLIC, 'lesson', `${n}.json`))

describe('lesson files', () => {
  it.each(files.map(file => [basename(file), file]))('%s', (_, file) => {
    const { errors, warnings } = checkLessonFile(JSON.parse(readFileSync(file, 'utf8')), known)
    if (warnings.length) console.warn(`${file}: ${warnings.length} warnings\n  ${warnings.join('\n  ')}`)
    expect(errors).toEqual([])
  })
})
