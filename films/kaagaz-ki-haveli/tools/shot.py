#!/usr/bin/env python3
"""Dev tool: screenshot a page of the film (its WebGL canvas) once it sets window.__ready.
    python tools/shot.py web/lineup.html?emo=angry out.png [--w 1280 --h 720]"""
import base64, functools, http.server, os, sys, threading, time
from playwright.sync_api import sync_playwright
REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
FILM = os.path.relpath(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), REPO)

def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    h = functools.partial(Q, directory=REPO)
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s

def main():
    args = sys.argv[1:]
    w, h = 1280, 720
    if '--w' in args: i = args.index('--w'); w = int(args[i + 1]); del args[i:i + 2]
    if '--h' in args: i = args.index('--h'); h = int(args[i + 1]); del args[i:i + 2]
    pairs = list(zip(args[0::2], args[1::2]))
    s = serve()
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for page_url, out in pairs:
            pg = b.new_page(viewport={'width': w, 'height': h})
            pg.on('console', lambda m: print('  console:', m.text[:300]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'willReadFrequently' not in m.text else None)
            pg.on('pageerror', lambda e: print('  PAGE ERROR:', e))
            sep = '&' if '?' in page_url else '?'
            t = time.time()
            pg.goto(f'http://127.0.0.1:{s.server_port}/{FILM}/{page_url}{sep}w={w}&h={h}')
            pg.wait_for_function('window.__ready === true', timeout=150000)
            d = pg.evaluate('(window.__frame ? window.__frame() : document.querySelector("canvas").toDataURL("image/png"))')
            open(out, 'wb').write(base64.b64decode(d.split(',', 1)[1]))
            print(f'{out}  ({time.time() - t:.1f}s)')
            pg.close()
        b.close()

if __name__ == '__main__':
    main()
