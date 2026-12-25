"""Package the card and its assets into the double-clickable HTML file."""

import argparse
import base64
import json
import mimetypes
from pathlib import Path
import re
import shutil
import subprocess
from tempfile import TemporaryDirectory


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "card-offline.html"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--esbuild", type=Path, default=ROOT / "node_modules/esbuild/bin/esbuild")
args = parser.parse_args()
if not args.esbuild.is_file():
    parser.error("Esbuild is missing. Run npm install first.")


def asset_uri(name):
    path = ROOT / name
    if not path.is_file():
        return name  # The sound-effect fallback is constructed at runtime.
    mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    return f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode('ascii')}"


def inline_asset(match):
    return asset_uri(match.group(0))


def inline_all(source):
    return re.sub(r"assets/[A-Za-z0-9_./-]+", inline_asset, source)


with TemporaryDirectory(dir=ROOT) as temporary:
    bundle_path = Path(temporary) / "card.js"
    subprocess.run(
        [str(args.esbuild.resolve()), "card.js", "--bundle", "--minify", "--format=iife", f"--outfile={bundle_path}"],
        cwd=ROOT, check=True,
    )
    script = inline_all(bundle_path.read_text(encoding="utf-8"))

html = (ROOT / "index.html").read_text(encoding="utf-8")
css = inline_all((ROOT / "style.css").read_text(encoding="utf-8"))
html = re.sub(r'<link rel="stylesheet" href="style.css\?v=\d+">', lambda _: f"<style>{css}</style>", html)
html = re.sub(r'<script type="module" src="card.js\?v=\d+"></script>', "", html)
html = inline_all(html)
tracks = {}
for name in ("music", "wax", "flap", "slide", "turn", "fold", "sleigh", "touch", "lamp", "close", "settle"):
    filename = "we-wish-you-a-merry-christmas.mp3" if name == "music" else f"sound-{name}.mp3"
    tracks[name] = asset_uri(f"assets/{filename}")
embedded = "<script>window.embeddedTracks=" + json.dumps(tracks, separators=(",", ":")) + ";</script>"
html = html.replace("</body>", embedded + "<script>" + script + "</script></body>")
OUTPUT.write_text(html, encoding="utf-8")
print(f"{OUTPUT} ({OUTPUT.stat().st_size:,} bytes)")
