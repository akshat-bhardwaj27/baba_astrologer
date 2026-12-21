/* ===== Baba Astrologer: page logic. Shares calculations and the JyotiPath tools with v1 (blocks above). ===== */
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const MOBILE = innerWidth < 760 || matchMedia("(pointer: coarse)").matches;
const THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
const PROF_KEY = "muhurta.profile", HIST_KEY = "muhurta.consults";
const SAMPLE_BIRTH = { name: "", dob: "1999-03-14", tob: "06:30", placeId: "jaipur", sample: true };
const START = nowAt(PLACES[0]);  // replaced below once a saved place is known
const state = {
  place: PLACES[0], today: { date: START.date, time: START.time },
  find: { purpose: "griha", rules: cloneRules(PURPOSES.griha.rules), from: START.date, to: addDays(START.date, 6), tFrom: "07:00", tTo: "19:00", interval: 30, avoidRahu: true, favourAbhijit: true, selected: null, more: false, result: null },
  chart: { kind: "D1", style: "south", openMd: null },
  chat: { turns: [], busy: false, ctl: null, sample: undefined, id: null },
  profile: null, zsel: -1, sky: null
};
let zw = null;
const SIGN_RANGE = i => `${i * 30}° to ${i * 30 + 30}°`;

function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 1900); }
const jread = (k, d) => { try { return JSON.parse(store.get(k) || "null") ?? d; } catch (e) { return d; } };
const jwrite = (k, v) => store.set(k, JSON.stringify(v));
const dayName = (date) => VAARA_NAMES[weekdayOf(date)];

/* ---------- sky helpers ---------- */
function skyAt(date, time, place) {
  const jd = toJD(date, hms(time), place.tz);
  const s = { Sun: sunSid(jd), Moon: moonSid(jd), Mars: planetSid("Mars", jd), Mercury: planetSid("Mercury", jd), Jupiter: planetSid("Jupiter", jd), Venus: planetSid("Venus", jd), Saturn: planetSid("Saturn", jd), Rahu: rahuSid(jd) };
  s.Ketu = norm(s.Rahu + 180); return s;
}
const nakAt = lon => { const n = Math.floor(lon / NAK); return { name: NAKSHATRA_NAMES[n], pada: Math.floor((lon % NAK) / (NAK / 4)) + 1 }; };
function naksInSign(i) {
  const by = {};
  for (let n = 0; n < 27; n++) for (let p = 0; p < 4; p++) { const mid = n * NAK + p * NAK / 4 + NAK / 8; if (Math.floor(mid / 30) === i) (by[n] = by[n] || []).push(p + 1); }
  return Object.entries(by).map(([n, ps]) => ps.length === 4 ? NAKSHATRA_NAMES[n] : `${NAKSHATRA_NAMES[n]} (pada ${ps.join(", ")})`);
}

/* ---------- time zones and place search ---------- */
const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const PLACE_KEY = "muhurta.place", XPLACES_KEY = "muhurta.places";
const ZONE_OF = { 5.5: "Asia/Kolkata", 5.75: "Asia/Kathmandu", 4: "Asia/Dubai", 8: "Asia/Singapore" };
const zoneOf = p => p.tzName || ZONE_OF[p.tz] || "";
function validZone(n) { if (!n) return false; try { new Intl.DateTimeFormat("en-US", { timeZone: n }); return true; } catch (e) { return false; } }
function zoneOffset(tz, ms) {
  const sec = Math.floor(ms / 1000) * 1000, o = {};
  for (const p of new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).formatToParts(new Date(sec))) o[p.type] = +p.value;
  return (Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute, o.second) - sec) / 3600000;
}
function offsetForLocal(tz, date, time) {
  const [y, m, d] = date.split("-").map(Number), [hh, mm] = (time || "12:00").split(":").map(Number), wall = Date.UTC(y, m - 1, d, hh, mm);
  return zoneOffset(tz, wall - zoneOffset(tz, wall) * 3600000);
}
function placeOffsetNow(p) { return (p.tzName && validZone(p.tzName)) ? zoneOffset(p.tzName, Date.now()) : p.tz; }
const fmtOff = h => { const a = Math.abs(h), hh = Math.floor(a), mm = Math.round((a - hh) * 60); return `UTC${h < 0 ? "-" : "+"}${hh}${mm ? ":" + pad(mm) : ""}`; };
const fmtCoord = (lat, lon) => `${Math.abs(lat).toFixed(3)}°${lat < 0 ? "S" : "N"} ${Math.abs(lon).toFixed(3)}°${lon < 0 ? "W" : "E"}`;
async function geoSearch(q, signal) {
  const r = await fetch(`${GEO_URL}?name=${encodeURIComponent(q)}&count=8&language=en&format=json`, { signal });
  if (!r.ok) throw new Error("lookup failed");
  const j = await r.json();
  return (j.results || []).map(x => ({ name: x.name, region: [x.admin1, x.country].filter(Boolean).join(", "), lat: x.latitude, lon: x.longitude, tzName: x.timezone }));
}
/* A search box plus manual coordinates. Returns { get, set, focus }. */
function PlacePicker(root, id, onChange) {
  root.innerHTML = `<div class="field"><label for="${id}Q">Search for a city or town</label><input id="${id}Q" type="search" autocomplete="off" placeholder="For example, Pune or Jamshedpur"></div>
  <ul class="pk-list" id="${id}L" hidden></ul>
  <p class="hint" id="${id}M" aria-live="polite">Only the name you type is sent to Open-Meteo, a free lookup service. Birth dates and times are not.</p>
  <details class="pk-manual" id="${id}D"><summary>Enter coordinates yourself</summary>
    <div class="two">
      <div class="field"><label for="${id}Lat">Latitude</label><input id="${id}Lat" type="number" step="0.0001" min="-90" max="90" placeholder="26.9124"></div>
      <div class="field"><label for="${id}Lon">Longitude</label><input id="${id}Lon" type="number" step="0.0001" min="-180" max="180" placeholder="75.7873"></div>
      <div class="field"><label for="${id}Zone">Time zone name</label><input id="${id}Zone" type="text" list="${id}Zones" placeholder="Asia/Kolkata" autocomplete="off"></div>
      <div class="field"><label for="${id}Off">UTC offset (optional)</label><input id="${id}Off" type="number" step="0.25" min="-12" max="14" placeholder="from the time zone"></div>
    </div>
    <datalist id="${id}Zones"></datalist>
    <p class="hint">North and east are positive. An offset you enter here is used instead of the time zone name.</p>
  </details>
  <p class="pk-chosen" id="${id}C" aria-live="polite"></p>`;
  const q = $(`#${id}Q`), list = $(`#${id}L`), msg = $(`#${id}M`), det = $(`#${id}D`), chosen = $(`#${id}C`);
  const f = { lat: $(`#${id}Lat`), lon: $(`#${id}Lon`), zone: $(`#${id}Zone`), off: $(`#${id}Off`) };
  let name = "", region = "", ctl = null, timer = 0, zonesLoaded = false;
  const HINT = msg.textContent;
  const say = (t) => { msg.textContent = t || HINT; };
  const loadZones = () => { if (zonesLoaded) return; zonesLoaded = true; try { $(`#${id}Zones`).innerHTML = (Intl.supportedValuesOf ? Intl.supportedValuesOf("timeZone") : []).map(z => `<option value="${z}">`).join(""); } catch (e) { } };
  function show(items, heading) {
    list.innerHTML = (heading ? `<li class="pg">${esc(heading)}</li>` : "") + items.map((p, i) => `<li><button type="button" data-i="${i}"><span class="pn">${esc(p.name)}</span><span class="pr">${esc(p.region || "")}</span></button></li>`).join("");
    list.hidden = !items.length; list._items = items;
  }
  function describe() {
    const lat = f.lat.value, lon = f.lon.value;
    if (lat === "" || lon === "") { chosen.textContent = ""; return; }
    const z = f.zone.value.trim(), o = f.off.value;
    const tz = o !== "" ? fmtOff(+o) + " (entered)" : validZone(z) ? `${z}, ${fmtOff(zoneOffset(z, Date.now()))} now` : "time zone needed";
    chosen.textContent = `${name ? "Selected: " + name + (region ? ", " + region : "") + ". " : "Using the coordinates entered. "}${fmtCoord(+lat, +lon)}, ${tz}.`;
  }
  function pick(p) {
    name = p.name; region = p.region || ""; f.lat.value = (+p.lat).toFixed(4); f.lon.value = (+p.lon).toFixed(4); f.zone.value = zoneOf(p); f.off.value = "";
    q.value = ""; list.hidden = true; say(); describe(); onChange && onChange();
  }
  const local = text => PLACES.filter(p => !text || placeLabel(p).toLowerCase().includes(text.toLowerCase())).slice(0, 6);
  async function run() {
    const text = q.value.trim(); if (ctl) ctl.abort();
    if (text.length < 2) { show(local(text), text ? "" : "Common places"); say(); return; }
    show(local(text), "Common places"); ctl = new AbortController(); say("Searching…");
    try {
      const rem = await geoSearch(text, ctl.signal), have = local(text), seen = p => `${p.lat.toFixed(1)},${p.lon.toFixed(1)}`, keys = new Set(have.map(seen));
      const items = have.concat(rem.filter(p => !keys.has(seen(p))));
      show(items, ""); say(items.length ? `${items.length} place${items.length === 1 ? "" : "s"} found. Choose one.` : "No match. Check the spelling, or enter the coordinates yourself."); if (!items.length) det.open = true;
    } catch (e) {
      if (e.name === "AbortError") return;
      say("Online city search is not available right now. Choose a common place, or enter the coordinates yourself."); det.open = true;
    }
  }
  q.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 280); });
  q.addEventListener("focus", () => { loadZones(); if (!q.value) run(); });
  q.addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); const b = list.querySelector("button"); if (b) b.click(); }
    else if (e.key === "ArrowDown") { const b = list.querySelector("button"); if (b) { e.preventDefault(); b.focus(); } }
    else if (e.key === "Escape" && !list.hidden) { e.stopPropagation(); list.hidden = true; }
  });
  list.addEventListener("click", e => { const b = e.target.closest("button[data-i]"); if (b) pick(list._items[+b.dataset.i]); });
  list.addEventListener("keydown", e => {
    const bs = [...list.querySelectorAll("button")], i = bs.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); (bs[i + 1] || bs[i]).focus(); } else if (e.key === "ArrowUp") { e.preventDefault(); (i > 0 ? bs[i - 1] : q).focus(); }
  });
  Object.values(f).forEach(el => { el.addEventListener("focus", loadZones); el.addEventListener("input", () => { name = ""; region = ""; describe(); onChange && onChange(); }); });
  return {
    get() { const lat = f.lat.value, lon = f.lon.value; if (lat === "" || lon === "") return null; return { name, region, lat: +lat, lon: +lon, zone: f.zone.value.trim(), off: f.off.value === "" ? null : +f.off.value }; },
    set(p) { name = p.name || ""; region = p.region || ""; f.lat.value = p.lat ?? ""; f.lon.value = p.lon ?? ""; f.zone.value = p.zone || ""; f.off.value = p.off ?? ""; q.value = ""; list.hidden = true; say(); describe(); },
    focus() { q.focus(); }
  };
}
/* Turn picker output into a place the calculators can use at a given local moment. */
function pickerToPlace(g, date, time) {
  if (!g) return { error: "Search for a city, or open Enter coordinates yourself." };
  if (!(g.lat >= -90 && g.lat <= 90 && g.lon >= -180 && g.lon <= 180)) return { error: "Latitude must be between -90 and 90, and longitude between -180 and 180." };
  let tz;
  if (g.off != null) { if (!(g.off >= -12 && g.off <= 14)) return { error: "The UTC offset must be between -12 and 14." }; tz = g.off; }
  else if (!g.zone) return { error: "Add a time zone name such as Asia/Kolkata, or a UTC offset." };
  else if (!validZone(g.zone)) return { error: "That time zone name is not recognised. Use a name like Asia/Kolkata, or enter a UTC offset." };
  else tz = date ? offsetForLocal(g.zone, date, time) : zoneOffset(g.zone, Date.now());
  return { place: { name: (g.name || "Custom place").slice(0, 60), region: g.region || "", lat: g.lat, lon: g.lon, tz, tzName: g.off != null ? "" : g.zone } };
}

/* ---------- profile and history (this device only) ---------- */
state.profile = jread(PROF_KEY, null);
function birthInput() {
  const p = state.profile; if (!p || !p.dob || !p.tob) return null;
  const place = p.placeId === "custom" ? { name: p.placeName || "Custom place", lat: +p.lat, lon: +p.lon, tz: (p.tzOff != null && p.tzOff !== "") ? +p.tzOff : validZone(p.tzName) ? offsetForLocal(p.tzName, p.dob, p.tob) : +p.tz, tzName: p.tzName || "" } : PLACES.find(x => x.id === p.placeId);
  if (!place || ![place.lat, place.lon, place.tz].every(Number.isFinite)) return null;
  return { dob: p.dob, tob: p.tob.length === 5 ? p.tob + ":00" : p.tob, place, name: p.name || "", sample: !!p.sample };
}
let chartMemo = { k: "", v: null };
function myChart() {
  const b = birthInput(); if (!b) return null; const k = JSON.stringify([b.dob, b.tob, b.place]);
  if (chartMemo.k !== k) chartMemo = { k, v: calcChart(b.dob, b.tob, b.place) }; return chartMemo.v;
}
const birthLabel = b => `${fmtDateY(b.dob)}, ${b.tob.slice(0, 5)}, ${b.place.name}`;
function refreshProfileUi() {
  const b = birthInput(); $("#profDot").hidden = !!b;
  renderKundli(); renderGrahas(); renderZInfo(); renderWho();
}
let pkProfile = null;
function openProfile() {
  const d = $("#profDlg"), p = state.profile || {};
  $("#pName").value = p.name || ""; $("#pDob").value = p.dob || ""; $("#pTob").value = p.tob || "";
  $("#pPlace").value = p.placeId || "jaipur"; $("#pCustom").hidden = $("#pPlace").value !== "custom";
  if (p.placeId === "custom") pkProfile.set({ name: p.placeName, region: p.placeRegion, lat: p.lat, lon: p.lon, zone: p.tzName, off: p.tzOff }); else pkProfile.set({});
  d.dataset.sample = p.sample ? "1" : ""; $("#pNote").textContent = p.sample ? "These are sample details for trying the page. Replace them with your own." : "";
  d.showModal(); $("#pDob").focus();
}
function initProfile() {
  $("#pPlace").innerHTML = PLACES.map(p => `<option value="${p.id}">${esc(placeLabel(p))}</option>`).join("") + `<option value="custom">Another place (search or enter coordinates)</option>`;
  pkProfile = PlacePicker($("#pCustom"), "pk", () => { $("#profDlg").dataset.sample = ""; $("#pNote").textContent = ""; });
  $("#pPlace").addEventListener("change", () => { $("#pCustom").hidden = $("#pPlace").value !== "custom"; $("#profDlg").dataset.sample = ""; if (!$("#pCustom").hidden) pkProfile.focus(); });
  $$("#profForm input").forEach(i => i.addEventListener("input", () => { $("#profDlg").dataset.sample = ""; $("#pNote").textContent = ""; }));
  $("#profBtn").addEventListener("click", openProfile);
  $("#profClose").addEventListener("click", () => $("#profDlg").close());
  $("#pSample").addEventListener("click", () => {
    $("#pDob").value = SAMPLE_BIRTH.dob; $("#pTob").value = SAMPLE_BIRTH.tob; $("#pPlace").value = SAMPLE_BIRTH.placeId; $("#pCustom").hidden = true;
    $("#profDlg").dataset.sample = "1"; $("#pNote").textContent = "Sample details filled in. Save to try the chart, or replace them with your own.";
  });
  $("#profForm").addEventListener("submit", e => {
    e.preventDefault();
    const dob = $("#pDob").value, tob = $("#pTob").value, pl = $("#pPlace").value;
    if (!dob || !tob) { $("#pNote").textContent = "Enter both a date and a time of birth to draw the chart."; return; }
    const prof = { name: $("#pName").value.trim(), dob, tob, placeId: pl, sample: $("#profDlg").dataset.sample === "1" };
    if (pl === "custom") {
      const res = pickerToPlace(pkProfile.get(), dob, tob); if (res.error) { $("#pNote").textContent = res.error; return; }
      const g = pkProfile.get(), pl2 = res.place;
      Object.assign(prof, { lat: pl2.lat, lon: pl2.lon, tz: pl2.tz, tzName: g.off != null ? "" : g.zone, tzOff: g.off, placeName: pl2.name, placeRegion: pl2.region });
    }
    state.profile = prof; jwrite(PROF_KEY, prof); $("#profDlg").close(); refreshProfileUi(); toast("Birth details saved on this device");
  });
  let armed = 0;
  $("#pClear").addEventListener("click", e => {
    if (!armed) { armed = 1; e.target.textContent = "Click again to delete"; setTimeout(() => { armed = 0; e.target.textContent = "Clear my data"; }, 3000); return; }
    armed = 0; e.target.textContent = "Clear my data"; state.profile = null; try { localStorage.removeItem(PROF_KEY); localStorage.removeItem(HIST_KEY); } catch (_) { }
    newConsult(); $("#profDlg").close(); refreshProfileUi(); renderHist(); toast("Profile and consultations deleted");
  });
  $("#profDlg").addEventListener("click", e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
}

/* ---------- consultation history ---------- */
const consults = () => jread(HIST_KEY, []);
function saveConsult() {
  const C = state.chat; if (!C.turns.length) return; const all = consults(); let c = all.find(x => x.id === C.id);
  if (!c) { c = { id: C.id = "c" + Date.now().toString(36), ts: Date.now(), title: C.turns.find(t => t.role === "user").content.slice(0, 90) }; all.unshift(c); }
  c.turns = C.turns.slice(-24); c.ts = Date.now(); jwrite(HIST_KEY, all.slice(0, 20)); renderHist();
}
function renderHist() {
  const all = consults(); $("#histDot").hidden = !all.length;
  $("#histList").innerHTML = all.length ? all.map(c => `<li class="${c.id === state.chat.id ? "cur" : ""}"><div class="q">${esc(c.title)}</div><div class="muted small">${esc(new Date(c.ts).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))} · ${c.turns.length} messages</div><div class="row"><button class="btn sm" type="button" data-open="${c.id}">Open</button><button class="btn sm" type="button" data-del="${c.id}">Delete</button></div></li>`).join("") : `<li class="muted">No consultations yet. Ask the astrologer a question and it will appear here.</li>`;
}
function newConsult() { const C = state.chat; if (C.busy && C.ctl) C.ctl.abort(); C.turns = []; C.id = null; C.busy = false; $("#chatLog").innerHTML = ""; renderChat(); renderHist(); }
function openConsult(id) {
  const c = consults().find(x => x.id === id); if (!c) return; newConsult(); const C = state.chat; C.id = c.id; C.turns = c.turns.slice();
  $("#chatLog").innerHTML = C.turns.map(t => t.role === "user" ? `<div class="msg me"><p>${esc(t.content)}</p></div>` : `<div class="msg bot">${mdLite(t.content)}</div>`).join(""); renderChat(); renderHist();
}
function initHist() {
  const d = $("#histDlg");
  $("#histBtn").addEventListener("click", () => { renderHist(); d.showModal(); });
  $("#histClose").addEventListener("click", () => d.close());
  d.addEventListener("click", e => { if (e.target === d) d.close(); });
  $("#histNew").addEventListener("click", () => { newConsult(); d.close(); $("#consult").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" }); });
  $("#histClear").addEventListener("click", () => { try { localStorage.removeItem(HIST_KEY); } catch (_) { } newConsult(); renderHist(); toast("Consultations deleted"); });
  $("#histList").addEventListener("click", e => {
    const o = e.target.closest("[data-open]"), x = e.target.closest("[data-del]");
    if (o) { openConsult(o.dataset.open); d.close(); $("#consult").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" }); }
    else if (x) { const keep = consults().filter(c => c.id !== x.dataset.del); jwrite(HIST_KEY, keep); if (state.chat.id === x.dataset.del) newConsult(); renderHist(); }
  });
}

/* ---------- Today and its dependents ---------- */
function renderToday() { renderTodayCore(); afterToday(); paintLive(); }
function afterToday() {
  const s = state.today; state.sky = skyAt(s.date, s.time, state.place);
  $$("#todayLimbs .limb, #todayHero .verdict, #todayHero .sky").forEach(l => l.classList.add("tilt", "gb"));
  renderGrahas(); renderZInfo(); if (zw) zw.setSky(state.sky);
}
function updateNow() {
  const n = nowAt(state.place), p = calcPanchang(n.date, n.time, state.place), w = p.windows, sky = skyAt(n.date, n.time, state.place);
  const it = (k, sa, v) => `<div><div class="k">${k}<span lang="hi">${sa}</span></div><div class="v">${esc(v)}</div></div>`;
  $("#nowBar").innerHTML = it("Tithi", "तिथि", `${p.tithi.name}, ${p.tithi.paksha}`) + it("Nakshatra", "नक्षत्र", p.nakshatra.name) + it("Sun in", "सूर्य", Art.SIGNS[Math.floor(sky.Sun / 30)].en) + it("Moon in", "चन्द्र", Art.SIGNS[Math.floor(sky.Moon / 30)].en) + it("Rahu Kalam", "राहु", `${fmtMin(w.rahu.start)} to ${fmtMin(w.rahu.end)}`) +
    `<div class="cap">Live for ${esc(state.place.name)}, ${DAY_ABBR[weekdayOf(n.date)]} ${n.time}. Calculated in your browser.</div>`;
  if (Cosmos.state.ok) Cosmos.setSky({ Sun: sky.Sun, Moon: sky.Moon });
}

/* ---------- live clock: the Panchang follows the real time until you choose another moment ---------- */
state.live = true;
let lastMin = "";
function paintLive() {
  const live = state.live; $("#livePill").dataset.live = live ? "1" : "0"; $("#livePillText").textContent = live ? "Live" : "Chosen moment";
  const b = $("#tNow"); b.textContent = live ? "Live now" : "Back to live"; b.disabled = live; b.setAttribute("aria-pressed", String(live));
  $("#liveWhere").textContent = live ? `Following the clock in ${state.place.name}. Everything below updates by itself.` : `Showing ${fmtDateY(state.today.date)}, ${state.today.time}. Choose Back to live to follow the clock again.`;
}
function liveTick() {
  const d = new Date(Date.now() + placeOffsetNow(state.place) * 3600000), hm = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  $("#liveClock").textContent = `${hm}:${pad(d.getUTCSeconds())}`;
  const iso = d.toISOString().slice(0, 10); $("#liveDay").textContent = `${DAY_ABBR[weekdayOf(iso)]} ${fmtDateY(iso).replace(/^\w+\s/, "")}, ${state.place.name}`;
  if (hm === lastMin || document.hidden) return; lastMin = hm;
  if (state.place.tzName) state.place.tz = placeOffsetNow(state.place);
  updateNow();
  if (state.live) { const n = nowAt(state.place); state.today.date = n.date; state.today.time = n.time; renderToday(); }
}
function initLive() {
  const off = () => { if (state.live) { state.live = false; paintLive(); } };
  ["tDate", "tTime", "tSlider"].forEach(id => { $("#" + id).addEventListener("input", off); $("#" + id).addEventListener("change", off); });
  ["tPrev", "tNext"].forEach(id => $("#" + id).addEventListener("click", off));
  $("#tNow").addEventListener("click", () => { state.live = true; lastMin = ""; liveTick(); renderToday(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { lastMin = ""; liveTick(); } });
  liveTick(); setInterval(liveTick, 1000);
}

/* ---------- Navagraha ---------- */
const GLOW = { Sun: "rgba(255,180,70,.7)", Moon: "rgba(200,215,255,.55)", Mars: "rgba(230,110,70,.6)", Mercury: "rgba(190,200,170,.5)", Jupiter: "rgba(240,190,130,.6)", Venus: "rgba(250,225,160,.6)", Saturn: "rgba(225,195,130,.55)", Rahu: "rgba(140,120,220,.6)", Ketu: "rgba(220,150,110,.5)" };
const orbCache = {};
function orbStyle(k) { return `--glow:${GLOW[k]};${orbCache[k] ? `background-image:url(${orbCache[k]})` : "background-color:#1b2248"}`; }
function buildOrbs() {
  const keys = Art.GRAHAS.map(g => g.key); let i = 0;
  (function next() {
    if (i >= keys.length) return; const k = keys[i++];
    try { orbCache[k] = Art.planetUrl(k, 256); $$(`.orb[data-k="${k}"]`).forEach(o => { o.style.backgroundImage = `url(${orbCache[k]})`; }); if (k === "Venus") $("#sat1").style.backgroundImage = `url(${orbCache[k]})`; if (k === "Moon") $("#sat2").style.backgroundImage = `url(${orbCache[k]})`; } catch (e) { }
    setTimeout(next, 30);
  })();
}
function renderGrahas() {
  const sky = state.sky; if (!sky) return; const ch = myChart(), lagna = ch ? ch.lagna.sign : null, lord = VAARA_LORD[weekdayOf(state.today.date)];
  $("#skyNote").innerHTML = `<span>Sky for ${esc(fmtDateY(state.today.date))}, ${state.today.time} in ${esc(state.place.name)}.</span><a href="#panchang">Change the moment</a>${ch ? "" : '<button class="btn sm" type="button" id="gAdd">Add birth details to see houses</button>'}`;
  $("#grahas").innerHTML = Art.GRAHAS.map(g => {
    const lon = sky[g.key], sign = Math.floor(lon / 30), nk = nakAt(lon), own = Object.entries(SIGN_LORDS).filter(([, l]) => l === g.key).map(([s]) => s);
    const house = lagna != null ? (sign - lagna + 12) % 12 + 1 : null, node = g.key === "Rahu" || g.key === "Ketu";
    return `<article class="graha tilt gb${g.key === lord ? " today" : ""}"><div class="orb${g.key === "Saturn" ? " ring" : ""}${node ? " shadow" : ""}" data-k="${g.key}" style="${orbStyle(g.key)}"></div>
      <div class="gt"><h3>${g.sa} <span lang="hi">${g.dev}</span></h3><p class="now num">${Art.SIGNS[sign].en} ${(lon % 30).toFixed(1)}°, ${nk.name} pada ${nk.pada}</p>
      <p class="sig">${g.sig}</p><p class="rules">${node ? "A lunar node, a shadow point with no sign of its own." : `Rules ${own.join(" and ")}.`}${house ? ` House ${house} from your Lagna.` : ""}</p>${g.key === lord ? '<span class="pill good tag">Lord of the day</span>' : ""}</div></article>`;
  }).join("");
}

/* ---------- Zodiac ---------- */
function renderZInfo() {
  const el = $("#zInfo"), sky = state.sky, i = state.zsel; if (!sky) return;
  const sunS = Math.floor(sky.Sun / 30), moonS = Math.floor(sky.Moon / 30);
  $$("#zChips .chip").forEach(c => c.setAttribute("aria-pressed", +c.dataset.i === i));
  if (i < 0) { el.innerHTML = `<h2>Choose a sign</h2><p class="muted">Select a sign on the wheel or below it. For the moment set in Panchang, the Sun is in <b>${Art.SIGNS[sunS].en}</b> and the Moon is in <b>${Art.SIGNS[moonS].en}</b>.</p><p class="muted small">Signs here are sidereal (Lahiri), the way Vedic charts are drawn, so they sit about 24 degrees behind the tropical signs of Western astrology.</p>`; return; }
  const S = Art.SIGNS[i], lord = SIGN_LORDS[S.en], ch = myChart(), lagna = ch ? ch.lagna.sign : null;
  const here = Art.GRAHAS.filter(g => Math.floor(sky[g.key] / 30) === i).map(g => `<span class="pill ${g.key === lord ? "good" : ""}">${g.sa} ${(sky[g.key] % 30).toFixed(1)}°</span>`).join("");
  const house = lagna != null ? (i - lagna + 12) % 12 + 1 : null;
  el.innerHTML = `<div class="big"><b lang="hi">${S.dev}</b><h3>${S.en}</h3><span class="muted">${S.sa}</span></div>
    <dl><dt>Ruler</dt><dd>${lord}</dd><dt>Element</dt><dd>${S.el}</dd><dt>Quality</dt><dd>${S.mod}</dd><dt>Spans</dt><dd class="num">${SIGN_RANGE(i)} of the sidereal zodiac</dd>
    <dt>Nakshatras</dt><dd>${naksInSign(i).map(esc).join(", ")}</dd><dt>Passing through</dt><dd><div class="pls">${here || '<span class="muted">No planet in this sign at the moment set above.</span>'}</div></dd>
    ${house ? `<dt>In your chart</dt><dd>House ${house} from your Lagna: ${RULES.house_meanings[String(house)].slice(0, 3).join(", ")}</dd>` : ""}</dl>
    <div class="row"><button class="btn primary" type="button" id="zAsk">Ask the astrologer about ${S.en}</button>${house ? "" : '<button class="btn" type="button" id="zAdd">Add birth details</button>'}</div>`;
}
function selectSign(i, fromWheel) { state.zsel = i; if (zw && !fromWheel) zw.select(i, true); renderZInfo(); }
function initZodiac() {
  $("#zChips").innerHTML = Art.SIGNS.map((s, i) => `<button class="chip" type="button" data-i="${i}" aria-pressed="false">${s.en}<small lang="hi">${s.dev}</small></button>`).join("");
  $("#zChips").addEventListener("click", e => { const c = e.target.closest(".chip"); if (c) selectSign(+c.dataset.i); });
  $("#zInfo").addEventListener("click", e => {
    if (e.target.closest("#zAsk")) { const S = Art.SIGNS[state.zsel]; $("#chatInput").value = `What does ${S.en} mean for me, and how are the planets moving through it now?`; $("#consult").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" }); setTimeout(() => $("#chatInput").focus({ preventScroll: true }), 500); }
    if (e.target.closest("#zAdd")) openProfile();
  });
  const tip = $("#zTip");
  const onHover = (info, x, y) => {
    if (!info) { tip.hidden = true; return; }
    if (info.kind === "sign") { const S = Art.SIGNS[info.i]; tip.textContent = `${S.dev} ${S.en}, ruled by ${SIGN_LORDS[S.en]}`; }
    else { const g = Art.GRAHAS.find(q => q.key === info.key), lon = state.sky[info.key]; tip.textContent = `${g.sa}: ${Art.SIGNS[Math.floor(lon / 30)].en} ${(lon % 30).toFixed(1)}°`; }
    tip.hidden = false; tip.style.left = Math.min(x + 14, innerWidth - 250) + "px"; tip.style.top = (y + 16) + "px";
  };
  const host = $("#zStage"); let started = false;
  const start = async () => {
    if (started) return; started = true; const three = await threeP;
    const opts = { reduced: REDUCED, mobile: MOBILE, onSelect: i => selectSign(i, true), onHover };
    if (three && Cosmos.state.ok !== false && Cosmos.supported()) {
      try { zw = ZWheel.create(host, { ...opts, onLost: () => { $$(".zcanvas", host).forEach(c => c.remove()); zw = ZWheel.createSvg(host, opts); zw.setSky(state.sky); zw.select(state.zsel); } }); } catch (e) { zw = null; }
    }
    if (!zw) { zw = ZWheel.createSvg(host, opts); $("#zHint").textContent = "Select a sign."; }
    zw.setSky(state.sky); if (state.zsel >= 0) zw.select(state.zsel, false); zw.setActive(host._inView !== false);
  };
  new IntersectionObserver(es => es.forEach(en => { host._inView = en.isIntersecting; if (en.isIntersecting) start(); if (zw) zw.setActive(en.isIntersecting); }), { rootMargin: "240px" }).observe(host);
}

/* ---------- Kundli ---------- */
function renderKundliEmpty(out) {
  out.innerHTML = `<div class="panel" style="text-align:center;display:grid;gap:14px;justify-items:center;padding:36px 20px">${Art.mandalaSvg().replace('class="mandala', 'style="width:120px;color:var(--gold)" class="mandala')}<h2 style="margin:0">Add your birth details</h2><p class="muted" style="max-width:52ch">Your date, time and place of birth draw the chart, the planetary positions and the dasha timeline. They stay in this browser.</p><div class="row" style="justify-content:center"><button class="btn primary" type="button" id="kAdd">Add birth details</button><button class="btn" type="button" id="kSample">Try sample details</button></div></div>`;
}
function kundliHead(b) {
  return `<div class="panel row" style="justify-content:space-between;align-items:center"><div><b style="font-family:var(--font-display);font-size:22px;font-weight:400">${esc(b.name || "Your chart")}</b> ${b.sample ? '<span class="pill accent">Sample details</span>' : ""}<div class="muted small num">${esc(birthLabel(b))}</div></div><button class="btn sm" type="button" id="kEdit">Edit birth details</button></div>`;
}
/*__RENDER_CHART__*/
function initKundli() {
  $("#kundliOut").addEventListener("click", e => {
    const k = e.target.closest("[data-kind]"), st = e.target.closest("[data-style]"), md = e.target.closest("[data-md]");
    if (e.target.closest("#kAdd") || e.target.closest("#kEdit")) return openProfile();
    if (e.target.closest("#kSample")) { state.profile = { ...SAMPLE_BIRTH }; jwrite(PROF_KEY, state.profile); refreshProfileUi(); return toast("Sample details loaded. Replace them with yours any time."); }
    if (k) { state.chart.kind = k.dataset.kind; renderKundli(); } else if (st) { state.chart.style = st.dataset.style; renderKundli(); }
    else if (md) { const i = +md.dataset.md; state.chart.openMd = state.chart.openMd === i ? -1 : i; renderKundli(); }
  });
  $("#skyNote").addEventListener("click", e => { if (e.target.closest("#gAdd")) openProfile(); });
}
const renderKundli = renderChart;

/* ---------- consultation chamber ---------- */
function sessionData() {
  const n = nowAt(state.place), pl = state.place, b = birthInput();
  return { now: { date: n.date, time: n.time }, place: { name: pl.name, latitude: pl.lat, longitude: pl.lon, timezone: pl.tz },
    birth: b ? { date_of_birth: b.dob, time_of_birth: b.tob, place_name: b.place.name, latitude: b.place.lat, longitude: b.place.lon, timezone: b.place.tz } : null };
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
const CHAT_ERR = { not_granted: "Claude access was declined for this page, so the assistant is off.", rate_limited: "You have reached a usage limit. Try again in a little while.", session_expired: "Your session expired. Reload the page and sign in again.", upstream_error: "The connection dropped. Send the question again.", empty_completion: "No answer came back. Try rewording the question.", refused: "That question could not be answered. Try asking it differently.", prompt_too_large: "The conversation got too long. Start a new consultation.", tools_unavailable: "The assistant needs tool support that this viewer does not have." };
function renderWho() {
  const b = birthInput();
  $("#chatWho").innerHTML = b ? `<span>Reading for <b>${esc(b.name || "you")}</b>, born ${esc(birthLabel(b))}</span>${b.sample ? '<span class="pill accent">Sample details</span>' : ""}<button class="btn sm" type="button" id="wEdit">Change</button>` : `<span>No birth details yet. Readings about your life need them.</span><button class="btn sm" type="button" id="wEdit">Add birth details</button>`;
}
async function initChat() {
  const C = state.chat;
  $("#chatChips").innerHTML = SUGGEST.map(q => `<button class="chip" type="button">${esc(q)}</button>`).join("");
  if (window.MUHURTA_API) { C.api = window.MUHURTA_API; C.sample = true; return renderChat(); }
  C.sample = null; $("#chatNote").textContent = "Connecting to Claude";
  try { if (window.claude && window.claude.use) C.sample = await window.claude.use("sample"); } catch (e) { C.sample = null; }
  renderChat();
}
function renderChat() {
  const C = state.chat, off = !C.sample;
  $("#chatSend").disabled = off || C.busy; $("#chatInput").disabled = off; $("#chatStop").hidden = !C.busy; $("#chamber").dataset.state = C.busy ? "think" : "idle";
  $$("#chatChips .chip").forEach(c => c.disabled = off || C.busy);
  $("#chatNote").textContent = off ? "The astrologer is not available in this view. Everything else on this page still works." : C.api ? "Answers are written by an AI guide from real calculations of your chart and today's sky. When you ask, your question and saved birth details are sent to the AI service to write the reply. This site does not store them." : "Answers come from Claude, using the same calculations as the rest of this page and your saved birth details.";
  if (!C.turns.length && !$("#chatLog").children.length) $("#chatLog").innerHTML = `<div class="empty">Ask a question about your life, a period ahead, or a good time for something new. If a reading needs your birth details, the guide will ask for them.</div>`;
}
function addMsg(cls, html) { const log = $("#chatLog"); if (log.querySelector(".empty")) log.innerHTML = ""; const d = document.createElement("div"); d.className = "msg " + cls; d.innerHTML = html; log.append(d); log.scrollTop = log.scrollHeight; return d; }
function typeInto(el, text, signal) {
  return new Promise(res => {
    if (REDUCED || text.length < 40) { el.innerHTML = mdLite(text); return res(); }
    const total = Math.min(2600, 500 + text.length * 7), t0 = performance.now(); el.classList.add("caret");
    (function tick(now) {
      if (signal && signal.aborted) { el.classList.remove("caret"); el.innerHTML = mdLite(text); return res(); }
      const k = Math.min(1, (now - t0) / total), n = Math.floor(text.length * k); el.innerHTML = mdLite(text.slice(0, n)); $("#chatLog").scrollTop = $("#chatLog").scrollHeight;
      if (k < 1) requestAnimationFrame(tick); else { el.classList.remove("caret"); el.innerHTML = mdLite(text); res(); }
    })(t0);
  });
}
async function ask(q) {
  const C = state.chat; if (!C.sample || C.busy || !q.trim()) return;
  C.busy = true; C.turns.push({ role: "user", content: q }); addMsg("me", `<p>${esc(q)}</p>`);
  const bubble = addMsg("bot", `<p class="dots">Reading the sky</p>`); renderChat();
  C.ctl = new AbortController();
  const input = [{ role: "user", content: chatInstructions() }, ...C.turns.slice(-12)];
  try {
    if (C.api) { const r = await askApi(C.turns.slice(-12), C.ctl.signal); await typeInto(bubble, r.text, C.ctl.signal); C.turns.push({ role: "assistant", content: r.text }); }
    else { const r = await C.sample(input, { cache: false, tools: chatTools(), signal: C.ctl.signal, onText: ({ text }) => { bubble.classList.add("caret"); bubble.innerHTML = mdLite(text); $("#chatLog").scrollTop = $("#chatLog").scrollHeight; } }); bubble.classList.remove("caret"); bubble.innerHTML = mdLite(r.text); C.turns.push({ role: "assistant", content: r.text }); }
    saveConsult();
  } catch (e) {
    bubble.classList.remove("caret");
    if (e && e.text && e.code !== "refused") { bubble.innerHTML = mdLite(e.text); C.turns.push({ role: "assistant", content: e.text }); saveConsult(); }
    else { bubble.remove(); C.turns.pop(); }
    if (e && e.code !== "cancelled") { addMsg("err", `<p>${esc((e && e.detail) || CHAT_ERR[e && e.code] || CHAT_ERR.upstream_error)}</p>`); if (e.code === "not_granted" || e.code === "sampling_disabled") C.sample = null; }
  } finally { C.busy = false; C.ctl = null; renderChat(); }
}
function bindChat() {
  $("#chatForm").addEventListener("submit", e => { e.preventDefault(); const q = $("#chatInput").value; $("#chatInput").value = ""; ask(q); });
  $("#chatInput").addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#chatForm").requestSubmit(); } });
  $("#chatStop").addEventListener("click", () => state.chat.ctl && state.chat.ctl.abort());
  $("#chatChips").addEventListener("click", e => { const c = e.target.closest(".chip"); if (c && !c.disabled) ask(c.textContent); });
  $("#chatWho").addEventListener("click", e => { if (e.target.closest("#wEdit")) openProfile(); });
}

/* ---------- interaction polish ---------- */
function initTilt() {
  if (REDUCED || !matchMedia("(hover: hover) and (pointer: fine)").matches) return; let cur = null;
  const reset = el => { el.classList.remove("t-on"); el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); };
  document.addEventListener("pointermove", e => {
    const el = e.target.closest && e.target.closest(".tilt"); if (cur && cur !== el) reset(cur); cur = el; if (!el) return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.classList.add("t-on"); el.style.setProperty("--ry", ((x - .5) * 9).toFixed(2) + "deg"); el.style.setProperty("--rx", ((.5 - y) * 7).toFixed(2) + "deg"); el.style.setProperty("--mx", (x * 100).toFixed(0) + "%"); el.style.setProperty("--my", (y * 100).toFixed(0) + "%");
  }, { passive: true });
  document.addEventListener("pointerleave", () => { if (cur) { reset(cur); cur = null; } });
}
function initReveal() {
  if (REDUCED) return; const els = $$(".rv").filter(e => e.getBoundingClientRect().top > innerHeight * .95); els.forEach(e => e.classList.add("pre"));
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.remove("pre"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -6% 0px" });
  els.forEach(e => io.observe(e)); let touched = false; addEventListener("scroll", () => { touched = true; }, { once: true, passive: true });
  setTimeout(() => { if (!touched) els.forEach(e => e.classList.remove("pre")); }, 3000);
}
function initSpy() {
  const secs = $$("main > section"), links = $$("#navLinks a"); let tick = false;
  const run = () => { tick = false; if (document.body.classList.contains("on-owner")) return; let cur = null; for (const s of secs) if (s.getBoundingClientRect().top < innerHeight * .4) cur = s.id; links.forEach(a => { if (a.getAttribute("href") === "#" + cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); };
  addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true }); run();
}
function initChrome() {
  const sel = $("#placeSel"); let extras = jread(XPLACES_KEY, []).filter(p => p && p.id && Number.isFinite(p.lat) && Number.isFinite(p.lon) && Number.isFinite(p.tz));
  const all = () => PLACES.concat(extras);
  const fill = () => { sel.innerHTML = all().map(p => `<option value="${p.id}">${esc(placeLabel(p))}</option>`).join("") + `<option value="__more">Another city…</option>`; sel.value = state.place.id; };
  const apply = p => { state.place = p; sel.value = p.id; jwrite(PLACE_KEY, p.id); state.find.result = null; if (state.live) { const n = nowAt(p); state.today.date = n.date; state.today.time = n.time; } lastMin = ""; renderToday(); runFind(); updateNow(); renderWho(); liveTick(); };
  const saved = jread(PLACE_KEY, null), start = all().find(p => p.id === saved); if (start) state.place = start;
  { const n = nowAt(state.place); state.today.date = n.date; state.today.time = n.time; state.find.from = n.date; state.find.to = addDays(n.date, 6); }
  fill();
  const dlg = $("#placeDlg"), pk = PlacePicker($("#plPicker"), "pl", () => { $("#plNote").textContent = ""; });
  sel.addEventListener("change", () => {
    if (sel.value === "__more") { sel.value = state.place.id; pk.set({}); dlg.showModal(); pk.focus(); return; }
    apply(all().find(p => p.id === sel.value));
  });
  $("#plClose").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  $("#plUse").addEventListener("click", () => {
    const res = pickerToPlace(pk.get(), null, null); if (res.error) { $("#plNote").textContent = res.error; return; }
    const p = Object.assign({ id: "x" + Math.round(res.place.lat * 1000) + "_" + Math.round(res.place.lon * 1000) }, res.place);
    extras = extras.filter(x => x.id !== p.id); extras.push(p); extras = extras.slice(-4); jwrite(XPLACES_KEY, extras); fill(); dlg.close(); apply(p); toast("Place changed to " + p.name);
  });
}


/* ---------- founder page, routing, loading screen ---------- */
const ICON = {
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>',
  github: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>',
  web: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.93 9h-3.05a15.6 15.6 0 0 0-1.4-6.02A8.03 8.03 0 0 1 18.93 11zM12 4.04c.83 1.2 1.48 2.84 1.86 6.96h-3.72C10.52 6.88 11.17 5.24 12 4.04zM4.26 13h3.05c.1 2.2.55 4.2 1.4 6.02A8.03 8.03 0 0 1 4.26 13zm3.05-2H4.26a8.03 8.03 0 0 1 4.45-6.02C7.86 6.8 7.41 8.8 7.31 11zM12 19.96c-.83-1.2-1.48-2.84-1.86-6.96h3.72c-.38 4.12-1.03 5.76-1.86 6.96zM15.29 19.02c.85-1.82 1.3-3.82 1.4-6.02h3.05a8.03 8.03 0 0 1-4.45 6.02z"/></svg>'
};
const OWNER = {
  links: [
    { k: "LinkedIn", icon: "linkedin", url: "https://www.linkedin.com/in/akshatbhardwaj2027", note: "linkedin.com/in/akshatbhardwaj2027" },
    { k: "GitHub", icon: "github", url: "https://github.com/akshat-bhardwaj27/baba_astrologer", note: "github.com/akshat-bhardwaj27/baba_astrologer" },
    { k: "Portfolio", icon: "web", url: "https://akshat-bhardwaj27.github.io/", note: "akshat-bhardwaj27.github.io" }
  ],
  skills: ["Python", "Java", "C", "C++", "JavaScript", "HTML", "CSS", "Data Structures and Algorithms", "Object-Oriented Programming"],
  tiles: [["#consult", "Consult", "परामर्श", "Ask the AI astrologer about your chart and timing."], ["#panchang", "Panchang", "पंचांग", "Tithi, nakshatra, yoga, karana and the windows to avoid."], ["#navagraha", "Navagraha", "नवग्रह", "The nine grahas at their live sidereal positions."],
    ["#zodiac", "Zodiac wheel", "राशि", "An interactive wheel of the twelve rashis."], ["#muhurta", "Muhurta finder", "मुहूर्त", "Ranked auspicious windows for what you are starting."], ["#kundli", "Kundli", "कुंडली", "Rashi and Navamsa charts with the dasha timeline."]]
};
function renderOwner() {
  const ext = 'target="_blank" rel="noopener noreferrer"';
  $("#ownerSocial").innerHTML = OWNER.links.map(l => `<a href="${l.url}" ${ext} aria-label="${l.k}" title="${l.k}">${ICON[l.icon]}</a>`).join("");
  $("#ownerLinks").innerHTML = OWNER.links.map(l => `<a class="o-link tilt gb" href="${l.url}" ${ext}>${ICON[l.icon]}<b>${l.k}</b><span>${l.note}</span></a>`).join("");
  $("#ownerSkills").innerHTML = OWNER.skills.map(s => `<span class="pill accent">${esc(s)}</span>`).join("");
  $("#ownerTiles").innerHTML = OWNER.tiles.map(([h, n, sa, d]) => `<a class="o-tile tilt gb" href="${h}"><b>${n}<span lang="hi">${sa}</span></b><p>${d}</p></a>`).join("");
  $("#ownerMandala").innerHTML = Art.mandalaSvg();
}
function route(first) {
  const h = location.hash.slice(1), owner = h === "owner";
  document.body.classList.toggle("on-owner", owner); document.title = owner ? "Akshat Bhardwaj, Baba Astrologer" : "Baba Astrologer";
  $$("#navLinks a").forEach(a => { if (owner) { if (a.getAttribute("href") === "#owner") a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); } else if (a.getAttribute("href") === "#owner") a.removeAttribute("aria-current"); });
  requestAnimationFrame(() => {
    if (owner || !h || h === "top") { if (!first || owner) scrollTo(0, 0); }
    else { const el = document.getElementById(h); if (el && !first) el.scrollIntoView(); }
    dispatchEvent(new Event("scroll"));
  });
}
function hideSplash() { const s = $("#splash"); if (!s || s.classList.contains("done")) return; s.classList.add("done"); setTimeout(() => s.remove(), 900); }

/* ---------- 3D boot ---------- */
const threeP = new Promise(res => {
  const go = () => { const s = document.createElement("script"); s.src = THREE_URL; s.async = true; s.onload = () => res(!!window.THREE); s.onerror = () => res(false); document.head.appendChild(s); setTimeout(() => res(!!window.THREE), 15000); };
  if (window.THREE) return res(true); (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 1200 }) : setTimeout(go, 300));
});
async function bootCosmos() {
  const ok = await threeP; if (!ok) return noGl();
  await Art.fontsReady();
  let started = false; try { started = Cosmos.init($("#cosmos"), { reduced: REDUCED, mobile: MOBILE, onLost: noGl }); } catch (e) { console.warn(e); }
  if (!started) return noGl(); updateNow();
}
function noGl() { document.body.classList.add("no-webgl"); }

/* ---------- boot ---------- */
function boot() {
  $("#navLogo").innerHTML = Art.mandalaSvg(); $("#heroMandala").innerHTML = Art.mandalaSvg();
  $("#chamberMandala").insertAdjacentHTML("afterbegin", Art.mandalaSvg()); $("#templeWrap").innerHTML = Art.templeSvg(); $("#pilL").innerHTML = Art.pillarSvg(); $("#pilR").innerHTML = Art.pillarSvg();
  initChrome(); initToday(); initFind(); initKundli(); initProfile(); initHist(); initZodiac(); bindChat(); initChat();
  renderToday(); updateNow(); runFind(); renderKundli(); renderWho(); renderHist(); $("#profDot").hidden = !!birthInput(); renderChat();
  initLive();
  if (REDUCED) $$("svg.mandala").forEach(s => { try { s.pauseAnimations(); } catch (_) { } });
  renderOwner(); $("#splashMandala").innerHTML = Art.mandalaSvg(); addEventListener("hashchange", () => route(false)); route(true);
  const t0 = performance.now(); Promise.race([Art.fontsReady(), new Promise(r => setTimeout(r, 1200))]).then(() => setTimeout(hideSplash, Math.max(0, 900 - (performance.now() - t0))));
  initTilt(); initSpy(); initReveal(); bootCosmos(); setTimeout(buildOrbs, 400);
  window.__muhurta = { state, Cosmos, get zw() { return zw; }, selectSign, ask };
}
boot();
