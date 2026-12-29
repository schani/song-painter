# players.py [out dir]: cuts the painted players and drum kits in art/originals into one sheet of small pictures, five to a row, in the order the page lists them.
# Needs numpy, scipy and Pillow.
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
art = os.path.dirname(os.path.abspath(__file__)) + '/../../art'; out = sys.argv[1] if len(sys.argv) > 1 else art; S = 104
sheet = Image.new('RGBA', (S * 5, S * 6))
def place(rgba, q, r): # one cut-out, shrunk premultiplied and centred in its cell
    rgba = rgba.copy(); rgba[..., :3] *= rgba[..., 3:] / 255; h, w = rgba.shape[:2]; k = (S - 4) / max(h, w); nw, nh = max(1, round(w * k)), max(1, round(h * k))
    ch = [np.asarray(Image.fromarray(rgba[..., i].astype(np.float32)).resize((nw, nh), Image.LANCZOS)) for i in range(4)]; A = np.clip(ch[3], 0, 255)
    sheet.alpha_composite(Image.fromarray(np.dstack([np.clip(x * 255 / np.maximum(A, 1), 0, 255) for x in ch[:3]] + [A]).astype(np.uint8)), (q * S + (S - nw) // 2, r * S + (S - nh) // 2))
box = lambda m: (lambda ys, xs: np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1])(*np.where(m))

im = np.asarray(Image.open(art + '/originals/players.webp').convert('RGBA')).astype(float); a = im[..., 3]; solid = a > 150
lab, n = nd.label(solid); keep = np.isin(lab, 1 + np.flatnonzero(nd.sum(solid, lab, range(1, n + 1)) > 60)); im[..., 3] = np.where(nd.binary_dilation(keep, iterations=2), np.clip((a - 90) / 130, 0, 1) * 255, 0)
lab, n = nd.label(nd.binary_dilation(keep, iterations=3)); c = im.shape[0] / 5; cells = {}
for k, (y, x) in enumerate(nd.center_of_mass(keep, lab, range(1, n + 1))): cells.setdefault((min(4, int(x / c)), min(4, int(y / c))), []).append(k + 1)
for (q, r), ids in cells.items():
    if (q, r) == (2, 3): continue # the 8-bit player's first picture, replaced below
    m = np.isin(lab, ids); b = box(m); t = im[b].copy(); t[..., 3] *= m[b]; place(t, q, r)

im = np.asarray(Image.open(art + '/originals/computer-joystick.webp').convert('RGBA')).astype(float); solid = im[..., 3] > 150; lab, n = nd.label(solid)
two = sorted(1 + np.argsort(-nd.sum(solid, lab, range(1, n + 1)))[:2], key=lambda k: np.where(lab == k)[1].mean())
for k, (q, r) in zip(two, ((2, 3), (0, 5))): # the 8-bit player and its drums
    m = nd.gaussian_filter(nd.binary_erosion(nd.binary_fill_holes(lab == k), iterations=5).astype(float), 1.2); b = box(m > .05); t = im[b].copy(); t[..., 3] = 255 * m[b]; place(t, q, r)
sheet.save(out + '/players.avif', quality=44, speed=2); print('players', sheet.size, os.path.getsize(out + '/players.avif'), 'bytes')
