"""Writes the visualizer props for Day 1 from a real run.

Run it from any folder:  python3 trace.py

It repeats the loops in solution.py with a trace line added at each step, then
checks that its answer matches the answer solution.py prints. It times
solution.py itself, so the ledger measures the file that was recorded.
The props file goes to ../traces/, which is gitignored because it holds the
puzzle data.
"""

import contextlib
import io
import json
import os
import runpy
import statistics
import time

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)

RUNS = 21
OUT = os.path.join(HERE, "..", "traces", "day01.props.json")

with open("input.txt") as f:
    lines = f.readlines()

trace = []
count = {}
for num in lines:
    num = int(num)
    trace.append({"add": num})
    if num in count:
        count[num] += 1
    else:
        count[num] = 1

items = []
for num in count:
    items.append((count[num], num))

items.sort()

picked = [items[0][1], items[1][1], items[2][1]]
ans = items[0][1] * items[1][1] * items[2][1]

values = [add["add"] for add in trace]
header = {"v": 1, "kind": "counts", "lo": min(values), "hi": max(values)}
last = {"sorted": [num for _, num in items], "picked": picked}
trace_jsonl = "\n".join(
    json.dumps(row, separators=(",", ":")) for row in [header, *trace, last]
)


def run_solution():
    out = io.StringIO()
    start = time.perf_counter()
    with contextlib.redirect_stdout(out):
        runpy.run_path("solution.py")
    return (time.perf_counter() - start) * 1000, out.getvalue().strip()


_, printed = run_solution()
if printed != str(ans):
    raise SystemExit("trace answer does not match solution.py")

timings = [run_solution()[0] for _ in range(RUNS)]
with open("solution.py") as f:
    code_lines = sum(1 for line in f if line.strip())

props = {
    "traceJsonl": trace_jsonl,
    "day": 1,
    "language": "python",
    "part2Ms": round(statistics.median(timings), 2),
    "lines": code_lines,
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w") as f:
    json.dump(props, f)

print(
    f"answers match; adds={len(trace)} distinct={len(items)} "
    f"p2 median of {RUNS} runs={props['part2Ms']} ms lines={code_lines}"
)
