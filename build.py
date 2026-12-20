"""Double-click to build the installable userscript and complete extension."""
from pathlib import Path
import json
import os
import shutil
import subprocess
import sys

# Configuration: keep the console visible when launched directly on Windows.
PAUSE_ON_FINISH = True
ROOT = Path(__file__).resolve().parent


def main() -> int:
    node = shutil.which("node")
    npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not node or not npm:
        print("Install Node.js 22 or later, then run this script again.")
        return 1
    dependencies = json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))['devDependencies']
    if not all((ROOT / 'node_modules' / name / 'package.json').is_file() for name in dependencies):
        subprocess.run([npm, "ci", "--ignore-scripts"], cwd=ROOT, check=True)
    subprocess.run([node, "scripts/generate-material-vendor.mjs"], cwd=ROOT, check=True)
    subprocess.run([node, "scripts/build.mjs"], cwd=ROOT, check=True)
    subprocess.run([node, "scripts/check.mjs"], cwd=ROOT, check=True)
    print(f"\nReady: {ROOT / 'HLTV-Material-3.user.js'}")
    version = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]
    print(ROOT / "output/release" / f"HLTV-Material-3-VM-{version}.user.js")
    return 0


if __name__ == "__main__":
    try:
        code = main()
    except (OSError, subprocess.CalledProcessError) as error:
        print(f"Build failed: {error}")
        code = 1
    if PAUSE_ON_FINISH and os.name == "nt" and sys.stdin.isatty() and "--no-pause" not in sys.argv:
        input("\nPress Enter to close...")
    raise SystemExit(code)
