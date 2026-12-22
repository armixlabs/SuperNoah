// Geometric route test, independent of combat. Use from the repository root.
// Beam search over 6 movement combinations. Enemies and optional bonus rooms
// are excluded. The two breakable barriers are tested separately in game.cjs.
const fs = require('node:fs');
const run = new Function(
  'console',
  'process',
  'const window={addEventListener(){}}, document={...window,getElementById(){return {...window,getContext(){},classList:{add(){},remove(){},toggle(){}},style:{}}}},UI={onLevelStart(){},touchOn(){return false}},Sfx={play(){},speak(){},music(){}},Store={current(){}};' +
    ['data', 'adventures', 'render', 'render2', 'render3', 'game', 'fx', 'scenery', 'quest', 'foes']
      .map((f) => fs.readFileSync('js/' + f + '.js', 'utf8'))
      .join('\n') +
    '\n(' +
    simulate.toString() +
    ')()',
);
run(console, process);
function simulate() {
  const list = LEVELS.filter((d) => !process.argv[2] || new RegExp(process.argv[2]).test(d.id));
  const STEP_SIZE = Number(process.argv[3] || 17),
    N = Number(process.argv[4] || 130);
  for (const d of list) {
    startLevel(LEVEL_IDS.indexOf(d.id));
    G.mode = 'play';
    const world = G.lvl,
      ent = G.ents;
    let targets = ent.filter((e) => ['task', 'star', 'goal', 'boss'].includes(e.type)).sort((a, b) => a.x - b.x);
    const tasks = targets.filter((e) => e.type === 'task');
    const rest = ent.filter((e) => ['spring', 'mplat', 'ladder', 'wind', 'potion'].includes(e.type));
    const plats = rest.filter((e) => e.type === 'mplat');
    const springs = rest.filter((e) => e.type === 'spring');
    const pots = rest.filter((e) => e.type === 'potion');
    G.ents = rest;
    const frames = [];
    for (let n = 0; n < 120 * 65; n++) {
      plats.forEach((e) => updMplat(e, STEP));
      frames.push(plats.map((e) => ({ x: e.x, y: e.y, mx: e.mx, my: e.my })));
    }
    for (const row of world.grid)
      for (let k = 0; k < row.length; k++) if (row[k] === 'B' && ['11-3', '5-2'].includes(d.id)) row[k] = '.';
    bumpTile = () => {};
    fxJump = fxLand = () => {};
    let states = [{ p: G.player, goal: 0, walk: false }];
    let hit = 0,
      stuck = 0,
      max = -Infinity,
      track = 0;
    let finish = false;
    for (let k = 0; k < frames.length - STEP_SIZE; k += STEP_SIZE) {
      let seen = new Map();
      for (const prev of states) {
        for (let control of [1, 3, 2, 0, 4, 6]) {
          if (control >= 4 && prev.p.x < targets[prev.goal].x - 180 && k % 3) continue;
          let goal = prev.goal;
          const p = (G.player = { ...prev.p });
          for (let q of tasks)
            for (let y = 0; y < 12; y++) world.grid[y][q.gate] = targets.indexOf(q) < goal ? '.' : 'X';
          if (world.bridge)
            for (let x = world.bridge; x < world.bridge + 5; x++)
              world.grid[12][x] = targets.indexOf(tasks.at(-1)) < goal ? 'G' : '.';
          G.mode = 'play';
          G.parts = [];
          Input.right = !!(control & 1);
          Input.left = !!(control & 4);
          Input.jump = !!(control & 2);
          Input.jumpP = Input.jump && (!prev.walk || p.onGround);
          for (let j = 0; j < STEP_SIZE; j++) {
            const frame = frames[k + j];
            for (let m = 0; m < plats.length; m++) Object.assign(plats[m], frame[m]);
            if (pots.length) updateQuest(STEP);
            updatePlayer(STEP);
            Input.jumpP = false;
            if (G.mode === 'dying' || p.y > 520) break;
            for (let e of springs) updEntity(e, STEP);
            for (let e of pots) if (overlap(p, e, -5)) collectAction(e);
            let target = targets[goal];
            if (target.type === 'goal' || target.type === 'boss') {
              if (p.x > (target.ax1 || target.x)) {
                finish = true;
                break;
              }
            } else if (overlap(p, target, -4)) {
              if (target.gate) for (let y = 0; y < 12; y++) world.grid[y][target.gate] = '.';
              goal++;
            }
          }
          if (finish) break;
          if (p.y > 520 || G.mode !== 'play') continue;
          const e = targets[goal],
            dx = e.x - p.x,
            dy = p.y - e.y;
          let score =
            goal * 20000 -
            Math.abs(dx) -
            Math.max(0, dy) * Math.max(0, 1.3 - Math.abs(dx) / 180) +
            p.y * -0.14 +
            Number(p.onGround) * 25;
          if (dx < 0) score += dx;
          const id = [goal, Math.round(p.x / 33), Math.round(p.y / 44), Math.round(p.vy / 340), p.onGround].join(
            '_',
          );
          if (!seen.has(id) || seen.get(id).score < score) seen.set(id, { p, goal, walk: Input.jump, score });
        }
        if (finish) break;
      }
      if (finish) break;
      states = Array.from(seen.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, N);
      if (!states.length) break;
      const best = states[0];
      if (best.score > max + 12) {
        max = best.score;
        stuck = k;
      }
      if (k - stuck > 1100) break;
      if (best.goal >= hit) {
        hit = best.goal;
        track = Math.round(best.p.x / T);
      }
    }
    if (!finish) process.exitCode = 1;
    console.log(d.id, finish ? 'OK' : 'miss ' + targets[hit].type + ' at ' + targets[hit].sx + ' from ' + track);
  }
}
