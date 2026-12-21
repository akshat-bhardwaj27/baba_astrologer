/* Art: procedural textures and SVG ornaments for Baba Astrologer. No external image files. */
const Art = (() => {
  const TAU = Math.PI * 2;
  const rng = seed => { let s = (seed >>> 0) || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
  const FONT_DEV = '"Tiro Devanagari Hindi","Noto Serif Devanagari","Noto Sans Devanagari",serif';
  const FONT_LAT = '"Marcellus","Cormorant Garamond",Georgia,serif';
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

  /* ---------- data used by both the 3D scenes and the page ---------- */
  const SIGNS = [
    { en: "Aries", sa: "Mesha", dev: "मेष", el: "Fire", mod: "Movable" }, { en: "Taurus", sa: "Vrishabha", dev: "वृषभ", el: "Earth", mod: "Fixed" },
    { en: "Gemini", sa: "Mithuna", dev: "मिथुन", el: "Air", mod: "Dual" }, { en: "Cancer", sa: "Karka", dev: "कर्क", el: "Water", mod: "Movable" },
    { en: "Leo", sa: "Simha", dev: "सिंह", el: "Fire", mod: "Fixed" }, { en: "Virgo", sa: "Kanya", dev: "कन्या", el: "Earth", mod: "Dual" },
    { en: "Libra", sa: "Tula", dev: "तुला", el: "Air", mod: "Movable" }, { en: "Scorpio", sa: "Vrishchika", dev: "वृश्चिक", el: "Water", mod: "Fixed" },
    { en: "Sagittarius", sa: "Dhanu", dev: "धनु", el: "Fire", mod: "Dual" }, { en: "Capricorn", sa: "Makara", dev: "मकर", el: "Earth", mod: "Movable" },
    { en: "Aquarius", sa: "Kumbha", dev: "कुंभ", el: "Air", mod: "Fixed" }, { en: "Pisces", sa: "Meena", dev: "मीन", el: "Water", mod: "Dual" }
  ];
  const GRAHAS = [
    { key: "Sun", sa: "Surya", dev: "सूर्य", ab: "Su", sig: "Soul, vitality, authority" },
    { key: "Moon", sa: "Chandra", dev: "चन्द्र", ab: "Mo", sig: "Mind, feeling, the mother" },
    { key: "Mars", sa: "Mangala", dev: "मंगल", ab: "Ma", sig: "Energy, courage, action" },
    { key: "Mercury", sa: "Budha", dev: "बुध", ab: "Me", sig: "Intellect, speech, trade" },
    { key: "Jupiter", sa: "Guru", dev: "गुरु", ab: "Ju", sig: "Wisdom, growth, teachers" },
    { key: "Venus", sa: "Shukra", dev: "शुक्र", ab: "Ve", sig: "Love, art, comfort" },
    { key: "Saturn", sa: "Shani", dev: "शनि", ab: "Sa", sig: "Discipline, time, endurance" },
    { key: "Rahu", sa: "Rahu", dev: "राहु", ab: "Ra", sig: "Ambition, the unconventional" },
    { key: "Ketu", sa: "Ketu", dev: "केतु", ab: "Ke", sig: "Detachment, insight" }
  ];

  /* ---------- noise ---------- */
  function noise3(seed) {
    const r = rng(seed), a = Array.from({ length: 256 }, (_, i) => i), p = new Uint8Array(512), val = new Float32Array(256);
    for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; }
    for (let i = 0; i < 512; i++) p[i] = a[i & 255];
    for (let i = 0; i < 256; i++) val[i] = r();
    return (x, y, z) => {
      const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
      let xf = x - xi, yf = y - yi, zf = z - zi;
      xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf); zf = zf * zf * (3 - 2 * zf);
      const X = xi & 255, Y = yi & 255, Z = zi & 255;
      const h = (i, j, k) => val[p[p[p[X + i] + Y + j] + Z + k]];
      const l = (a, b, t) => a + (b - a) * t;
      return l(l(l(h(0, 0, 0), h(1, 0, 0), xf), l(h(0, 1, 0), h(1, 1, 0), xf), yf), l(l(h(0, 0, 1), h(1, 0, 1), xf), l(h(0, 1, 1), h(1, 1, 1), xf), yf), zf);
    };
  }
  function fbm(n, x, y, z, oct) { let a = .5, s = 0, f = 1, t = 0; for (let i = 0; i < oct; i++) { s += a * n(x * f, y * f, z * f); t += a; a *= .5; f *= 2.03; } return s / t; }
  function ramp(stops) {
    const s = stops.map(([t, h]) => [t, parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
    return (t, o) => {
      t = t < 0 ? 0 : t > 1 ? 1 : t; let i = 0; while (i < s.length - 2 && t > s[i + 1][0]) i++;
      const a = s[i], b = s[i + 1], u = (t - a[0]) / ((b[0] - a[0]) || 1);
      o[0] = a[1] + (b[1] - a[1]) * u; o[1] = a[2] + (b[2] - a[2]) * u; o[2] = a[3] + (b[3] - a[3]) * u;
    };
  }
  function sphereTex(w, h, fn) {
    const c = cv(w, h), g = c.getContext("2d"), im = g.createImageData(w, h), d = im.data, o = [0, 0, 0];
    for (let y = 0; y < h; y++) {
      const lat = (.5 - (y + .5) / h) * Math.PI, cl = Math.cos(lat), sl = Math.sin(lat);
      for (let x = 0; x < w; x++) {
        const lon = ((x + .5) / w) * TAU; fn(cl * Math.cos(lon), sl, cl * Math.sin(lon), o);
        const i = (y * w + x) * 4; d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0); return c;
  }

  /* Stylised, procedurally generated surfaces. They are artwork, not photographs of the bodies. */
  const PLANETS = {
    Sun: { kind: "star", seed: 3, stops: [[0, "#b8360a"], [.4, "#ee8a1c"], [.75, "#ffc83a"], [1, "#fff0b0"]] },
    Moon: { kind: "rock", seed: 11, sc: 3.2, ridge: .5, stops: [[0, "#44444c"], [.5, "#a09fa6"], [1, "#e9e6dd"]] },
    Mars: { kind: "rock", seed: 5, sc: 2.4, ridge: .7, caps: 1, stops: [[0, "#44190f"], [.45, "#a1422a"], [.75, "#d27a43"], [1, "#eab583"]] },
    Mercury: { kind: "rock", seed: 17, sc: 3.6, ridge: .6, stops: [[0, "#34322e"], [.5, "#7a746a"], [1, "#c6bda9"]] },
    Jupiter: { kind: "gas", seed: 23, bands: 7, warp: .9, stops: [[0, "#6f3f2a"], [.3, "#d0a073"], [.55, "#f1e1c4"], [.8, "#b97b55"], [1, "#6a3b27"]] },
    Venus: { kind: "haze", seed: 29, stops: [[0, "#b08543"], [.5, "#e9d199"], [1, "#fbf1d2"]] },
    Saturn: { kind: "gas", seed: 7, bands: 9, warp: .45, stops: [[0, "#836440"], [.3, "#c9a76d"], [.55, "#e8d19f"], [.8, "#b38b54"], [1, "#765835"]] },
    Rahu: { kind: "smoke", seed: 41, stops: [[0, "#0b0820"], [.5, "#3a2f6b"], [1, "#8c78d6"]] },
    Ketu: { kind: "smoke", seed: 43, stops: [[0, "#130b13"], [.5, "#5a2f40"], [1, "#c88f6b"]] }
  };
  const planetCache = {};
  function planetCanvas(name, w = 512, h = 256) {
    const key = name + w; if (planetCache[key]) return planetCache[key];
    const P = PLANETS[name], N = noise3(P.seed * 977 + 13), N2 = noise3(P.seed * 31 + 5), col = ramp(P.stops);
    const c = sphereTex(w, h, (x, y, z, o) => {
      let t;
      if (P.kind === "gas") { const wp = fbm(N2, x * 2, y * 1.6, z * 2, 4) - .5; t = .5 + .5 * Math.sin((y * P.bands + wp * P.warp * 5) * Math.PI); t = t * .78 + fbm(N, x * 4, y * 18, z * 4, 4) * .22; }
      else if (P.kind === "rock") { const a = fbm(N, x * P.sc, y * P.sc, z * P.sc, 6), r = 1 - Math.abs(2 * fbm(N2, x * P.sc * 1.7, y * P.sc * 1.7, z * P.sc * 1.7, 4) - 1); t = (a * .75 + r * .25 * P.ridge - .25) * 1.55; }
      else if (P.kind === "haze") { const wp = fbm(N2, x * 1.5, y * 1.5, z * 1.5, 3); t = (fbm(N, x * 2 + wp * 2, y * 3 + wp * 2, z * 2 + wp * 2, 5) - .2) * 1.5; }
      else if (P.kind === "star") { t = fbm(N, x * 6, y * 6, z * 6, 5) * 1.25 - .05; }
      else { const wp = fbm(N2, x * 2, y * 2, z * 2, 3); t = fbm(N, x * 2.5 + wp * 3, y * 2.5, z * 2.5 + wp * 3, 5) * 1.3 - .1; }
      col(t, o);
      if (P.caps) { const k = Math.min(1, Math.max(0, (Math.abs(y) - .87) / .08)); if (k > 0) { o[0] += (240 - o[0]) * k; o[1] += (238 - o[1]) * k; o[2] += (236 - o[2]) * k; } }
    });
    return (planetCache[key] = c);
  }
  const planetUrl = (name, w = 256) => planetCanvas(name, w, w / 2).toDataURL("image/jpeg", .82);

  function ringCanvas() {
    const w = 512, c = cv(w, 4), g = c.getContext("2d"), im = g.createImageData(w, 4), d = im.data, N = noise3(77), col = ramp([[0, "#9a8058"], [.5, "#e6d2a0"], [1, "#c8ab72"]]), o = [0, 0, 0];
    for (let x = 0; x < w; x++) {
      const r = x / w, n = fbm(N, r * 40, 0, 1.3, 4);
      let a = .35 + .65 * n; if (r < .18) a *= .22 + r; if (r > .6 && r < .68) a *= .05; if (r > .9) a *= (1 - r) * 10; if (r > .38 && r < .42) a *= .5;
      col(n, o);
      for (let y = 0; y < 4; y++) { const i = (y * w + x) * 4; d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = Math.min(255, a * 255 * .85); }
    }
    g.putImageData(im, 0, 0); return c;
  }
  function nebulaCanvas(rgb, seed, size = 256) {
    const c = cv(size, size), g = c.getContext("2d"), im = g.createImageData(size, size), d = im.data, N = noise3(seed);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = x / size * 2 - 1, v = y / size * 2 - 1, r = Math.sqrt(u * u + v * v), f = Math.max(0, 1 - r), fall = f * f * (3 - 2 * f);
      const n = fbm(N, x / size * 3.2, y / size * 3.2, seed * .1, 5), a = Math.pow(Math.max(0, n * 1.25 - .2), 2) * fall * 1.7;
      const i = (y * size + x) * 4; d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = Math.min(255, a * 255);
    }
    g.putImageData(im, 0, 0); return c;
  }
  function glowCanvas(rgb = [255, 236, 190], size = 128) {
    const c = cv(size, size), g = c.getContext("2d"), r = size / 2, gr = g.createRadialGradient(r, r, 0, r, r, r), s = rgb.join(",");
    gr.addColorStop(0, `rgba(${s},1)`); gr.addColorStop(.25, `rgba(${s},.45)`); gr.addColorStop(.6, `rgba(${s},.1)`); gr.addColorStop(1, `rgba(${s},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, size, size); return c;
  }
  function rayCanvas() {
    const w = 64, h = 256, c = cv(w, h), g = c.getContext("2d"), im = g.createImageData(w, h), d = im.data, N = noise3(91);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = (x / w - .5) / .2, a = Math.exp(-u * u) * Math.pow(1 - y / h, 1.4) * (.55 + .45 * N(x * .25, 0, 2.1));
      const i = (y * w + x) * 4; d[i] = 255; d[i + 1] = 226; d[i + 2] = 160; d[i + 3] = Math.min(255, a * 255);
    }
    g.putImageData(im, 0, 0); return c;
  }
  function streakCanvas() {
    const c = cv(128, 8), g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 128, 0);
    gr.addColorStop(0, "rgba(255,244,214,0)"); gr.addColorStop(.7, "rgba(255,240,200,.55)"); gr.addColorStop(1, "rgba(255,255,255,1)");
    g.fillStyle = gr; g.fillRect(0, 2, 128, 4); return c;
  }
  function glyphCanvas(text, opt = {}) {
    const px = opt.px || 72, font = opt.font || FONT_DEV, g0 = cv(8, 8).getContext("2d");
    g0.font = `${px}px ${font}`; const w = Math.ceil(g0.measureText(text).width) + px, h = Math.ceil(px * 1.8);
    const c = cv(w, h), g = c.getContext("2d"); g.font = `${px}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle";
    g.shadowColor = opt.glow || "rgba(240,217,162,.9)"; g.shadowBlur = px * .28; g.fillStyle = opt.color || "#F0D9A2"; g.fillText(text, w / 2, h / 2 + px * .04);
    return c;
  }
  function signCanvas(i) {
    const S = SIGNS[i], c = cv(256, 256), g = c.getContext("2d");
    g.translate(128, 128);
    const bg = g.createRadialGradient(0, 0, 10, 0, 0, 120); bg.addColorStop(0, "rgba(34,30,78,.92)"); bg.addColorStop(1, "rgba(10,13,38,.9)");
    g.fillStyle = bg; g.beginPath(); g.arc(0, 0, 118, 0, TAU); g.fill();
    g.strokeStyle = "#D4AF67"; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 118, 0, TAU); g.stroke();
    g.lineWidth = 1.4; g.strokeStyle = "rgba(240,217,162,.7)"; g.beginPath(); g.arc(0, 0, 106, 0, TAU); g.stroke();
    g.lineWidth = 2; g.strokeStyle = "rgba(212,175,103,.7)";
    for (let k = 0; k < 36; k++) { const a = k / 36 * TAU, r1 = 106, r2 = k % 3 === 0 ? 96 : 100; g.beginPath(); g.moveTo(r1 * Math.cos(a), r1 * Math.sin(a)); g.lineTo(r2 * Math.cos(a), r2 * Math.sin(a)); g.stroke(); }
    let fs = 60; g.font = `${fs}px ${FONT_DEV}`; while (g.measureText(S.dev).width > 150 && fs > 28) { fs -= 3; g.font = `${fs}px ${FONT_DEV}`; }
    g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "rgba(240,217,162,.8)"; g.shadowBlur = 10; g.fillStyle = "#F0D9A2"; g.fillText(S.dev, 0, -10);
    g.shadowBlur = 0; g.font = `22px ${FONT_LAT}`; g.fillStyle = "rgba(245,235,213,.85)"; g.fillText(S.sa, 0, 46);
    g.fillStyle = "rgba(212,175,103,.9)"; g.beginPath(); g.moveTo(0, 66); g.lineTo(6, 74); g.lineTo(0, 82); g.lineTo(-6, 74); g.closePath(); g.fill();
    return c;
  }
  function mandalaCanvas(size = 1024) {
    const c = cv(size, size), g = c.getContext("2d"), R = size / 2 * .96;
    g.translate(size / 2, size / 2); g.strokeStyle = "#D4AF67"; g.lineJoin = "round"; g.lineCap = "round";
    const circ = (r, w, al) => { g.globalAlpha = al; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r * R, 0, TAU); g.stroke(); };
    g.shadowColor = "rgba(240,217,162,.75)"; g.shadowBlur = size * .006;
    circ(1, size * .004, .9); circ(.93, size * .0018, .55); circ(.86, size * .003, .8); circ(.62, size * .003, .75); circ(.37, size * .003, .7); circ(.17, size * .003, .8);
    for (let k = 0; k < 108; k++) { const a = k / 108 * TAU, long = k % 4 === 0, r1 = .93, r2 = long ? .89 : .91; g.globalAlpha = long ? .85 : .45; g.lineWidth = size * .0016; g.beginPath(); g.moveTo(r1 * R * Math.cos(a), r1 * R * Math.sin(a)); g.lineTo(r2 * R * Math.cos(a), r2 * R * Math.sin(a)); g.stroke(); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.globalAlpha = .9; g.lineWidth = size * .003; g.beginPath(); g.moveTo(.86 * R * Math.cos(a), .86 * R * Math.sin(a)); g.lineTo(R * Math.cos(a), R * Math.sin(a)); g.stroke(); }
    const petal = (a, r1, r2, wd) => { const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca; g.beginPath(); g.moveTo(r1 * R * ca, r1 * R * sa); g.quadraticCurveTo(((r1 + r2) / 2) * R * ca + px * wd * R, ((r1 + r2) / 2) * R * sa + py * wd * R, r2 * R * ca, r2 * R * sa); g.quadraticCurveTo(((r1 + r2) / 2) * R * ca - px * wd * R, ((r1 + r2) / 2) * R * sa - py * wd * R, r1 * R * ca, r1 * R * sa); g.stroke(); };
    g.lineWidth = size * .0025; g.globalAlpha = .8;
    for (let k = 0; k < 16; k++) petal(k / 16 * TAU, .38, .61, .085);
    g.globalAlpha = .75; for (let k = 0; k < 8; k++) petal(k / 8 * TAU + TAU / 16, .18, .36, .07);
    const tri = (r, rot, up) => { g.beginPath(); for (let k = 0; k < 3; k++) { const a = rot + (up ? -Math.PI / 2 : Math.PI / 2) + k / 3 * TAU; const x = r * R * Math.cos(a), y = r * R * Math.sin(a); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.stroke(); };
    g.lineWidth = size * .002; g.globalAlpha = .8;
    for (let k = 0; k < 4; k++) tri(.33 - k * .06, 0, true);
    for (let k = 0; k < 4; k++) tri(.31 - k * .056, 0, false);
    g.globalAlpha = 1; g.fillStyle = "#F0D9A2"; g.beginPath(); g.arc(0, 0, size * .009, 0, TAU); g.fill();
    return c;
  }

  /* ---------- SVG ornaments ---------- */
  function mandalaSvg(cls = "") {
    const p = (a, r1, r2, w) => { const ca = Math.cos(a), sa = Math.sin(a), mx = (r1 + r2) / 2; const f = v => v.toFixed(2); return `M${f(r1 * ca)} ${f(r1 * sa)}Q${f(mx * ca - sa * w)} ${f(mx * sa + ca * w)} ${f(r2 * ca)} ${f(r2 * sa)}Q${f(mx * ca + sa * w)} ${f(mx * sa - ca * w)} ${f(r1 * ca)} ${f(r1 * sa)}Z`; };
    let outer = `<circle r="96"/><circle r="90" opacity=".5"/><circle r="84"/>`, t = "", pet1 = "", pet2 = "", tris = "";
    for (let k = 0; k < 108; k++) { const a = k / 108 * TAU, l = k % 4 === 0, r1 = 90, r2 = l ? 86 : 88; t += `M${(r1 * Math.cos(a)).toFixed(1)} ${(r1 * Math.sin(a)).toFixed(1)}L${(r2 * Math.cos(a)).toFixed(1)} ${(r2 * Math.sin(a)).toFixed(1)}`; }
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; t += `M${(84 * Math.cos(a)).toFixed(1)} ${(84 * Math.sin(a)).toFixed(1)}L${(97 * Math.cos(a)).toFixed(1)} ${(97 * Math.sin(a)).toFixed(1)}`; }
    for (let k = 0; k < 16; k++) pet1 += p(k / 16 * TAU, 38, 60, 8.5);
    for (let k = 0; k < 8; k++) pet2 += p(k / 8 * TAU + TAU / 16, 18, 36, 7);
    for (let k = 0; k < 4; k++) for (const up of [1, 0]) { const r = (up ? 33 - k * 6 : 31 - k * 5.6); let d = ""; for (let j = 0; j < 3; j++) { const a = (up ? -Math.PI / 2 : Math.PI / 2) + j / 3 * TAU; d += (j ? "L" : "M") + (r * Math.cos(a)).toFixed(1) + " " + (r * Math.sin(a)).toFixed(1); } tris += d + "Z"; }
    return `<svg class="mandala ${cls}" viewBox="-100 -100 200 200" aria-hidden="true" focusable="false"><g class="mg" fill="none" stroke="currentColor" stroke-width=".7" stroke-linejoin="round">
      <g class="m-a"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="140s" repeatCount="indefinite"/>${outer}<path d="${t}" stroke-width=".5"/></g><g class="m-b"><animateTransform attributeName="transform" type="rotate" from="360" to="0" dur="90s" repeatCount="indefinite"/><circle r="62"/><circle r="37"/><path d="${pet1}"/></g><g class="m-c"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="60s" repeatCount="indefinite"/><circle r="17"/><path d="${pet2}"/><path d="${tris}" stroke-width=".6"/></g></g><circle r="1.8" fill="currentColor"/></svg>`;
  }
  function templeSvg() {
    const B = 300, ink = "#04061a", rim = "rgba(212,175,103,.5)";
    const shikhara = (cx, w, h) => {
      const hw = t => (w / 2) * Math.pow(Math.cos(t * Math.PI / 2), .78), top = .86, pts = [];
      for (let i = 0; i <= 28; i++) { const t = i / 28 * top; pts.push([hw(t), B - h * t]); }
      const L = pts.map(([x, y]) => `${(cx - x).toFixed(1)} ${y.toFixed(1)}`), Rr = pts.slice().reverse().map(([x, y]) => `${(cx + x).toFixed(1)} ${y.toFixed(1)}`);
      const ty = B - h * top;
      let s = `<path d="M${L.join("L")}L${Rr.join("L")}Z" fill="${ink}" stroke="${rim}" stroke-width="1.4"/>`;
      let ribs = ""; for (let j = 1; j < 11; j++) { const t = j / 12 * top, x = hw(t), y = B - h * t; ribs += `M${(cx - x).toFixed(1)} ${y.toFixed(1)}Q${cx} ${(y + 5).toFixed(1)} ${(cx + x).toFixed(1)} ${y.toFixed(1)}`; }
      for (const f of [-.5, 0, .5]) { let d = ""; for (let i = 0; i <= 14; i++) { const t = i / 14 * (top - .03); d += (i ? "L" : "M") + (cx + f * hw(t)).toFixed(1) + " " + (B - h * t).toFixed(1); } ribs += d; }
      s += `<path d="${ribs}" fill="none" stroke="rgba(212,175,103,.22)" stroke-width="1"/>`;
      s += `<ellipse cx="${cx}" cy="${ty - h * .01}" rx="${w * .12}" ry="${h * .03}" fill="${ink}" stroke="${rim}" stroke-width="1.2"/>`;
      s += `<ellipse cx="${cx}" cy="${ty - h * .06}" rx="${w * .045}" ry="${h * .035}" fill="${ink}" stroke="${rim}" stroke-width="1.2"/>`;
      s += `<path d="M${cx - w * .02} ${ty - h * .09}L${cx} ${B - h}L${cx + w * .02} ${ty - h * .09}Z" fill="${ink}" stroke="${rim}" stroke-width="1"/>`;
      s += `<rect x="${cx - w * .56}" y="${B - h * .06}" width="${w * 1.12}" height="${h * .06}" fill="${ink}" stroke="${rim}" stroke-width="1.2"/>`;
      return s;
    };
    const gopuram = (cx, w, h, tiers) => {
      let s = ""; const th = h / (tiers + 1.4);
      for (let i = 0; i < tiers; i++) { const w0 = w * (1 - i * .78 / tiers), w1 = w * (1 - (i + 1) * .78 / tiers), y0 = B - i * th, y1 = y0 - th * .94; s += `<path d="M${cx - w0 / 2} ${y0}L${cx - w1 / 2} ${y1}L${cx + w1 / 2} ${y1}L${cx + w0 / 2} ${y0}Z" fill="${ink}" stroke="${rim}" stroke-width="1.2"/>`; for (let k = -2; k <= 2; k++) s += `<rect x="${cx + k * w0 * .16 - 2}" y="${y1 + th * .28}" width="4" height="${th * .4}" fill="rgba(212,175,103,.22)"/>`; }
      const wt = w * (1 - tiers * .78 / tiers), yt = B - tiers * th;
      s += `<path d="M${cx - wt / 2 - 4} ${yt}Q${cx} ${yt - th * 1.5} ${cx + wt / 2 + 4} ${yt}Z" fill="${ink}" stroke="${rim}" stroke-width="1.2"/>`;
      for (const k of [-1, 0, 1]) s += `<path d="M${cx + k * wt * .3} ${yt - th * (k ? .55 : 1.02)}l-3 -9h6z" fill="${rim}"/>`;
      return s + `<rect x="${cx - w * .55}" y="${B - 8}" width="${w * 1.1}" height="8" fill="${ink}" stroke="${rim}" stroke-width="1"/>`;
    };
    const chhatri = (cx, w) => {
      let s = `<rect x="${cx - w / 2 - 4}" y="${B - 14}" width="${w + 8}" height="14" fill="${ink}" stroke="${rim}" stroke-width="1"/>`;
      for (const k of [-.5, -.17, .17, .5]) s += `<rect x="${cx + k * w - 2.5}" y="${B - 70}" width="5" height="56" fill="${ink}" stroke="${rim}" stroke-width=".8"/>`;
      s += `<rect x="${cx - w / 2}" y="${B - 76}" width="${w}" height="7" fill="${ink}" stroke="${rim}" stroke-width="1"/>`;
      s += `<path d="M${cx - w * .42} ${B - 76}Q${cx - w * .42} ${B - 118} ${cx} ${B - 122}Q${cx + w * .42} ${B - 118} ${cx + w * .42} ${B - 76}Z" fill="${ink}" stroke="${rim}" stroke-width="1.2"/>`;
      return s + `<path d="M${cx} ${B - 122}v-12" stroke="${rim}" stroke-width="1.6"/><circle cx="${cx}" cy="${B - 136}" r="3" fill="${rim}"/>`;
    };
    const mandapa = (x0, x1) => {
      let s = `<rect x="${x0}" y="${B - 10}" width="${x1 - x0}" height="10" fill="${ink}" stroke="${rim}" stroke-width="1"/><rect x="${x0}" y="${B - 96}" width="${x1 - x0}" height="9" fill="${ink}" stroke="${rim}" stroke-width="1"/>`;
      for (let x = x0 + 14; x < x1 - 8; x += 34) s += `<rect x="${x - 4}" y="${B - 88}" width="8" height="78" fill="${ink}" stroke="${rim}" stroke-width=".8"/><rect x="${x - 7}" y="${B - 91}" width="14" height="5" fill="${ink}" stroke="${rim}" stroke-width=".8"/><path d="M${x - 3} ${B - 70}h6M${x - 3} ${B - 50}h6M${x - 3} ${B - 30}h6" stroke="rgba(212,175,103,.35)"/>`;
      return s;
    };
    const stambha = cx => `<rect x="${cx - 5}" y="${B - 150}" width="10" height="150" fill="${ink}" stroke="${rim}" stroke-width="1"/><rect x="${cx - 9}" y="${B - 156}" width="18" height="8" fill="${ink}" stroke="${rim}" stroke-width="1"/><path d="M${cx} ${B - 156}v-16M${cx - 7} ${B - 150}l7 -22l7 22" stroke="${rim}" fill="none" stroke-width="1.2"/>`;
    return `<svg class="temple" viewBox="0 0 1600 ${B}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${mandapa(0, 330)}${gopuram(450, 210, 235, 7)}${chhatri(650, 70)}${shikhara(880, 250, 285)}${chhatri(1085, 64)}${shikhara(1210, 150, 190)}${stambha(1330)}${mandapa(1380, 1600)}<rect x="0" y="${B - 4}" width="1600" height="4" fill="${ink}"/></svg>`;
  }
  function pillarSvg() {
    const rim = "rgba(212,175,103,.55)", soft = "rgba(212,175,103,.2)";
    let s = `<svg class="pillar" viewBox="0 0 60 420" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><g fill="rgba(4,6,26,.7)" stroke="${rim}" stroke-width="1.2">`;
    s += `<rect x="4" y="400" width="52" height="16"/><rect x="9" y="386" width="42" height="14"/><rect x="16" y="120" width="28" height="266"/>`;
    for (let y = 150; y < 380; y += 46) s += `<rect x="13" y="${y}" width="34" height="8"/>`;
    s += `<path d="M2 100 L58 100 L50 120 L10 120Z"/><path d="M6 78 L54 78 L58 100 L2 100Z"/><rect x="0" y="62" width="60" height="16"/></g><g fill="none" stroke="${soft}" stroke-width="1">`;
    for (let y = 130; y < 380; y += 46) s += `<path d="M22 ${y + 12}q8 -10 16 0q-8 10 -16 0z"/>`;
    return s + `</g></svg>`;
  }

  async function fontsReady() {
    try { if (!document.fonts || !document.fonts.load) return; await Promise.race([Promise.all([document.fonts.load('48px "Tiro Devanagari Hindi"', "मेषवृश"), document.fonts.load("24px Marcellus", "Aa")]), new Promise(r => setTimeout(r, 1800))]); } catch (e) { }
  }
  return { SIGNS, GRAHAS, PLANETS, rng, noise3, fbm, planetCanvas, planetUrl, ringCanvas, nebulaCanvas, glowCanvas, rayCanvas, streakCanvas, glyphCanvas, signCanvas, mandalaCanvas, mandalaSvg, templeSvg, pillarSvg, fontsReady };
})();
if (typeof module !== "undefined") module.exports = Art;
