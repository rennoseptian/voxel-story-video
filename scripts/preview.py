#!/usr/bin/env python3
"""One command = frames -> stills -> labelled contact sheet(s). Look at the sheet, not 40 files.

  python3 scripts/preview.py all@mid                 # first 8 scenes
  python3 scripts/preview.py all@mid --start 8       # next 8
  python3 scripts/preview.py 04_2@cue:alarm+0.3,01_3@cue:paha+0.5 --cam "x,y,z;tx,ty,tz"
Options: --samples N (default 0)  --max N (default 8, keeps each call under ~4 min)  --cols N
Needs a Chromium: run scripts/get-chromium.sh once, then export CHROME=/tmp/chromium."""
import argparse, json, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw

ap = argparse.ArgumentParser()
ap.add_argument("specs")
ap.add_argument("--start", type=int, default=0)
ap.add_argument("--max", type=int, default=8)
ap.add_argument("--cols", type=int, default=4)
ap.add_argument("--samples", default="0")
ap.add_argument("--cam", default="")
a = ap.parse_args()
here = Path(__file__).parent
items = json.loads(subprocess.check_output([sys.executable, str(here / "frames.py"), a.specs]))[a.start : a.start + a.max]
frames = ",".join(str(f) for _, f in items)
cmd = ["node", str(here / "test-stills.mjs"), f"--frames={frames}", f"--samples={a.samples}", "--tag=pv", "--out=/tmp/shots"]
if a.cam:
    cmd.append(f"--cam={a.cam}")
r = subprocess.run(cmd, capture_output=True, text=True)
for line in r.stdout.splitlines():
    if line.startswith("frame") or "rror" in line:
        print(line)
if "frame " not in r.stdout:
    print("RENDER FAILED. Last lines of stderr/stdout:")
    print("\n".join((r.stderr + r.stdout).splitlines()[-8:]))
w = 300
h = int(w * 16 / 9)
rows = (len(items) + a.cols - 1) // a.cols
sheet = Image.new("RGB", (a.cols * w, rows * h), (20, 20, 20))
for i, (label, f) in enumerate(items):
    p = Path(f"/tmp/shots/f{f}_pv.png")
    if not p.exists():
        continue
    im = Image.open(p).convert("RGB").resize((w, h))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w, 16), fill=(0, 0, 0))
    d.text((3, 2), label, fill=(255, 255, 0))
    sheet.paste(im, ((i % a.cols) * w, (i // a.cols) * h))
out = f"/tmp/shots/preview_{a.start}.png"
sheet.save(out)
print("SHEET", out, f"({len(items)} frames, start={a.start})")
