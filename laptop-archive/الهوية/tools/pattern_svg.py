"""Compose a 1920x1080 (or any size) wallpaper from monoline SVG icons.
usage: python3 pattern_svg.py out.html bg line [opacity] icon1.svg icon2.svg ..."""
import sys, re, random

def build(icons, bg, line, op=1.0, W=1920, H=1080, box=150, gap_x=320, gap_y=250, seed=4):
    syms = []
    aspects = []
    for i, f in enumerate(icons):
        s = open(f).read()
        vb = re.search(r'viewBox="([^"]+)"', s).group(1)
        inner = s[s.index(">") + 1:s.rindex("</svg>")]
        vw, vh = [float(v) for v in vb.split()[2:]]
        aspects.append(vw / vh)
        sw = max(vw, vh) / box * 0.9          # adds ~0.9px to every line at final size
        syms.append(f'<symbol id="i{i}" viewBox="{vb}" preserveAspectRatio="xMidYMid meet">'
                    f'<g stroke="currentColor" stroke-width="{sw:.1f}" stroke-linejoin="round">{inner}</g></symbol>')
    rnd = random.Random(seed)
    uses = []
    rows = int(H / gap_y) + 2
    cols = int(W / gap_x) + 2
    k = 0
    order = list(range(len(icons)))
    for r in range(-1, rows):
        for c in range(-1, cols):
            # diagonal sequence: no icon ever touches a copy of itself
            i = order[(c + r * (2 if len(order) <= 6 else 7)) % len(order)]
            x = c * gap_x + (gap_x / 2 if r % 2 else 0)
            y = r * gap_y
            b = box * (1.45 if aspects[i] > 1.6 else 1.0)   # wide icons (bridge, palaces) get more width
            uses.append(f'<use href="#i{i}" x="{x - b / 2:.0f}" y="{y - b / 2:.0f}" width="{b:.0f}" height="{b:.0f}"/>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
            f'<defs>{"".join(syms)}</defs><rect width="{W}" height="{H}" fill="{bg}"/>'
            f'<g style="color:{line}" fill="currentColor" opacity="{op}">{"".join(uses)}</g></svg>')

if __name__ == "__main__":
    out, bg, line, op = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4])
    svg = build(sys.argv[5:], bg, line, op)
    open(out, "w").write('<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0}svg{display:block}</style></head><body>'
                         + svg + "</body></html>")
    open(out.replace(".html", ".svg"), "w").write(svg)
