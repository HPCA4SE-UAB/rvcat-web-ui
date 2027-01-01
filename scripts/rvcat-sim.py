#!/usr/bin/env python3
"""The numbers of RVCAT without the browser: static analysis and simulation of a program on a
processor, as the web interface computes them (to write lessons and tutorials with real values).

It uses the simulator of the web (public/rvcat-0.1-py3-none-any.whl, needs numpy), or the
sibling repository with --rvcat ../RVCAT.

  python scripts/rvcat-sim.py --program Base --processor B4 --N 1000
  python scripts/rvcat-sim.py --lesson public/lesson/L3-prefetch.json --program BSEARCH-pf1 --N 16
  python scripts/rvcat-sim.py --program Base --processor B4 --N 1000 --set ROBsize=16 --latency FLOAT.ADD=6
  python scripts/rvcat-sim.py --program BSEARCH --processor GC-search --lesson public/lesson/L3-prefetch.json \
                              --N 16 --timeline 24

--program / --processor: a name (looked up in the lesson, then in public/program, public/processor)
or a JSON file. With --lesson and no --program / --processor / --N: its "start".
Prints JSON (--text: a short summary in text).
"""
import argparse
import json
import os
import re
import sys

WEB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# latency and ports of the operations that have none of their own (as src/common.js)
FALLBACK = {
    "CVT":      (3,    {"INT": "FLOAT.ADD", "FLOAT": "FLOAT.ADD", "VINT": "VFLOAT.ADD", "VFLOAT": "VFLOAT.ADD"}),
    "SHUFFLE":  (1,    {"VINT": "VINT.LOGIC", "VFLOAT": "VINT.LOGIC"}),
    "PERMUTE":  (3,    {"VINT": "VINT.LOGIC", "VFLOAT": "VINT.LOGIC"}),
    "CMP":      (None, {"FLOAT": "FLOAT.ADD", "VFLOAT": "VFLOAT.ADD"}),
    "PREFETCH": (None, {"MEM": "MEM.LOAD"}),
}


def valid(v):
    return v if isinstance(v, (int, float)) and not isinstance(v, bool) and v >= 1 else None


def timing(instr, latencies, masks):
    if instr.get("oper") == "MOVE":                # x = y, eliminated by the renaming
        return 0, 0
    key = f"{instr['type']}.{instr.get('oper', '')}"
    fb = FALLBACK.get(instr.get("oper"))
    fb_op = fb[1].get(instr["type"]) if fb else None
    lat = (valid(latencies.get(f"{key}.{instr.get('size')}")) or valid(latencies.get(key))
           or ((fb[0] or valid(latencies.get(fb_op)) or 1) if fb_op else None)
           or valid(latencies.get(instr["type"])) or 1)
    ports = masks.get(key) or (masks.get(fb_op) if fb_op else None) or masks.get(instr["type"]) or 0
    return lat, ports


def port_masks(ports):
    masks = {}
    for port, ops in (ports or {}).items():
        for op in ops:
            masks[op] = masks.get(op, 0) | (1 << int(port))
    return masks


def find(kind, ref, lesson):
    """A program or processor: a JSON file, one embedded in the lesson, or one of public/"""
    if ref is None:
        return None
    if os.path.isfile(ref):
        return json.load(open(ref, encoding="utf-8"))
    for r in (lesson or {}).get(kind + "s", []):
        if isinstance(r, dict) and r.get("name") == ref:
            return r
    path = os.path.join(WEB, "public", kind, ref + ".json")
    if os.path.isfile(path):
        return json.load(open(path, encoding="utf-8"))
    sys.exit(f"{kind} '{ref}' not found (lesson, public/{kind}/ or a file)")


def with_labels(program):
    """A program with labels (go to L): its control flow comes from the execution."""
    return any(i.get("label") or re.match(r"\s*(if\s+\S+\s+)?go\s+to\b", i.get("text") or "")
               for i in program["instruction_list"])


def build(program, processor, N, rep, sets, lats, sched, speculation):
    lat = dict(processor.get("latencies", {}))
    for k, v in lats.items():                     # as the action setLatency: all the sizes too
        lat[k] = v
        for key in list(lat):
            if key.startswith(k + "."):
                lat[key] = v
    proc = {**processor, **sets}
    masks = port_masks(proc.get("ports"))
    instrs = []
    for i, ins in enumerate(program["instruction_list"] + program.get("epilogue", [])):
        ins = dict(ins)
        ins["latency"], ins["ports"] = timing(ins, lat, masks)
        if not ins["ports"] and ins.get("oper") != "MOVE":
            sys.exit(f"the processor has no port for instruction {i} ({ins['type']}.{ins.get('oper')})")
        instrs.append(ins)
    body = instrs[:len(program["instruction_list"])]
    # with labels, N is only a value of the program: the execution says how many operations it does
    labels = with_labels(program)
    stride = 1 if labels else body[-1].get("stride", 1) or 1
    process = {
        "name": program.get("name", ""), "Nloop": N, "iters": N // stride,
        "dispatch": proc["dispatch"], "retire": proc["retire"], "ROBsize": proc["ROBsize"],
        "sched": sched, "speculation": speculation, "bPenalty": proc.get("bPenalty", 5),
        "nBlocks": proc.get("nBlocks", 0), "blkSize": proc.get("blkSize", 64),
        "mPenalty": proc.get("mPenalty", 10), "mIssueTime": proc.get("mIssueTime", 4),
        "nFillBuffers": proc.get("nFillBuffers", 2), "prefetchDistance": proc.get("prefetchDistance", 0),
        "nWriteBuffers": proc.get("nWriteBuffers", 2), "nStoreBuffers": proc.get("nStoreBuffers", 16),
        "rThru": proc.get("rThru", 1),
        "rep": max(1, int(rep)), "repIndependent": program.get("repIndependent", True) is not False,
        "repStrides": program.get("repStrides", {}), "epilogue": instrs[len(body):],
        "instruction_list": body,
    }
    if isinstance(program.get("data"), dict):        # an executable program: run with real values
        process["data"] = program["data"]
        process["declarations"] = program.get("declarations") or []
    return process, stride


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--lesson")
    ap.add_argument("--program")
    ap.add_argument("--processor")
    ap.add_argument("--N", type=int, help="algorithmic operations (the field N of the Program panel)")
    ap.add_argument("--rep", type=int, default=None, help="repetitions of the loop (field Rep)")
    ap.add_argument("--set", action="append", default=[], metavar="FIELD=VALUE",
                    help="a field of the processor: ROBsize, dispatch, retire, nBlocks, blkSize, mPenalty, nFillBuffers...")
    ap.add_argument("--latency", action="append", default=[], metavar="TYPE.OPER=N")
    ap.add_argument("--sched", default="optimal", choices=["optimal", "greedy"])
    ap.add_argument("--speculation", default="stall", choices=["stall", "wrong-path"])
    ap.add_argument("--timeline", type=int, metavar="ROWS", help="also the first ROWS rows of the timeline")
    ap.add_argument("--rvcat", help="directory that contains the package RVCAT (instead of the wheel)")
    ap.add_argument("--text", action="store_true", help="a short summary in text")
    a = ap.parse_args()

    if a.rvcat:
        sys.path.insert(0, os.path.dirname(os.path.abspath(a.rvcat)))
        mod = __import__(os.path.basename(os.path.abspath(a.rvcat)))
    else:
        sys.path.insert(0, os.path.join(WEB, "public", "rvcat-0.1-py3-none-any.whl"))
        import rvcat as mod
    lesson = json.load(open(a.lesson, encoding="utf-8")) if a.lesson else None
    start = (lesson or {}).get("start", {})
    program = find("program", a.program or start.get("program"), lesson)
    processor = find("processor", a.processor or start.get("processor"), lesson)
    if program is None or processor is None:
        sys.exit("give --program and --processor (or a lesson with a start)")
    N = a.N or start.get("N") or program.get("N") or 1000
    rep = a.rep if a.rep is not None else program.get("rep", 1)
    num = lambda v: float(v) if "." in v else int(v)
    sets = {k: num(v) for k, v in (s.split("=", 1) for s in a.set)}
    lats = {k: num(v) for k, v in (s.split("=", 1) for s in a.latency)}
    process, stride = build(program, processor, N, rep, sets, lats, a.sched, a.speculation)

    labels = with_labels(program)
    try:
        analysis = mod._program.get_performance_analysis(json.loads(json.dumps(process)))   # (labels: an innermost loop)
    except ValueError as e:
        if not labels:
            raise
        sys.exit(f"{e}")
    if isinstance(analysis, str):
        analysis = json.loads(analysis)
    results = json.loads(mod._scheduler.get_results(json.loads(json.dumps(process)), process["iters"]))
    names = [i.get("text", "") for i in process["instruction_list"]]
    cpi = results.get("cycles_per_iteration")
    out = {
        "program": process["name"], "processor": processor.get("name"), "N": N, "rep": process["rep"],
        "loopStride": stride, "loopIterations": process["iters"],
        "static": {   # live values: latencyBound, throughputBound, minTime, boundType, chain.VAR, resource.NAME
            "latencyBound": analysis.get("LatencyTime"), "throughputBound": analysis.get("ThroughputTime"),
            "minTime": analysis.get("BestTime"), "boundType": analysis.get("performance-bound"),
            "chains": {c.get("variable"): c.get("cycles") for c in analysis.get("Latency-Bounds", [])},
            "resources": {("+".join(f"P{p}" for p in b["ports"]) if b.get("resource") == "Ports" else b.get("resource")):
                          b.get("cycles") for b in analysis.get("Throughput-Bounds", [])},
        },
        "results": {  # live values: cycles, cyclesPerIter, cyclesPerAlgOp, ipc, port.P, critical.K...
            "cycles": results.get("total_cycles"), "instructions": results.get("total_instructions"),
            "iterations": results.get("total_iterations"), "cyclesPerIter": cpi,
            "cyclesPerAlgOp": cpi / stride if cpi is not None else None, "ipc": results.get("ipc"),
            "ports": results.get("ports"),
            "critical": {f"{i} {names[i] if i < len(names) else ''}".strip(): c.get("percentage")
                         for i, c in enumerate((results.get("critical_path") or {}).get("instructions", []))},
            "pattern": (results.get("critical_path") or {}).get("repeating_pattern"),
        },
    }
    if labels:                       # cycles per algorithmic operation counted, not per iteration
        del out["loopStride"], out["loopIterations"]
        out["static"] = {"loops": analysis["Loops"], "loop": analysis["Loops"][analysis["Loop"]]["label"],
                         "operationsPerIter": analysis["OperationsPerIter"], **out["static"],
                         "mispredictionsPerIter": analysis["MispredictionsPerIter"], "estimatedTime": analysis["EstimatedTime"]}
        for key in ("cyclesPerIter", "iterations"):
            del out["results"][key]
        out["results"]["operations"] = results.get("operations")
        out["results"]["cyclesPerAlgOp"] = results.get("cycles_per_operation")
    for key in ("cache", "branch", "sw_prefetch", "prefetch", "store_buffer_full_cycles", "speculation", "execution"):
        if results.get(key) is not None:
            out["results"][key] = results[key]

    if a.timeline:
        n = len(process["instruction_list"])
        iters = max(3, -(-a.timeline // max(n, 1)) + 1)     # enough iterations for the rows asked
        t = json.loads(mod._scheduler.get_timeline(json.loads(json.dumps(process)), iters, nret=None, cache_lines=False)
                       if "cache_lines" in mod._scheduler.get_timeline.__code__.co_varnames
                       else mod._scheduler.get_timeline(json.loads(json.dumps(process)), iters))
        # the letters of the web: a wait for the memory says what it waits for (f b m s c)
        waits = {(d["instruction_index"], d["cycle"]): d.get("buffer_state") for d in t.get("wait_details", [])}
        queued = ("queued_fill", "queued_line", "queued_write")
        def letter(ch, state):
            if ch == "!":
                return "f" if state in queued else "m" if state == "reading" else "b"
            return {"2": "s", ":": "m", "@": "c"}.get(ch, ch)
        rows = []
        paths = t.get("paths")        # with labels: the iteration of each loop, from the outer one
        for idx, row in enumerate(t["instructions"][:a.timeline]):
            it, k, start_cycle, _, states = row[:5]
            shown = "".join(letter(ch, waits.get((idx, start_cycle + j))) for j, ch in enumerate(states))
            where = ".".join(str(v) for v in paths[idx]) or "-" if paths else it
            rows.append(f"[{where},{k}] {names[k][:18] if k < n else 'epi':18} {' ' * start_cycle}{shown}")
        out["timeline"] = rows

    if a.text:
        s, r = out.get("static"), out["results"]
        if labels:
            per_op = f"{r['cyclesPerAlgOp']:.2f} cycles/alg.op" if r["cyclesPerAlgOp"] is not None else "no cycles/alg.op"
            print(f"{out['program']} on {out['processor']}, N={N}")
            print(f"  static, loop {s['loop']}: latency bound {s['latencyBound']:.2f}, throughput bound {s['throughputBound']:.2f}, "
                  f"min {s['minTime']:.2f} cycles/iter ({s['boundType']}), with mispredictions about {s['estimatedTime']:.2f}")
            print(f"  simulation: {r['cycles']} cycles, {r['instructions']} instructions, "
                  f"{r['operations']} operations, {per_op}, IPC {r['ipc']:.3f}")
        else:
            print(f"{out['program']} on {out['processor']}, N={N}, Rep={out['rep']} ({out['loopIterations']} iterations of the loop)")
            print(f"  static: latency bound {s['latencyBound']}, throughput bound {s['throughputBound']}, "
                  f"min {s['minTime']} cycles/iter ({s['boundType']})")
            print(f"  simulation: {r['cycles']} cycles, {r['cyclesPerIter']:.2f} cycles/iter, "
                  f"{r['cyclesPerAlgOp']:.2f} cycles/alg.op, IPC {r['ipc']:.3f}")
        if "cache" in r:
            print(f"  cache: {json.dumps(r['cache'])}")
        if "branch" in r and r["branch"].get("branches"):
            b = r["branch"]
            print(f"  branches: {b['branches']} executed, {b['mispredictions']} mispredicted"
                  + ("" if labels else f" ({b['mispredictions_per_iteration']:.3f} per iteration)"))
        if "execution" in r:
            e = r["execution"]
            regs = ", ".join(f"{k}={v['value']}" for k, v in e["registers"].items())
            print(f"  execution: {e['instructions']} instructions"
                  + ("" if labels else f", {e['iterations']} iterations") + f"; registers: {regs}")
            for k, v in e["branches"].items():
                print(f"    branch {k}: taken {v['taken']} of {v['executed']}")
        if "sw_prefetch" in r:
            print(f"  PREFETCH: {json.dumps(r['sw_prefetch'])}")
        for line in out.get("timeline", []):
            print("  " + line)
    else:
        print(json.dumps(out, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
