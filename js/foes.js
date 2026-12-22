'use strict';
/* =========================================================
   Super Noah – Kostüm-Fähigkeiten, eigene Gegner der Welten 10–15
   und die neu gebauten Finales (T-Rex, Geisterlok, König Karamell)
   ========================================================= */

/* ---------------- Fähigkeiten der Kostüme ---------------- */
// Liefert die Bewegungswerte passend zu Kostüm und Untergrund.
function skillPhysics(ph, p, dt) {
  for (const k of ['slip', 'sticky', 'lavaT']) if (p[k] > 0) p[k] -= dt;
  const moving = Input.right !== Input.left && Math.abs(p.vx) > 100;
  p.sprintT = moving ? p.sprintT + dt : 0;
  let run = ph.run, out = ph;
  if (wears('eis') && ph === PHYSICS.ice)
    out = { ...ph, accel: PHYSICS.normal.accel, friction: PHYSICS.normal.friction };
  if (wears('taucher') && ph.swim && !G.lvl.def.flight) {
    out = { ...ph, jump: ph.jump * 1.1 };
    run *= 1.35;
  }
  if (wears('polizei') && !ph.swim && !G.lvl.def.ride) run *= 1 + 0.3 * clamp(p.sprintT - 0.5, 0, 1);
  if (p.sticky > 0) run *= 0.4;
  return run === out.run ? out : { ...out, run };
}
// Dino-Noah: harte Landung zerbricht die Steine unter den Füßen.
function stompBricks(p, ph) {
  const ty = Math.floor((p.y + p.h + 2) / T);
  let hit = false;
  for (let tx = Math.floor(p.x / T); tx <= Math.floor((p.x + p.w - 0.01) / T); tx++)
    if (tileAt(tx, ty) === 'B') {
      bumpTile(tx, ty);
      hit = true;
    }
  if (hit) {
    p.vy = -ph.jump * 0.35;
    p.onGround = false;
    G.shake = Math.max(G.shake, 0.15);
  }
}
function pullCoin(e, p, dt) {
  const dx = p.x + p.w / 2 - e.x - e.w / 2,
    dy = p.y + p.h / 2 - e.y - e.h / 2,
    d = Math.hypot(dx, dy);
  if (d > 150 || d < 1) return;
  e.x += (dx / d) * Math.min(d, 420 * dt);
  e.y += (dy / d) * Math.min(d, 420 * dt);
}
// Forscher-Noah: ein Pfeil am Bildrand zeigt zum nächsten Schatz.
function drawFinder(c) {
  if (!wears('forscher') || G.mode !== 'play' || G.bannerT > 0) return;
  const p = G.player;
  let best = null;
  for (const e of G.ents)
    if (!e.dead && (e.type === 'star' || e.type === 'secret') && (!best || Math.abs(e.x - p.x) < Math.abs(best.x - p.x)))
      best = e;
  if (!best) return;
  const { dot, text, light } = brushes(c),
    x = best.x + best.w / 2 - G.cam,
    y = clamp(best.y + best.h / 2, 110, 460);
  if (x > 0 && x < VW) {
    light(x, y, 46 + Math.sin(G.t * 5) * 8, '#7dffe0');
    return;
  }
  const side = x < 0 ? 40 : VW - 40;
  dot(side, y, 25, '#0c3b46d9', '#7dffe0', 3);
  if (best.type === 'star') drawCollectIcon(c, G.lvl.theme, side, y, 0.9, G.t);
  else text('?', side, y + 9, 25);
  text(x < 0 ? '◀' : '▶', side + (x < 0 ? -30 : 30), y + 6, 16, '#7dffe0');
}
const hudBeforeFoes = drawHUD;
drawHUD = function (c, g) {
  hudBeforeFoes(c, g);
  drawFinder(c);
};

/* ---------------- Gegner ---------------- */
const FOE_SIZE = { crab: [42, 26], drill: [36, 46], monkey: [34, 38], ghost: [40, 40], gummy: [48, 42], cloud: [112, 26] };
function setupFoe(e, s, place) {
  e.kind = s.kind;
  e.tip = !!s.tip;
  place(...FOE_SIZE[s.kind]);
  if (s.kind === 'cloud') e.y = s.y * T;
  Object.assign(e, { homeX: e.x, homeY: e.y, vx: 0, vy: 0, face: -1, timer: 1, state: 'rest', squashT: 0, mx: 0, my: 0 });
  e.enemy = e.stompable = !['gummy', 'cloud'].includes(s.kind);
  e.carry = s.kind === 'cloud';
}
const near = (e, d) => Math.abs(G.player.x - e.x) < d;
const toPlayer = (e) => (G.player.x + G.player.w / 2 < e.x + e.w / 2 ? -1 : 1);

function updFoe(e, dt) {
  if (!awake(e)) return;
  const p = G.player;
  if (e.tip && near(e, 330)) {
    // Kein Platz für ein Schild: Tipp vorlesen
    e.tip = false;
    Sfx.speak(FOE_TIPS[e.kind]);
  }
  e.t += dt;
  e.timer -= dt;
  if (e.squashT > 0) e.squashT -= dt;
  switch (e.kind) {
    case 'crab':
      if (e.timer <= 0) {
        e.state = e.state === 'run' ? 'rest' : 'run';
        e.timer = e.state === 'run' ? 1.1 : 1;
        if (e.state === 'run') e.face = near(e, 420) ? toPlayer(e) : -e.face;
      }
      if (e.state === 'run') {
        // Nicht über Kanten laufen
        const fx = e.face > 0 ? e.x + e.w + 3 : e.x - 3;
        const floor = tileAt(Math.floor(fx / T), Math.floor((e.y + e.h + 4) / T));
        const wall = tileAt(Math.floor(fx / T), Math.floor((e.y + e.h - 4) / T));
        if (!isSolidChar(floor) || isSolidChar(wall)) e.face *= -1;
        else e.x += e.face * 175 * dt;
      }
      enemyContact(e);
      break;
    case 'drill':
      if (e.timer <= 0) {
        if (e.state === 'rest') {
          e.state = 'warn';
          e.timer = 0.7;
        } else {
          e.state = 'rest';
          e.timer = 1.9;
          if (near(e, 560)) {
            groundWave(e.x + e.w / 2, e.y + e.h);
            Sfx.play('boom');
            G.shake = Math.max(G.shake, 0.12);
          }
        }
      }
      enemyContact(e);
      break;
    case 'monkey':
      e.face = toPlayer(e);
      if (e.timer <= 0) {
        e.timer = 2.4;
        if (near(e, 460)) {
          const ft = 0.95,
            g = 900,
            x = e.x + e.w / 2,
            y = e.y - 4,
            tx = p.x + p.w / 2 - e.face * 44;
          G.shots.push({ kind: 'banana', x, y, vx: (tx - x) / ft, vy: (470 - y - 0.5 * g * ft * ft) / ft, g, r: 11, life: 3 });
          Sfx.play('swish');
        }
      }
      enemyContact(e);
      break;
    case 'ghost': {
      const dx = p.x - e.x;
      e.face = toPlayer(e);
      e.shy = p.facing === -e.face;
      if (!e.shy && Math.abs(dx) < 440) {
        e.x = clamp(e.x + e.face * 80 * dt, e.homeX - 7 * T, e.homeX + 7 * T);
        e.y += clamp(clamp(p.y, e.homeY - 3 * T, e.homeY) - e.y, -60 * dt, 60 * dt);
      }
      // Schüchtern tut er nichts, lässt sich aber von oben vertreiben.
      if (!e.shy || (p.vy > 0 && p.prevBottom <= e.y + 14)) enemyContact(e);
      break;
    }
    case 'gummy':
      if (!overlap(p, e, 3)) break;
      if (p.vy > 0 && p.prevBottom <= e.y + 18) {
        p.y = e.y - p.h;
        p.vy = -Math.sqrt(2 * G.lvl.phys.g * 6.4 * T);
        p.jumping = false;
        e.squashT = 0.35;
        Sfx.play('spring');
      } else if (p.vy >= 0) p.vx = -toPlayer(e) * -260;
      break;
    case 'cloud': {
      const x = e.homeX + Math.sin(e.t * 0.6) * 1.5 * T;
      e.mx = x - e.x;
      e.x = x;
      const k = e.t % 4;
      const state = k < 2.6 ? 'rest' : k < 3.5 ? 'warn' : k < 3.85 ? 'flash' : 'rest';
      if (state === 'flash' && e.state !== 'flash' && near(e, 700)) Sfx.play('boom');
      e.state = state;
      if (state === 'flash' && overlap(p, { x: e.x + e.w / 2 - 16, y: e.y + 34, w: 32, h: 480 - e.y - 34 })) hurtPlayer(e.x + e.w / 2);
      break;
    }
  }
}
function groundWave(x, y) {
  for (const d of [-1, 1]) G.shots.push({ kind: 'wave', x: x + d * 24, y: y - 13, vx: d * 215, vy: 0, g: 0, r: 11, life: 1 });
}
// Bananen kann Noah fangen, Karamell klebt nur. Beide tun nicht weh.
function foeShotHits(s) {
  if (s.kind === 'banana') {
    s.life = 0;
    addCoins(2, s.x, s.y - 20);
    return true;
  }
  if (s.kind === 'karamell') {
    s.life = 0;
    G.player.sticky = 1.2;
    Sfx.play('bump');
    floatText(s.x, s.y - 24, 'Klebrig!', '#ffcf7a');
    return true;
  }
  return false;
}
function foeShotLands(s) {
  if (s.kind !== 'banana' && s.kind !== 'karamell') return false;
  // Nur auf einer Oberseite liegen bleiben, nicht an Wänden
  const tx = Math.floor(s.x / T),
    ty = Math.floor((s.y + s.r * 0.6) / T);
  if (s.vy > 0 && !isSolidChar(tileAt(tx, ty - 1))) {
    const w = s.kind === 'banana' ? 26 : 66;
    G.ents.push({ type: s.kind === 'banana' ? 'peel' : 'puddle', x: s.x - w / 2, y: ty * T - 12, w, h: 12, t: 0, dead: false, life: s.kind === 'banana' ? 5 : 6 });
  }
  return true;
}
function updTrap(e, dt) {
  const p = G.player;
  e.life -= dt;
  if (e.life <= 0) {
    e.dead = true;
    return;
  }
  if (!p.onGround || !overlap(p, e)) return;
  if (e.type === 'puddle') p.sticky = 0.15;
  else {
    e.dead = true;
    p.slip = 0.55;
    p.vx = p.facing * 330;
    Sfx.play('spring');
    floatText(p.x, p.y - 10, 'Huiii!', '#fff176');
  }
}

/* ---------------- Finales mit eigener Idee ---------------- */
const FINALES = { dino: updTRex, rail: updGhostTrain, candy: updCaramel };
function updFinale(e, dt, minX, maxX) {
  if (e.state === 'intro') {
    e.timer -= dt;
    e.face = toPlayer(e);
    if (e.timer <= 0) {
      e.state = 'walk';
      e.timer = 1.8;
    }
    return;
  }
  FINALES[e.kind](e, dt, minX, maxX, Math.round(e.maxHp - e.hp));
}
// Räumt auf, was ein Finale in der Arena verteilt hat.
function resetFinale(e) {
  if (!FINALES[e.kind]) return;
  G.held = false;
  Object.assign(e, { fruit: null, run: false, left: false, whistle: false, dir: 1, warnSide: 0 });
  for (const x of G.ents) if (['waggon', 'puddle', 'meteor'].includes(x.type)) x.dead = true;
}
function bossTouch(e, harmless) {
  const p = G.player;
  if (G.mode !== 'play' || !overlap(p, e, 8)) return;
  if (p.vy > 0 && p.prevBottom <= e.y + 26) {
    p.vy = -G.lvl.phys.jump * 0.8;
    p.jumping = false;
    Sfx.play('bump');
  } else if (!harmless && e.hurtT <= 0) hurtPlayer(e.x + e.w / 2);
}
function takePrize() {
  const q = G.prize;
  if (!q || G.mode !== 'play' || !overlap(G.player, q, -7)) return false;
  G.prize = null;
  burst(q.x + 20, q.y + 20, 20, ['#ffce3c', '#fff'], { kind: 'star' });
  Sfx.play('star');
  return true;
}

/* T-Rex: Frucht holen, warten bis das Maul offen ist, werfen. */
const rexMouth = (e) => ({ x: e.x + e.w / 2 + e.face * 58, y: e.y + 14 });
function updTRex(e, dt, minX, maxX, phase) {
  const p = G.player,
    ph = G.lvl.phys,
    mid = (e.ax1 + e.ax2) / 2;
  if (!G.prize && !G.held && !e.fruit)
    G.prize = { x: e.ax1 + (e.x + e.w / 2 > mid ? 4 : 18) * T, y: phase === 1 ? 340 : 432, w: 40, h: 40 };
  if (takePrize()) {
    G.held = true;
    Sfx.speak(phase ? 'Warte auf das offene Maul!' : hintText('Warte, bis das Maul offen ist. Dann wirf {throw}!'));
  }
  if (G.held && Input.sprayP) {
    G.held = false;
    const m = rexMouth(e),
      x = p.x + p.w / 2,
      y = p.y - 16,
      aim = Math.sign(m.x - x) === p.facing && Math.abs(m.x - x) < 520;
    const tx = aim ? m.x : x + p.facing * 260,
      ty = aim ? m.y : 440,
      ft = 0.4 + Math.abs(tx - x) / 1100,
      g = 1100;
    e.fruit = { x, y, vx: (tx - x) / ft, vy: (ty - y - 0.5 * g * ft * ft) / ft, g, t: 0 };
    Sfx.play('swish');
  }
  const f = e.fruit;
  if (f) {
    f.t += dt;
    f.vy += f.g * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    const m = rexMouth(e);
    if (!f.miss && Math.hypot(f.x - m.x, f.y - m.y) < 46) {
      if (e.state === 'roar') {
        e.fruit = null;
        floatText(m.x, m.y - 50, 'Mampf!', '#ffe082');
        burst(m.x, m.y, 18, ['#ffb300', '#ff7043', '#fff']);
        e.state = 'walk';
        e.timer = 1.6;
        damageBoss(e, 1, true);
        return;
      }
      f.miss = true;
      f.vx *= -0.5;
      f.vy = -260;
      Sfx.play('bump');
      floatText(m.x, m.y - 50, 'Maul zu!', '#fff');
    }
    if (f.y > 455) {
      e.fruit = null;
      G.prize = { x: clamp(f.x - 20, e.ax1 + T, e.ax2 - 2 * T), y: 432, w: 40, h: 40 };
    }
  }

  e.timer -= dt;
  if (e.state === 'roar') {
    e.vx = 0;
    if (e.timer <= 0) {
      e.state = 'walk';
      e.timer = 2.2 - phase * 0.3;
      e.leap = phase > 0;
    }
  } else {
    if (e.onGround && Math.random() < dt * 0.9) e.face = toPlayer(e);
    e.vx = e.face * (75 + phase * 30) * (e.hurtT > 0 ? 0.3 : 1);
    if (e.leap && e.onGround && e.timer < 1.2) {
      e.vy = -760;
      e.onGround = false;
      e.leap = false;
    }
    if (e.timer <= 0 && e.onGround) {
      e.state = 'roar';
      e.timer = 2.3 - phase * 0.3;
      e.face = toPlayer(e);
      Sfx.play('roar');
    }
  }
  e.vy = Math.min(ph.maxFall, e.vy + ph.g * dt);
  const air = !e.onGround,
    fall = e.vy;
  e.onGround = moveBody(e, dt).ground;
  if (air && e.onGround && fall > 400) {
    G.shake = 0.3;
    Sfx.play('boom');
    groundWave(e.x + e.w / 2, e.y + e.h);
  }
  if (e.x < minX) {
    e.x = minX;
    e.face = 1;
  }
  if (e.x > maxX) {
    e.x = maxX;
    e.face = -1;
  }
  // Zuletzt spuckt auch noch der Vulkan.
  if (phase === 2 && (e.dropT -= dt) <= 0) {
    e.dropT = 2.1;
    const tx = clamp(p.x + rand(-90, 90), e.ax1 + 20, e.ax2 - 20),
      ft = 540 / 380;
    G.ents.push({ type: 'meteor', x: tx - 15 - 110 * ft, y: -60, w: 30, h: 30, vx: 110, vy: 380, tx, groundY: 480, enemy: true, immune: true, t: 0, dead: false });
  }
  bossTouch(e, e.state === 'roar');
}

/* Geisterlok: Der Zug fährt durch, die Fahrkarte klebt auf einem Waggon. */
const WAGGON = { w: 132, h: 58, gap: 40 };
function updGhostTrain(e, dt, minX, maxX, phase) {
  const p = G.player,
    x0 = e.ax1,
    x1 = e.ax1 + VW;
  if (!e.left) {
    // Zuerst dampft die Lok aus dem Bild.
    e.face = 1;
    e.vx += 420 * dt;
    e.x += e.vx * dt;
    if (e.x > x1 + 20) {
      Object.assign(e, { left: true, dir: 1, timer: 1.8, run: false });
      e.vx = 0;
    }
    return;
  }
  if (!e.run) {
    e.x = -999;
    e.timer -= dt;
    if (e.timer < 1.4 && !e.whistle) {
      e.whistle = true;
      e.warnSide = -e.dir;
      Sfx.play('siren');
    }
    if (e.timer > 0) return;
    e.dir *= -1;
    e.face = e.dir;
    Object.assign(e, { run: true, whistle: false, warnSide: 0, x: e.dir < 0 ? x1 + 10 : x0 - e.w - 10 });
    e.pick = [1, 0, 2][phase % 3];
    e.cars = [0, 1, 2].map(() => {
      const w = { type: 'waggon', carry: true, x: 0, y: 480 - WAGGON.h, w: WAGGON.w, h: WAGGON.h, mx: 0, my: 0, t: 0, dead: false };
      G.ents.push(w);
      return w;
    });
    G.prize = { x: 0, y: 0, w: 40, h: 40 };
  }
  const v = e.dir * (225 + phase * 45);
  e.x += v * dt;
  e.cars.forEach((w, i) => {
    w.x = e.dir < 0 ? e.x + e.w + WAGGON.gap + i * (WAGGON.w + WAGGON.gap) : e.x - (i + 1) * (WAGGON.w + WAGGON.gap);
    w.mx = v * dt;
    if (G.mode === 'play' && overlap(p, w, 6) && p.y + p.h > w.y + 16) hurtPlayer(w.x + w.w / 2);
  });
  if (G.prize) {
    const w = e.cars[e.pick];
    G.prize.x = w.x + w.w / 2 - 20;
    G.prize.y = w.y - 52 - (phase === 2 ? 55 : 0);
    if (takePrize()) {
      p.inv = Math.max(p.inv, 1);
      damageBoss(e, 1, true);
      if (e.state === 'dead') return;
    }
  }
  bossTouch(e);
  const last = e.cars[2];
  if (e.dir < 0 ? last.x + last.w < x0 : last.x > x1) {
    e.cars.forEach((w) => (w.dead = true));
    G.prize = null;
    e.run = false;
    e.timer = 2;
  }
}

/* König Karamell: Jede Erdbeere backt eine Schicht. Oben fehlt noch die letzte. */
const CAKE = [
  [4, 10],
  [2, 8],
  [1, 6],
];
function updCaramel(e, dt, minX, maxX, phase) {
  const p = G.player,
    col = e.ax1 / T,
    mid = col + 11;
  if (!G.prize) {
    const [x, y] = [
      [col + 19, 10.8],
      [col + 3, 6.9],
      [col + 20, 9.2],
      [mid, 4.9],
    ][phase];
    G.prize = { x: x * T, y: y * T, w: 40, h: 40 };
  }
  if (takePrize()) {
    if (phase < 3) {
      const [half, row] = CAKE[phase];
      for (let x = mid - half; x <= mid + half; x++) for (let y = row; y < row + 2; y++) G.lvl.grid[y][x] = 'G';
      burst(mid * T + 20, row * T, 30, ['#ffb8c2', '#fff', '#f52976'], { up: 200, max: 380 });
      const near = p.x + p.w > (mid - half) * T && p.x < (mid + half + 1) * T;
      if (near && p.y + p.h > row * T) {
        p.y = row * T - p.h;
        p.vy = 0;
      }
      if (phase === 2) Sfx.speak('Die Torte ist fertig! Kletter hinauf und hol die letzte Erdbeere!');
      else Sfx.play('gate');
    }
    damageBoss(e, 1, true);
    if (e.state === 'dead') return;
  }
  e.t2 += dt * (0.5 + phase * 0.07) * (e.hurtT > 0 ? 0.3 : 1);
  const x = (minX + maxX) / 2 + Math.cos(e.t2) * (maxX - minX) * 0.48;
  e.face = x < e.x ? -1 : 1;
  e.x += clamp(x - e.x, -300 * dt, 300 * dt);
  // Er hüpft über die Torte, wie hoch sie gerade ist.
  let row = 12;
  for (let y = 5; y < 12 && row === 12; y++) if (tileAt(Math.floor((e.x + e.w / 2) / T), y) === 'G') row = y;
  e.floor = e.floor == null ? 480 : e.floor + clamp(row * T - e.floor, -420 * dt, 420 * dt);
  e.y = e.floor - e.h - 34 * Math.abs(Math.sin(e.t * 3));
  e.timer -= dt;
  if (e.timer <= 0) {
    e.timer = 2.7 - phase * 0.3;
    const ft = 1.05,
      g = 900,
      sx = e.x + e.w / 2,
      sy = e.y + 10;
    G.shots.push({ kind: 'karamell', x: sx, y: sy, vx: (p.x + 13 + rand(-50, 50) - sx) / ft, vy: (p.y + p.h - 12 - sy - 0.5 * g * ft * ft) / ft, g, r: 13, life: 3 });
    Sfx.play('swish');
  }
  bossTouch(e);
}

/* ---------------- Zeichnen ---------------- */
function drawFoe(c, e, t) {
  const { at, rect, path, line, oval, dot, light } = brushes(c),
    dark = '#30213e',
    cx = e.x + e.w / 2,
    by = e.y + e.h;
  if (e.kind === 'cloud') {
    const warn = e.state !== 'rest' && Math.floor(t * 12) % 2;
    if (e.state === 'warn') rect(cx - 16, 470, 32, 8, 4, '#ff525288');
    if (e.state === 'flash') {
      light(cx, 470, 60, '#ffe94d');
      line('M' + cx + ' ' + (e.y + 30) + 'l-14 38l24 6l-20 42l' + 10 + ' ' + (480 - e.y - 116), '#fff', 12);
      line('M' + cx + ' ' + (e.y + 30) + 'l-14 38l24 6l-20 42l' + 10 + ' ' + (480 - e.y - 116), '#ffe031', 6);
    }
    for (let j = 0; j < 4; j++) line('M' + (cx - 36 + j * 24) + ' ' + (e.y + 34 + ((t * 90 + j * 17) % 36)) + 'v8', '#6fb7ff', 3);
    const col = warn ? '#fff27a' : '#8f93d8';
    for (const [x, y, r] of [[-34, 14, 20], [34, 14, 20], [0, 12, 25]]) dot(cx + x, e.y + y, r, col, dark, 3);
    rect(e.x + 6, e.y + 1, e.w - 12, 26, 13, col);
    rect(e.x + 14, e.y, e.w - 28, 6, 3, '#ffffffb0');
    eye(c, cx - 11, e.y + 14, 5, 0, false);
    eye(c, cx + 11, e.y + 14, 5, 0, false);
    return;
  }
  at(cx, by, 0, 1, () => {
    if (e.kind === 'crab') {
      const run = e.state === 'run',
        s = run ? Math.sin(t * 26) * 4 : 0;
      for (const i of [-1, 1]) {
        for (let j = 0; j < 3; j++) line('M' + i * (8 + j * 5) + ' -8l' + i * 9 + ' ' + (6 + (j % 2 ? s : -s) * 0.4), dark, 3);
        const up = run ? -16 : -30 + Math.sin(t * 6) * 2;
        line('M' + i * 17 + ' -14L' + i * 25 + ' ' + (up + 6), '#d3412f', 5);
        dot(i * 26, up, 8, '#ff6a4d', dark, 2);
        path('M' + i * 26 + ' ' + up + 'l' + i * 3 + ' -10l' + i * 5 + ' 8Z', dark);
        line('M' + i * 6 + ' -22v-7', dark, 3);
        eye(c, i * 6, -31, 4, e.face, false);
      }
      oval(0, -14, 21, 12, '#ff6a4d', dark, 2);
      oval(0, -10, 13, 5, '#ffb199');
    } else if (e.kind === 'drill') {
      const shake = e.state === 'warn' ? Math.sin(t * 60) * 3 : 0,
        lift = e.state === 'warn' ? -9 : 0;
      c.translate(shake, lift);
      line('M0 -8V' + (2 - lift), '#8e98ad', 7);
      path('M-6 -4L0 ' + (4 - lift) + 'L6 -4Z', '#5b6478');
      rect(-17, -38, 34, 32, 8, '#ffbd2c', dark, 3);
      for (let i = -1; i < 2; i++) line('M' + (i * 10 - 3) + ' -9l7 -8', dark, 3);
      for (const i of [-1, 1]) line('M' + i * 17 + ' -26h' + i * 9, dark, 5);
      rect(-15, -48, 30, 12, 6, '#ff7a2e', dark, 2);
      eye(c, -6, -27, 5, e.face, true);
      eye(c, 6, -27, 5, e.face, true);
    } else if (e.kind === 'monkey') {
      c.scale(e.face, 1);
      const up = e.timer < 0.5;
      line('M-12 -10Q-30 -8 -26 -26', '#8a4e2c', 5);
      oval(0, -13, 13, 14, '#a5633a', dark, 2);
      oval(2, -11, 8, 9, '#ecc08d');
      line('M10 -18L' + (up ? '16 -42' : '20 -10'), '#8a4e2c', 6);
      if (up) banana(c, 18, -46, 0.4, 0.9);
      for (const i of [-1, 1]) dot(i * 14, -33, 6, '#ecc08d', '#8a4e2c', 3);
      dot(0, -34, 13, '#a5633a', dark, 2);
      oval(2, -30, 10, 8, '#ecc08d');
      eye(c, -2, -36, 4, 1, false);
      eye(c, 7, -36, 4, 1, false);
      line('M-3 -28Q3 -23 9 -28', dark, 2);
    } else if (e.kind === 'ghost') {
      c.translate(0, Math.sin(t * 3) * 4);
      c.scale(e.face, 1);
      c.globalAlpha = e.shy ? 0.55 : 0.95;
      light(0, -20, 40, '#b9c4ff');
      path('M-19 0V-22Q-18 -43 0 -43Q18 -43 19 -22V0L12 -6L6 0L0 -6L-6 0L-12 -6Z', '#eef0ff', '#6a69a8', 2);
      rect(-16, -46, 32, 7, 3, '#33407c');
      rect(-11, -55, 22, 11, 3, '#33407c');
      if (e.shy) for (const i of [-1, 1]) dot(3 + i * 8, -25, 7, '#d5d8ff', '#6a69a8', 2);
      else {
        eye(c, -2, -26, 5, 1, true);
        eye(c, 11, -26, 5, 1, true);
        oval(5, -14, 5, 6, '#4a3f7a');
      }
    } else if (e.kind === 'gummy') {
      const s = e.squashT > 0 ? Math.sin(e.squashT * 18) * 0.25 : Math.sin(t * 4) * 0.03;
      c.scale(1 + s, 1 - s);
      const col = ['#ff5fa2', '#7ddb4c', '#ffb02e'][e.sx % 3];
      c.globalAlpha = 0.92;
      for (const i of [-1, 1]) {
        oval(i * 13, -5, 9, 6, col, dark, 2);
        dot(i * 12, -44, 6, col, dark, 2);
        oval(i * 21, -20, 6, 8, col, dark, 2);
      }
      oval(0, -18, 21, 17, col, dark, 2);
      dot(0, -34, 14, col, dark, 2);
      oval(0, -16, 12, 10, '#ffffff66');
      oval(-7, -39, 4, 3, '#ffffffb0');
      eye(c, -5, -35, 3.4, 0, false);
      eye(c, 5, -35, 3.4, 0, false);
      line('M-4 -28Q0 -25 4 -28', dark, 2);
    }
  });
}
function banana(c, x, y, a, s) {
  const { at, path } = brushes(c);
  at(x, y, a, s, () => path('M-11 -6Q0 10 12 -5Q9 12 -3 11Q-13 7 -11 -6Z', '#ffe135', '#7a5410', 2));
}
function drawTrap(c, e, t) {
  const { oval, path, at } = brushes(c),
    cx = e.x + e.w / 2,
    by = e.y + e.h;
  if (e.life < 1) c.globalAlpha = Math.max(0, e.life);
  if (e.type === 'puddle') {
    oval(cx, by - 1, 35, 7, '#b5651d', '#7c3f12', 2);
    oval(cx - 9, by - 3, 11, 2, '#ffd08a');
  } else at(cx, by, 0, 1, () => path('M-13 0Q-8 -9 0 -11Q8 -9 13 0Q6 -4 3 0Q0 -5 -3 0Q-6 -4 -13 0Z', '#ffe135', '#7a5410', 2));
  c.globalAlpha = 1;
}
function drawFoeShot(c, s, t) {
  if (s.kind === 'banana') banana(c, s.x, s.y, t * 9, 1);
  else if (s.kind === 'karamell') {
    circle(c, s.x, s.y, s.r, '#b5651d');
    circle(c, s.x - 4, s.y - 4, 4, '#ffd08a');
  } else if (s.kind === 'wave') {
    const { path } = brushes(c),
      d = Math.sign(s.vx),
      b = s.y + 13;
    c.globalAlpha = Math.min(1, s.life * 3);
    path(`M${s.x - d * 24} ${b}Q${s.x - d * 6} ${b - 6} ${s.x} ${b - 26}Q${s.x + d * 16} ${b - 22} ${s.x + d * 14} ${b}Z`, '#ffd98a', '#8a5a2b', 2);
    c.globalAlpha = 1;
  } else return false;
  return true;
}
function drawWaggon(c, e, t) {
  const { rect, dot, line, light } = brushes(c),
    dark = '#262048';
  line('M' + (e.x - WAGGON.gap) + ' 462h' + (e.w + WAGGON.gap * 2), dark, 4);
  rect(e.x, e.y + 4, e.w, e.h - 14, 7, '#6f7fd0', dark, 3);
  rect(e.x - 4, e.y, e.w + 8, 10, 5, '#c8d2ff', dark, 2);
  for (let j = 0; j < 3; j++) {
    light(e.x + 26 + j * 40, e.y + 26, 20, '#9dffcf');
    rect(e.x + 15 + j * 40, e.y + 17, 23, 17, 4, '#d6ffe9', dark, 2);
  }
  for (const x of [26, e.w - 26]) {
    dot(e.x + x, 469, 11, dark);
    dot(e.x + x, 469, 5, '#98a4e8');
  }
}
const bossBeforeFoes = drawBoss;
drawBoss = function (c, e, t) {
  const { at, rect, dot, path, line, light, text } = brushes(c);
  if (e.kind !== 'rail') {
    bossBeforeFoes(c, e, t);
    if (e.kind === 'dino' && e.active && e.state !== 'dead') {
      if (e.state === 'roar') {
        const m = rexMouth(e);
        light(m.x, m.y, 50 + Math.sin(t * 10) * 6, '#ffe45c');
        dot(m.x, m.y - 74, 25, '#fff', '#5b8c3a', 3);
        text('🥭', m.x, m.y - 65, 27);
      }
      if (e.fruit) text('🥭', e.fruit.x, e.fruit.y + 10, 32);
    }
    return;
  }
  const dark = '#262048';
  at(e.x + e.w / 2, e.y + e.h, 0, 1, () => {
    c.globalAlpha = e.state === 'dead' ? clamp(1 - e.deadT / 1.6, 0, 1) : 0.95;
    c.scale(e.face, 1);
    const col = e.hurtT > 0 && Math.floor(t * 16) % 2 ? '#fff' : '#8f9cf0';
    for (let j = 0; j < 4; j++) dot(38 - ((t * 60 + j * 26) % 104), -112 - ((t * 60 + j * 26) % 104) * 0.35, 9 + j * 2, '#dfe4ff66');
    rect(-72, -88, 52, 74, 7, col, dark, 4);
    rect(-78, -94, 64, 11, 5, '#c8d2ff', dark, 3);
    rect(-61, -76, 30, 26, 5, '#d6ffe9', dark, 3);
    rect(-24, -66, 92, 50, 20, col, dark, 4);
    rect(28, -96, 20, 32, 4, dark);
    rect(22, -101, 32, 9, 4, '#c8d2ff', dark, 3);
    path('M58 -16H84L70 -34H58Z', '#ffc65c', dark, 3);
    light(70, -46, 34, '#9dffcf');
    eye(c, 28, -46, 10, 1, e.hp > 1);
    eye(c, 53, -46, 10, 1, e.hp > 1);
    line('M24 -27Q42 -' + (e.state === 'dead' ? 16 : 34) + ' 60 -27', dark, 4);
    for (const x of [-52, -12, 30]) {
      dot(x, -13, 15, dark);
      dot(x, -13, 8, '#c8d2ff');
      line('M' + x + ' -13l' + Math.cos(t * 12) * 8 + ' ' + Math.sin(t * 12) * 8, dark, 3);
    }
  });
};
// Die getragene Frucht über Noahs Kopf
const questBeforeFoes = drawQuest;
drawQuest = function (c, cam, t) {
  questBeforeFoes(c, cam, t);
  const b = G.boss;
  if (b && b.active && b.warnSide && b.state !== 'dead') {
    // Die Laterne blinkt auf der Seite, von der die Geisterlok kommt.
    const { dot, line, light } = brushes(c),
      x = b.warnSide < 0 ? b.ax1 + 46 : b.ax1 + VW - 110,
      on = Math.floor(t * 8) % 2;
    light(x, 400, 70, on ? '#ff4d4d' : '#7a2020');
    line('M' + x + ' 480V415', '#262048', 7);
    dot(x, 400, 19, on ? '#ff5252' : '#7a2020', '#262048', 4);
  }
  if (G.held) brushes(c).text(chapter()[4], G.player.x + 13, G.player.y - 12 + Math.sin(t * 6) * 3, 30);
};
