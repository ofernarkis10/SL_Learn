/* hand3d.js — a 3D right hand (the MIT-licensed WebXR generic-hand glTF model, posed bone by bone; a simple built-in hand if it cannot load) for ASL letters and numbers, built with three.js (global THREE).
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
    A: { f: FIST, t: [0.15,1,0.45,0,0] },
    B: { f: [[0, 0, 0, 2], [0, 0, 0, 0], [0, 0, 0, -2], [0, 0, 0, -4]], t: [0.8,0.45,0.4,20,20] },
    C: { f: [[40, 50, 25, 0], [40, 50, 25, 0], [40, 50, 25, 0], [40, 50, 25, 0]], t: [-0.3,0.6,0.75,10,15], r: [0, -55, 0] },
    D: { f: [UP, [55, 85, 45, 0], [55, 85, 45, 0], [55, 85, 45, 0]], t: [0.35,0.75,0.55,15,15] },
    E: { f: [[45, 110, 70, 0], [45, 110, 70, 0], [45, 110, 70, 0], [45, 110, 70, 0]], t: [0.7,0.45,0.35,30,30] },
    F: { f: [[60, 75, 40, 0], [0, 0, 0, -4], [0, 0, 0, -10], [0, 0, 0, -16]], t: [0.05,0.85,0.55,10,10] },
    G: { f: [UP, CURL, CURL, CURL], t: [-0.15,0.9,0.4,0,0], r: [20, 200, -90], o: [-0.25, 0] },
    H: { f: [UP, UP, CURL, CURL], t: [0.6,0.7,0.5,25,15], r: [20, 200, -90], o: [-0.25, 0] },
    I: { f: [CURL, CURL, CURL, [0, 0, 0, -6]], t: [0.6,0.7,0.5,25,15] },
    J: { f: [CURL, CURL, CURL, [0, 0, 0, -6]], t: [0.6,0.7,0.5,25,15], r: [0, 0, 30] },
    K: { f: [[0, 0, 0, 10], [40, 0, 0, -10], CURL, CURL], t: [0.15,0.85,0.5,5,5] },
    L: { f: [UP, CURL, CURL, CURL], t: [-1,0.25,0.05,0,0] },
    M: { f: [[80, 95, 45, 0], [80, 95, 45, 0], [80, 95, 45, 0], CURL], t: [0.65,0.75,0.3,15,5] },
    N: { f: [[80, 95, 45, 0], [80, 95, 45, 0], CURL, CURL], t: [0.45,0.85,0.3,15,5] },
    O: { f: [[55, 75, 45, 0], [57, 75, 45, 0], [59, 77, 45, 0], [61, 79, 45, 0]], t: [0.05,0.75,0.65,20,20], r: [0, -65, 0] },
    P: { f: [[0, 0, 0, 10], [40, 0, 0, -10], CURL, CURL], t: [0.15,0.85,0.5,5,5], r: [-45, 0, 180] },
    Q: { f: [UP, CURL, CURL, CURL], t: [-0.15,0.9,0.4,0,0], r: [-30, 0, 180] },
    R: { f: [[0, 0, 0, -9], [0, 0, 0, 17], CURL, CURL], t: [0.6,0.7,0.5,25,15], cross: 1 },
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
    6: { f: [[0, 0, 0, 14], [0, 0, 0, 0], [0, 0, 0, -14], [62, 72, 30, 6]], t: [0.55,0.8,0.65,5,5] },
    7: { f: [[0, 0, 0, 14], [0, 0, 0, 0], [62, 72, 30, 4], [0, 0, 0, -20]], t: [0.4,0.85,0.65,5,5] },
    8: { f: [[0, 0, 0, 14], [62, 72, 30, 0], [0, 0, 0, -6], [0, 0, 0, -18]], t: [0.25,0.9,0.65,5,5] },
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
    hand.position.y = -0.85;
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
  function applyProc(rig, p) {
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
  }
  // ---- realistic hand: the WebXR "generic-hand" glTF model (MIT, from @webxr-input-profiles/assets) ----
  const URLS = Object.assign({
    loader: 'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/loaders/GLTFLoader.js',
    model: 'https://cdn.jsdelivr.net/npm/@webxr-input-profiles/assets@1.0.20/dist/profiles/generic-hand/right.glb'
  }, window.HAND3D_URLS || {});
  const JN = ['wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'];
  ['index', 'middle', 'ring', 'pinky'].forEach(f => JN.push(f + '-finger-metacarpal', f + '-finger-phalanx-proximal', f + '-finger-phalanx-intermediate', f + '-finger-phalanx-distal', f + '-finger-tip'));
  const CH = [[5, 6, 7, 8, 9], [10, 11, 12, 13, 14], [15, 16, 17, 18, 19], [20, 21, 22, 23, 24]];
  let glbPromise = null;
  function loadGLB() {
    if (glbPromise) return glbPromise;
    glbPromise = new Promise((res, rej) => {
      const go = () => fetch(URLS.model).then(r => { if (!r.ok) throw new Error('model ' + r.status); return r.arrayBuffer(); }).then(res, rej);
      if (THREE.GLTFLoader) return go();
      const s = document.createElement('script'); s.src = URLS.loader; s.onload = go; s.onerror = () => rej(new Error('loader')); document.head.appendChild(s);
    });
    return glbPromise;
  }
  function modelRig(buf, holder) {
    return new Promise((res, rej) => new THREE.GLTFLoader().parse(buf.slice(0), '', g => {
      const root = g.scene, bones = JN.map(n => root.getObjectByName(n));
      if (bones.some(b => !b)) return rej(new Error('bones'));
      root.traverse(o => { if (o.isMesh) { o.material = skin(); o.frustumCulled = false; } });
      const P0 = bones.map(b => b.position.clone()), Q0 = bones.map(b => b.quaternion.clone());
      const W = P0[0], y = P0[11].clone().sub(W).normalize();
      const xr = P0[21].clone().sub(P0[6]); const x = xr.sub(y.clone().multiplyScalar(xr.dot(y))).normalize();
      const n = new THREE.Vector3().crossVectors(y, x).normalize(); // palm side
      const L = P0[14].distanceTo(W);
      // map model frame (x: toward pinky, y: up, n: palm) to the view (inner group is mirrored: thumb ends up on the left)
      const B = new THREE.Matrix4().makeBasis(x, y, n), T = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1));
      const R = new THREE.Matrix4().multiplyMatrices(T, B.clone().transpose());
      const orient = new THREE.Group(); orient.quaternion.setFromRotationMatrix(R);
      const s = 2.15 / L; orient.scale.setScalar(s);
      const w = W.clone().applyQuaternion(orient.quaternion).multiplyScalar(s);
      orient.position.set(-w.x, -1.05 - w.y, -w.z);
      orient.add(root);
      const base = new THREE.Group(); base.scale.x = -1; base.add(orient);
      holder.hand.add(base);
      const u = P0[6].distanceTo(P0[11]); // knuckle spacing, for small shifts
      const pos = P0.map(v => v.clone()), quat = Q0.map(q => q.clone()), qr = new THREE.Quaternion(), tmp = new THREE.Vector3();
      function rot(idx, pivot, q) {
        const pv = pos[pivot].clone();
        idx.forEach(j => { quat[j].premultiply(q); if (j !== pivot) pos[j].sub(pv).applyQuaternion(q).add(pv); });
      }
      function rotAxis(idx, pivot, axis, deg) { if (deg) rot(idx, pivot, qr.setFromAxisAngle(axis, deg * D).clone()); }
      res(function apply(p) {
        for (let j = 0; j < 25; j++) { pos[j].copy(P0[j]); quat[j].copy(Q0[j]); }
        CH.forEach((c, i) => {
          const [m, pi, di, sp] = p.f[i];
          const d0 = pos[c[2]].clone().sub(pos[c[1]]).normalize();
          rotAxis(c.slice(1), c[1], new THREE.Vector3().crossVectors(d0, x).multiplyScalar(-1).normalize(), sp);
          const d = pos[c[2]].clone().sub(pos[c[1]]).normalize();
          const lat = new THREE.Vector3().crossVectors(d, n).normalize();
          rotAxis(c.slice(1), c[1], lat, m);
          rotAxis(c.slice(2), c[2], lat, pi);
          rotAxis(c.slice(3), c[3], lat, di);
        });
        if (p.cross) { for (let j = 12; j <= 14; j++) pos[j].add(tmp.copy(n).multiplyScalar(0.35 * u)); }
        const [dx, dy, dz, mcp, ip] = p.t;
        const dir = x.clone().multiplyScalar(dx).add(y.clone().multiplyScalar(dy)).add(n.clone().multiplyScalar(dz)).normalize();
        const v = pos[3].clone().sub(pos[1]).normalize();
        rot([1, 2, 3, 4], 1, new THREE.Quaternion().setFromUnitVectors(v, dir));
        const bt = x.clone().add(y.clone().multiplyScalar(-0.15)).add(n.clone().multiplyScalar(-0.7)).normalize();
        const ax = new THREE.Vector3().crossVectors(pos[3].clone().sub(pos[2]).normalize(), bt);
        if (ax.lengthSq() > 1e-6) { ax.normalize(); rotAxis([2, 3, 4], 2, ax, mcp); rotAxis([3, 4], 3, ax, ip); }
        bones.forEach((b, j) => { b.position.copy(pos[j]); b.quaternion.copy(quat[j]); });
      });
    }, rej));
  }
  // a rig holder: the procedural hand until the model arrives (or for good, if it cannot load)
  function makeRig(onReady) {
    const holder = { hand: new THREE.Group() };
    const proc = buildHand(); proc.hand.visible = false; holder.hand.add(proc.hand);
    holder.apply = p => { if (holder.model) holder.model(p); else applyProc(proc, p); holder.pose.rotation.set(p.r[0] * D, p.r[1] * D, p.r[2] * D); holder.pose.position.set(p.o[0], p.o[1], 0); };
    loadGLB().then(buf => modelRig(buf, holder)).then(fn => { holder.model = fn; onReady && onReady(); })
      .catch(() => { proc.hand.visible = true; holder.failed = true; onReady && onReady(); });
    return holder;
  }
  function scene(rig) {
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight(0xfff4ec, 0x5a6670, 0.6));
    const d = new THREE.DirectionalLight(0xffffff, 1.0); d.position.set(-2, 3, 4); sc.add(d);
    const d2 = new THREE.DirectionalLight(0xffe6d0, 0.3); d2.position.set(3, -1, -2); sc.add(d2);
    const spin = new THREE.Group(), pose = new THREE.Group();
    pose.add(rig.hand); spin.add(pose); sc.add(spin); spin.rotation.set(RX0, RY0, 0);
    rig.spin = spin; rig.pose = pose;
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(0, 0.05, 5.3); cam.lookAt(0, 0, 0);
    return { sc, cam };
  }

  function viewer(el, opts) {
    opts = opts || {};
    const rig = makeRig(() => kick()), { sc, cam } = scene(rig);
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
      rig.apply(cur);
      if (shake) { rig.pose.rotation.z += Math.sin(now / 160) * 0.12; more = true; }
      rig.spin.rotation.set(rx, ry, 0); rig.spin.scale.x = opts.signer ? -1 : (left ? -1 : 1);
      if (!rig.model && !rig.failed) { r.render(sc, cam); running = false; return; }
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
      const rig = makeRig(() => { for (const k in cache) delete cache[k]; window.dispatchEvent(new Event('handchange')); }), s = scene(rig);
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setPixelRatio(1); r.setSize(px, px, false);
      s.cam.aspect = 1; s.cam.updateProjectionMatrix();
      shot = { rig, r, ...s };
    }
    if (!shot.rig.model && !shot.rig.failed) throw new Error('hand model not loaded yet');
    shot.rig.apply(full(k)); shot.rig.spin.scale.x = left ? -1 : 1;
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
