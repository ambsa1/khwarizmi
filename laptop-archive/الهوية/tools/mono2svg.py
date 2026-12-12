"""Black-on-white monoline sheet -> one clean SVG per icon (paths only, recolourable).
usage: python3 mono2svg.py sheet.png outdir name1 name2 ... (names in reading order: top row L->R, then bottom row)"""
import sys, os, re
import numpy as np
from PIL import Image
from scipy import ndimage
import vtracer

src, out, names = sys.argv[1], sys.argv[2], sys.argv[3:]
os.makedirs(out, exist_ok=True)
im = np.asarray(Image.open(src).convert("L")).astype(float)
ink = im < 128                                   # black line pixels
lab, n = ndimage.label(ndimage.binary_dilation(ink, iterations=10))
info = []
for i, sl in enumerate(ndimage.find_objects(lab), 1):
    h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
    info.append((i, sl, h * w, ((sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2)))
big = [x for x in info if x[2] >= 110 * 110]
groups = {b[0]: {b[0]} for b in big}
for s in info:
    if s[2] < 110 * 110 and s[2] > 6 * 6:   # small parts (beans, details) join the nearest icon
        nb = min(big, key=lambda b: (b[3][0] - s[3][0]) ** 2 + (b[3][1] - s[3][1]) ** 2)
        groups[nb[0]].add(s[0])
H = im.shape[0]
order = sorted(big, key=lambda b: (0 if b[3][0] < H * 0.45 else 1, b[3][1]))
print("found", [(int(b[3][1]), int(b[3][0])) for b in order])
# MERGE env var: comma-separated index pairs like "3+4" (0-based, reading order) to join parts of one icon
for pair in [p for p in os.environ.get("MERGE", "").split(",") if p]:
    a_, b_ = map(int, pair.split("+"))
    groups[order[a_][0]] |= groups.pop(order[b_][0])
order = [b for b in order if b[0] in groups]
assert len(order) == len(names), f"found {len(order)} icons, expected {len(names)}"

for b, name in zip(order, names):
    m = np.isin(lab, list(groups[b[0]]))
    sl = ndimage.find_objects(m.astype(int))[0]
    crop = np.where(m[sl], im[sl], 255)
    crop = np.pad(crop, 12, constant_values=255)
    # upscale before tracing for smoother curves
    big_img = Image.fromarray(crop.astype(np.uint8)).resize((crop.shape[1] * 4, crop.shape[0] * 4), Image.LANCZOS)
    tmp = f"/tmp/{name}.png"; big_img.save(tmp)
    svg_path = f"{out}/{name}.svg"
    vtracer.convert_image_to_svg_py(tmp, svg_path, colormode="binary", mode="spline",
                                    filter_speckle=8, corner_threshold=60, length_threshold=4.0,
                                    splice_threshold=45, path_precision=2)
    # keep only the path data, strip colours so the icon takes any colour via fill="currentColor"
    s = open(svg_path).read()
    w, h = big_img.size
    paths = []
    for tag in re.findall(r'<path\b[^>]*/>', s):
        d = re.search(r'\sd="([^"]+)"', tag).group(1)
        t = re.search(r'transform="([^"]+)"', tag)
        fill = re.search(r'fill="([^"]+)"', tag)
        if fill and fill.group(1).lower() in ("#ffffff", "white"):
            continue
        paths.append((d, t.group(1) if t else ""))
    body = "".join(f'<path d="{d}"' + (f' transform="{t}"' if t else "") + '/>' for d, t in paths)
    open(svg_path, "w").write(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" fill="currentColor">{body}</svg>')
    print(name, w, h, len(paths), "paths")
