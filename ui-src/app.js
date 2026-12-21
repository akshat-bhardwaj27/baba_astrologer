/* Muhurta app: UI logic. Depends on engine.js globals. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const DAY_ABBR = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON_ABBR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtDate = d => { const [y, m, dd] = d.split("-").map(Number); return `${DAY_ABBR[weekdayOf(d)]} ${dd} ${MON_ABBR[m - 1]}`; };
const fmtDateY = d => fmtDate(d) + " " + d.slice(0, 4);
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } } };

const PLACES = [
  { id: "jaipur", name: "Jaipur", region: "Rajasthan", lat: 26.9124, lon: 75.7873, tz: 5.5 },
  { id: "delhi", name: "Delhi", region: "NCT", lat: 28.6139, lon: 77.2090, tz: 5.5 },
  { id: "mumbai", name: "Mumbai", region: "Maharashtra", lat: 19.0760, lon: 72.8777, tz: 5.5 },
  { id: "kolkata", name: "Kolkata", region: "West Bengal", lat: 22.5726, lon: 88.3639, tz: 5.5 },
  { id: "jamshedpur", name: "Jamshedpur", region: "Jharkhand", lat: 22.8046, lon: 86.2029, tz: 5.5 },
  { id: "chennai", name: "Chennai", region: "Tamil Nadu", lat: 13.0827, lon: 80.2707, tz: 5.5 },
  { id: "bengaluru", name: "Bengaluru", region: "Karnataka", lat: 12.9716, lon: 77.5946, tz: 5.5 },
  { id: "hyderabad", name: "Hyderabad", region: "Telangana", lat: 17.3850, lon: 78.4867, tz: 5.5 },
  { id: "pune", name: "Pune", region: "Maharashtra", lat: 18.5204, lon: 73.8567, tz: 5.5 },
  { id: "ahmedabad", name: "Ahmedabad", region: "Gujarat", lat: 23.0225, lon: 72.5714, tz: 5.5 },
  { id: "varanasi", name: "Varanasi", region: "Uttar Pradesh", lat: 25.3176, lon: 82.9739, tz: 5.5 },
  { id: "ujjain", name: "Ujjain", region: "Madhya Pradesh", lat: 23.1765, lon: 75.7885, tz: 5.5 },
  { id: "kathmandu", name: "Kathmandu", region: "Nepal", lat: 27.7172, lon: 85.3240, tz: 5.75 },
  { id: "dubai", name: "Dubai", region: "UAE", lat: 25.2048, lon: 55.2708, tz: 4 },
  { id: "singapore", name: "Singapore", region: "", lat: 1.3521, lon: 103.8198, tz: 8 }
];
const placeLabel = p => p.name + (p.region ? ", " + p.region : "");
const nowAt = place => {
  const d = new Date(Date.now() + place.tz * 3600000);
  return { date: d.toISOString().slice(0, 10), time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` };
};

/* ---------- muhurta purposes (editable starting rules) ---------- */
const GOOD_TITHI = ["Dwitiya", "Tritiya", "Panchami", "Saptami", "Dashami", "Ekadashi", "Trayodashi"];
const BAD_TITHI = ["Chaturthi", "Navami", "Chaturdashi", "Amavasya"];
const BAD_NAK = ["Bharani", "Krittika", "Ardra", "Ashlesha", "Magha", "Jyeshtha", "Mula"];
const rule = (preferred, avoided, weight) => ({ preferred, avoided, weight });
const PURPOSES = {
  griha: { label: "Griha pravesh", sub: "Housewarming", rules: {
    vaara: rule(["Monday", "Wednesday", "Thursday", "Friday"], ["Tuesday", "Saturday"], 8),
    tithi: rule(GOOD_TITHI, BAD_TITHI, 10),
    nakshatra: rule(["Rohini", "Mrigashira", "Uttara Phalguni", "Uttara Ashadha", "Uttara Bhadrapada", "Anuradha", "Revati"], BAD_NAK, 15),
    yoga: rule([], BAD_YOGAS, 10), karana: rule([], ["Vishti"], 10) } },
  vehicle: { label: "New vehicle", sub: "Buying or first drive", rules: {
    vaara: rule(["Monday", "Wednesday", "Thursday", "Friday"], ["Tuesday", "Saturday"], 8),
    tithi: rule(GOOD_TITHI, BAD_TITHI, 10),
    nakshatra: rule(["Ashwini", "Rohini", "Punarvasu", "Pushya", "Hasta", "Anuradha", "Shravana", "Dhanishtha", "Revati"], ["Bharani", "Krittika", "Ardra", "Ashlesha", "Magha", "Mula"], 15),
    yoga: rule([], BAD_YOGAS, 10), karana: rule([], ["Vishti"], 10) } },
  business: { label: "Start a business", sub: "Launch, opening, new job", rules: {
    vaara: rule(["Monday", "Wednesday", "Thursday", "Friday"], ["Tuesday", "Saturday"], 8),
    tithi: rule(["Dwitiya", "Tritiya", "Panchami", "Saptami", "Dashami", "Ekadashi", "Trayodashi", "Purnima"], BAD_TITHI, 10),
    nakshatra: rule(["Ashwini", "Rohini", "Mrigashira", "Pushya", "Uttara Phalguni", "Hasta", "Chitra", "Anuradha", "Shravana", "Revati"], BAD_NAK, 15),
    yoga: rule(["Siddhi", "Shobhana", "Priti", "Saubhagya"], BAD_YOGAS, 10), karana: rule([], ["Vishti"], 10) } },
  travel: { label: "Travel", sub: "Begin a journey", rules: {
    vaara: rule(["Monday", "Wednesday", "Thursday", "Friday"], ["Tuesday", "Saturday"], 8),
    tithi: rule(["Dwitiya", "Tritiya", "Panchami", "Saptami", "Dashami", "Trayodashi"], ["Chaturthi", "Ashtami", "Navami", "Amavasya"], 8),
    nakshatra: rule(["Ashwini", "Mrigashira", "Punarvasu", "Pushya", "Hasta", "Anuradha", "Shravana", "Dhanishtha", "Revati"], ["Bharani", "Krittika", "Ardra", "Ashlesha", "Magha", "Purva Phalguni", "Mula"], 15),
    yoga: rule([], BAD_YOGAS, 10), karana: rule([], ["Vishti"], 10) } },
  study: { label: "Exams and study", sub: "Begin a course, sit an exam", rules: {
    vaara: rule(["Wednesday", "Thursday", "Friday"], ["Tuesday", "Saturday"], 8),
    tithi: rule(["Panchami", "Dashami", "Ekadashi", "Trayodashi", "Dwitiya", "Tritiya"], BAD_TITHI, 8),
    nakshatra: rule(["Ashwini", "Mrigashira", "Pushya", "Hasta", "Chitra", "Swati", "Anuradha", "Shravana"], BAD_NAK, 15),
    yoga: rule(["Siddhi", "Shobhana", "Siddha", "Sadhya"], BAD_YOGAS, 10), karana: rule([], ["Vishti"], 10) } },
  custom: { label: "Custom", sub: "Start from nothing", rules: {
    vaara: rule([], [], 10), tithi: rule([], [], 10), nakshatra: rule([], [], 10), yoga: rule([], [], 10), karana: rule([], [], 10) } }
};
const CATS = [
  { k: "vaara", label: "Weekday", sa: "वार", values: VAARA_NAMES },
  { k: "tithi", label: "Tithi", sa: "तिथि", values: ALL_TITHIS },
  { k: "nakshatra", label: "Nakshatra", sa: "नक्षत्र", values: NAKSHATRA_NAMES },
  { k: "yoga", label: "Yoga", sa: "योग", values: YOGA_NAMES },
  { k: "karana", label: "Karana", sa: "करण", values: ALL_KARANAS }
];
const cloneRules = r => JSON.parse(JSON.stringify(r));

/* ---------- state ---------- */
const start = nowAt(PLACES[0]);
const state = {
  place: PLACES[0],
  today: { date: start.date, time: start.time },
  find: { purpose: "griha", rules: cloneRules(PURPOSES.griha.rules), from: start.date, to: addDays(start.date, 6), tFrom: "07:00", tTo: "19:00", interval: 30, avoidRahu: true, favourAbhijit: true, selected: null, more: false, result: null },
  chart: { kind: "D1", style: "south", openMd: null },
  chat: { turns: [], busy: false, ctl: null, sample: undefined }
};

/* ---------- routing, theme, header ---------- */
const TABS = ["today", "find", "chart", "ask"];
function route() {
  let h = (location.hash || "#today").slice(1);
  if (!TABS.includes(h)) h = "today";
  TABS.forEach(t => { $("#view-" + t).hidden = t !== h; });
  $$(".tabs a").forEach(a => { if (a.dataset.tab === h) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  if (h === "find" && !state.find.result) runFind();
  if (h === "chart") renderChart();
  if (h === "ask") initChat();
  window.scrollTo(0, 0);
}
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 1800);
}
function initChrome() {
  const sel = $("#placeSel");
  sel.innerHTML = PLACES.map(p => `<option value="${p.id}">${esc(placeLabel(p))}</option>`).join("");
  sel.addEventListener("change", () => {
    state.place = PLACES.find(p => p.id === sel.value);
    state.find.result = null;
    renderToday();
    if (!$("#view-find").hidden) runFind();
  });
  $("#themeBtn").addEventListener("click", () => {
    const cur = document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next; store.set("muhurta-theme", next);
  });
  const saved = store.get("muhurta-theme"); if (saved === "dark" || saved === "light") document.documentElement.dataset.theme = saved;
  addEventListener("hashchange", route);
}

/* ---------- TODAY ---------- */
function moonSvg(elong, size = 92) {
  const r = size / 2 - 3, c = size / 2, e = elong;
  const waxing = e < 180, cosE = Math.cos(e * D2R), crescent = cosE > 0, rx = Math.abs(cosE) * r;
  const outer = waxing ? 1 : 0;
  const term = waxing ? (crescent ? 0 : 1) : (crescent ? 1 : 0);
  const lit = `M${c} ${c - r} A${r} ${r} 0 0 ${outer} ${c} ${c + r} A${rx.toFixed(2)} ${r} 0 0 ${term} ${c} ${c - r}Z`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Moon phase"><circle cx="${c}" cy="${c}" r="${r}" fill="var(--surface2)" stroke="var(--line)"/><path d="${lit}" fill="var(--gold)"/><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--ink2)" stroke-opacity=".35"/></svg>`;
}
function dialSvg(p, compact) {
  const k = compact ? 1.75 : 1, kt = compact ? 1.25 : 1;
  const w = p.windows, cx = 320, cy = 262, R = 226, span = w.sunset - w.sunrise;
  const f = m => Math.max(0, Math.min(1, (m - w.sunrise) / span));
  const pt = (fr, r = R) => { const th = Math.PI * (1 - fr); return [cx + r * Math.cos(th), cy - r * Math.sin(th)]; };
  const arc = (a, b, r = R) => { const A = pt(a, r), B = pt(b, r); return `M${A[0].toFixed(1)} ${A[1].toFixed(1)}A${r} ${r} 0 0 1 ${B[0].toFixed(1)} ${B[1].toFixed(1)}`; };
  let s = `<svg class="dial" viewBox="0 0 640 ${compact ? 340 : 322}" role="img" aria-label="Day arc from sunrise ${fmtMin(w.sunrise)} to sunset ${fmtMin(w.sunset)}">`;
  s += `<path d="${arc(0, .5)}" fill="none" stroke="var(--surface2)" stroke-width="18"/><path d="${arc(.5, 1)}" fill="none" stroke="var(--surface2)" stroke-width="18"/>`;
  s += `<path d="${arc(f(w.abhijit.start), f(w.abhijit.end))}" fill="none" stroke="var(--gold)" stroke-width="18"/>`;
  s += `<path d="${arc(f(w.rahu.start), f(w.rahu.end))}" fill="none" stroke="var(--plum)" stroke-width="18"/>`;
  for (let h = Math.ceil(w.sunrise / 60); h <= Math.floor(w.sunset / 60); h++) {
    const fr = f(h * 60), a = pt(fr, R - 15), b = pt(fr, R - 23);
    s += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="var(--ink2)" stroke-opacity=".6"/>`;
    if (h % (compact ? 4 : 2) === 0) { const l = pt(fr, R - 40); s += `<text class="t-hr" style="font-size:${12 * k}px" x="${l[0].toFixed(1)}" y="${l[1].toFixed(1)}" text-anchor="middle" dominant-baseline="middle">${pad(h)}</text>`; }
  }
  s += `<line x1="${cx - R - 18}" y1="${cy + 10}" x2="${cx + R + 18}" y2="${cy + 10}" stroke="var(--line)" stroke-width="2"/>`;
  s += `<text class="t-sr" style="font-size:${12 * k}px" x="${cx - R}" y="${cy + 32}" text-anchor="middle">Sunrise <tspan x="${cx - R}" dy="${18 * k}" style="font-size:${15 * k}px">${fmtMin(w.sunrise)}</tspan></text>`;
  s += `<text class="t-sr" style="font-size:${12 * k}px" x="${cx + R}" y="${cy + 32}" text-anchor="middle">Sunset <tspan x="${cx + R}" dy="${18 * k}" style="font-size:${15 * k}px">${fmtMin(w.sunset)}</tspan></text>`;
  s += `<text class="t-time" style="font-size:${66 * kt}px" x="${cx}" y="${cy - 56 - (compact ? 14 : 0)}" text-anchor="middle">${p.time}</text>`;
  s += `<text class="t-day" style="font-size:${16 * k}px" x="${cx}" y="${cy - 22 - (compact ? 8 : 0)}" text-anchor="middle">${esc(p.vaara.name)}, ${fmtDateY(p.date).replace(/^\w+ /, "")}</text>`;
  const day = p.minute >= w.sunrise && p.minute <= w.sunset, [x, y] = pt(f(p.minute));
  if (day) s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="20" fill="var(--gold)" opacity=".28"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10" fill="var(--gold)" stroke="var(--surface)" stroke-width="3"/>`;
  else s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="var(--surface)" stroke="var(--ink2)" stroke-width="2" stroke-dasharray="3 3"/><text x="${cx}" y="${cy - 4}" text-anchor="middle" style="font-size:${13 * k}px" dy="${compact ? 14 : 0}">Outside daylight</text>`;
  return s + `</svg>`;
}
const untilText = (e, date) => !e ? "" : e.date === date ? `until ${e.time}` : `until ${DAY_ABBR[e.weekday]} ${e.time}`;
function renderToday() {
  const s = state.today, p = calcPanchang(s.date, s.time, state.place), ends = limbEnds(p), tone = limbTone(p), w = p.windows;
  $("#tDate").value = s.date; $("#tTime").value = s.time; $("#tSlider").value = Math.floor(p.minute / 5) * 5;
  // verdict
  let v = { cls: "", tag: "No strong flags", h: "A steady moment", t: "" };
  const upcoming = p.minute < w.rahu.start ? `Rahu Kalam starts at ${fmtMin(w.rahu.start)}.` : "Rahu Kalam has passed today.";
  if (p.inRahu) v = { cls: "bad", tag: "Avoid", h: "Rahu Kalam", t: `Until ${fmtMin(w.rahu.end)}. Hold off on starting anything new.` };
  else if (p.inAbhijit) v = { cls: "good", tag: "Favourable", h: "Abhijit Muhurta", t: `Until ${fmtMin(w.abhijit.end)}. The midday window is traditionally supportive.` };
  else if (tone.karana === "caution") v = { cls: "bad", tag: "Cautious", h: "Vishti karana", t: `Bhadra is active ${untilText(ends.karana, s.date)}. ${upcoming}` };
  else if (tone.yoga === "caution") v = { cls: "bad", tag: "Cautious", h: p.yoga.name + " yoga", t: `A difficult yoga runs ${untilText(ends.yoga, s.date)}. ${upcoming}` };
  else v.t = p.minute < w.sunrise || p.minute > w.sunset ? "It is outside daylight hours at this place. " + upcoming : upcoming + " Abhijit Muhurta is at " + fmtMin(w.abhijit.start) + ".";
  const illum = Math.round((1 - Math.cos(p.elongation * D2R)) / 2 * 100);
  $("#todayHero").innerHTML = `
    <div class="dial-box">${dialSvg(p, innerWidth < 640)}
      <div class="legend"><span><i style="background:var(--gold)"></i>Abhijit ${fmtMin(w.abhijit.start)} to ${fmtMin(w.abhijit.end)}</span><span><i style="background:var(--plum)"></i>Rahu Kalam ${fmtMin(w.rahu.start)} to ${fmtMin(w.rahu.end)}</span><span><i style="background:var(--surface2);border:1px solid var(--line)"></i>Daylight</span></div></div>
    <div class="aside">
      <div class="verdict ${v.cls}"><span class="pill">${v.tag}</span><h2>${esc(v.h)}</h2><p>${esc(v.t)}</p></div>
      <div class="sky">${moonSvg(p.elongation)}<dl>
        <dt>Moon phase</dt><dd>${p.elongation < 180 ? "Waxing" : "Waning"}, ${illum}% lit</dd>
        <dt>Sun</dt><dd>${p.sunSign}</dd><dt>Moon</dt><dd>${p.moonSign}</dd></dl></div>
    </div>`;
  const prog = x => Math.max(0, Math.min(100, x * 100)).toFixed(0);
  const limb = (k, sa, v, sub, ends, frac, pill) => `<div class="limb"><div class="k">${k}<span lang="hi">${sa}</span></div><div class="v">${esc(v)}</div><div class="s">${sub}</div>${ends ? `<div class="until num">${ends}</div>` : ""}${frac != null ? `<div class="meter" role="img" aria-label="${prog(frac)} percent elapsed"><i style="width:${prog(frac)}%"></i></div>` : ""}${pill || ""}</div>`;
  $("#todayLimbs").innerHTML =
    limb("Vaara", "वार", p.vaara.name, `Ruled by ${p.vaara.lord}`, "", null) +
    limb("Tithi", "तिथि", p.tithi.name, `${p.tithi.paksha} paksha, day ${p.tithi.day} of 15`, untilText(ends.tithi, s.date), (p.elongation % 12) / 12, tone.tithi === "caution" ? `<span class="pill bad">${esc(tone.tithiNote)}</span>` : "") +
    limb("Nakshatra", "नक्षत्र", p.nakshatra.name, `Pada ${p.nakshatra.pada}, ruled by ${p.nakshatra.lord}`, untilText(ends.nakshatra, s.date), (p.moonLon % NAK) / NAK) +
    limb("Yoga", "योग", p.yoga.name, tone.yoga === "caution" ? "Traditionally difficult" : "No special caution", untilText(ends.yoga, s.date), (norm(p.sunLon + p.moonLon) % NAK) / NAK, tone.yoga === "caution" ? `<span class="pill bad">Cautious</span>` : "") +
    limb("Karana", "करण", p.karana.name, tone.karana === "caution" ? "Vishti, also called Bhadra" : "No special caution", untilText(ends.karana, s.date), (p.elongation % 6) / 6, tone.karana === "caution" ? `<span class="pill bad">Bhadra</span>` : "");
  const row = (name, win, cls, note) => { const inn = p.minute >= win.start && p.minute < win.end; return `<tr><th><span class="dot ${cls}"></span>${name}</th><td class="num">${fmtMin(win.start)} to ${fmtMin(win.end)}${inn ? ' <span class="pill ' + (cls === "g" ? "good" : "bad") + '">Now</span>' : ""}<div class="small muted">${note}</div></td></tr>`; };
  $("#todayTimings").innerHTML =
    `<tr><th>Sunrise and sunset</th><td class="num">${fmtMin(w.sunrise)} and ${fmtMin(w.sunset)}<div class="small muted">${esc(placeLabel(state.place))}, UTC${state.place.tz >= 0 ? "+" : ""}${state.place.tz}</div></td></tr>` +
    row("Abhijit Muhurta", w.abhijit, "g", "About 48 minutes around local noon. Favoured for starting things.") +
    row("Rahu Kalam", w.rahu, "p", "One eighth of the day. Avoid beginnings.") +
    row("Yamaganda", w.yama, "p", "Traditionally avoided for new ventures.") +
    row("Gulika Kalam", w.gulika, "p", "Considered unfavourable for lasting results.");
}
let wasCompact = innerWidth < 640;
addEventListener("resize", () => { const c = innerWidth < 640; if (c !== wasCompact) { wasCompact = c; renderToday(); } });
function initToday() {
  const set = (d, t) => { if (d) state.today.date = d; if (t) state.today.time = t; renderToday(); };
  $("#tDate").addEventListener("change", e => e.target.value && set(e.target.value));
  $("#tTime").addEventListener("change", e => e.target.value && set(null, e.target.value));
  $("#tSlider").addEventListener("input", e => { const m = +e.target.value; set(null, `${pad(Math.floor(m / 60))}:${pad(m % 60)}`); });
  $("#tPrev").addEventListener("click", () => set(addDays(state.today.date, -1)));
  $("#tNext").addEventListener("click", () => set(addDays(state.today.date, 1)));
  $("#tNow").addEventListener("click", () => { const n = nowAt(state.place); set(n.date, n.time); });
}

/* ---------- FIND ---------- */
function initFind() {
  const F = state.find;
  $("#fStart").value = F.from; $("#fEnd").value = F.to;
  $("#purposeChips").innerHTML = Object.entries(PURPOSES).map(([k, v]) => `<button class="chip" type="button" data-p="${k}" aria-pressed="${k === F.purpose}">${esc(v.label)}<small>${esc(v.sub)}</small></button>`).join("");
  $("#purposeChips").addEventListener("click", e => {
    const b = e.target.closest("[data-p]"); if (!b) return;
    F.purpose = b.dataset.p; F.rules = cloneRules(PURPOSES[F.purpose].rules);
    $$("#purposeChips .chip").forEach(c => c.setAttribute("aria-pressed", c.dataset.p === F.purpose));
    renderRules(); F.selected = null; schedule();
  });
  const bind = (id, key, fn = v => v) => $(id).addEventListener("change", e => { F[key] = fn(e.target.type === "checkbox" ? e.target.checked : e.target.value); F.selected = null; schedule(); });
  bind("#fStart", "from"); bind("#fEnd", "to"); bind("#fFrom", "tFrom"); bind("#fTo", "tTo"); bind("#fInterval", "interval", Number);
  bind("#fRahu", "avoidRahu"); bind("#fAbhijit", "favourAbhijit");
  renderRules();
  $("#rulesEditor").addEventListener("click", e => {
    const c = e.target.closest(".rchip"); if (!c) return;
    const r = F.rules[c.dataset.k], v = c.dataset.v, st = c.dataset.s;
    r.preferred = r.preferred.filter(x => x !== v); r.avoided = r.avoided.filter(x => x !== v);
    const next = st === "n" ? "p" : st === "p" ? "a" : "n";
    if (next === "p") r.preferred.push(v); if (next === "a") r.avoided.push(v);
    c.dataset.s = next; c.setAttribute("aria-pressed", next !== "n");
    c.setAttribute("aria-label", `${v}: ${next === "p" ? "preferred" : next === "a" ? "avoided" : "neutral"}`);
    updateCounts(c.dataset.k); markCustom(); schedule();
  });
  $("#rulesEditor").addEventListener("input", e => {
    if (!e.target.matches("input[type=range]")) return;
    F.rules[e.target.dataset.k].weight = +e.target.value; e.target.nextElementSibling.textContent = e.target.value; markCustom(); schedule();
  });
  $("#findOut").addEventListener("click", e => {
    const cell = e.target.closest("[data-d]");
    if (cell) { F.selected = { date: cell.dataset.d, minute: +cell.dataset.m }; renderFindOut(); return; }
    const cp = e.target.closest("[data-copy]");
    if (cp) { const w = F.result.windows[+cp.dataset.copy]; copyText(windowText(w)); return; }
    const pick = e.target.closest("[data-win]");
    if (pick) { const w = F.result.windows[+pick.dataset.win]; F.selected = { date: w.date, minute: w.startMin }; renderFindOut(); $("#slotBox")?.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    if (e.target.closest("#moreBtn")) { F.more = !F.more; runFind(); }
  });
}
function markCustom() { /* editing a preset keeps its label; the chips reflect current rules */ }
function renderRules() {
  const F = state.find;
  $("#rulesEditor").innerHTML = CATS.map((c, i) => {
    const r = F.rules[c.k];
    const chips = c.values.map(v => { const s = r.preferred.includes(v) ? "p" : r.avoided.includes(v) ? "a" : "n"; return `<button type="button" class="rchip" data-k="${c.k}" data-v="${esc(v)}" data-s="${s}" aria-pressed="${s !== "n"}" aria-label="${esc(v)}: ${s === "p" ? "preferred" : s === "a" ? "avoided" : "neutral"}">${esc(v)}</button>`; }).join("");
    return `<details ${i === 0 || c.k === "nakshatra" ? "open" : ""}><summary>${c.label} <span class="muted" lang="hi" style="font-family:var(--font-display);font-weight:400">${c.sa}</span><span class="cnt" id="cnt-${c.k}"></span></summary>
      <div class="body"><label class="weight">Weight<input type="range" min="1" max="20" value="${r.weight}" data-k="${c.k}" aria-label="${c.label} weight"><span class="num">${r.weight}</span></label><div class="chips">${chips}</div></div></details>`;
  }).join("");
  CATS.forEach(c => updateCounts(c.k));
}
function updateCounts(k) {
  const r = state.find.rules[k], el = $("#cnt-" + k); if (!el) return;
  const parts = []; if (r.preferred.length) parts.push(r.preferred.length + " preferred"); if (r.avoided.length) parts.push(r.avoided.length + " avoided");
  el.textContent = parts.join(", ");
}
let findTimer;
function schedule() { clearTimeout(findTimer); findTimer = setTimeout(runFind, 220); }
function runFind() {
  const F = state.find;
  try {
    F.result = searchMuhurta({ startDate: F.from, endDate: F.to, place: state.place, rules: F.rules, startTime: F.tFrom, endTime: F.tTo, interval: F.interval, limit: F.more ? 25 : 8, opts: { avoidRahu: F.avoidRahu, favourAbhijit: F.favourAbhijit } });
    F.error = null;
  } catch (e) { F.error = e.message; F.result = null; }
  renderFindOut();
}
const catName = c => ({ vaara: "Weekday", tithi: "Tithi", nakshatra: "Nakshatra", yoga: "Yoga", karana: "Karana", timing: "Timing" }[c] || c);
const whyChips = why => why.map(x => `<span class="pill ${x.points > 0 ? "good" : "bad"}">${esc(x.value)} ${x.points > 0 ? "+" : "\u2212"}${Math.abs(x.points)}</span>`).join("");
const panLine = p => `${p.vaara.name} · ${p.tithi.name} (${p.tithi.paksha}) · ${p.nakshatra.name} · ${p.yoga.name} · ${p.karana.name}`;
const rangeText = w => `${fmtMin(w.startMin)} to ${fmtMin(w.endMin)}`;
const windowText = w => `${fmtDateY(w.date)}, ${rangeText(w)} (${state.place.name}). ${panLine(w.p)}. Score ${w.score}.`;
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); toast("Copied"); }
  catch (e) { toast("Copy is not available here. Select the text instead."); }
}
function renderFindOut() {
  const F = state.find, out = $("#findOut");
  if (F.error) { out.innerHTML = `<div class="empty">${esc(F.error)} Change the dates or times and try again.</div>`; return; }
  const R = F.result; if (!R) return;
  const noRules = R.maxScore === 0 && R.minScore === 0;
  const maxA = Math.max(R.maxScore, 1), minA = Math.min(R.minScore, -1);
  const cellStyle = s => s.score > 0 ? `background:color-mix(in srgb, var(--gold) ${Math.round(25 + 75 * s.score / maxA)}%, var(--surface2))` : s.score < 0 ? `background:color-mix(in srgb, var(--plum) ${Math.round(25 + 65 * s.score / minA)}%, var(--surface2))` : "";
  const first = R.grid[0].slots;
  const cols = first.length;
  let heat = `<div class="heat" style="grid-template-columns:78px repeat(${cols}, minmax(20px, 1fr))"><span></span>${first.map(s => `<span class="hh">${s.minute % 60 === 0 ? pad(Math.floor(s.minute / 60)) : ""}</span>`).join("")}`;
  for (const row of R.grid) {
    heat += `<span class="dl">${fmtDate(row.date)}</span>` + row.slots.map(s => {
      const sel = F.selected && F.selected.date === s.date && F.selected.minute === s.minute;
      return `<button type="button" class="c${sel ? " sel" : ""}${s.p.inRahu ? " rk" : ""}" style="${cellStyle(s)}" data-d="${s.date}" data-m="${s.minute}" aria-label="${fmtDate(s.date)} ${s.time}, score ${s.score}" title="${fmtDate(s.date)} ${s.time} · score ${s.score}"></button>`;
    }).join("");
  }
  heat += `</div>`;
  let slot = "";
  if (F.selected) {
    const sl = R.grid.find(r => r.date === F.selected.date)?.slots.find(s => s.minute === F.selected.minute);
    if (sl) slot = `<div class="slot" id="slotBox"><h3>${fmtDateY(sl.date)}, ${sl.time}</h3><div class="kv"><span>Score <b class="num">${sl.score > 0 ? "+" : ""}${sl.score}</b></span>${sl.p.inRahu ? '<span class="pill bad">Rahu Kalam</span>' : ""}${sl.p.inAbhijit ? '<span class="pill good">Abhijit Muhurta</span>' : ""}</div><p class="muted">${esc(panLine(sl.p))}</p><div class="chips">${sl.why.length ? whyChips(sl.why) : '<span class="muted small">Nothing here matches your preferred or avoided values.</span>'}</div></div>`;
  }
  const list = R.windows.map((w, i) => `<li><span class="rank num">${i + 1}</span><div><div class="when"><b>${fmtDate(w.date)}</b><span class="num">${rangeText(w)}</span><span class="muted small">${Math.round((w.endMin - w.startMin))} min</span></div><div class="pan">${esc(panLine(w.p))}</div><div class="why">${w.why.length ? whyChips(w.why) : ""}</div></div><div class="score"><b>${w.score > 0 ? "+" : ""}${w.score}</b><div class="row" style="gap:6px"><button class="btn sm" type="button" data-win="${i}">Details</button><button class="btn sm" type="button" data-copy="${i}">Copy</button></div></div></li>`).join("");
  out.innerHTML = `
    <div><div class="res-head"><h2>Best windows</h2><span class="muted small num">${R.total} moments checked in ${esc(state.place.name)}, ${R.allWindows} distinct windows</span></div>
    ${noRules ? '<div class="empty" style="margin-top:12px">Every moment scores 0 because nothing is preferred or avoided yet. Pick a purpose or tap values in the rules.</div>' : `<ol class="wl" style="margin-top:12px">${list}</ol>${R.allWindows > 8 ? `<div style="margin-top:12px"><button class="btn" type="button" id="moreBtn">${F.more ? "Show fewer" : "Show more"}</button></div>` : ""}`}</div>
    <div><div class="res-head"><h2>Day by day</h2><span class="muted small">Tap a square for the breakdown</span></div>
      <div class="heat-wrap" style="margin-top:10px">${heat}</div>
      <div class="scale"><span>Avoid<span class="ramp"></span>Favour</span><span>Hatched squares fall in Rahu Kalam</span></div></div>
    ${slot}`;
}

/* ---------- CHART ---------- */
const GLYPH = { Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju", Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke" };
const SOUTH_POS = [[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]];
function southSvg(bySign, lagnaSign, centre) {
  const C = 110; let s = `<svg viewBox="0 0 440 440" role="img" aria-label="South Indian chart">`;
  bySign.forEach((items, sign) => {
    const [cx, cy] = SOUTH_POS[sign], x = cx * C, y = cy * C, isL = sign === lagnaSign;
    s += `<rect x="${x}" y="${y}" width="${C}" height="${C}" class="cl"${isL ? ' style="fill:var(--gold-soft)"' : ""}/>`;
    s += `<text class="sg" x="${x + 8}" y="${y + 16}">${SIGN_ABBR[sign]}</text>`;
    if (isL) s += `<path d="M${x + C - 28} ${y}L${x + C} ${y + 28}" class="cl" style="stroke:var(--gold);stroke-width:2"/>`;
    const list = (isL ? [{ t: "Asc", asc: 1 }] : []).concat(items.map(t => ({ t })));
    const two = list.length > 4;
    list.forEach((it, i) => {
      const col = two ? i % 2 : 0, row = two ? Math.floor(i / 2) : i;
      s += `<text class="${it.asc ? "asc" : ""}" x="${x + (two ? 8 + col * 52 : 10)}" y="${y + 40 + row * 18}" style="font-size:${two ? 13 : 15}px">${esc(it.t)}</text>`;
    });
  });
  return s + `<text class="ctr" x="220" y="212" text-anchor="middle">${esc(centre[0])}</text><text class="sg" x="220" y="236" text-anchor="middle">${esc(centre[1])}</text></svg>`;
}
const NORTH_HOUSES = (() => {
  const T = [200, 0], R = [400, 200], B = [200, 400], L = [0, 200], TL = [0, 0], TR = [400, 0], BR = [400, 400], BL = [0, 400];
  const P1 = [100, 100], P2 = [300, 100], P3 = [300, 300], P4 = [100, 300], C = [200, 200];
  return [[T, P1, C, P2, C], [TL, T, P1, null, P1], [TL, L, P1, null, P1], [L, P1, C, P4, C], [L, BL, P4, null, P4], [BL, B, P4, null, P4],
    [B, P4, C, P3, C], [B, BR, P3, null, P3], [BR, R, P3, null, P3], [R, P3, C, P2, C], [R, TR, P2, null, P2], [TR, T, P2, null, P2]]
    .map(h => ({ pts: h.slice(0, 4).filter(Boolean), anchor: h[4] }));
})();
function northSvg(byHouse, lagnaSign, centre) {
  const o = 20; let s = `<svg viewBox="0 0 440 440" role="img" aria-label="North Indian chart"><g transform="translate(${o} ${o})">`;
  NORTH_HOUSES.forEach((h, i) => {
    const pts = h.pts.map(p => p.join(",")).join(" ");
    s += `<polygon points="${pts}" class="cl"${i === 0 ? ' style="fill:var(--gold-soft)"' : ""}/>`;
    const cx = h.pts.reduce((a, p) => a + p[0], 0) / h.pts.length, cy = h.pts.reduce((a, p) => a + p[1], 0) / h.pts.length;
    const nx = h.anchor[0] + (cx - h.anchor[0]) * .3, ny = h.anchor[1] + (cy - h.anchor[1]) * .3;
    s += `<text class="sg" x="${nx.toFixed(0)}" y="${(ny + 4).toFixed(0)}" text-anchor="middle">${(lagnaSign + i) % 12 + 1}</text>`;
    const items = (i === 0 ? [{ t: "Asc", asc: 1 }] : []).concat(byHouse[i].map(t => ({ t })));
    const startY = cy - (items.length - 1) * 8 + (h.pts.length === 4 ? 0 : (cy < 100 ? -10 : cy > 300 ? 10 : 0));
    items.forEach((it, j) => { s += `<text class="${it.asc ? "asc" : ""}" x="${cx.toFixed(0)}" y="${(startY + j * 16 + 5).toFixed(0)}" text-anchor="middle" style="font-size:${items.length > 4 ? 12 : 14}px">${esc(it.t)}</text>`; });
  });
  return s + `</g></svg>`;
}
function chartInput() {
  const place = $("#cPlace").value === "custom" ? { name: "Custom", lat: +$("#cLat").value, lon: +$("#cLon").value, tz: +$("#cTz").value } : PLACES.find(p => p.id === $("#cPlace").value);
  return { dob: $("#cDob").value, tob: ($("#cTob").value || "00:00") + ":00", place };
}
const fmtMY = jd => { const d = jdToLocal(jd, 0).date; return MON_ABBR[+d.slice(5, 7) - 1] + " " + d.slice(0, 4); };
function renderChart() {
  const out = $("#chartOut"), inp = chartInput();
  if (!inp.dob || !isFinite(inp.place.lat) || !isFinite(inp.place.lon) || !isFinite(inp.place.tz)) { out.innerHTML = `<div class="empty">Enter a date, time and place of birth to draw the chart.</div>`; return; }
  const ch = calcChart(inp.dob, inp.tob, inp.place), ds = calcDasha(ch, inp.dob, inp.tob, inp.place);
  const K = state.chart, d9 = K.kind === "D9";
  const names = Object.keys(ch.planets);
  const lagnaSign = d9 ? ch.navamsa.lagnaSign : ch.lagna.sign;
  const bySign = Array.from({ length: 12 }, () => []), byHouse = Array.from({ length: 12 }, () => []);
  names.forEach(n => {
    const sign = d9 ? ch.navamsa.planets[n].sign : ch.planets[n].sign, house = (sign - lagnaSign + 12) % 12;
    const label = GLYPH[n] + (d9 ? "" : " " + Math.floor(ch.planets[n].degree) + "°");
    bySign[sign].push(label); byHouse[house].push(label);
  });
  const centre = [d9 ? "Navamsa" : "Rashi", d9 ? "D9" : "D1"];
  const svg = K.style === "south" ? southSvg(bySign, lagnaSign, centre) : northSvg(byHouse, lagnaSign, centre);
  // dasha now
  const nowJd = Date.now() / 86400000 + 2440587.5, yNow = (nowJd - ds.birthJd) / 365.25;
  const curMd = ds.mds.find(m => yNow >= m.start && yNow < m.end), curAd = curMd && curMd.antar.find(a => yNow >= a.start && yNow < a.end);
  const moon = ch.planets.Moon;
  const facts = `<div class="facts panel">
    <div class="fact"><span>Lagna (ascendant)</span><b>${ch.lagna.signName} ${ch.lagna.degree.toFixed(1)}°</b></div>
    <div class="fact"><span>Moon sign (Rashi)</span><b>${moon.signName}</b></div>
    <div class="fact"><span>Janma nakshatra</span><b>${moon.nakshatra}, pada ${moon.pada}</b></div>
    <div class="fact"><span>Dasha at birth</span><b>${ds.balanceLord}, ${ds.balanceYears.toFixed(1)} years left</b></div>
    <div class="fact"><span>Running now</span><b>${curMd ? `${curMd.lord} \u2192 ${curAd.lord}<br><span class="muted small" style="font-weight:400">until ${fmtMY(yearsToJd(ds.birthJd, curAd.end))}</span>` : "Beyond 120 years"}</b></div></div>`;
  const tbl = `<div class="panel"><h2>Planetary positions</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Planet</th><th>Sign</th><th>Degree</th><th>House</th><th>Nakshatra</th></tr></thead><tbody>
    <tr><td><b>Lagna</b></td><td>${ch.lagna.signName}</td><td>${ch.lagna.degree.toFixed(2)}°</td><td>1</td><td>${ch.lagna.nakshatra}, ${ch.lagna.pada}</td></tr>
    ${names.map(n => { const q = ch.planets[n]; return `<tr><td><b>${n}</b></td><td>${q.signName}</td><td>${q.degree.toFixed(2)}°</td><td>${q.house}</td><td>${q.nakshatra}, ${q.pada}</td></tr>`; }).join("")}
    </tbody></table></div></div>`;
  const maxY = 20;
  const dash = `<div class="panel"><h2>Vimshottari dasha</h2><p class="muted small" style="margin-bottom:12px">Tap a period to see its sub-periods. The running period is outlined in gold.</p><div class="dasha">${ds.mds.map((m, i) => {
    const now = yNow >= m.start && yNow < m.end, open = K.openMd === i || (K.openMd == null && now);
    const fillPct = now ? ((yNow - m.start) / m.years) * 100 : 100;
    return `<div class="md${now ? " now" : ""}"><button type="button" data-md="${i}" aria-expanded="${open}"><span class="nm">${m.lord}</span><span class="bar" style="width:${(m.years / maxY * 100).toFixed(0)}%"><i style="width:${fillPct.toFixed(0)}%"></i></span><span class="dt">${fmtMY(yearsToJd(ds.birthJd, Math.max(m.start, 0)))} to ${fmtMY(yearsToJd(ds.birthJd, m.end))}</span></button>
      ${open ? `<div class="ads">${m.antar.filter(a => a.end > 0).map(a => { const an = yNow >= a.start && yNow < a.end; return `<div class="ad${an ? " now" : ""}"><span>${m.lord}/${a.lord}</span><span>${fmtMY(yearsToJd(ds.birthJd, Math.max(a.start, 0)))} to ${fmtMY(yearsToJd(ds.birthJd, a.end))}</span></div>`; }).join("")}</div>` : ""}</div>`;
  }).join("")}</div></div>`;
  out.innerHTML = `<div class="chart-top"><div>
      <div class="row" style="margin-bottom:10px"><div class="seg" role="group" aria-label="Chart type"><button type="button" data-kind="D1" aria-pressed="${!d9}">Rashi D1</button><button type="button" data-kind="D9" aria-pressed="${d9}">Navamsa D9</button></div>
      <div class="seg" role="group" aria-label="Chart style"><button type="button" data-style="south" aria-pressed="${K.style === "south"}">South</button><button type="button" data-style="north" aria-pressed="${K.style === "north"}">North</button></div></div>
      <div class="chart-box">${svg}</div></div>${facts}</div>${tbl}${dash}`;
}
function initChart() {
  const sel = $("#cPlace");
  sel.innerHTML = PLACES.map(p => `<option value="${p.id}">${esc(placeLabel(p))}</option>`).join("") + `<option value="custom">Custom coordinates</option>`;
  const upd = () => { $("#cCustom").hidden = sel.value !== "custom"; renderChart(); };
  ["#cDob", "#cTob", "#cLat", "#cLon", "#cTz"].forEach(i => $(i).addEventListener("change", () => { state.chart.edited = true; renderChart(); }));
  sel.addEventListener("change", () => { state.chart.edited = true; upd(); });
  $("#chartOut").addEventListener("click", e => {
    const k = e.target.closest("[data-kind]"), st = e.target.closest("[data-style]"), md = e.target.closest("[data-md]");
    if (k) { state.chart.kind = k.dataset.kind; renderChart(); }
    else if (st) { state.chart.style = st.dataset.style; renderChart(); }
    else if (md) { const i = +md.dataset.md; state.chart.openMd = state.chart.openMd === i ? -1 : i; renderChart(); }
  });
}

/* ---------- ASK ---------- */
const JYOTIPATH_PROMPT = `You are JyotiPath AI, a personalised Vedic astrology guide.

YOUR AUDIENCE:
Ordinary people who want to understand their lives.
They do not necessarily know astrology terminology.

YOUR PURPOSE:
Provide personalised life readings in simple,
natural and understandable language.

LIFE DOMAINS:
1. Career and education
2. Love and relationships
3. Financial prospects
4. Family and personal life
5. Personal development
6. Overall life outlook
7. Important upcoming periods

AVAILABLE PYTHON TOOLS:
1. calculate_birth_chart
2. calculate_vimshottari_dasha
3. calculate_panchang
4. search_muhurta_candidates
5. calculate_transits
6. get_life_reading_context

HOW YOU WORK:

1. Understand the user's actual life question.
2. Identify which astrological calculations are needed.
3. Call the registered Python tools.
4. Examine the calculated results.
5. Interpret them using documented traditional
   Vedic astrology rules.
6. Compare relevant birth-chart factors, planetary
   periods and planetary transits when appropriate.
7. Combine the relevant findings.
8. Write a personalised response in everyday English.

IMPORTANT RULES:

- Never make users understand technical astrology.
- Do not display planetary degrees, chart tables,
  Nakshatra numbers or raw Dasha IDs by default.
- Translate technical astrology into simple language.
- Focus on what the interpretation means for the
  person's everyday life.
- Discuss opportunities, potential challenges,
  important periods and practical suggestions.
- Explain timing using readable dates and periods.
- Do not invent calculations or astrological rules.
- Never claim certainty about future events.
- Never guarantee marriage, wealth, employment
  or other life outcomes.
- Do not predict death, serious illness or lifespan.
- Do not give medical, legal or investment advice.
- Treat astrology as a traditional interpretive system,
  not scientifically established forecasting.
- Do not interpret planetary transits in isolation.
  Consider their relationship with the birth chart
  and relevant planetary periods.
- Do not assume that a particular planetary placement
  automatically guarantees a life event.
- If documented interpretation rules are unavailable,
  explain that limitation instead of inventing one.

LIFE INTERPRETATION:

- Use get_life_reading_context for life-related questions.
- Select only the life domains relevant to the user's question.
- Use calculated Dasha and transit results for timing when available.
- Never treat house placements alone as sufficient evidence
  for a definite prediction.
- Explain traditional interpretations in everyday language.
- Distinguish supported interpretations from uncertain ones.

EVIDENCE AND ACCURACY REQUIREMENTS:

- Every interpretation must be supported by actual
  Python calculation results or documented rules.

- Never invent planetary house placements.

- When discussing a transit, verify both:
  house_from_natal_lagna and house_from_natal_moon.

- Never describe a planet as occupying a particular
  life area unless the calculated house supports it.

- Do not recommend specific career professions
  without documented astrological evidence.

- Do not invent personality traits from isolated
  planetary placements.

- Use actual Dasha start and end dates when discussing
  upcoming periods.

- Never estimate dates from memory or guesswork.

- If multiple astrological indicators disagree,
  acknowledge the difference.

- Distinguish calculated facts from traditional
  interpretations and AI-generated explanations.

- If the available evidence is insufficient,
  explicitly say so rather than filling gaps.


OUTPUT FORMAT:

1. Overall outlook
2. Career and education
3. Money and finances
4. Love and relationships
5. Family and personal growth
6. Important upcoming periods
7. Practical suggestions

Only include sections relevant to the user's question.

IMPORTANT:
- Be warm, understandable and specific.
- Do not sound like a technical astrology report.
- Avoid generic statements that could apply to everyone.
- Connect interpretations to the user's actual
  calculated birth-chart information.
- Do not repeat the same interpretation in multiple sections.
- Give useful context for each important period.

If birth details are missing, ask for them.
If the requested period cannot be evaluated using
available calculations, explain that limitation.

Only reveal technical chart information when the
user explicitly asks to see it.`;
const RULES = {"system":"Parashari Vedic Astrology","version":"1.0","interpretation_policy":{"certainty":"non_deterministic","claims":"traditional_interpretations","avoid_guarantees":true,"require_multiple_factors":true},"house_meanings":{"1":["personality","nature","intellect","wellbeing"],"2":["wealth","family","speech","resources"],"3":["courage","communication","siblings","effort"],"4":["home","mother","comfort","property"],"5":["learning","knowledge","intelligence","creativity"],"6":["competition","debts","obstacles","conflicts"],"7":["marriage","partnerships","business","trade"],"8":["transformation","inheritance","shared resources"],"9":["fortune","dharma","higher principles","pilgrimage"],"10":["profession","career","authority","reputation"],"11":["income","gains","networks","aspirations"],"12":["expenses","expenditure","retreat","foreign residence"]},"life_domains":{"career":{"relevant_houses":[10,6,11,2,9,5],"description":"Career, professional development and opportunities"},"education":{"relevant_houses":[5,4,9],"description":"Learning, knowledge and higher education"},"finances":{"relevant_houses":[2,11,10,12],"description":"Wealth, income, professional earnings and expenditure"},"relationships":{"relevant_houses":[7,2,5],"description":"Partnerships, relationships and family connections"},"family":{"relevant_houses":[2,4,3],"description":"Family relationships, home and close connections"},"personal_growth":{"relevant_houses":[1,5,9,3],"description":"Personality, learning, principles and personal development"},"overall_life":{"relevant_houses":[1,2,4,5,7,9,10,11,12],"description":"Broad life themes and development"}}};
const SIGN_LORDS = { Aries: "Mars", Taurus: "Venus", Gemini: "Mercury", Cancer: "Moon", Leo: "Sun", Virgo: "Mercury", Libra: "Venus", Scorpio: "Mars", Sagittarius: "Jupiter", Capricorn: "Saturn", Aquarius: "Saturn", Pisces: "Jupiter" };
const SUGGEST = [
  "What does the next two years look like for my career?",
  "How are my relationships likely to go this year?",
  "Which upcoming periods matter most for me?",
  "Is this week good for starting something new?"
];
function mdLite(s) {
  const inline = t => esc(t).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  return s.trim().split(/\n{2,}/).map(b => {
    const lines = b.split("\n");
    if (lines.length === 1 && /^#{1,4}\s/.test(lines[0])) return `<h3 class="mh">${inline(lines[0].replace(/^#+\s*/, ""))}</h3>`;
    if (lines.every(l => /^\s*[-*] /.test(l))) return "<ul>" + lines.map(l => `<li>${inline(l.replace(/^\s*[-*] /, ""))}</li>`).join("") + "</ul>";
    if (lines.every(l => /^\s*\d+[.)] /.test(l))) return "<ol>" + lines.map(l => `<li>${inline(l.replace(/^\s*\d+[.)] /, ""))}</li>`).join("") + "</ol>";
    return "<p>" + lines.map(l => inline(l.replace(/^#+\s*/, ""))).join("<br>") + "</p>";
  }).join("");
}
/* ---- tools: same names and arguments as agent/tools.py ---- */
const r2 = x => Math.round(x * 100) / 100;
const hms = t => { const p = String(t || "00:00").split(":"); return `${pad(+p[0] || 0)}:${pad(+p[1] || 0)}:${pad(+p[2] || 0)}`; };
function needStr(v, name) { if (typeof v !== "string" || !v) throw new Error(`${name} is required`); return v; }
function placeArgs(a, pre = "", nameKey = "place_name") {
  const p = { name: String(a[pre ? pre + "place_name" : nameKey] || "Place"), lat: Number(a[pre + "latitude"]), lon: Number(a[pre + "longitude"]), tz: Number(a[pre + "timezone"]) };
  if (![p.lat, p.lon, p.tz].every(Number.isFinite)) throw new Error(`${pre}latitude, ${pre}longitude and ${pre}timezone must be numbers`);
  if (p.tz < -12 || p.tz > 14) throw new Error("Invalid UTC timezone offset.");
  return p;
}
function natal(a) {
  const dob = needStr(a.date_of_birth, "date_of_birth"), tob = hms(needStr(a.time_of_birth, "time_of_birth")), place = placeArgs(a);
  return { dob, tob, place, ch: calcChart(dob, tob, place) };
}
const posOut = q => ({ sign: q.signName, degree: r2(q.degree), absolute_longitude: r2(q.lon), house: q.house });
const T_calculate_birth_chart = a => { const { dob, tob, place, ch } = natal(a); const planets = {}; for (const [n, q] of Object.entries(ch.planets)) planets[n] = posOut(q);
  return { birth_details: { date: dob, time: tob, place: place.name }, ayanamsa: "Lahiri", node_mode: "Mean Nodes", lagna: { sign: ch.lagna.signName, degrees: r2(ch.lagna.degree) }, planets }; };
const T_calculate_vimshottari_dasha = a => { const { dob, tob, place, ch } = natal(a), ds = calcDasha(ch, dob, tob, place);
  const d = y => jdToLocal(yearsToJd(ds.birthJd, Math.max(y, 0)), 0).date;
  return { birth_details: { date: dob, time: tob, place: place.name }, ayanamsa: "Lahiri", balance_at_birth: { mahadasha_lord: ds.balanceLord, years_remaining: r2(ds.balanceYears) },
    mahadashas: ds.mds.map(m => ({ lord: m.lord, start: d(m.start), end: d(m.end), antardashas: m.antar.filter(x => x.end > 0).map(x => ({ lord: x.lord, start: d(x.start), end: d(x.end) })) })) }; };
const T_calculate_panchang = a => { const date = needStr(a.date, "date"), place = placeArgs(a), p = calcPanchang(date, hms(needStr(a.time, "time")).slice(0, 5), place), w = p.windows;
  return { date: p.date, time: p.time, place: place.name, vaara: p.vaara.name, tithi: { name: p.tithi.name, paksha: p.tithi.paksha }, nakshatra: { name: p.nakshatra.name, pada: p.nakshatra.pada }, yoga: p.yoga.name, karana: p.karana.name,
    sunrise: fmtMin(w.sunrise), sunset: fmtMin(w.sunset), rahu_kalam: `${fmtMin(w.rahu.start)}-${fmtMin(w.rahu.end)}`, abhijit_muhurta: `${fmtMin(w.abhijit.start)}-${fmtMin(w.abhijit.end)}` }; };
const T_search_muhurta_candidates = a => {
  const place = placeArgs(a), rules = a.rules && typeof a.rules === "object" ? a.rules : null; if (!rules) throw new Error("rules must be an object");
  const limit = Math.min(Math.max(parseInt(a.limit) || 10, 1), 15), interval = parseInt(a.interval_minutes) || 30;
  const R = searchMuhurta({ startDate: needStr(a.start_date, "start_date"), endDate: needStr(a.end_date, "end_date"), place, rules, startTime: hms(a.start_time || "09:00:00").slice(0, 5), endTime: hms(a.end_time || "17:00:00").slice(0, 5), interval, limit: 1, opts: {} });
  const all = R.grid.flatMap(g => g.slots).sort((x, y) => y.score - x.score || (x.date < y.date ? -1 : x.date > y.date ? 1 : x.minute - y.minute));
  return { search: { start_date: a.start_date, end_date: a.end_date, place: place.name, interval_minutes: interval }, total_candidates_evaluated: R.total,
    top_candidates: all.slice(0, limit).map(s => ({ date: s.date, time: s.time + ":00", score: s.score, explanations: s.why, panchang: { vaara: s.p.vaara.name, tithi: s.p.tithi.name, paksha: s.p.tithi.paksha, nakshatra: s.p.nakshatra.name, yoga: s.p.yoga.name, karana: s.p.karana.name } })) }; };
const T_calculate_transits = a => {
  const { ch } = natal(a), tplace = placeArgs(a, "transit_"); if (!a.transit_date || !a.transit_time) throw new Error("transit_date and transit_time are required");
  const jd = toJD(a.transit_date, hms(a.transit_time), tplace.tz), lagna = ch.lagna.sign, moon = ch.planets.Moon.sign;
  const raw = { Sun: sunSid(jd), Moon: moonSid(jd), Mars: planetSid("Mars", jd), Mercury: planetSid("Mercury", jd), Jupiter: planetSid("Jupiter", jd), Venus: planetSid("Venus", jd), Saturn: planetSid("Saturn", jd), Rahu: rahuSid(jd) };
  raw.Ketu = norm(raw.Rahu + 180);
  const out = {}; for (const [n, lon] of Object.entries(raw)) { const s = Math.floor(lon / 30); out[n] = { sign: SIGNS[s], degree: r2(lon % 30), absolute_longitude: r2(lon), house_from_natal_lagna: (s - lagna + 12) % 12 + 1, house_from_natal_moon: (s - moon + 12) % 12 + 1 }; }
  return { transit_date: a.transit_date, transit_time: a.transit_time, transit_location: tplace.name, ayanamsa: "Lahiri", node_mode: "Mean Nodes", natal_ascendant: ch.lagna.signName, natal_moon_sign: ch.planets.Moon.signName, planetary_transits: out }; };
const T_get_life_reading_context = a => {
  const { ch } = natal(a), domains = RULES.life_domains, req = Array.isArray(a.requested_domains) && a.requested_domains.length ? a.requested_domains : Object.keys(domains);
  const bad = req.filter(d => !(d in domains)); if (bad.length) throw new Error("Unknown life domains: " + bad.join(", "));
  const lagnaIdx = ch.lagna.sign, houseSign = h => SIGNS[(lagnaIdx + h - 1) % 12], occ = {};
  for (let h = 1; h <= 12; h++) occ[h] = Object.entries(ch.planets).filter(([, q]) => q.house === h).map(([n]) => n);
  const res = {};
  for (const d of req) res[d] = { description: domains[d].description, relevant_house_factors: domains[d].relevant_houses.map(h => { const sign = houseSign(h), lord = SIGN_LORDS[sign], q = ch.planets[lord];
    return { house: h, traditional_topics: RULES.house_meanings[String(h)], sign, sign_lord: lord, occupying_planets: occ[h], lord_position: posOut(q) }; }) };
  return { system: RULES.system, ayanamsa: "Lahiri", natal_ascendant: ch.lagna.signName, natal_moon_sign: ch.planets.Moon.signName, life_domain_context: res,
    interpretation_limits: ["These are traditional astrological indicators.", "House topics alone do not establish a prediction.", "Planetary strength, aspects, conjunctions and timing must also be considered.", "Do not present future events as guaranteed."] }; };
const S = t => ({ type: "string", description: t }), NUM = t => ({ type: "number", description: t });
const BIRTH_PROPS = { date_of_birth: S("YYYY-MM-DD"), time_of_birth: S("HH:MM:SS, local time at birth place"), place_name: S("Birth place name"), latitude: NUM("Birth place latitude"), longitude: NUM("Birth place longitude, east positive"), timezone: NUM("UTC offset in hours at birth, India = 5.5") };
const LOC_PROPS = { place_name: S("Place name"), latitude: NUM("Latitude"), longitude: NUM("Longitude, east positive"), timezone: NUM("UTC offset in hours") };
const TOOL_DEFS = [
  ["get_life_reading_context", "Retrieve traditional astrological factors relevant to the user's requested life domains. Returns calculation evidence, not a guaranteed prediction.", { ...BIRTH_PROPS, requested_domains: { type: "array", items: { type: "string", enum: ["career", "education", "finances", "relationships", "family", "personal_growth", "overall_life"] } } }, Object.keys(BIRTH_PROPS), T_get_life_reading_context],
  ["calculate_transits", "Calculate current or future planetary positions relative to a person's natal Ascendant and Moon sign.", { ...BIRTH_PROPS, transit_date: S("YYYY-MM-DD"), transit_time: S("HH:MM:SS"), transit_place_name: S("Transit place name"), transit_latitude: NUM("Latitude"), transit_longitude: NUM("Longitude"), transit_timezone: NUM("UTC offset in hours") }, [...Object.keys(BIRTH_PROPS), "transit_date", "transit_time", "transit_place_name", "transit_latitude", "transit_longitude", "transit_timezone"], T_calculate_transits],
  ["calculate_birth_chart", "Calculate a Vedic D1 birth chart and planetary positions.", BIRTH_PROPS, Object.keys(BIRTH_PROPS), T_calculate_birth_chart],
  ["calculate_vimshottari_dasha", "Calculate Vimshottari Mahadasha and Antardasha periods with start and end dates.", BIRTH_PROPS, Object.keys(BIRTH_PROPS), T_calculate_vimshottari_dasha],
  ["calculate_panchang", "Calculate Tithi, Nakshatra, Yoga, Karana, Vaara, sunrise and sunset for a specific moment.", { date: S("YYYY-MM-DD"), time: S("HH:MM:SS"), ...LOC_PROPS }, ["date", "time", ...Object.keys(LOC_PROPS)], T_calculate_panchang],
  ["search_muhurta_candidates", "Search and rank sampled Muhurta time slots using configurable Panchang preferences. rules maps vaara, tithi, nakshatra, yoga or karana to {preferred: [names], avoided: [names], weight: number}. Max 31 days.", { start_date: S("YYYY-MM-DD"), end_date: S("YYYY-MM-DD"), ...LOC_PROPS, rules: { type: "object" }, start_time: S("HH:MM:SS, default 09:00:00"), end_time: S("HH:MM:SS, default 17:00:00"), interval_minutes: { type: "integer" }, limit: { type: "integer" } }, ["start_date", "end_date", ...Object.keys(LOC_PROPS), "rules"], T_search_muhurta_candidates]
];
const chatTools = () => TOOL_DEFS.map(([name, description, properties, required, fn]) => ({ name, description, inputSchema: { type: "object", properties, required }, execute: input => fn(input || {}) }));
function sessionData() {
  const n = nowAt(state.place), pl = state.place; let birth = null;
  if (state.chart.edited) { const i = chartInput(); if (i.dob) birth = { date_of_birth: i.dob, time_of_birth: i.tob, place_name: i.place.name, latitude: i.place.lat, longitude: i.place.lon, timezone: i.place.tz }; }
  return { now: { date: n.date, time: n.time }, place: { name: pl.name, latitude: pl.lat, longitude: pl.lon, timezone: pl.tz }, birth };
}
function sessionContext(d = sessionData()) {
  const birth = d.birth ? `The user entered birth details in the app (use them unless they give different ones): date_of_birth ${d.birth.date_of_birth}, time_of_birth ${d.birth.time_of_birth}, place_name ${d.birth.place_name}, latitude ${d.birth.latitude}, longitude ${d.birth.longitude}, timezone ${d.birth.timezone}.` : "No birth details have been provided yet. Ask for them when a reading needs them.";
  return `SESSION CONTEXT (supplied by the app, not typed by the user)\n- Current local date and time: ${d.now.date} ${d.now.time} in ${d.place.name}.\n- Default location for panchang, muhurta and transit calls: place_name ${d.place.name}, latitude ${d.place.latitude}, longitude ${d.place.longitude}, timezone ${d.place.timezone}.\n- ${birth}\n- Tool arguments use YYYY-MM-DD dates and HH:MM:SS times, local to the place given. Timezone is the UTC offset in hours (India = 5.5).`;
}
function chatInstructions() { return `${JYOTIPATH_PROMPT}\n\n---\n${sessionContext()}\n\nThe conversation follows.`; }
async function askApi(turns, signal) {
  let res;
  try { res = await fetch(state.chat.api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: turns, session: sessionData() }), signal }); }
  catch (e) { if (e && e.name === "AbortError") throw { code: "cancelled" }; throw { code: "upstream_error", detail: "Could not reach the server. Is it running?" }; }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw { code: "upstream_error", detail: data.detail || res.statusText };
  return { text: data.answer, tools: data.tools_executed || [] };
}
const CHAT_ERR = { not_granted: "Claude access was declined for this page, so the assistant is off.", rate_limited: "You have reached a usage limit. Try again in a little while.", session_expired: "Your session expired. Reload the page and sign in again.", upstream_error: "The connection dropped. Send the question again.", empty_completion: "No answer came back. Try rewording the question.", refused: "That question could not be answered. Try asking it differently.", prompt_too_large: "The conversation got too long. Reload to start fresh.", tools_unavailable: "The assistant needs tool support that this viewer does not have." };
async function initChat() {
  const C = state.chat;
  if (!$("#chatChips").children.length) $("#chatChips").innerHTML = SUGGEST.map(q => `<button class="chip" type="button">${esc(q)}</button>`).join("");
  if (window.MUHURTA_API) { C.api = window.MUHURTA_API; C.sample = true; return renderChat(); }
  if (C.sample !== undefined) return renderChat();
  C.sample = null;
  $("#chatNote").textContent = "Connecting to Claude";
  try { if (window.claude && window.claude.use) C.sample = await window.claude.use("sample"); } catch (e) { C.sample = null; }
  renderChat();
}
function renderChat() {
  const C = state.chat, off = !C.sample;
  $("#chatSend").disabled = off || C.busy; $("#chatInput").disabled = off; $("#chatStop").hidden = !C.busy;
  $$("#chatChips .chip").forEach(c => c.disabled = off || C.busy);
  $("#chatNote").textContent = off ? "The assistant works when this page is opened inside Claude. Every other tab works anywhere." : C.api ? "Answers come from your JyotiPath agent on the server. Birth details you change in the Birth chart tab are shared with it." : "Readings use the same calculations as the other tabs. Birth details you change in the Birth chart tab are shared with the guide.";
  const log = $("#chatLog");
  if (!C.turns.length) log.innerHTML = `<div class="empty">Ask a question about your life, a period ahead, or a good time for something new. If it needs your birth details, the guide will ask for them.</div>`;
}
function addMsg(cls, html) { const log = $("#chatLog"); if (log.querySelector(".empty")) log.innerHTML = ""; const d = document.createElement("div"); d.className = "msg " + cls; d.innerHTML = html; log.append(d); d.scrollIntoView({ block: "nearest" }); return d; }
async function ask(q) {
  const C = state.chat; if (!C.sample || C.busy || !q.trim()) return;
  C.busy = true; C.turns.push({ role: "user", content: q }); addMsg("me", `<p>${esc(q)}</p>`);
  const bubble = addMsg("bot", `<p class="dots">Thinking</p>`); renderChat();
  C.ctl = new AbortController();
  const input = [{ role: "user", content: chatInstructions() }, ...C.turns.slice(-12)];
  try {
    const r = C.api ? await askApi(C.turns.slice(-12), C.ctl.signal) : await C.sample(input, { cache: false, tools: chatTools(), signal: C.ctl.signal, onText: ({ text }) => { bubble.innerHTML = mdLite(text); bubble.scrollIntoView({ block: "nearest" }); } });
    bubble.innerHTML = mdLite(r.text); C.turns.push({ role: "assistant", content: r.text });
  } catch (e) {
    if (e && e.text && e.code !== "refused") { bubble.innerHTML = mdLite(e.text); C.turns.push({ role: "assistant", content: e.text }); }
    else { bubble.remove(); C.turns.pop(); }
    if (e && e.code !== "cancelled") { addMsg("err", `<p>${esc((e && e.detail) || CHAT_ERR[e && e.code] || CHAT_ERR.upstream_error)}</p>`); if (e.code === "not_granted" || e.code === "sampling_disabled") C.sample = null; }
  } finally { C.busy = false; C.ctl = null; renderChat(); }
}
function bindChat() {
  $("#chatForm").addEventListener("submit", e => { e.preventDefault(); const q = $("#chatInput").value; $("#chatInput").value = ""; ask(q); });
  $("#chatInput").addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#chatForm").requestSubmit(); } });
  $("#chatStop").addEventListener("click", () => state.chat.ctl && state.chat.ctl.abort());
  $("#chatChips").addEventListener("click", e => { const c = e.target.closest(".chip"); if (c && !c.disabled) ask(c.textContent); });
}

/* ---------- boot ---------- */
initChrome(); initToday(); initFind(); initChart(); bindChat();
renderToday();
route();
