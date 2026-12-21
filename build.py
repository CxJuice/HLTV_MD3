"""Double-click to build the installable userscript and complete extension."""
from pathlib import Path
import argparse
import json
import os
import shutil
import subprocess
import sys
import zipfile

# Configuration: keep the console visible when launched directly on Windows.
PAUSE_ON_FINISH = True
ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "output/release"
REPO = "CxJuice/HLTV_MD3"


def package_release(node, version):
    subprocess.run([node, "scripts/build-greasyfork.mjs"], cwd=ROOT, check=True)
    archive = OUTPUT / f"HLTV-Material-3-Complete-{version}.zip"
    with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as bundle:
        for name in ("LICENSE", "manifest.json", "prepaint.js", "prepaint.css",
                     "theme.js", "material-color-utilities-LICENSE.txt"):
            entry = Path("material-extension") / name
            bundle.write(ROOT / entry, entry.as_posix())
    return (archive, OUTPUT / f"HLTV-Material-3-VM-{version}.user.js",
            OUTPUT / "HLTV-Material-3-GreasyFork.user.js")


def release_target(version):
    def read(*command):
        return subprocess.check_output(command, cwd=ROOT, text=True).strip()

    head = read("git", "rev-parse", "HEAD")
    tag = f"refs/tags/v{version}"
    refs = read("git", "ls-remote", f"https://github.com/{REPO}.git", "refs/heads/main", tag, tag + "^{}")
    remote = {ref: sha for sha, ref in (line.split() for line in refs.splitlines())}
    if read("git", "status", "--porcelain") or remote.get("refs/heads/main") != head:
        raise RuntimeError("Commit and push the release sources to main first.")
    if tag in remote and remote.get(tag + "^{}", remote[tag]) != head:
        raise RuntimeError(f"Tag v{version} already points to another commit.")
    return head


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--no-pause", action="store_true")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--package", action="store_true", help="Build release assets locally")
    mode.add_argument("--release", action="store_true", help="Publish a GitHub Release and trigger Greasy Fork sync")
    args = parser.parse_args()
    node = shutil.which("node")
    npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not node or not npm:
        print("Install Node.js 22 or later, then run this script again.")
        return 1
    package = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    version = package["version"]
    dependencies = package["devDependencies"]
    if args.release:
        head = release_target(version)
    if not all((ROOT / 'node_modules' / name / 'package.json').is_file() for name in dependencies):
        subprocess.run([npm, "ci", "--ignore-scripts"], cwd=ROOT, check=True)
    subprocess.run([node, "scripts/generate-material-vendor.mjs"], cwd=ROOT, check=True)
    subprocess.run([node, "scripts/build.mjs"], cwd=ROOT, check=True)
    subprocess.run([node, "scripts/check.mjs"], cwd=ROOT, check=True)
    print(f"\nReady: {ROOT / 'HLTV-Material-3.user.js'}")
    if args.package or args.release:
        assets = package_release(node, version)
        print(*assets, sep="\n")
        if args.release:
            if release_target(version) != head:
                raise RuntimeError("Release sources changed during the build.")
            # gh uploads all three assets to a draft before publishing.
            subprocess.run(["gh", "release", "create", f"v{version}", "--repo", f"github.com/{REPO}",
                            "--target", head, "--title", f"HLTV Material 3 v{version}",
                            "--generate-notes", "--latest", *assets], cwd=ROOT, check=True)
    else:
        print(OUTPUT / f"HLTV-Material-3-VM-{version}.user.js")
    return 0


if __name__ == "__main__":
    try:
        code = main()
    except (OSError, RuntimeError, subprocess.CalledProcessError) as error:
        print(f"Build failed: {error}")
        code = 1
    if PAUSE_ON_FINISH and os.name == "nt" and sys.stdin.isatty() and "--no-pause" not in sys.argv:
        input("\nPress Enter to close...")
    raise SystemExit(code)
