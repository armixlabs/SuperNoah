'use strict';
/* =========================================================
   Super Noah – 3D-Modus, Teil 1: Räumliche Spielregeln
   ---------------------------------------------------------
   Der 3D-Modus benutzt dieselben Level, dieselbe Sprungphysik,
   Aufträge und Finales wie der 2D-Modus. Hier kommt die Tiefe
   dazu: Jede Figur hat neben x und y ein z (in Kacheln, 0 ist
   die Wegmitte, + zeigt zur Kamera). Der Weg ist für die Logik
   gerade; erst beim Zeichnen wird er in Kurven gelegt (d3-view.js).
   Diese Datei braucht kein WebGL und läuft auch in den Tests.
   ========================================================= */

const D3 = {
  want: false,        // Schalter auf der Karte
  on: false,          // aktuelles Level läuft in 3D
  z: null,            // Tiefe des Körpers, der gerade bewegt wird
  boxZ: null, boxR: 0.45, // Tiefe für Trefferflächen ohne eigenes z
  yaw: 0.5,           // Blickwinkel der Kamera zur Laufrichtung
  spans: null, seed: 0, run: 0, boss: null, landed: 0,
};
const Input3 = { up: false, down: false, dashP: false, sx: 0, sy: 0 };

/* ---------------- Form des Weges ---------------- */
// Halbe Wegbreite an der Stelle x (Kacheln)
function d3Half(x) {
  const s = D3.seed;
  let h = 3.5 + 0.75 * Math.sin(x / 9 + s) + 0.35 * Math.sin(x / 3.7 + s * 2);
  if (G.lvl.phys.swim || G.lvl.def.flight) h += 0.7;
  if (D3.arena) {
    const [a, b] = D3.arena, k = clamp(Math.min(x - a + 3, b + 8 - x) / 4, 0, 1);
    h += (5.6 - h) * k;
  }
  return h;
}
// Alles, was in der Luft hängt, liegt auf einer sanften Linie. So bleiben Sprungfolgen erreichbar.
const d3Air = x => 1.35 * Math.sin(x / 9.5 + D3.seed * 3);
const d3Rand = n => { const v = Math.sin(n * 91.7 + D3.seed * 53.3) * 43758.5453; return v - Math.floor(v); };

/* ---------------- Level aufbereiten ---------------- */
const d3Key = (x, y) => y * 1000 + x;
function d3Setup() {
  const lvl = G.lvl, g = lvl.grid, w = lvl.w, h = lvl.h, def = lvl.def;
  D3.seed = (G.levelIndex * 0.77 + 0.4) % 6.28;
  D3.boss = G.boss; D3.arena = G.boss ? [G.boss.ax1 / T, G.boss.ax2 / T] : null;
  D3.spans = new Map(); D3.glass = []; D3.pillars = new Map(); D3.z = D3.boxZ = null;
  const swim = lvl.phys.swim || def.flight;
  const span = (x, y, a, b) => D3.spans.set(d3Key(x, y), [a, b]);

  // Decken: Im 3D-Modus schaut die Kamera von oben, deshalb fallen sie weg.
  // Unter Wasser und beim Fliegen werden daraus Säulen am hinteren Rand (vorne würden sie die
  // Sicht verdecken), im Labor bleiben die Glastunnel.
  const potions = lvl.ents.filter(e => e.type === 'potion').map(e => e.x);
  const column = (x) => { let n = 0; while (n < h && g[n][x] === 'G') n++; return n; };
  for (let x = 0; x < w; x++) {
    const n = column(x);
    if (!n || n >= 12) continue;
    if (potions.some(p => x >= p + 3 && x <= p + 7)) { D3.glass.push(x); continue; }
    if (swim) {
      let a = x; while (column(a - 1) === n) a--;
      for (let y = 0; y < n; y++) span(x, y, -9, d3Rand(a) < 0.5 ? 0.6 : -0.4);
      D3.pillars.set(x, a);
    } else for (let y = 0; y < n; y++) g[y][x] = '.';
  }
  // Schmale Säulen vom Boden lassen beim Schwimmen und Fliegen eine Seite frei
  if (swim) {
    const top = x => { let y = h; while (y > 0 && x >= 0 && x < w && g[y - 1][x] === 'G') y--; return y; };
    for (let x = 0; x < w; x++) {
      const t = top(x); if (t > 9 || t === 0) continue;
      let a = x, b = x; while (top(a - 1) === t) a--; while (top(b + 1) === t) b++;
      if (b - a > 4) continue;
      const edge = d3Rand(D3.pillars.get(x) ?? a) < 0.5 ? 0.6 : -0.4;
      for (let y = t; y < 12; y++) span(x, y, -9, edge);
    }
  }
  // Schwebende Reihen (Kisten, Steine, Plattformen) bekommen eine feste Tiefe
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = g[y][x];
    const kind = c === 'P' ? 'P' : 'QBU'.includes(c) ? 'Q' : c === 'G' && d3Floating(x, y) ? 'F' : '';
    if (!kind || D3.spans.has(d3Key(x, y))) continue;
    let b = x;
    const same = i => { const d = g[y][i]; return kind === 'P' ? d === 'P' : kind === 'F' ? d === 'G' && d3Floating(i, y) : 'QBU'.includes(d); };
    while (b + 1 < w && same(b + 1)) b++;
    const mid = d3Air((x + b + 1) / 2);
    let r = kind === 'P' ? 1.7 : kind === 'F' ? 1.5 : 0.6;
    if (kind === 'Q' && b - x > 8) r = 2.4;                       // Schiffsdeck in 5-2
    const wall = kind === 'Q' && g[y][x] === 'B' && (g[y + 1]?.[x] === 'B' || g[y - 1]?.[x] === 'B');
    if (!wall) for (let i = x; i <= b; i++) span(i, y, mid - r, mid + r);
    x = b;
  }
  d3Entities();
  D3.run = lvl.phys.run; D3.scale = 1;
}
// Schrägläufe teilen das Tempo auf Laufrichtung und Tiefe auf
const _d3Skill = skillPhysics;
skillPhysics = function (ph, p, dt) {
  const out = _d3Skill(ph, p, dt);
  if (!D3.on) return out;
  D3.run = out.run;
  return D3.scale === 1 ? out : { ...out, run: out.run * D3.scale };
};
function d3Floating(x, y) {
  const g = G.lvl.grid; let b = y;
  while (b < G.lvl.h && g[b][x] === 'G') b++;
  if (b >= G.lvl.h - 1) return false;
  let a = y; while (a >= 0 && g[a][x] === 'G') a--;
  return a >= 0;
}
// Mittlere Tiefe der Plattform unter einem Punkt, sonst null (= fester Boden)
function d3Support(tx, ty) {
  for (let y = Math.max(0, ty); y < Math.min(G.lvl.h, ty + 4); y++) {
    const c = G.lvl.grid[y][tx]; if (!c || c === '.' || c === 'L') continue;
    const s = D3.spans.get(d3Key(tx, y));
    return s && s[1] < 8 && s[0] > -8 ? (s[0] + s[1]) / 2 : null;
  }
  return null;
}
function d3Place(e) {
  const tx = Math.floor((e.x + e.w / 2) / T), ty = Math.floor((e.y + e.h - 4) / T), lim = d3Half(tx) - 0.7;
  const sup = d3Support(tx, ty), r = d3Rand(tx + ty * 7);
  const side = () => clamp((r < 0.5 ? -1 : 1) * (1 + d3Rand(tx + 3) * 1.4), -lim, lim);
  switch (e.type) {
    case 'coin': e.zr = 0.6; e.z = sup ?? (ty >= 9 && !G.lvl.def.flight ? lim * 0.5 * Math.sin(tx * 0.32 + D3.seed) : d3Air(tx)); break;
    case 'star': e.zr = 0.85; e.z = sup ?? (ty >= 10 ? side() : d3Air(tx)); break;
    case 'task': case 'potion': e.zr = 0.95; e.z = sup ?? d3Air(tx); break;
    case 'secret': e.zr = 0.8; e.z = sup ?? d3Air(tx); break;
    case 'item': e.zr = 0.8; e.z = sup ?? d3Air(tx); break;
    case 'spring': case 'ladder': e.zr = 0.8; e.z = sup ?? d3Air(tx); break;
    case 'mplat': e.zr = 1.7; e.z = d3Air((e.x0 + e.dx / 2 + e.w / 2) / T); break;
    case 'boss': e.z = 0; e.zr = Math.min(1.5, e.w / 2 / T); break;
    case 'meteor': e.z = clamp(G.player.z + rand(-1.6, 1.6), -lim, lim); e.zr = 0.45; break;
    case 'check': case 'goal': case 'sign': case 'laser': case 'wind': case 'meteors': break; // über die ganze Breite
    case 'waggon': e.z = 0; e.zr = 1.1; break;
    case 'foe': e.z = e.kind === 'cloud' ? d3Air(tx) : sup ?? side(); e.zr = e.kind === 'cloud' ? 1.4 : 0.55; e.vz = 0; break;
    case 'walker': case 'spiky': e.z = sup ?? side(); e.vz = 0; break;
    default: e.z = sup ?? side();
  }
  if (e.z != null) { e.zr ??= 0.45; e.z0 = e.z; }
  e.d3 = true;
}
function d3Entities() {
  const extra = [];
  for (const e of G.ents) {
    d3Place(e);
    const tx = Math.floor((e.x + e.w / 2) / T);
    // Der Weg ist breiter als in 2D: Gegner kommen deshalb öfter zu zweit
    if (e.type === 'jumper') { e.z = -1.3; extra.push({ ...e, z: 1.4, z0: 1.4, timer: e.timer + 1.1 }); }
    if (e.type === 'walker' && d3Support(tx, 11) == null && e.y > 420 && d3Rand(tx) < 0.55) {
      const z = clamp(-e.z, -2.2, 2.2); extra.push({ ...e, x: e.x + T, z, z0: z });
    }
    if (e.type === 'urchin') { const z = e.z > 0 ? e.z - 2.1 : e.z + 2.1; extra.push({ ...e, z, z0: z }); }
    if (e.type === 'fire' && e.y > 420) { const z = clamp(-e.z, -2, 2); extra.push({ ...e, z, z0: z }); }
  }
  // Münzkreise auf freien Flächen
  const g = G.lvl.grid;
  if (!G.lvl.phys.swim && !G.lvl.def.flight) for (let x = 26; x < G.lvl.w - 24; x++) {
    let ok = true;
    for (let i = -3; i <= 3 && ok; i++) ok = g[12][x + i] === 'G' && g[11][x + i] === '.' && !'QBPU'.includes(g[8][x + i]);
    ok = ok && !G.ents.some(e => e.type !== 'meteors' && Math.abs((e.x + e.w / 2) / T - x) < 3.2) && !(D3.arena && x > D3.arena[0] - 2);
    if (!ok) continue;
    for (let k = 0; k < 6; k++) {
      const e = spawn({ type: 'coin', x, y: 11 }), a = k / 6 * Math.PI * 2;
      d3Place(e); e.x += Math.cos(a) * 1.4 * T; e.z = clamp(Math.sin(a) * 1.4, -d3Half(x) + 0.6, d3Half(x) - 0.6); extra.push(e);
    }
    x += 28;
  }
  G.ents.push(...extra);
}

/* ---------------- Kollision mit Tiefe ---------------- */
function d3Depth(a, b) {
  const za = a.z ?? D3.boxZ, zb = b.z ?? D3.boxZ;
  if (za == null || zb == null || (a.z == null && b.z == null)) return true;
  // Fahnen, Schilder und Ziele gelten über die ganze Wegbreite
  if ((a.d3 && a.z == null) || (b.d3 && b.z == null)) return true;
  return Math.abs(za - zb) < (a.z == null ? D3.boxR : a.zr ?? 0.45) + (b.z == null ? D3.boxR : b.zr ?? 0.45);
}
const _d3Tile = tileAt;
tileAt = function (tx, ty) {
  const c = _d3Tile(tx, ty);
  if (!D3.on || D3.z == null || c === '.') return c;
  const s = D3.spans.get(d3Key(tx, ty));
  return s && (D3.z + 0.24 < s[0] || D3.z - 0.24 > s[1]) ? '.' : c;
};
function d3Blocked(b, z) {
  const keep = D3.z; D3.z = z;
  let hit = false;
  for (let ty = Math.floor((b.y + 2) / T); ty <= Math.floor((b.y + b.h - 3) / T) && !hit; ty++)
    for (let tx = Math.floor(b.x / T); tx <= Math.floor((b.x + b.w - 0.01) / T); tx++) if (isSolidChar(tileAt(tx, ty))) { hit = true; break; }
  D3.z = keep; return hit;
}
// Höhe des Bodens unter einem Punkt (Kacheln, y nach oben) – für Schatten und Kamera
function d3GroundY(x, y, z) {
  const tx = Math.floor(x / T); const keep = D3.z; D3.z = z;
  let res = null;
  for (let ty = Math.max(0, Math.floor(y / T)); ty < G.lvl.h; ty++) {
    const c = tileAt(tx, ty); if (isSolidChar(c) || c === 'P') { res = G.lvl.h - ty; break; }
  }
  for (const e of G.ents) if (e.type === 'mplat' && x > e.x && x < e.x + e.w && Math.abs(z - e.z) < 1.8 && e.y >= y - 4) res = Math.max(res ?? -99, G.lvl.h - e.y / T);
  D3.z = keep; return res;
}

/* ---------------- Steuerung ---------------- */
function d3Dir() {
  let ix = (Input.right ? 1 : 0) - (Input.left ? 1 : 0), iy = (Input3.up ? 1 : 0) - (Input3.down ? 1 : 0);
  if (Math.hypot(Input3.sx, Input3.sy) > 0.25) { ix = Input3.sx; iy = Input3.sy; }
  const n = Math.hypot(ix, iy); if (n < 0.2) return [0, 0];
  if (n > 1) { ix /= n; iy /= n; }
  // Nur links/rechts gedrückt: dem Weg folgen, damit Kinder nicht am Rand entlangschrammen
  if (Math.abs(iy) < 0.38 * Math.abs(ix)) return [Math.sign(ix) * Math.min(1, n), 0];
  const c = Math.cos(D3.yaw), s = Math.sin(D3.yaw);
  return [ix * c + iy * s, ix * s - iy * c];
}

const _d3Player = updatePlayer;
updatePlayer = function (dt) {
  if (!D3.on) return _d3Player(dt);
  const p = G.player, ph = G.lvl.phys;
  if (p.z == null) { p.z = 0; p.vz = 0; p.ang = 0; }
  p.zr = 0.3; p.dashT = (p.dashT || 0) - dt; p.dashCD = (p.dashCD || 0) - dt;
  const [mx, mz] = d3Dir(), keepL = Input.left, keepR = Input.right;
  Input.right = mx > 0.12; Input.left = mx < -0.12;
  D3.scale = Math.max(0.35, Math.min(1, Math.abs(mx) || 1));
  D3.z = D3.boxZ = p.z; D3.boxR = 1;
  // Plattformen, die in der Tiefe daneben liegen, zählen nicht als Boden
  const off = [];
  for (const e of G.ents) if ((e.type === 'mplat' || e.carry) && e.z != null && Math.abs(e.z - p.z) > e.zr + 0.25) { off.push([e, e.type, e.carry]); e.type = 'daneben'; e.carry = false; }
  const nDrops = G.drops.length, wasAir = !p.onGround;
  _d3Player(dt);
  for (const [e, type, carry] of off) { e.type = type; e.carry = carry; }
  Input.left = keepL; Input.right = keepR; D3.scale = 1;
  if (G.mode !== 'play') { D3.z = D3.boxZ = null; return; }

  // Bewegung in die Tiefe
  const goal = mz * D3.run / T * 0.9, acc = (goal ? (p.onGround ? ph.accel : ph.airAccel) : p.onGround ? ph.friction : ph.friction * 0.35) / T * dt;
  p.vz += clamp(goal - p.vz, -acc, acc);
  // Kurzer Flitzer (Dash)
  const canDash = Input3.dashP || (Input.sprayP && p.power !== 'hose' && !G.held && !G.lvl.def.ride);
  if (canDash && p.dashCD <= 0 && !p.dashAir) {
    p.dashT = 0.2; p.dashCD = 0.6; p.dashAir = !p.onGround; Sfx.play('swish'); p.inv = Math.max(p.inv, 0.28); p.dashInv = G.t + 0.3;
    if (mx || mz) p.ang = Math.atan2(mz, mx);
  }
  Input3.dashP = false;
  if (p.onGround) p.dashAir = false;
  let vz = p.vz;
  if (p.dashT > 0) {
    const vx = p.vx, vy = p.vy, g = p.onGround;
    p.vx = Math.cos(p.ang) * 420; p.vy = 0; moveBody(p, dt); p.vx = vx; p.vy = Math.min(vy, 60); p.onGround = g;
    vz += Math.sin(p.ang) * 9;
    for (const e of G.ents) if (e.enemy && e.stompable && !e.dead && !e.squash && overlap(p, e, -8)) killEnemy(e, 'dash');
  }
  const lim = d3Half((p.x + p.w / 2) / T) - 0.35;
  const nz = clamp(p.z + vz * dt, -lim, lim);
  if (Math.abs(nz) >= lim) p.vz = 0;
  if (!d3Blocked(p, nz) || d3Blocked(p, p.z)) p.z = nz; else p.vz = 0;

  // Blickrichtung
  if (mx || mz) {
    const a = Math.atan2(mz, mx); let d = ((a - p.ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    p.ang += d * Math.min(1, dt * 16);
  }
  p.speed = Math.hypot(p.vx / T, p.vz); p.run += Math.abs(p.vz) * T * dt * 0.045 * (Math.abs(p.vx) < 20 ? 1 : 0.3);
  // Werkzeugstrahl folgt der Blickrichtung
  for (let i = nDrops; i < G.drops.length; i++) {
    const d = G.drops[i], v = Math.abs(d.vx), c = Math.cos(p.ang), s = Math.sin(p.ang);
    d.x = p.x + p.w / 2 + c * 26; d.z = p.z + s * 0.65; d.vx = c * v; d.vz = s * v / T + rand(-0.4, 0.4);
  }
  // Goldene Kisten gehen im 3D-Modus auch auf, wenn man auf ihnen landet
  if (p.onGround && wasAir) {
    const tx = Math.floor((p.x + p.w / 2) / T), ty = Math.floor((p.y + p.h + 2) / T);
    if (tileAt(tx, ty) === 'Q') { bumpTile(tx, ty); p.vy = -380; p.onGround = false; }
  }
  D3.z = D3.boxZ = null;
};

const _d3Swing = swingHits;
swingHits = function (p) {
  if (!D3.on) return _d3Swing(p);
  const f = p.facing; p.facing = 1; _d3Swing(p); p.facing = -1; _d3Swing(p); p.facing = f;
};

/* ---------------- Gegner und Geschosse in der Tiefe ---------------- */
const _d3Entity = updEntity;
updEntity = function (e, dt) {
  if (!D3.on) return _d3Entity(e, dt);
  if (!e.d3) d3Place(e);
  D3.z = e.z ?? null; D3.boxZ = e.type === 'foe' ? e.z : null; D3.boxR = 0.5;
  const shots = G.shots.length;
  _d3Entity(e, dt);
  const p = G.player;
  if (!e.dead && e.z != null && (e.awake || e.type === 'boss')) {
    const lim = d3Half((e.x + e.w / 2) / T) - 0.55;
    if ((e.type === 'walker' || e.type === 'spiky') && !e.squash) {
      const near = Math.abs(p.x - e.x) < 6 * T, sp = e.speed / T;
      const want = near ? clamp((p.z - e.z) * 2, -1, 1) * sp * (e.type === 'walker' ? 0.75 : 0.45) : Math.sin(G.time * 0.7 + e.sx) * sp * 0.5;
      e.vz += (want - e.vz) * Math.min(1, dt * 3);
      const nz = clamp(e.z + e.vz * dt, -lim, lim);
      const tx = Math.floor((e.x + e.w / 2) / T), ty = Math.floor((e.y + e.h + 4) / T);
      D3.z = nz; const c = tileAt(tx, ty);
      if ((isSolidChar(c) || c === 'P') && !d3Blocked(e, nz)) e.z = nz;
    } else if (e.type === 'flyer' || (e.enemy && e.bx != null)) e.z = clamp(e.z0 + Math.cos(e.t * 0.9) * 1.3, -lim, lim);
    else if (e.type === 'boss' && e.kind === 'rail') e.z = 0;
    else if (e.type === 'foe' && (e.kind === 'ghost' ? !e.shy : e.kind === 'crab' && e.state === 'run') && Math.abs(p.x - e.x) < 420) e.z = clamp(e.z + clamp(p.z - e.z, -1, 1) * 1.6 * dt, -lim, lim);
    else if (e.type === 'boss' && e.active && e.state !== 'dead' && e.state !== 'intro') {
      e.z = clamp(e.z + clamp(p.z - e.z, -1, 1) * (e.hurtT > 0 ? 0.4 : 1.5) * dt, -lim + 0.8, lim - 0.8);
    }
  }
  if (e.type === 'coin' && !e.dead && wears('gold') && Math.hypot(p.x - e.x, p.y - e.y) < 150) e.z += clamp(p.z - e.z, -9 * dt, 9 * dt);
  if (e.type === 'boss' && e.kind === 'candy') d3Cake(e);
  for (let i = shots; i < G.shots.length; i++) d3Aim(G.shots[i], e);
  D3.z = D3.boxZ = null;
};
// Die Torte im Finale von König Karamell ist rund und lässt vorne und hinten Platz
function d3Cake(e) {
  const g = G.lvl.grid;
  for (let y = 6; y < 12; y++) for (let x = Math.floor(e.ax1 / T) + 1; x < e.ax2 / T; x++)
    if (g[y][x] === 'G' && !D3.spans.has(d3Key(x, y))) { const r = [1.7, 2.3, 2.9][(y - 6) >> 1]; D3.spans.set(d3Key(x, y), [-r, r]); }
}
function d3Aim(s, from) {
  const p = G.player, t = Math.max(0.7, Math.abs(p.x - s.x) / Math.max(60, Math.abs(s.vx)));
  s.z = from.z ?? 0; s.vz = clamp((p.z - s.z) / t, -3.5, 3.5);
}
const _d3Drops = updDrops, _d3Shots = updShots;
function d3Each(key, run, radius, dt) {
  const list = G[key], keep = [];
  for (const o of list) {
    if (o.z == null || o.kind === 'wave') o.z = G.player.z || 0; // Bodenwellen laufen über die ganze Breite
    if (!o.splat) o.z += (o.vz || 0) * dt;
    const n = G.ents.length;
    G[key] = [o]; D3.z = D3.boxZ = o.z; D3.boxR = radius;
    run(dt); keep.push(...G[key]);
    for (let i = n; i < G.ents.length; i++) Object.assign(G.ents[i], { z: o.z, z0: o.z, zr: 0.6, d3: true });
  }
  D3.z = D3.boxZ = null; G[key] = keep;
}
// Wasser trifft Geschosse, deshalb müssen beide Listen dabei vollständig bleiben
updDrops = dt => D3.on ? d3Each('drops', _d3Drops, 0.35, dt) : _d3Drops(dt);
updShots = dt => D3.on ? d3Each('shots', _d3Shots, 0.3, dt) : _d3Shots(dt);

/* ---------------- Level starten, Hauptschritt ---------------- */
const _d3Start = startLevel;
startLevel = function (idx) {
  D3.on = false; depthTest = null;
  _d3Start(idx);
  if (!D3.want) { if (typeof d3Leave === 'function') d3Leave(); return; }
  D3.on = true; depthTest = d3Depth;
  d3Setup();
  Object.assign(G.player, { z: 0, vz: 0, ang: 0, zr: 0.3 });
  if (typeof d3Enter === 'function') d3Enter();
};
const _d3Update = update;
update = function (dt) {
  if (!D3.on) return _d3Update(dt);
  const p = G.player;
  if (p.z == null) Object.assign(p, { z: 0, vz: 0, ang: 0, zr: 0.3 });
  _d3Update(dt);
  if (!G.lvl) return;
  const q = G.player; if (q.z == null) Object.assign(q, { z: 0, vz: 0, ang: 0, zr: 0.3 });
  if (G.mode === 'goal') { q.z += (0 - q.z) * Math.min(1, dt * 3); q.ang += (0 - q.ang) * Math.min(1, dt * 4); }
  if (G.prize && G.prize.z == null) {
    const x = G.prize.x / T; G.prize.zr = 0.75;
    G.prize.z = G.boss.kind === 'rail' ? 0 : d3Support(Math.floor(x), Math.floor(G.prize.y / T)) ?? (d3Half(x) - 1.8) * Math.sin(G.time * 2.3 + x);
  }
  for (const o of G.parts) if (o.z == null) { o.z = o.kind === 'confetti' ? null : q.z; o.vz = o.z == null ? 0 : rand(-1, 1) * Math.min(3, Math.abs(o.vx) / T); if (o.z == null) o.z = undefined; }
  for (const o of G.parts) if (o.z != null) o.z += (o.vz || 0) * dt;
};
for (const [name, fn] of Object.entries({ burst, floatText, coinPop })) {
  const tagged = function (...a) {
    const n = G.parts.length; fn(...a);
    if (D3.on) for (let i = n; i < G.parts.length; i++) {
      const o = G.parts[i]; o.z = D3.z ?? D3.boxZ ?? G.player.z ?? 0; o.vz = o.kind === 'text' || o.kind === 'coin' ? 0 : rand(-1, 1) * Math.min(3, Math.abs(o.vx) / T);
    }
  };
  if (name === 'burst') burst = tagged; else if (name === 'floatText') floatText = tagged; else coinPop = tagged;
}

// Der Schatzsucher von Forscher-Noah bekommt in 3D eine eigene Anzeige (d3-view.js)
const _d3Finder = drawFinder;
drawFinder = c => { if (!D3.on) _d3Finder(c); };
