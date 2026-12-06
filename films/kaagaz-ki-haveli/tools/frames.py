#!/usr/bin/env python3
"""Render chosen moments of the film to PNG stills (review tool): python tools/frames.py OUTDIR t1 t2 ... [--w 1280 --h 720]"""
import base64, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shot import serve, FILM  # noqa: E402
from playwright.sync_api import sync_playwright

ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']


def main():
    a = sys.argv[1:]
    w = int(a[a.index('--w') + 1]) if '--w' in a else 1280
    h = int(a[a.index('--h') + 1]) if '--h' in a else 720
    a = [x for i, x in enumerate(a) if not (x.startswith('--') or (i and a[i - 1].startswith('--')))]
    out, times = a[0], [float(x) for x in a[1:]]
    os.makedirs(out, exist_ok=True)
    port = serve().server_address[1]
    with sync_playwright() as p:
        b = p.chromium.launch(args=ARGS)
        pg = b.new_page(viewport={'width': w, 'height': h})
        pg.on('pageerror', lambda e: print('  PAGE ERROR:', e))
        pg.on('console', lambda m: print('  console:', m.text[:300]) if m.type == 'error' else None)
        pg.goto(f'http://127.0.0.1:{port}/{FILM}/web/index.html?w={w}&h={h}')
        pg.wait_for_function('window.__ready === true', timeout=300000)
        for t in times:
            t0 = time.time()
            url = pg.evaluate(f'window.__film.render({t}, 0) || window.__frame()')
            open(os.path.join(out, f'f{t:07.2f}.png'), 'wb').write(base64.b64decode(url.split(',', 1)[1]))
            print(f'{t:8.2f}  {time.time() - t0:.2f}s')
        b.close()


if __name__ == '__main__':
    main()
