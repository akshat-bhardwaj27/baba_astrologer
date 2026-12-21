/* Zodiac wheel. Real sidereal sign layout; the planets sit at their true longitudes for the chosen moment.
   ZWheel (WebGL, created lazily when the section scrolls into view) and ZWheelSvg (fallback) share one small API:
   { select(i, animate), setSky({Sun:lon,...}), setActive(bool) } */
const ZWheel = (() => {
  const D2R = Math.PI / 180, TAU = Math.PI * 2, R_IN = 3.3, R_OUT = 6.9, SEC = 30 * D2R;
  const wrapPi = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
  const LAT = '"Marcellus",Georgia,serif';

  function create(host, opts = {}) {
    const reduced = !!opts.reduced, mobile = !!opts.mobile;
    const canvas = document.createElement("canvas"); canvas.className = "zcanvas"; canvas.setAttribute("aria-hidden", "true"); host.appendChild(canvas);
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { canvas.remove(); return null; }
    const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.6 : 2); renderer.setPixelRatio(dpr); renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, .1, 100), group = new THREE.Group(), spin = new THREE.Group();
    group.add(spin); group.rotation.x = -.92; scene.add(group); camera.position.set(0, 1.2, 19.5); camera.lookAt(0, -.2, 0);
    scene.add(new THREE.AmbientLight(0x6a60b0, .85)); const dl = new THREE.DirectionalLight(0xFFE7B8, 1.7); dl.position.set(-6, 8, 10); scene.add(dl);
    const glowT = new THREE.CanvasTexture(Art.glowCanvas([255, 226, 160]));
    const add = THREE.AdditiveBlending;

    const mandala = new THREE.Mesh(new THREE.PlaneGeometry(R_IN * 2 / .96, R_IN * 2 / .96), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(Art.mandalaCanvas(mobile ? 768 : 1024)), transparent: true, opacity: .95, depthWrite: false, blending: add }));
    spin.add(mandala);
    const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, opacity: .55, depthWrite: false, blending: add })); core.scale.set(7, 7, 1); core.position.z = .1; group.add(core);
    const ring = (r, c, o) => { const p = new Float32Array(180 * 3); for (let i = 0; i < 180; i++) { const a = i / 180 * TAU; p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = Math.sin(a) * r; } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); return new THREE.LineLoop(g, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: o, blending: add, depthWrite: false })); };
    spin.add(ring(R_IN + .02, 0xD4AF67, .55)); spin.add(ring(R_OUT - .55, 0xD4AF67, .6)); group.add(ring(R_OUT + .5, 0x7762B5, .5)); group.add(ring(2.4, 0xF0D9A2, .14));
    const lp = []; for (let i = 0; i < 12; i++) { const a = i * SEC; lp.push(Math.cos(a) * R_IN, Math.sin(a) * R_IN, 0, Math.cos(a) * (R_OUT - .55), Math.sin(a) * (R_OUT - .55), 0); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(lp), 3)); spin.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xD4AF67, transparent: true, opacity: .4, blending: add, depthWrite: false })));

    const wedgeMat = o => new THREE.MeshBasicMaterial({ color: 0xF0C46B, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false, blending: add });
    const wedge = new THREE.Mesh(new THREE.RingGeometry(R_IN, R_OUT - .55, 40, 1, 0, SEC), wedgeMat(.26)), hov = new THREE.Mesh(new THREE.RingGeometry(R_IN, R_OUT - .55, 40, 1, 0, SEC), wedgeMat(.1));
    wedge.visible = hov.visible = false; wedge.position.z = hov.position.z = .05; spin.add(wedge); spin.add(hov);

    const signs = [];
    for (let i = 0; i < 12; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(Art.signCanvas(i)), transparent: true, depthWrite: false })), a = (i * 30 + 15) * D2R;
      sp.position.set(Math.cos(a) * 5.9, Math.sin(a) * 5.9, .5); sp.scale.set(1.28, 1.28, 1); sp.userData.i = i; spin.add(sp); signs.push(sp);
    }
    const sg = new THREE.Points((() => { const n = 420, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), r = Art.rng(7); for (let i = 0; i < n; i++) { p[i * 3] = (r() - .5) * 40; p[i * 3 + 1] = (r() - .5) * 26; p[i * 3 + 2] = -6 - r() * 10; } g.setAttribute("position", new THREE.BufferAttribute(p, 3)); return g; })(), new THREE.PointsMaterial({ map: glowT, size: .45, color: 0xFFF1CF, transparent: true, opacity: .8, depthWrite: false, blending: add }));
    scene.add(sg);

    const bodies = {}; // key -> {mesh, label}
    const LATENT = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];
    LATENT.forEach(k => {
      const gr = Art.GRAHAS.find(x => x.key === k), rr = k === "Sun" ? .27 : .21, m = Art.planetCanvas(k, 128, 64), t = new THREE.CanvasTexture(m);
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(rr, 20, 14), k === "Sun" ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t, roughness: 1, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .35 }));
      mesh.userData.key = k; const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, opacity: k === "Sun" ? .9 : .35, depthWrite: false, blending: add })); halo.scale.setScalar(k === "Sun" ? 1.9 : 1.0); mesh.add(halo);
      const lc = Art.glyphCanvas(gr.ab, { px: 56, font: LAT, color: "#F5EBD5" }), lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(lc), transparent: true, depthWrite: false, opacity: .95 }));
      const lh = .46; lab.scale.set(lh * lc.width / lc.height, lh, 1); lab.position.set(0, .5, .2); mesh.add(lab);
      spin.add(mesh); bodies[k] = mesh;
    });
    function setSky(sky) {
      const keys = LATENT.filter(k => sky && sky[k] != null).sort((a, b) => sky[a] - sky[b]), lanes = [];
      keys.forEach(k => {
        let ln = 0; for (; ln < 6; ln++) { const l = lanes[ln]; if (!l || l.every(o => Math.abs(wrapPi((sky[k] - o) * D2R)) > 9 * D2R)) break; }
        (lanes[ln] = lanes[ln] || []).push(sky[k]); const r = [2.5, 2.05, 2.9, 1.65, 2.3, 1.85, 2.7][ln], a = sky[k] * D2R;
        bodies[k].position.set(Math.cos(a) * r, Math.sin(a) * r, .35 + ln * .02);
      });
      dirty = true;
    }

    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), plane = new THREE.Plane(), tmp = new THREE.Vector3(), nrm = new THREE.Vector3(0, 0, 1);
    let sel = -1, hover = -1, target = null, interacted = false, dirty = true, active = false, raf = 0, last = 0, drag = null, pointerIn = false;
    function aim(e) {
      const r = canvas.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, camera);
      group.updateMatrixWorld(true); plane.setFromNormalAndCoplanarPoint(nrm.set(0, 0, 1).transformDirection(group.matrixWorld), tmp.setFromMatrixPosition(group.matrixWorld));
      const p = new THREE.Vector3(); return ray.ray.intersectPlane(plane, p) ? p : null;
    }
    function hit(e) {
      const p = aim(e); if (!p) return { sign: -1 };
      const bodiesHit = ray.intersectObjects(Object.values(bodies), false); if (bodiesHit.length) return { sign: -1, body: bodiesHit[0].object.userData.key };
      const l = spin.worldToLocal(p.clone()), r = Math.hypot(l.x, l.y); if (r < R_IN - .2 || r > R_OUT + .5) return { sign: -1, grp: group.worldToLocal(p.clone()) };
      return { sign: Math.floor((((Math.atan2(l.y, l.x) % TAU) + TAU) % TAU) / SEC) % 12, grp: group.worldToLocal(p.clone()) };
    }
    function paint() {
      signs.forEach((s, i) => { const on = i === sel, h = i === hover, k = on ? 1.34 : h ? 1.16 : 1; s.scale.set(1.28 * k, 1.28 * k, 1); s.material.opacity = on || h ? 1 : .9; });
      wedge.visible = sel >= 0; if (sel >= 0) wedge.rotation.z = sel * SEC; hov.visible = hover >= 0 && hover !== sel; if (hover >= 0) hov.rotation.z = hover * SEC; dirty = true;
    }
    function select(i, animate = true) {
      sel = i; paint(); if (i < 0) { target = null; return; }
      const want = -Math.PI / 2 - (i * 30 + 15) * D2R, cur = spin.rotation.z; target = cur + wrapPi(want - cur); interacted = true;
      if (!animate || reduced) { spin.rotation.z = target; target = null; dirty = true; }
    }
    canvas.addEventListener("pointermove", e => {
      if (drag) { const h = hit(e); if (h.grp) { const phi = Math.atan2(h.grp.y, h.grp.x); spin.rotation.z += wrapPi(phi - drag.phi); drag.phi = phi; } if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) drag.moved = true; dirty = true; target = null; return; }
      const h = hit(e); if (h.sign !== hover) { hover = h.sign; paint(); } canvas.style.cursor = h.sign >= 0 || h.body ? "pointer" : "grab";
      if (opts.onHover) opts.onHover(h.body ? { kind: "planet", key: h.body } : h.sign >= 0 ? { kind: "sign", i: h.sign } : null, e.clientX, e.clientY);
    });
    canvas.addEventListener("pointerdown", e => { const h = hit(e); drag = { x: e.clientX, y: e.clientY, moved: false, phi: h.grp ? Math.atan2(h.grp.y, h.grp.x) : 0 }; interacted = true; try { canvas.setPointerCapture(e.pointerId); } catch (_) { } canvas.style.cursor = "grabbing"; });
    canvas.addEventListener("pointerup", e => {
      const d = drag; drag = null; canvas.style.cursor = "grab"; if (!d || d.moved) return;
      const h = hit(e); if (h.sign >= 0) { select(h.sign, true); if (opts.onSelect) opts.onSelect(h.sign); }
    });
    canvas.addEventListener("pointerleave", () => { pointerIn = false; if (hover !== -1) { hover = -1; paint(); } if (opts.onHover) opts.onHover(null); });
    canvas.addEventListener("pointerenter", () => { pointerIn = true; });
    canvas.tabIndex = 0; canvas.setAttribute("role", "application"); canvas.setAttribute("aria-label", "Zodiac wheel. Use the left and right arrow keys to move between signs.");
    canvas.addEventListener("keydown", e => { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; e.preventDefault(); const n = ((sel < 0 ? 0 : sel) + (e.key === "ArrowRight" ? 1 : -1) + 12) % 12; select(n, true); if (opts.onSelect) opts.onSelect(n); });
    canvas.removeAttribute("aria-hidden");

    function size() { const w = host.clientWidth || 600, h = host.clientHeight || 520; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < .9 ? 46 : 36; camera.updateProjectionMatrix(); dirty = true; }
    new ResizeObserver(size).observe(host); size();
    function frame(now) {
      if (!active) return; raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (target != null) { const d = wrapPi(target - spin.rotation.z); spin.rotation.z += d * (1 - Math.pow(.0008, dt)); if (Math.abs(d) < .0008) { spin.rotation.z = target; target = null; } dirty = true; }
      else if (!interacted && !pointerIn && !reduced) { spin.rotation.z += dt * .06; dirty = true; }
      if (!reduced) { mandala.material.opacity = .85 + .1 * Math.sin(now / 1800); core.material.opacity = .48 + .1 * Math.sin(now / 1300); dirty = true; }
      if (dirty) { renderer.render(scene, camera); dirty = false; }
    }
    function setActive(v) { if (v === active) return; active = v && !document.hidden; if (active) { last = performance.now(); dirty = true; raf = requestAnimationFrame(frame); } else cancelAnimationFrame(raf); }
    document.addEventListener("visibilitychange", () => { if (document.hidden) { active = false; cancelAnimationFrame(raf); } else if (host._vis) setActive(true); });
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); active = false; if (opts.onLost) opts.onLost(); });
    renderer.render(scene, camera);
    return { select, setSky, setActive: v => { host._vis = v; setActive(v); }, kind: "webgl", canvas, project: i => { const v = signs[i].getWorldPosition(new THREE.Vector3()).project(camera), r = canvas.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; } };
  }

  /* fallback: a flat SVG wheel with the same behaviour and no WebGL */
  function createSvg(host, opts = {}) {
    const C = 210, r0 = 92, r1 = 168, rl = 134, rp = 70, ns = "http://www.w3.org/2000/svg";
    const pt = (r, deg) => [C + r * Math.cos(deg * D2R), C - r * Math.sin(deg * D2R)], f = v => v.toFixed(1);
    let s = `<svg class="zsvg" viewBox="0 0 420 420" role="group" aria-label="Zodiac wheel"><circle cx="${C}" cy="${C}" r="${r1 + 8}" fill="none" stroke="var(--gold)" stroke-opacity=".5"/><circle cx="${C}" cy="${C}" r="${r0 - 8}" fill="none" stroke="var(--gold)" stroke-opacity=".25"/>`;
    for (let i = 0; i < 12; i++) {
      const a0 = i * 30, a1 = a0 + 30, A = pt(r1, a0), B = pt(r1, a1), Cc = pt(r0, a1), D = pt(r0, a0), m = pt(rl, a0 + 15), S = Art.SIGNS[i];
      s += `<g class="zsec" data-i="${i}" tabindex="0" role="button" aria-label="${S.en}, ${S.sa}"><path d="M${f(A[0])} ${f(A[1])}A${r1} ${r1} 0 0 0 ${f(B[0])} ${f(B[1])}L${f(Cc[0])} ${f(Cc[1])}A${r0} ${r0} 0 0 1 ${f(D[0])} ${f(D[1])}Z"/><text x="${f(m[0])}" y="${f(m[1] - 2)}" text-anchor="middle" class="zd">${S.dev}</text><text x="${f(m[0])}" y="${f(m[1] + 15)}" text-anchor="middle" class="zl">${S.sa}</text></g>`;
    }
    s += `<g class="zpl"></g><circle cx="${C}" cy="${C}" r="4" fill="var(--champ)"/></svg>`;
    host.insertAdjacentHTML("beforeend", s); const svg = host.querySelector(".zsvg"), pl = svg.querySelector(".zpl"); let sel = -1;
    function select(i) { sel = i; svg.querySelectorAll(".zsec").forEach(g => g.classList.toggle("on", +g.dataset.i === i)); }
    svg.addEventListener("click", e => { const g = e.target.closest(".zsec"); if (g) { select(+g.dataset.i); if (opts.onSelect) opts.onSelect(+g.dataset.i); } });
    svg.addEventListener("keydown", e => { const g = e.target.closest && e.target.closest(".zsec"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); select(+g.dataset.i); if (opts.onSelect) opts.onSelect(+g.dataset.i); } });
    function setSky(sky) {
      let h = "", used = [];
      Art.GRAHAS.forEach(g => { const lon = sky && sky[g.key]; if (lon == null) return; let ln = 0; while (used[ln] && used[ln].some(o => Math.abs(wrapPi((lon - o) * D2R)) < 10 * D2R)) ln++; (used[ln] = used[ln] || []).push(lon); const p = pt([70, 56, 84, 42, 63, 49, 77][ln] || 70, lon); h += `<g><circle cx="${f(p[0])}" cy="${f(p[1])}" r="11" class="zp"/><text x="${f(p[0])}" y="${f(p[1] + 4)}" text-anchor="middle" class="zpt">${g.ab}</text></g>`; });
      pl.innerHTML = h;
    }
    return { select, setSky, setActive() { }, kind: "svg" };
  }
  return { create, createSvg };
})();
