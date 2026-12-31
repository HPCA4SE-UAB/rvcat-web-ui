# Writing RVCAT processors

This file is enough to write a processor for RVCAT, the teaching simulator of an out-of-order
processor: give it to an AI with a description of a real or imagined processor (an Intel or AMD core,
an ARM core, a small in-order-like machine), and ask for the JSON file. The processors of RVCAT are
models: `public/processor/GC.json` (a large core), `B4.json`, `B2.json` and `B1.json` (smaller ones).

## 1. What a processor is

A processor is the **execution engine** that runs the instructions of a program (programs.md):

```text
 Dispatch (width, branch penalty) → ROB (size) → execution ports (operation types, latencies)
                                                  ↕ memory: cache, fill/write/store buffers, MM
                                   → Retire (width)
```

- **Dispatch** puts up to `dispatch` instructions per cycle into the ROB, in program order.
- The **ROB** holds up to `ROBsize` instructions in flight; when it is full, dispatch stops.
- Each **execution port** starts one instruction per cycle (it is pipelined), of the operation types
  that it lists. An instruction uses one port, chosen among those that execute its type.
- Each operation type has a **latency**: the cycles from its start until its result can be used.
- **Retire** takes out up to `retire` completed instructions per cycle, in program order.
- A mispredicted conditional branch costs `bPenalty` cycles to refill the front-end. The prediction
  (a 2-bit counter per branch) is not configurable.
- The **cache** (optional) is fully associative, LRU and write-back, with fill buffers for the
  misses, write buffers for the dirty victims, and a store buffer.

What a processor does **not** contain: the instructions, their data and their addresses (they come
from the program), and the options of the simulation, chosen in the Simulation panel: the scheduler
(`optimal` or `greedy`) and the speculation (`stall` or `wrong-path`).

## 2. The file

```json
{
  "name": "My-CPU",
  "dispatch": 4, "retire": 5, "ROBsize": 64, "bPenalty": 8,
  "nBlocks": 0, "blkSize": 64, "mPenalty": 12, "mIssueTime": 1,
  "nFillBuffers": 8, "nWriteBuffers": 2, "nStoreBuffers": 16, "rThru": 2, "prefetchDistance": 0,
  "latencies": { "INT": 1, "MEM.LOAD": 4, "MEM.STORE": 1, "FLOAT.ADD": 2, "FLOAT.MUL": 4,
                 "FLOAT.DIV": 11, "FLOAT.DIV.double": 14, "BRANCH": 1 },
  "ports": { "0": ["MEM.LOAD", "MEM.STORE"],
             "1": ["INT", "FLOAT.ADD", "FLOAT.MUL"],
             "2": ["INT", "FLOAT.DIV", "BRANCH"] }
}
```

Write **all the fields**, also those that the processor does not use (the cache fields with
`nBlocks: 0`): a missing field takes a default value, not the one of the processor loaded before.

| Field | Meaning | Range |
| --- | --- | --- |
| `name` | Name in the list of processors | letters, digits, spaces, `_`, `-`, `.` |
| `dispatch` | Instructions per cycle into the ROB | 1–9 |
| `retire` | Instructions per cycle out of the ROB | 1–9 |
| `ROBsize` | Instructions in flight | 1–200 |
| `bPenalty` | Cycles lost after a mispredicted branch | 0–99 |
| `nBlocks` | Lines of the cache (0: no cache, every access hits) | 0–32 |
| `blkSize` | Bytes of a block (a line, a buffer, a transfer with MM) | 8, 16, 32, 64, 128 |
| `mPenalty` (*P*) | Cycles from the request of a block until it reaches its fill buffer | 1–99, ≥ `mIssueTime` |
| `mIssueTime` (*m*) | Cycles that the MM bus is busy with each block (the bandwidth) | 1–99 |
| `nFillBuffers` | Blocks being brought from MM at the same time | 1–32, ≤ `nBlocks` |
| `nWriteBuffers` | Dirty victims waiting to be written into MM | 1–32, ≤ `nBlocks` |
| `nStoreBuffers` | STOREs from their dispatch until their data is in the cache | 1–256 |
| `rThru` | Waiting LOADs that receive their data from the fill buffers per cycle | 1–32 |
| `prefetchDistance` | Hardware prefetch: a LOAD of block B also requests B + D (0: none) | 0–16 |
| `latencies` | Cycles of each operation type (§3) | ≥ 1 |
| `ports` | Operation types of each execution port (§4) | at most 10 ports |

Keep every value in its range. When the file is loaded, RVCAT corrects some of them (the cache
fields and the branch penalty: for example, more fill buffers than lines are lowered to the number
of lines), and its editors do not accept a value out of range.

## 3. Latencies

The operation types are those of the instructions of a program:

| Type | Operations | Sizes |
| --- | --- | --- |
| `INT` | ARITH, LOGIC, SHIFT, CVT | byte, word, long |
| `VINT` | ARITH, LOGIC, SHIFT, CVT, SHUFFLE, PERMUTE | byte, word, long |
| `MEM`, `VMEM` | LOAD, STORE | byte, word, long |
| `FLOAT` | ADD, MUL, FMA, DIV, SQRT, CVT, CMP | single, double |
| `VFLOAT` | ADD, MUL, FMA, DIV, SQRT, CVT, SHUFFLE, PERMUTE, CMP | single, double |
| `BRANCH` | — | — |

A key of `latencies` is `TYPE`, `TYPE.OPER` or `TYPE.OPER.size`; the most specific one wins. For
example, `"FLOAT.DIV": 11` and `"FLOAT.DIV.double": 14` give 11 cycles to a single division and
14 to a double one; `"INT": 1` covers every INT operation without a key of its own. An operation
without any key takes 1 cycle.

The latency of a LOAD is the time of a hit. A miss adds the time of the memory (`mPenalty`, the bus,
the fill buffers), computed by the simulation.

Defaults for operations that a processor does not list:

- `CVT`, `SHUFFLE` and `PERMUTE` without a latency of their own take 3, 1 and 3 cycles.
- `CMP` (a comparison of floats) takes the latency of `FLOAT.ADD` (`VFLOAT.ADD` for vectors).
- `PREFETCH` (a software prefetch) takes the latency of `MEM.LOAD`.
- `MOVE` (a register copy) takes no latency and no port: renaming does it.

## 4. Ports

`ports` maps the name of each port to the list of operation types that it executes:
`"2": ["INT", "FLOAT.DIV", "BRANCH"]`. An entry can be a whole type (`"INT"`: all its operations) or
one operation (`"INT.ARITH"`). Ports are not by size: a port that executes `FLOAT.ADD` executes it
for single and double.

- The names of the ports are numbers. They do not need to be consecutive: a model of a real core can
  keep its port numbers (GC uses 0, 1, 2, 3, 5, 6, 7, 8, 10, 11).
- Every operation that the programs use needs at least one port. An instruction whose type no port
  executes cannot be simulated, and the Processor panel lists those types under the ports.
- Exceptions: `CVT`, `SHUFFLE`, `PERMUTE` and `CMP` without a port of their own use the ports of
  `FLOAT.ADD` / `VFLOAT.ADD` (CVT, CMP) or `VINT.LOGIC` (SHUFFLE, PERMUTE); `PREFETCH` uses the ports
  of `MEM.LOAD`.
- `MEM.STORE` should have its own ports or share them with the loads; the ports of the STOREs also
  limit how many STOREs the store buffer writes into the cache per cycle (when they go to the same
  block).

## 5. Choosing the values

RVCAT is a teaching tool: a processor is made to show an idea clearly, not to copy a datasheet.

- **A real core** (GC): wide dispatch and retire (6 and 8), a large ROB (200), many ports with
  latencies from the vendor's tables, a branch penalty of 15–20 cycles. Good to show that a realistic
  machine is limited by the dependences, by the memory or by the branches, rarely by the ports.
- **A small core** (B1, B2, B4): few ports that are shared by several types, so that one port or
  a group of ports becomes the bottleneck.
- **A lesson processor**: start from a model and change only what the idea needs (the ROB to show its
  limit, one more port to remove a bottleneck, a cache of a few lines with small blocks to make
  misses visible). Small caches (4–16 lines) and small blocks (16–32 B) make the effects visible with a
  small N.
- Keep `retire` ≥ `dispatch`, so that retire does not limit unless the idea is about it.
- `mIssueTime` sets the bandwidth of MM, `mPenalty` its latency: *m* = 8 and *P* = 12 mean that the
  bus is busy 8 cycles with each block, and the data arrives 12 cycles after the request.
- Fewer fill buffers than independent misses limit the misses in flight (memory-level parallelism).

## 6. Steps

1. Say what the processor must show, and start from the closest model of `public/processor/`.
2. Write all the fields (§2), the latencies (§3) and the ports (§4).
3. Check that every operation of the programs that it will run has a port.
4. Check it:
   - With the repository:
     ```sh
     python scripts/rvcat-sim.py --program Base --processor my-cpu.json --text
     ```
     It runs the static analysis and the simulation: look at the bounds (which resource limits)
     and at the cycles.
   - Without it: tell the user to load the file in RVCAT and simulate a known program.
5. **Do not invent cycles**: the time comes only from a simulation.

**To load the file in RVCAT**: choose *Add new* in the list of processors of the Processor panel. To
edit it in RVCAT, open the app with `?author` at the end of its address: a click on each box of the
diagram changes its value, **＋** adds a port, and the balloon of a port edits its latencies and its
operation types; the Memory box opens the window of the cache. 💾 saves it with a name, and downloads
it as a JSON file. To give it to students, embed it in a lesson (`"processors": [ { ...the processor... } ]`),
or, in the repository, copy it to `public/processor/` and add its name to `"processor"` in
`public/index.json`.
