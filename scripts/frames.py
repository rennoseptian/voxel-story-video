#!/usr/bin/env python3
"""Turn human specs into frame numbers (so you never write ad-hoc timeline code).

Specs (comma-separated):  <blockId>@<seconds>   01_2@1.5
                          <blockId>@mid         55% through the speech
                          <blockId>@cue:<word>[+<sec>]   at a spoken word, e.g. 04_2@cue:alarm+0.3
                          all@mid               one frame per block
Prints JSON [[label, frame], ...]."""
import json, re, sys
from pathlib import Path

cfg_path = Path("story.config.json")
if not cfg_path.exists():
    raise SystemExit('story.config.json not found. Run: python3 scripts/scaffold-story.py <slug> "<Title>"')
cfg = json.loads(cfg_path.read_text())
timeline_path = Path(f"src/{cfg['srcDir']}/timelineData.generated.json")
if not timeline_path.exists():
    raise SystemExit(f"Timeline not found: {timeline_path}. Build the VO/timeline first (references/pipeline.md).")
t = json.loads(timeline_path.read_text())
B = {b["id"]: b for b in t["blocks"]}
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())


def frame(bid, spec):
    b = B[bid]
    st = b["startMs"] / 1000
    sp = (b["endMs"] - b["startMs"]) / 1000
    if spec == "mid":
        return round((st + 0.55 * sp) * 30)
    m = re.match(r"cue:([^+]+)(?:\+([\d.]+))?$", spec)
    if m:
        words = [c for c in t["captions"] if b["startMs"] - 5 <= c["startMs"] <= b["endMs"] + 5]
        hit = next((c for c in words if norm(c["text"]).startswith(norm(m.group(1)))), None)
        base = (hit["startMs"] / 1000) if hit else st + 0.5 * sp
        return round((base + float(m.group(2) or 0)) * 30)
    return round((st + float(spec)) * 30)


out = []
for item in sys.argv[1].split(","):
    bid, spec = item.split("@")
    if bid == "all":
        out += [[f"{b['id']} {b['sceneId']}", frame(b["id"], spec)] for b in t["blocks"]]
    else:
        out.append([f"{bid}@{spec}", frame(bid, spec)])
print(json.dumps(out))
