import test from 'node:test';
import assert from 'node:assert/strict';
import { GameModel, type Vec } from '../src/sim.ts';
import { SPELLS,STAGES,NORMAL_STAGES,HARD_STAGES } from '../src/data.ts';

const directions=[
  {x:1,y:0},{x:1,y:1},{x:0,y:1},{x:-1,y:1},
  {x:-1,y:0},{x:-1,y:-1},{x:0,y:-1},{x:1,y:-1}
];
const idle={x:0,y:0};

test('footfalls follow actual travel across turns and freeze on pause or level-up',()=>{
  const m=new GameModel();
  const p=m.player;
  m.step(.04,{x:1,y:0});
  m.step(.04,{x:-1,y:1});
  assert.ok(Math.abs(p.runDistance-p.speed*.08)<1e-6);
  const distance=p.runDistance;
  m.togglePause();m.step(.05,idle);
  assert.equal(p.runDistance,distance);
  m.togglePause();m.grantXP(m.xpNeed);m.step(.05,{x:1,y:0});
  assert.equal(p.runDistance,distance);
  m.choose(m.options[0]);m.step(.01,idle);
  assert.equal(p.runDistance,0);
});

test('steering against a wall can aim without running in place',()=>{
  const m=new GameModel();
  const p=m.player;
  p.x=36;
  m.step(.025,{x:-1,y:0});
  assert.equal(p.runDistance,1);
  m.step(.025,{x:-1,y:0});
  assert.equal(p.runDistance,0);
  assert.ok(p.steering);
  assert.equal(p.facing,4);
  m.step(.025,{x:-1,y:-1});
  assert.ok(Math.abs(p.runDistance-p.speed*.025/Math.SQRT2)<1e-6);
});

function checkDirection(x:number,y:number,input:Vec){
  const dot=x*input.x+y*input.y;
  assert.ok(dot>0&&Math.abs(x*input.y-y*input.x)<1e-6,
    `expected (${input.x},${input.y}), got (${x},${y})`);
}

test('all eight inputs steer straight shots while guided spells cover the rear',()=>{
  for(const [index,input] of directions.entries()){
    const m=new GameModel();
    m.spells={star:1,flare:1,frost:1,sunwheel:1,prism:1};
    const p=m.player,start={...p};
    m.bossSpawned=true;
    m.spawn('eclipse',{x:p.x-input.x*130,y:p.y-input.y*130});
    m.step(.025,input);
    assert.equal(p.facing,index);
    assert.ok(Math.abs(Math.hypot(p.x-start.x,p.y-start.y)-p.speed*.025)<1e-6);
    for(const id of ['star','flare','frost','sunwheel']){
      const shots=m.bullets.filter(b=>b.spell===id);
      const center=shots[Math.floor(shots.length/2)];
      const guided=id==='frost'||id==='flare';
      checkDirection(center.vx,center.vy,guided?{x:-input.x,y:-input.y}:input);
    }
    const beams=m.fx.filter(f=>f.kind==='beam');
    assert.equal(beams.length,2);
    checkDirection(beams.reduce((s,b)=>s+Math.cos(b.angle),0),beams.reduce((s,b)=>s+Math.sin(b.angle),0),input);
    assert.equal(m.boss!.hp,m.boss!.maxHp);
  }
});

test('changing direction leaves a launched arrow on course and turns the next shot',()=>{
  const m=new GameModel();
  m.spawnTimer=10;
  m.step(.025,{x:1,y:0});
  assert.equal(m.bullets.length,1);
  const arrow=m.bullets[0];
  m.spawn('construct',{x:m.player.x-125,y:m.player.y});
  for(let i=0;i<10;i++)m.step(.025,{x:0,y:-1});
  checkDirection(arrow.vx,arrow.vy,{x:1,y:0});
  assert.equal(m.bullets.length,1);
  for(let i=0;i<17;i++)m.step(.025,{x:0,y:-1});
  checkDirection(m.bullets.at(-1)!.vx,m.bullets.at(-1)!.vy,{x:0,y:-1});
  m.togglePause();
  const frozen={...m.player};
  m.step(.025,{x:1,y:1});
  assert.deepEqual(m.player,frozen);
});

test('evolved volleys and rifts stay centered on a diagonal and deal damage along it',()=>{
  const input={x:-1,y:-1};
  for(const id of ['sunwheel','gravity','prism'] as const){
    const m=new GameModel();
    m.spells={[id]:SPELLS[id].max};m.evolved.add(id);
    const p=m.player;
    m.spawn('construct',{x:p.x+95,y:p.y+95});
    m.spawn('construct',{x:p.x-120,y:p.y-120});
    const [behind,ahead]=m.enemies;
    m.step(.01,input);
    const rays=m.fx.filter(f=>f.kind==='beam'||f.kind==='rift');
    const vectors=[...m.bullets,...rays.map(f=>({vx:Math.cos(f.angle),vy:Math.sin(f.angle)}))];
    checkDirection(vectors.reduce((sum,b)=>sum+b.vx,0),vectors.reduce((sum,b)=>sum+b.vy,0),input);
    for(let i=0;i<14;i++)m.step(.025,input);
    assert.ok(ahead.hp<ahead.maxHp,id);
    assert.equal(behind.hp,behind.maxHp,id);
  }
});

test('idle aim remains west and ignores nearer enemies behind the player',()=>{
  const m=new GameModel();
  m.spawnTimer=10;
  m.player.facing=4;
  const p=m.player;
  m.spawn('construct',{x:p.x+50,y:p.y});
  m.spawn('construct',{x:p.x-210,y:p.y+12});
  m.step(.025,idle);
  assert.equal(p.facing,4);
  assert.equal(m.bullets[0].target,null);
  assert.ok(Math.abs(m.bullets[0].vy)<1e-6);
  assert.ok(m.bullets[0].vx<0);
  const cooldown=m.attackClock('star');
  assert.ok(cooldown.remaining>0&&cooldown.remaining<=cooldown.duration);
});
test('basic attack continues straight even without enemies while standing still',()=>{
  const m=new GameModel();m.spawnTimer=100;m.player.facing=7;
  for(let i=0;i<60;i++)m.step(.025,idle);
  assert.ok(m.bullets.length>0);
  assert.ok(m.bullets.every(b=>b.target===null&&b.vx>0&&b.vy<0&&Math.abs(b.vx+b.vy)<1e-6));
  assert.equal(m.player.facing,7);
});
test('each star grows through five levels again before the next evolution',()=>{
  const m=new GameModel();
  m.spells.frost=5;
  const evolve=()=>{
    m.options=['evolve:frost'];m.phase='upgrade';m.xp=m.xpNeed;
    assert.ok(m.choose('evolve:frost'));
  };
  evolve();assert.equal(m.evolutionRank('frost'),1);
  assert.equal(m.eligible('evolve:frost'),false);
  assert.equal(m.spellStar('frost'),2);assert.equal(m.spells.frost,1);
  assert.equal(m.eligible('frost'),true);
  m.stageIndex=5;assert.equal(m.eligible('evolve:frost'),false);
  m.spells.frost=5;evolve();
  assert.equal(m.evolutionRank('frost'),2);
  assert.equal(m.spells.frost,1);assert.equal(m.spellStar('frost'),3);
  m.spells.frost=5;assert.equal(m.eligible('evolve:frost'),false);
});
test('difficulty tiers leave room for three, five and seven stars',()=>{
 for(const [stages,limit] of [[STAGES,3],[NORMAL_STAGES,5],[HARD_STAGES,7]] as const){
  const m=new GameModel(12,stages);m.stageIndex=stages.length-1;
  for(let star=1;star<limit;star++){
   m.spells.frost=5;m.options=['evolve:frost'];m.phase='upgrade';m.xp=m.xpNeed;
   assert.ok(m.choose('evolve:frost'));assert.equal(m.spellStar('frost'),star+1);assert.equal(m.spells.frost,1);
  }
  m.spells.frost=5;assert.equal(m.eligible('evolve:frost'),false);assert.equal(m.starLimit(),limit);
 }
});

test('level reset at evolution preserves actual damage before new level growth',()=>{
 const hit=(rank:number,level:number)=>{
  const m=new GameModel();m.spawnTimer=999;m.spells={garden:level};m.evolutionRanks.garden=rank;
  m.spawn('construct',{x:m.player.x+80,y:m.player.y});m.enemies[0].hp=1000;
  m.step(.01,{x:0,y:0});return 1000-m.enemies[0].hp;
 };
 assert.equal(hit(0,5),hit(1,1));assert.ok(hit(1,2)>hit(1,1));assert.equal(hit(1,5),hit(2,1));
});

test('evolution grows actual volleys and areas within fixed budgets',()=>{
  for(const rank of [0,1,5,10]){
    for(const id of ['frost','butterfly','sunwheel','prism','gravity','orbit','garden','flare'] as const){
      const m=new GameModel();
      m.spawnTimer=100;m.spells={[id]:5};
      m.evolutionRanks[id]=rank;
      if(rank)m.evolved.add(id);
      m.step(.01,{x:1,y:0});
      const growth=m.spellGrowth(id);
      if(['frost','butterfly','sunwheel'].includes(id))assert.equal(m.bullets.length,growth.count);
      if(id==='orbit')assert.equal(m.blades.length,growth.count);
      if(id==='garden')assert.equal(m.gardens[0].radius,growth.radius);
      if(id==='prism'||id==='gravity')assert.equal(m.fx.filter(f=>f.kind==='beam'||f.kind==='rift').length,growth.count);
      assert.ok(growth.count<=13);
    }
  }
  const m=new GameModel();
  assert.equal(m.spellGrowth('frost',0).count,3);
  assert.equal(m.spellGrowth('frost',10).count,13);
  assert.equal(m.spellGrowth('garden',10).radius,175);
  assert.equal(m.spellGrowth('flare',10).radius,225);
});
