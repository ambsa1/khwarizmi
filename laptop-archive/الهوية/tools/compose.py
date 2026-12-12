"""Recolour extracted stickers and compose (1) a colourway sheet, (2) a scattered wallpaper."""
import json, random, sys
import numpy as np
from PIL import Image, ImageFilter

def hexrgb(h):
    h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def tint(mask, color, opacity=1.0):
    a = np.asarray(mask).astype(float) / 255 * opacity
    rgb = np.zeros((*a.shape, 3), np.uint8); rgb[:] = hexrgb(color)
    return Image.fromarray(np.dstack([rgb, (a * 255).astype(np.uint8)]), "RGBA")

def grain(img, amount=10, seed=3):
    rnd = np.random.default_rng(seed)
    n = rnd.normal(0, amount, (img.height, img.width, 1))
    arr = np.clip(np.asarray(img.convert("RGB")).astype(float) + n, 0, 255).astype(np.uint8)
    return Image.fromarray(arr)

# colourways: name -> (background, line, line opacity)  -- from 03-color-network.md
WAYS = {
    "sea (tone-on-tone)":  ("#166A69", "#1FA3A3", 1.0),
    "night + gold":        ("#151827", "#F8D288", 1.0),
    "sand + ink":          ("#F1EBE3", "#5B3B26", .9),
    "clay (tone-on-tone)": ("#963C1C", "#D9643A", 1.0),
}

def load(folder):
    items = json.load(open(f"{folder}/items.json"))
    return [Image.open(f"{folder}/{it['file']}") for it in items]

def paste_clip(canvas, st, x, y):
    x0, y0 = max(0, -x), max(0, -y)
    x1, y1 = min(st.width, canvas.width - x), min(st.height, canvas.height - y)
    if x1 <= x0 or y1 <= y0:
        return
    canvas.alpha_composite(st.crop((x0, y0, x1, y1)), (x + x0, y + y0))

def wallpaper(masks, bg, line, op, W=1920, H=1080, size=200, seed=5, cols=7, rows=4):
    rnd = random.Random(seed)
    canvas = Image.new("RGBA", (W, H), hexrgb(bg) + (255,))
    cw, ch = W / cols, H / rows
    k = 0
    order = list(range(len(masks)))
    for r in range(rows + 1):
        for c in range(cols + 1):
            if k % len(order) == 0:
                rnd.shuffle(order)
            m = masks[order[k % len(order)]]; k += 1
            s = size / max(m.size)
            mm = m.resize((max(1, int(m.width * s)), max(1, int(m.height * s))), Image.LANCZOS)
            mm = mm.rotate(rnd.uniform(-14, 14), resample=Image.BICUBIC, expand=True)
            x = int(c * cw + (cw / 2 if r % 2 else 0) + rnd.uniform(-20, 20) - mm.width / 2)
            y = int(r * ch + rnd.uniform(-16, 16) - mm.height / 2)
            st = tint(mm, line, op)
            paste_clip(canvas, st, x, y)
    return grain(canvas, 3)

if __name__ == "__main__":
    folder, out = sys.argv[1], sys.argv[2]
    masks = load(folder)
    # colourway sheet: each way as a 960x540 wallpaper crop
    sheet = Image.new("RGB", (1920, 1080))
    for i, (name, (bg, ln, op)) in enumerate(WAYS.items()):
        wp = wallpaper(masks, bg, ln, op, W=960, H=540, size=130, cols=5, rows=3, seed=8)
        sheet.paste(wp, ((i % 2) * 960, (i // 2) * 540))
    sheet.save(f"{out}_colorways.png")
    for key, fn in (("sea (tone-on-tone)", "sea"), ("night + gold", "gold")):
        bg, ln, op = WAYS[key]
        wallpaper(masks, bg, ln, op).save(f"{out}_{fn}.png")
    print("done")
