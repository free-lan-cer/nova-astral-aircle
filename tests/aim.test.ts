import test from 'node:test';
import assert from 'node:assert/strict';
import { GameModel, type Vec } from '../src/sim.ts';
import { SPELLS } from '../src/data.ts';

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

test('all eight inputs steer the mage and her shots even with a boss behind',()=>{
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
      checkDirection(center.vx,center.vy,input);
    }
    const beam=m.fx.filter(f=>f.kind==='beam')[1];
    checkDirection(Math.cos(beam.angle),Math.sin(beam.angle),input);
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
  for(const id of ['star','frost','sunwheel','gravity','prism'] as const){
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

test('releasing movement retains the last facing until an automatic cast can aim',()=>{
  const m=new GameModel();
  m.spawnTimer=10;
  m.step(.01,{x:-1,y:0});
  m.step(.01,idle);
  assert.equal(m.player.facing,4);
  const p=m.player;
  m.spawn('wisp',{x:p.x+200,y:p.y+200});
  for(let i=0;i<27;i++)m.step(.025,idle);
  assert.equal(p.facing,1);
  const arrow=m.bullets.at(-1)!;
  assert.equal(arrow.target,m.enemies[0].id);
  checkDirection(arrow.vx,arrow.vy,{x:1,y:1});
});
