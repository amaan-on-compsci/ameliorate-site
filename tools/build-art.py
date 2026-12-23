#!/usr/bin/env python3
"""Repaint the website's artwork into art/.

  python3 tools/build-art.py [scene] [glow] [charms] [shots] [share]

scene   the layered lake and the sunset hills from tools/paint.html (needs Chrome).
        PAINT='?only=hills,ridge' repaints just those layers.
glow    firefly.webp, the small glow the pines' fireflies are stamped from
charms  the 3D portrait bakes, at twice the app's size (needs Node)
shots   the five Play screenshots the pages show, cropped below the status bar,
        and the app icon as apple-touch-icon.png
share   the link preview cards, share.png and join/share.png, photographed from
        tools/share.html (needs Chrome; run it after scene)

With no names it does everything. The app checkout is expected beside this
one (../ameliorate) or at $AMELIORATE_APP. Needs Pillow with WebP.
"""
import base64, functools, http.server, io, math, os, re, subprocess, sys, tempfile, threading
from pathlib import Path
from PIL import Image

site = Path(__file__).resolve().parent.parent
app = Path(os.environ.get('AMELIORATE_APP', site.parent / 'ameliorate'))
art = site / 'art'
art.mkdir(exist_ok=True)
jobs = sys.argv[1:] or ['scene', 'glow', 'charms', 'shots', 'share']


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

if 'glow' in jobs:
    # A bright grain, then amber fading out by two thirds of the way to the corner. A
    # picture, because the same glow as a four-stop CSS gradient made the browser build
    # a new shader the first time one scrolled into view, and the page stalled for it.
    size, stops = 32, ((0, (255, 233, 168, 1)), (0.08, (255, 233, 168, 1)), (0.2, (255, 180, 84, 0.44)), (0.68, (255, 180, 84, 0)))
    reach = size / 2 * math.sqrt(2)

    def colour(d):
        for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
            if d <= p1:
                t = (d - p0) / (p1 - p0) if p1 > p0 else 0
                return [a + (b - a) * t for a, b in zip(c0, c1)]
        return list(stops[-1][1])

    glow = Image.new('RGBA', (size, size))
    for y in range(size):
        for x in range(size):
            # Sixteen samples a pixel keep the grain round.
            samples = [colour(math.hypot(x + (i + 0.5) / 4 - size / 2, y + (j + 0.5) / 4 - size / 2) / reach)
                       for i in range(4) for j in range(4)]
            alpha = sum(s[3] for s in samples) / 16
            rgb = [sum(s[k] * s[3] for s in samples) / (alpha * 16) if alpha else stops[-1][1][k] for k in range(3)]
            glow.putpixel((x, y), (*map(round, rgb), round(alpha * 255)))
    glow.save(art / 'firefly.webp', 'WEBP', lossless=True, method=6)
    print(f'firefly.webp  {size}x{size}  {(art / "firefly.webp").stat().st_size} bytes')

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
    for i, name in ((1, 'today'), (2, 'letter'), (3, 'plan'), (4, 'reflect'), (8, 'hello')):
        shot = Image.open(app / 'assets' / 'store' / 'screenshots' / f'play-phone-{i:02d}-{name}.png').convert('RGB')
        # The capture's status bar belongs to a different phone than the reader's.
        shot = shot.crop((0, 84, shot.width, shot.height))
        save(shot, f'screen-{name}', 80, width=720)
    # An iPhone asks for a PNG when a page is bookmarked or saved to the home screen.
    icon = Image.open(app / 'assets' / 'icon.png').convert('RGB').resize((180, 180), Image.LANCZOS)
    icon.save(site / 'apple-touch-icon.png', optimize=True)
    print(f'apple-touch-icon.png  180x180  {(site / "apple-touch-icon.png").stat().st_size / 1024:.0f} KB')

if 'share' in jobs:
    chrome = os.environ.get('CHROME', 'google-chrome')
    # Served over http so the fonts load the way they do on the site.
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass
    handler = functools.partial(Quiet, directory=str(site))
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        for query, target in (('', site / 'share.png'), ('?join', site / 'join' / 'share.png')):
            with tempfile.TemporaryDirectory() as tmp:
                raw = Path(tmp) / 'card.png'
                subprocess.run(
                    [chrome, '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
                     '--window-size=1200,630', '--force-device-scale-factor=1', '--virtual-time-budget=8000',
                     f'--screenshot={raw}', f'http://127.0.0.1:{server.server_port}/tools/share.html{query}'],
                    capture_output=True, timeout=300)
                card = Image.open(raw).convert('RGB').crop((0, 0, 1200, 630))
                # 256 colours with dithering keeps a painted sky under the size chat apps accept.
                card.quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(target, optimize=True)
                print(f'{target.relative_to(site)}  {card.width}x{card.height}  {target.stat().st_size / 1024:.0f} KB')
    finally:
        server.shutdown()
