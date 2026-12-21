"""Builds web/index.html (the single-file Muhurta AI UI). Run: python ui-src/build.py
app.js and v1.template.html are the original working blocks (Panchang, Muhurta finder, chart drawing,
JyotiPath tools) that the new 3D page reuses; ui.main.js is the page logic around them."""
import pathlib
r = pathlib.Path(__file__).parent
src = (r / "app.js").read_text()
def between(a, b):
    i = src.index(a); return src[i:src.index(b, i)]
A = between("/* Muhurta app", "/* ---------- state ---------- */").replace("const d = new Date(Date.now() + place.tz * 3600000);", "const d = new Date(Date.now() + placeOffsetNow(place) * 3600000);")
assert "placeOffsetNow" in A
C = between("/* ---------- TODAY ---------- */", "/* ---------- FIND ---------- */").replace("function renderToday()", "function renderTodayCore()")
D = between("/* ---------- FIND ---------- */", "/* ---------- CHART ---------- */").replace("var(--surface2))`", "var(--cell0))`")
E = between("const GLYPH", "const fmtMY")
CH = between("const fmtMY", "function initChart()")
CH = CH.replace('const out = $("#chartOut"), inp = chartInput();', 'const out = $("#kundliOut"), inp = birthInput();')
CH = "\n".join('  if (!inp) { renderKundliEmpty(out); return; }' if l.startswith("  if (!inp.dob") else l for l in CH.split("\n"))
CH = CH.replace('out.innerHTML = `<div class="chart-top">', 'out.innerHTML = kundliHead(inp) + `<div class="chart-top">')
TOOLS = between("const JYOTIPATH_PROMPT", "function sessionData()")
ui = "\n".join([A, C, D, E, TOOLS, (r / "ui.main.js").read_text().replace("/*__RENDER_CHART__*/", CH)])
tpl = (r / "template.html").read_text()
v1 = (r / "v1.template.html").read_text()
tpl = tpl.replace("/*__V1CSS__*/", v1[v1.index("/* controls */"):v1.index("/* ---- Ask ---- */")])
tpl = tpl.replace("<script>\n/*__ART__*/", '<script>window.MUHURTA_API = "/api/chat";</script>\n<script>\n/*__ART__*/', 1)
for k, f in [("ART", "art.js"), ("COSMOS", "cosmos.js"), ("ZODIAC", "zodiac.js"), ("ENGINE", "engine.js")]:
    tpl = tpl.replace(f"/*__{k}__*/", (r / f).read_text())
tpl = tpl.replace("/*__UI__*/", ui)
head = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
out = head + tpl.replace('<a class="skip"', '</head>\n<body>\n<a class="skip"', 1) + "\n</body>\n</html>\n"
(r.parent / "web").mkdir(exist_ok=True); (r.parent / "web/index.html").write_text(out)
print("built web/index.html", len(out) // 1024, "KB")
