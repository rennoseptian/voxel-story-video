#!/usr/bin/env bash
# Install the engine into a Remotion project:  bash <skill>/scripts/install.sh [project-dir]
set -e
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${1:-.}"
cd "$DEST"
[ -f package.json ] || { echo "No package.json here. Create a project first: npx create-video@latest --blank"; exit 1; }
mkdir -p src/engine scripts
cp -r "$SKILL/assets/engine/." src/engine/
for f in split-paragraph-vo.py generate-vo.mjs generate-vo-edge.py generate-sfx.py test-stills.mjs scaffold-story.py frames.py preview.py get-chromium.sh; do
  cp "$SKILL/scripts/$f" scripts/
done
# keep path to templates valid for scaffold-story.py
mkdir -p .skill-assets && cp -r "$SKILL/assets/templates" .skill-assets/
sed -i 's#^SKILL = .*#SKILL = Path(__file__).resolve().parent.parent / ".skill-assets" / ".."#; s#^T = .*#T = Path(__file__).resolve().parent.parent / ".skill-assets" / "templates"#' scripts/scaffold-story.py
need=""
for p in three @types/three @react-three/fiber @remotion/three @remotion/captions @remotion/google-fonts; do
  grep -q "\"$p\"" package.json || need="$need $p"
done
[ -z "$need" ] || npm i $need --no-audit --no-fund
pip install pillow numpy edge-tts --break-system-packages -q 2>/dev/null || true
echo "Engine installed in src/engine. Next: python3 scripts/scaffold-story.py <slug> \"<Title>\""
