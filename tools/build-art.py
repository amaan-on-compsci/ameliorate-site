#!/usr/bin/env python3
"""Repaint the website's artwork into art/.

  python3 tools/build-art.py [scene] [charms] [shots]

scene   the layered lake and the sunset hills from tools/paint.html (needs Chrome).
        PAINT='?only=hills,ridge' repaints just those layers.
charms  the 3D portrait bakes, at twice the app's size (needs Node)
shots   the four Play screenshots the page shows, cropped below the status bar

With no names it does everything. The app checkout is expected beside this
one (../ameliorate) or at $AMELIORATE_APP. Needs Pillow with WebP.
"""
import base64, io, os, re, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image

site = Path(__file__).resolve().parent.parent
app = Path(os.environ.get('AMELIORATE_APP', site.parent / 'ameliorate'))
art = site / 'art'
art.mkdir(exist_ok=True)
jobs = sys.argv[1:] or ['scene', 'charms', 'shots']


def save(image, name, quality=80, width=None, **more):
    if width and image.width > width:
        image = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
    path = art / (name + '.webp')
    image.save(path, 'WEBP', quality=quality, method=6, **more)
    print(f'{name}.webp  {image.width}x{image.height}  {path.stat().st_size / 1024:.0f} KB')


if 'scene' in jobs:
    chrome = os.environ.get('CHROME', 'google-chrome')
    dom = subprocess.run(
        [chrome, '--headless=new', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=60000',
         '--dump-dom', (site / 'tools' / 'paint.html').as_uri() + os.environ.get('PAINT', '')],
        capture_output=True, text=True, timeout=600).stdout
    plates = re.findall(r'<pre data-name="([\w-]+)">data:image/png;base64,([^<]+)</pre>', dom)
    if not plates:
        sys.exit('paint.html returned no plates')
    for name, data in plates:
        image = Image.open(io.BytesIO(base64.b64decode(data))).convert('RGBA')
        soft = name.endswith('sky')
        save(image, name, 76 if soft else 82, alpha_quality=80 if soft else 92)
        # Phones draw the same scene at about half the size.
        save(image, name + '-s', 74, width=image.width // 2, alpha_quality=80)

if 'charms' in jobs:
    with tempfile.TemporaryDirectory() as tmp:
        source = (app / 'scripts' / 'render-charms.mjs').read_text()
        # Same meshes and light, twice the pixels, and no GLB copies.
        source = source.replace("new URL('../assets/charms/', import.meta.url)", f"new URL({(Path(tmp).as_uri() + '/')!r})")
        source = source.replace('const size = 240,', 'const size = 480,')
        source = re.sub(r"if \(name !== 'daisy' && name !== 'blossom'\) saveMesh\(name, mesh\);", '', source)
        assert 'size = 480' in source and tmp in source
        script = Path(tmp) / 'charms.mjs'
        script.write_text(source)
        subprocess.run(['node', str(script)], check=True, timeout=900)
        for shape in ('bloom', 'daisy', 'blossom', 'star', 'shell'):
            base = Image.open(Path(tmp) / f'{shape}-base.png').convert('RGBA')
            light = Image.open(Path(tmp) / f'{shape}-light.png').convert('RGBA')
            # The mask only needs its alpha. The light keeps its colour.
            save(base, f'charm-{shape}-mask', 50, width=288, alpha_quality=88)
            save(light, f'charm-{shape}', 76, width=288, alpha_quality=88)

if 'shots' in jobs:
    for i, name in ((2, 'letter'), (3, 'plan'), (4, 'reflect'), (8, 'hello')):
        shot = Image.open(app / 'assets' / 'store' / 'screenshots' / f'play-phone-{i:02d}-{name}.png').convert('RGB')
        # The capture's status bar belongs to a different phone than the reader's.
        shot = shot.crop((0, 84, shot.width, shot.height))
        save(shot, f'screen-{name}', 80, width=720)
