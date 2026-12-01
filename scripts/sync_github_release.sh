#!/usr/bin/env bash
set -euo pipefail

# Push clean main branch to GitHub public mirror and optionally cut a signed desktop release tag.
# Usage:
#   ./scripts/sync_github_release.sh            # sync main only
#   ./scripts/sync_github_release.sh v0.1.0     # bump version + tag + push to trigger 3-OS release

REMOTE="${GITHUB_REMOTE:-github}"
TAG="${1:-}"

if ! git remote get-url "$REMOTE" >/dev/null 2>&1; then
  echo "Remote '$REMOTE' is not configured yet. Example:"
  echo "  git remote add $REMOTE https://github.com/huangqianyi0615/playforge.git"
  exit 1
fi

if [ -n "$TAG" ]; then
  if ! [[ "$TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    echo "Tag must match vX.Y.Z (e.g. v0.1.0), got: $TAG"
    exit 1
  fi
  VER="${TAG#v}"
  python3 - "$VER" << 'PY'
import json, re, sys, pathlib
ver = sys.argv[1]
p_conf = pathlib.Path("src-tauri/tauri.conf.json")
conf = json.loads(p_conf.read_text(encoding="utf-8"))
conf["version"] = ver
p_conf.write_text(json.dumps(conf, ensure_ascii=False, indent=2) + "
", encoding="utf-8")
p_cargo = pathlib.Path("src-tauri/Cargo.toml")
cargo = p_cargo.read_text(encoding="utf-8")
cargo = re.sub(r'(?m)^version\s*=\s*"[^"]+"', f'version = "{ver}"', cargo, count=1)
p_cargo.write_text(cargo, encoding="utf-8")
PY
  git add src-tauri/tauri.conf.json src-tauri/Cargo.toml
  if ! git diff --cached --quiet; then
    git commit -m "chore(release): prepare desktop release ${TAG}"
  fi
  git push origin main
  git push "$REMOTE" main
  git tag -f "$TAG"
  git push "$REMOTE" "$TAG"
  echo "Pushed ${TAG} to ${REMOTE} — GitHub Actions is building Windows/macOS/Linux + latest.json!"
else
  git push "$REMOTE" main
  echo "Synced main to ${REMOTE}."
fi
