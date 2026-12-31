// The distribution for the students (the site of HPCA4SE-UAB, built with `npm run build:students`):
// only the lessons listed in "studentLessons" of index.json (scripts/students.mjs removes the others
// from dist), and records of the use of the lessons only for those of "studentRecords". The testing site and `npm run dev` have everything.
export const STUDENTS = import.meta.env.VITE_STUDENTS === 'true'
