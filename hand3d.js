/* hand3d.js — a simple 3D right hand for ASL letters and numbers, built with three.js (global THREE).
   Mirror view: the palm faces the viewer and the thumb is on the left, as the learner sees their own hand in the camera.
   Left-handed learners (asked once, stored in localStorage 'aslHand') get the same hand mirrored.
   Hand3D.viewer(el) -> {show(key)}: a rotatable view (drag to turn, double-click to reset).
   Hand3D.snapshot(key) -> data URL of a small still picture (cached). */
(function () {
  const D = Math.PI / 180;
  let left = false;
  try { left = localStorage.getItem('aslHand') === 'left'; } catch (e) {}
  const viewers = [];
  // Poses. f: [mcp, pip, dip, spread] for index, middle, ring, pinky (degrees, + curls toward the palm).
  // t: [dx, dy, dz, mcp, ip] for the thumb: the direction of its base bone (x: toward the pinky side, y: up, z: toward the viewer), then bends. r: [x, y, z] whole-hand turn. Missing parts use the open hand.
  const FIST = [[88, 100, 55, 0], [90, 100, 55, 0], [90, 100, 55, 0], [88, 100, 55, 0]];
  const UP = [0, 4, 2, 0], CURL = [88, 100, 55, 0];
  const P = {
    A: { f: FIST, t: [-0.05,1,0.25,0,0] },
    B: { f: [[0, 0, 0, 2], [0, 0, 0, 0], [0, 0, 0, -2], [0, 0, 0, -4]], t: [0.8,0.45,0.4,20,20] },
    C: { f: [[40, 50, 25, 0], [40, 50, 25, 0], [40, 50, 25, 0], [40, 50, 25, 0]], t: [-0.3,0.6,0.75,10,15], r: [0, -55, 0] },
    D: { f: [UP, [55, 85, 45, 0], [55, 85, 45, 0], [55, 85, 45, 0]], t: [0.35,0.75,0.55,15,15] },
    E: { f: [[45, 110, 70, 0], [45, 110, 70, 0], [45, 110, 70, 0], [45, 110, 70, 0]], t: [0.7,0.45,0.35,30,30] },
    F: { f: [[60, 75, 40, 0], [0, 0, 0, -4], [0, 0, 0, -10], [0, 0, 0, -16]], t: [0.05,0.85,0.55,10,10] },
    G: { f: [UP, CURL, CURL, CURL], t: [-0.15,0.9,0.4,0,0], r: [20, 200, -90], o: [0.2, 0] },
    H: { f: [UP, UP, CURL, CURL], t: [0.6,0.7,0.5,25,15], r: [20, 200, -90], o: [0.2, 0] },
    I: { f: [CURL, CURL, CURL, [0, 0, 0, -6]], t: [0.6,0.7,0.5,25,15] },
    J: { f: [CURL, CURL, CURL, [0, 0, 0, -6]], t: [0.6,0.7,0.5,25,15], r: [0, 0, 30] },
    K: { f: [[0, 0, 0, 10], [40, 0, 0, -10], CURL, CURL], t: [0.15,0.85,0.5,5,5] },
    L: { f: [UP, CURL, CURL, CURL], t: [-1,0.25,0.05,0,0] },
    M: { f: [[80, 95, 45, 0], [80, 95, 45, 0], [80, 95, 45, 0], CURL], t: [0.65,0.75,0.3,15,5] },
    N: { f: [[80, 95, 45, 0], [80, 95, 45, 0], CURL, CURL], t: [0.45,0.85,0.3,15,5] },
    O: { f: [[55, 75, 45, 0], [57, 75, 45, 0], [59, 77, 45, 0], [61, 79, 45, 0]], t: [0.05,0.75,0.65,20,20], r: [0, -65, 0] },
    P: { f: [[0, 0, 0, 10], [40, 0, 0, -10], CURL, CURL], t: [0.15,0.85,0.5,5,5], r: [-45, 0, 180] },
    Q: { f: [UP, CURL, CURL, CURL], t: [-0.15,0.9,0.4,0,0], r: [-30, 0, 180] },
    R: { f: [[0, 0, 0, -6], [0, 0, 0, 10], CURL, CURL], t: [0.6,0.7,0.5,25,15], cross: 1 },
    S: { f: FIST, t: [0.55,0.75,0.55,30,15] },
    T: { f: [[80, 95, 45, 0], CURL, CURL, CURL], t: [0.25,0.9,0.4,20,0] },
    U: { f: [[0, 0, 0, -2], [0, 0, 0, 2], CURL, CURL], t: [0.6,0.7,0.5,25,15] },
    V: { f: [[0, 0, 0, 12], [0, 0, 0, -12], CURL, CURL], t: [0.6,0.7,0.5,25,15] },
    W: { f: [[0, 0, 0, 14], [0, 0, 0, 0], [0, 0, 0, -14], [80, 95, 50, 0]], t: [0.75,0.55,0.45,15,10] },
    X: { f: [[25, 95, 55, 0], CURL, CURL, CURL], t: [0.6,0.7,0.5,25,15] },
    Y: { f: [CURL, CURL, CURL, [0, 0, 0, -28]], t: [-1,0.25,0.05,0,0] },
    Z: { f: [UP, CURL, CURL, CURL], t: [0.6,0.7,0.5,25,15] },
    1: { f: [UP, CURL, CURL, CURL], t: [0.6,0.7,0.5,25,15] },
    2: { f: [[0, 0, 0, 12], [0, 0, 0, -12], CURL, CURL], t: [0.6,0.7,0.5,25,15] },
    3: { f: [[0, 0, 0, 12], [0, 0, 0, -12], CURL, CURL], t: [-1,0.25,0.05,0,0] },
    4: { f: [[0, 0, 0, 12], [0, 0, 0, 3], [0, 0, 0, -6], [0, 0, 0, -16]], t: [0.8,0.45,0.4,20,20] },
    5: { f: [[0, 0, 0, 14], [0, 0, 0, 3], [0, 0, 0, -8], [0, 0, 0, -20]], t: [-1,0.25,0.05,0,0] },
    6: { f: [[0, 0, 0, 14], [0, 0, 0, 0], [0, 0, 0, -14], [75, 80, 40, 0]], t: [0.7,0.6,0.5,10,10] },
    7: { f: [[0, 0, 0, 14], [0, 0, 0, 0], [70, 60, 30, 0], [0, 0, 0, -20]], t: [0.6,0.65,0.45,10,10] },
    8: { f: [[0, 0, 0, 14], [65, 60, 30, 0], [0, 0, 0, -6], [0, 0, 0, -18]], t: [0.4,0.75,0.5,10,10] },
    9: { f: [[60, 75, 40, 0], [0, 0, 0, -4], [0, 0, 0, -10], [0, 0, 0, -16]], t: [0.05,0.85,0.55,10,10] },
    10: { f: FIST, t: [-1,0.15,0.25,0,0], r: [0, -30, -90], o: [0.15, -0.2], shake: 1 },
  };
  P[0] = P.O;
  const OPEN = { f: [UP, UP, UP, UP], t: [-0.7, 0.7, 0.1, 0, 0], r: [0, 0, 0], o: [0, 0] };

  const LEN = [[0.46, 0.28, 0.2], [0.5, 0.31, 0.21], [0.47, 0.29, 0.2], [0.37, 0.22, 0.18]];
  const BASE = [[-0.33, 1.0], [-0.11, 1.04], [0.11, 1.0], [0.31, 0.92]];
  const RX0 = 0.12, RY0 = -0.32;
  const RAD = [0.088, 0.09, 0.086, 0.076];

  function skin() {
    return new THREE.MeshStandardMaterial({ color: 0xd99a74, roughness: 0.55, metalness: 0 });
  }
  function seg(mat, r, len) {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat);
    m.position.y = len / 2;
    return m;
  }
  function chain(mat, lens, r, taper) {
    const joints = []; let parent = null, root = null;
    lens.forEach((l, i) => {
      const g = new THREE.Group();
      const rr = r * Math.pow(taper, i);
      g.add(seg(mat, rr, l));
      if (parent) { g.position.y = lens[i - 1]; parent.add(g); } else root = g;
      joints.push(g); parent = g;
    });
    return { root, joints };
  }
  function buildHand() {
    const mat = skin(), nail = new THREE.MeshStandardMaterial({ color: 0xf3d2bd, roughness: 0.35 });
    const hand = new THREE.Group();
    // palm: rounded slab
    const s = new THREE.Shape(), w = 0.86, h = 1.0, rr = 0.2;
    s.moveTo(-w / 2 + rr, 0); s.lineTo(w / 2 - rr, 0); s.quadraticCurveTo(w / 2, 0, w / 2, rr);
    s.lineTo(w / 2, h - rr * 0.6); s.quadraticCurveTo(w / 2, h, w / 2 - rr, h);
    s.lineTo(-w / 2 + rr, h); s.quadraticCurveTo(-w / 2, h, -w / 2, h - rr * 0.6);
    s.lineTo(-w / 2, rr); s.quadraticCurveTo(-w / 2, 0, -w / 2 + rr, 0);
    const palm = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 4, curveSegments: 10 }), mat);
    palm.position.z = -0.1; hand.add(palm);
    // wrist
    const wr = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.31, 0.6, 24), mat);
    wr.scale.z = 0.62; wr.position.y = -0.22; hand.add(wr);
    // thenar pad
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 14), mat);
    pad.scale.set(0.9, 1.3, 0.55); pad.position.set(-0.24, 0.32, 0.06); hand.add(pad);
    const fingers = LEN.map((lens, i) => {
      const c = chain(mat, lens, RAD[i], 0.92);
      c.root.position.set(BASE[i][0], BASE[i][1], 0); hand.add(c.root);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(RAD[i] * 0.62, 12, 8), nail);
      tip.scale.set(1, 1.25, 0.45); tip.position.set(0, lens[2] * 0.75, -RAD[i] * 0.62);
      c.joints[2].add(tip);
      return c;
    });
    // thumb: CMC frame -> metacarpal -> proximal -> distal
    const cmc = new THREE.Group(); cmc.position.set(-0.36, 0.16, 0.04); hand.add(cmc);
    const t = chain(mat, [0.4, 0.3, 0.25], 0.105, 0.9);
    cmc.add(t.root);
    const ttip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), nail);
    ttip.scale.set(1, 1.25, 0.45); ttip.position.set(0, 0.18, -0.062); t.joints[2].add(ttip);
    return { hand, fingers, cmc, thumb: t };
  }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function full(key) {
    const p = P[key] || OPEN;
    return { f: p.f || OPEN.f, t: p.t || OPEN.t, r: p.r || [0, 0, 0], o: p.o || [0, 0], cross: !!p.cross };
  }
  function mix(a, b, k) {
    return {
      f: a.f.map((x, i) => x.map((v, j) => lerp(v, b.f[i][j], k))),
      t: a.t.map((v, i) => lerp(v, b.t[i], k)),
      r: a.r.map((v, i) => lerp(v, b.r[i], k)),
      o: a.o.map((v, i) => lerp(v, b.o[i], k)),
      cross: k < 0.5 ? a.cross : b.cross
    };
  }
  function apply(rig, p) {
    rig.fingers.forEach((c, i) => {
      const [m, pi, di, sp] = p.f[i];
      c.joints[0].rotation.set(m * D, 0, sp * D);
      c.joints[1].rotation.x = pi * D;
      c.joints[2].rotation.x = di * D;
      c.root.position.z = 0;
    });
    if (p.cross) { // middle finger crosses over the front of the index
      rig.fingers[1].root.position.z = 0.1;
      rig.fingers[1].joints[0].rotation.z = 22 * D;
      rig.fingers[0].joints[0].rotation.z = -6 * D;
    }
    const [dx, dy, dz, mcp, ip] = p.t;
    const dir = new THREE.Vector3(dx, dy, dz).normalize();
    rig.cmc.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    // the thumb bends toward the pinky side and into the palm, whatever way its base points
    const axis = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(1, -0.15, -0.7).normalize());
    if (axis.lengthSq() < 1e-4) axis.set(0, 0, 1);
    axis.normalize().applyQuaternion(rig.cmc.quaternion.clone().invert());
    rig.thumb.joints[0].rotation.set(0, 0, 0);
    rig.thumb.joints[1].quaternion.setFromAxisAngle(axis, mcp * D);
    rig.thumb.joints[2].quaternion.setFromAxisAngle(axis, ip * D);
    rig.pose.rotation.set(p.r[0] * D, p.r[1] * D, p.r[2] * D);
    rig.pose.position.set(p.o[0], p.o[1], 0);
  }
  function scene(rig) {
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight(0xfff4ec, 0x5a6670, 0.6));
    const d = new THREE.DirectionalLight(0xffffff, 1.0); d.position.set(-2, 3, 4); sc.add(d);
    const d2 = new THREE.DirectionalLight(0xffe6d0, 0.3); d2.position.set(3, -1, -2); sc.add(d2);
    const spin = new THREE.Group(), pose = new THREE.Group();
    rig.hand.position.y = -0.85; pose.add(rig.hand); spin.add(pose); sc.add(spin); spin.rotation.set(RX0, RY0, 0);
    rig.spin = spin; rig.pose = pose;
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(0, 0.05, 5.3); cam.lookAt(0, 0, 0);
    return { sc, cam };
  }

  function viewer(el, opts) {
    opts = opts || {};
    const rig = buildHand(), { sc, cam } = scene(rig);
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
        el.appendChild(r.domElement);
    r.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;cursor:grab';
    let cur = full(null), from = cur, to = cur, t0 = 0, anim = false, key = null, shake = false;
    let ry = RY0, rx = RX0, drag = null, bumpT = 0;
    function size() { const w = el.clientWidth || 160, h = el.clientHeight || 160; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    function frame(now) {
      let more = false;
      if (anim) {
        const k = Math.min(1, (now - t0) / 380), e = k * k * (3 - 2 * k);
        cur = mix(from, to, e); if (k >= 1) anim = false; else more = true;
      }
      apply(rig, cur);
      if (shake) { rig.pose.rotation.z += Math.sin(now / 160) * 0.12; more = true; }
      rig.spin.rotation.set(rx, ry, 0); rig.spin.scale.x = opts.signer ? -1 : (left ? -1 : 1);
      if (bumpT) { const k = (now - bumpT) / 320; if (k >= 1) bumpT = 0; else { rig.pose.position.x += 0.28 * Math.sin(Math.PI * k); more = true; } }
      r.render(sc, cam);
      if (more || drag) requestAnimationFrame(frame); else running = false;
    }
    let running = false;
    function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }
    new ResizeObserver(() => { size(); kick(); }).observe(el);
    const c = r.domElement;
    c.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, ry, rx }; c.setPointerCapture(e.pointerId); c.style.cursor = 'grabbing'; kick(); });
    c.addEventListener('pointermove', e => { if (!drag) return; ry = drag.ry + (e.clientX - drag.x) * 0.012; rx = Math.max(-1.2, Math.min(1.2, drag.rx + (e.clientY - drag.y) * 0.01)); kick(); });
    const end = () => { drag = null; c.style.cursor = 'grab'; };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    c.addEventListener('dblclick', () => { ry = RY0; rx = RX0; kick(); });
    size();
    viewers.push(kick);
    return {
      show(k) {
        k = String(k); if (k === key) return; key = k;
        from = cur; to = full(k); t0 = performance.now(); anim = true; shake = !!(P[k] && P[k].shake);
        kick();
      },
      reset() { ry = RY0; rx = RX0; kick(); },
      bump() { bumpT = performance.now(); kick(); }
    };
  }

  let shot = null; const cache = {};
  function snapshot(k, px) {
    k = String(k); px = px || 128;
    const ck = k + (left ? '|L' : '|R');
    if (cache[ck]) return cache[ck];
    if (!shot) {
      const rig = buildHand(), s = scene(rig);
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setPixelRatio(1); r.setSize(px, px, false);
      s.cam.aspect = 1; s.cam.updateProjectionMatrix();
      shot = { rig, r, ...s };
    }
    apply(shot.rig, full(k)); shot.rig.spin.scale.x = left ? -1 : 1;
    shot.r.render(shot.sc, shot.cam);
    return (cache[ck] = shot.r.domElement.toDataURL('image/png'));
  }
  // ---- dominant hand choice (asked once, kept in this browser) ----
  function setLeft(v) {
    left = !!v;
    try { localStorage.setItem('aslHand', left ? 'left' : 'right'); } catch (e) {}
    document.documentElement.classList.toggle('lefty', left);
    viewers.forEach(k => k());
    const b = document.getElementById('handBtn');
    if (b) b.textContent = (left ? 'יד שמאל' : 'יד ימין') + ' · להחלפה';
    window.dispatchEvent(new Event('handchange'));
  }
  function askHand() {
    if (document.getElementById('handAsk')) return;
    const m = document.createElement('div');
    m.id = 'handAsk';
    m.innerHTML = '<div class="ha-box" role="dialog" aria-modal="true" aria-labelledby="haT"><h2 id="haT">באיזו יד אתה מסמן?</h2><p>היד בשרטוטים תוצג כמו היד שלך במראה.</p><div class="ha-row"><button data-h="right" class="pri">יד ימין</button><button data-h="left">יד שמאל</button></div><small>אפשר לשנות בכל רגע בכפתור שמתחת ליד.</small></div>';
    m.addEventListener('click', e => { const b = e.target.closest('button[data-h]'); if (!b) return; setLeft(b.dataset.h === 'left'); m.remove(); });
    document.body.appendChild(m);
    const f = m.querySelector('button'); if (f) f.focus();
  }
  function initHand() {
    const st = document.createElement('style');
    st.textContent = '#handAsk{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:16px;background:#06161acc}' +
      '#handAsk .ha-box{background:var(--card,#fff);color:var(--ink,#0d2b33);border-radius:18px;padding:24px;max-width:420px;width:100%;text-align:center;box-shadow:0 20px 50px #0008}' +
      '#handAsk h2{margin:0 0 6px;font:700 26px Rubik,Arial,sans-serif}#handAsk p{margin:0 0 16px}#handAsk small{display:block;margin-top:12px;color:var(--mute,#4d6a71)}' +
      '#handAsk .ha-row{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}#handAsk button{min-width:130px;min-height:52px;font-size:18px}' +
      '.lefty #pic svg,.lefty .lets svg,.lefty .grid svg{transform:scaleX(-1)}' +
      '#handBtn{margin-top:6px;min-height:36px;padding:0 12px;font-size:14px}';
    document.head.appendChild(st);
    document.documentElement.classList.toggle('lefty', left);
    const b = document.getElementById('handBtn');
    if (b) { b.textContent = (left ? 'יד שמאל' : 'יד ימין') + ' · להחלפה'; b.addEventListener('click', () => setLeft(!left)); }
    let asked = null; try { asked = localStorage.getItem('aslHand'); } catch (e) {}
    if (!asked && b) askHand();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initHand); else initHand();
  window.Hand3D = { viewer, snapshot, poses: P, setLeft, isLeft: () => left };
})();
