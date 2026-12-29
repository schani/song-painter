# titles.py [out dir]: trims the painted titles in art/originals, drops the faint haze around them and shrinks them for a sharp header on a 2x screen.
# Needs numpy, scipy and Pillow.
import sys, glob, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
art = os.path.dirname(os.path.abspath(__file__)) + '/../../art'; out = sys.argv[1] if len(sys.argv) > 1 else art; W, H = 440, 104
for p in sorted(glob.glob(art + '/originals/title-*.webp')):
    name = os.path.basename(p)[:-5]; im = np.asarray(Image.open(p).convert('RGBA')).astype(float); solid = im[..., 3] > 170
    def parts(mask, least): # only the pieces of a mask that are larger than specks
        lab, n = nd.label(mask); return np.isin(lab, 1 + np.flatnonzero(nd.sum(mask, lab, range(1, n + 1)) > least))
    keep = parts(solid, 400); keep = parts(nd.binary_opening(keep, iterations=2) | nd.binary_erosion(keep, iterations=1), 900)
    soft = np.clip(nd.gaussian_filter(keep.astype(float), 1.2) * 1.6 - .3, 0, 1); ys, xs = np.where(keep); box = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    height, quality = (60, 12) if name == 'title-lawrence' else (H, 32) # keep the page under 4 MB
    rgb, a = im[box][..., :3], soft[box]; h, w = a.shape; k = min(W / w, height / h); size = (round(w * k), round(h * k))
    small = lambda x: np.asarray(Image.fromarray(x.astype(np.float32)).resize(size, Image.LANCZOS))
    A = np.clip(small(a), 0, 1); colour = [np.clip(small(rgb[..., i] * a) / np.maximum(A, .004), 0, 255) for i in range(3)] # shrunk premultiplied, so the edges stay clean
    f = f'{out}/{name}.avif'; Image.fromarray(np.dstack(colour + [A * 255]).astype(np.uint8)).save(f, quality=quality, speed=2, subsampling='4:2:0'); print(name, size, os.path.getsize(f), 'bytes')
