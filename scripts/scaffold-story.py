#!/usr/bin/env python3
"""Create a new story inside a Remotion project that already has the engine installed.

Usage: python3 scripts/scaffold-story.py <slug> "<Title>" [--city]   (new story)
       python3 scripts/scaffold-story.py <slug> --use                 (switch active story)

       --city  use Director.city.template.tsx: direct inside the persistent
               "Kota Rongawi" (RongawiCity + c.city). Default uses the classic
               standalone street/classroom kits (Director.template.tsx).

Creates: scripts/story-<slug>.json, src/<Pascal>/{<Pascal>.tsx,Director.tsx,timelineData.generated.json},
         story.config.json, public/audio/<slug>/{blocks,sfx}, .github/workflows/render-video.yml (if absent),
         and registers the composition in src/Root.tsx (1080x1920, 30 fps).
"""
import json, re, shutil, sys
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent
T = SKILL / "assets" / "templates"
ROOT = Path.cwd()


def fill(text, m):
    for k, v in m.items():
        text = text.replace(k, v)
    return text


def main():
    argv = sys.argv[1:]
    if not argv or argv[0] in ("-h", "--help"):
        print(__doc__)
        sys.exit(0)
    city = "--city" in argv
    positional = [a for a in argv if a != "--city"]
    slug = positional[0].lower()
    title = positional[1] if len(positional) > 1 else slug
    if title == "--use":  # switch the active story (story.config.json) without creating anything
        pascal0 = "".join(w.capitalize() for w in re.split(r"[-_ ]+", slug))
        (ROOT / "story.config.json").write_text(
            fill((T / "story.config.json").read_text(), {"__SLUG__": slug, "__SRCDIR__": pascal0, "__COMPOSITION__": pascal0}),
            encoding="utf-8",
        )
        print(f"active story is now '{slug}' (composition {pascal0})")
        return
    pascal = "".join(w.capitalize() for w in re.split(r"[-_ ]+", slug))
    m = {"__SLUG__": slug, "__PASCAL__": pascal, "__SRCDIR__": pascal, "__COMPOSITION__": pascal}

    (ROOT / "scripts").mkdir(exist_ok=True)
    script = ROOT / f"scripts/story-{slug}.json"
    if not script.exists():
        data = json.loads((T / "story.template.json").read_text(encoding="utf-8"))
        data["title"] = title
        script.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")

    src = ROOT / "src" / pascal
    src.mkdir(parents=True, exist_ok=True)
    director_template = "Director.city.template.tsx" if city else "Director.template.tsx"
    for name, out in [("Composition.template.tsx", f"{pascal}.tsx"), (director_template, "Director.tsx")]:
        dst = src / out
        if not dst.exists():
            dst.write_text(fill((T / name).read_text(encoding="utf-8"), m), encoding="utf-8")
    stub = src / "timelineData.generated.json"
    if not stub.exists():
        shutil.copy(T / "timeline.stub.json", stub)

    (ROOT / "story.config.json").write_text(fill((T / "story.config.json").read_text(), m), encoding="utf-8")
    for d in ("blocks", "sfx"):
        (ROOT / "public/audio" / slug / d).mkdir(parents=True, exist_ok=True)

    wf = ROOT / ".github/workflows/render-video.yml"
    if not wf.exists():
        wf.parent.mkdir(parents=True, exist_ok=True)
        wf.write_text(fill((T / "render-video.yml").read_text(encoding="utf-8"), m), encoding="utf-8")

    mg = ROOT / ".github/workflows/merge-shards.yml"
    if not mg.exists() and (T / "merge-shards.yml").exists():
        mg.write_text((T / "merge-shards.yml").read_text(encoding="utf-8"), encoding="utf-8")

    root = ROOT / "src/Root.tsx"
    if root.exists():
        s = root.read_text(encoding="utf-8")
        if f'id="{pascal}"' not in s:
            imp = f'import {{ {pascal}, STORY_DURATION_FRAMES as {pascal}_FRAMES, STORY_FPS as {pascal}_FPS }} from "./{pascal}/{pascal}";\n'
            comp = f'''      <Composition
        id="{pascal}"
        component={{{pascal}}}
        durationInFrames={{{pascal}_FRAMES}}
        fps={{{pascal}_FPS}}
        width={{1080}}
        height={{1920}}
        defaultProps={{{{ pathtraceSamples: 0, pathtraceScale: 0.55, bounces: 3 }}}}
      />
'''
            first_import = s.index("import ")
            s = s[:first_import] + imp + s[first_import:]
            end = s.rindex("</>")
            s = s[:end] + comp + s[end:]
            root.write_text(s, encoding="utf-8")
            print("registered composition in src/Root.tsx")
        else:
            print("composition already registered")
    else:
        print("WARNING: src/Root.tsx not found; register the composition manually")

    mode = "Kota Rongawi (city)" if city else "classic street/classroom kit"
    print(f"""
Story '{slug}' scaffolded (composition id: {pascal}, Director: {mode}).
Next:
  1. edit scripts/story-{slug}.json   (blocks: text, speaker, sceneId, pauses, sfx)
  2. put VO files in public/audio/{slug}/  as "<blockLabel> (<speaker>).mp3", then:
       python3 scripts/split-paragraph-vo.py && node scripts/generate-vo.mjs --provider=prerecorded
  3. write one function per sceneId in src/{pascal}/Director.tsx
  4. python3 scripts/preview.py all@mid        # contact sheets, 1 image per 8 scenes
""")


main()
