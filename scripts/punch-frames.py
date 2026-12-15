#!/usr/bin/env python3
"""Prepare Punch's hand-drawn frames for the site.

Copies the approved frames into public/assets/punch/frames/ as WebP, cleans
them (stray specks, the guide bar drawn above the hanging frames, the wall
line beside the climbing frames) and measures each frame once: where his feet
(or hands, or the wall) are, and the x that stays still between frames. The
measurements are written to src/punchFrameMetrics.js so he never jumps in size
or position when the frame changes.

Run again whenever new frames land:
  python3 scripts/punch-frames.py [frames_dir] [plush_dir]
Needs Pillow, numpy and scipy.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRAMES = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/work/punch-preview/art/clean/frames')
PLUSH = sys.argv[2] if len(sys.argv) > 2 else os.path.expanduser('~/work/punch-art/clean')
OUT = os.path.join(ROOT, 'public/assets/punch/frames')
OUT_ART = os.path.join(ROOT, 'public/assets/punch')
METRICS = os.path.join(ROOT, 'src/punchFrameMetrics.js')

NAMES = ['stand', 'stand-blink', 'walk-1', 'walk-2', 'walk-3', 'walk-4', 'wave', 'point', 'crouch-peek',
         'crawl-1', 'crawl-2', 'rise', 'yawn', 'rub-eye', 'look-up', 'look-back', 'front', 'sit-ledge',
         'sit-look-down', 'sit-scratch', 'turn', 'reach', 'crouch-look', 'carry-1', 'carry-2', 'sit-hug',
         'hang-two', 'hang-one', 'swing-fwd', 'swing-back', 'climb-1', 'climb-2', 'leap-crouch', 'leap-air', 'land']
PLUSH_NAMES = ['plush-hug', 'plush-drag', 'plush-sleep', 'plush-show', 'plush-dance', 'plush-peek',
               'plush-pout', 'plush-wave', 'plush-read']
# Raised arms or a hugged plush widen the measured head; corrected by eye so
# his head is the same size as in stand.png.
PLUSH_FIX = {'plush-drag': .93, 'plush-show': 1.12, 'plush-dance': 1.08, 'plush-peek': .95, 'plush-pout': .93,
             'plush-hug': .92, 'plush-read': .93}
UPRIGHT = {'stand', 'stand-blink', 'walk-1', 'walk-2', 'walk-3', 'walk-4', 'wave', 'point', 'yawn', 'rub-eye',
           'look-up', 'look-back', 'front', 'turn', 'reach', 'carry-1', 'carry-2', 'rise'}
HANG = {'hang-two', 'hang-one', 'swing-fwd', 'swing-back'}
CLIMB = {'climb-1', 'climb-2'}
LEDGE = {'sit-ledge', 'sit-look-down', 'sit-scratch'}


def despeck(a):
    """Drop tiny separate blobs (stray marks at the canvas edge)."""
    mask = a[:, :, 3] > 24
    lab, n = ndimage.label(mask)
    if n <= 1:
        return a
    sizes = ndimage.sum(mask, lab, range(1, n + 1))
    keep = np.zeros(n + 1, bool)
    keep[1:] = sizes >= max(120, sizes.max() * .02)
    a[~keep[lab]] = 0
    return a


def dark(a):
    return (a[:, :, 3] > 100) & (a[:, :, :3].max(2) < 110)


def erase_bar(a):
    """The hanging frames have a bar drawn where his hands grip. Remove the bar
    (the real page edge shows instead) and return the grip line and hand x."""
    h, w = a.shape[:2]
    d = dark(a)
    rows = [y for y in range(int(h * .3)) if d[y].sum() > w * .3]
    if not rows:
        return None
    y0, y1 = min(rows), max(rows)
    op = a[:, :, 3] > 40
    hands = []
    for x in range(w):
        if not d[y0:y1 + 1, x].any():
            continue
        above = op[max(0, y0 - 9):y0 - 3, x].any()
        below = op[y1 + 4:y1 + 10, x].any()
        if above:
            hands.append(x)  # part of a hand or arm crossing the bar
        else:
            a[max(0, y0 - 3):y1 + 4, x] = 0
    return {'gripY': (y0 + y1) / 2, 'gripX': float(np.mean(hands)) if hands else w / 2}


def erase_wall(a):
    """Climbing frames have a wall line at his hands. Remove it, keep its x."""
    h, w = a.shape[:2]
    d = dark(a)
    cols = [x for x in range(w) if d[:, x].sum() > h * .45]
    if not cols:
        return None
    x0, x1 = min(cols), max(cols)
    op = a[:, :, 3] > 40
    for y in range(h):
        if not d[y, x0:x1 + 1].any():
            continue
        left = op[y, max(0, x0 - 9):x0 - 3].any()
        right = op[y, x1 + 4:x1 + 10].any()
        if not (left and right):
            a[y, max(0, x0 - 3):x1 + 4] = 0
    return {'wallX': (x0 + x1) / 2}


def ledge_line(a):
    h, w = a.shape[:2]
    d = dark(a)
    rows = [y for y in range(int(h * .7), h) if d[y].sum() > w * .22]
    return (min(rows) + max(rows)) / 2 if rows else None


def measure(a, name):
    op = a[:, :, 3] > 40
    ys, xs = np.nonzero(op)
    top, bottom = int(ys.min()), int(ys.max())
    band = op[top:top + int((bottom - top) * .38)]
    bys, bxs = np.nonzero(band)
    head = (int(bxs.min()) + int(bxs.max())) / 2
    # Widest row of the head (ear to ear), used to match the plush poses' scale.
    widths = [(r.nonzero()[0].max() - r.nonzero()[0].min()) if r.any() else 0 for r in band]
    return {'top': top, 'foot': bottom, 'left': int(xs.min()), 'right': int(xs.max()),
            'headX': round(head, 1), 'cx': round(float(xs.mean()), 1), 'headW': int(max(widths))}


def save(a, name):
    Image.fromarray(a).save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=90, method=6)


def main():
    os.makedirs(OUT, exist_ok=True)
    table = {}
    stand = None
    for name in NAMES:
        src = os.path.join(FRAMES, name + '.png')
        if not os.path.exists(src):
            print('missing (fallback used on the site):', name)
            continue
        a = despeck(np.array(Image.open(src).convert('RGBA')))
        extra = {}
        if name in HANG:
            extra = erase_bar(a) or {}
        if name in CLIMB:
            extra = erase_wall(a) or {}
        if name in LEDGE:
            ly = ledge_line(a)
            if ly is not None:
                extra = {'ledgeY': ly}
        a = despeck(a)
        m = measure(a, name)
        m.update({k: round(v, 1) for k, v in extra.items()})
        m['w'], m['h'] = a.shape[1], a.shape[0]
        # The x that stays put from frame to frame: his head for upright poses,
        # his body's centre for crouched, crawling, flying and sitting poses.
        m['ax'] = m['headX'] if name in UPRIGHT else m['cx']
        if name in HANG:
            m['ax'] = m.get('gripX', m['cx'])
        if name in CLIMB:
            m['ax'] = m.get('wallX', m['cx'])
            m['ay'] = 334  # both climbing frames share the canvas; keep their drawn offset
        if name == 'stand':
            stand = m
        table[name] = m
        save(a, name)
    # Plush poses: a different canvas and scale. Rescale so his head is the
    # same width as in stand.png and put them on the same 512 x 341 canvas,
    # feet on the same ground line.
    for name in PLUSH_NAMES:
        src = os.path.join(PLUSH, name + '.png')
        if not os.path.exists(src) or not stand:
            continue
        img = despeck(np.array(Image.open(src).convert('RGBA')))
        m0 = measure(img, name)
        k = stand['headW'] / max(1, m0['headW']) * PLUSH_FIX.get(name, 1)
        im = Image.fromarray(img).resize((round(img.shape[1] * k), round(img.shape[0] * k)), Image.LANCZOS)
        canvas = Image.new('RGBA', (stand['w'], stand['h']), (0, 0, 0, 0))
        ox = round(stand['cx'] - (m0['cx'] * k))
        oy = round(stand['foot'] - m0['foot'] * k)
        canvas.alpha_composite(im, (max(-im.width, ox), oy)) if oy >= 0 else canvas.alpha_composite(im.crop((0, -oy, im.width, im.height)), (ox, 0))
        a = np.array(canvas)
        m = measure(a, name)
        m['w'], m['h'] = a.shape[1], a.shape[0]
        m['ax'] = m['cx']
        table[name] = m
        save(a, name)
    for art in ['tent-closed', 'tent-open-plush', 'tent-open-empty']:
        src = os.path.join(PLUSH, art + '.png')
        if os.path.exists(src):
            img = despeck(np.array(Image.open(src).convert('RGBA')))
            Image.fromarray(img).save(os.path.join(OUT_ART, art + '.webp'), 'WEBP', quality=90, method=6)
            m = measure(img, art)
            table[art] = {'w': img.shape[1], 'h': img.shape[0], 'top': m['top'], 'foot': m['foot'], 'left': m['left'], 'right': m['right']}
    with open(METRICS, 'w') as f:
        f.write('// Generated by scripts/punch-frames.py from the approved frames. Do not edit by hand.\n')
        f.write('// Source pixels on each frame canvas: foot = ground line (lowest opaque row),\n')
        f.write('// ax = the x that stays still between frames, gripY/gripX = hands on a bar,\n')
        f.write('// wallX = the side he climbs, ledgeY = the ledge he sits on.\n')
        f.write('export const FRAME_METRICS=Object.freeze(' + json.dumps(table, separators=(',', ':')) + ');\n')
    print('frames:', len(table))


if __name__ == '__main__':
    main()
