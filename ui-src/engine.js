/* Muhurta demo engine: in-browser Vedic calculations (Lahiri sidereal).
   Sun/Moon: Meeus truncated series. Planets: JPL approximate Keplerian elements.
   Demo grade: fractions of a degree, not a replacement for PyJHora / Swiss Ephemeris. */

const SIGNS = ["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"];
const SIGN_ABBR = ["Ar","Ta","Ge","Cn","Le","Vi","Li","Sc","Sg","Cp","Aq","Pi"];
const TITHI_NAMES = ["Pratipada","Dwitiya","Tritiya","Chaturthi","Panchami","Shashthi","Saptami","Ashtami","Navami","Dashami","Ekadashi","Dwadashi","Trayodashi","Chaturdashi"];
const NAKSHATRA_NAMES = ["Ashwini","Bharani","Krittika","Rohini","Mrigashira","Ardra","Punarvasu","Pushya","Ashlesha","Magha","Purva Phalguni","Uttara Phalguni","Hasta","Chitra","Swati","Vishakha","Anuradha","Jyeshtha","Mula","Purva Ashadha","Uttara Ashadha","Shravana","Dhanishtha","Shatabhisha","Purva Bhadrapada","Uttara Bhadrapada","Revati"];
const YOGA_NAMES = ["Vishkambha","Priti","Ayushman","Saubhagya","Shobhana","Atiganda","Sukarma","Dhriti","Shula","Ganda","Vriddhi","Dhruva","Vyaghata","Harshana","Vajra","Siddhi","Vyatipata","Variyana","Parigha","Shiva","Siddha","Sadhya","Shubha","Shukla","Brahma","Indra","Vaidhriti"];
const MOVABLE_KARANAS = ["Bava","Balava","Kaulava","Taitila","Garaja","Vanija","Vishti"];
const FIXED_KARANAS = ["Kimstughna","Shakuni","Chatushpada","Naga"];
const VAARA_NAMES = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const VAARA_LORD = ["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
const DASHA_ORDER = ["Ketu","Venus","Sun","Moon","Mars","Rahu","Jupiter","Saturn","Mercury"];
const DASHA_YEARS = {Ketu:7,Venus:20,Sun:6,Moon:10,Mars:7,Rahu:18,Jupiter:16,Saturn:19,Mercury:17};
const BAD_YOGAS = ["Vishkambha","Atiganda","Shula","Ganda","Vyaghata","Vajra","Vyatipata","Parigha","Vaidhriti"];
const ALL_TITHIS = [...TITHI_NAMES,"Purnima","Amavasya"];
const ALL_KARANAS = [...MOVABLE_KARANAS,...FIXED_KARANAS];

const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const norm = x => ((x % 360) + 360) % 360;
const sind = x => Math.sin(x * D2R), cosd = x => Math.cos(x * D2R);

/* ---------- time ---------- */
function toJD(dateStr, timeStr, tz) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm, ss] = (timeStr || "00:00:00").split(":").map(Number);
  return Date.UTC(y, m - 1, d, hh || 0, mm || 0, ss || 0) / 86400000 + 2440587.5 - tz / 24;
}
function jdToLocal(jd, tz) {
  const dt = new Date((jd - 2440587.5) * 86400000 + tz * 3600000);
  const p = n => String(n).padStart(2, "0");
  return {
    date: `${dt.getUTCFullYear()}-${p(dt.getUTCMonth() + 1)}-${p(dt.getUTCDate())}`,
    time: `${p(dt.getUTCHours())}:${p(dt.getUTCMinutes())}`,
    minutes: dt.getUTCHours() * 60 + dt.getUTCMinutes() + dt.getUTCSeconds() / 60,
    weekday: dt.getUTCDay()
  };
}
function weekdayOf(dateStr) { const [y, m, d] = dateStr.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); }
function addDays(dateStr, n) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}
function fmtMin(min) {
  const t = ((Math.round(min) % 1440) + 1440) % 1440;
  return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
}

/* ---------- sun, moon, ayanamsa ---------- */
function ayanamsa(jd) { // Lahiri, mean
  const T = (jd - 2451545) / 36525;
  return 23.8570 + 1.396971 * T + 0.000308 * T * T;
}
function nutationLon(T) {
  const om = 125.04452 - 1934.136261 * T;
  return -0.00478 * sind(om);
}
function sunTropical(jd) {
  const T = (jd - 2451545) / 36525;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sind(M) + (0.019993 - 0.000101 * T) * sind(2 * M) + 0.000289 * sind(3 * M);
  const om = 125.04 - 1934.136 * T;
  return norm(L0 + C - 0.00569 - 0.00478 * sind(om));
}
const MOON_TERMS = [
  [0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],[0,1,0,0,-185116],[0,0,0,2,-114332],
  [2,0,-2,0,58793],[2,-1,-1,0,57066],[2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],
  [0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],[0,0,1,-2,10980],[4,0,-1,0,10675],[0,0,3,0,10034],
  [4,0,-2,0,8548],[2,1,-1,0,-7888],[2,1,0,0,-6766],[1,0,-1,0,-5163],[1,1,0,0,4987],[2,-1,1,0,4036],
  [2,0,2,0,3994],[4,0,0,0,3861],[2,0,-3,0,3665],[0,1,-2,0,-2689],[2,0,-1,2,-2602],[2,-1,-2,0,2390],
  [1,0,1,0,-2348],[2,-2,0,0,2236],[0,1,2,0,-2120],[0,2,0,0,-2069],[2,-2,-1,0,2048]
];
function moonTropical(jd) {
  const T = (jd - 2451545) / 36525;
  const Lp = norm(218.3164477 + 481267.88123421 * T - 0.0015786 * T * T);
  const D = norm(297.8501921 + 445267.1114034 * T - 0.0018819 * T * T);
  const M = norm(357.5291092 + 35999.0502909 * T - 0.0001536 * T * T);
  const Mp = norm(134.9633964 + 477198.8675055 * T + 0.0087414 * T * T);
  const F = norm(93.2720950 + 483202.0175233 * T - 0.0036539 * T * T);
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  let sum = 0;
  for (const [d, m, mp, f, c] of MOON_TERMS) {
    const arg = d * D + m * M + mp * Mp + f * F;
    sum += c * Math.pow(E, Math.abs(m)) * sind(arg);
  }
  const A1 = 119.75 + 131.849 * T, A2 = 53.09 + 479264.290 * T;
  sum += 3958 * sind(A1) + 1962 * sind(Lp - F) + 318 * sind(A2);
  return norm(Lp + sum / 1e6 + nutationLon(T));
}
const sunSid = jd => norm(sunTropical(jd) - ayanamsa(jd));
const moonSid = jd => norm(moonTropical(jd) - ayanamsa(jd));

/* ---------- planets (JPL approximate elements, 1800-2050) ---------- */
const EL = {
  Mercury: [0.38709927,0.00000037,0.20563593,0.00001906,7.00497902,-0.00594749,252.25032350,149472.67411175,77.45779628,0.16047689,48.33076593,-0.12534081],
  Venus:   [0.72333566,0.00000390,0.00677672,-0.00004107,3.39467605,-0.00078890,181.97909950,58517.81538729,131.60246718,0.00268329,76.67984255,-0.27769418],
  Earth:   [1.00000261,0.00000562,0.01671123,-0.00004392,-0.00001531,-0.01294668,100.46457166,35999.37244981,102.93768193,0.32327364,0,0],
  Mars:    [1.52371034,0.00001847,0.09339410,0.00007882,1.84969142,-0.00813131,-4.55343205,19140.30268499,-23.94362959,0.44441088,49.55953891,-0.29257343],
  Jupiter: [5.20288700,-0.00011607,0.04838624,-0.00013253,1.30439695,-0.00183714,34.39644051,3034.74612775,14.72847983,0.21252668,100.47390909,0.20469106],
  Saturn:  [9.53667594,-0.00125060,0.05386179,-0.00050991,2.48599187,0.00193609,49.95424423,1222.49362201,92.59887831,-0.41897216,113.66242448,-0.28867794]
};
function helio(name, T) {
  const e = EL[name];
  const a = e[0] + e[1] * T, ecc = e[2] + e[3] * T, I = (e[4] + e[5] * T) * D2R;
  const L = e[6] + e[7] * T, vp = e[8] + e[9] * T, Om = (e[10] + e[11] * T) * D2R;
  const w = (vp * D2R) - Om;
  let M = norm(L - vp) * D2R; if (M > Math.PI) M -= 2 * Math.PI;
  let En = M; for (let i = 0; i < 12; i++) En = M + ecc * Math.sin(En);
  const xp = a * (Math.cos(En) - ecc), yp = a * Math.sqrt(1 - ecc * ecc) * Math.sin(En);
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(Om), sO = Math.sin(Om), cI = Math.cos(I), sI = Math.sin(I);
  return [
    (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp,
    (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp,
    (sw * sI) * xp + (cw * sI) * yp
  ];
}
function planetSid(name, jd) {
  const T = (jd - 2451545) / 36525;
  const p = helio(name, T), earth = helio("Earth", T);
  const x = p[0] - earth[0], y = p[1] - earth[1];
  const lonJ2000 = norm(Math.atan2(y, x) * R2D);
  const tropDate = lonJ2000 + 1.396971 * T + 0.000308 * T * T; // precess to date
  return norm(tropDate - ayanamsa(jd));
}
function rahuSid(jd) {
  const T = (jd - 2451545) / 36525;
  return norm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T - ayanamsa(jd));
}

/* ---------- ascendant ---------- */
function ascendantSid(jd, lat, lon) {
  const T = (jd - 2451545) / 36525;
  const gmst = norm(280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T);
  const ramc = norm(gmst + lon);
  const eps = 23.4392911 - 0.0130042 * T;
  const asc = Math.atan2(cosd(ramc), -(sind(ramc) * cosd(eps) + Math.tan(lat * D2R) * sind(eps))) * R2D;
  return norm(norm(asc) - ayanamsa(jd));
}

/* ---------- names ---------- */
function tithiInfo(n) { // n = 1..30
  const paksha = n <= 15 ? "Shukla" : "Krishna";
  const i = n <= 15 ? n : n - 15;
  const name = i === 15 ? (paksha === "Shukla" ? "Purnima" : "Amavasya") : TITHI_NAMES[i - 1];
  return { name, paksha, day: i };
}
function karanaName(n) {
  if (n === 1) return "Kimstughna";
  if (n >= 2 && n <= 57) return MOVABLE_KARANAS[(n - 2) % 7];
  return { 58: "Shakuni", 59: "Chatushpada", 60: "Naga" }[n] || "Unknown";
}
const NAK = 360 / 27;
function limbsAt(jd) {
  const s = sunSid(jd), m = moonSid(jd);
  const elong = norm(m - s);
  const tithiN = Math.floor(elong / 12) + 1;
  const nak = Math.floor(m / NAK) % 27;
  const pada = Math.floor((m % NAK) / (NAK / 4)) + 1;
  const yoga = Math.floor(norm(s + m) / NAK) % 27;
  const kar = Math.floor(elong / 6) + 1;
  return { sun: s, moon: m, elong, tithiN, nak, pada, yoga, kar };
}
const limbIndex = {
  tithi: jd => limbsAt(jd).tithiN,
  nakshatra: jd => limbsAt(jd).nak,
  yoga: jd => limbsAt(jd).yoga,
  karana: jd => limbsAt(jd).kar
};
function limbEnd(jd, kind) {
  const f = limbIndex[kind], start = f(jd);
  let lo = jd, hi = null;
  for (let step = 1; step <= 120; step++) { // 20-minute steps, up to 40 h
    const t = jd + step * (20 / 1440);
    if (f(t) !== start) { hi = t; break; }
    lo = t;
  }
  if (hi === null) return null;
  for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; if (f(mid) === start) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/* ---------- day timings ---------- */
function sunTimes(dateStr, place) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const doy = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000) + 1;
  const g = 2 * Math.PI / 365 * (doy - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const lat = place.lat * D2R;
  const cosHa = (cosd(90.833) / (Math.cos(lat) * Math.cos(dec))) - Math.tan(lat) * Math.tan(dec);
  const ha = Math.acos(Math.max(-1, Math.min(1, cosHa))) * R2D;
  const rise = 720 - 4 * (place.lon + ha) - eq + place.tz * 60;
  const set = 720 - 4 * (place.lon - ha) - eq + place.tz * 60;
  return { sunrise: rise, sunset: set };
}
const RAHU_PART = [8, 2, 7, 5, 6, 4, 3], YAMA_PART = [5, 4, 3, 2, 1, 7, 6], GULI_PART = [7, 6, 5, 4, 3, 2, 1];
function dayWindows(dateStr, place) {
  const { sunrise, sunset } = sunTimes(dateStr, place);
  const wd = weekdayOf(dateStr), part = (sunset - sunrise) / 8;
  const seg = idx => ({ start: sunrise + (idx - 1) * part, end: sunrise + idx * part });
  const noon = (sunrise + sunset) / 2;
  return {
    sunrise, sunset, weekday: wd,
    rahu: seg(RAHU_PART[wd]), yama: seg(YAMA_PART[wd]), gulika: seg(GULI_PART[wd]),
    abhijit: { start: noon - 24, end: noon + 24 }
  };
}
const inWin = (min, w) => min >= w.start && min < w.end;

/* ---------- panchang ---------- */
function calcPanchang(dateStr, timeStr, place) {
  const jd = toJD(dateStr, timeStr, place.tz);
  const L = limbsAt(jd);
  const t = tithiInfo(L.tithiN);
  const wd = weekdayOf(dateStr);
  const win = dayWindows(dateStr, place);
  const [hh, mm] = timeStr.split(":").map(Number);
  const minute = hh * 60 + mm;
  const lord = DASHA_ORDER[L.nak % 9];
  return {
    jd, date: dateStr, time: timeStr, place, minute,
    vaara: { name: VAARA_NAMES[wd], lord: VAARA_LORD[wd], index: wd },
    tithi: { name: t.name, paksha: t.paksha, day: t.day, number: L.tithiN },
    nakshatra: { name: NAKSHATRA_NAMES[L.nak], index: L.nak, pada: L.pada, lord },
    yoga: { name: YOGA_NAMES[L.yoga], index: L.yoga },
    karana: { name: karanaName(L.kar), number: L.kar },
    sunSign: SIGNS[Math.floor(L.sun / 30)], moonSign: SIGNS[Math.floor(L.moon / 30)],
    elongation: L.elong, sunLon: L.sun, moonLon: L.moon,
    windows: win,
    inRahu: inWin(minute, win.rahu), inAbhijit: inWin(minute, win.abhijit)
  };
}
function limbEnds(p) {
  const out = {};
  for (const k of ["tithi", "nakshatra", "yoga", "karana"]) {
    const e = limbEnd(p.jd, k);
    out[k] = e ? jdToLocal(e, p.place.tz) : null;
  }
  return out;
}
function limbTone(p) {
  const bad = [];
  if ([4, 9, 14].includes(p.tithi.day) && p.tithi.name !== "Purnima") bad.push("Rikta tithi");
  if (p.tithi.name === "Amavasya") bad.push("Amavasya");
  const yoga = BAD_YOGAS.includes(p.yoga.name);
  const kar = p.karana.name === "Vishti";
  return { tithi: bad.length ? "caution" : "ok", tithiNote: bad[0] || "", yoga: yoga ? "caution" : "ok", karana: kar ? "caution" : "ok", karanaNote: kar ? "Bhadra" : "" };
}

/* ---------- muhurta search ---------- */
function scorePanchang(p, rules, opts) {
  const fields = { vaara: p.vaara.name, tithi: p.tithi.name, nakshatra: p.nakshatra.name, yoga: p.yoga.name, karana: p.karana.name };
  let score = 0; const why = [];
  for (const [cat, rule] of Object.entries(rules)) {
    if (!(cat in fields)) continue;
    const v = fields[cat], w = Number(rule.weight ?? 10);
    if ((rule.avoided || []).includes(v)) { score -= w; why.push({ category: cat, value: v, result: "Avoided", points: -w }); }
    else if ((rule.preferred || []).includes(v)) { score += w; why.push({ category: cat, value: v, result: "Preferred", points: w }); }
  }
  if (opts && opts.avoidRahu && p.inRahu) { const w = opts.rahuWeight ?? 15; score -= w; why.push({ category: "timing", value: "Rahu Kalam", result: "Avoided", points: -w }); }
  if (opts && opts.favourAbhijit && p.inAbhijit) { const w = 10; score += w; why.push({ category: "timing", value: "Abhijit Muhurta", result: "Preferred", points: w }); }
  return { score, why };
}
function searchMuhurta({ startDate, endDate, place, rules, startTime = "09:00", endTime = "17:00", interval = 30, limit = 10, opts = {} }) {
  const days = Math.round((Date.UTC(...endDate.split("-").map((v, i) => i === 1 ? v - 1 : +v)) - Date.UTC(...startDate.split("-").map((v, i) => i === 1 ? v - 1 : +v))) / 86400000);
  if (days < 0) throw new Error("End date must not precede start date.");
  if (days > 30) throw new Error("Maximum search range is 31 calendar days.");
  if (interval <= 0 || interval > 1440) throw new Error("Invalid sampling interval.");
  const [sh, sm] = startTime.split(":").map(Number), [eh, em] = endTime.split(":").map(Number);
  const s0 = sh * 60 + sm, e0 = eh * 60 + em;
  if (e0 <= s0) throw new Error("End time must be after start time.");
  const slots = []; const grid = [];
  for (let di = 0; di <= days; di++) {
    const date = addDays(startDate, di); const row = [];
    for (let m = s0; m <= e0; m += interval) {
      const time = fmtMin(m) ;
      const p = calcPanchang(date, time, place);
      const ev = scorePanchang(p, rules, opts);
      const s = { date, time, minute: m, score: ev.score, why: ev.why, p, key: [p.vaara.name, p.tithi.name, p.nakshatra.name, p.yoga.name, p.karana.name, p.inRahu ? 1 : 0, p.inAbhijit ? 1 : 0].join("|") };
      slots.push(s); row.push(s);
    }
    grid.push({ date, slots: row });
  }
  // merge consecutive samples with the same signature into windows
  const windows = [];
  for (const row of grid) {
    let cur = null;
    for (const s of row.slots) {
      if (cur && cur.key === s.key) { cur.endMin = s.minute + interval; cur.count++; }
      else { cur = { key: s.key, date: s.date, startMin: s.minute, endMin: s.minute + interval, count: 1, score: s.score, why: s.why, p: s.p }; windows.push(cur); }
    }
  }
  windows.sort((a, b) => b.score - a.score || (a.date < b.date ? -1 : a.date > b.date ? 1 : a.startMin - b.startMin));
  return { total: slots.length, windows: windows.slice(0, limit), allWindows: windows.length, grid, interval, minScore: Math.min(...slots.map(s => s.score)), maxScore: Math.max(...slots.map(s => s.score)) };
}

/* ---------- birth chart, navamsa, dasha ---------- */
function calcChart(dob, tob, place) {
  const jd = toJD(dob, tob, place.tz);
  const asc = ascendantSid(jd, place.lat, place.lon);
  const lagnaSign = Math.floor(asc / 30);
  const raw = {
    Sun: sunSid(jd), Moon: moonSid(jd), Mars: planetSid("Mars", jd), Mercury: planetSid("Mercury", jd),
    Jupiter: planetSid("Jupiter", jd), Venus: planetSid("Venus", jd), Saturn: planetSid("Saturn", jd), Rahu: rahuSid(jd)
  };
  raw.Ketu = norm(raw.Rahu + 180);
  const planets = {};
  for (const [name, lon] of Object.entries(raw)) planets[name] = place_in(lon, lagnaSign);
  const lagna = { ...place_in(asc, lagnaSign), name: "Lagna" };
  const navLagna = Math.floor(asc * 9 / 30) % 12;
  const nav = {};
  for (const [name, lon] of Object.entries(raw)) { const s = Math.floor(lon * 9 / 30) % 12; nav[name] = { sign: s, signName: SIGNS[s], house: (s - navLagna + 12) % 12 + 1 }; }
  return { jd, lagna, planets, navamsa: { lagnaSign: navLagna, planets: nav }, moonLon: raw.Moon, place };
}
function place_in(lon, lagnaSign) {
  const sign = Math.floor(lon / 30), deg = lon % 30;
  const nak = Math.floor(lon / NAK) % 27;
  return { lon, sign, signName: SIGNS[sign], degree: deg, house: (sign - lagnaSign + 12) % 12 + 1, nakshatra: NAKSHATRA_NAMES[nak], pada: Math.floor((lon % NAK) / (NAK / 4)) + 1 };
}
const YEAR_MS = 365.25 * 86400000;
function calcDasha(chart, dob, tob, place) {
  const birthMs = toJD(dob, tob, place.tz);
  const n = Math.floor(chart.moonLon / NAK) % 27;
  const frac = (chart.moonLon % NAK) / NAK;
  const first = n % 9;
  const lordFirst = DASHA_ORDER[first];
  const startYear = -DASHA_YEARS[lordFirst] * frac; // years relative to birth
  const mds = []; let t = startYear;
  for (let i = 0; i < 9; i++) {
    const lord = DASHA_ORDER[(first + i) % 9], yrs = DASHA_YEARS[lord];
    const md = { lord, years: yrs, start: t, end: t + yrs, antar: [] };
    let at = t;
    for (let j = 0; j < 9; j++) {
      const al = DASHA_ORDER[(first + i + j) % 9], ay = yrs * DASHA_YEARS[al] / 120;
      md.antar.push({ lord: al, start: at, end: at + ay }); at += ay;
    }
    mds.push(md); t += yrs;
  }
  return { balanceLord: lordFirst, balanceYears: DASHA_YEARS[lordFirst] * (1 - frac), mds, birthJd: birthMs };
}
const yearsToJd = (birthJd, y) => birthJd + y * 365.25;

if (typeof module !== "undefined") module.exports = { calcPanchang, calcChart, calcDasha, limbEnd, limbsAt, sunTimes, dayWindows, toJD, sunSid, moonSid, planetSid, rahuSid, ascendantSid, ayanamsa, searchMuhurta, jdToLocal };
