// Prüft die Spielregeln des 3D-Modus ohne Browser und ohne WebGL.
// node tests/d3.cjs            alle 75 Level: Schätze, Aufträge, Finales, Ziel, Tiefe
// node tests/d3.cjs wege [id]  sucht zusätzlich mit der Bewegungsphysik Wege durch die 3D-Level
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const pending = [], store = new Map();
const el = { addEventListener() {}, getContext() {}, style: {}, classList: { add() {}, remove() {}, toggle() {} } };
const box = vm.createContext({
  assert, console, performance, results: { n: 0 }, routeFilter: process.argv[3] || '',
  document: { ...el, getElementById: () => el, querySelector: () => el }, window: el,
  localStorage: { getItem: k => store.get(k), setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) },
  Sfx: { music() {}, speak() {}, play() {} }, UI: { touchOn: () => false, onLevelStart() {}, showResults() {} },
  setTimeout: fn => pending.push(fn), flush() { while (pending.length) pending.shift()(); },
});
for (const [, f] of fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<script src="(js\/[^"]+)"/g))
  if (!['js/audio.js', 'js/ui.js'].includes(f)) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), box, { filename: f });
const run = code => vm.runInContext(code, box);

run(`
const fail=[];
const save=Store.create(0,'Test');
function step(n,o={}){
  Object.assign(Input,{right:!!o.r,left:!!o.l,jump:!!o.j,jumpP:!!o.j,spray:!!o.x,sprayP:!!o.x});
  Object.assign(Input3,{up:!!o.u,down:!!o.d,dashP:!!o.dash,sx:0,sy:0});
  for(let i=0;i<n;i++){update(STEP);clearEdges();if(G.mode==='results'||G.mode==='bonus')break}
}
const at=e=>Object.assign(G.player,{x:e.x+2,y:e.y,z:e.z??0,vx:0,vy:0,vz:0,inv:2,ride:null});
D3.want=true;
for(const [i,d] of LEVELS.entries()){
  startLevel(i); assert(D3.on);
  for(const e of G.ents){
    if(e.z==null)continue;
    const x=(e.x+e.w/2)/T;
    assert(Math.abs(e.z)<=d3Half(x)-0.3,d.id+' '+e.type+' '+e.z+' liegt neben dem Weg');
    if(['star','task','potion','secret'].includes(e.type)){
      D3.z=e.z;const c=tileAt(Math.floor(x),Math.floor((e.y+e.h/2)/T));D3.z=null;
      assert(!isSolidChar(c),d.id+' '+e.type+' steckt in einer Wand');
    }
  }
  step(40,{r:1});assert(G.player.x>90,d.id);
  const z=G.player.z;step(25,{d:1});assert(G.player.z>z+0.3,d.id+' Bewegung nach vorne');
  step(80,{u:1});assert(G.player.z<z,d.id+' Bewegung nach hinten');
  for(const e of G.ents.filter(e=>e.type==='task')){at(e);step(1);assert.equal(_d3Tile(e.gate,11),'.',d.id)}
  if(d.boss){
    const b=G.boss;Object.assign(G.player,{vx:0,x:b.ax1+90,z:0});step(205);
    assert(b.active,d.id);
    for(let j=0;j<4000&&b.state!=='dead';j++){
      G.mode='play';G.player.hearts=3;G.player.inv=2;
      if(G.prize){assert(Math.abs(G.prize.z)<5);if(b.kind!=='rail'||(G.prize.x>b.ax1&&G.prize.x<b.ax2-60)){at(G.prize);step(2);continue}}
      if(G.held&&b.state==='roar'){G.player.x=b.x+b.w/2+b.face*(b.w/2+90);G.player.y=436;G.player.facing=-b.face;step(1,{x:1})}
      step(8);
    }
    assert.equal(b.state,'dead',d.id);flush();
  }
  for(const e of G.ents.filter(e=>e.type==='star')){at(e);step(1)}
  assert(G.stars.every(Boolean),d.id+' Schätze');
  const goal=G.ents.find(e=>e.type==='goal');Object.assign(G.player,{x:goal.x,y:436,z:2});
  step(800);flush();assert.equal(G.mode,'results',d.id);
}
assert.equal(Store.starCount(save),225);
// Tiefe trennt: Münze daneben wird nicht eingesammelt, Kiste daneben nicht getroffen
startLevel(0);let c=G.ents.find(e=>e.type==='coin');at(c);G.player.z=c.z>0?c.z-2:c.z+2;const n=G.coins;step(1);assert.equal(G.coins,n);
at(c);step(1);assert.equal(G.coins,n+1);
// Flitzer
startLevel(0);step(30);let x0=G.player.x;step(1,{dash:1});step(24);assert(G.player.x-x0>60);
// Zurück zu 2D: keine Reste
D3.want=false;startLevel(0);assert(!D3.on&&depthTest===null&&G.player.z==null);step(60,{r:1});assert(G.player.z==null);
console.log('3D: 75 Level, 225 Schätze, 15 Finales, Tiefe, Flitzer und Rückkehr zu 2D OK');
`);

if (process.argv[2] === 'wege') run(`(${routes})()`);

// Strahlsuche wie in reachability.cjs, aber mit den 3D-Regeln. Die Tiefe wird immer auf die Linie
// gelenkt, auf der Plattformen und Kisten liegen – genau das macht auch ein Spieler.
function routes() {
  D3.want = true;
  let bad = 0;
  for (const d of LEVELS.filter(d => new RegExp(routeFilter).test(d.id))) {
    startLevel(LEVEL_IDS.indexOf(d.id)); G.mode = 'play';
    const world = G.lvl, ent = G.ents;
    const targets = ent.filter(e => ['task', 'star', 'goal', 'boss'].includes(e.type)).sort((a, b) => a.x - b.x);
    const tasks = targets.filter(e => e.type === 'task');
    const rest = ent.filter(e => ['spring', 'mplat', 'ladder', 'wind', 'potion'].includes(e.type));
    const plats = rest.filter(e => e.type === 'mplat'), springs = rest.filter(e => e.type === 'spring'), pots = rest.filter(e => e.type === 'potion');
    G.ents = rest;
    const frames = [];
    for (let n = 0; n < 120 * 65; n++) { plats.forEach(e => updMplat(e, STEP)); frames.push(plats.map(e => ({ x: e.x, y: e.y, mx: e.mx, my: e.my }))); }
    for (const row of world.grid) for (let k = 0; k < row.length; k++) if (row[k] === 'B' && ['11-3', '5-2'].includes(d.id)) row[k] = '.';
    bumpTile = () => {}; fxJump = fxLand = () => {};
    const S = 17, N = 130; let states = [{ p: G.player, goal: 0, walk: false }], max = -Infinity, stuck = 0, finish = false, info = '';
    for (let k = 0; k < frames.length - S && !finish; k += S) {
      const seen = new Map();
      for (const prev of states) {
        for (const ctl of [1, 3, 2, 0, 4, 6]) {
          if (ctl >= 4 && prev.p.x < targets[prev.goal].x - 180 && k % 3) continue;
          let goal = prev.goal; const p = G.player = { ...prev.p };
          for (const q of tasks) for (let y = 0; y < 12; y++) world.grid[y][q.gate] = targets.indexOf(q) < goal ? '.' : 'X';
          if (world.bridge) for (let x = world.bridge; x < world.bridge + 5; x++) world.grid[12][x] = targets.indexOf(tasks.at(-1)) < goal ? 'G' : '.';
          G.mode = 'play'; G.parts = [];
          Input.right = !!(ctl & 1); Input.left = !!(ctl & 4); Input.jump = !!(ctl & 2); Input.jumpP = Input.jump && (!prev.walk || p.onGround);
          for (let j = 0; j < S; j++) {
            frames[k + j].forEach((f, m) => Object.assign(plats[m], f));
            if (pots.length) updateQuest(STEP);
            const tx = (p.x + 13) / T, t = targets[goal];
            const near = t.z != null && Math.abs(t.x - p.x) < 60 && Math.abs(t.y - p.y) < 90;
            const want = near ? t.z : d3Air(tx), dz = clamp(want - p.z, -5 * STEP, 5 * STEP);
            if (!d3Blocked(p, p.z + dz)) p.z += dz;
            updatePlayer(STEP); Input.jumpP = false;
            if (G.mode === 'dying' || p.y > 520) break;
            for (const e of springs) updEntity(e, STEP);
            for (const e of pots) if (overlap(p, e, -5)) collectAction(e);
            if (t.type === 'goal' || t.type === 'boss') { if (p.x > (t.ax1 || t.x)) { finish = true; break; } }
            else if (overlap(p, t, -4)) { if (t.gate) for (let y = 0; y < 12; y++) world.grid[y][t.gate] = '.'; goal++; }
          }
          if (finish) break;
          if (p.y > 520 || G.mode !== 'play') continue;
          const e = targets[goal], dx = e.x - p.x, dy = p.y - e.y;
          let score = goal * 20000 - Math.abs(dx) - Math.max(0, dy) * Math.max(0, 1.3 - Math.abs(dx) / 180) + p.y * -0.14 + Number(p.onGround) * 25;
          if (dx < 0) score += dx;
          const id = [goal, Math.round(p.x / 33), Math.round(p.y / 44), Math.round(p.vy / 340), p.onGround].join('_');
          if (!seen.has(id) || seen.get(id).score < score) seen.set(id, { p, goal, walk: Input.jump, score });
        }
        if (finish) break;
      }
      states = [...seen.values()].sort((a, b) => b.score - a.score).slice(0, N);
      if (!states.length) break;
      const best = states[0]; if (best.score > max + 12) { max = best.score; stuck = k; info = targets[best.goal].type + ' bei ' + targets[best.goal].sx + ' von ' + Math.round(best.p.x / T); }
      if (k - stuck > 1100) break;
    }
    if (!finish) bad++;
    console.log(d.id, finish ? 'OK' : 'KEIN WEG ' + info);
  }
  console.log(bad ? bad + ' Level ohne gefundenen Weg' : 'Wege durch alle geprüften 3D-Level gefunden');
  results.n = bad;
}
if (box.results.n) process.exitCode = 1;
