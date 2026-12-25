"""Measure edited Write ↔ Code using the same two-document fixture as 0.97.

Run from toolkit with Python Playwright, Linux Chromium (CHROMIUM override):
python measure-107.py 97.html 98.html 106.html 107.html --rounds 3 > runs.jsonl
python measure-107.py --summarize runs.jsonl
For one hour of additional use *per build*: --rounds 1 --soak 3600.
Set --load to describe concurrent work on the test machine.

Long tasks come from the top-level PerformanceObserver (50 ms threshold).
Heap is renderer JS after forced GC. Focus and following frame are proxies
for input readiness and presentation. No GPU latency or native boot measured.
"""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import platform
import re
import runpy
import statistics
import tempfile
import time

from playwright.sync_api import sync_playwright


previous = runpy.run_path(str(Path(__file__).with_name("compare-097.browser.py")))
helpers = previous["helpers"]
editors = previous["EDITORS"]
INIT = """if (top === window && location.protocol === "http:") {
    localStorage.setItem("kulinna-tour-v1", "done");
    const tasks = [];
    const record = items => {
        for (const t of items) tasks.push([Math.round(t.startTime), t.duration]);
    };
    if (!PerformanceObserver.supportedEntryTypes.includes('longtask'))
        throw Error('Long Tasks API unavailable');
    const observer = new PerformanceObserver(list => record(list.getEntries()));
    observer.observe({type:'longtask', buffered:true});
    let last = 0;
    window.read107 = () => {
        record(observer.takeRecords());
        const start = last;
        last = performance.now();
        return {start, end:last, longTasks:tasks.splice(0)};
    };
}"""


def sample(pw, url, profile, args):
    errors = []
    result = {}
    intervals = result["intervals"] = {}
    for step in ("fresh", "restart"):
        started = time.monotonic()
        context = pw.chromium.launch_persistent_context(
            profile, executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"),
            viewport={"width": 1440, "height": 940})
        try:
            context.add_init_script(INIT)
            page = context.pages[0]
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            page.goto(url, timeout=60000)
            state = helpers["measure"](page)
            result[step+"FullMs"] = round((time.monotonic() - started)*1000)
            result[step+"Ms"] = state["elapsed"]
            intervals[step] = page.evaluate("window.read107()")
            result[step+"HeapBytes"] = helpers["heap"](page)
            if step == "restart":
                result["restartOrder"] = previous["check"](page, expected, state)
                result["chromium"] = context.browser.version
                continue
            if state["tabs"] or state["broken"]:
                raise RuntimeError("Not a clean profile")
            for area, (selector, text) in editors.items():
                page.evaluate("a=>window.atExample(a)", area)
                page.locator(selector+":visible").first.click()
                page.keyboard.press("Control+a")
                page.keyboard.insert_text(text)
                page.wait_for_timeout(650)
            page.wait_for_timeout(1500)
            loaded = helpers["measure"](page)
            expected = loaded["tabs"]
            if [x[0] for x in expected] != list(editors):
                raise RuntimeError(f"Wrong active documents {expected!r}")
            previous["check"](page, expected, loaded)
            page.evaluate(previous["INSTALL"], {k:v[0] for k,v in editors.items()})
            intervals["edit"] = page.evaluate("window.read107()")
            for channel in ("tab", "rail"):
                result[channel] = previous["switches"](page, channel, args.switches)
                intervals[channel] = page.evaluate("window.read107()")
            result["warmHeapBytes"] = helpers["heap"](page)
            if args.soak:
                begin = time.monotonic()
                pairs = 0
                while time.monotonic() - begin < args.soak:
                    page.wait_for_timeout(1000 * min(10, max(0, args.soak+begin-time.monotonic())))
                    previous["switches"](page, "tab", 2)
                    pairs += 1
                result["soakSeconds"] = round(time.monotonic()-begin, 2)
                result["soakPairs"] = pairs
                result["soakHeapBytes"] = helpers["heap"](page)
                intervals["soak"] = page.evaluate("window.read107()")
            page.wait_for_timeout(1600)
            previous["check"](page, expected, helpers["measure"](page))
            page.reload()
            restored = helpers["measure"](page)
            result["reloadMs"] = restored["elapsed"]
            result["reloadOrder"] = previous["check"](page, expected, restored)
            intervals["reload"] = page.evaluate("window.read107()")
            page.wait_for_timeout(1500)
            page.goto("about:blank")
        finally:
            context.close()
    if errors:
        raise RuntimeError(errors)
    return result


def summarize(files):
    """Pool switches by binary and load. Keep startup and heap as medians."""
    groups = {}
    for path in files:
        for line in path.read_text().splitlines():
            row = json.loads(line)
            key = row["version"], row["sha256"], row["load"], row["chromium"]
            groups.setdefault(key, []).append(row)

    def stats(values):
        if not values:
            return {"n": 0}
        return dict(n=len(values), median=round(statistics.median(values), 2),
                    p95=sorted(values)[math.ceil(.95*len(values))-1], worst=max(values))

    for (version, sha, load, chromium), rows in groups.items():
        report = dict(version=version, sha256=sha, load=load, chromium=chromium,
                      rounds=len(rows), orderChanges=sum(not row["restartOrder"] for row in rows))
        for name in ("freshFullMs", "freshMs", "restartFullMs", "restartMs", "reloadMs",
                     "freshHeapBytes", "restartHeapBytes", "warmHeapBytes", "soakHeapBytes",
                     "soakSeconds"):
            values = [row[name] for row in rows if name in row]
            if values:
                report[name] = statistics.median(values)
        report["longTaskMs"] = {
            step: stats([d for row in rows if step in row["intervals"]
                         for _, d in row["intervals"][step]["longTasks"]])
            for step in ("fresh", "restart", "edit", "tab", "rail", "reload", "soak")
        }
        for channel in ("tab", "rail"):
            report[channel] = {
                name: stats([value for row in rows for value in row[channel][name]])
                for name in ("focus", "frames")
            }
            for i, app in enumerate(editors):
                report[channel][app] = stats(
                    [value for row in rows for value in row[channel]["frames"][i::2]])
        print(json.dumps(report))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("builds", type=Path, nargs="+")
    cli.add_argument("--rounds", default=3, type=int)
    cli.add_argument("--switches", default=20, type=int)
    cli.add_argument("--soak", default=0, type=int)
    cli.add_argument("--load", default="shared runner")
    cli.add_argument("--summarize", action="store_true", help="Read JSONL files instead of HTML")
    args = cli.parse_args()
    if args.summarize:
        summarize(args.builds)
        raise SystemExit
    if args.rounds < 1 or args.switches < 2 or args.switches % 2 or args.soak < 0:
        cli.error("Use positive rounds, an even switch count and nonnegative soak time")
    builds = {}
    for path in args.builds:
        html = path.read_bytes()
        key = re.search(rb'<meta name="kulinna-version" content="([0-9.]+)">', html[:4096])[1].decode()
        if key in builds:
            cli.error(f"Duplicate version {key}")
        builds[key] = html
    with helpers["serve"](builds) as server, sync_playwright() as pw:
        order = list(builds)
        for index in range(args.rounds):
            for key in order:
                url = f"http://127.0.0.1:{server.server_port}/{key}"
                with tempfile.TemporaryDirectory() as profile:
                    row = sample(pw, url, profile, args)
                print(json.dumps(dict(version=key, round=index+1, load=args.load,
                    platform=platform.platform(), sha256=hashlib.sha256(builds[key]).hexdigest(), **row)),
                    flush=True)
            order = order[1:] + order[:1]
