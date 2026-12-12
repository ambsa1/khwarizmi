"""Pull the line art out of a generated single-colour-on-dark image as an alpha mask,
split it into separate stickers, then recolour and place them on any background."""
import sys, os, json, random
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = sys.argv[1]
OUT = sys.argv[2]
os.makedirs(OUT, exist_ok=True)

im = np.asarray(Image.open(SRC).convert("RGB")).astype(float)
bg = np.median(np.concatenate([im[:30, :30].reshape(-1, 3), im[-30:, -30:].reshape(-1, 3)]), axis=0)
lum = im.mean(2)
bgl = bg.mean()
ink = np.percentile(lum, 99.5)                      # brightest line value
alpha = np.clip((lum - bgl - 6) / (ink - bgl - 6), 0, 1)
alpha = alpha ** 0.85                               # keep thin hatch lines readable

# split into separate stickers
blob = ndimage.binary_dilation(alpha > 0.25, iterations=14)
lab, n = ndimage.label(blob)
boxes = [sl for sl in ndimage.find_objects(lab)]
# merge components whose box sits inside another one (e.g. the shield boss inside its rim)
groups = {i: {i} for i in range(1, n + 1)}
def inside(a, b):
    return a[0].start >= b[0].start and a[0].stop <= b[0].stop and a[1].start >= b[1].start and a[1].stop <= b[1].stop
for i in range(1, n + 1):
    for j in range(1, n + 1):
        if i != j and i in groups and j in groups and inside(boxes[i - 1], boxes[j - 1]):
            groups[j] |= groups.pop(i)
items = []
for j, members in groups.items():
    m = np.isin(lab, list(members))
    sl = ndimage.find_objects(m.astype(int))[0]
    h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
    if h * w < 60 * 60:
        continue
    a = np.pad(alpha[sl] * m[sl], 6)
    name = f"item{len(items) + 1:02d}.png"
    Image.fromarray((a * 255).astype(np.uint8), "L").save(f"{OUT}/{name}")
    items.append({"file": name, "w": int(a.shape[1]), "h": int(a.shape[0])})
json.dump(items, open(f"{OUT}/items.json", "w"), indent=1)
print(len(items), "stickers", [ (it["w"], it["h"]) for it in items ])
