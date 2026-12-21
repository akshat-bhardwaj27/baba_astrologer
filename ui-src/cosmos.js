/* Cosmos: the persistent WebGL universe behind the whole page (three.js r128, global THREE).
   Stars and dust are single draw-call Points with a GPU twinkle shader. Textures are procedural. */
const Cosmos = (() => {
  const TAU = Math.PI * 2, D2R = Math.PI / 180;
  const S = { ok: false, running: false, reduced: false, mobile: false, quality: 1 };
  let renderer, scene, camera, canvas, W = 1, H = 1, dpr = 1, raf = 0, last = 0, T = 0, ema = .016, slow = 0, onLost = null;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let scrollT = 0, scrollS = 0;
  const WORLD_H = 86, upd = [], placed = [], jobs = [];
  let wheel, spin, sunOrb, moonOrb, dust, rays = [], shoot = [], uni = [];

  function supported() {
    try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl"))); } catch (e) { return false; }
  }
  const tex = c => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
  const ADD = () => THREE.AdditiveBlending;

  const STAR_VS = `attribute float aSize; attribute float aPh; attribute vec3 aCol; uniform float uTime; uniform float uPx; varying vec3 vCol; varying float vTw;
    void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv;
      float tw = .62 + .38 * sin(uTime * (.8 + fract(aPh) * 1.7) + aPh * 6.2831); vTw = tw; vCol = aCol;
      gl_PointSize = aSize * uPx * (1.0 + (tw - .62) * .7) * clamp(95.0 / (-mv.z), .35, 2.0); }`;
  const STAR_FS = `varying vec3 vCol; varying float vTw; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .0, d); a *= a; gl_FragColor = vec4(vCol * vTw, a * vTw); }`;
  const DUST_VS = `attribute float aPh; uniform float uTime; uniform float uPx; varying float vA;
    void main(){ vec3 p = position + vec3(sin(uTime*.13+aPh*3.0), cos(uTime*.11+aPh*5.0), sin(uTime*.09+aPh)) * 2.2;
      vec4 mv = modelViewMatrix * vec4(p,1.0); gl_Position = projectionMatrix * mv; vA = .35 + .65 * fract(aPh * 7.0);
      gl_PointSize = (5.0 + 9.0 * fract(aPh * 3.0)) * uPx * clamp(40.0 / (-mv.z), .3, 1.6); }`;
  const DUST_FS = `varying float vA; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .0, d); gl_FragColor = vec4(1.0, .86, .55, a * a * vA * .32); }`;
  const ATMO_VS = `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
  const ATMO_FS = `uniform vec3 uColor; uniform float uLimb; varying vec3 vN;
    void main(){ float d = -dot(normalize(vN), vec3(0.,0.,1.)); float t = clamp(d / uLimb, 0., 1.); float lit = .35 + .65 * max(dot(normalize(vN), normalize(vec3(-1.,.8,1.1))), 0.);
      float k = pow(t, 2.4) * lit; gl_FragColor = vec4(uColor * k, k); }`;

  function stars(n) {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), size = new Float32Array(n), ph = new Float32Array(n), col = new Float32Array(n * 3), r = Art.rng(1234);
    const cols = [[1, .96, .86], [.88, .92, 1], [1, .84, .6], [.82, .8, 1], [1, 1, 1]];
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (r() - .5) * 380; pos[i * 3 + 1] = 90 - r() * 270; pos[i * 3 + 2] = -(80 + r() * 75);
      size[i] = .55 + Math.pow(r(), 4) * 3.4; ph[i] = r() * 50; const c = cols[(r() * 5) | 0], b = .55 + r() * .45;
      col[i * 3] = c[0] * b; col[i * 3 + 1] = c[1] * b; col[i * 3 + 2] = c[2] * b;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aSize", new THREE.BufferAttribute(size, 1)); g.setAttribute("aPh", new THREE.BufferAttribute(ph, 1)); g.setAttribute("aCol", new THREE.BufferAttribute(col, 3));
    const m = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uPx: { value: dpr } }, vertexShader: STAR_VS, fragmentShader: STAR_FS, transparent: true, depthWrite: false, blending: ADD() });
    const p = new THREE.Points(g, m); p.frustumCulled = false; scene.add(p); uni.push(m); return p;
  }
  function makeDust(n) {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), ph = new Float32Array(n), r = Art.rng(99);
    for (let i = 0; i < n; i++) { pos[i * 3] = (r() - .5) * 90; pos[i * 3 + 1] = 15 - r() * 110; pos[i * 3 + 2] = -(12 + r() * 48); ph[i] = r() * 40; }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aPh", new THREE.BufferAttribute(ph, 1));
    const m = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uPx: { value: dpr } }, vertexShader: DUST_VS, fragmentShader: DUST_FS, transparent: true, depthWrite: false, blending: ADD() });
    const p = new THREE.Points(g, m); p.frustumCulled = false; scene.add(p); uni.push(m); return p;
  }
  function nebulae() {
    const defs = [[[119, 98, 181], 3, [-30, 2, -125], 170, .55], [[58, 84, 176], 8, [42, -22, -132], 190, .5], [[214, 150, 92], 12, [-42, -48, -128], 160, .26], [[119, 98, 181], 21, [36, -70, -128], 190, .5], [[70, 62, 160], 33, [-18, -94, -124], 170, .5]];
    defs.forEach(([rgb, seed, p, s, op], i) => jobs.push(() => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex(Art.nebulaCanvas(rgb, seed, S.mobile ? 160 : 256)), transparent: true, opacity: op, depthWrite: false, blending: ADD() }));
      m.position.set(p[0], p[1], p[2]); m.scale.set(s, s, 1); m.rotation.z = seed; scene.add(m);
      upd.push((t) => { m.rotation.z = seed + t * .004 * (i % 2 ? 1 : -1); m.material.opacity = op * (.88 + .12 * Math.sin(t * .15 + i)); });
    }));
  }
  function circleLine(r, seg, color, op) {
    const p = new Float32Array(seg * 3); for (let i = 0; i < seg; i++) { const a = i / seg * TAU; p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = Math.sin(a) * r; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return new THREE.LineLoop(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: op, blending: ADD(), depthWrite: false }));
  }
  function glowSprite(rgb, scale, op) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(Art.glowCanvas(rgb)), transparent: true, opacity: op, depthWrite: false, blending: ADD() })); s.scale.set(scale, scale, 1); return s;
  }
  function atmosphere(r, rgb, k = 1.22) {
    const m = new THREE.ShaderMaterial({ uniforms: { uColor: { value: new THREE.Vector3(rgb[0], rgb[1], rgb[2]) }, uLimb: { value: Math.sqrt(1 - 1 / (k * k)) } }, vertexShader: ATMO_VS, fragmentShader: ATMO_FS, side: THREE.BackSide, transparent: true, depthWrite: false, blending: ADD() });
    return new THREE.Mesh(new THREE.SphereGeometry(r * k, 40, 28), m);
  }
  function fixRingUV(geo, inner, outer) {
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (l - inner) / (outer - inner), .5); }
  }

  const PLANETS = [
    { name: "Venus", r: 2.1, pos: [-52, -7, -56], atmo: [1, .85, .5], spin: .16, drift: [1.4, .7, .0] },
    { name: "Saturn", r: 6.4, pos: [34, -24, -62], atmo: [.95, .8, .5], spin: .05, ring: true, moon: true, drift: [.8, .5, .02] },
    { name: "Mars", r: 3.1, pos: [-54, -40, -52], atmo: [1, .5, .32], spin: .1, drift: [1.1, .8, .03] },
    { name: "Jupiter", r: 9.5, pos: [35, -58, -74], atmo: [1, .78, .55], spin: .06, drift: [.7, .4, .0] },
    { name: "Moon", r: 2.5, pos: [-36, -71, -44], atmo: [.78, .84, 1], spin: .04, drift: [1.0, .8, .0] },
    { name: "Sun", r: 5.4, pos: [-33, -86, -72], sun: true, spin: .03, drift: [.5, .3, .0] }
  ];
  function buildPlanet(def) {
    const g = new THREE.Group(), tilt = new THREE.Group(), seg = S.mobile ? 32 : 52, size = S.mobile ? 384 : 512;
    const t = tex(Art.planetCanvas(def.name, size, size / 2));
    const mat = def.sun ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t, roughness: 1, metalness: 0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .16 });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(def.r, seg, (seg * .66) | 0), mat); tilt.add(mesh);
    if (def.sun) { const a = glowSprite([255, 170, 70], def.r * 7.5, .55), b = glowSprite([255, 226, 150], def.r * 3.6, .8); g.add(a); g.add(b); }
    else tilt.add(atmosphere(def.r, def.atmo));
    if (def.ring) {
      const inner = def.r * 1.45, outer = def.r * 2.55, rg = new THREE.RingGeometry(inner, outer, 128, 1); fixRingUV(rg, inner, outer);
      const rt = tex(Art.ringCanvas()), ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: rt, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: .92 }));
      ring.rotation.x = -Math.PI / 2 + .34; g.add(ring); ring.userData.ring = true;
    }
    g.add(tilt); tilt.rotation.z = -.38;
    let moonPivot = null;
    if (def.moon) {
      moonPivot = new THREE.Group(); const orbit = circleLine(def.r * 3.3, 120, 0xF0D9A2, .22); orbit.rotation.x = -Math.PI / 2 + .34; g.add(orbit);
      const mt = tex(Art.planetCanvas("Moon", 256, 128)), mm = new THREE.Mesh(new THREE.SphereGeometry(.75, 24, 16), new THREE.MeshStandardMaterial({ map: mt, roughness: 1, emissive: 0xffffff, emissiveMap: mt, emissiveIntensity: .25 }));
      mm.position.set(def.r * 3.3, 0, 0); moonPivot.add(mm); moonPivot.rotation.x = -Math.PI / 2 + .34; g.add(moonPivot);
    }
    const base = def.pos.slice(), ph = Math.random() * 6; g.visible = true; g.scale.setScalar(.001); scene.add(g);
    const item = { g, base, r: def.r, born: T }; placed.push(item);
    upd.push((tt, dt) => {
      mesh.rotation.y += def.spin * dt; if (moonPivot) moonPivot.rotation.z += dt * .35;
      const k = S.reduced ? 1 : Math.min(1, (tt - item.born) / 1.6), e = 1 - Math.pow(1 - k, 3), s = item.sc || 1;
      g.scale.setScalar(Math.max(.001, e * s));
      g.position.set(item.x + Math.cos(tt * .11 + ph) * def.drift[0], item.y + Math.sin(tt * .09 + ph) * def.drift[1], item.z);
    });
    layout();
  }
  function constellations() {
    const r = Art.rng(555), glow = new THREE.CanvasTexture(Art.glowCanvas([255, 238, 200], 64));
    for (let g = 0; g < 8; g++) {
      const n = 6 + ((r() * 4) | 0), pts = []; for (let i = 0; i < n; i++) pts.push([(r() - .5) * 15 + i * 1.4 - n * .7, (r() - .5) * 9, 0]);
      pts.sort((a, b) => a[0] - b[0]);
      const seg = []; for (let i = 0; i < n - 1; i++) seg.push(i, i + 1); if (n > 7) seg.push(2, n - 2); if (n > 8) seg.push(1, 4);
      const lp = new Float32Array(seg.length * 3); seg.forEach((k, i) => { lp[i * 3] = pts[k][0]; lp[i * 3 + 1] = pts[k][1]; lp[i * 3 + 2] = 0; });
      const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.BufferAttribute(lp, 3));
      const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xF0D9A2, transparent: true, opacity: .3, blending: ADD(), depthWrite: false }));
      const pp = new Float32Array(n * 3); pts.forEach((p, i) => { pp[i * 3] = p[0]; pp[i * 3 + 1] = p[1]; });
      const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pp, 3));
      const dots = new THREE.Points(pg, new THREE.PointsMaterial({ map: glow, size: 2.6, color: 0xFFF1CF, transparent: true, depthWrite: false, blending: ADD(), sizeAttenuation: true }));
      const grp = new THREE.Group(); grp.add(lines); grp.add(dots);
      const side = g % 2 ? 1 : -1; grp.position.set(side * (26 + r() * 22), -6 - g * 11.5, -96); grp.rotation.z = (r() - .5) * .6; grp.scale.setScalar(1.5); scene.add(grp);
      const ph = r() * 6; placed.push({ g: grp, base: [grp.position.x, grp.position.y, grp.position.z], plain: true, bx: side });
      upd.push(t => { lines.material.opacity = .16 + .2 * (.5 + .5 * Math.sin(t * .55 + ph)); dots.material.opacity = .6 + .4 * Math.sin(t * .9 + ph); grp.rotation.z += .00006; });
    }
  }
  function symbols() {
    const words = ["ॐ", "सूर्य", "चन्द्र", "मङ्गल", "बुध", "गुरु", "शुक्र", "शनि", "राहु", "केतु", "ज्योतिष", "नक्षत्र", "राशि", "मुहूर्त"], r = Art.rng(31);
    words.forEach((w, i) => jobs.push(() => {
      const c = Art.glyphCanvas(w, { px: 72 }), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(c), transparent: true, opacity: .22 + r() * .12, depthWrite: false, blending: ADD() }));
      const h = 4.6 + r() * 1.8; sp.scale.set(h * c.width / c.height, h, 1);
      const side = i % 2 ? 1 : -1, y0 = -3 - i * 6.2 + (r() - .5) * 4, x0 = side * (16 + r() * 30), z0 = -(26 + r() * 20), ph = r() * 6;
      sp.position.set(x0, y0, z0); scene.add(sp); const o = { g: sp, base: [x0, y0, z0], plain: true, bx: side }; placed.push(o); layout();
      upd.push(t => { sp.position.y = o.y + Math.sin(t * .35 + ph) * .9; sp.position.x = o.x + Math.cos(t * .27 + ph) * .6; });
    }));
  }
  function buildWheel() {
    wheel = new THREE.Group(); spin = new THREE.Group(); wheel.add(spin); scene.add(wheel);
    const mt = tex(Art.mandalaCanvas(S.mobile ? 768 : 1024)), R = 22;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(R * 2 / .96, R * 2 / .96), new THREE.MeshBasicMaterial({ map: mt, transparent: true, opacity: .92, depthWrite: false, blending: ADD() })); spin.add(m);
    const core = glowSprite([240, 200, 120], 18, .4); core.position.z = .2; wheel.add(core);
    const sunSp = glowSprite([255, 190, 90], 4.2, 1), moonSp = glowSprite([196, 214, 255], 3.6, 1); sunSp.position.z = moonSp.position.z = .6; spin.add(sunSp); spin.add(moonSp); sunOrb = sunSp; moonOrb = moonSp;
    setSky({ Sun: 255, Moon: 40 });
    for (let i = 0; i < 12; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(Art.signCanvas(i)), transparent: true, depthWrite: false, opacity: .96 })); const a = (i * 30 + 15) * D2R;
      sp.position.set(Math.cos(a) * 25.8, Math.sin(a) * 25.8, .3); sp.scale.set(4.9, 4.9, 1); spin.add(sp);
    }
    const o1 = circleLine(30, 160, 0xD4AF67, .3), o2 = circleLine(34, 160, 0x7762B5, .45), o3 = circleLine(18.5, 120, 0xF0D9A2, .12); wheel.add(o1); wheel.add(o2); wheel.add(o3); o2.rotation.x = .28;
    const orb = glowSprite([255, 236, 190], 1.9, .95); wheel.add(orb); const orb2 = glowSprite([160, 140, 255], 1.5, .9); wheel.add(orb2);
    wheel.userData.base = [17, 0, -60];
    upd.push((t, dt) => {
      wheel.position.y = (wheel.userData.y0 || 0) + scrollS * 75; wheel.visible = scrollS < .22;
      m.material.opacity = .92 * (wheel.userData.dim || 1); spin.rotation.z += dt * .028; o2.rotation.z -= dt * .02; orb.position.set(Math.cos(t * .17) * 30, Math.sin(t * .17) * 30, 0); orb2.position.set(Math.cos(-t * .12 + 2) * 34, Math.sin(-t * .12 + 2) * 34 * Math.cos(.28), Math.sin(-t * .12 + 2) * 34 * Math.sin(.28));
    });
    placed.push({ g: wheel, wheel: true, base: wheel.userData.base });
    layout();
  }
  function setSky(sky) {
    if (!sunOrb) return;
    if (sky.Sun != null) sunOrb.position.set(Math.cos(sky.Sun * D2R) * 21.7, Math.sin(sky.Sun * D2R) * 21.7, .6);
    if (sky.Moon != null) moonOrb.position.set(Math.cos(sky.Moon * D2R) * 21.7, Math.sin(sky.Moon * D2R) * 21.7, .6);
    if (S.reduced) renderOnce();
  }
  function lights() {
    scene.add(new THREE.AmbientLight(0x5c5399, .62));
    const d = new THREE.DirectionalLight(0xFFE7B8, 1.75); d.position.set(-100, 80, 110); scene.add(d);
    const rim = new THREE.DirectionalLight(0x7762B5, .55); rim.position.set(90, -40, 30); scene.add(rim);
  }
  function rays3() {
    const rt = tex(Art.rayCanvas());
    [[26, 34, -52, -.42, 20], [14, -14, -58, -.5, 26], [30, -58, -56, -.38, 22]].forEach(([x, y, z, rz, w], i) => {
      const g = new THREE.PlaneGeometry(w, 100); g.translate(0, -50, 0);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: rt, transparent: true, opacity: .1, depthWrite: false, blending: ADD() }));
      m.position.set(x, y, z); m.rotation.z = rz; scene.add(m); rays.push(m); placed.push({ g: m, base: [x, y, z], plain: true, bx: 1 });
      upd.push(t => { m.rotation.z = rz + Math.sin(t * .18 + i * 2) * .05; m.material.opacity = .075 + .045 * Math.sin(t * .25 + i * 1.7); });
    });
  }
  function shooters() {
    const st = tex(Art.streakCanvas());
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(11, .22), new THREE.MeshBasicMaterial({ map: st, transparent: true, opacity: 0, depthWrite: false, blending: ADD() }));
      m.visible = false; scene.add(m); shoot.push({ m, t0: 0, dur: 1, on: false, v: [0, 0] });
    }
    let next = 3.5;
    upd.push((t, dt) => {
      if (S.reduced) return;
      if (t > next) { const s = shoot.find(q => !q.on); if (s) { const a = W / H, hh = Math.tan(27.5 * D2R) * 42, ww = hh * a, ang = Math.PI + .2 + Math.random() * .35; s.on = true; s.t0 = t; s.dur = .8 + Math.random() * .5; s.v = [Math.cos(ang) * 70, Math.sin(ang) * 70]; s.m.position.set(camera.position.x + (Math.random() * .8 + .15) * ww, camera.position.y + (Math.random() * .6 + .2) * hh, -42); s.m.rotation.z = ang; s.m.visible = true; } next = t + 4 + Math.random() * 7; }
      shoot.forEach(s => { if (!s.on) return; const u = (t - s.t0) / s.dur; if (u >= 1) { s.on = false; s.m.visible = false; return; } s.m.position.x += s.v[0] * dt; s.m.position.y += s.v[1] * dt; s.m.material.opacity = Math.sin(Math.PI * u) * .95; });
    });
  }

  /* map the design coordinates to this viewport; narrow screens pull objects toward the middle and shrink them */
  function layout() {
    const a = W / H, k = Math.min(1, Math.max(.36, a / 1.78)), rs = a < .8 ? .72 : a < 1.2 ? .88 : 1;
    placed.forEach(o => {
      if (o.wheel) { const wide = a > 1.15; o.g.userData.sc = wide ? 1 : Math.max(.5, a * .95); o.g.userData.sc = o.g.userData.sc * .84; o.g.scale.setScalar(o.g.userData.sc); o.g.userData.dim = wide ? 1 : .5; o.g.userData.y0 = wide ? 0 : 5; o.g.position.set(wide ? 17 : 0, o.g.userData.y0, wide ? -60 : -62); o.g.rotation.set(.62, -.18, -.1); return; }
      o.x = o.base[0] * k; o.y = o.base[1]; o.z = o.base[2]; if (o.plain) { o.g.position.set(o.x, o.y, o.z); return; } o.sc = rs;
    });
  }
  function resize() {
    if (!renderer) return;
    const w = innerWidth, h = innerHeight;
    if (S.mobile && w === W && Math.abs(h - H) < 140) return;
    W = w; H = h; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); layout(); if (S.reduced) renderOnce();
  }
  function onScroll() { const m = document.documentElement.scrollHeight - innerHeight; scrollT = m > 0 ? Math.min(1, Math.max(0, scrollY / m)) : 0; }
  function onMove(e) { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = -((e.clientY / innerHeight) * 2 - 1); }

  function step(dt) {
    T += dt; uni.forEach(m => { m.uniforms.uTime.value = T; });
    scrollS += (scrollT - scrollS) * (1 - Math.pow(.002, dt)); mouse.sx += (mouse.x - mouse.sx) * (1 - Math.pow(.01, dt)); mouse.sy += (mouse.y - mouse.sy) * (1 - Math.pow(.01, dt));
    camera.position.set(mouse.sx * 2.4, -scrollS * WORLD_H + mouse.sy * 1.3, 0); camera.rotation.set(mouse.sy * .02, -mouse.sx * .026, 0);
    for (const f of upd) f(T, dt);
  }
  function frame(now) {
    if (!S.running) return; raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now; step(dt);
    renderer.render(scene, camera);
    ema += (dt - ema) * .04; if (ema > .037) slow++; else slow = Math.max(0, slow - 1);
    if (slow > 140 && S.quality === 1) degrade();
  }
  function degrade() {
    S.quality = 0; dpr = 1; renderer.setPixelRatio(1); renderer.setSize(W, H, false); uni.forEach(m => { if (m.uniforms.uPx) m.uniforms.uPx.value = 1; });
    if (dust) dust.visible = false; rays.forEach(r => { r.visible = false; });
  }
  function renderOnce() { if (!renderer) return; step(.016); renderer.render(scene, camera); }
  function pump() {
    const j = jobs.shift(); if (!j) { if (S.reduced) renderOnce(); return; }
    try { j(); } catch (e) { console.warn("cosmos job", e); }
    if (S.reduced) renderOnce();
    if (window.requestIdleCallback) requestIdleCallback(pump, { timeout: 140 }); else setTimeout(pump, 30);
  }
  function resume() { if (S.reduced || !S.ok || S.running) return; S.running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  function pause() { S.running = false; cancelAnimationFrame(raf); }

  function init(cv, opts = {}) {
    if (!window.THREE || !supported()) return false;
    canvas = cv; S.reduced = !!opts.reduced; S.mobile = !!opts.mobile; onLost = opts.onLost;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !S.mobile, alpha: false, powerPreference: "high-performance" }); } catch (e) { return false; }
    dpr = Math.min(devicePixelRatio || 1, S.mobile ? 1.5 : 2); renderer.setPixelRatio(dpr); renderer.setClearColor(0x080B20, 1);
    W = innerWidth; H = innerHeight; renderer.setSize(W, H, false);
    scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(55, W / H, .1, 400); lights();
    stars(S.mobile ? 1500 : 2800); dust = makeDust(S.mobile ? 120 : 260); rays3(); shooters(); constellations(); buildWheel();
    nebulae(); symbols(); PLANETS.forEach(d => jobs.push(() => buildPlanet(d)));
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); pause(); S.ok = false; if (onLost) onLost(); });
    addEventListener("resize", resize); addEventListener("scroll", onScroll, { passive: true }); onScroll();
    if (!S.reduced) addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); else resume(); });
    S.ok = true; layout(); renderOnce(); pump(); resume();
    return true;
  }
  return { init, setSky, pause, resume, supported, state: S };
})();
