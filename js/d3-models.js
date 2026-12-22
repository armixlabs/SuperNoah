'use strict';
/* =========================================================
   Super Noah – 3D-Modus, Teil 2: Figuren, Gegner, Fahrzeuge
   ---------------------------------------------------------
   Alle Modelle entstehen aus einfachen Körpern, es gibt keine
   Modelldateien. Blickrichtung ist +x, eine Kachel ist 1 groß.
   Ein Teil: [Form, Farbe, x, y, z, Breite, Höhe, Tiefe, rx, ry, rz]
   Formen: s Kugel, b Kiste, c Zylinder, k Kegel, t Ring, h Halbkugel
   Farbe mit ! leuchtet, mit ~ glänzt metallisch, mit ? ist Glas
   ========================================================= */

function d3Models() {
  const cache = new Map();
  const base = (shape, w, h, d, lod) => {
    const key = shape === 'b' ? [shape, w, h, d].join() : shape + lod;
    let g = cache.get(key);
    if (!g) {
      const n = lod ? 9 : 18;
      if (shape === 'b') g = new THREE.RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.24);
      else if (shape === 's') g = new THREE.SphereGeometry(0.5, n, Math.round(n * 0.7));
      else if (shape === 'h') g = new THREE.SphereGeometry(0.5, n, Math.round(n * 0.4), 0, Math.PI * 2, 0, Math.PI / 2);
      else if (shape === 'c') g = new THREE.CylinderGeometry(0.5, 0.5, 1, n);
      else if (shape === 'k') g = new THREE.ConeGeometry(0.5, 1, n);
      else if (shape === 't') g = new THREE.TorusGeometry(0.5, 0.1, 8, lod ? 14 : 24);
      cache.set(key, g = g.index ? g.toNonIndexed() : g);
      g.deleteAttribute('uv');
    }
    return g;
  };
  const mat = {
    '': new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0 }),
    '~': new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.75 }),
    '!': new THREE.MeshBasicMaterial({ vertexColors: true }),
    '?': new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.34, depthWrite: false }),
  };
  const col = new THREE.Color(), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  // Teile zu je einer Geometrie pro Materialart zusammenfassen
  function geo(parts, lod = 0) {
    const by = {};
    for (const [shape, color, x = 0, y = 0, z = 0, w = 1, h = w, d = w, rx = 0, ry = 0, rz = 0] of parts) {
      const kind = '~!?'.includes(color[0]) ? color[0] : '', g = base(shape, w, h, d, lod).clone();
      const s = shape === 'b' ? [1, 1, 1] : [w, h, d];
      mtx.compose(v1.set(x, y, z), q.setFromEuler(eu.set(rx, ry, rz)), v2.set(...s));
      g.applyMatrix4(mtx);
      col.set(kind ? '#' + color.slice(1).replace('#', '') : color);
      if (kind === '!') col.multiplyScalar(1.4);
      const n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      (by[kind] ||= []).push(g);
    }
    return Object.entries(by).map(([k, l]) => [THREE.mergeGeometries(l), mat[k], k]);
  }
  function mk(parts, lod) {
    const g = new THREE.Group();
    for (const [ge, m, k] of geo(parts, lod)) { const o = new THREE.Mesh(ge, m); o.castShadow = k !== '?' && k !== '!'; o.receiveShadow = k === ''; g.add(o); }
    return g;
  }
  // Gelenk: eigene Gruppe mit Drehpunkt
  const joint = (parent, name, x, y, z, parts) => { const g = mk(parts); g.position.set(x, y, z); parent.add(g); (parent.userData.j ||= {})[name] = g; return g; };
  const eyes = (x, y, z, r, angry, look = 0) => {
    const o = [];
    for (const s of [-1, 1]) {
      o.push(['s', '#ffffff', x, y, z * s, r * 1.1, r * 2, r * 1.8], ['s', '#1c1830', x + r * 0.42, y + look, z * s * 0.94, r * 0.6, r * 1.15, r * 1.02], ['s', '#ffffff', x + r * 0.7, y + r * 0.3 + look, z * s * 0.94 + r * 0.2, r * 0.25, r * 0.4, r * 0.36]);
      if (angry) o.push(['b', '#2a1b30', x + r * 0.35, y + r * 1.05, z * s, r * 0.5, r * 0.4, r * 2, s * 0.45, 0, 0]);
    }
    return o;
  };

  /* ---------------- Noah ---------------- */
  function noah(outfit, power, tool) {
    const of = outfitById(outfit), g = new THREE.Group(), skin = '#ffd0a4', hair = '#5d3216', J = (...a) => joint(g, ...a);
    const suit = of.sparkle ? '~' : '';
    J('body', 0, 0.42, 0, [['s', suit + of.jacket, 0, 0.17, 0, 0.42, 0.52, 0.48], ['c', of.stripe, 0, 0.09, 0, 0.44, 0.06, 0.5], ['b', of.stripe, 0.2, 0.25, 0, 0.05, 0.2, 0.05], ['s', of.pants, 0, -0.03, 0, 0.38, 0.26, 0.42]]);
    const pack = tool === 'foam' ? '#2e9b46' : tool === 'bubble' ? '#1b7fd0' : '#d8342b';
    if (power === 'hose' && !['sword', 'net'].includes(tool)) J('pack', -0.27, 0.6, 0, [['c', '~' + pack, 0, 0, 0.1, 0.18, 0.4, 0.18], ['c', '~' + pack, 0, 0, -0.1, 0.18, 0.4, 0.18], ['c', '#e8e8ee', 0, 0.08, 0, 0.2, 0.05, 0.4], ['s', '#37404f', 0, 0.23, 0, 0.12]]);
    else J('pack', -0.25, 0.6, 0, [['b', of.helmet, 0, 0, 0, 0.18, 0.32, 0.34], ['b', of.stripe, -0.09, -0.04, 0, 0.05, 0.14, 0.22]]);
    const head = [['s', skin, 0, 0.3, 0, 0.72, 0.68, 0.72], ['s', skin, 0.37, 0.24, 0, 0.1], ['s', '#ff9f8c', 0.27, 0.16, 0.2, 0.1, 0.1, 0.14], ['s', '#ff9f8c', 0.27, 0.16, -0.2, 0.1, 0.1, 0.14],
      ['s', skin, -0.02, 0.26, 0.36, 0.14, 0.18, 0.1], ['s', skin, -0.02, 0.26, -0.36, 0.14, 0.18, 0.1],
      ['s', hair, -0.09, 0.36, 0, 0.68, 0.62, 0.77], ['b', '#8c3a2b', 0.34, 0.09, 0, 0.04, 0.03, 0.14]];
    for (const s of [-1, 1]) head.push(['s', '#20182c', 0.325, 0.28, 0.13 * s, 0.07, 0.16, 0.1], ['s', '#ffffff', 0.355, 0.32, 0.13 * s + 0.015, 0.03, 0.05, 0.04]);
    const H = of.helmet;
    if (of.style === 'dino' && power !== 'none') {
      head.push(['h', H, -0.03, 0.34, 0, 0.88, 0.8, 0.88], ['b', H, 0.32, 0.5, 0, 0.36, 0.14, 0.6]);
      for (let i = 0; i < 4; i++) head.push(['k', '#ffe03b', -0.34 + i * 0.17, 0.72 - Math.abs(i - 2) * 0.04, 0, 0.16, 0.22, 0.12], ['k', '#ffffff', 0.44, 0.42, -0.2 + i * 0.13, 0.07, 0.1, 0.07, Math.PI, 0, 0]);
      head.push(...eyes(0.3, 0.62, 0.2, 0.08));
    } else if (power === 'none') {
      head.push(['h', H, -0.03, 0.4, 0, 0.78, 0.62, 0.8], ['b', H, 0.4, 0.44, 0, 0.36, 0.06, 0.5, 0, 0, -0.12], ['c', of.stripe, -0.03, 0.43, 0, 0.79, 0.06, 0.81], ['s', of.stripe, -0.03, 0.71, 0, 0.12]);
    } else if (of.style === 'space') {
      head.push(['s', '?bfe9ff', 0, 0.32, 0, 1.02, 1, 1.02], ['t', '#ffffff', 0, -0.02, 0, 0.66, 0.66, 0.9, Math.PI / 2], ['c', of.stripe, 0, 0.32, 0.5, 0.2, 0.08, 0.2, Math.PI / 2], ['c', of.stripe, 0, 0.32, -0.5, 0.2, 0.08, 0.2, Math.PI / 2]);
    } else {
      head.push(['h', (of.id === 'ritter' || of.id === 'roboter' || of.sparkle ? '~' : '') + H, -0.02, 0.4, 0, 0.84, 0.78, 0.86], ['c', H, 0.02, 0.41, 0, 1.06, 0.06, 1], ['b', H, -0.02, 0.76, 0, 0.6, 0.1, 0.08], ['b', '~#ffcc3d', 0.36, 0.58, 0, 0.1, 0.2, 0.2]);
      if (of.id === 'ritter') head.push(['k', of.stripe, -0.2, 0.92, 0, 0.18, 0.4, 0.18, 0, 0, 0.6]);
      if (of.id === 'roboter') head.push(['c', '#546e7a', 0, 0.9, 0, 0.04, 0.24, 0.04], ['s', '!ff5252', 0, 1.02, 0, 0.12]);
      if (of.id === 'polizei') head.push(['b', '#2a5cff', -0.05, 0.84, 0.1, 0.14, 0.12, 0.16], ['b', '#ff3b3b', -0.05, 0.84, -0.1, 0.14, 0.12, 0.16]);
    }
    J('head', 0, 0.8, 0, head);
    if (of.style === 'dino') J('tail', -0.2, 0.4, 0, [['k', of.jacket, -0.22, -0.02, 0, 0.26, 0.5, 0.26, 0, 0, 1.9]]);
    const arm = [['s', suit + of.jacket, 0, -0.1, 0, 0.17, 0.32, 0.17], ['c', of.stripe, 0, -0.19, 0, 0.15, 0.04, 0.15], ['s', skin, 0, -0.28, 0, 0.17]];
    J('armL', 0, 0.76, -0.27, arm); const R = J('armR', 0, 0.76, 0.27, arm);
    const leg = [['s', of.pants, 0, -0.12, 0, 0.2, 0.32, 0.2], ['s', of.boots, 0.05, -0.29, 0, 0.32, 0.2, 0.22], ['b', '#f2f2f2', 0.05, -0.35, 0, 0.32, 0.05, 0.2]];
    J('legL', 0, 0.38, -0.12, leg); J('legR', 0, 0.38, 0.12, leg);
    if (power === 'hose') {
      const t = { sword: [['b', '~#e9f1fb', 0, -0.75, 0, 0.1, 0.8, 0.05], ['b', '~#ffca3a', 0, -0.36, 0, 0.12, 0.07, 0.34], ['c', '#6b3f22', 0, -0.26, 0, 0.07, 0.18, 0.07]],
        net: [['c', '#a4693a', 0, -0.6, 0, 0.06, 0.8, 0.06], ['t', '#e8e8ee', 0, -1.2, 0, 0.5], ['s', '?ffffff', 0, -1.2, 0, 0.44, 0.44, 0.2]] }[tool]
        || [['c', '#2c3340', 0, -0.42, 0, 0.12, 0.34, 0.12], ['c', '~#ffca3a', 0, -0.6, 0, 0.17, 0.09, 0.17]];
      const m = mk(t); R.add(m); g.userData.tool = tool;
    }
    return g;
  }
  function animNoah(g, p, t, o = {}) {
    const j = g.userData.j; if (!j) return;
    const run = p.run * 1.25, s = o.moving && !o.air ? Math.sin(run) : 0, air = o.air;
    j.legL.rotation.z = air ? 0.7 : s * 0.95; j.legR.rotation.z = air ? -0.6 : -s * 0.95;
    j.armL.rotation.z = air ? 2.3 : -s * 1.0; j.armR.rotation.z = air ? 2.3 : s * 1.0;
    j.armL.rotation.x = air ? 0.4 : 0.16; j.armR.rotation.x = air ? -0.4 : -0.16;
    if (o.cheer) { j.armL.rotation.z = j.armR.rotation.z = 2.7; j.armL.rotation.x = 0.4 + Math.sin(t * 12) * 0.25; j.armR.rotation.x = -j.armL.rotation.x; }
    const tool = g.userData.tool;
    if (o.held) j.armL.rotation.z = j.armR.rotation.z = 2.9;
    else if (tool && !o.cheer) j.armR.rotation.z = ['sword', 'net'].includes(tool) ? (p.swing > 0 ? 2.6 - (1 - p.swing / 0.24) * 2.9 : 1.1 + s * 0.2) : 1.5;
    const bob = o.moving && !air ? Math.abs(Math.cos(run)) * 0.07 : Math.sin(t * 2.6) * 0.012;
    j.body.position.y = 0.42 + bob; j.head.position.y = 0.8 + bob * 1.3; j.pack.position.y = 0.6 + bob;
    j.head.rotation.z = o.moving ? -0.05 + Math.sin(run * 2) * 0.03 : Math.sin(t * 1.3) * 0.03;
    if (j.tail) j.tail.rotation.y = Math.sin(t * 6) * 0.35;
  }

  /* ---------------- Gegner ---------------- */
  const CUBE = ['#fc6153', '#ffbd2c', '#a57142', '#c5c6fd', '#f48dcb', '#98c4ff'];
  const legs = (g, c, y = 0.18, w = 0.13, x = 0.02) => { for (const s of [-1, 1]) joint(g, s < 0 ? 'legL' : 'legR', x, y, w * s, [['s', c, 0.03, -0.09, 0, 0.24, 0.18, 0.18]]); };
  const step = (g, t, sp = 11) => { const j = g.userData.j; if (j && j.legL) { j.legL.rotation.z = Math.sin(t * sp) * 0.8; j.legR.rotation.z = -Math.sin(t * sp) * 0.8; } };
  const W = {
    0: g => { g.add(mk([['s', '#69b84a', 0, 0.38, 0, 0.62, 0.46, 0.44], ['s', '#cdeaa6', 0.08, 0.32, 0, 0.5, 0.34, 0.36], ['s', '#69b84a', 0.27, 0.62, 0, 0.46, 0.38, 0.4], ['k', '#69b84a', -0.42, 0.36, 0, 0.26, 0.5, 0.22, 0, 0, 1.4], ['k', '#ff8a3d', -0.02, 0.66, 0, 0.12, 0.2, 0.1], ['k', '#ff8a3d', -0.18, 0.58, 0, 0.12, 0.18, 0.1], ...eyes(0.42, 0.68, 0.12, 0.08, true)])); legs(g, '#3e8a2a'); },
    1: g => { g.add(mk([['s', '#6d6d7a', -0.16, 0.26, 0.1, 0.46], ['s', '#777785', 0.16, 0.26, -0.08, 0.48], ['s', '#83838f', 0, 0.46, 0, 0.54], ['s', '!ff7a2a', 0, 0.12, 0, 0.4, 0.14, 0.4], ...eyes(0.24, 0.46, 0.13, 0.09, true)])); },
    2: g => { g.add(mk([['h', '#6fd07a', 0, 0.02, 0, 0.7, 1.1, 0.66], ['s', '#ffffff', 0.26, 0.36, 0, 0.18, 0.28, 0.28], ['s', '#1c1830', 0.34, 0.36, 0, 0.08, 0.15, 0.15], ['c', '#2f8f4a', 0, 0.66, 0, 0.04, 0.24, 0.04], ['s', '!ff4fa0', 0, 0.8, 0, 0.13]])); },
    3: g => { g.add(mk([['s', '#ffffff', 0, 0.26, 0, 0.54], ['s', '#f4fbff', 0, 0.63, 0, 0.42], ['k', '#ff9234', 0.27, 0.62, 0, 0.1, 0.26, 0.1, 0, 0, -1.57], ['c', '#d63a4a', 0, 0.46, 0, 0.4, 0.09, 0.4], ['c', '#6b4527', 0, 0.42, 0.34, 0.04, 0.36, 0.04, 0.9], ['c', '#6b4527', 0, 0.42, -0.34, 0.04, 0.36, 0.04, -0.9], ...eyes(0.17, 0.7, 0.09, 0.055, true)])); },
    4: crab, 
    5: g => { g.add(mk([['b', '#a9b7ca', 0, 0.42, 0, 0.5, 0.46, 0.5], ['b', '#1a2433', 0.24, 0.48, 0, 0.08, 0.2, 0.4], ['s', '!ff5252', 0.28, 0.48, 0, 0.1], ['c', '#6f8096', 0, 0.72, 0, 0.04, 0.2, 0.04], ['s', '!ffd84a', 0, 0.84, 0, 0.11], ['b', '#57657a', 0, 0.42, 0.31, 0.12, 0.26, 0.1], ['b', '#57657a', 0, 0.42, -0.31, 0.12, 0.26, 0.1], ['c', '#1a2433', 0, 0.12, 0, 0.26, 0.4, 0.26, Math.PI / 2]])); },
    6: g => { g.add(mk([['s', '#8bc34a', 0, 0.34, 0, 0.44, 0.44, 0.44], ['s', '#a2d65f', 0.04, 0.66, 0, 0.44, 0.4, 0.44], ['h', '~#c3c9d4', 0.02, 0.7, 0, 0.5, 0.42, 0.5], ['k', '#e53935', -0.02, 0.98, 0, 0.12, 0.26, 0.12], ['k', '#a2d65f', -0.02, 0.66, 0.3, 0.14, 0.28, 0.1, 1.4], ['k', '#a2d65f', -0.02, 0.66, -0.3, 0.14, 0.28, 0.1, -1.4], ...eyes(0.21, 0.66, 0.1, 0.07, true)])); legs(g, '#5d4037'); },
    7: g => { g.add(mk([['h', '#7ed34c', 0, 0.02, 0, 0.74, 1.05, 0.7], ['t', '#37474f', 0.27, 0.32, 0.12, 0.22, 0.22, 0.4, 0, 1.57], ['t', '#37474f', 0.27, 0.32, -0.12, 0.22, 0.22, 0.4, 0, 1.57], ...eyes(0.26, 0.32, 0.12, 0.075), ['s', '#c8ffa6', -0.1, 0.42, 0.18, 0.12]])); },
    8: g => { g.add(mk([['s', '#fafafa', 0, 0.36, 0, 0.42, 0.44, 0.42], ['c', '#22242c', 0, 0.28, 0, 0.43, 0.06, 0.43], ['c', '#22242c', 0, 0.42, 0, 0.42, 0.06, 0.42], ['s', '#ffcc80', 0.03, 0.7, 0, 0.38], ['b', '#22242c', 0.13, 0.73, 0, 0.18, 0.12, 0.36], ['h', '#22242c', 0.02, 0.76, 0, 0.42, 0.34, 0.42], ['s', '#a1887f', -0.32, 0.48, 0, 0.42], ...eyes(0.2, 0.73, 0.08, 0.05)])); legs(g, '#263238'); },
  };
  function crab(g, c = '#ff5b45') {
    const p = [['s', c, 0, 0.28, 0, 0.46, 0.34, 0.68], ['s', '#ffb199', 0.1, 0.22, 0, 0.36, 0.2, 0.5]];
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) p.push(['c', '#c93b2b', -0.14 + i * 0.14, 0.12, s * 0.36, 0.05, 0.28, 0.05, s * 0.8]); p.push(['c', c, 0.05, 0.5, s * 0.14, 0.05, 0.18, 0.05]); }
    p.push(...eyes(0.09, 0.62, 0.14, 0.085)); g.add(mk(p));
    for (const s of [-1, 1]) joint(g, s < 0 ? 'cl' : 'cr', 0.18, 0.34, s * 0.34, [['s', c, 0.12, 0.08, 0, 0.3, 0.26, 0.2], ['k', '#c93b2b', 0.28, 0.16, 0, 0.12, 0.24, 0.12, 0, 0, -1]]);
  }
  function walker(w) {
    const g = new THREE.Group();
    if (W[w]) W[w](g);
    else {
      const c = CUBE[w - 9], extra = { 9: [['b', '#433871', 0, 0.62, 0, 0.6, 0.12, 0.6]], 10: [['b', '#2d3454', 0, 0.3, 0, 0.62, 0.12, 0.62], ['h', '#ffef5a', 0, 0.66, 0, 0.54, 0.36, 0.54]], 11: [['s', '#95522e', 0, 0.6, 0.32, 0.18], ['s', '#95522e', 0, 0.6, -0.32, 0.18]],
        12: [['b', '#33407c', 0, 0.74, 0, 0.5, 0.12, 0.5], ['b', '#33407c', 0.2, 0.69, 0, 0.3, 0.05, 0.46]], 13: [['s', '#ffffff', 0, 0.7, 0, 0.5, 0.22, 0.5], ['s', '#ff3b5e', 0, 0.84, 0, 0.18]], 14: [['s', '#ffffff', -0.1, 0.74, 0.1, 0.32], ['s', '#ffffff', 0.08, 0.76, -0.08, 0.36]] }[w];
      g.add(mk([['b', c, 0, 0.42, 0, 0.6, 0.56, 0.6], ...extra, ...eyes(0.29, 0.44, 0.13, 0.09, true)])); legs(g, '#392443', 0.18, 0.15);
    }
    g.userData.anim = (t, e) => { step(g, t); const j = g.userData.j; if (j && j.cl) { j.cl.rotation.z = Math.sin(t * 8) * 0.25; j.cr.rotation.z = -Math.sin(t * 8) * 0.25; } g.rotation.x = Math.sin(t * 9 + e.sx) * 0.07; };
    return g;
  }
  const SPIKE = [['#5fa895', '#ff7043'], ['#ff7a2a', '#ffd23c'], ['#8e36b0', '#ef5bff'], ['#79c6ee', '#eafaff'], ['#5a3a86', '#2a1540'], ['#d14444', '#dfe7f0'], ['#97765f', '#5b4030'], ['#58c94a', '#d5ff8a'], ['#59647a', '#cfd8dc'], ['#fc6153', '#5b2a4a'], ['#ffbd2c', '#e5532f'], ['#a57142', '#5a3a20'], ['#aeb0f5', '#5c5fb0'], ['#f48dcb', '#ffffff'], ['#98c4ff', '#ffe14a']];
  function spiky(w) {
    const g = new THREE.Group(), [c, s] = SPIKE[w], p = [['s', w === 1 ? '!' + c : c, 0, 0.42, 0, 0.62, 0.6, 0.62], ['s', '#ffe3d2', 0.27, 0.32, 0, 0.18, 0.16, 0.26], ['s', '#2a1b30', 0.37, 0.35, 0, 0.07]];
    for (let i = 0; i < 26; i++) { // gleichmäßig verteilt, das Gesicht bleibt frei
      const y = 1 - (i + 0.5) / 26 * 1.6, r = Math.sqrt(1 - y * y), a = i * 2.4, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (x > 0.55 && y < 0.75) continue;
      const m = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y, z)), e = new THREE.Euler().setFromQuaternion(m);
      p.push(['k', w === 1 ? '!' + s : s, x * 0.37, 0.42 + y * 0.36, z * 0.37, 0.12, 0.24, 0.12, e.x, e.y, e.z]);
    }
    g.add(mk([...p, ...eyes(0.27, 0.52, 0.13, 0.085, true)])); legs(g, '#3a2a44', 0.16, 0.14);
    g.userData.anim = t => { step(g, t, 9); g.scale.y = 1 + Math.sin(t * 9) * 0.03; };
    return g;
  }
  function flyer(w) {
    const g = new THREE.Group();
    const bird = (c, wing, beak) => {
      g.add(mk([['s', c, 0, 0, 0, 0.56, 0.42, 0.4], ['s', c, 0.28, 0.14, 0, 0.34, 0.32, 0.32], ['k', beak, 0.52, 0.1, 0, 0.13, 0.3, 0.13, 0, 0, -1.6], ['k', wing, -0.36, 0.02, 0, 0.24, 0.3, 0.1, 0, 0, 1.6], ...eyes(0.4, 0.2, 0.09, 0.06, true)]));
      for (const s of [-1, 1]) joint(g, s < 0 ? 'wl' : 'wr', 0, 0.08, s * 0.14, [['s', wing, -0.04, 0, s * 0.32, 0.36, 0.08, 0.66], ['s', wing, -0.14, 0, s * 0.56, 0.24, 0.06, 0.34]]);
    };
    if (w === 0) { bird('#c97a48', '#a45d33', '#ffb14a'); g.add(mk([['k', '#8d4a28', 0.1, 0.36, 0, 0.12, 0.34, 0.1, 0, 0, 1]])); }
    else if (w === 1) bird('#6b6b78', '#4d4d59', '#ffb300');
    else if (w === 3) { bird('#ffffff', '#d5eafa', '#ff9800'); g.add(mk([['s', '#ffd54f', 0.4, 0.2, 0.09, 0.08, 0.17, 0.17], ['s', '#ffd54f', 0.4, 0.2, -0.09, 0.08, 0.17, 0.17]])); }
    else if (w === 8) bird('#39434e', '#22262c', '#ffb300');
    else if (w === 2) g.add(mk([['s', '~#a7a9c9', 0, 0, 0, 1, 0.26, 1], ['h', '?a8ffd0', 0, 0.06, 0, 0.5, 0.6, 0.5], ['s', '#66bb6a', 0, 0.16, 0, 0.26], ['s', '#111122', 0.1, 0.19, 0, 0.09, 0.12, 0.16], ...[0, 1, 2, 3, 4, 5].map(i => ['s', i % 2 ? '!ffe14a' : '!ff4fa0', Math.cos(i * 1.05) * 0.42, -0.03, Math.sin(i * 1.05) * 0.42, 0.11])]));
    else if (w === 4) { g.add(mk([['s', '#ff9a1f', 0, 0, 0, 0.66, 0.46, 0.32], ['c', '#ffffff', 0.04, 0, 0, 0.45, 0.1, 0.31, 0, 0, 1.57], ['k', '#f57c00', 0, 0.26, 0, 0.3, 0.22, 0.06], ...eyes(0.24, 0.06, 0.1, 0.07)])); joint(g, 'fin', -0.3, 0, 0, [['k', '#f57c00', -0.12, 0, 0, 0.4, 0.3, 0.07, 0, 0, -1.57]]); }
    else if (w === 5) { g.add(mk([['b', '#4a5a72', 0, 0, 0, 0.5, 0.3, 0.4], ['s', '#121a26', 0.24, 0, 0, 0.16, 0.2, 0.2], ['s', '!ff5252', 0.3, 0, 0, 0.09], ['c', '#8aa0b8', 0, 0.12, 0, 0.06, 0.06, 1, 0]])); for (const s of [-1, 1]) joint(g, s < 0 ? 'rl' : 'rr', 0, 0.2, s * 0.46, [['c', '#8aa0b8', 0, -0.04, 0, 0.05, 0.12, 0.05], ['b', '#cfe6ff', 0, 0.03, 0, 0.6, 0.03, 0.08]]); }
    else if (w === 6) { g.add(mk([['s', '#5a37b0', 0, 0, 0, 0.42, 0.42, 0.42], ['k', '#5a37b0', 0, 0.26, 0.12, 0.14, 0.2, 0.1], ['k', '#5a37b0', 0, 0.26, -0.12, 0.14, 0.2, 0.1], ['k', '#ffffff', 0.2, -0.09, 0.06, 0.05, 0.1, 0.05, Math.PI], ['k', '#ffffff', 0.2, -0.09, -0.06, 0.05, 0.1, 0.05, Math.PI], ...eyes(0.18, 0.05, 0.1, 0.07, true)])); for (const s of [-1, 1]) joint(g, s < 0 ? 'wl' : 'wr', 0, 0.05, s * 0.16, [['b', '#7a52d8', 0, 0, s * 0.24, 0.34, 0.04, 0.5], ['k', '#7a52d8', -0.05, 0, s * 0.56, 0.3, 0.28, 0.05, s * 1.57]]); }
    else if (w === 7) { g.add(mk([['s', '#ff4d8d', 0, 0, 0, 0.44], ...eyes(0.19, 0.04, 0.09, 0.07, true)])); joint(g, 'orbit', 0, 0, 0, [0, 1.05, 2.1].flatMap(a => [['t', '#46c5ff', 0, 0, 0, 0.95, 0.95, 0.4, a, a, 0]])); }
    else { const c = CUBE[w - 9]; g.add(mk([['s', c, 0, 0, 0, 0.56, 0.52, 0.52], ...eyes(0.25, 0.04, 0.12, 0.085, true)])); for (const s of [-1, 1]) joint(g, s < 0 ? 'wl' : 'wr', 0, 0.1, s * 0.22, [['s', '#ffffff', -0.05, 0, s * 0.24, 0.3, 0.07, 0.5]]); }
    g.userData.anim = (t, e) => {
      const j = g.userData.j || {}, f = Math.sin(t * 11 + e.sx);
      if (j.wl) { j.wl.rotation.x = f * 0.7; j.wr.rotation.x = -f * 0.7; }
      if (j.rl) { j.rl.rotation.y = t * 25; j.rr.rotation.y = -t * 25; }
      if (j.fin) j.fin.rotation.y = f * 0.6;
      if (j.orbit) j.orbit.rotation.set(t, t * 1.4, 0);
      if (w === 2) g.rotation.x = f * 0.06;
    };
    return g;
  }
  /* Gegner der Welten 10 bis 15 aus Version 2.1 */
  function foe(kind, seed = 0) {
    const g = new THREE.Group(), dark = '#30213e';
    if (kind === 'crab') { crab(g, '#ff6a4d'); g.scale.setScalar(1.25); g.userData.anim = (t, e) => { const j = g.userData.j, r = e.state === 'run'; j.cl.rotation.z = r ? 0 : 0.7 + Math.sin(t * 6) * 0.15; j.cr.rotation.z = r ? 0 : 0.7 - Math.sin(t * 6) * 0.15; g.position.y += r ? Math.abs(Math.sin(t * 24)) * 0.06 : 0; }; }
    else if (kind === 'drill') {
      g.add(mk([['b', '#ffbd2c', 0, 0.62, 0, 0.64, 0.62, 0.64], ['c', dark, 0, 0.42, 0, 0.74, 0.08, 0.74], ['h', '#ff7a2e', 0, 0.88, 0, 0.6, 0.5, 0.6], ['c', dark, 0, 0.64, 0, 0.1, 1.05, 0.1, Math.PI / 2], ...eyes(0.31, 0.68, 0.15, 0.1, true)]));
      joint(g, 'bit', 0, 0.3, 0, [['c', '~#a9b4c8', 0, 0, 0, 0.2, 0.3, 0.2], ['k', '~#7c879c', 0, -0.2, 0, 0.26, 0.3, 0.26, Math.PI]]);
      g.userData.anim = (t, e) => { const w = e.state === 'warn'; g.position.y += w ? 0.3 : 0; g.rotation.z = w ? Math.sin(t * 60) * 0.06 : 0; g.userData.j.bit.rotation.y = t * (w ? 30 : 6); };
    } else if (kind === 'monkey') {
      const c = '#a5633a', f = '#ecc08d';
      g.add(mk([['s', c, 0, 0.36, 0, 0.46, 0.56, 0.46], ['s', f, 0.13, 0.36, 0, 0.26, 0.38, 0.32], ['s', c, 0.04, 0.82, 0, 0.5], ['s', f, 0.17, 0.78, 0, 0.3, 0.34, 0.4], ['s', f, 0, 0.84, 0.28, 0.12, 0.2, 0.18], ['s', f, 0, 0.84, -0.28, 0.12, 0.2, 0.18], ['t', c, -0.3, 0.3, 0, 0.4], ...eyes(0.27, 0.88, 0.09, 0.07)])); legs(g, c, 0.14, 0.14);
      joint(g, 'arm', 0.05, 0.55, 0.24, [['c', c, 0, -0.16, 0, 0.12, 0.34, 0.12], ['s', f, 0, -0.34, 0, 0.16]]); joint(g, 'arm2', 0.05, 0.55, -0.24, [['c', c, 0, -0.16, 0, 0.12, 0.34, 0.12], ['s', f, 0, -0.34, 0, 0.16]]);
      g.userData.anim = (t, e) => { g.userData.j.arm.rotation.z = e.timer < 0.5 ? 2.8 : 0.4 + Math.sin(t * 4) * 0.2; g.userData.j.arm2.rotation.z = 0.4 - Math.sin(t * 4) * 0.2; };
    } else if (kind === 'ghost') {
      g.add(mk([['s', '#eef0ff', 0, 0.62, 0, 0.72, 0.8, 0.7], ['c', '#eef0ff', 0, 0.38, 0, 0.7, 0.44, 0.68], ...[0, 1, 2, 3, 4, 5, 6].map(i => ['s', '#dfe3ff', Math.cos(i * 0.9) * 0.24, 0.14, Math.sin(i * 0.9) * 0.24, 0.24]), ['c', '#33407c', 0, 0.98, 0, 0.62, 0.14, 0.62], ['c', '#33407c', 0.1, 0.92, 0, 0.76, 0.04, 0.62], ['s', '#4a3f7a', 0.33, 0.46, 0, 0.1, 0.16, 0.16]]));
      joint(g, 'eyes', 0, 0, 0, eyes(0.31, 0.7, 0.14, 0.1, true)); joint(g, 'hands', 0, 0, 0, [['s', '#ffffff', 0.38, 0.68, 0.14, 0.18], ['s', '#ffffff', 0.38, 0.68, -0.14, 0.18]]);
      g.userData.anim = (t, e) => { g.userData.j.eyes.visible = !e.shy; g.userData.j.hands.visible = !!e.shy; g.position.y += 0.12 + Math.sin(t * 3) * 0.1; };
    } else if (kind === 'gummy') {
      const c = ['#ff5fa2', '#7ddb4c', '#ffb02e'][seed % 3], p = [['s', c, 0, 0.44, 0, 0.8, 0.84, 0.86], ['s', '#ffffff', 0.3, 0.42, 0, 0.26, 0.44, 0.48], ['s', c, 0.04, 0.98, 0, 0.62], ...eyes(0.3, 1.02, 0.12, 0.07)];
      for (const s of [-1, 1]) p.push(['s', c, 0, 1.25, s * 0.24, 0.2, 0.24, 0.24], ['s', c, 0.14, 0.14, s * 0.26, 0.44, 0.28, 0.28], ['s', c, 0.18, 0.54, s * 0.42, 0.34, 0.24, 0.24]);
      g.add(mk(p)); g.userData.anim = (t, e) => { const s = e.squashT > 0 ? Math.sin(e.squashT * 18) * 0.28 : Math.sin(t * 4) * 0.03; g.scale.set(1 + s, 1 - s, 1 + s); };
    } else if (kind === 'cloud') {
      const cl = (c) => [['s', c, -0.8, 0, 0, 1.1, 0.8, 1.6], ['s', c, 0.8, 0, 0, 1.1, 0.8, 1.6], ['s', c, 0, 0.04, 0.5, 1.6, 0.84, 1.5], ['s', c, 0, 0.04, -0.5, 1.6, 0.84, 1.5], ['b', c, 0, 0.12, 0, 2.6, 0.4, 2.4]];
      joint(g, 'calm', 0, 0.2, 0, cl('#9aa0e6')); joint(g, 'warn', 0, 0.2, 0, cl('!d8c23a')); joint(g, 'face', 0, 0.2, 1.05, eyes(0, 0, 0.26, 0.13).map(p => { p[2] += 0; return p; })); g.userData.j.face.rotation.y = -Math.PI / 2;
      joint(g, 'bolt', 0, 0, 0, [['b', '!fff27a', 0.1, -0.5, 0, 0.2, 1, 0.2, 0, 0, 0.4], ['b', '!fff27a', -0.05, -1.3, 0, 0.2, 1, 0.2, 0, 0, -0.5], ['b', '!fff27a', 0.05, -2.1, 0, 0.16, 1, 0.16, 0, 0, 0.35]]);
      g.userData.anim = (t, e) => { const j = g.userData.j, on = e.state !== 'rest' && Math.floor(t * 12) % 2; j.warn.visible = !!on; j.calm.visible = !on; j.bolt.visible = e.state === 'flash'; };
    }
    return g;
  }
  function urchin(w) {
    if (w === 7) return mk([['s', '#76ff03', 0, 0.05, 0, 0.95, 0.14, 0.95], ['s', '#ccff90', 0.1, 0.1, 0.1, 0.4, 0.08, 0.3], ['s', '!aaff50', -0.2, 0.16, -0.1, 0.14], ['s', '!aaff50', 0.2, 0.2, -0.2, 0.1]]);
    if (w === 6 || w === 8) { const p = [['b', w === 6 ? '#6d4c41' : '#59647a', 0, 0.07, 0, 0.95, 0.14, 0.95]]; for (let i = 0; i < 9; i++) p.push(['k', '~#dbe3ec', (i % 3 - 1) * 0.28, 0.32, (Math.floor(i / 3) - 1) * 0.28, 0.17, 0.42, 0.17]); return mk(p); }
    const c = { 3: ['#bfeaff', '#f2fcff'], 4: ['#4a2a6b', '#7c4fb0'], 5: ['#59647a', '#ff6b4a'], 13: ['#7a3b1f', '#ffd9ef'] }[w] || ['#4b2f55', '#c5507c'], p = [['s', c[0], 0, 0.25, 0, 0.56]];
    for (let i = 0; i < 22; i++) { const y = 1 - (i + 0.5) / 22 * 1.25, r = Math.sqrt(1 - y * y), a = i * 2.4, v = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)); p.push(['k', c[1], v.x * 0.38, 0.25 + v.y * 0.38, v.z * 0.38, 0.1, 0.34, 0.1, e.x, e.y, e.z]); }
    return mk(p);
  }
  function jelly() {
    const g = mk([['h', '#ff8fd0', 0, 0.5, 0, 0.9, 0.9, 0.9], ['h', '!ff6fc0', 0, 0.5, 0, 0.5, 0.5, 0.5], ...eyes(0.4, 0.62, 0.14, 0.07)]);
    for (let i = 0; i < 6; i++) joint(g, 't' + i, Math.cos(i * 1.05) * 0.28, 0.5, Math.sin(i * 1.05) * 0.28, [['c', '#ffb8e4', 0, -0.3, 0, 0.07, 0.6, 0.07]]);
    g.userData.anim = t => { const s = Math.sin(t * 3); g.scale.set(1 + s * 0.07, 1 - s * 0.07, 1 + s * 0.07); for (let i = 0; i < 6; i++) g.userData.j['t' + i].rotation.set(Math.sin(t * 3 + i) * 0.25, 0, Math.cos(t * 2.6 + i) * 0.25); };
    return g;
  }
  function jumper(w) {
    const g = w === 3 ? mk([['s', '#5cb8ea', 0, 0, 0, 0.4, 0.74, 0.36], ['k', '#3a8ec4', 0, -0.44, 0, 0.44, 0.3, 0.1], ...eyes(0.16, 0.18, 0.1, 0.07, true)])
      : mk([['s', w === 7 ? '!5bdc1e' : '!ff6a1c', 0, 0, 0, 0.72], ['s', w === 7 ? '!b4ff5c' : '!ffc23c', 0.05, 0.06, 0, 0.62], ...eyes(0.3, 0.08, 0.13, 0.08, true)]);
    g.userData.anim = (t, e) => { if (w === 3) g.rotation.x = e.vy > 0 ? Math.PI : 0; else g.scale.setScalar(1 + Math.sin(t * 20) * 0.06); };
    return g;
  }
  function fire() {
    const g = mk([['c', '#5b3a26', 0, 0.07, 0, 0.13, 0.8, 0.13, 0, 0.5, 1.57], ['c', '#6b452e', 0, 0.09, 0, 0.13, 0.8, 0.13, 0, -0.6, 1.57]]);
    joint(g, 'a', 0, 0.08, 0, [['k', '!ff5a1c', 0, 0.45, 0, 0.6, 0.95, 0.6], ['s', '!ff5a1c', 0, 0.16, 0, 0.62, 0.4, 0.62]]);
    joint(g, 'b', 0.05, 0.08, 0.06, [['k', '!ffc92e', 0, 0.36, 0, 0.44, 0.72, 0.44], ['s', '!ffc92e', 0, 0.16, 0, 0.45, 0.34, 0.45]]);
    joint(g, 'c', -0.18, 0.1, -0.12, [['k', '!ff8a24', 0, 0.3, 0, 0.32, 0.66, 0.32]]); joint(g, 'd', 0.2, 0.1, -0.14, [['k', '!ff7420', 0, 0.26, 0, 0.3, 0.56, 0.3]]);
    g.userData.anim = (t, e) => { const s = 0.5 + 0.5 * (e.hp ?? 4) / (e.maxHp || 4); 'abcd'.split('').forEach((n, i) => { const o = g.userData.j[n]; o.scale.set(s * (1 + Math.sin(t * 13 + i * 2) * 0.08), s * (1 + Math.sin(t * 17 + i * 1.7 + (e.sx || 0)) * 0.22), s); o.rotation.z = Math.sin(t * 9 + i) * 0.12; }); };
    return g;
  }

  /* ---------------- Fahrzeuge ---------------- */
  const wheels = (xs, z = 0.42, r = 0.5) => xs.flatMap(x => [-1, 1].flatMap(s => [['c', '#23202f', x, r / 2, s * z, r, 0.2, r, Math.PI / 2], ['c', '~#c9d2e2', x, r / 2, s * (z + 0.02), r * 0.5, 0.2, r * 0.5, Math.PI / 2]]));
  function vehicle(w) {
    const g = new THREE.Group(), add = p => g.add(mk(p)); let seat = [0, 0.62], spin = null;
    switch (w) {
      case 0: case 6: {
        const c = w ? '#4fc37a' : '#86cf4a', b = w ? '#fff0b8' : '#dcf6a8';
        add([['s', c, 0, 0.62, 0, 1.5, 0.86, 0.9], ['s', b, 0.1, 0.52, 0, 1.2, 0.66, 0.78], ['k', c, -0.95, 0.6, 0, 0.5, 1, 0.42, 0, 0, 1.5], ['c', c, 0.82, 1.1, 0, 0.36, 1.1, 0.36, 0, 0, -0.35], ['s', c, 1.08, 1.68, 0, 0.66, 0.5, 0.52], ['s', b, 1.28, 1.58, 0, 0.4, 0.3, 0.4], ...eyes(1.22, 1.82, 0.17, 0.09), ...(w ? [['k', '#ffb347', 0.95, 2.02, 0.14, 0.12, 0.34, 0.12, 0, 0, 0.4], ['k', '#ffb347', 0.95, 2.02, -0.14, 0.12, 0.34, 0.12, 0, 0, 0.4]] : []), ...[0, 1, 2].map(i => ['k', '#ffb347', -0.5 - i * 0.2, 1.02 - i * 0.12, 0, 0.2, 0.26, 0.1])]);
        for (const [n, x, s] of [['legL', 0.45, 1], ['legR', 0.45, -1], ['l3', -0.45, 1], ['l4', -0.45, -1]]) joint(g, n, x, 0.42, s * 0.3, [['c', w ? '#3aa062' : '#64ab33', 0, -0.2, 0, 0.26, 0.46, 0.26]]);
        if (w) for (const s of [-1, 1]) joint(g, s < 0 ? 'wl' : 'wr', -0.1, 0.95, s * 0.3, [['b', '#ffd555', -0.1, 0, s * 0.55, 0.8, 0.07, 1.1], ['k', '#ffc02e', -0.2, 0, s * 1.2, 0.6, 0.6, 0.07, s * 1.57]]);
        seat = [-0.05, 0.92]; break;
      }
      case 1: case 8: {
        const c = w === 1 ? '#e8302c' : '#2f7df0';
        add([['b', c, 0, 0.6, 0, 2, 0.52, 0.94], ['b', '#ffffff', 0, 0.56, 0, 2.02, 0.12, 0.96], ['b', c, 0.6, 0.98, 0, 0.5, 0.4, 0.86], ['b', '#bfe9ff', 0.8, 1, 0, 0.16, 0.3, 0.76], ['b', '!3f8dff', 0.6, 1.25, 0.2, 0.2, 0.14, 0.24], ['b', w === 1 ? '!3f8dff' : '!ff4646', 0.6, 1.25, -0.2, 0.2, 0.14, 0.24], ['s', '!fff2b0', 1, 0.62, 0.3, 0.16], ['s', '!fff2b0', 1, 0.62, -0.3, 0.16], ...(w === 1 ? [['b', '#e8e8ee', -0.5, 1.04, 0.24, 1.3, 0.07, 0.08], ['b', '#e8e8ee', -0.5, 1.04, -0.24, 1.3, 0.07, 0.08], ...[0, 1, 2, 3].map(i => ['b', '#e8e8ee', -1 + i * 0.3, 1.04, 0, 0.07, 0.06, 0.5])] : []), ...wheels([-0.62, 0.62])]); seat = [-0.1, 0.72]; break;
      }
      case 2: add([['s', '#f1f4ff', 0, 0.55, 0, 2, 0.74, 0.96], ['k', '#e8302c', 1, 0.55, 0, 0.5, 0.5, 0.5, 0, 0, -1.57], ['b', '#e8302c', -0.7, 0.9, 0, 0.5, 0.5, 0.08], ['b', '#e8302c', -0.6, 0.5, 0, 0.5, 0.08, 1.7], ['t', '#46a9ff', 0.1, 0.86, 0, 0.9, 0.9, 1, Math.PI / 2], ['c', '~#aab4c8', -0.96, 0.55, 0, 0.5, 0.24, 0.5, 0, 0, 1.57]]); joint(g, 'flame', -1.05, 0.55, 0, [['k', '!ff9a2e', -0.36, 0, 0, 0.4, 0.8, 0.4, 0, 0, 1.57], ['k', '!fff0a0', -0.24, 0, 0, 0.24, 0.5, 0.24, 0, 0, 1.57]]); seat = [0.1, 0.6]; break;
      case 3: add([['b', '#f23756', 0, 0.42, 0, 1.7, 0.22, 0.86], ['b', '#ffd27a', 0, 0.56, 0, 1.5, 0.08, 0.7], ['c', '~#cfd8e6', 0, 0.08, 0.34, 0.08, 1.9, 0.08, 0, 0, 1.57], ['c', '~#cfd8e6', 0, 0.08, -0.34, 0.08, 1.9, 0.08, 0, 0, 1.57], ['t', '#f23756', 0.9, 0.42, 0.34, 0.5], ['t', '#f23756', 0.9, 0.42, -0.34, 0.5], ...[-0.5, 0.5].flatMap(x => [['c', '#ffffff', x, 0.22, 0.34, 0.07, 0.3, 0.07], ['c', '#ffffff', x, 0.22, -0.34, 0.07, 0.3, 0.07]])]); seat = [-0.1, 0.58]; break;
      case 4: add([['s', '#ffb31f', 0, 0.55, 0, 2, 0.96, 1], ['c', '#e88a0c', 0, 0.98, 0, 0.7, 0.24, 0.7], ['t', '#ffffff', 0.94, 0.58, 0, 0.44, 0.44, 0.5, 0, 1.57], ['s', '!d8f6ff', 0.93, 0.58, 0, 0.12, 0.36, 0.36], ['t', '#ffffff', 0.3, 0.6, 0.47, 0.34], ['t', '#ffffff', -0.3, 0.6, 0.47, 0.34], ['c', '#e88a0c', -0.45, 1.2, 0, 0.1, 0.6, 0.1], ['c', '#e88a0c', -0.36, 1.5, 0, 0.1, 0.24, 0.1, 0, 0, 1.57]]); spin = joint(g, 'prop', -1.05, 0.55, 0, [['b', '#4bd7e8', 0, 0, 0, 0.06, 0.8, 0.16], ['b', '#4bd7e8', 0, 0, 0, 0.06, 0.16, 0.8]]); seat = [0, 0.86]; break;
      case 5: add([['b', '#5ad8cf', 0, 0.98, 0, 0.9, 0.66, 0.9], ['b', '#17313f', 0.42, 1.02, 0, 0.12, 0.24, 0.66], ['s', '!ffe14a', 0.48, 1.02, 0.17, 0.12], ['s', '!ffe14a', 0.48, 1.02, -0.17, 0.12], ['b', '#86b4c9', 0.1, 0.9, 0.62, 0.7, 0.26, 0.26], ['b', '#86b4c9', 0.1, 0.9, -0.62, 0.7, 0.26, 0.26]]); for (const s of [-1, 1]) joint(g, s < 0 ? 'legL' : 'legR', 0, 0.7, s * 0.28, [['c', '#54707f', 0, -0.26, 0, 0.18, 0.5, 0.18], ['b', '#3b4f5c', 0.08, -0.6, 0, 0.5, 0.18, 0.32]]); seat = [-0.1, 1.16]; break;
      case 7: add([['s', '#8d5cdb', 0, 0.42, 0, 1.6, 0.5, 1.1], ['t', '#c5a4ff', 0, 0.5, 0, 1.4, 1.4, 1.2, Math.PI / 2], ['s', '?bfffee', 0.05, 0.98, 0, 1.3, 1.3, 1.1], ['s', '!7dffcf', 0.72, 0.42, 0, 0.2], ['s', '!7dffcf', -0.72, 0.42, 0, 0.2]]); seat = [0, 0.46]; break;
      case 9: case 11: {
        const c = w === 9 ? '#c77636' : '#b17d45';
        if (w === 9) add([['s', c, 0, 0.36, 0, 2.1, 0.8, 1.06], ['b', '#ffd79a', 0, 0.56, 0, 1.6, 0.12, 0.74], ['c', '#7a4420', -0.2, 1.5, 0, 0.1, 2.1, 0.1], ['b', '#fff6d6', 0.12, 1.75, 0, 0.12, 1.2, 1.3, 0, 0, -0.1], ['b', '#e43544', 0.13, 1.75, 0, 0.13, 0.24, 1.32, 0, 0, -0.1], ['k', '#e43544', -0.4, 2.55, 0, 0.22, 0.4, 0.05, 0, 0, 1.57]]);
        else add([...[-2, -1, 0, 1, 2].map(i => ['c', i % 2 ? '#a06c38' : c, 0, 0.28, i * 0.2, 0.22, 2, 0.22, 0, 0, 1.57]), ['b', '#7bbf3c', -0.6, 0.42, 0, 0.12, 0.06, 1.05], ['b', '#7bbf3c', 0.6, 0.42, 0, 0.12, 0.06, 1.05]]);
        seat = [-0.1, w === 9 ? 0.6 : 0.4]; break;
      }
      case 10: add([['b', '#ffbf2c', -0.2, 0.8, 0, 1.3, 0.46, 0.86], ['b', '#2c3148', 0, 0.28, 0.36, 1.7, 0.48, 0.26], ['b', '#2c3148', 0, 0.28, -0.36, 1.7, 0.48, 0.26], ['b', '#30364f', -0.7, 1.12, 0, 0.3, 0.3, 0.6]]); joint(g, 'arm', 0.4, 0.86, -0.3, [['b', '#ffbf2c', 0.4, 0.34, 0, 1.05, 0.18, 0.16, 0, 0, 0.7], ['b', '#ffbf2c', 1, 0.44, 0, 0.8, 0.15, 0.14, 0, 0, -0.9], ['b', '#59647a', 1.3, 0.06, 0.15, 0.46, 0.36, 0.7]]); seat = [-0.2, 0.96]; break;
      case 12: add([['c', '#ee4741', 0.35, 0.78, 0, 0.8, 1.2, 0.8, 0, 0, 1.57], ['c', '~#ffd35a', 0.96, 0.78, 0, 0.84, 0.08, 0.84, 0, 0, 1.57], ['c', '#2c2c3c', 0.6, 1.36, 0, 0.26, 0.5, 0.26], ['c', '#ee4741', 0.6, 1.62, 0, 0.42, 0.12, 0.42], ['b', '#ee4741', -0.6, 0.74, 0, 0.7, 0.7, 0.94], ['b', '#2c2c3c', 0, 0.34, 0, 2, 0.16, 0.9], ['s', '!fff2b0', 1.02, 0.84, 0, 0.24], ['k', '#ffc65c', 1.12, 0.24, 0, 0.8, 0.4, 0.9, 0, 0, -0.5], ...wheels([-0.66, 0, 0.6], 0.42, 0.46)]); seat = [-0.6, 0.98]; break;
      case 13: add([['b', '#e2a052', 0, 0.62, 0, 1.8, 0.46, 0.94], ...[-0.7, -0.35, 0, 0.35, 0.7].flatMap(x => [['s', '#7a4020', x, 0.64, 0.47, 0.16, 0.16, 0.06], ['s', '#7a4020', x, 0.64, -0.47, 0.16, 0.16, 0.06]]), ['s', '#fff3f8', 0, 0.86, 0, 1.7, 0.24, 0.9], ['s', '#ff4d7e', 0.72, 1.02, 0, 0.26], ...[-0.6, 0.6].flatMap(x => [-1, 1].flatMap(s => [['c', '#ff7fb6', x, 0.26, s * 0.46, 0.54, 0.18, 0.54, Math.PI / 2], ['t', '#ffffff', x, 0.26, s * 0.56, 0.3]]))]); seat = [-0.15, 0.9]; break;
      default: add([['b', '#ad6136', 0, 0.42, 0, 0.9, 0.62, 0.9], ['b', '#ffd65a', 0, 0.74, 0, 1, 0.1, 1], ['s', '#ee5e5e', 0, 3.2, 0, 2.1, 2.3, 2.1], ['s', '#ffd251', 0, 3.2, 0, 1.4, 2.34, 2.12], ['s', '#ee5e5e', 0, 3.2, 0, 0.6, 2.38, 2.14], ...[-1, 1].flatMap(a => [-1, 1].map(b => ['c', '#6b4527', a * 0.48, 1.55, b * 0.48, 0.04, 1.7, 0.04, b * 0.1, 0, -a * 0.1]))]); seat = [0, 0.46];
    }
    g.userData.seat = seat;
    g.userData.anim = (t, e) => { const j = g.userData.j || {}, m = e.moving ? Math.sin(t * 13) * 0.6 : 0; if (j.legL) { j.legL.rotation.z = m; j.legR.rotation.z = -m; } if (j.l3) { j.l3.rotation.z = -m; j.l4.rotation.z = m; } if (j.wl) { const f = Math.sin(t * 7) * 0.5; j.wl.rotation.x = f; j.wr.rotation.x = -f; } if (j.prop) j.prop.rotation.x = t * 16; if (j.flame) j.flame.scale.x = 1 + Math.sin(t * 30) * 0.25; if (j.arm) j.arm.rotation.z = e.dig ? Math.sin(t * 14) * 0.4 : 0; };
    return g;
  }

  /* ---------------- Finale ---------------- */
  function boss(w) {
    const g = new THREE.Group(), add = p => g.add(mk(p)), J = (...a) => joint(g, ...a), dark = '#30213e';
    const armsLegs = (c, y, z, r = 0.6) => { for (const s of [-1, 1]) { J(s < 0 ? 'armL' : 'armR', 0, y, s * z, [['s', c, 0, -r * 0.6, s * 0.12, r * 0.8, r * 1.8, r * 0.8], ['s', c, 0.1, -r * 1.5, s * 0.14, r]]); J(s < 0 ? 'legL' : 'legR', 0, 0.55, s * 0.5, [['s', dark, 0.12, -0.32, 0, 0.9, 0.5, 0.62]]); } };
    switch (w) {
      case 0: {
        const c = '#6dbb45', b = '#dff2ad';
        add([['s', c, -0.1, 1.35, 0, 1.9, 1.7, 1.5], ['s', b, 0.25, 1.2, 0, 1.4, 1.4, 1.2], ['k', c, -1.5, 1, 0, 1, 2, 0.9, 0, 0, 1.35], ...[0, 1, 2, 3].map(i => ['k', '#ff8a3d', -0.2 - i * 0.4, 2.2 - i * 0.3, 0, 0.4, 0.5, 0.2, 0, 0, 0.4])]);
        J('head', 0.7, 2.3, 0, [['s', c, 0.2, 0.3, 0, 1.6, 1, 1.15], ['s', c, 0.7, 0.2, 0, 1, 0.66, 0.95], ['s', '#3e7a28', 1.14, 0.38, 0.15, 0.1], ['s', '#3e7a28', 1.14, 0.38, -0.15, 0.1], ...eyes(0.5, 0.72, 0.32, 0.18, true), ...[0, 1, 2, 3, 4].flatMap(i => [['k', '#ffffff', 0.4 + i * 0.17, -0.08, 0.38, 0.12, 0.2, 0.12, Math.PI], ['k', '#ffffff', 0.4 + i * 0.17, -0.08, -0.38, 0.12, 0.2, 0.12, Math.PI]])]);
        J('jaw', 0.8, 2.25, 0, [['s', c, 0.45, -0.12, 0, 1.2, 0.36, 0.86], ['s', '#ff6f7d', 0.45, -0.02, 0, 0.95, 0.2, 0.6]]);
        for (const s of [-1, 1]) { J(s < 0 ? 'legL' : 'legR', -0.1, 0.8, s * 0.5, [['s', c, 0, -0.15, 0, 0.8, 1, 0.6], ['b', '#4f9430', 0.2, -0.66, 0, 0.9, 0.28, 0.6]]); J(s < 0 ? 'armL' : 'armR', 0.7, 1.6, s * 0.55, [['s', c, 0.12, -0.15, 0, 0.3, 0.5, 0.24]]); } break;
      }
      case 1: add([['s', '!ff6420', 0, 1.3, 0, 1.9, 2.1, 1.7], ['s', '!ffb02c', 0.24, 1.1, 0, 1.6, 1.6, 1.4], ...[0, 1, 2, 3, 4].map(i => ['k', i % 2 ? '!ff7d20' : '!ffd23c', -0.5 + i * 0.25, 2.4 + (i % 2) * 0.3, (i - 2) * 0.2, 0.6, 1.1, 0.5]), ['s', '#5a1208', 0.88, 1, 0, 0.3, 0.4, 0.8], ...eyes(0.8, 1.6, 0.36, 0.22, true)]); armsLegs('#c23a14', 1.8, 0.95); break;
      case 2: add([['s', '~#a7a9d6', 0, 0.8, 0, 4, 0.8, 4], ['c', '#6d6fb0', 0, 0.6, 0, 2.4, 0.4, 2.4], ['h', '?a8ffd0', 0, 1, 0, 1.9, 2, 1.9], ['s', '#66cf6a', 0, 1.3, 0, 0.9, 1, 0.9], ...eyes(0.36, 1.45, 0.2, 0.15, true), ...[...Array(12)].map((_, i) => ['s', i % 2 ? '!ffe14a' : '!ff4fa0', Math.cos(i * 0.524) * 1.75, 0.72, Math.sin(i * 0.524) * 1.75, 0.26])]); break;
      case 3: add([['s', '#f4fbff', 0, 1.4, 0, 1.9, 2.3, 1.9], ['s', '#ffffff', 0.1, 2.35, 0, 1.4, 1.2, 1.4], ['s', '#9fd0f0', 0.6, 2.3, 0, 0.5, 0.8, 0.95], ['k', '#7f9fc0', 0, 3, 0.5, 0.24, 0.6, 0.24, 0.4], ['k', '#7f9fc0', 0, 3, -0.5, 0.24, 0.6, 0.24, -0.4], ['b', '#ffffff', 0.86, 2, 0.16, 0.08, 0.18, 0.14], ['b', '#ffffff', 0.86, 2, -0.16, 0.08, 0.18, 0.14], ...eyes(0.78, 2.45, 0.24, 0.15, true)]); armsLegs('#e6f3fc', 2, 0.95, 0.7); break;
      case 4: add([['s', '#ff7a5a', 0, 1.9, 0, 2, 2.1, 1.9], ['s', '#ffb096', 0.6, 1.4, 0, 1, 0.7, 1.3], ...eyes(0.82, 1.9, 0.36, 0.26)]); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; J('t' + i, Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6, [['c', '#ff7a5a', Math.cos(a) * 0.35, -0.3, Math.sin(a) * 0.35, 0.36, 0.9, 0.36, Math.sin(a) * 0.7, 0, -Math.cos(a) * -0.7], ['s', '#ff9478', Math.cos(a) * 0.75, -0.66, Math.sin(a) * 0.75, 0.42]]); } J('rope', 0, 0, 0, [['t', '#d8a860', 0, 1.5, 0, 2, 2, 1, 1.4], ['t', '#d8a860', 0, 2, 0, 2, 2, 1, 1.75]]); break;
      case 5: add([['b', '#8fa3bd', 0, 1.5, 0, 1.5, 1.5, 1.7], ['b', '#ffb52e', 0.72, 1.4, 0, 0.14, 0.7, 0.9], ['c', '!59f0ff', 0.8, 1.4, 0, 0.5, 0.1, 0.5, 0, 0, 1.57], ['b', '#b4c4d8', 0.05, 2.65, 0, 1.1, 0.8, 1.2], ['b', '#17222f', 0.58, 2.7, 0, 0.12, 0.36, 0.95], ['s', '!ff4040', 0.65, 2.7, 0.24, 0.2], ['s', '!ff4040', 0.65, 2.7, -0.24, 0.2], ['c', '#59647a', 0, 3.2, 0, 0.1, 0.4, 0.1], ['s', '!ffe14a', 0, 3.45, 0, 0.24]]); armsLegs('#6f84a0', 2.05, 1.1); break;
      case 6: add([['s', '#e4453a', 0, 1.2, 0, 2, 1.5, 1.4], ['s', '#ffd98a', 0.4, 1.05, 0, 1.4, 1.2, 1.1], ['k', '#e4453a', -1.4, 0.9, 0, 0.7, 1.7, 0.6, 0, 0, 1.4], ['c', '#e4453a', 1, 1.9, 0, 0.6, 1.1, 0.6, 0, 0, -0.5], ...[0, 1, 2, 3].map(i => ['k', '#ffb52e', -0.1 - i * 0.4, 1.98 - i * 0.2, 0, 0.3, 0.4, 0.14])]); J('head', 1.3, 2.4, 0, [['s', '#e4453a', 0.15, 0.1, 0, 1.2, 0.86, 0.95], ['s', '#ffd98a', 0.55, -0.04, 0, 0.66, 0.5, 0.75], ['k', '#ffb52e', -0.2, 0.6, 0.26, 0.2, 0.6, 0.2, 0, 0, 0.5], ['k', '#ffb52e', -0.2, 0.6, -0.26, 0.2, 0.6, 0.2, 0, 0, 0.5], ...eyes(0.5, 0.34, 0.25, 0.15, true)]); for (const s of [-1, 1]) { J(s < 0 ? 'wl' : 'wr', -0.2, 1.7, s * 0.5, [['b', '#ff8a4a', 0, 0, s * 0.8, 1.2, 0.09, 1.6], ['k', '#ff8a4a', -0.1, 0, s * 1.7, 0.9, 0.9, 0.09, s * 1.57]]); J(s < 0 ? 'legL' : 'legR', 0, 0.6, s * 0.5, [['s', '#c23329', 0.1, -0.25, 0, 0.8, 0.6, 0.5]]); } break;
      case 7: add([['s', '#ffffff', 0, 1.1, 0, 1.1, 1.8, 1.1], ['b', '#7bd86a', 0.5, 1.2, 0, 0.1, 0.8, 0.2], ['s', '#ffd0a4', 0.05, 2.35, 0, 1, 1, 1], ['s', '#f4f4ff', -0.15, 2.6, 0.45, 0.6], ['s', '#f4f4ff', -0.15, 2.6, -0.45, 0.6], ['s', '#f4f4ff', -0.3, 2.85, 0, 0.6], ['t', '#37474f', 0.48, 2.42, 0.22, 0.42, 0.42, 0.7, 0, 1.57], ['t', '#37474f', 0.48, 2.42, -0.22, 0.42, 0.42, 0.7, 0, 1.57], ['s', '#ff9f8c', 0.56, 2.24, 0, 0.22], ['s', '#f4f4ff', 0.48, 2.08, 0, 0.3, 0.2, 0.7], ...eyes(0.48, 2.42, 0.22, 0.13)]); armsLegs('#ffffff', 1.7, 0.6, 0.4); break;
      case 8: add([['s', '#fafafa', 0, 1.1, 0, 1.2, 1.6, 1.2], ...[0.75, 1.1, 1.45].map(y => ['c', '#22242c', 0, y, 0, 1.22 - Math.abs(y - 1.1) * 0.25, 0.16, 1.22 - Math.abs(y - 1.1) * 0.25]), ['s', '#ffcc80', 0.05, 2.25, 0, 1, 0.95, 1], ['b', '#22242c', 0.32, 2.35, 0, 0.5, 0.3, 0.98], ['h', '#22242c', 0, 2.4, 0, 1.08, 0.9, 1.08], ['s', '#a1887f', -0.8, 1.6, 0, 1.2], ['c', '~#ffd23c', -0.8, 2.24, 0, 0.4, 0.1, 0.4], ...eyes(0.5, 2.36, 0.2, 0.12, true)]); armsLegs('#fafafa', 1.6, 0.66, 0.42); break;
      case 12: add([['c', '#8f9cf0', 0.5, 1.2, 0, 1.4, 2, 1.4, 0, 0, 1.57], ['c', '#c8d2ff', 1.5, 1.2, 0, 1.46, 0.14, 1.46, 0, 0, 1.57], ['b', '#7684e0', -1.1, 1.35, 0, 1.3, 1.7, 1.7], ['b', '#c8d2ff', -1.1, 2.28, 0, 1.6, 0.16, 2], ['b', '!c8ffe4', -1.1, 1.6, 0.86, 0.7, 0.6, 0.06], ['c', '#2c2c50', 0.9, 2.2, 0, 0.46, 0.8, 0.46], ['c', '#c8d2ff', 0.9, 2.62, 0, 0.74, 0.16, 0.74], ['b', '#262048', 0, 0.5, 0, 3.4, 0.24, 1.4], ['k', '#ffc65c', 1.9, 0.34, 0, 1.2, 0.7, 1.4, 0, 0, -0.5], ['s', '!9dffcf', 1.6, 1.95, 0, 0.36], ...eyes(1.56, 1.35, 0.3, 0.2, true), ['b', '#262048', 1.58, 0.92, 0, 0.08, 0.1, 0.7], ...wheels([-1.2, -0.3, 0.7], 0.72, 0.8)]); break;
      default: {
        const c = ['#c04a50', '#f89921', '#7d4d3a', '', '#efaa47', '#6964ba'][w - 9];
        add([[w === 10 ? 'b' : 's', c, 0, 1.4, 0, 1.9, 2.1, 2], ['s', w === 14 ? '#c5b2f5' : '#ffe6af', 0.45, 1.3, 0, 1.2, 1.4, 1.5], ...eyes(0.94, 1.65, 0.36, 0.2, true), ['b', dark, 1.02, 1.12, 0, 0.1, 0.08, 0.6]]);
        if (w === 9) add([['b', dark, 0, 2.5, 0, 0.9, 0.5, 2.2], ['s', dark, 0, 2.8, 0, 0.8, 0.8, 1.2], ['s', '#ffd23c', 0.44, 2.7, 0, 0.12, 0.3, 0.3], ['s', dark, 1.05, 1.65, 0.36, 0.2, 0.44, 0.42], ['b', '#4b2a1a', 0.7, 0.9, 0, 0.6, 0.6, 1]]);
        if (w === 10) add([['b', '#ffe443', 0, 2.3, 0, 2, 0.24, 2.1], ['c', dark, 0, 2.8, 0, 0.12, 0.8, 0.12], ['s', '!ff5146', 0, 3.2, 0, 0.36], ['c', '#59647a', 0.2, 1.5, 1.6, 0.1, 1.3, 0.1], ['s', '#3a3f52', 0.2, 0.8, 1.6, 0.8]]);
        if (w === 11) add([['s', c, 0, 2.5, 0, 1.3, 1.1, 1.3], ['s', '#d9a878', 0.4, 2.4, 0, 0.8, 0.8, 1], ['s', '#d9a878', 0, 2.6, 0.7, 0.2, 0.4, 0.34], ['s', '#d9a878', 0, 2.6, -0.7, 0.2, 0.4, 0.34], ...eyes(0.72, 2.66, 0.22, 0.13)]);
        if (w === 13) add([['c', '~#ffd23c', 0, 2.5, 0, 1.2, 0.3, 1.2], ...[0, 1, 2, 3, 4].map(i => ['k', '~#ffd23c', Math.cos(i * 1.26) * 0.5, 2.8, Math.sin(i * 1.26) * 0.5, 0.34, 0.5, 0.34]), ['s', '#fff3f8', 0, 2.36, 0, 1.6, 0.4, 1.7], ['c', '#b3202a', -0.6, 1.2, 0, 1.2, 1.9, 1.9]]);
        if (w === 14) add([...[0, 1, 2, 3, 4, 5].map(i => ['s', '#aaa4f7', Math.cos(i) * 0.6, 2.4 + (i % 2) * 0.2, Math.sin(i) * 0.7, 1.1]), ['b', '!ffed55', 0.7, 3.2, 0, 0.16, 0.7, 0.3, 0, 0, 0.5], ['b', '!ffed55', 0.7, 2.7, 0, 0.16, 0.7, 0.3, 0, 0, -0.4]]);
        armsLegs(c, 1.9, 1.05, 0.62);
      }
    }
    g.userData.anim = (t, e) => {
      const j = g.userData.j || {}, m = Math.sin(t * 7);
      if (j.legL) { j.legL.rotation.z = m * 0.4; j.legR.rotation.z = -m * 0.4; }
      if (j.armL) { j.armL.rotation.x = 0.35 + m * 0.2; j.armR.rotation.x = -0.35 + m * 0.2; j.armL.rotation.z = m * 0.3; j.armR.rotation.z = -m * 0.3; }
      if (j.wl) { j.wl.rotation.x = Math.sin(t * 4) * 0.45; j.wr.rotation.x = -Math.sin(t * 4) * 0.45; }
      if (j.head) j.head.rotation.z = e.state === 'roar' ? 0.35 : Math.sin(t * 2) * 0.06;
      if (j.jaw) j.jaw.rotation.z = e.state === 'roar' ? -0.65 + Math.sin(t * 14) * 0.05 : -0.05;
      if (j.rope) j.rope.visible = e.state !== 'dead';
      for (let i = 0; j['t' + i]; i++) j['t' + i].rotation.set(Math.sin(t * 2.4 + i) * 0.25, 0, Math.cos(t * 2 + i) * 0.25);
      if (w === 2) g.rotation.x = Math.sin(t * 2) * 0.06; else if (w === 12) g.position.y += Math.abs(Math.sin(t * 16)) * 0.03; else g.scale.y *= 1 + Math.sin(t * 5) * 0.015;
    };
    return g;
  }
  const waggon = () => mk([['b', '#6f7fd0', 0, 0.86, 0, 3.3, 1, 1.9], ['b', '#c8d2ff', 0, 1.4, 0, 3.5, 0.16, 2.1], ['b', '#262048', 0, 0.36, 0, 3.4, 0.16, 1.5], ...[-1, 0, 1].flatMap(i => [['b', '!d6ffe9', i, 0.96, 0.95, 0.6, 0.44, 0.06], ['b', '!d6ffe9', i, 0.96, -0.95, 0.6, 0.44, 0.06]]), ...wheels([-1.1, 1.1], 0.72, 0.56)]);

  /* ---------------- Landschaft: je Welt Randstein und Requisiten ---------------- */
  const tree = (c, c2) => [['c', '#7a4a2a', 0, 0.5, 0, 0.26, 1, 0.26], ['s', c, 0, 1.6, 0, 1.6, 1.5, 1.6], ['s', c2, 0.36, 2.05, 0.2, 1, 0.95, 1], ['s', c, -0.4, 1.9, -0.2, 1, 0.9, 1]];
  const palm = (t, l) => { const p = [0, 1, 2, 3].map(i => ['c', i % 2 ? t : '#9a6a3c', i * i * 0.05, 0.35 + i * 0.66, 0, 0.3 - i * 0.03, 0.72, 0.3 - i * 0.03, 0, 0, -0.06 * i]); for (let i = 0; i < 7; i++) { const a = i * 0.9; p.push(['s', i % 2 ? l : '#3fa045', 0.45 + Math.cos(a) * 0.75, 2.72, Math.sin(a) * 0.75, 1.5, 0.1, 0.44, 0, -a, -0.32]); } p.push(['s', '#8a4e2c', 0.5, 2.55, 0.2, 0.26], ['s', '#8a4e2c', 0.36, 2.55, -0.14, 0.26]); return p; };
  const rock = (a, b) => [['s', a, 0, 0.3, 0, 1.1, 0.8, 0.9], ['s', b, 0.45, 0.2, 0.25, 0.6, 0.5, 0.6]];
  const bush = (a, b, f) => [['s', a, 0, 0.16, 0, 0.6, 0.44, 0.5], ['s', b, 0.26, 0.13, 0.05, 0.42, 0.34, 0.4], ['s', a, -0.26, 0.12, -0.04, 0.4, 0.3, 0.4], ...(f ? [['s', f, 0.1, 0.36, 0.1, 0.12], ['s', f, -0.18, 0.28, 0.12, 0.1]] : [])];
  const house = (c, r, win, h = 2.6) => { const p = [['b', c, 0, h / 2, 0, 2, h, 1.7], ['b', r, 0, h + 0.1, 0, 2.2, 0.24, 1.9], ['b', r, -0.5, h + 0.5, 0.3, 0.3, 0.6, 0.3], ['b', '#5b3424', 0, 0.4, 0.86, 0.44, 0.8, 0.06]]; for (let y = 1.3; y < h - 0.2; y += 0.8) for (const x of [-0.55, 0, 0.55]) p.push(['b', (y * 10 + x * 20) % 3 < 2 ? win : '#4b5a7a', x, y, 0.86, 0.34, 0.44, 0.06]); return p; };
  const lamp = (c, l) => [['c', c, 0, 0.9, 0, 0.1, 1.8, 0.1], ['s', l, 0, 1.92, 0, 0.36], ['c', c, 0, 0.08, 0, 0.36, 0.16, 0.36]];
  const crystal = (a, b) => [['k', a, 0, 0.7, 0, 0.6, 1.5, 0.6], ['k', b, 0.34, 0.4, 0.1, 0.4, 0.9, 0.4, 0, 0, -0.4], ['k', b, -0.3, 0.36, 0, 0.36, 0.8, 0.36, 0, 0, 0.4]];
  const gear = (c, c2) => { const p = [['c', c, 0, 0.9, 0, 1.3, 0.3, 1.3, Math.PI / 2], ['c', c2, 0, 0.9, 0, 0.5, 0.36, 0.5, Math.PI / 2]]; for (let i = 0; i < 8; i++) p.push(['b', c, Math.cos(i * 0.785) * 0.72, 0.9 + Math.sin(i * 0.785) * 0.72, 0, 0.26, 0.26, 0.28, 0, 0, i * 0.785]); return p; };
  const flask = (c, h = 1) => [['s', '?dff8ff', 0, 0.62 * h, 0, 1.3, 1.24, 1.3], ['s', c, 0, 0.5 * h, 0, 1.14, 0.9, 1.14], ['c', '?dff8ff', 0, 1.5 * h, 0, 0.4, 0.8, 0.4], ['t', '#ffffff', 0, 1.9 * h, 0, 0.46, 0.46, 0.8, Math.PI / 2], ['s', c, 0.1, 2.2 * h, 0, 0.18], ['s', c, -0.08, 2.5 * h, 0.05, 0.12]];
  const lolly = (a, b) => [['c', '#ffffff', 0, 0.9, 0, 0.12, 1.8, 0.12], ['c', a, 0, 2.2, 0, 1.3, 0.26, 1.3, Math.PI / 2], ['t', b, 0, 2.2, 0.08, 0.8, 0.8, 1.2], ['t', b, 0, 2.2, -0.08, 0.8, 0.8, 1.2], ['s', b, 0, 2.2, 0, 0.3, 0.3, 0.34]];
  const cane = () => { const p = []; for (let i = 0; i < 6; i++) p.push(['c', i % 2 ? '#ffffff' : '#f0344e', 0, 0.16 + i * 0.32, 0, 0.24, 0.33, 0.24]); for (let i = 0; i < 6; i++) { const a = i * 0.55; p.push(['s', i % 2 ? '#ffffff' : '#f0344e', 0.36 - Math.cos(a) * 0.36, 2 + Math.sin(a) * 0.36, 0, 0.27]); } return p; };
  const mast = () => [['c', '#8a5a34', 0, 1.8, 0, 0.18, 3.6, 0.18], ['c', '#8a5a34', 0, 2.8, 0, 0.1, 2, 0.1, 0, 0, 1.57], ['b', '#fff6dd', 0, 2.05, 0.06, 1.7, 1.3, 0.08], ['b', '#22242c', 0, 2.1, 0.1, 0.5, 0.4, 0.06], ['k', '#e43544', 0.25, 3.55, 0, 0.24, 0.5, 0.05, 0, 0, -1.57]];
  const crane = () => [['b', '#ffbf2c', 0, 2.2, 0, 0.36, 4.4, 0.36], ['b', '#ffbf2c', 0.9, 4.4, 0, 3.4, 0.28, 0.28], ['b', '#59647a', -0.8, 4.2, 0, 0.5, 0.5, 0.5], ['b', '#ff7a2e', 0.1, 4, 0.2, 0.6, 0.6, 0.5], ['c', '#30364f', 2.2, 3.5, 0, 0.04, 1.7, 0.04], ['b', '#b5543a', 2.2, 2.5, 0, 0.8, 0.4, 0.5]];
  const tower = c => [['c', c, 0, 1.7, 0, 1.6, 3.4, 1.6], ['c', '#8c86a0', 0, 3.5, 0, 1.9, 0.36, 1.9], ['k', '#c23c5c', 0, 4.4, 0, 1.9, 1.6, 1.9], ['b', '#4b3a5c', 0, 2.3, 0.78, 0.3, 0.6, 0.1], ['k', '#ffd23c', 0.24, 5.4, 0, 0.2, 0.5, 0.05, 0, 0, -1.57], ['c', '#6b4527', 0, 5.3, 0, 0.05, 0.6, 0.05]];
  const cloud = (a = '#ffffff', b = '#e8e6ff') => [['s', a, 0, 0.4, 0, 1.5, 1.1, 1.2], ['s', b, 0.75, 0.3, 0.1, 1, 0.8, 0.9], ['s', b, -0.75, 0.3, -0.1, 1, 0.8, 0.9]];
  const fir = () => [['c', '#6b4527', 0, 0.3, 0, 0.26, 0.6, 0.26], ...[0, 1, 2].flatMap(i => [['k', '#2f7f78', 0, 0.95 + i * 0.6, 0, 1.6 - i * 0.4, 1, 1.6 - i * 0.4], ['k', '#ffffff', 0, 1.2 + i * 0.6, 0, 1.12 - i * 0.3, 0.6, 1.12 - i * 0.3]])];
  const coral = c => [['c', c, 0, 0.5, 0, 0.26, 1, 0.26], ['c', c, 0.28, 0.9, 0, 0.2, 0.8, 0.2, 0, 0, -0.6], ['c', c, -0.26, 1, 0.06, 0.2, 0.9, 0.2, 0, 0, 0.5], ['s', c, 0.52, 1.25, 0, 0.28], ['s', c, -0.48, 1.42, 0.06, 0.28], ['s', c, 0, 1.05, 0, 0.3]];
  const weed = () => [0, 1, 2].flatMap(k => [0, 1, 2, 3, 4].map(i => ['s', i % 2 ? '#2fb27a' : '#1f8f66', (k - 1) * 0.3 + Math.sin(i * 1.3 + k) * 0.1, 0.2 + i * 0.36, (k % 2) * 0.16, 0.2, 0.46, 0.1]));
  const barrel = c => [['c', c, 0, 0.5, 0, 0.8, 1, 0.8], ['c', '~#59647a', 0, 0.26, 0, 0.84, 0.1, 0.84], ['c', '~#59647a', 0, 0.74, 0, 0.84, 0.1, 0.84]];
  const crate = c => [['b', c, 0, 0.45, 0, 0.9, 0.9, 0.9], ['b', '#7a4a2a', 0, 0.45, 0.45, 0.92, 0.14, 0.06, 0, 0, 0.78], ['b', '#7a4a2a', 0, 0.84, 0, 0.96, 0.12, 0.96], ['b', '#7a4a2a', 0, 0.08, 0, 0.96, 0.12, 0.96]];
  const cone = () => [['b', '#30364f', 0, 0.05, 0, 0.6, 0.1, 0.6], ['k', '#ff6a2a', 0, 0.45, 0, 0.44, 0.8, 0.44], ['c', '#ffffff', 0, 0.42, 0, 0.27, 0.12, 0.27]];
  const far = {
    hill: c => [['s', c, 0, 0, 0, 14, 9, 9]], peak: (c, s) => [['k', c, 0, 4, 0, 12, 11, 10], ['k', s, 0, 7.7, 0, 4, 3.7, 3.4], ['k', c, 6, 2.5, 1, 8, 7, 7]],
    vulcano: () => [['k', '#8a5a5c', 0, 4.4, 0, 16, 12, 14], ['s', '#6b4048', 0, 9, 0, 3.6, 1.6, 3.2], ['s', '!ff7a2a', 0, 9.6, 0, 2.4, 0.9, 2.2], ['c', '!ff7a2a', 1.6, 7.6, 1.8, 0.7, 4, 0.5, 0.5, 0, 0.5]],
    skyline: (c, w) => [0, 1, 2, 3].flatMap(i => { const h = 7 + (i * 37 % 5) * 1.6, p = [['b', c, i * 3.4 - 5, h / 2 - 2, (i % 2) * 2, 2.8, h, 2.6]]; for (let y = 1; y < h - 3; y += 1.3) for (const x of [-0.7, 0, 0.7]) if ((i * 7 + y * 3 + x * 11 | 0) % 3) p.push(['b', w, i * 3.4 - 5 + x, y, (i % 2) * 2 + 1.32, 0.4, 0.6, 0.05]); return p; }),
    planet: (c, r) => [['s', c, 0, 9, 0, 9], ['t', r, 0, 9, 0, 15, 15, 5, 1.3, 0.3]], castle: () => [-5, 0, 5].flatMap(x => tower('#9088b4').map(p => { const q = p.slice(); q[2] = (q[2] || 0) * 2.2 + x; q[3] *= 2.2; q[4] = (q[4] || 0) * 2.2; q[5] *= 2.2; q[6] = (q[6] ?? p[5]) * 2.2; q[7] = (q[7] ?? p[5]) * 2.2; return q; })), cloud: () => cloud().map(p => { const q = p.slice(); for (let i = 2; i < 8; i++) q[i] *= 5; return q; }),
  };
  const SCENE = [
    { edge: bush('#4fae3a', '#6fcb4c', '#ffd23c'), far: [far.vulcano(), far.hill('#4f9f63')], big: [palm('#8a5a34', '#58c04a'), tree('#4fae3a', '#7bd04f')], small: [rock('#a5978a', '#8c7f74'), bush('#3e9a42', '#69c24a', '#ff6f91')] },
    { edge: [['b', '#cfd2da', 0, 0.12, 0, 0.8, 0.24, 0.26], ['b', '#e8463c', 0, 0.13, 0, 0.24, 0.25, 0.27]], far: [far.skyline('#8c4e6a', '!ffcf70')], big: [house('#d8765a', '#7a3a44', '#ffe9a0'), house('#e8b56a', '#8a4a3c', '#ffe9a0', 3.4), tree('#7ab648', '#9ccf5a')], small: [[['c', '#e8302c', 0, 0.35, 0, 0.34, 0.7, 0.34], ['h', '#e8302c', 0, 0.7, 0, 0.4, 0.4, 0.4], ['c', '#ffd23c', 0, 0.45, 0, 0.16, 0.56, 0.16, Math.PI / 2]], lamp('#3a4058', '!ffe9a0')] },
    { edge: [['s', '#9a96ba', 0, 0.1, 0, 0.5, 0.34, 0.4], ['s', '!8a6bff', 0.24, 0.14, 0, 0.13]], far: [far.planet('#e58a5a', '#ffd9a0'), far.planet('#5a7ae5', '#a0c4ff'), far.peak('#4a3a80', '#7a68b8')], big: [[['c', '#d5d8ec', 0, 0.7, 0, 0.14, 1.4, 0.14], ['h', '#ffffff', 0.1, 1.6, 0, 1.4, 0.8, 1.4, 0, 0, 2.4], ['s', '!ff5a5a', 0.5, 2, 0, 0.16]], crystal('#7a5cf0', '#b49bff')], small: [rock('#8d8aa6', '#74718e'), crystal('!46d8ff', '#7a5cf0')] },
    { edge: [['s', '#ffffff', 0, 0.1, 0, 0.7, 0.36, 0.5], ['s', '#e3f4ff', 0.28, 0.08, 0, 0.4, 0.26, 0.4]], far: [far.peak('#7fb2dc', '#ffffff')], big: [fir(), [['h', '#f2fbff', 0, 0, 0, 2.6, 2.8, 2.6], ['b', '#b8dff5', 0, 0.4, 1.25, 0.9, 0.9, 0.6], ['b', '#3a6a94', 0, 0.36, 1.54, 0.5, 0.6, 0.06]]], small: [crystal('#a8e6ff', '#e4faff'), [['s', '#ffffff', 0, 0.4, 0, 0.9], ['s', '#ffffff', 0, 1.05, 0, 0.62], ['k', '#ff9234', 0, 1.05, 0.4, 0.12, 0.36, 0.12, 1.57], ['c', '#30364f', 0, 1.44, 0, 0.5, 0.3, 0.5], ['s', '#20182c', 0.12, 1.16, 0.28, 0.08], ['s', '#20182c', -0.12, 1.16, 0.28, 0.08]]] },
    { edge: [['s', '#ff8f7a', 0, 0.12, 0, 0.36, 0.4, 0.36], ['s', '#ffd1a0', 0.24, 0.08, 0.05, 0.3, 0.24, 0.3]], far: [far.hill('#1c7a9c'), far.peak('#17678e', '#2b8fb0')], big: [coral('#ff5f86').map(p => p.map((v, i) => i > 1 && i < 8 ? v * 1.6 : v)), weed().map(p => p.map((v, i) => i > 1 && i < 8 ? v * 1.6 : v))], small: [coral('#ffb03c'), coral('#b86bff'), rock('#3f8296', '#2f6c82')] },
    { edge: [['b', '#ffb52e', 0, 0.12, 0, 0.6, 0.24, 0.24], ['b', '#22303f', 0, 0.13, 0, 0.2, 0.25, 0.25]], far: [far.skyline('#26435e', '!59f0ff')], big: [gear('#7f93ab', '#ffb52e'), [['c', '#5e7d98', 0, 1.3, 0, 1.3, 2.6, 1.3], ['h', '#7f9cb5', 0, 2.6, 0, 1.3, 0.9, 1.3], ['c', '!59f0ff', 0, 1.8, 0, 1.34, 0.14, 1.34], ['c', '#ffb52e', 0, 0.7, 0, 1.34, 0.14, 1.34]]], small: [barrel('#e2603a'), lamp('#4a5f78', '!59f0ff')] },
    { edge: [['b', '#a9a0b8', 0, 0.16, 0, 0.7, 0.32, 0.3], ['b', '#c0b8ce', 0, 0.36, 0, 0.3, 0.16, 0.3]], far: [far.castle(), far.hill('#6a7a86')], big: [tower('#b3aac6'), tree('#4e9a56', '#78bd58')], small: [barrel('#a4693a'), [['c', '#6b4527', 0, 1, 0, 0.1, 2, 0.1], ['b', '#8e3fb8', 0.36, 1.5, 0, 0.7, 0.8, 0.05], ['s', '#ffd23c', 0.36, 1.5, 0.03, 0.3, 0.3, 0.05]]] },
    { edge: [['c', '#ffffff', 0, 0.16, 0, 0.26, 0.32, 0.26], ['s', '!5affc8', 0, 0.36, 0, 0.24]], far: [far.hill('#2f7f92'), far.skyline('#23566c', '!7dffd8')], big: [flask('#ff5fa2'), flask('#5ad8ff', 1.2)], small: [flask('#8de04a', 0.6).map(p => p.map((v, i) => i === 5 || i === 6 || i === 7 ? v * 0.6 : v)), [['c', '#f4f0e6', 0, 0.35, 0, 0.3, 0.7, 0.3], ['h', '#ff5b5b', 0, 0.6, 0, 1.1, 0.8, 1.1], ['s', '#ffffff', 0.2, 0.9, 0.2, 0.2], ['s', '#ffffff', -0.25, 0.86, 0.15, 0.16]]] },
    { edge: [['b', '#dfe3ea', 0, 0.12, 0, 0.8, 0.24, 0.26], ['b', '#2f7df0', 0, 0.13, 0, 0.26, 0.25, 0.27]], far: [far.skyline('#2b2f68', '!ffe07a')], big: [house('#5661a8', '#2c3070', '#ffe07a', 3.4), house('#7a5a9c', '#3a2c5c', '#ffe07a')], small: [cone(), lamp('#22284a', '!ffe9a0')] },
    { edge: [['c', '#a4693a', 0, 0.2, 0, 0.2, 0.44, 0.2], ['c', '#d8b06a', 0.4, 0.3, 0, 0.07, 0.8, 0.07, 0, 0, 1.57]], far: [far.hill('#3f9d78'), far.peak('#2c8a94', '#58b6a0')], big: [palm('#a4693a', '#4bbf5a'), mast()], small: [barrel('#a4693a'), [['b', '#b5622f', 0, 0.3, 0, 1, 0.56, 0.7], ['c', '#c9793a', 0, 0.56, 0, 0.7, 1, 0.7, 0, 0, 1.57], ['b', '~#ffd23c', 0, 0.5, 0.36, 0.24, 0.3, 0.1], ['s', '~#ffd23c', 0.2, 0.86, 0.1, 0.2]]] },
    { edge: [['b', '#ffce46', 0, 0.16, 0, 0.8, 0.2, 0.14], ['b', '#30364f', 0, 0.17, 0, 0.24, 0.21, 0.15], ['b', '#59647a', 0.34, 0.08, 0, 0.1, 0.2, 0.3]], far: [far.skyline('#a06a62', '#ffd9a0')], big: [crane(), [['b', '#3f7fc4', 0, 0.6, 0, 2.4, 1.2, 1.1], ['b', '#e2603a', 0.2, 1.75, 0, 2.4, 1.1, 1.1]]], small: [cone(), [['t', '#b9b4ac', 0, 0.5, 0, 1, 1, 4, 0, 0, 0]], crate('#c78a4a')] },
    { edge: bush('#2f9a50', '#52be58', '#ff7ab0'), far: [far.hill('#2f8a68'), far.hill('#257a5c')], big: [[['c', '#7a4a2a', 0, 1.8, 0, 0.7, 3.6, 0.7], ['s', '#2f9a50', 0, 3.8, 0, 3.2, 1.6, 3.2], ['s', '#52be58', 0.7, 4.3, 0.4, 2, 1.1, 2], ['c', '#6bbf4a', 1, 2.7, 0.5, 0.07, 2.4, 0.07], ['c', '#6bbf4a', -0.9, 2.9, 0.7, 0.07, 2, 0.07]], palm('#8a5a34', '#3fb050')], small: [bush('#2f9a50', '#52be58', '#ffd23c'), [['c', '#3a9a4a', 0, 0.5, 0, 0.08, 1, 0.08], ...[0, 1, 2, 3, 4].map(i => ['s', '#ff5f86', Math.cos(i * 1.26) * 0.26, 1.05, Math.sin(i * 1.26) * 0.26, 0.36, 0.16, 0.36]), ['s', '#ffd23c', 0, 1.1, 0, 0.24]]] },
    { edge: [['c', '#8a5a34', 0, 0.18, 0, 0.14, 0.36, 0.14], ['b', '#d8b06a', 0, 0.3, 0, 0.9, 0.08, 0.08]], far: [far.hill('#8a5a68'), far.peak('#7a4a64', '#c98a7a')], big: [house('#c9653f', '#5c3448', '#ffe9a0'), tree('#d8893a', '#f0b14a')], small: [[['c', '#3a4058', 0, 1, 0, 0.12, 2, 0.12], ['b', '#22243a', 0, 2, 0, 0.4, 0.9, 0.24], ['s', '!ff4646', 0, 2.22, 0.12, 0.24], ['s', '!52e07a', 0, 1.82, 0.12, 0.24]], crate('#c78a4a')] },
    { edge: [['s', '#ff7fb6', 0, 0.14, 0, 0.42, 0.42, 0.4], ['s', '#8de0ff', 0.36, 0.1, 0, 0.3]], far: [far.hill('#e890bc'), far.hill('#b98ae0'), far.peak('#9a5a3c', '#fff6ee')], big: [lolly('#ff5f9a', '#ffffff'), cane(), lolly('#7a8cff', '#ffe14a')], small: [[['k', '#e2a052', 0, 0.3, 0, 0.9, 0.7, 0.9, Math.PI], ['s', '#ffd1e6', 0, 0.75, 0, 1, 0.6, 1], ['s', '#ffe8f3', 0, 1.05, 0, 0.7, 0.5, 0.7], ['s', '#ff3b5e', 0, 1.36, 0, 0.26]], [['h', '#8de04a', 0, 0, 0, 0.9, 1.2, 0.9], ['h', '#ffb02e', 0.8, 0, 0.2, 0.7, 0.9, 0.7]]] },
    { edge: [['s', '#ffffff', 0, 0.1, 0, 0.7, 0.44, 0.5], ['s', '#ffe3f2', 0.32, 0.1, 0, 0.4, 0.3, 0.4]], far: [far.cloud()], big: [[['c', '#fff4dc', 0, 1.3, 0, 0.6, 2.6, 0.6], ['b', '#ffffff', 0, 2.7, 0, 1, 0.24, 1], ['b', '#ffffff', 0, 0.1, 0, 1, 0.24, 1], ['s', '!ffe07a', 0, 3.1, 0, 0.5]], tree('#ffb7dc', '#ffd6ec')], small: [cloud('#ffffff', '#ffe3f2'), cloud()] },
  ];
  return { mk, geo, mat, joint, eyes, noah, animNoah, walker, spiky, flyer, foe, urchin, jelly, jumper, fire, vehicle, boss, waggon, SCENE };
}
