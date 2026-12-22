'use strict';
/* =========================================================
   Super Noah – 3D-Modus, Teil 3: Bild
   ---------------------------------------------------------
   Zeichnet den Spielzustand G mit three.js auf die Fläche
   #game3d. Anzeige, Sprechblasen und Texte kommen weiter von
   der 2D-Fläche, die durchsichtig darüberliegt.
   Weltmaß: 1 Kachel = 1, y zeigt nach oben. Der gerade Weg der
   Spiellogik wird erst hier in Kurven gelegt (siehe bend).
   ========================================================= */

/* ---------------- three.js erst bei Bedarf laden ---------------- */
let d3Loading = null;
function d3Load() {
  if (window.THREE) return Promise.resolve();
  return d3Loading ||= new Promise((ok, fail) => {
    const s = document.createElement('script'), packed = document.getElementById('three-src');
    if (packed) { s.textContent = packed.textContent; document.head.appendChild(s); window.THREE ? ok() : fail(new Error('three')); return; }
    s.src = 'js/three.min.js'; s.onload = () => ok(); s.onerror = () => { d3Loading = null; fail(new Error('three')); };
    document.head.appendChild(s);
  });
}
const d3Able = (() => { let v = null; return () => { if (v == null) try { v = !!document.createElement('canvas').getContext('webgl2'); } catch (e) { v = false; } return v; }; })();

/* ---------------- Aussehen der 15 Welten ---------------- */
// Oberfläche, Wegmitte, Seite oben, Seite unten, Muster, Wasser/Abgrund, Licht, Himmelslicht, Helligkeit
const D3LOOK = [
  ['#69b445', '#deb877', '#a9693a', '#6b4226', 'grass', '#2aa6c4', '#fff1cf', '#bfe6ff', 1],
  ['#c3c6d2', '#8f94a6', '#b3564a', '#6d2f33', 'paving', '#35608e', '#ffdcae', '#ffd1c0', 1],
  ['#c9c6e2', '#aaa6cc', '#8d8aa6', '#4d4878', 'moon', '#2a1c5e', '#e6ddff', '#8f7ce0', 0.95],
  ['#ffffff', '#d7efff', '#9ccdec', '#4b86b8', 'snow', '#3f95cf', '#fff6e4', '#c9ecff', 0.6],
  ['#f2dca0', '#e2c27c', '#c79a63', '#6b5a58', 'sand', '#2b7f9e', '#d6fbff', '#5fd4e6', 0.85],
  ['#7f95ae', '#5b7089', '#48607a', '#22344a', 'metal', '#0f6f86', '#d9f2ff', '#5aa4d8', 1],
  ['#78b257', '#c3b9a8', '#8b8496', '#55506a', 'grass', '#4a7fae', '#ffe3bd', '#c9c6f2', 1],
  ['#d9f2ee', '#a9d9d4', '#5f9fa8', '#28586c', 'tiles', '#2f9a62', '#f1fff8', '#8fe0dc', 0.68],
  ['#8d97b8', '#5c6688', '#4a5480', '#262c54', 'paving', '#233a86', '#ffe3b0', '#8f92f0', 1.05],
  ['#f3d79a', '#c98f4e', '#a4693a', '#5f3b28', 'planks', '#1b9fc8', '#fff0c8', '#a8ecff', 1],
  ['#e2b46c', '#c99a58', '#a8764c', '#66473c', 'gravel', '#7f6a5c', '#ffeec6', '#d3e2ff', 1],
  ['#4fa548', '#c79c5c', '#80603a', '#46402c', 'grass', '#1f8f86', '#fff3b8', '#a9f0cc', 1],
  ['#d08a56', '#a86a48', '#8f4f42', '#553041', 'gravel', '#5a3a58', '#ffd8a0', '#ffc9b8', 1],
  ['#ffe3ee', '#ff9fc4', '#d98a58', '#9a5a42', 'candy', '#ff7fb0', '#fff0e0', '#ffd0ec', 0.64],
  ['#ffffff', '#ffe9b8', '#d9d6ff', '#a79cf0', 'snow', '#b9b2ff', '#fff2dc', '#d8d0ff', 0.6],
];

const D3View = (() => {
  let R = null, scene, cam, M, sun, hemi, sky, ring, blob, arrow, noah, noahKey = '', ride = null, canvas3, post = null, mats = {};
  let level = null, statics = null, pools = {}, ents = new Map(), chapterW = 0, shown = false, last = 0, theta = 0, yaw = 0.62, focus = null, dist = 14, hintT = 0, sig = '';
  let quality = 3, slow = 0, fast = 0, fixed = false, size = '', V, Q1, E1, S1, M1, C1, lights = [];
  const UP_ROT = Math.PI / 2, YAW = 0.62;

  /* ---------- Kurve ---------- */
  const curve = { x0: -30, step: 0.25, cx: [], cz: [], th: [] };
  function buildCurve(w) {
    const s = D3.seed, a = D3.arena, half = 0.95;
    let x = 0, z = 0; curve.cx = []; curve.cz = []; curve.th = [];
    for (let u = curve.x0; u < w + 70; u += curve.step) {
      let k = clamp((u - 4) / 14, 0, 1);
      if (a) k *= clamp(Math.max((a[0] - 3 - u) / 16, (u - a[1] - 4) / 16), 0, 1);
      const th = half * k * (0.62 * Math.sin(u / 15 + s) + 0.5 * Math.sin(u / 33 + s * 2.1));
      curve.cx.push(x); curve.cz.push(z); curve.th.push(th);
      x += Math.cos(th) * curve.step; z += Math.sin(th) * curve.step;
    }
  }
  const look = (arr, u) => { const f = clamp((u - curve.x0) / curve.step, 0, arr.length - 2), i = Math.floor(f); return arr[i] + (arr[i + 1] - arr[i]) * (f - i); };
  const thetaAt = u => look(curve.th, u);
  function bend(u, y, z, out) {
    const t = thetaAt(u);
    return (out || new THREE.Vector3()).set(look(curve.cx, u) - Math.sin(t) * z, y, look(curve.cz, u) + Math.cos(t) * z);
  }
  // Objekt an eine Stelle des Weges setzen, ang = Drehung zur Laufrichtung
  function put(o, u, y, z, ang = 0) { bend(u, y, z, o.position); o.rotation.set(0, -thetaAt(u) - ang, 0); return o; }

  /* ---------- Texturen ---------- */
  const texCache = new Map();
  function canvasTex(key, w, h, draw, repeat) {
    let t = texCache.get(key); if (t) return t;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
    t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    texCache.set(key, t); return t;
  }
  function groundTex(kind) {
    return canvasTex('g-' + kind, 512, 512, (c, w) => {
      let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      c.fillStyle = '#f4f4f4'; c.fillRect(0, 0, w, w);
      const wrap = (x, y, s, f) => { for (const dx of [0, -w, w]) for (const dy of [0, -w, w]) if (x + dx > -s && x + dx < w + s && y + dy > -s && y + dy < w + s) f(x + dx, y + dy); };
      const blots = (n, a, b, dark) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * w, s = a + r() * b, k = r(); wrap(x, y, s, (X, Y) => { c.fillStyle = k < 0.5 ? `rgba(0,0,0,${dark})` : `rgba(255,255,255,${dark * 3})`; c.beginPath(); c.ellipse(X, Y, s, s * (0.5 + k * 0.5), k * 3, 0, 7); c.fill(); }); } };
      const grid = (n, m, brick, line, tone) => { const a = w / n, b = w / m; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = (i + (brick && j % 2 ? 0.5 : 0)) * a, k = r(); for (const dx of [0, -w]) { c.fillStyle = `rgba(0,0,0,${k * tone})`; c.fillRect(x + dx, j * b, a, b); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x + dx + 3, j * b + 3, a - 6, 3); c.fillStyle = `rgba(0,0,0,${line})`; c.fillRect(x + dx, j * b, 3, b); c.fillRect(x + dx, j * b, a, 3); } } };
      if (kind === 'grass') { blots(26, 20, 60, 0.035); for (let i = 0; i < 1500; i++) { const x = r() * w, y = r() * w, k = r(); wrap(x, y, 14, (X, Y) => { c.strokeStyle = k < 0.5 ? 'rgba(0,40,0,.16)' : 'rgba(255,255,220,.5)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + (k - 0.5) * 9, Y - 6 - k * 8); c.stroke(); }); } }
      else if (kind === 'paving') grid(8, 8, true, 0.22, 0.1);
      else if (kind === 'tiles') grid(4, 4, false, 0.16, 0.05);
      else if (kind === 'metal') { grid(3, 3, false, 0.35, 0.13); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (const [a, b] of [[14, 14], [w / 3 - 14, 14], [14, w / 3 - 14], [w / 3 - 14, w / 3 - 14]]) { c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(i * w / 3 + a, j * w / 3 + b, 5, 0, 7); c.fill(); } }
      else if (kind === 'moon') { blots(20, 20, 50, 0.04); for (let i = 0; i < 16; i++) { const x = r() * w, y = r() * w, s = 9 + r() * 26; wrap(x, y, s + 6, (X, Y) => { c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(X, Y, s + 4, 0, 7); c.fill(); c.fillStyle = 'rgba(30,20,80,.2)'; c.beginPath(); c.arc(X + 2, Y + 2, s, 0, 7); c.fill(); }); } }
      else if (kind === 'planks') { const n = 8, b = w / n; for (let j = 0; j < n; j++) { const k = r(); c.fillStyle = `rgba(70,30,0,${0.04 + k * 0.13})`; c.fillRect(0, j * b, w, b); for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(60,20,0,.07)'; c.fillRect(0, j * b + r() * b, w, 1 + r() * 2); } c.fillStyle = 'rgba(40,10,0,.4)'; c.fillRect(0, j * b, w, 3); c.fillRect(((j * 197) % w), j * b, 3, b); } }
      else if (kind === 'gravel') { blots(30, 14, 50, 0.05); for (let i = 0; i < 420; i++) { const x = r() * w, y = r() * w, s = 2 + r() * 6, k = r(); wrap(x, y, s + 2, (X, Y) => { c.fillStyle = 'rgba(40,10,0,.18)'; c.beginPath(); c.arc(X + 1, Y + 2, s, 0, 7); c.fill(); c.fillStyle = k < 0.5 ? '#fff' : '#d8d0c8'; c.beginPath(); c.arc(X, Y, s, 0, 7); c.fill(); }); } }
      else if (kind === 'candy') { blots(14, 20, 40, 0.02); const cs = ['#ff5f9a', '#ffd84a', '#5ac8ff', '#8be05a', '#ffffff', '#b98cff']; for (let i = 0; i < 150; i++) { const x = r() * w, y = r() * w, a = r() * 3; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = cs[i % 6]; c.beginPath(); c.roundRect(-9, -3, 18, 6, 3); c.fill(); c.restore(); } }
      else { blots(40, 16, 60, 0.03); if (kind === 'sand') for (let i = 0; i < 9; i++) { c.strokeStyle = 'rgba(120,60,0,.1)'; c.lineWidth = 6; c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, i * w / 9 + 20 + Math.sin(x / w * Math.PI * 4 + i) * 10); c.stroke(); } }
    }, true);
  }
  const waterTex = () => canvasTex('water', 256, 256, (c, w) => {
    c.fillStyle = '#dcdcdc'; c.fillRect(0, 0, w, w); let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.3)';
    for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * w, a = 14 + r() * 24; for (const dx of [0, -w, w]) for (const dy of [0, -w, w]) { c.beginPath(); c.ellipse(x + dx, y + dy, a, a * 0.62, i, 0, 7); c.stroke(); } }
  }, true);
  const lavaTex = () => canvasTex('lava', 512, 512, (c, w) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, w); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * w, a = 18 + r() * 40, k = r(); for (const dx of [0, -w, w]) for (const dy of [0, -w, w]) { c.fillStyle = k < 0.7 ? 'rgba(150,120,120,.55)' : 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(x + dx, y + dy, a, a * 0.6, i, 0, 7); c.fill(); } }
  }, true);
  const iconTex = (key, draw) => canvasTex('i-' + key, 192, 192, (c, w) => { c.translate(w / 2, w / 2); draw(c); });
  const emojiTex = s => iconTex(s, c => { c.font = '124px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(s, 0, 8); });
  const starTex = theme => iconTex('star' + theme, c => drawCollectIcon(c, theme, 0, 0, 4.4, 0, false));
  const itemTex = (kind, theme) => iconTex('item' + kind + theme, c => { if (kind === 'heart') heartShape(c, 0, -62, 124, '#ff3b4e'); else drawPowerIcon(c, kind, 0, 0, 4, theme); });
  const glowTex = () => canvasTex('glow', 128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });

  /* ---------- Bausteine ---------- */
  const spriteMats = new Map();
  let planeGeo;
  function sprite(tex, s, o = {}) {
    const key = tex.uuid + (o.add || '') + (o.op || '');
    let m = spriteMats.get(key);
    if (!m) { m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: !o.add }); if (o.add) { m.blending = THREE.AdditiveBlending; m.color.set(o.add); } if (o.op) m.opacity = o.op; spriteMats.set(key, m); }
    const p = new THREE.Mesh(planeGeo, m); p.scale.setScalar(s); p.userData.face = true; p.renderOrder = o.add ? 2 : 3; return p;
  }
  // Goldene Medaille mit Bild: Schätze, Aufgaben, Gegenstände
  function medal(tex, s = 1, rim = '~#ffc83a', core = '#8a5a14', glow = '#7a4a10') {
    const g = new THREE.Group(), body = M.mk([['c', rim, 0, 0, 0, 1, 0.16, 1, UP_ROT], ['t', rim, 0, 0, 0, 0.98, 0.98, 1.5], ['c', core, 0, 0, 0, 0.84, 0.18, 0.84, UP_ROT]]);
    g.add(body); body.scale.setScalar(s);
    for (const f of [1, -1]) { const p = new THREE.Mesh(planeGeo, sprite(tex, 1).material); p.scale.setScalar(0.72 * s); p.position.z = 0.11 * s * f; if (f < 0) p.rotation.y = Math.PI; p.renderOrder = 3; g.add(p); }
    const h = new THREE.Group(); h.add(g); h.add(sprite(glowTex(), 2.6 * s, { add: glow })); h.userData.spin = g; return h;
  }
  class Pool {
    constructor(parts, cap, o = {}) {
      this.n = 0; this.cap = cap;
      this.list = (Array.isArray(parts[0]) && typeof parts[0][0] === 'string' ? M.geo(parts, 1) : parts).map(([g, m, k]) => {
        const i = new THREE.InstancedMesh(g, o.mat || m, cap); i.castShadow = o.shadow !== false && k !== '!' && k !== '?'; i.receiveShadow = i.castShadow; i.frustumCulled = false; i.count = 0;
        if (o.color) i.instanceColor = new THREE.BufferAttribute(new Float32Array(cap * 3).fill(1), 3), i.instanceColor.setUsage(THREE.DynamicDrawUsage);
        i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(i); return i;
      });
    }
    add(u, y, z, ang, sx = 1, sy = sx, sz = sx, color, tilt = 0) {
      if (this.n >= this.cap) return;
      bend(u, y, z, V); E1.set(0, -thetaAt(u) - ang, tilt); Q1.setFromEuler(E1); M1.compose(V, Q1, S1.set(sx, sy, sz));
      for (const i of this.list) { i.setMatrixAt(this.n, M1); if (color) i.setColorAt(this.n, color); }
      this.n++;
    }
    end() { for (const i of this.list) { i.count = this.n; i.visible = this.n > 0; i.instanceMatrix.needsUpdate = true; if (i.instanceColor) i.instanceColor.needsUpdate = true; } this.n = 0; }
    free() { for (const i of this.list) { scene.remove(i); i.dispose(); } }
  }

  /* ---------- Boden: gebogene Bänder mit runden Kanten ---------- */
  function ribbon(out, o) {
    const { x0, x1, z0, z1, top, bot, capL, capR, r = 0.16, colors, lip = 0.2 } = o, st = [];
    if (capL) st.push([x0, r], [x0 + r * 0.3, r * 0.3], [x0 + r, 0]); else st.push([x0, 0]);
    const a = capL ? x0 + r : x0, b = capR ? x1 - r : x1, n = Math.max(1, Math.round((b - a) / 0.25));
    for (let i = 1; i < n; i++) st.push([a + (b - a) * i / n, 0]);
    if (capR) st.push([x1 - r, 0], [x1 - r * 0.3, r * 0.3], [x1, r]); else st.push([x1, 0]);
    const N = 12, base = out.pos.length / 3, rows = [];
    for (const [x, d] of st) {
      const l = z0(x), h = z1(x), y = top - d, sc = lip + 0.12 * Math.abs(Math.sin(x * Math.PI)), pts = [], yl = Math.max(bot + 0.02, y - r - sc);
      const P = (z, yy, c, u, v) => pts.push([z, yy, c, u, v]);
      const side = (z, w) => [[z, bot, colors.low, x / 5, bot / 5 + w], [z, (yl + Math.max(bot, yl - 2.2)) / 2, colors.side, x / 5, (yl - 1.1) / 5 + w], [z, yl, colors.side, x / 5, yl / 5 + w], [z, yl + 0.01, colors.lip, x / 5, l / 5]];
      const L = side(l, 0), H = side(h, 0.5);
      for (const q of L) pts.push(q);
      P(l, y - r, colors.lip, x / 5, l / 5); P(l + r * 0.3, y - r * 0.3, colors.lip, x / 5, l / 5);
      for (let i = 0; i <= N; i++) { const z = l + r + (h - l - 2 * r) * i / N; P(z, y, colors.top(x, z, l, h), x / 5, z / 5); }
      P(h - r * 0.3, y - r * 0.3, colors.lip, x / 5, h / 5); P(h, y - r, colors.lip, x / 5, h / 5);
      for (const q of H.reverse()) pts.push(q);
      rows.push(pts);
      for (const [z, yy, c, u, v] of pts) { bend(x, yy, z, V); out.pos.push(V.x, V.y, V.z); out.col.push(c.r, c.g, c.b); out.uv.push(u, v); }
    }
    const k = rows[0].length;
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < k - 1; j++) { const p = base + i * k + j; out.idx.push(p, p + 1, p + k, p + 1, p + k + 1, p + k); }
    for (const [on, row, x, flip] of [[capL, rows[0], x0, 0], [capR, rows[rows.length - 1], x1, 1]]) if (on) {
      const s = out.pos.length / 3; for (const [z, yy, c] of row) { bend(x, yy, z, V); out.pos.push(V.x, V.y, V.z); out.col.push(c.r, c.g, c.b); out.uv.push(z / 5, yy / 5); }
      for (let j = 1; j < k - 1; j++) flip ? out.idx.push(s, s + j, s + j + 1) : out.idx.push(s, s + j + 1, s + j);
    }
  }
  const newOut = () => ({ pos: [], col: [], uv: [], idx: [] });
  function toMesh(out, mat, shadow = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(out.col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2));
    g.setIndex(out.idx); g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (!(Math.abs(n.getX(i)) + Math.abs(n.getY(i)) + Math.abs(n.getZ(i)) > 0.1)) n.setXYZ(i, 0, 1, 0);
    const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; return m;
  }
  const FLOOR = 'GLP><';
  const signature = () => { let s = ''; for (const row of G.lvl.grid) for (const c of row) s += FLOOR.includes(c) ? c : '.'; return s; };
  function buildGround() {
    const lvl = G.lvl, g = lvl.grid, w = lvl.w, h = lvl.h, L = D3LOOK[chapterW], col = s => new THREE.Color(s);
    if (statics.ground) { statics.remove(statics.ground); statics.ground.traverse(m => m.geometry?.dispose()); }
    const grp = statics.ground = new THREE.Group(); statics.add(grp);
    const cTop = col(L[0]), cPath = col(L[1]), cSide = col(L[2]), cLow = col(L[3]), cLip = cTop.clone().multiplyScalar(0.86), lava = chapterW === 3 || chapterW === 7;
    const hot = chapterW === 3 ? ['#3aa9e8', '#9fe4ff', '#1f6fb0'] : chapterW === 7 ? ['#6fe03a', '#d5ff7a', '#2f8f2a'] : ['#ff5a14', '#ffc23a', '#b02408'];
    const at = (x, y) => y < 0 ? '.' : y >= h ? g[h - 1][x] || 'G' : x < 0 || x >= w ? (y >= 12 ? 'G' : '.') : g[y][x];
    const open = new Map(), runs = [], from = -26, to = w + 40;
    for (let x = from; x <= to; x++) {
      const now = new Map();
      if (x < to) for (let y = 0; y < h;) {
        const c = at(x, y); if (!FLOOR.includes(c)) { y++; continue; }
        const span = D3.spans.get(d3Key(x, y)); let e = y + 1;
        if (c !== 'P') while (e < h && at(x, e) === c && String(D3.spans.get(d3Key(x, e))) === String(span)) e++;
        const glass = y === 0 && D3.glass.includes(x);
        const key = [c, y, e, span, glass, ''].join('|'), cut = x % 32 === 0 && !span && c !== 'P', old = cut ? null : open.get(key);
        if (old) { old.x1 = x + 1; now.set(key, old); } else { const r = { c, y, e, span, glass, x0: x, x1: x + 1 }; runs.push(r); now.set(key, r); }
        y = e;
      }
      open.clear(); for (const [k, v] of now) open.set(k, v);
    }
    const outs = {}, get = (k, x) => (outs[k + '|' + Math.floor(x / 32)] ||= newOut());
    const flat = (a, b, c) => ({ top: () => a, lip: b, side: b, low: c });
    const white = col('#ffffff'), tmp = [];
    const shade = (x, z, l, r2) => { // helle Wegmitte, dunklere Ränder
      const m = Math.abs((z - (l + r2) / 2) / ((r2 - l) / 2)), k = clamp((0.62 - m + 0.1 * Math.sin(x * 1.7) + 0.06 * Math.sin(x * 4.1 + z)) * 5, 0, 1), c = new THREE.Color().copy(cTop).lerp(cPath, k);
      return c.multiplyScalar(1 - 0.1 * Math.max(0, m - 0.8) * 5 * 0.2 + 0.05 * Math.sin(x * 0.7 + z * 1.3));
    };
    for (const r of runs) {
      const top = h - r.y, full = r.e >= h, solidL = isSolidChar(at(r.x0 - 1, r.y)) || at(r.x0 - 1, r.y) === r.c, solidR = isSolidChar(at(r.x1, r.y)) || at(r.x1, r.y) === r.c;
      const sp = r.span, lo = x => sp ? Math.max(sp[0], -d3Half(x) - (sp[0] < -8 ? 2 : 0)) : -d3Half(x), hi = x => sp ? Math.min(sp[1], d3Half(x) + (sp[1] > 8 ? 2 : 0)) : d3Half(x);
      const o = { x0: r.x0, x1: r.x1, z0: lo, z1: hi, capL: !solidL || !!sp, capR: !solidR || !!sp };
      if (r.c === 'L') ribbon(get('lava', r.x0), { ...o, top: top - 0.3, bot: -3, capL: false, capR: false, lip: 0, colors: { top: () => col(hot[0]), lip: col(hot[1]), side: col(hot[0]), low: col(hot[2]) } });
      else if (r.glass) ribbon(get('glass', r.x0), { ...o, top: h - r.e + 1.1, bot: h - r.e, colors: flat(col('#bff6ff'), col('#e6ffff'), col('#8fdcec')) });
      else if (r.c === 'P') { const a = cTop.clone().lerp(white, 0.12), b = cSide.clone().lerp(cTop, 0.2); ribbon(get('ground', r.x0), { ...o, capL: true, capR: true, top, bot: top - 0.36, r: 0.12, lip: 0.02, colors: { top: () => a, lip: cLip, side: b, low: cLow } }); }
      else if (r.c === 'G') ribbon(get('ground', r.x0), { ...o, top, bot: full ? -3.2 : h - r.e, r: 0.2, colors: { top: (x, z, a, b) => shade(x, z, a, b), lip: cLip, side: cSide, low: cLow } });
      else ribbon(get('belt', r.x0), { ...o, top, bot: full ? -3.2 : h - r.e, r: 0.1, lip: 0.05, colors: flat(col('#414b5e'), col('#ffb52e'), cLow) });
      if (r.c === '>' || r.c === '<') tmp.push(r);
    }
    for (const [k, o] of Object.entries(outs)) { const kind = k.split('|')[0], m = toMesh(o, mats[kind], kind !== 'lava' && kind !== 'glass'); if (kind === 'glass') m.renderOrder = 1; grp.add(m); }
    statics.belts = tmp; sig = signature();
  }

  /* ---------- Landschaft neben dem Weg ---------- */
  function instances(parts, list, shadow) { // list: [u,y,z,ang,s]
    for (let c = 0; c < list.length;) { // in Abschnitte teilen, damit Unsichtbares wegfällt
      const from = list[c][0]; let e = c; while (e < list.length && list[e][0] < from + 36) e++;
      for (const [ge, mt, k] of M.geo(parts, 1)) {
        const im = new THREE.InstancedMesh(ge, mt, e - c); im.castShadow = shadow && k === ''; im.receiveShadow = k === '';
        for (let i = c; i < e; i++) { const [u, y, z, a, s, f] = list[i]; bend(u, y, z, V); E1.set(0, -thetaAt(u) - a, 0); M1.compose(V, Q1.setFromEuler(E1), S1.set(s, s * (f || 1), s)); im.setMatrixAt(i - c, M1); }
        im.computeBoundingSphere(); statics.add(im);
      }
      c = e;
    }
  }
  function buildScenery() {
    const w = G.lvl.w, S = M.SCENE[chapterW], L = D3LOOK[chapterW], g = G.lvl.grid, rnd = (() => { let n = 1; return () => d3Rand(++n * 1.37 + 40); })();
    const sorted = l => l.sort((a, b) => a[0] - b[0]);
    // Randsteine, Hecken und Zäune
    const edge = [];
    for (let x = -14; x < w + 26; x += 1.15) for (const s of [-1, 1]) {
      const cx = Math.floor(x), top = y => { while (y < 14 && (cx < 0 || cx >= w ? y < 12 : g[y][cx] !== 'G')) y++; return y; };
      let y = cx < 0 || cx >= w ? 12 : (() => { let k = 13; if (g[13][cx] !== 'G') return 99; while (k > 0 && g[k - 1][cx] === 'G') k--; return k; })();
      if (y > 13 || y < 2) continue;
      const near = i => i < 0 || i >= w ? true : g[y][i] === 'G' && (y === 0 || g[y - 1][i] !== 'G');
      if (!near(Math.floor(x - 0.5)) || !near(Math.floor(x + 0.5)) || D3.spans.has(d3Key(cx, y))) continue;
      const z = s * (d3Half(x) - 0.06), slope = (d3Half(x + 0.2) - d3Half(x - 0.2)) / 0.4;
      edge.push([x, 14 - y - 0.04, z, Math.atan(slope * s), 0.86 + rnd() * 0.3]);
    }
    instances(S.edge, sorted(edge), false);
    // Inseln mit Bäumen, Häusern und Fundstücken
    const isl = [], bigs = S.big.map(() => []), small = S.small.map(() => []), sky = chapterW === 14;
    const island = (x, z, r, y, deco) => {
      isl.push([x, y, z, rnd() * 6, r]);
      if (deco) { const n = r > 3 ? 2 : 1; for (let i = 0; i < n; i++) bigs[Math.floor(rnd() * bigs.length)].push([x + (n > 1 ? (i - 0.5) * r * 0.9 : 0) + rnd() * 0.4, y - 0.04, z - rnd() * 0.8, (rnd() - 0.5) * 0.9, 0.95 + rnd() * 0.45]); }
      for (let i = 0; i < 3; i++) { const a = 0.4 + rnd() * 2.4; small[Math.floor(rnd() * small.length)].push([x + Math.cos(a) * r * 0.68, y - 0.05, z + Math.sin(a) * r * 0.62, rnd() * 6, 0.7 + rnd() * 0.45]); }
    };
    for (let x = -16; x < w + 34; x += 6.2 + rnd() * 2.6) { const r = 2.7 + rnd() * 1.6; island(x, -d3Half(x) - r - 1.4 - rnd() * 2.2, r, 1.2 + rnd() * 1.1, true); }
    for (let x = -18; x < w + 40; x += 9 + rnd() * 5) { const r = 3.4 + rnd() * 2.4; island(x, -d3Half(x) - 15 - rnd() * 9, r, 0.9 + rnd() * 2.6, true); }
    for (let x = -14; x < w + 24; x += 9 + rnd() * 5) { const r = 1.9 + rnd() * 1.1; island(x, d3Half(x) + r + 1.8 + rnd() * 2.6, r, 0.2 + rnd() * 0.7, false); }
    const pr = (a, b, c) => sky ? [['s', '#ffffff', 0, -0.2, 0, 2, 0.5, 2], ['s', '#e6e2ff', 0.5, -0.4, 0.4, 1.2, 0.5, 1.2], ['s', '#fff2fb', -0.6, -0.36, 0.2, 1.1, 0.5, 1.3]]
      : [['c', a, 0, -0.06, 0, 1.94, 0.1, 1.94], ['t', a, 0, -0.1, 0, 1.86, 1.86, 1.2, UP_ROT], ['c', b, 0, -0.5, 0, 1.94, 0.8, 1.94], ['c', c, 0, -1.3, 0, 1.8, 0.9, 1.8]];
    instances(pr(L[0], L[2], L[3]), sorted(isl).map(a => [a[0], a[1], a[2], a[3], a[4], 1]), false);
    S.big.forEach((p, i) => instances(p, sorted(bigs[i]), true)); S.small.forEach((p, i) => instances(p, sorted(small[i]), true));
    // Ferne
    const fars = S.far.map(() => []); let k = 0;
    for (let x = -30; x < w + 66; x += 17 + rnd() * 8) { const i = k++ % S.far.length; fars[i].push([x, -1.5, -52 - rnd() * 16, (rnd() - 0.5) * 0.5, 0.8 + rnd() * 0.6]); }
    S.far.forEach((p, i) => instances(p, sorted(fars[i]), false));
    for (let i = 0; i < 5; i++) { const p = S.far[i % S.far.length]; instances(p, [[w + 60 + i * 2, -1.5, (i - 2) * 24 - 8, 1.2, 1.3]], false); }
  }

  /* ---------- Himmel, Licht, Wasser ---------- */
  function rim(m) { // weiche Lichtkante wie bei Spielzeug
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rimK = pow(clamp(1.0 - dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0); outgoingLight += diffuseColor.rgb * rimK * 0.55;\n#include <opaque_fragment>'); };
    return m;
  }
  function init() {
    canvas3 = document.getElementById('game3d');
    R = new THREE.WebGLRenderer({ canvas: canvas3, antialias: false, powerPreference: 'high-performance' });
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.info.autoReset = true;
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(36, VW / VH, 0.5, 260);
    V = new THREE.Vector3(); Q1 = new THREE.Quaternion(); E1 = new THREE.Euler(); S1 = new THREE.Vector3(); M1 = new THREE.Matrix4(); C1 = new THREE.Color();
    planeGeo = new THREE.PlaneGeometry(1, 1);
    M = d3Models(); for (const k of ['', '~']) rim(M.mat[k]);
    const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new THREE.RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.34; pm.dispose();
    hemi = new THREE.HemisphereLight('#fff', '#888', 1.1); scene.add(hemi);
    sun = new THREE.DirectionalLight('#fff', 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; sun.shadow.radius = 5;
    Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 70 }); scene.add(sun, sun.target);
    mats.ground = rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }));
    mats.belt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 });
    mats.lava = new THREE.MeshBasicMaterial({ vertexColors: true }); mats.lava.color.setScalar(1.3);
    mats.glass = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.32, roughness: 0.05, depthWrite: false });
    mats.water = new THREE.MeshStandardMaterial({ roughness: 0.22, metalness: 0.05 });
    sky = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, stars: { value: 0 }, dir: { value: new THREE.Vector3(-0.35, 0.34, -0.87).normalize() } },
      vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 v; uniform vec3 a, b, sunC, dir; uniform float stars;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.98,78.23,37.72))) * 43758.5); }
        void main(){ vec3 d = normalize(v); float k = smoothstep(-0.04, 0.55, d.y); vec3 c = mix(b, a, k);
          float s = max(0., dot(d, dir)); c += sunC * (pow(s, 7.) * .3 + smoothstep(.9945, .9965, s) * .9);
          if (stars > 0.) { vec3 g = floor(d * 90.); float n = h(g); c += step(.991, n) * vec3(1.2) * smoothstep(.5, .1, length(fract(d * 90.) - .5)) * stars; }
          gl_FragColor = vec4(c, 1.); }` }));
    sky.frustumCulled = false; scene.add(sky);
    ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 8, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff6a2a').multiplyScalar(1.2) })); ring.rotation.x = UP_ROT; scene.add(ring);
    blob = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ map: glowTex(), color: '#000000', transparent: true, opacity: 0.42, depthWrite: false })); blob.rotation.x = -UP_ROT; scene.add(blob);
    arrow = M.mk([['k', '!ffd23c', 0.86, 0, 0, 0.26, 0.34, 0.1, 0, 0, -1.57]]); scene.add(arrow);
    initPost();
  }
  function setupLook() {
    const L = D3LOOK[chapterW], P = PALETTES[chapterW], horizon = new THREE.Color(P[1]), a = new THREE.Color(P[0]), dark = [2, 5, 8].includes(chapterW);
    sky.material.uniforms.a.value.copy(a); sky.material.uniforms.b.value.copy(horizon); sky.material.uniforms.sunC.value.set(L[6]); sky.material.uniforms.stars.value = dark ? 1 : 0;
    scene.fog = new THREE.Fog(horizon.clone().lerp(a, 0.25), chapterW === 4 ? 18 : 30, chapterW === 4 ? 82 : 118);
    sun.color.set(L[6]); sun.intensity = (dark ? 2.3 : 3) * L[8]; hemi.color.set(L[7]); hemi.groundColor.set(L[1]).multiplyScalar(0.55); hemi.intensity = (dark ? 1.7 : 1.35) * L[8];
    mats.ground.map = groundTex(L[4]); mats.ground.map.repeat.set(1, 1); mats.ground.needsUpdate = true;
    mats.ground.roughness = [3, 5, 7].includes(chapterW) ? 0.45 : 0.85;
    mats.lava.map = lavaTex(); mats.lava.needsUpdate = true;
    const wt = waterTex().clone(); wt.repeat.set(60, 60); wt.needsUpdate = true; mats.water.map?.dispose(); mats.water.map = wt; mats.water.color.set(L[5]); mats.water.needsUpdate = true;
    mats.water.roughness = [2, 4, 10, 12, 14].includes(chapterW) ? 0.9 : 0.2;
    if ([4, 10].includes(chapterW)) { mats.water.map = groundTex(chapterW === 4 ? 'sand' : 'gravel').clone(); mats.water.map.repeat.set(50, 50); mats.water.map.needsUpdate = true; mats.water.color.set(chapterW === 4 ? '#8fc4b0' : '#a08468'); }
  }

  /* ---------- Nachbearbeitung: Tiefenunschärfe, Leuchten, Farbton ---------- */
  function initPost() {
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
    const sc = new THREE.Scene(); sc.add(quad);
    const vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
    const mk = (fs, un) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 u;' + fs, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false });
    const T0 = () => ({ value: null }), F = v => ({ value: v });
    const lin = 'uniform float near, far, foc; float dist(float d){ return near * far / (far - d * (far - near)); } float coc(float z){ return max(smoothstep(foc * 1.2, foc * 2.7, z), .8 * smoothstep(foc * .72, foc * .3, z)); }';
    post = {
      quad, sc, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
      down: mk('uniform sampler2D t, d;' + lin + 'void main(){ float k = coc(dist(texture2D(d, u).r)); vec3 c = texture2D(t, u).rgb; if (!(c.r + c.g + c.b < 1e4)) c = vec3(0.); gl_FragColor = vec4(min(c, vec3(4.)) * (k + .002), k + .002); }', { t: T0(), d: T0(), near: F(0.5), far: F(260), foc: F(14) }),
      bright: mk('uniform sampler2D t; void main(){ vec3 c = texture2D(t, u).rgb; if (!(c.r + c.g + c.b < 1e4)) c = vec3(0.); c = min(c, vec3(5.)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.15, 1.5, l), 1.); }', { t: T0() }),
      blur: mk('uniform sampler2D t; uniform vec2 s; void main(){ vec4 c = vec4(0.); float w = 0.; for (int i = -7; i <= 7; i++) { float f = exp(-float(i * i) / 22.); c += texture2D(t, u + s * float(i)) * f; w += f; } gl_FragColor = c / w; }', { t: T0(), s: { value: new THREE.Vector2() } }),
      final: mk('uniform sampler2D t, d, b, g;' + lin + `
        vec3 neutral(vec3 c){ float x = min(c.r, min(c.g, c.b)); float o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < .76) return c; float dd = .24; float np = 1. - dd * dd / (p + dd - .76); c *= np / p; float gg = 1. - 1. / (.15 * (p - np) + 1.); return mix(c, vec3(np), gg); }
        void main(){ vec3 c = texture2D(t, u).rgb; vec4 q = texture2D(b, u); c = mix(c, q.rgb / q.a, coc(dist(texture2D(d, u).r)));
          c += texture2D(g, u).rgb * .7; float y = dot(c, vec3(.3, .59, .11)); c = max(vec3(0.), mix(vec3(y), c, .98)); c = neutral(c * 1.04);
          vec2 e = u - .5; c *= 1. - dot(e, e) * .42; c = mix(12.92 * c, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(.0031308, c)); c = mix(c, c * c * (3. - 2. * c), .3); gl_FragColor = vec4(c, 1.); }`, { t: T0(), d: T0(), b: T0(), g: T0(), near: F(0.5), far: F(260), foc: F(14) }),
    };
  }
  function resize3() {
    const cssW = canvas.clientWidth || VW, cssH = canvas.clientHeight || VH, key = [cssW, cssH, quality, window.devicePixelRatio].join();
    if (key === size) return; size = key;
    const pr = Math.min([0.62, 0.85, 1.15, 2][quality] * 1, window.devicePixelRatio || 1, quality === 3 ? Math.sqrt(2.6e6 / (cssW * cssH)) : 9);
    R.setPixelRatio(pr); R.setSize(cssW, cssH, false); canvas3.style.width = cssW + 'px'; canvas3.style.height = cssH + 'px';
    const on = quality > 0, map = quality > 1 ? 2048 : 1024;
    sun.castShadow = on; if (sun.shadow.mapSize.x !== map) { sun.shadow.mapSize.set(map, map); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    for (const k of ['main', 'a', 'b', 'c', 'd']) post[k]?.dispose();
    post.main = null; if (quality < 2) return;
    const w = Math.max(2, Math.floor(cssW * pr)), h = Math.max(2, Math.floor(cssH * pr)), o = { type: THREE.HalfFloatType, depthBuffer: false };
    post.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    post.a = new THREE.WebGLRenderTarget(w / 3 | 0, h / 3 | 0, o); post.b = new THREE.WebGLRenderTarget(w / 3 | 0, h / 3 | 0, o);
    post.c = new THREE.WebGLRenderTarget(w / 5 | 0, h / 5 | 0, o); post.d = new THREE.WebGLRenderTarget(w / 5 | 0, h / 5 | 0, o);
  }
  function present() {
    if (!post.main) { R.toneMapping = THREE.NeutralToneMapping; R.setRenderTarget(null); R.render(scene, cam); return; }
    const P = post, pass = (m, to) => { P.quad.material = m; R.setRenderTarget(to); R.render(P.sc, P.cam); };
    R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(P.main); R.render(scene, cam);
    for (const m of [P.down, P.final]) m.uniforms.foc.value = dist;
    P.down.uniforms.t.value = P.bright.uniforms.t.value = P.final.uniforms.t.value = P.main.texture; P.down.uniforms.d.value = P.final.uniforms.d.value = P.main.depthTexture;
    const blur = (a, b, k) => { const s = P.blur.uniforms; s.t.value = a.texture; s.s.value.set(k / a.width, 0); pass(P.blur, b); s.t.value = b.texture; s.s.value.set(0, k / a.height); pass(P.blur, a); };
    const z = P.a.height / 190;
    pass(P.down, P.a); blur(P.a, P.b, 0.75 * z); pass(P.bright, P.c); blur(P.c, P.d, 1.3 * z);
    P.final.uniforms.b.value = P.a.texture; P.final.uniforms.g.value = P.c.texture; pass(P.final, null);
  }

  /* ---------- Figuren zu den Spielobjekten ---------- */
  const SYMBOL = () => emojiTex(chapter()[4]);
  function rocket() {
    const g = M.mk([['c', '#eef2f8', 0, 2, 0, 1.3, 2.6, 1.3], ['h', '#e8302c', 0, 3.3, 0, 1.3, 2.4, 1.3], ['c', '#e8302c', 0, 1, 0, 1.36, 0.3, 1.36], ['s', '#46a9ff', 0, 2.6, 0.58, 0.6, 0.6, 0.3], ['t', '~#c9d2e2', 0, 2.6, 0.66, 0.6], ['k', '#e8302c', 0.85, 0.9, 0, 0.7, 1.6, 0.2], ['k', '#e8302c', -0.85, 0.9, 0, 0.7, 1.6, 0.2], ['k', '#e8302c', 0, 0.9, 0.85, 0.2, 1.6, 0.7], ['c', '#59647a', 0, 0.55, 0, 0.9, 0.4, 0.9]]);
    M.joint(g, 'flame', 0, 0.4, 0, [['k', '!ff9a2e', 0, -0.7, 0, 0.9, 1.8, 0.9, Math.PI], ['k', '!fff0a0', 0, -0.5, 0, 0.5, 1.2, 0.5, Math.PI]]);
    g.userData.anim = (t, e) => { const f = g.userData.j.flame; f.visible = e.anim > 0.6; f.scale.y = 1 + Math.sin(t * 40) * 0.2; }; return g;
  }
  function across(parts) { return parts; }
  function make(e) {
    const theme = G.lvl.theme, half = d3Half((e.x + e.w / 2) / T);
    switch (e.type) {
      case 'walker': return M.walker(chapterW);
      case 'spiky': return M.spiky(chapterW);
      case 'flyer': return M.flyer(chapterW);
      case 'jumper': return M.jumper(chapterW);
      case 'fire': return M.fire();
      case 'foe': return M.foe(e.kind, e.sx);
      case 'urchin': return M.urchin(chapterW);
      case 'jelly': return M.jelly();
      case 'boss': return M.boss(chapterW);
      case 'waggon': return M.waggon();
      case 'peel': return M.mk([0, 1, 2, 3].map(i => ['s', '#ffe135', Math.cos(i * 1.57) * 0.2, 0.08, Math.sin(i * 1.57) * 0.2, 0.42, 0.09, 0.18, 0, -i * 1.57, 0.25]).concat([['c', '#a07818', 0, 0.2, 0, 0.09, 0.16, 0.09]]));
      case 'puddle': return M.mk([['s', '~#b5651d', 0, 0.02, 0, 1.6, 0.08, 1.4], ['s', '#ffd08a', -0.2, 0.05, 0.1, 0.5, 0.05, 0.3]]);
      case 'meteor': return theme === 'ice' ? M.mk([['k', '#bff0ff', 0, 0, 0, 0.6, 1.3, 0.6, Math.PI], ['s', '#ffffff', 0, 0.6, 0, 0.6, 0.3, 0.6]]) : M.mk([['s', '#7a5648', 0, 0, 0, 0.9, 0.84, 0.86], ['s', '!ff8a2a', -0.12, 0.2, 0, 0.8, 0.8, 0.7], ['k', '!ffc23c', -0.45, 0.75, 0, 0.6, 1.3, 0.6, 0, 0, 0.5]]);
      case 'star': { const g = medal(starTex(theme), 0.95); g.userData.bob = 1; if (e.had) g.scale.setScalar(0.8); return g; }
      case 'item': { const g = medal(itemTex(e.item, theme), 0.86, '~#e9eef8', '#2f6bd0', '#1c4a8a'); g.userData.bob = 1; return g; }
      case 'task': { const g = medal(chapterW === 7 ? emojiTex(['🔴', '🟡', '🟠'][Math.floor((e.sx - 10) / 42)]) : SYMBOL(), 1.05, '~#ffb52e', '#fff2c4', '#8a5a10'); g.userData.bob = 1; return g; }
      case 'potion': { const g = M.mk([['s', '?dff8ff', 0, 0, 0, 0.8], ['s', '!b45cff', 0, -0.06, 0, 0.62, 0.54, 0.62], ['c', '?dff8ff', 0, 0.5, 0, 0.28, 0.4, 0.28], ['c', '#a4693a', 0, 0.72, 0, 0.26, 0.16, 0.26]]); g.add(sprite(glowTex(), 2.2, { add: '#5a2a90' })); g.userData.bob = 1; return g; }
      case 'secret': { const g = M.mk([['t', '!c77dff', 0, 0.1, 0, 1.3, 1.6, 1.6], ['s', '#2a1050', 0, 0.1, 0, 1.1, 1.4, 0.16]]); g.add(sprite(emojiTex('❔'), 0.7), sprite(glowTex(), 3, { add: '#5a2a90' })); g.userData.anim = t => { g.userData.sway = Math.sin(t * 2) * 0.2; }; g.userData.center = 1; return g; }
      case 'spring': { const g = M.mk([['c', '#59647a', 0, 0.06, 0, 1.1, 0.12, 1.1]]); M.joint(g, 'coil', 0, 0.1, 0, theme === 'candy' ? [['s', '#ffcf5a', 0, 0.24, 0, 1, 0.56, 1], ['s', '#a5582a', 0, 0.46, 0, 0.8, 0.2, 0.8]] : [0, 1, 2, 3].map(i => ['t', '~#d5dcea', 0, 0.06 + i * 0.1, 0, 0.6, 0.6, 0.7, UP_ROT]).concat([['c', '#ff4b3e', 0, 0.5, 0, 1.05, 0.14, 1.05], ['c', '#ffffff', 0, 0.58, 0, 0.6, 0.04, 0.6]])); g.userData.anim = (t, q) => { g.userData.j.coil.scale.y = q.squash > 0 ? 0.45 : 1 + Math.sin(t * 5) * 0.04; }; return g; }
      case 'mplat': {
        const w = e.w / T, c = D3LOOK[chapterW], g = theme === 'sky' ? M.mk([['s', '#ffffff', 0, -0.2, 0, w * 1.1, 0.5, 3.4], ['s', '#fff2fb', w * 0.3, -0.3, 0.6, w * 0.6, 0.5, 2], ['s', '#e6e2ff', -w * 0.3, -0.34, -0.5, w * 0.6, 0.5, 2.2]])
          : M.mk([['b', c[0], 0, -0.1, 0, w, 0.2, 3.4], ['b', c[2], 0, -0.3, 0, w * 0.94, 0.26, 3.2], ...[-1, 1].flatMap(a => [-1, 1].map(b => ['c', '~#ffc83a', a * (w / 2 - 0.25), 0.02, b * 1.4, 0.24, 0.06, 0.24]))]);
        if (chapterW === 10 || chapterW === 11) for (const a of [-1.3, 1.3]) { const r = M.mk([['c', chapterW === 11 ? '#5d8f3a' : '#2c3148', 0, 8, a, 0.08, 16, 0.08]]); g.add(r); } return g;
      }
      case 'laser': { const g = new THREE.Group(), h = e.h / T, z = half + 0.05; g.add(M.mk([-1, 1].flatMap(s => [['b', '#3b4f66', 0, h / 2, s * z, 0.4, h + 0.3, 0.4], ['s', '#ffb52e', 0, h + 0.2, s * z, 0.36]]))); const n = Math.max(2, Math.round(h / 0.5)), beams = [...Array(n)].map((_, i) => ['c', '!ff2d4a', 0, (i + 0.5) * h / n, 0, 0.1, z * 2, 0.1, UP_ROT]); M.joint(g, 'on', 0, 0, 0, beams); M.joint(g, 'warn', 0, 0, 0, beams.map(b => ['c', '!7a1424', 0, b[3], 0, 0.04, z * 2, 0.04, UP_ROT])); g.userData.anim = (t, q) => { g.userData.j.on.visible = q.on; g.userData.j.warn.visible = !q.on && (q.warn ? Math.floor(t * 14) % 2 > 0 : true); }; return g; }
      case 'wind': { const g = new THREE.Group(); for (let i = 0; i < 7; i++) M.joint(g, 'w' + i, 0, 0, 0, [['t', '?ffffff', 0, 0, 0, 2.2, 2.2, 1, UP_ROT]]); g.userData.anim = t => { for (let i = 0; i < 7; i++) { const o = g.userData.j['w' + i], k = (t * 0.45 + i / 7) % 1; o.position.y = k * 8; o.scale.setScalar(0.6 + k * 0.6); } }; g.userData.wide = 1; return g; }
      case 'ladder': return M.mk([...[-0.42, 0.42].map(z => ['b', '#ffb932', 0, 3.9, z, 0.14, 7.9, 0.12]), ...[...Array(16)].map((_, i) => ['b', '#ffe599', 0, 0.3 + i * 0.49, 0, 0.12, 0.12, 0.84])]);
      case 'check': { const g = M.mk([-1, 1].flatMap(s => [['c', '#f2f2f2', 0, 1.2, s * (half - 0.4), 0.13, 2.4, 0.13], ['s', '~#ffc83a', 0, 2.45, s * (half - 0.4), 0.28], ['c', '#59647a', 0, 0.08, s * (half - 0.4), 0.5, 0.16, 0.5]])); for (const s of [-1, 1]) { M.joint(g, 'r' + s, 0, 0.7, s * (half - 0.4), [['b', '#ef5350', -0.42, 0, 0, 0.8, 0.52, 0.06]]); M.joint(g, 'g' + s, 0, 2, s * (half - 0.4), [['b', '#4cd964', -0.42, 0, 0, 0.8, 0.52, 0.06]]); } g.userData.anim = (t, q) => { const j = g.userData.j; for (const s of [-1, 1]) { j['r' + s].visible = !q.active; j['g' + s].visible = q.active; j['g' + s].rotation.y = Math.sin(t * 5 + s) * 0.3; j['r' + s].rotation.y = Math.sin(t * 3 + s) * 0.15; } }; return g; }
      case 'sign': { const g = M.mk([['c', '#8a5a34', 0, 0.45, 0, 0.14, 0.9, 0.14], ['b', '#d9a05a', 0, 1.05, 0, 1.2, 0.8, 0.14], ['b', '#f6d69a', 0, 1.05, 0.05, 1.02, 0.62, 0.1]]); const s = new THREE.Mesh(planeGeo, sprite(emojiTex('💬'), 1).material); s.scale.setScalar(0.52); s.position.set(0, 1.05, 0.12); g.add(s); g.userData.z = -half + 0.7; g.userData.yaw = -0.45; return g; }
      case 'goal': {
        const g = new THREE.Group(), z = half - 0.2, flag = []; for (let i = 0; i < 14; i++) for (let k = 0; k < 2; k++) flag.push(['b', (i + k) % 2 ? '#ffffff' : '#20243a', 0, 3.95 + k * 0.42, -z + (i + 0.5) * 2 * z / 14, 0.12, 0.42, 2 * z / 14]);
        const arch = M.mk([...[-1, 1].flatMap(s => [['c', '#e8302c', 0, 2.2, s * z, 0.36, 4.4, 0.36], ['c', '#ffffff', 0, 1.2, s * z, 0.38, 0.5, 0.38], ['c', '#ffffff', 0, 2.6, s * z, 0.38, 0.5, 0.38], ['s', '~#ffc83a', 0, 4.7, s * z, 0.6]]), ...flag]); arch.position.x = -1.3; g.add(arch);
        const kind = chapterW === 2 || chapterW === 5 ? rocket() : M.vehicle(chapterW); kind.position.set(0.6, 0, chapterW === 14 ? -1.2 : -0.9); kind.scale.setScalar(chapterW === 0 || chapterW === 6 ? 1.35 : 1.1); g.add(kind); g.userData.car = kind;
        g.userData.anim = (t, q) => { kind.userData.anim?.(t, q); }; return g;
      }
    }
    return new THREE.Group();
  }
  const faceCam = o => { o.traverse(c => { if (c.userData.face) { c.parent.updateWorldMatrix(true, false); c.parent.getWorldQuaternion(Q1).invert(); c.quaternion.copy(Q1).multiply(cam.quaternion); } }); };

  function syncEntities(px, t) {
    const range = 34, seen = new Set(), back = 15;
    for (const e of G.ents) {
      if (e.dead || e.type === 'coin' || e.type === 'meteors') continue;
      const u = (e.x + e.w / 2) / T; if (u < px - back - e.w / T || u > px + range) continue;
      let o = ents.get(e); if (!o) { o = make(e); ents.set(e, o); scene.add(o); }
      seen.add(e);
      const d = o.userData, bottom = 14 - (e.y + e.h) / T, mid = 14 - (e.y + e.h / 2) / T, z = d.z ?? e.z ?? 0;
      let ang = 0, y = bottom; o.scale.setScalar(1); o.visible = true;
      const vz = e.vz || 0, chase = () => Math.atan2(vz * 1.2, (e.vx || 0) / T);
      switch (e.type) {
        case 'walker': ang = chase(); if (e.squash) o.scale.set(1.3, 0.25, 1.3); break;
        case 'spiky': ang = chase(); break;
        case 'flyer': case 'jelly': y = e.type === 'jelly' ? bottom : mid; ang = e.type === 'jelly' ? 0 : e.face > 0 ? 0.3 : Math.PI - 0.3; if (e.type === 'jelly') ang = Math.atan2((G.player.z || 0) - z, G.player.x / T - u); break;
        case 'jumper': case 'meteor': case 'star': case 'item': case 'task': case 'potion': case 'secret': y = mid; break;
        case 'jelly': break;
        case 'mplat': y = 14 - e.y / T; break;
        case 'foe': ang = e.kind === 'cloud' ? 0 : e.kind === 'gummy' ? 0.6 : Math.atan2(clamp((G.player.z || 0) - z, -2, 2), (e.face || -1) * 2); break;
        case 'boss': ang = Math.atan2(clamp((G.player.z || 0) - z, -3, 3), (e.face || -1) * 4); if (e.state === 'dead') { const k = Math.max(0.02, 1 - e.deadT / 1.5); o.scale.setScalar(k); ang += e.deadT * 9; } else if (e.hurtT > 0) { o.scale.set(1.12, 0.86 + Math.sin(t * 30) * 0.05, 1.12); o.visible = Math.floor(t * 16) % 4 > 0; } else if (e.flashT > 0) o.scale.setScalar(1.05); break;
        case 'waggon': y = bottom; break;
      }
      put(o, u, y, z, ang + (d.yaw || 0));
      d.anim?.(t, e);
      if (d.sway) o.rotation.y += d.sway;
      if (d.bob) { o.position.y += Math.sin(t * 2.6 + u) * 0.09; o.rotation.y = Math.PI / 2 - Math.atan2(cam.position.z - o.position.z, cam.position.x - o.position.x) + (e.type === 'task' ? Math.sin(t * 2) * 0.4 : Math.sin(t * 1.7 + u) * 0.55); if (e.type === 'item') o.scale.setScalar(Math.max(0.2, 1 - (e.rise || 0) / 60)); }
      if (e.type === 'goal') goalAnim(o, e, t);
      faceCam(o);
    }
    for (const [e, o] of ents) if (!seen.has(e) && !(typeof e === 'string')) { scene.remove(o); ents.delete(e); }
  }
  function goalAnim(o, e, t) {
    const car = o.userData.car, a = e.anim || 0, launch = chapterW === 2 || chapterW === 5, fly = [6, 7, 14].includes(chapterW), k = Math.max(0, a - 0.8);
    if (launch || fly) { car.position.y = k * k * (launch ? 4.4 : 1.6); } else if (!G.lvl.def.ride && chapterW !== 0) car.position.x = 0.6 + k * k * 5; else car.position.y = a > 0 ? Math.abs(Math.sin(a * 6)) * 0.3 : 0;
    if (a > 0 && !launch && !G.lvl.def.ride && !car.userData.rider && !G.player.visible) { const s = Store.current(), n = M.noah(s?.outfit, 'helmet', ''); n.position.set(car.userData.seat[0], car.userData.seat[1] - 0.3, 0); car.add(n); car.userData.rider = n; M.animNoah(n, { run: 0 }, t, { cheer: true }); }
    if (car.userData.rider) M.animNoah(car.userData.rider, { run: 0 }, t, { cheer: true });
  }
  // Einmalige Dinge mit festem Namen (Preis, Stern, Feuerwand …)
  function extra(name, on, create, place) {
    let o = ents.get(name);
    if (!on) { if (o) { scene.remove(o); ents.delete(name); } return; }
    if (!o) { o = create(); ents.set(name, o); scene.add(o); }
    place(o); faceCam(o);
  }

  /* ---------- Viele kleine Dinge ---------- */
  function buildPools() {
    for (const p of Object.values(pools)) p.free();
    const L = D3LOOK[chapterW], th = THEMES[G.lvl.theme], br = th.brick, bl = th.brickLine;
    const face = s => [['b', '#ffffff', 0, s, 0.5, 0.18, 0.5, 0.06], ['b', '#ffffff', 0, s, -0.5, 0.18, 0.5, 0.06], ['b', '#ffffff', 0.5, s, 0, 0.06, 0.5, 0.18], ['b', '#ffffff', -0.5, s, 0, 0.06, 0.5, 0.18]];
    pools = {
      coin: new Pool([['c', '~#ffc22e', 0, 0, 0, 0.56, 0.1, 0.56, UP_ROT], ['t', '~#ffd960', 0, 0, 0, 0.54, 0.54, 0.9], ['b', '#fff1b0', 0, 0, 0, 0.1, 0.3, 0.14], ['b', '#fff1b0', 0, 0, 0, 0.3, 0.1, 0.14]], 260),
      glow: new Pool([[planeGeo, new THREE.MeshBasicMaterial({ map: glowTex(), color: '#6b430c', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), '!']], 260),
      Q: new Pool([['b', '#ffb52e', 0, 0, 0, 1, 1, 1], ['b', '#d07a10', 0, 0.44, 0, 1.03, 0.12, 1.03], ['b', '#d07a10', 0, -0.44, 0, 1.03, 0.12, 1.03], ...face(0)], 220),
      U: new Pool([['b', '#a08a70', 0, 0, 0, 1, 1, 1], ['b', '#7f6b55', 0, 0.44, 0, 1.02, 0.1, 1.02]], 220),
      B: new Pool([['b', br, 0, 0, 0, 0.98, 0.98, 0.98], ['b', bl, 0, 0.02, 0, 1, 0.07, 1], ['b', bl, 0.02, 0.26, 0, 0.08, 0.46, 1], ['b', bl, -0.2, -0.24, 0, 0.08, 0.46, 1]], 900),
      X: new Pool([['c', '~#8f9cb4', 0, 0, 0, 0.26, 1, 0.26], ['b', '#ffb52e', 0, 0, 0, 0.3, 0.16, 1.05], ['s', '~#ffc83a', 0, 0, 0, 0.36]], 240),
      dot: new Pool([['s', '#ffffff', 0, 0, 0, 1]], 420, { color: true, shadow: false }),
      chunk: new Pool([['b', '#ffffff', 0, 0, 0, 1, 1, 1]], 160, { color: true }),
      star: new Pool([['b', '!ffffff', 0, 0, 0, 0.9, 0.3, 0.3], ['b', '!ffffff', 0, 0, 0, 0.3, 0.9, 0.3], ['s', '!ffffff', 0, 0, 0, 0.55]], 260, { color: true, shadow: false }),
      puff: new Pool([[M.geo([['s', '#ffffff', 0, 0, 0, 1]], 1)[0][0], new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.55, roughness: 1, depthWrite: false }), '?']], 220, { color: true, shadow: false }),
      drop: new Pool([['s', '~#49c4ff', 0, 0, 0, 1], ['s', '#e6f9ff', -0.16, 0.2, 0.16, 0.4]], 160, { shadow: false }),
      flame: new Pool([['k', '!ff5a1c', 0, 0.5, 0, 0.9, 1.4, 0.9], ['k', '!ffc92e', 0.1, 0.36, 0.1, 0.6, 1, 0.6]], 120, { shadow: false }),
      arrow: new Pool([['b', '!ffd23c', 0, 0, 0.16, 0.5, 0.05, 0.14, 0, 0.7], ['b', '!ffd23c', 0, 0, -0.16, 0.5, 0.05, 0.14, 0, -0.7]], 160, { shadow: false }),
      blob: new Pool([[(() => { const g = planeGeo.clone(); g.rotateX(-UP_ROT); return g; })(), new THREE.MeshBasicMaterial({ map: glowTex(), color: '#000', transparent: true, opacity: 0.34, depthWrite: false }), '?']], 90),
    };
  }
  const colCache = new Map();
  function rgb(s) { let c = colCache.get(s); if (!c) { const m = /rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/.exec(s); c = m ? new THREE.Color(`rgb(${m[1]},${m[2]},${m[3]})`) : new THREE.Color(s); colCache.set(s, c); } return c; }
  function syncPools(px, t) {
    const lvl = G.lvl, a = Math.floor(px - 17), b = Math.floor(px + 36), camAng = Math.atan2(cam.position.z - focus.z, cam.position.x - focus.x);
    for (let x = Math.max(0, a); x < Math.min(lvl.w, b); x++) for (let y = 0; y < lvl.h; y++) {
      const c = lvl.grid[y][x]; if (c !== 'Q' && c !== 'B' && c !== 'U' && (c !== 'X' || y < 6)) continue;
      const s = D3.spans.get(d3Key(x, y)), bump = lvl.bumps[x + ',' + y], yy = 14 - y - 0.5 + (bump ? Math.sin(Math.min(1, bump / 0.18) * Math.PI) * 0.25 : 0), h = d3Half(x + 0.5);
      const lo = s ? s[0] : -h, hi = s ? s[1] : h, n = s && hi - lo < 1.6 ? 1 : Math.round((hi - lo) / 1.02), w = (hi - lo) / n;
      for (let i = 0; i < n; i++) pools[c].add(x + 0.5, yy, lo + (i + 0.5) * w, 0, 1, 1, n === 1 ? w : w * 0.99);
    }
    for (const e of G.ents) {
      const u = (e.x + e.w / 2) / T; if (u < a || u > b || e.dead) continue;
      if (e.type === 'coin') { const y = 14 - (e.y + e.h / 2) / T + Math.sin(t * 3 + u) * 0.05; pools.coin.add(u, y, e.z, t * 2.4 + u, 1); faceGlow(u, y, e.z, 1.5); }
      if (['walker', 'spiky', 'flyer', 'foe', 'jelly', 'item', 'star', 'task', 'boss', 'mplat', 'meteor', 'coin'].includes(e.type) && e.z != null && (e.type !== 'coin' || u < px + 16)) {
        const fy = e.type === 'mplat' ? e.y + 24 : e.y + e.h - 8, gy = d3GroundY(e.x + e.w / 2, fy, e.z); if (gy == null || gy < 0) continue;
        const off = 14 - (e.y + e.h) / T - gy, k = clamp(1 - off / 6, 0.25, 1); pools.blob.add(u, gy + 0.03, e.z, 0, (e.w / T + 0.5) * k, 1, (e.type === 'mplat' ? 3.4 : e.w / T + 0.5) * k);
      }
    }
    for (const r of statics.belts || []) for (let x = r.x0; x < r.x1; x++) if (x > a && x < b) for (const z of [-2, 0, 2]) { const k = r.c === '>' ? 1 : -1, f = ((t * 1.6 * k) % 1 + 1) % 1; pools.arrow.add(x + f, 14 - r.y + 0.03, z, k > 0 ? 0 : Math.PI, 1); }
    for (const d of G.drops) pools.drop.add(d.x / T, 14 - d.y / T, d.z || 0, 0, d.r / T * 2.1);
    for (const s of G.shots) {
      const u = s.x / T, y = 14 - s.y / T, r = s.r / T * 2.2, z = s.z || 0, spin = t * 7;
      if (s.splat) { pools.dot.add(u, y - 0.2, z, 0, r * 1.8, 0.12, r * 1.8, rgb('#76ff03')); continue; }
      switch (s.kind) {
        case 'fire': pools.flame.add(u, y - 0.2, z, spin, r, r * (0.9 + Math.sin(t * 30) * 0.15), r); break;
        case 'wave': for (let i = -6; i <= 6; i++) { const h = d3Half(u); pools.puff.add(u, y - 0.1, i / 6 * h, 0, 0.7, 0.9 + Math.sin(i * 2 + t * 20) * 0.2, 0.9, rgb('#ffd98a')); } break;
        case 'bolt': pools.star.add(u, y, z, 0, 0.9, 0.6, 0.9, rgb('#ffeb3b')); break;
        case 'magic': pools.star.add(u, y, z, spin, 1.1, 1.1, 1.1, rgb('#ff3a6a')); pools.dot.add(u, y, z, 0, 0.5, 0.5, 0.5, rgb('#72172b')); break;
        case 'banana': pools.chunk.add(u, y, z, spin, 0.7, 0.2, 0.22, rgb('#ffe135'), t * 9); break;
        case 'bag': pools.dot.add(u, y, z, 0, r, r, r, rgb('#a8805a')); pools.dot.add(u, y + r * 0.5, z, 0, r * 0.4, r * 0.4, r * 0.4, rgb('#ffd54f')); break;
        default: pools.dot.add(u, y, z, 0, r, r, r, rgb({ snow: '#ffffff', ink: '#3b1f9a', flask: '#8dff3a', slime: '#76ff03', karamell: '#b5651d' }[s.kind] || '#76ff03'));
          pools.dot.add(u - s.vx / T * 0.05, y + s.vy / T * 0.05, z, 0, r * 0.6, r * 0.6, r * 0.6, rgb({ snow: '#dcefff', ink: '#5e35b1', karamell: '#ffd08a' }[s.kind] || '#d5ff9a'));
      }
    }
    for (const q of G.parts) {
      if (q.kind === 'text' || q.kind === 'confetti') continue;
      const u = q.x / T, y = 14 - q.y / T, z = q.z || 0, k = clamp(q.life / (q.max || 1) * 1.6, 0, 1), s = q.size / T * k * 1.25;
      if (u < a || u > b) continue;
      if (q.kind === 'coin') pools.coin.add(u, y, z, t * 12, 1);
      else if (q.kind === 'star') pools.star.add(u, y, z, q.life * 5, s * 1.5, s * 1.5, s * 1.5, rgb(q.col), q.life * 4);
      else if (q.kind === 'chunk') pools.chunk.add(u, y, z, q.life * 7, s * 1.3, s * 1.3, s * 1.3, rgb(q.col), q.life * 9);
      else pools.puff.add(u, y, z, 0, s * 1.6, s * 1.6, s * 1.6, rgb(q.col));
    }
    if (G.lvl.def.ride && chapterW === 0 && G.lavaX > 0) { const u = G.lavaX / T, h = d3Half(u); for (let i = 0; i < 13; i++) for (let k = 0; k < 3; k++) pools.flame.add(u - k * 0.7, 1.6 + k * 0.2, (i / 6 - 1) * h, i, 1.3, 2.4 - k * 0.3 + Math.sin(t * 12 + i * 2 + k) * 0.5, 1.3); }
    for (const p of Object.values(pools)) p.end();
    function faceGlow(u, y, z, s) { const P = pools.glow; if (P.n >= P.cap) return; bend(u, y, z, V); M1.compose(V, cam.quaternion, S1.set(s, s, s)); P.list[0].setMatrixAt(P.n++, M1); }
  }

  /* ---------- Noah ---------- */
  function syncNoah(px, py, t) {
    const p = G.player, s = Store.current(), theme = G.lvl.theme, tool = toolOf(theme), key = [s?.outfit, p.power, tool, theme].join();
    if (key !== noahKey) { if (noah) scene.remove(noah); noah = M.noah(s ? s.outfit : 'feuerwehr', theme === 'sea' && p.power === 'none' ? 'helmet' : p.power, tool); noahKey = key; scene.add(noah);
      if (theme === 'sea') noah.userData.j.head.add(M.mk([['s', '?bfe9ff', 0, 0.36, 0, 1.12, 1.12, 1.12]])); }
    const blink = p.inv > 0 && G.mode === 'play' && !(p.dashInv > G.t) && Math.floor(G.t * 15) % 2;
    noah.visible = p.visible && !blink;
    const moving = (p.speed ?? Math.abs(p.vx) / T) > 0.6 || (G.mode === 'goal' && Math.abs(p.vx) > 20), swim = theme === 'sea' && !p.onGround;
    put(noah, px, py, p.z || 0, p.ang || 0);
    const a = p.sqT != null ? 1 - (G.t - p.sqT) / 0.16 : 0, b = p.stT != null ? 1 - (G.t - p.stT) / 0.2 : 0, k = p.small ? 0.6 : 1.02;
    if (a > 0) noah.scale.set(k * (1 + 0.22 * a), k * (1 - 0.2 * a), k * (1 + 0.22 * a)); else if (b > 0) noah.scale.set(k * (1 - 0.12 * b), k * (1 + 0.15 * b), k * (1 - 0.12 * b)); else noah.scale.setScalar(k);
    M.animNoah(noah, p, t, { moving, air: !p.onGround && !swim, cheer: G.mode === 'goal' && G.goalPhase === 'anim', held: G.held });
    if (swim) { const j = noah.userData.j; noah.rotateZ(moving ? -0.8 : -0.25); noah.position.y += moving ? 0.25 : 0; j.legL.rotation.z = Math.sin(t * 9) * 0.6; j.legR.rotation.z = -Math.sin(t * 9) * 0.6; j.armL.rotation.z = 1.2 + Math.sin(t * 5) * 0.8; if (p.power !== 'hose') j.armR.rotation.z = 1.2 - Math.sin(t * 5) * 0.8; }
    if (p.dashT > 0) noah.rotateZ(-0.5);
    if (G.mode === 'dying' && G.dieReason !== 'fall') { noah.position.y += 0.6; noah.rotateZ(-p.rot); noah.translateY(-0.6); }
    // Fahrten
    const onRide = G.lvl.def.ride || (G.mode === 'goal' && G.lvl.id === '7-5' && G.goalPhase === 'anim');
    if (onRide && !ride) { ride = M.vehicle(chapterW); scene.add(ride); }
    if (!onRide && ride) { scene.remove(ride); ride = null; }
    if (ride) {
      ride.visible = noah.visible; put(ride, px, py + (G.lvl.id === '7-5' ? G.goalT * 2.3 : 0), p.z || 0, p.ang || 0); ride.scale.setScalar(chapterW === 14 ? 0.62 : 1); ride.userData.anim?.(t, { moving, dig: Input.spray });
      if (!p.onGround && !G.lvl.def.flight) ride.rotateZ(clamp(-p.vy / 2600, -0.3, 0.3));
      const [sx, sy] = ride.userData.seat, f = ride.scale.x; noah.position.copy(ride.position); noah.quaternion.copy(ride.quaternion); noah.scale.setScalar(0.92 * f); noah.translateX(sx * f); noah.translateY((sy - 0.22) * f);
      const j = noah.userData.j; if (G.mode !== 'goal') { j.legL.rotation.z = j.legR.rotation.z = 1.35; j.armL.rotation.z = j.armR.rotation.z = 1.1; }
    }
    // Ring und Schatten am Boden
    const gy = d3GroundY(p.x + p.w / 2, p.y + p.h - 6, p.z || 0), show = gy != null && gy >= -0.5 && noah.visible | blink && G.mode !== 'dying', h = show ? Math.max(0, py - gy) : 0;
    ring.visible = blob.visible = !!show;
    if (show) { bend(px, gy + 0.05, p.z || 0, ring.position); blob.position.copy(ring.position); blob.position.y -= 0.01; const r = ride ? 1.7 : 1; ring.scale.setScalar(r * clamp(1 - h * 0.06, 0.55, 1)); blob.scale.setScalar(1.7 * r * clamp(1 - h * 0.05, 0.6, 1)); }
    // Pfeil zur Aufgabe im Finale, bei Forscher-Noah auch zum nächsten Schatz
    let best = G.mode === 'play' ? G.prize || null : null;
    if (!best && wears('forscher') && G.mode === 'play') for (const e of G.ents) if (!e.dead && (e.type === 'star' || e.type === 'secret') && (!best || Math.abs(e.x - p.x) < Math.abs(best.x - p.x))) best = e;
    arrow.visible = !!best && show;
    if (arrow.visible) { arrow.position.copy(ring.position); arrow.position.y += 0.15; arrow.rotation.y = -thetaAt(px) - Math.atan2((best.z || 0) - (p.z || 0), (best.x - p.x) / T); }
  }
  function syncExtras(px, py, t) {
    const p = G.player, b = G.boss, z = p.z || 0, live = b && b.active && b.state !== 'dead';
    extra('prize', !!G.prize, () => { const g = medal(SYMBOL(), 1.1, '~#ffb52e', '#fff2c4', '#a86a10'); const c = M.mk([['c', '?ffe27a', 0, 3, 0, 0.9, 7, 0.9]]); g.add(c); return g; }, o => { put(o, (G.prize.x + 20) / T, 14 - (G.prize.y + 20) / T + Math.sin(t * 5) * 0.1, G.prize.z || 0); o.rotation.y = Math.PI / 2 - Math.atan2(cam.position.z - o.position.z, cam.position.x - o.position.x); o.userData.spin.rotation.y = Math.sin(t * 2) * 0.4; });
    extra('held', !!G.held, () => { const g = new THREE.Group(); g.add(sprite(SYMBOL(), 0.9)); return g; }, o => bend(px, py + 2.05 + Math.sin(t * 6) * 0.05, z, o.position));
    extra('help', !!G.help, () => M.mk([['b', '!ffd21f', 0, 0, 0, 0.5, 0.16, 0.16], ['b', '!ffd21f', 0, 0, 0, 0.16, 0.5, 0.16], ['s', '!ffe97a', 0, 0, 0, 0.3]]), o => { put(o, px, py + 2.1, z); o.rotation.z = t * 2; });
    extra('buddy', !!(G.coop && G.buddy), () => { const g = M.mk([['s', '!ffd62e', 0, 0, 0, 0.55], ...[0, 1, 2, 3, 4].map(i => ['k', '!ffd62e', Math.sin(i * 1.2566) * 0.36, Math.cos(i * 1.2566) * 0.36, 0, 0.34, 0.4, 0.24, 0, 0, -i * 1.2566]), ['s', '#1c1830', -0.1, 0.05, 0.27, 0.09, 0.15, 0.06], ['s', '#1c1830', 0.1, 0.05, 0.27, 0.09, 0.15, 0.06]]); g.add(sprite(glowTex(), 2.4, { add: '#8a6410' })); return g; }, o => { put(o, (G.buddy.x + 15) / T, 14 - (G.buddy.y + 15) / T, z); o.rotation.y = Math.PI / 2 - Math.atan2(cam.position.z - o.position.z, cam.position.x - o.position.x); o.rotation.z = Math.sin(t * 5) * 0.2; o.visible = G.buddy.cd <= 0 || Math.floor(t * 6) % 2 > 0; });
    extra('shield', !!(G.coop && G.buddy && G.buddy.shield), () => M.mk([['s', '?a8feff', 0, 0, 0, 2.1]]), o => bend(px, py + 0.75, z, o.position));
    extra('thief', G.lvl.def.ride && chapterW === 8 && !G.caught && G.chase > 0, () => { const g = M.mk([['b', '#6a3a86', 0, 0.55, 0, 1.9, 0.6, 1], ['b', '#4a2a62', -0.1, 1, 0, 1.1, 0.5, 0.9], ['c', '#1b1534', 0.6, 0.28, 0.45, 0.56, 0.2, 0.56, UP_ROT], ['c', '#1b1534', 0.6, 0.28, -0.45, 0.56, 0.2, 0.56, UP_ROT], ['c', '#1b1534', -0.6, 0.28, 0.45, 0.56, 0.2, 0.56, UP_ROT], ['c', '#1b1534', -0.6, 0.28, -0.45, 0.56, 0.2, 0.56, UP_ROT], ['s', '#a8805a', -0.2, 1.6, 0, 0.9]]); const s = sprite(emojiTex('💎'), 0.7); s.position.set(-0.2, 2.4, 0); g.add(s); return g; }, o => { const u = G.chase / T; put(o, u, 2 + Math.abs(Math.sin(t * 14)) * 0.05, Math.sin(u * 0.4) * 1.5, 0); });
    extra('fruit', !!(live && b.fruit), () => { const g = new THREE.Group(); g.add(sprite(emojiTex('🥭'), 0.9)); return g; }, o => bend(b.fruit.x / T, 14 - b.fruit.y / T, b.z || 0, o.position));
    extra('mouth', !!(live && b.kind === 'dino' && b.state === 'roar'), () => { const g = new THREE.Group(), s = sprite(emojiTex('🥭'), 1); s.position.y = 1.7; g.add(s, sprite(glowTex(), 3.2, { add: '#a88a1c' })); return g; }, o => { const m = rexMouth(b); bend(m.x / T, 14 - m.y / T + 0.4, b.z || 0, o.position); });
    for (const s of [-1, 1]) extra('lamp' + s, !!(live && b.warnSide === s), () => { const g = M.mk([['c', '#262048', 0, 1, 0, 0.16, 2, 0.16], ['s', '!ff3b3b', 0, 2.2, 0, 0.8]]); g.add(sprite(glowTex(), 5, { add: '#a82020' })); return g; }, o => { put(o, s < 0 ? b.ax1 / T + 2.4 : (b.ax1 + VW) / T - 2.6, 2, -2.6); o.visible = true; o.scale.setScalar(Math.floor(t * 8) % 2 ? 1 : 0.86); });
    if (live && chapterW === 4) { const o = ents.get(b); if (o?.userData.j?.rope) o.userData.j.rope.visible = true; }
  }

  /* ---------- Kamera ---------- */
  function moveCamera(px, py, dt, snap) {
    const p = G.player, b = G.boss, arena = G.lock != null && b && b.active, swim = G.lvl.phys.swim || G.lvl.def.flight;
    const k = v => snap ? 1 : Math.min(1, dt * v), z = p.z || 0;
    theta += (thetaAt(px + 2.5) - theta) * k(1.6);
    let u = px + 1.5 + clamp((p.vx || 0) / T * 0.16, -1.2, 1.4), y = py + 0.9, zz = z * 0.72, want = swim ? 16.5 : G.lvl.def.ride ? 16.5 : 14.2;
    if (arena) { const bx = b.x > 0 ? clamp((b.x + b.w / 2) / T, b.ax1 / T + 3, b.ax2 / T - 3) : px; u = px * 0.62 + bx * 0.38 + 0.4; y = Math.max(py, 2) * 0.6 + 1.9; want = 19; zz = z * 0.5; }
    if (G.mode === 'goal') want = 12.5;
    if (G.mode === 'dying') { u = u; y = Math.max(2.4, focus ? focus.v : 3); }
    if (arena && b.state !== 'dead' && b.y < 200 && b.x > 0) { const top = 14 - b.y / T; y = Math.max(y, top * 0.5 + 0.6); want = 19 + Math.max(0, top - 9) * 1.1; }
    if (!focus || snap) focus = { u, v: y, z: zz, x: 0 };
    focus.u += (u - focus.u) * k(7); const dy = y - focus.v; focus.v += dy * k(p.onGround || Math.abs(dy) > 2.4 || swim ? 5 : 1.6); focus.zz = (focus.zz ?? zz) + (zz - (focus.zz ?? zz)) * k(5); dist += (want - dist) * k(1.8);
    bend(focus.u, focus.v, focus.zz, V); focus.x = V.x; focus.z = V.z;
    // Steht eine Wand im Weg, schwenkt die Kamera zur Seite
    const blocked = a => { for (let q = 1.2; q < 11; q += 0.7) { const uu = px - Math.sin(a) * q * 0.9, zq = z + Math.cos(a) * q * 0.9, yy = py + 0.8 + q * 0.43; if (Math.abs(zq) > d3Half(uu)) break; if (yy > 13.5) break; D3.z = zq; const hit = isSolidChar(tileAt(Math.floor(uu), Math.floor(14 - yy))); D3.z = null; if (hit) return true; } return false; };
    yaw += ((!blocked(YAW) ? YAW : !blocked(0.3) ? 0.3 : 0) - yaw) * k(2.6);
    const pitch = arena ? 0.46 : 0.43, fx = Math.sin(yaw), fz = -Math.cos(yaw), c = Math.cos(theta), s = Math.sin(theta), dx = fx * c - fz * s, dz = fx * s + fz * c;
    const sh = G.shake > 0 ? Math.min(1, G.shake * 3) * 0.22 : 0;
    cam.position.set(V.x - dx * dist * Math.cos(pitch) + rand(-sh, sh), V.y + dist * Math.sin(pitch) + rand(-sh, sh), V.z - dz * dist * Math.cos(pitch));
    cam.lookAt(V.x, V.y, V.z); cam.updateMatrixWorld();
    D3.yaw = yaw + theta - thetaAt(px);
    sky.position.copy(cam.position);
    // Sonne wandert mit; auf Schattenpunkte einrasten, damit nichts flimmert
    const g = 38 / sun.shadow.mapSize.x * 8, sx = Math.round((V.x + dx * 5) / g) * g, sz = Math.round((V.z + dz * 5) / g) * g; sun.target.position.set(sx, 2, sz); sun.position.set(sx - 13, 30, sz + 12); sun.target.updateMatrixWorld();
  }
  const screen = (u, y, z) => { bend(u, y, z, V); V.project(cam); return [(V.x + 1) / 2 * VW, (1 - V.y) / 2 * VH, V.z < 1]; };

  /* ---------- Level betreten und verlassen ---------- */
  function clear() { for (const o of ents.values()) scene.remove(o); ents.clear(); if (statics) { scene.remove(statics); statics.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); statics.ground?.traverse(m => m.geometry?.dispose()); statics = null; } if (ride) { scene.remove(ride); ride = null; } noahKey = ''; }
  function enter() {
    if (!R) init();
    clear(); level = G.lvl; chapterW = G.lvl.def.world; statics = new THREE.Group(); scene.add(statics);
    buildCurve(G.lvl.w); setupLook(); buildGround(); buildScenery(); buildPools();
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), mats.water); plane.rotation.x = -UP_ROT; plane.position.set(look(curve.cx, G.lvl.w / 2), chapterW === 4 ? -0.4 : -0.75, look(curve.cz, G.lvl.w / 2)); plane.receiveShadow = true; statics.add(plane); statics.plane = plane;
    focus = null; hintT = 9; slow = fast = 0;
  }

  /* ---------- Anzeige über dem Bild ---------- */
  function overlay(c, px, py) {
    const p = G.player, font = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", Arial, sans-serif';
    for (const q of G.parts) {
      const a = clamp(q.life / (q.max || 1) * 1.5, 0, 1);
      if (q.kind === 'text') { const [x, y, on] = screen(q.x / T, 14 - q.y / T + 0.4, q.z || 0); if (!on) continue; c.globalAlpha = a; c.font = 'bold 22px ' + font; c.textAlign = 'center'; c.fillStyle = 'rgba(0,0,0,.45)'; c.fillText(q.text, x + 2, y + 2); c.fillStyle = q.col; c.fillText(q.text, x, y); }
      else if (q.kind === 'confetti') { c.globalAlpha = a; c.save(); c.translate(q.x - G.cam, q.y); c.rotate((q.rot || 0) + G.t * 4); c.fillStyle = q.col; c.fillRect(-q.size / 2, -q.size / 4, q.size, q.size / 2); c.restore(); }
    }
    c.globalAlpha = 1;
    if (G.signNear && G.mode === 'play') { const e = G.signNear, o = ents.get(e), [x, y] = screen((e.x + e.w / 2) / T, 14 - e.y / T + 0.7, o?.userData.z ?? 0); drawBubble(c, e.text, clamp(x, 40, VW - 40), clamp(y, 130, VH - 60)); }
    drawHUD(c, G); questHUD(c);
    if (p.power !== 'hose' && !G.held && !G.lvl.def.ride) { const b = document.querySelector('#touch [data-act="spray"]'); if (b && b.textContent !== '💨') { b.textContent = '💨'; b.style.opacity = ''; b.setAttribute('aria-label', 'Flitzen'); } }
    if (G.mode === 'dying' && G.dyingT > 0.4) {
      c.globalAlpha = Math.min(1, (G.dyingT - 0.4) * 3); c.textAlign = 'center'; c.font = 'bold 54px ' + font; c.fillStyle = 'rgba(0,0,0,.45)'; c.fillText('Hoppla!', VW / 2 + 3, VH / 2 + 3); c.fillStyle = '#fff'; c.fillText('Hoppla!', VW / 2, VH / 2);
      c.font = 'bold 24px ' + font; c.fillText('Nochmal probieren!', VW / 2, VH / 2 + 40); c.globalAlpha = 1;
    }
    if (hintT > 0 && G.mode === 'play' && !UI.touchOn()) keys(c, font);
  }
  function keys(c, font) {
    const swim = G.lvl.phys.swim || G.lvl.def.flight, list = [[G.coop ? 'Pfeiltasten' : 'WASD', 'Laufen'], ['Leertaste', swim ? 'Hoch' : 'Sprung'], ['E', G.player.power === 'hose' ? 'Aktion' : 'Flitzen']];
    c.globalAlpha = clamp(hintT, 0, 1); c.font = 'bold 15px ' + font; c.textAlign = 'left';
    const w = list.map(([a, b]) => [c.measureText(a).width + 18, c.measureText(b).width]), all = w.reduce((s, [a, b]) => s + a + b + 32, -24); let x = VW / 2 - all / 2;
    c.fillStyle = 'rgba(14,18,42,.62)'; rr(c, x - 16, VH - 76, all + 32, 36, 18); c.fill();
    list.forEach(([a, b], i) => { c.fillStyle = '#fffaf0'; rr(c, x, VH - 70, w[i][0], 24, 7); c.fill(); c.fillStyle = '#20243f'; c.fillText(a, x + 9, VH - 53); c.fillStyle = '#fff'; c.fillText(b, x + w[i][0] + 8, VH - 53); x += w[i][0] + w[i][1] + 32; }); c.globalAlpha = 1;
  }

  /* ---------- Ein Bild ---------- */
  function draw(c) {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (level !== G.lvl) enter();
    shown = true; canvas3.style.display = 'block'; canvas.style.background = 'transparent';
    resize3();
    const p = G.player, t = G.t, px = (p.x + p.w / 2) / T, py = 14 - (p.y + p.h) / T;
    if (Math.floor(now / 160) !== Math.floor((now - dt * 1000) / 160) && signature() !== sig) buildGround();
    moveCamera(px, py, dt, !focus || Math.abs(px - focus.u) > 14);
    syncEntities(px, t); syncExtras(px, py, t); syncNoah(px, py, t); syncPools(px, t);
    if (mats.water.map) mats.water.map.offset.set(chapterW === 4 || chapterW === 10 ? 0 : t * 0.012, 0); mats.lava.map.offset.set(t * 0.05, Math.sin(t * 0.4) * 0.05);
    if (G.mode === 'play') hintT -= dt;
    present();
    const [sx, sy] = screen(px, py + 0.7, p.z || 0); if (FX.fade > 0) { FX.fadeX = clamp(sx, 0, VW); FX.fadeY = clamp(sy, 0, VH); }
    overlay(c, px, py);
    // Langsame Geräte: Bildqualität schrittweise senken
    if (!fixed && G.mode === 'play' && dt < 0.1 && !document.hidden) { dt > 0.027 ? slow++ : slow = Math.max(0, slow - 0.6); if (slow > 45 && quality > 0) { quality--; slow = 0; } }
    else if (!fixed && G.mode === 'play' && dt >= 0.1 && ++fast > 14 && quality > 0) { quality--; fast = 0; }
  }
  function endFrame() { if (!shown && canvas3) { canvas3.style.display = 'none'; canvas.style.background = ''; } shown = false; }
  function leave() { if (!R) return; clear(); level = null; canvas3.style.display = 'none'; canvas.style.background = ''; FX.touchKey = ''; }
  return { draw, endFrame, leave, enter: () => { level = null; }, setQuality(q) { quality = q; fixed = true; }, get info() { return { quality, calls: R?.info.render.calls, tris: R?.info.render.triangles, ents: ents.size, cam: cam?.position.toArray() }; }, get three() { return { R, scene, cam, M, bend, put }; } };
})();
function d3Enter() { D3View.enter(); }
function d3Leave() { D3View.leave(); }

/* ---------------- Einhängen in die Spielschleife ---------------- */
const _d3DrawGame = drawGame;
drawGame = function (c) {
  if (!D3.on) return _d3DrawGame(c);
  try { D3View.draw(c); } catch (err) {
    console.error(err); D3.on = D3.want = false; depthTest = null; D3View.leave(); // Notfall: in 2D weiterspielen
    UI.toast('3D klappt auf diesem Gerät leider nicht. Weiter geht es in 2D.', 4500);
    startLevel(G.levelIndex);
  }
};
const _d3Overlay = fxOverlay;
fxOverlay = function (c, dt) { D3View.endFrame(); _d3Overlay(c, dt); };

/* ---------------- Eingabe: Tasten, Knüppel, Controller ---------------- */
const d3Keys = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' };
const d3Active = () => D3.on && ['play', 'goal', 'dying'].includes(G.mode);
window.addEventListener('keydown', e => {
  if (!d3Active() || (document.activeElement && document.activeElement.tagName === 'INPUT')) return;
  if (G.coop && ['KeyA', 'KeyS', 'KeyW', 'KeyD'].includes(e.code)) return; // Spieler 2
  const k = d3Keys[e.code];
  if (k) Input3[k] = true;
  else if (e.code === 'KeyE') { if (!e.repeat) edges.add('spray'); keyState.spray = true; }
  else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { if (!e.repeat) Input3.dashP = true; }
  else return;
  Sfx.ensure(); e.preventDefault(); e.stopImmediatePropagation();
}, true);
window.addEventListener('keyup', e => { const k = d3Keys[e.code]; if (k) Input3[k] = false; if (e.code === 'KeyE') keyState.spray = false; }, true);
window.addEventListener('blur', () => { Input3.up = Input3.down = false; });

const d3Stick = { x: 0, y: 0, id: null };
function d3BindStick() {
  const el = document.getElementById('stick'); if (!el) return;
  const nub = el.firstElementChild;
  const move = ev => {
    if (ev.pointerId !== d3Stick.id) return; ev.preventDefault();
    const r = el.getBoundingClientRect(), R = r.width / 2; let x = (ev.clientX - r.left - R) / R * 1.25, y = (ev.clientY - r.top - R) / R * 1.25; const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; }
    d3Stick.x = x; d3Stick.y = -y; nub.style.transform = `translate(${x * 60}%, ${y * 60}%)`;
  };
  const off = ev => { if (ev.pointerId !== d3Stick.id) return; Object.assign(d3Stick, { x: 0, y: 0, id: null }); nub.style.transform = ''; };
  el.addEventListener('pointerdown', ev => { Sfx.ensure(); d3Stick.id = ev.pointerId; try { el.setPointerCapture(ev.pointerId); } catch (e) { } move(ev); });
  el.addEventListener('pointermove', move); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, off); el.addEventListener('contextmenu', e => e.preventDefault());
}
d3BindStick();
const _d3Read = readInput;
readInput = function () {
  _d3Read();
  let x = d3Stick.x, y = d3Stick.y;
  if (D3.on && navigator.getGamepads) for (const p of navigator.getGamepads()) if (p && p.connected) {
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0, b = i => p.buttons[i] && p.buttons[i].pressed ? 1 : 0;
    if (Math.hypot(ax, ay) > 0.25) { x = ax; y = -ay; } else if (b(12) + b(13) + b(14) + b(15)) { x = b(15) - b(14); y = b(12) - b(13); }
    break;
  }
  Input3.sx = x; Input3.sy = y;
};
