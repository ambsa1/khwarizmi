"""Inject the new layered background + glass surfaces into the LIVE entry screen and screenshot it.
Two looks: 'day' (warm sand) and 'night' (deep night + gold)."""
import base64, importlib.util, sys
from playwright.sync_api import sync_playwright

spec = importlib.util.spec_from_file_location("p", "/home/claude/gen/pattern_svg.py")
p = importlib.util.module_from_spec(spec); spec.loader.exec_module(p)

E = "suakin-gate khulal kassala-mountain khanjar iron-jabana".split()
Wt = "nugara hashab tabag ali-dinar-palace qutiya".split()
N = "meroe-pyramids nubian-door nubian-plate nubian-birish nile-boat".split()
C = "burj-alfateh republican-palace sudan-railways blue-nile-bridge cotton-boll".split()
MIX = [f"/home/claude/gen/svg/{x}.svg" for t in zip(E, Wt, N, C) for x in t]

def pattern_uri(line):
    svg = p.build(MIX, "none", line, 1.0, W=2400, H=2400, box=150, gap_x=330, gap_y=260)
    svg = svg.replace('<rect width="2400" height="2400" fill="none"/>', "")
    return "data:image/svg+xml;base64," + base64.b64encode(svg.encode()).decode()

GRAIN = ("data:image/svg+xml;base64," + base64.b64encode(
    b'<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><filter id="n"><feTurbulence type="fractalNoise" '
    b'baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.17 0 0 0 0 0.13 0 0 0 0 0.09 0 0 0 0.5 0"/></filter>'
    b'<rect width="300" height="300" filter="url(#n)"/></svg>').decode())

LOOKS = {
 "day": dict(
   base="linear-gradient(165deg,#FFF8EC 0%,#F7E7CB 50%,#EAD5B7 100%)",
   orbs="radial-gradient(circle at 80% 28%,rgba(255,182,39,.42),transparent 34%),"
        "radial-gradient(circle at 8% 88%,rgba(31,95,173,.16),transparent 38%),"
        "radial-gradient(circle at 55% 112%,rgba(217,100,58,.22),transparent 42%)",
   line="#B98F55", pat_op=".30",
   glass="rgba(255,251,243,.52)", edge="rgba(255,255,255,.75)", text="#2B2118",
   shadow="0 1px 0 rgba(255,255,255,.9) inset, 0 18px 40px -14px rgba(91,59,38,.35)"),
 "night": dict(
   base="linear-gradient(165deg,#232C52 0%,#1B2340 55%,#141A33 100%)",
   orbs="radial-gradient(circle at 80% 28%,rgba(255,182,39,.30),transparent 32%),"
        "radial-gradient(circle at 10% 85%,rgba(46,196,196,.18),transparent 38%),"
        "radial-gradient(circle at 50% 115%,rgba(123,97,201,.30),transparent 45%)",
   line="#FFE08A", pat_op=".16",
   glass="rgba(255,255,255,.09)", edge="rgba(255,255,255,.22)", text="#FFFFFF",
   shadow="0 1px 0 rgba(255,255,255,.18) inset, 0 18px 40px -14px rgba(0,0,0,.55)"),
}

def css(L, mobile):
    pat = pattern_uri(L["line"])
    size = "900px" if mobile else "1700px"
    # pattern fades out where the content sits (centre band) and stays at the edges
    mask = ("radial-gradient(ellipse 62% 48% at 50% 58%, transparent 35%, #000 85%)" if not mobile else
            "radial-gradient(ellipse 80% 42% at 50% 52%, transparent 30%, #000 82%)")
    return f"""
    .screen.entry > svg {{ display:none !important; }}
    .screen.entry {{ background: {L['orbs']}, {L['base']} !important; }}
    .screen.entry::before {{ content:""; position:absolute; inset:0; pointer-events:none; z-index:0;
        background-image:url('{pat}'); background-size:{size}; background-position:center;
        opacity:{L['pat_op']}; -webkit-mask-image:{mask}; mask-image:{mask}; }}
    .screen.entry::after {{ content:""; position:absolute; inset:0; pointer-events:none; z-index:0;
        background-image:url('{GRAIN}'); opacity:.07; mix-blend-mode:overlay; }}
    .screen.entry .card, .screen.entry button[class*="icon"], .screen.entry .top-btn,
    .screen.entry > button, .screen.entry .entry-top button {{
        background:{L['glass']} !important; color:{L['text']} !important;
        -webkit-backdrop-filter: blur(20px) saturate(1.5); backdrop-filter: blur(20px) saturate(1.5);
        border:1px solid {L['edge']} !important; box-shadow:{L['shadow']} !important; }}
    .screen.entry .who-plus {{ background: rgba(255,255,255,.18) !important; }}
    """

def shot(look, mobile, out):
    with sync_playwright() as pw:
        try: b = pw.chromium.launch()
        except Exception: b = pw.chromium.launch(executable_path="/usr/bin/google-chrome")
        vp = {"width": 390, "height": 844} if mobile else {"width": 1440, "height": 900}
        pg = b.new_page(viewport=vp, device_scale_factor=2 if mobile else 1)
        pg.goto("https://ambsa1.github.io/khwarizmi/", timeout=30000); pg.wait_for_timeout(4500)
        pg.add_style_tag(content=css(LOOKS[look], mobile))
        # also glass the small square buttons in the corners
        pg.evaluate(f"""() => {{ document.querySelectorAll('.screen.entry button').forEach(btn => {{
            const r = btn.getBoundingClientRect(); if (r.width < 80 && r.height < 80) {{
              btn.style.background='{LOOKS[look]['glass']}'; btn.style.border='1px solid {LOOKS[look]['edge']}';
              btn.style.backdropFilter='blur(20px) saturate(1.5)'; btn.style.boxShadow='{LOOKS[look]['shadow']}';
              btn.style.color='{LOOKS[look]['text']}'; }} }}); }}""")
        pg.wait_for_timeout(1200)
        pg.screenshot(path=out)
        b.close()

if __name__ == "__main__":
    for look in ("day", "night"):
        shot(look, False, f"/home/claude/gen/entry_{look}_d.png")
        shot(look, True, f"/home/claude/gen/entry_{look}_m.png")
    print("ok")
