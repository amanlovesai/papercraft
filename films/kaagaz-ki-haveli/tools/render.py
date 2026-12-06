#!/usr/bin/env python3
"""Make the episode: compile the screenplay against the voice files, mix the sound, render every frame in headless
Chromium (several browsers in parallel), and encode the video.

    python tools/render.py                    # the whole film -> out/kaagaz-ki-haveli-ep01.mp4
    python tools/render.py --jobs 4           # parallel browsers (default: CPU count, at most 6)
    python tools/render.py --from 30 --to 60  # a stretch only (-> out/preview.mp4)
    python tools/render.py --w 1920 --h 1080  # full HD (default 1280x720)
    python tools/render.py --twos             # animate on twos (12 drawings a second, 24 fps video): half the time

Re-run after you drop new voice files into audio/dialogue/: the timeline re-times itself to them. Frames are cached
in build/frames-<w>x<h>/ and only redone when the timeline changed (delete the folder to force).
"""
import argparse, base64, hashlib, json, multiprocessing as mp, os, shutil, subprocess, sys, time

TOOLS = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(TOOLS)
sys.path.insert(0, TOOLS)
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']


def worker(job):
    from playwright.sync_api import sync_playwright
    from shot import serve, FILM
    frames, w, h, outdir, fps, wid, q = job
    port = serve().server_address[1]
    done = 0
    t0 = time.time()
    with sync_playwright() as p:
        b = p.chromium.launch(args=ARGS)
        pg = b.new_page(viewport={'width': w, 'height': h})
        pg.on('pageerror', lambda e: print(f'  [{wid}] PAGE ERROR:', e, flush=True))
        pg.goto(f'http://127.0.0.1:{port}/{FILM}/web/index.html?w={w}&h={h}')
        pg.wait_for_function('window.__ready === true', timeout=600000)
        for i, src in frames:
            dst = os.path.join(outdir, f'{i:06d}.jpg')
            if src is not None and src != i:       # on twos: the odd frame repeats its drawing (copied later)
                continue
            if os.path.exists(dst):
                continue
            url = pg.evaluate(f'window.__film.render({i / fps:.6f}, {q})')
            tmp = dst + '.part'
            with open(tmp, 'wb') as f:
                f.write(base64.b64decode(url.split(',', 1)[1]))
            os.replace(tmp, dst)
            done += 1
            if done % 100 == 0:
                print(f'  [{wid}] {done} frames, {(time.time() - t0) / done:.2f} s/frame', flush=True)
        b.close()
    return done


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--jobs', type=int, default=min(6, os.cpu_count() or 2))
    ap.add_argument('--w', type=int, default=1280)
    ap.add_argument('--h', type=int, default=720)
    ap.add_argument('--from', dest='t0', type=float, default=None)
    ap.add_argument('--to', dest='t1', type=float, default=None)
    ap.add_argument('--twos', action='store_true')
    ap.add_argument('--quality', type=float, default=0.92)
    ap.add_argument('--skip-build', action='store_true')
    ap.add_argument('--out', default=None)
    a = ap.parse_args()

    if not a.skip_build:
        if not os.path.exists(os.path.join(ROOT, 'audio', 'music', 'title.wav')):    # score + sound effects: made from code
            subprocess.run([sys.executable, os.path.join(TOOLS, 'gen_audio.py')], check=True)
        subprocess.run([sys.executable, os.path.join(TOOLS, 'build_timeline.py')], check=True)
        subprocess.run([sys.executable, os.path.join(TOOLS, 'mix_audio.py')], check=True)
    tl_path = os.path.join(ROOT, 'build', 'timeline.json')
    T = json.load(open(tl_path))
    fps = T['fps']
    n_all = int(round(T['duration'] * fps))
    i0 = 0 if a.t0 is None else int(a.t0 * fps)
    i1 = n_all if a.t1 is None else min(n_all, int(a.t1 * fps))
    outdir = os.path.join(ROOT, 'build', f'frames-{a.w}x{a.h}' + ('-twos' if a.twos else ''))
    # the cache is valid for one timeline + one set of web sources
    h = hashlib.sha1(open(tl_path, 'rb').read())
    for d, _, fs in os.walk(os.path.join(ROOT, 'web', 'js')):
        for f in sorted(fs):
            h.update(open(os.path.join(d, f), 'rb').read())
    stamp = os.path.join(outdir, 'STAMP')
    if os.path.exists(stamp) and open(stamp).read() != h.hexdigest():
        print('timeline or film code changed: clearing the frame cache')
        shutil.rmtree(outdir)
    os.makedirs(outdir, exist_ok=True)
    open(stamp, 'w').write(h.hexdigest())

    frames = [(i, (i - i % 2) if a.twos else None) for i in range(i0, i1)]
    todo = [f for f in frames if (f[1] is None or f[1] == f[0]) and not os.path.exists(os.path.join(outdir, f'{f[0]:06d}.jpg'))]
    print(f'{i1 - i0} frames ({(i1 - i0) / fps:.1f} s) at {a.w}x{a.h}, {len(todo)} to draw, {a.jobs} browsers')
    t0 = time.time()
    if todo:
        # interleave in contiguous chunks so each browser walks forward through time
        k = a.jobs
        size = (len(todo) + k - 1) // k
        jobs = [(todo[j * size:(j + 1) * size], a.w, a.h, outdir, fps, j, a.quality) for j in range(k) if todo[j * size:(j + 1) * size]]
        with mp.Pool(len(jobs)) as pool:
            pool.map(worker, jobs)
    print(f'drew in {time.time() - t0:.0f} s')
    if a.twos:
        for i, src in frames:
            if src != i:
                d = os.path.join(outdir, f'{i:06d}.jpg')
                if not os.path.exists(d):
                    shutil.copyfile(os.path.join(outdir, f'{src:06d}.jpg'), d)

    # encode: the frames of the stretch + the matching piece of the mix, loudness-normalised for online video
    os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)
    full = a.t0 is None and a.t1 is None
    out = a.out or os.path.join(ROOT, 'out', 'kaagaz-ki-haveli-ep01.mp4' if full else 'preview.mp4')
    lst = os.path.join(outdir, 'list.txt')
    with open(lst, 'w') as f:
        for i in range(i0, i1):
            f.write(f"file '{i:06d}.jpg'\nduration {1 / fps:.8f}\n")
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst,
           '-ss', f'{i0 / fps:.4f}', '-t', f'{(i1 - i0) / fps:.4f}', '-i', os.path.join(ROOT, 'build', 'mix.wav'),
           '-map', '0:v', '-map', '1:a', '-r', str(fps), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
           '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k',
           '-movflags', '+faststart', '-metadata', 'title=Kaagaz Ki Haveli - Episode 1: Kheer Mein Namak', '-shortest', out]
    subprocess.run(cmd, check=True)
    print(f'-> {os.path.relpath(out, ROOT)}  ({os.path.getsize(out) / 1e6:.1f} MB)')


if __name__ == '__main__':
    main()
