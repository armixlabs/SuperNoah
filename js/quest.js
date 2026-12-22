'use strict';
const byId = (id) => document.getElementById(id);
const worldIndex = () => G.lvl.def.world;
const chapter = () => CHAPTERS[worldIndex()];
function hideExtras() {
  byId('houseBar').classList.add('hidden');
  byId('assist').classList.add('hidden');
  byId('hud').style.visibility = '';
  const b = document.querySelector?.('[data-act="spray"]');
  if (b) b.style.visibility = '';
}
function resetQuest(def) {
  G.buddy = null;
  G.help = false;
  G.fails = 0;
  G.prize = null;
  G.held = false;
  G.tasks = 0;
  G.bonus = null;
  G.lavaX = 0;
  const w = def.world;
  if (def.id.endsWith('-1')) {
    const x = [16, 16, 16, 16, 15, 17, 17, 14, 18, 17, 17, 15, 18, 18, 18][w];
    G.ents.push(spawn({ type: 'sign', x, y: 11, text: chapter()[5] }));
  }
  if (def.ride)
    G.lvl.phys = {
      ...G.lvl.phys,
      run: [340, 355, 300, 397, 257, 320, 326, 315, 395, 340, 235, 310, 370, 350, 245][w],
    };

  if (def.mission && [6, 10, 14].includes(w)) {
    const end = G.ents.find((e) => e.type === 'goal').sx - 11;
    G.lvl.bridge = end + 5;
    for (let i = 0; i < 5; i++) for (let y = 12; y < 14; y++) G.lvl.grid[y][end + 5 + i] = '.';
  }
  if (def.ride && w === 8) {
    G.chase = 12 * T;
    G.caught = false;
  }
}
function refreshAssist() {
  byId('assist').classList.toggle('hidden', G.help || G.fails < 2);
}
function activateAssist() {
  if (G.mode !== 'play') return;
  G.help = true;
  refreshAssist();
  G.player.hearts = maxHearts();
  Sfx.speak('Der Stern schützt dich jetzt. Du kannst über Löcher laufen.');
  Sfx.play('power');
}
function collectAction(e) {
  const p = G.player;
  if (!overlap(p, e, -5)) return;
  if (e.type === 'secret') {
    if (G.mode !== 'play') return;
    e.dead = true;
    G.mode = 'bonus';
    G.bonus = { x: 480, remaining: 9, coins: [120, 240, 360, 600, 720, 840] };
    byId('hud').style.visibility = 'hidden';
    Sfx.speak('Geheimzimmer! Sammle die Münzen.');
    Sfx.play('star');
    return;
  }
  if (e.type === 'potion') {
    if (!p.small) {
      p.small = true;
      p.y += 18;
      p.h = 26;
      Sfx.speak('Jetzt bist du winzig!');
      Sfx.play('power');
    }
    return;
  }
  e.dead = true;
  G.tasks++;
  Sfx.play('gate');
  if (e.gate != null) for (const row of G.lvl.grid) if (row[e.gate] === 'X') row[e.gate] = '.';
  if (G.tasks === 3 && G.lvl.bridge) {
    for (let i = 0; i < 5; i++) G.lvl.grid[12][G.lvl.bridge + i] = 'G';
    Sfx.speak('Die Brücke ist fertig!');
  }
  if (worldIndex() === 7) Sfx.speak(['Rot!', 'Gelb!', 'Zusammen wird das Orange!'][G.tasks - 1]);
  if (worldIndex() === 12) Sfx.speak('Weiche gestellt!');
  floatText(e.x, e.y - 30, '✓', '#aaff9c');
  burst(e.x, e.y, 22, ['#fff', '#ffce46', '#62ffdf'], { kind: 'star' });
}
function updateQuest(dt) {
  const p = G.player,
    d = G.lvl.def;
  if (p.small) {
    const cell = Math.floor((p.x + p.w / 2) / T);
    const tunnel = G.ents.find((e) => e.type === 'potion' && cell >= e.sx - 1 && cell <= e.sx + 8);
    if (!tunnel && p.onGround) {
      p.y -= 18;
      p.h = 44;
      p.small = false;
      Sfx.play('power');
    }
  }
  if (d.ride && d.world === 10) {
    if (Input.spray) {
      for (let dx = 0; dx < 3; dx++) {
        const tx = Math.floor((p.x + 13 + p.facing * (24 + dx * 32)) / T);
        for (let ty = 7; ty < 12; ty++)
          if (tileAt(tx, ty) === 'B') {
            bumpTile(tx, ty);
            addCoins(1);
          }
      }
    }
  }
  if (d.ride && d.world === 8) {
    G.chase = Math.min(143 * T, Math.max(G.chase, p.x + 260));
    if (!G.caught && p.x >= G.chase - 30) {
      G.caught = true;
      Sfx.speak('Super! Die Juwelen sind wieder da!');
      addCoins(10, p.x, p.y - 32);
    }
  }
  if (d.id === '1-3' && p.x > 18 * T) {
    G.lavaX = Math.min(p.x - 55, Math.max(G.lavaX + 125 * dt, p.x - 315));
    if (G.lavaX > p.x - 75 && p.onGround && !Input.left) {
      p.vx = Math.max(p.vx, 180);
      p.vy = -820;
      p.inv = Math.max(0.65, p.inv);
    }
  }
  if (d.id === '4-3' && p.onGround && Math.abs(p.vx) > 180 && Math.random() < dt * 12)
    burst(p.x, p.y + 36, 3, ['#fff', '#b7f2ff'], { size: 4, max: 60, up: 60 });
  if (d.id === '6-3' && p.onGround && Input.spray) {
    for (const e of G.ents) if (!e.dead && e.enemy && Math.abs(e.x - p.x) < 100 && e.y > p.y - 50) killEnemy(e);
  }
  if (G.coop) {
    const b = (G.buddy ??= { x: p.x + 86, y: p.y - 60, w: 30, h: 30, cd: 0, shield: 0 });
    b.x = clamp(b.x + (+!!buddyKeys.KeyD - +!!buddyKeys.KeyA) * 430 * dt, G.cam, G.cam + 925);
    b.y = clamp(b.y + (+!!buddyKeys.KeyS - +!!buddyKeys.KeyW) * 430 * dt, 55, 475);
    b.cd -= dt;
    if (overlap(b, p, -12) && b.cd <= 0) b.shield = 1;
    for (const e of G.ents)
      if (!e.dead && e.type === 'coin' && overlap(b, e)) {
        addCoins(1, e.x, e.y);
        e.dead = true;
      }
  }
}
function updateBossTask(e, dt) {
  if (e.state === 'dead' || e.state === 'intro') return;
  if (!G.prize) {
    const i = Math.round(e.maxHp - e.hp);
    const shift = worldIndex() % 3;
    G.prize = {
      x: e.ax1 + [5, 18, 8, 15][i % 4] * T,
      y: ([4, 2].includes(worldIndex()) ? [5, 8, 4, 7][i % 4] : [10, 9, 8][(i + shift) % 3]) * T,
      w: 40,
      h: 40,
    };
  }
  if (overlap(G.player, G.prize, -7)) {
    const q = G.prize;
    G.prize = null;
    burst(q.x + 20, q.y + 20, 20, ['#ffce3c', '#fff'], { kind: 'star' });
    G.player.inv = 1.6;
    Sfx.play('star');
    damageBoss(e, 1, true);
  }
}
function updateNewBoss(e, dt, min, max) {
  if (e.state === 'intro') {
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = 'walk';
      e.timer = 0;
    }
    return;
  }
  const i = worldIndex() - 9;
  e.t2 += dt;
  const u = e.t2 * (1 + 0.1 * (3 - e.hp));
  const wave = Math.cos(u * [0.65, 0.78, 0.85, 1.08, 0.56, 0.77][i]);
  const x = (min + max) / 2 + wave * (max - min) * 0.42;
  e.face = x < e.x ? -1 : 1;
  e.x += clamp(x - e.x, -dt * 365, dt * 365);
  const h = [12, 0, 136, 35, 78, 190][i];
  e.y = e.homeY - h * Math.abs(Math.sin(u * [2, 0, 2.1, 1.6, 3, 1][i]));
  e.timer -= dt;
  if (e.timer <= 0) {
    e.timer = [2.6, 2.7, 3.2, 2.9, 2.3, 2.4][i];
    const dir = e.x > G.player.x ? -1 : 1;
    G.shots.push({
      x: e.x + 55,
      y: e.y + 48,
      kind: 'magic',
      vx: dir * (i === 5 ? 100 : 170),
      vy: i % 2 ? 0 : -220,
      g: i % 2 ? 80 : 490,
      r: 13,
      life: 5,
    });
  }
}
function drawQuest(c, cam, t) {
  const w = worldIndex(),
    p = G.player,
    { at, rect, path, line, oval, dot, light, rope, text } = brushes(c);
  const symbol = (x, y, s) => {
    light(x, y, 48, '#ffe466');
    dot(x, y, 23, '#fff4c4', '#ffb323', 3);
    text(s, x, y + 11, 29);
  };
  if (G.lvl.def.ride && w === 0 && G.lavaX > 0)
    for (let y = 470; y > 185; y -= 45) flame(c, G.lavaX, y, 95, 85, t, y);
  if (G.lvl.def.ride && w === 8 && !G.caught) {
    at(G.chase, 450, 0, 1, () => {
      rect(-40, -20, 84, 38, 10, '#542c68', '#2c1833', 4);
      rect(-26, -43, 48, 30, 7, '#473257');
      text('💰', 0, -20, 25);
      for (let i of [-24, 24]) dot(i, 20, 11, '#1b1534');
    });
  }
  for (const e of G.ents) {
    if (e.dead || e.x < cam - 205 || e.x > cam + 1120) continue;
    const x = e.x + e.w / 2,
      y = e.y + e.h / 2 + Math.sin(t * 3) * 4;
    if (e.type === 'wind')
      for (let k = 0; k < 8; k++) {
        const yy = 470 - ((t * 125 + k * 40) % 306),
          xx = x + Math.sin(t + k) * 34;
        line('M' + (xx - 7) + ' ' + yy + 'l7 -8l7 8', '#ffffffe0', 4);
      }
    if (e.type === 'task' && w === 5) vehicle(c, 5, x - 58, y + 19, 1, t, false);
    if (e.type === 'task' && w === 12) {
      line('M' + (x + 26) + ' 476l19 -45', '#523041', 6);
      dot(x + 45, 431, 10, '#ed352d', '#843637', 2);
    }
    if (e.type === 'task' && w === 8)
      for (let k = 1; k <= 5; k++) oval(x - 47 * k, 473 - 4 * (k % 2), 7, 4, '#ffd85b');
    if (e.type === 'task') symbol(x, y, w === 7 ? ['🔴', '🟡', '🟠'][Math.floor((e.sx - 10) / 42)] : chapter()[4]);
    if (e.type === 'potion') symbol(x, y, '⚗️');
    if (e.type === 'secret') {
      oval(x, y, 21, 30, '#361660', '#e7a5ff', 4);
      light(x, y, 38, '#b563ff');
      text('?', x, y + 8, 26);
    }
    if (e.type === 'ladder') {
      for (let j = 0; j < 16; j++) rect(x - 18, 165 + j * 20, 36, 6, 2, '#ffe599', '#724331', 2);
      for (let j of [-22, 16]) rect(x + j, 153, 8, 327, 3, '#ffb932', '#8f301b', 2);
      text('⬆', x, 142, 36);
    }
    if (e.type === 'mplat' && w === 11) rope('M' + x + ' -12L' + x + ' ' + e.y);
    if (e.type === 'mplat' && w === 10) {
      line('M' + x + ' 0V' + (e.y - 45), '#282943', 4);
      line('M' + (e.x + 4) + ' ' + e.y + 'l' + (e.w / 2 - 4) + ' -45l' + (e.w / 2 - 4) + ' 45', '#73432a', 3);
    }
  }
  if (G.boss?.active && G.boss.state !== 'dead' && w === 4) {
    const b = G.boss;
    for (let j = 0; j < b.hp; j++) line('M' + (b.x + 10) + ' ' + (b.y + 22 + j * 14) + 'l99 31', '#ffc578', 4);
  }
  if (G.prize) symbol(G.prize.x + 20, G.prize.y + 20 + Math.sin(t * 5) * 4, chapter()[4]);
  if (G.coop && G.buddy) {
    const b = G.buddy;
    light(b.x + 15, b.y + 15, 39, '#ffdc55');
    star5(c, b.x + 15, b.y + 15, 20, 11, Math.sin(t * 5) * 0.24, b.cd > 0 ? '#aaa' : '#fff352');
    eye(c, b.x + 11, b.y + 14, 3);
    eye(c, b.x + 19, b.y + 14, 3);
    if (b.shield) dot(p.x + 13, p.y + 22, 38, '#a8feff44', '#c2fffa', 3);
  }
  if (G.help) star5(c, p.x + 13, p.y - 22, 13, 7, t, '#fbd721');
}
function questHUD(c) {
  const { rect, text } = brushes(c),
    d = G.lvl.def;
  if (d.ride && d.world === 10) {
    const more = (maxHearts() - 3) * 38;
    rect(126 + more, 7, 53, 47, 10, '#253153');
    text('🚜', 152 + more, 41, 26);
  }
  if (G.bannerT > 0 || G.mode !== 'play') return;
  let msg = d.mission ? chapter()[4] + '  ' + G.tasks + ' / 3' : d.ride ? chapter()[0] : '';
  if (G.boss?.active && G.boss.state !== 'dead') msg = chapter()[4] + '  ' + hintText(chapter()[6]);
  if (!msg) return;
  c.font = '900 16px system-ui';
  const width = Math.min(870, c.measureText(msg).width + 44);
  rect(480 - width / 2, 57, width, 33, 16, '#111833d9');
  text(msg, 480, 79, 16);
}
function updateBonus(dt) {
  const b = G.bonus;
  b.remaining -= dt;
  b.x = clamp(b.x + (+Input.right - +Input.left) * 330 * dt, 45, 915);
  b.coins = b.coins.filter((x) => {
    if (Math.abs(x - b.x) > 27) return true;
    addCoins(5);
    return false;
  });
  if (b.remaining <= 0 || !b.coins.length || Input.pauseP || Input.jumpP) {
    G.mode = 'play';
    G.player.inv = 2;
    byId('hud').style.visibility = '';
    G.bonus = null;
    Sfx.play('gate');
  }
}
function drawBonus(c) {
  const b = G.bonus,
    { rect, text, light } = brushes(c);
  landscape(c, worldIndex(), 0, G.t);
  rect(38, 95, 884, 363, 44, '#1a1245dc', '#ffdc78', 6);
  text('Geheimzimmer', 480, 187, 46, '#ffda63');
  text('Sammle die goldenen Münzen!', 480, 225, 22);
  text('Noch ' + Math.ceil(b.remaining) + ' Sekunden   ·   Springen zum Verlassen', 480, 416, 17);
  for (let x of b.coins) {
    light(x, 320, 53, '#ffbd3c');
    drawCoin(c, x, 320, G.t, x);
  }
  drawNoah(c, b.x, 350, {
    outfit: Store.current().outfit,
    t: G.t,
    run: G.t * 12,
    moving: Input.left || Input.right,
    facing: Input.left ? -1 : 1,
  });
}

const MAP_NODES = LEVELS.map((l, i) => [
  320 * (l.world % 3) + [56, 109, 160, 212, 266][i % 5],
  [395, 286, 180, 286, 395][i % 5],
]);
function lightCount(s) {
  return LEVELS.filter((l) => l.boss && s.levels[l.id]?.done).length;
}
function drawMap(c, t, save, sel, token) {
  const { at, rect, text, dot, line, light } = brushes(c);
  const page = Math.floor(sel / PAGESIZE),
    first = page * PAGESIZE;
  for (let j = 0; j < 3; j++) {
    const w = page * 3 + j,
      x = j * 320;
    c.save();
    c.beginPath();
    c.rect(x, 0, 320, 560);
    c.clip();
    c.translate(x - 192, 0);
    landscape(c, w, 54, t);
    c.restore();
    const open = Store.isUnlocked(save, w * 5),
      lit = save.levels[LEVELS[w * 5 + 4].id]?.done;
    rect(x, 0, 320, 560, 0, open ? '#11143a30' : '#10143c83');
    rect(x + 8, 65, 304, 42, 18, '#181739de');
    text(ART_ICONS[w] + ' ' + WORLDS[w].name, x + 160, 93, 19, open ? '#fff5ce' : '#c6c7d7');
    if (lit) {
      light(x + 62, 178, 65, '#ffb326');
      star5(c, x + 62, 178, 24, 12, t * 0.4, '#ffe951');
    }
  }
  const active = (i) => Store.isUnlocked(save, i);
  for (let i = first; i < first + 14; i++) {
    const [x, y] = MAP_NODES[i],
      [u, v] = MAP_NODES[i + 1];
    const p = 'M' + x + ' ' + y + ' L' + u + ' ' + v;
    line(p, '#1b14366e', 12);
    c.setLineDash([3, 11]);
    line(p, active(i + 1) ? '#ffefb6' : '#b0a7b5', 6);
    c.setLineDash([]);
  }
  for (let i = first; i < first + 15; i++) {
    const [x, y] = MAP_NODES[i],
      l = LEVELS[i],
      r = save.levels[l.id],
      allowed = active(i);
    if (i === sel) {
      light(x, y, 56, '#ffdf45');
      dot(x, y, 33 + Math.sin(t * 5) * 2, null, '#fff7b1', 4);
    }
    dot(x, y + 5, 27, '#27203e');
    dot(
      x,
      y,
      26,
      r?.done ? '#d57f15' : allowed ? WORLDS[l.world].color : '#444667',
      allowed ? '#fff' : '#9a9bb3',
      3,
    );
    text(allowed ? (l.boss ? '👑' : l.id) : '🔒', x, y + 6, l.boss || !allowed ? 19 : 15);
    if (allowed)
      for (let k = 0; k < 3; k++)
        drawCollectIcon(c, WORLDS[l.world].theme, x - 20 + k * 20, y + 44, 0.6, t, !r?.stars[k]);
  }
  if (active(sel)) drawNoah(c, token[0], token[1] - 29 - Math.abs(Math.sin(t * 4)) * 6, {
    t,
    outfit: save.outfit,
    power: 'helmet',
    scale: 1.04,
  });
  for (const d of [-1, 1])
    if (page + d >= 0 && page + d < 5) {
      const x = d < 0 ? 26 : 934;
      dot(x, 300, 23, '#fff4cd');
      text(d < 0 ? '◀' : '▶', x, 308, 22, '#66223c');
    }
  rect(0, 464, 960, 96, 0, '#141633f2');
  const l = LEVELS[sel];
  text('🌟 ' + lightCount(save) + ' / 15', 103, 505, 21, '#ffde5c');
  for (let i = 0; i < 5; i++) dot(61 + i * 21, 530, 5, i === page ? '#ffcd3f' : '#69658a');
  text(
    'Level ' + l.id + '   ·   ' + (active(sel) ? ['Entdecken', 'Abenteuer', CHAPTERS[l.world][0], 'Auftrag', 'Finale'][sel % 5] : '🔒 Noch verschlossen'),
    470,
    496,
    17,
    '#ffda56',
  );
  text(l.name, 470, 533, 25);
}
const DECOR = ['🌻 Sonnenblumen', '🎸 Gitarre', '🧸 Teddybär', '🛋️ Sofa', '🪴 Palme'];
function enterHouse() {
  hideExtras();
  document.querySelector('[data-act="spray"]').style.visibility = 'hidden';
  byId('houseBar').classList.remove('hidden');
  G.lvl = null;
  G.mode = 'house';
  G.house = { x: 355, y: 460, vy: 0, dir: 1 };
  Sfx.music('map');
  Sfx.speak('Willkommen zu Hause! Hier wohnen alle deine Freunde.');
}
function updateHouse(dt) {
  const p = G.house,
    dx = Number(Input.right) - Number(Input.left);
  if (dx) p.dir = dx;
  p.x = clamp(p.x + dx * dt * 290, 35, 1850);
  if (Input.jumpP && p.y === 460) {
    p.vy = -525;
    Sfx.play('jump');
  }
  p.vy += dt * 1440;
  p.y = Math.min(460, p.y + p.vy * dt);
  if (p.y === 460) p.vy = 0;
}
function drawHouse(c) {
  const s = Store.current(),
    p = G.house,
    t = G.t,
    cam = clamp(p.x - 420, 0, 940);
  const { at, rect, path, line, oval, dot, text, light, vert } = brushes(c);
  landscape(c, 9, cam, t);
  const count = lightCount(s);
  const treasures = (w) =>
    LEVELS.filter((l) => l.world === w).reduce(
      (a, l) => a + (s.levels[l.id]?.stars.filter(Boolean).length || 0),
      0,
    );
  at(-cam, 0, 0, 1, () => {
    path('M60 460L92 210H177L210 460Z', '#fff2c7', '#56344b', 6);
    path('M84 272L183 239L190 292L78 325Z M69 376L197 347L203 398L65 430Z', '#ed5143');
    rect(89, 153, 91, 60, 8, '#224364', '#463453', 5);
    path('M65 153L132 92L204 153Z', '#e34837', '#513149', 5);
    if (count) {
      light(134, 180, 50 + count * 9, '#ffdb5c');
      dot(134, 180, 23, '#ffef7b');
    }
    for (let i = 0; i < 15; i++)
      dot(108 + (i % 5) * 13, 167 + Math.floor(i / 5) * 14, 4, i < count ? '#fff594' : '#627390');
    rect(398, 156, 1452, 326, 10, '#ffe1a0', '#542941', 8);
    path('M353 162L451 77H1786L1894 162Z', '#ce4941', '#542941', 7);
    for (let j = 0; j < 3; j++)
      line('M' + (438 - j * 28) + ' ' + (97 + j * 22) + 'h' + (1365 + j * 55), '#ff8760', 6);
    for (let x of [423, 918, 1284, 1822]) rect(x, 160, 20, 309, 3, '#9b5039');
    rect(0, 460, 1910, 115, 0, vert(460, 560, '#ab6839', '#5c3038'));
    rect(0, 460, 404, 17, 5, '#8bd341');
    rect(475, 226, 250, 124, 15, vert(226, 350, '#51d4dd', '#1b5082'), '#823a36', 9);
    for (let j = 0; j < Math.min(15, treasures(4)); j++)
      drawCollectIcon(c, 'sea', 498 + (j % 5) * 49, 252 + Math.floor(j / 5) * 36, 0.85, t);
    for (let j = 0; j < treasures(0); j++)
      at(62 + (j % 8) * 41 + Math.sin(t) * 9, 451 - 34 * Math.floor(j / 8), 0, 0.8, () => {
        drawWalker(c, { x: -16, y: -26, w: 32, h: 28, vx: Math.cos(t), sx: j }, 'dino', t);
      });
    for (let j = 0; j < treasures(1); j++)
      drawCollectIcon(c, 'city', 472 + 44 * (j % 9) + Math.sin(t) * 11, 440 - 40 * Math.floor(j / 9), 1, t);
    text('Aquarium', 600, 208, 20, '#73354a');
    for (let j = 0; j < 3; j++) {
      const x = 790 + j * 41;
      rect(x - 16, 246, 33, 65, 6, '#73354a');
      text(j < Math.ceil(count / 5) ? '🏆' : '☆', x, 290, 24, '#fde193');
    }
    rect(752, 314, 162, 9, 3, '#9b5039');
    text('Schatzregal', 1109, 203, 24, '#783749');
    WORLDS.forEach((v, i) => {
      let x = 978 + (i % 5) * 65,
        y = 236 + Math.floor(i / 5) * 73;
      rect(x - 30, y + 35, 62, 7, 2, '#95472d');
      let n = treasures(i);
      drawCollectIcon(c, v.theme, x, y, 1, t, !n);
      text(n, x, y + 31, 15, '#703440');
    });
    rect(1335, 192, 464, 270, 9, '#28304b');
    text('Garage', 1565, 221, 22, '#ffda67');
    for (let j = 0; j < 15; j++) {
      const x = 1389 + (j % 5) * 89,
        y = 300 + Math.floor(j / 5) * 75;
      rect(x - 40, y, 80, 5, 1, '#ebac69');
      if (s.levels[j + 1 + '-3']?.done) at(x, y, 0, j === 14 ? 0.39 : 0.54, () => vehicle(c, j, 0, 0, 1, t, false));
      else text('🔒', x, y - 13, 16);
    }
    for (const i of s.decor) text(DECOR[i].split(' ')[0], [354, 790, 830, 602, 881][i], i === 0 ? 408 : 394, 48);
    drawNoah(c, p.x, p.y, {
      outfit: s.outfit,
      facing: p.dir,
      t,
      moving: Input.left || Input.right,
      run: t * 13,
      air: p.y < 460,
    });
  });
  rect(272, 14, 415, 41, 20, '#161640bd');
  text(
    '🌟 ' + count + ' / 15    ·    ' + Store.starCount(s) + ' Schätze    ·    ' + s.coins + ' Münzen',
    480,
    41,
    18,
  );
  text(
    p.x < 875
      ? 'Garten & Zuhause      ➜      Schatzregal und Garage'
      : '◀      Zuhause      ·      Schatzregal und Garage',
    480,
    523,
    19,
  );
}
