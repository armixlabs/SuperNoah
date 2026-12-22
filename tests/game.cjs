// Run with node tests/game.cjs. No browser profile or external dependencies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const storage = new Map(),
  pending = [];
const element = {
  addEventListener() {},
  getContext() {},
  style: {},
  classList: { add() {}, remove() {}, toggle() {} },
};
let results;
const sandbox = vm.createContext({
  assert,
  console,
  performance,
  document: {
    ...element,
    getElementById() {
      return element;
    },
    querySelector() {
      return element;
    },
  },
  window: element,
  localStorage: {
    getItem: (k) => storage.get(k),
    setItem: (k, v) => storage.set(k, v),
    removeItem: (k) => storage.delete(k),
  },
  Sfx: { music() {}, speak() {}, play() {} },
  UI: {
    touchOn: () => false,
    onLevelStart() {},
    showResults(r) {
      results = r;
    },
  },
  setTimeout(fn) {
    pending.push(fn);
  },
  flush() {
    while (pending.length) pending.shift()();
  },
});
for (const [, file] of fs
  .readFileSync(path.join(root, 'index.html'), 'utf8')
  .matchAll(/<script src="(js\/[^"]+)"/g)) {
  if (!['js/audio.js', 'js/ui.js'].includes(file))
    vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
}
const run = (code) => vm.runInContext(code, sandbox);
run(`
assert.equal(WORLDS.length,15);
assert.equal(LEVELS.length,75);
assert.equal(new Set(LEVEL_IDS).size,75);
const old=Store.parseImport(JSON.stringify({app:'SuperNoah',version:1,coins:42,levels:{'1-3':{done:true,stars:[true,false,true],best:21}},owned:['dino'],outfit:'dino'}));
assert.equal(old.coins,42);assert.equal(old.outfit,'dino');
assert.equal(old.levels['1-5'].best,21);assert(!old.levels['1-3']);assert(Store.isUnlocked(old,5));
assert.equal(Store.starCount(Store.parseImport(JSON.stringify(old))),2);
const save=Store.create(0,'Test');
const layouts=new Set();
function step(n,keys=''){
  Object.assign(Input,{right:keys.includes('r'),left:keys.includes('l'),jump:keys.includes('j'),jumpP:keys.includes('j'),spray:keys.includes('x'),sprayP:keys.includes('x')});
  for(let i=0;i<n;i++){update(STEP);clearEdges();if(G.mode==='results'||G.mode==='bonus')break}
}
function moveTo(e){Object.assign(G.player,{x:e.x+2,y:e.y,vx:0,vy:0,inv:2,ride:null})}
// Die neuen Finales: Aufgabe lösen, dabei zählt weder Wasser noch ein Sprung auf den Kopf.
function playFinale(b,id){
 const hp=b.hp;damageBoss(b,0.25,false);assert.equal(b.hp,hp,id);
 for(let n=0;n<14400&&b.state!=='dead';n++){
   if(G.prize)moveTo(G.prize);
   else if(G.held&&b.state==='roar'&&b.onGround){
     const side=b.x>(b.ax1+b.ax2)/2?-1:1;
     b.face=side;Object.assign(G.player,{x:b.x+b.w/2+side*210,y:436,vx:0,vy:0,facing:-side});step(1,'x');assert(b.fruit||b.hp<hp,id);
   }
   G.player.inv=2;step(1);
 }
}
for(const [i,d] of LEVELS.entries()){
 assert.equal(d.id,(Math.floor(i/5)+1)+'-'+(i%5+1));
 assert.equal(!!d.boss,i%5===4);
 assert.equal(!!d.ride,i%5===2);
 assert(Store.isUnlocked(save,i));
 if(i<74)assert(!Store.isUnlocked(save,i+1));
 startLevel(i);
 const l=G.lvl;
 const shape=JSON.stringify([l.grid,l.ents.filter(e=>e.type!=='sign')]);
 assert(!layouts.has(shape),'Duplicate layout '+d.id);
 layouts.add(shape);
 assert.equal(l.starTotal,3,d.id);
 assert.equal(l.ents.filter(e=>e.type==='goal').length,1);
 assert.equal(l.ents.filter(e=>e.type==='boss').length,d.boss?1:0);
 if(d.mission)assert.equal(l.ents.filter(e=>e.type==='task').length,3,d.id);
 for(const e of l.ents){
   assert(e.x>=0&&e.x<l.w&&e.y>=0&&e.y<14,d.id+' '+JSON.stringify(e));
   if(['star','task','goal','check','secret','potion'].includes(e.type))
    assert(!isSolidChar(l.grid[e.y][e.x]),d.id+' '+JSON.stringify(e));
 }
 step(72,'r');assert(G.player.x>100);
 for(const e of G.ents.filter(e=>e.type==='task')){
   moveTo(e);step(1);
   assert.equal(tileAt(e.gate,11),'.',d.id);
 }
 if(d.boss){
   const b=G.boss;
   G.player.vx=0;G.player.x=b.ax1+90;step(205);
   assert(b.active&&(G.prize||FINALES[b.kind]),d.id);
   if(FINALES[b.kind])playFinale(b,d.id);
   else for(let j=0;j<b.maxHp&&b.hp>0;j++){assert(G.prize,d.id+' '+j+' '+b.hp+' '+G.mode);moveTo(G.prize);step(2)}
   assert.equal(b.state,'dead',d.id);flush();assert.equal(tileAt(b.gateCol,10),'.');
 }
 for(const e of G.ents.filter(e=>e.type==='star')){moveTo(e);step(1)}
 assert(G.stars.every(Boolean),d.id);
 const goal=G.ents.find(e=>e.type==='goal');G.player.x=goal.x;G.player.y=436;
 step(800);flush();assert.equal(G.mode,'results',d.id);
 assert.equal(Store.starCount(save),3*(i+1),d.id);
}
assert.equal(lightCount(save),15);assert(save.ending);
save.decor=[0,3];const copy=Store.parseImport(JSON.stringify(save));
assert.equal(Store.starCount(copy),225);assert.equal(copy.decor.length,2);
Store.create(1,'Noah');startLevel(0);step(140,'r');assert.equal(G.coins,4);
for(let j=0;j<2;j++){killPlayer('fall');step(185)}
assert.equal(G.fails,2);activateAssist();assert(G.help);
startLevel(0);const secret=G.ents.find(e=>e.type==='secret');moveTo(secret);step(1);
assert.equal(G.mode,'bonus');updateBonus(11);assert.equal(G.mode,'play');
startLevel(9*5+2);step(120,'rj');assert(G.player.x>200);
startLevel(52);G.player.x=16*T;step(90,'rx');assert.equal(tileAt(18,11),'.');
startLevel(35);G.player.x=24*T;step(81,'r');assert(G.player.small);step(120,'r');assert(!G.player.small);
startLevel(21);G.player.x=63*T;step(125,'j');assert.equal(tileAt(63,6),'.');
G.coop=true;startLevel(0);step(1);G.buddy.x=90;G.buddy.y=440;step(1);hurtPlayer(130);assert.equal(G.player.hearts,3);
G.coop=false;

// Kostüme mit Fähigkeiten
const wear=id=>{Store.current().outfit=id};
const put=(x,y,o={})=>Object.assign(G.player,{x,y,vx:0,vy:0,onGround:false,coyote:0,inv:0,ride:null},o);
wear('ritter');startLevel(0);assert.equal(G.player.hearts,4);
const fallSpeed=id=>{wear(id);startLevel(0);G.ents=[];put(200,40);step(40,'j');return G.player.vy};
assert(fallSpeed('astronaut')<=130);assert(fallSpeed('feuerwehr')>300);
const airJump=id=>{wear(id);startLevel(0);G.ents=[];put(200,200,{airJump:true});step(1,'j');return G.player.vy};
assert(airJump('roboter')<0);assert(airJump('feuerwehr')>0);
const brick=id=>{wear(id);startLevel(0);G.ents=[];G.lvl.grid[9][5]='B';put(207,100);step(60);return tileAt(5,9)};
assert.equal(brick('dino'),'.');assert.equal(brick('feuerwehr'),'B');
const topSpeed=(id,level)=>{wear(id);startLevel(level);G.ents=[];for(const r of G.lvl.grid.slice(0,12))r.fill('.');G.lvl.grid[12].fill('G');step(260,'r');return G.player.vx};
assert(topSpeed('polizei',0)>topSpeed('feuerwehr',0)*1.2);
assert(topSpeed('taucher',20)>topSpeed('feuerwehr',20)*1.2);
const slide=id=>{topSpeed(id,15);step(30);return G.player.vx};
assert.equal(slide('eis'),0);assert(slide('feuerwehr')>100);
const lavaDip=id=>{wear(id);startLevel(1);G.ents=[];put(17*T,490);step(6);return G.mode};
assert.equal(lavaDip('feuerwehr'),'dying');assert.equal(lavaDip('lava'),'play');
put(17*T,490,{lavaT:0});step(6);assert.equal(G.mode,'dying');
wear('gold');startLevel(0);const far=G.ents.find(e=>e.type==='coin');G.ents=[far];put(far.x-90,far.y);G.lvl.phys={...G.lvl.phys,g:0};step(60);assert.equal(G.coins,1);
wear('feuerwehr');

// Jede der Welten 10 bis 15 hat ihren eigenen Gegner, auf festem Boden.
for(const [w,kind] of Object.entries(FOES)){
 let n=0;
 for(const l of [1,2,4,5]){startLevel(w*5+l-1);const f=G.ents.filter(e=>e.type==='foe');assert(f.every(e=>e.kind===kind&&tileAt(e.sx,12)==='G'));n+=f.length}
 assert(n>=8,'Zu wenige Gegner in Welt '+(+w+1)+': '+n);
}
const arena=kind=>{startLevel(Object.values(FOES).indexOf(kind)*5+45);G.ents=[];G.drops=[];for(const r of G.lvl.grid.slice(0,12))r.fill('.');G.lvl.grid[12].fill('G');const e=spawn({type:'foe',kind,x:12,y:kind==='cloud'?8:11});G.ents.push(e);return e};
let f=arena('crab');put(f.x,f.y-80);step(60);assert(f.dead);
f=arena('drill');put(f.x-150,436);step(420);assert.equal(G.player.hearts,2);
f=arena('monkey');put(f.x-200,436);for(let j=0;j<500&&!G.coins;j++){const b=G.shots[0];step(1,b&&b.vy>0&&b.x>G.player.x+40?'r':'')}assert(G.coins>=2);assert.equal(G.player.hearts,3);
f=arena('ghost');put(f.x-200,436,{facing:1});let gx=f.x;step(60);assert.equal(f.x,gx);G.player.facing=-1;step(60);assert(f.x<gx-20);
f=arena('gummy');put(f.x+8,f.y-90);let high=999;for(let j=0;j<120;j++){step(1);high=Math.min(high,G.player.y)}assert(high<250);assert.equal(G.player.hearts,3);
f=arena('cloud');put(f.x+50,f.y-70);step(150);assert.equal(G.player.ride,f);
f=arena('cloud');put(f.x+50,436);for(let j=0;j<500;j++){G.player.x=f.x+43;step(1)}assert(G.player.hearts<3);
`);
assert(results.ending);
console.log('75 levels, 225 treasure pickups, 15 finales, unlocks, migration, bonus, special actions, costumes and foes OK');
