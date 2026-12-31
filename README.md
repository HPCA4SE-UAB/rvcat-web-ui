# RVCAT-WEB

Web interface of RVCAT (**R**ead, **V**isualize, **C**ompare, **A**nalyze,
**T**une), an educational tool that explains why a program takes the time it
takes on an out-of-order processor.

RVCAT simulates **realistic programs**: not large, but not toy loops either,
such as sorting, searching, matrix products or vectorized loops, executed with
real data. It also simulates **realistic processors**: dispatch and retire
widths, ROB, execution ports and latencies, branch prediction and speculation,
a data cache with its buffers, and prefetching. For each program it shows the
performance bounds and the dependence graph, the results of the simulation, and
a cycle-by-cycle timeline with the critical path. Guided lessons lead students
through it.

The app is fully static: the RVCAT simulator (Python) runs in the browser with
[Pyodide](https://pyodide.org/) inside a Web Worker (`public/worker.js`), and
the user interface is built with Vue 3 and Vite.

| Repository | Role |
| --- | --- |
| [JCMoure/RVCAT](https://github.com/JCMoure/RVCAT) | Python simulator, packaged as `public/rvcat-0.1-py3-none-any.whl` |
| [JCMoure/rvcat-web-ui](https://github.com/JCMoure/rvcat-web-ui) (`origin`) | Development; every push to `main` deploys a testing site |
| [HPCA4SE-UAB/rvcat-web-ui](https://github.com/HPCA4SE-UAB/rvcat-web-ui) (`hpca`) | Releases; deploys the site used by students |

## Creating programs, processors and lessons

- **With the editors of RVCAT**: open the app with `?author` (author mode) to
  use the program editor and to edit the processor in its panel (ports,
  latencies, cache). Both can be saved as JSON files.
- **With a description**: [programs.md](.claude/skills/rvcat-lessons/programs.md)
  is enough to write a program file from C code, assembly or a description of
  a loop; give it to an AI together with the code.
  [processors.md](.claude/skills/rvcat-lessons/processors.md) does the same for
  a processor, from a description of a real or imagined core.
- **Lessons**: their format is in [docs/lessons.md](docs/lessons.md), and the
  skill [rvcat-lessons](.claude/skills/rvcat-lessons/SKILL.md) explains how to
  write one.

The rules that the program editor checks are in
[docs/program-editor-rules.md](docs/program-editor-rules.md), and the execution
of programs with real data is described in
[docs/functional-execution.md](docs/functional-execution.md).

## Development

```sh
npm install
npm run dev          # development server: http://localhost:5173/rvcat-web-ui/
npx vitest run       # unit tests (npm run test:unit for watch mode)
npm run lint         # ESLint (with --fix)
npm run build        # production build in dist/
npm run build:students   # only the lessons of "studentLessons"; records for "studentRecords" (public/index.json)
```

`scripts/rvcat-sim.py` runs the same simulator from the command line (needs
Python and numpy): static analysis and simulation of a program on a processor,
to get the numbers of a lesson.

## Updating the Python simulator

With the RVCAT repository checked out next to this one (`../RVCAT`, or set
`RVCAT_DIR`), run:

```sh
npm run update-wheel
```

It builds the wheel with pip and copies it to `public/`. Commit the new wheel.

## Releasing

1. Push work in progress to `origin` (`git push origin main`) and check the
   testing site.
2. Bump `RVCAT_VERSION` in `src/common.js` and `version` in `package.json`
   (e.g. `1.20` and `1.20.0`) and commit. Users' saved data is cleared when the
   version changes.
3. Run `npm run release` (`npm run release -- --dry-run` to only run the checks).
   It verifies that both remotes are already contained in `main`, runs the
   version check, lint, tests and build, creates the tag `v<version>` and pushes
   `main` and the tag to `origin` and `hpca`.

GitHub Actions (`.github/workflows/deploy-pages.yml`) runs the same checks on
every push and pull request, and deploys to GitHub Pages on pushes to `main`.

## What the model leaves out

RVCAT keeps the model simple, and its help explains how a real processor
differs. It does not model memory dependences between loads and stores
(store-to-load forwarding, load/store queue). Latencies, ports and memory
addresses are not in the program: they come from the processor and from the
data. The in-app help (the ⓘ button of each panel) describes every part of the
model.
