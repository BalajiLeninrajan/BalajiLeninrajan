# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow>=11.3", "playwright>=1.50"]
# ///
"""Renders the project card stills in src/images/stills/ from the scenes in
src/pages/art/.

Each card shows stills/<name>-<width>.avif, which this script draws from the
scene's page: the first frame of its hover animation, which
src/scripts/scene.ts holds once the fonts are in. The site has to be running, so start
`pnpm dev` or `pnpm preview` first.

    pnpm stills            # all scenes
    pnpm stills salt       # just one

It uses the system Chromium; point CHROMIUM at another binary if needed,
and SITE at another address than http://localhost:4321.
"""

import io
import os
import shutil
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SCENES = ROOT / "src" / "pages" / "art"
OUT = ROOT / "src" / "images" / "stills"
WIDTHS = (320, 640, 960)
SITE = os.environ.get("SITE", "http://localhost:4321")


def browser_path():
    return os.environ.get("CHROMIUM") or shutil.which("chromium-browser") or shutil.which("chromium")


def render(browser, name):
    page = browser.new_page(viewport={"width": 320, "height": 200}, device_scale_factor=3)
    page.goto(f"{SITE}/art/{name}", wait_until="networkidle")
    page.wait_for_function("window.sceneReady")
    still = Image.open(io.BytesIO(page.screenshot())).convert("RGB")
    for width in WIDTHS:
        size = (width, width * 200 // 320)
        still.resize(size, Image.Resampling.LANCZOS).save(
            OUT / f"{name}-{width}.avif", quality=60, subsampling="4:4:4", speed=8
        )
    page.close()
    print(name)


if __name__ == "__main__":
    names = sys.argv[1:] or sorted(p.stem for p in SCENES.glob("*.astro"))
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=browser_path())
        for name in names:
            render(browser, name)
        browser.close()
