import test from 'node:test';
import assert from 'node:assert/strict';
import { GameModel } from '../src/sim.ts';
import { Field, itemKinds, type ItemKind } from '../src/field.ts';
import { STAGES, SPELLS } from '../src/data.ts';

const idle={x:0,y:0};
function sandbox(){
  const m=new GameModel();
  m.spells={};m.spawnTimer=200;m.field.items=[];
  return m;
}
function take(m:GameModel,kind:ItemKind){
  const {x,y}=m.player;
  m.field.items.push({x,y,kind});
  m.step(.025,idle);
}
test('items drop at the kill location below one percent',()=>{
 const f=new Field(),pos={x:50,y:65};
 f.tick(200);f.drop(pos,()=>.01);assert.equal(f.items.length,0);
 f.drop(pos,()=>0);assert.deepEqual(f.items,[{...pos,kind:'potion'}]);
});
test('full HP consumes potion without affecting kill XP',()=>{
 const m=sandbox();take(m,'potion');
 assert.equal(m.field.items.length,0);assert.equal(m.xp,0);assert.equal(m.phase,'playing');
});
test('kill XP scales with the stage and includes boss experience',()=>{
 const m=sandbox();m.stageIndex=5;
 m.spawn('wisp',{x:m.player.x+200,y:m.player.y});m.enemies[0].hp=0;
 m.step(.025,idle);
 assert.equal(m.kills,1);assert.equal(m.xp,8);
 m.spawn('eclipse',{x:m.player.x+400,y:m.player.y});m.boss!.hp=0;
 m.step(.025,idle);
 assert.equal(m.kills,2);assert.equal(m.xp,113);assert.equal(m.phase,'upgrade');
});
test('thunder hits only enemies in its radius, stuns mobs and slows bosses',()=>{
 const m=sandbox(),{x,y}=m.player;
 m.spells.thunder=1;
 m.spawn('construct',{x:x-80,y});m.spawn('construct',{x:x+250,y});m.spawn('eclipse',{x,y:y+100});
 const [near,far,boss]=m.enemies;
 m.step(.025,idle);
 assert.ok(near.hp<near.maxHp&&near.stun>0);
 assert.equal(far.hp,far.maxHp);assert.ok(boss.slow>0&&boss.stun===0);
 assert.ok(m.fx.some(f=>f.spell==='thunder'));assert.ok(m.sounds.includes('thunder'));
});
test('field buffs freeze, refresh and expire',()=>{
  const m=sandbox();
  take(m,'boots');
  for(let i=0;i<30;i++)m.step(.05,idle);
  assert.ok(m.field.buffs.boots<12);assert.equal(m.xp,0);
  take(m,'boots');assert.equal(m.field.buffs.boots,12);
  m.togglePause();m.step(.05,idle);
  assert.equal(m.field.buffs.boots,12);m.togglePause();
  for(let i=0;i<241;i++)m.step(.05,idle);
  assert.equal(m.field.buffs.boots,0);
});
test('ward prevents contact, boots and gauntlet scale movement and damage without passive changes',()=>{
  const m=sandbox(),p=m.player;
  take(m,'ward');take(m,'boots');take(m,'fury');
  const {x,y}=p;m.spells.star=1;
  m.spawn('construct',{x:x+22,y});
  m.step(.05,{x:1,y:0});
  assert.equal(p.hp,100);assert.ok(Math.abs(p.x-x-p.speed*1.35*.05)<1e-6);
  assert.equal(m.enemies[0].hp,23);
  assert.deepEqual(m.passives,{});
});
test('bomb kills nearby enemies and leaves distant enemies untouched',()=>{
  const m=sandbox(),{x,y}=m.player;
  for(const d of [60,220,490])m.spawn('construct',{x:x+d,y});
  take(m,'bomb');
  assert.equal(m.kills,2);assert.equal(m.enemies.length,1);
  assert.equal(m.xp,18);
 assert.ok(m.sounds.includes('bomb'));assert.ok(m.fx.some(f=>f.spell==='bomb'));
});
test('walking advances with real pursuit and freezes with stun and pause',()=>{
  for(const kind of ['wisp','construct','eclipse'] as const){
    const m=sandbox(),{x,y}=m.player;
    m.spawn(kind,{x:x+175,y});
    const e=m.enemies[0],start=e.x;
    m.step(.025,idle);
    assert.equal(e.left,true);assert.equal(e.moving,true);
    const d=e.stride;assert.ok(Math.abs(d-(start-e.x))<1e-8);
    e.stun=.5;m.step(.025,idle);
    assert.equal(e.stride,d);assert.equal(e.moving,false);
    m.togglePause();m.step(.025,idle);assert.equal(e.stride,d);
  }
});
test('butterflies split targets, turn behind the player, reacquire and evolve to three',()=>{
  const m=sandbox(),{x,y}=m.player;
  m.spells.butterfly=1;
  m.spawn('construct',{x:x-265,y:y-60});m.spawn('construct',{x:x-280,y:y+75});
  m.step(.025,{x:1,y:0});
  assert.equal(new Set(m.bullets.map(b=>b.target)).size,2);
  const remaining=m.enemies[1];m.enemies[0].hp=0;
  m.step(.025,idle);
  assert.ok(m.bullets.every(b=>b.target===remaining.id));
  for(let i=0;i<42;i++)m.step(.025,idle);
  assert.ok(remaining.hp<remaining.maxHp);
  const evolved=sandbox();evolved.spells.butterfly=5;evolved.evolved.add('butterfly');
  evolved.step(.025,{x:1,y:0});assert.equal(evolved.bullets.length,3);
});
test('garden follows the player continuously, damages nearby enemies and freezes on pause',()=>{
  const m=sandbox(),{x,y}=m.player;
  m.spells.garden=1;
  m.spawn('construct',{x:x+80,y});m.spawn('construct',{x:x+380,y});
  const [inside,outside]=m.enemies;
  inside.hp=500;inside.stun=outside.stun=100;
  m.step(.025,idle);
  const plot=m.gardens[0];
  assert.equal(inside.hp,500-SPELLS.garden.damage);
  m.step(.025,{x:1,y:0});assert.equal(plot.x,m.player.x);assert.equal(plot.y,m.player.y);
  for(let i=0;i<200;i++)m.step(.025,idle);
  assert.equal(m.gardens.length,1);assert.ok(inside.hp<500-7*SPELLS.garden.damage);
  assert.equal(outside.hp,outside.maxHp);
  m.togglePause();const age=plot.age,hp=inside.hp;m.step(.05,{x:1,y:0});
  assert.equal(plot.age,age);assert.equal(inside.hp,hp);
});
test('evolved garden roots ordinary foes and only slows bosses',()=>{
  const m=sandbox(),{x,y}=m.player;
  m.spells.garden=5;m.player.facing=0;m.evolved.add('garden');
  m.spawn('construct',{x:x+80,y});m.spawn('eclipse',{x:x+100,y});
  m.enemies[0].hp=500;m.step(.025,idle);
  assert.equal(m.gardens[0].radius,SPELLS.garden.evolvedRadius);
  assert.ok(m.enemies[0].stun>0);assert.ok(m.boss!.slow>0);assert.equal(m.boss!.stun,0);
});
test('chain lightning acquires behind the player and hits each reachable enemy only once',()=>{
  const m=sandbox(),{x,y}=m.player;
  m.spells.chain=1;m.player.facing=0;
  for(const dx of [-80,-220,-360,-500,-640,-780]){
    m.spawn('construct',{x:x+dx,y});
    m.enemies.at(-1)!.hp=m.enemies.at(-1)!.maxHp=500;
  }
  m.spawn('construct',{x:x+150,y:y+450});
  m.step(.025,idle);
  assert.deepEqual(m.enemies.slice(0,6).map(e=>500-e.hp),[38,38,38,38,38,0]);
  assert.equal(m.enemies.at(-1)!.hp,m.enemies.at(-1)!.maxHp);
  assert.equal(m.fx.filter(f=>f.kind==='chain').length,5);
  assert.ok(m.sounds.includes('chain'));assert.equal(m.player.facing,0);
  assert.ok(m.attackClock('chain').remaining>0);
});
test('chain evolution extends the actual chain and waits for a target without spending cooldown',()=>{
  const m=sandbox(),{x,y}=m.player;m.spells.chain=5;m.evolved.add('chain');
  m.step(.025,idle);assert.equal(m.attackClock('chain').remaining,0);
  for(let i=0;i<7;i++){
    m.spawn('construct',{x:x+50+i*110,y});m.enemies.at(-1)!.hp=1000;
  }
  m.step(.025,idle);
  assert.equal(m.fx.filter(f=>f.kind==='chain').length,6);
  assert.equal(m.enemies.filter(e=>e.hp<1000).length,6);
});

test('chain branches back from a dead end and catches a boss before nearby mobs',()=>{
 const m=sandbox(),{x,y}=m.player;m.spells.chain=1;
 for(const [dx,dy] of [[100,0],[320,0],[100,220]]){
  m.spawn('construct',{x:x+dx,y:y+dy});m.enemies.at(-1)!.hp=1000;
 }
 m.step(.025,idle);
 assert.ok(m.enemies.every(e=>e.hp<1000));
 const branches=m.fx.filter(f=>f.kind==='chain');
 assert.equal(branches.length,3);assert.equal(branches[2].x,x+100);
 const boss=sandbox();boss.spells.chain=1;
 boss.spawn('construct',{x:boss.player.x+50,y:boss.player.y});
 boss.spawn('eclipse',{x:boss.player.x+460,y:boss.player.y});
 const b=boss.boss!;boss.step(.025,idle);
 assert.ok(b.hp<b.maxHp);
 assert.ok(boss.fx.find(f=>f.kind==='chain')!.r>400);
});
test('chain waits for a visible target in a narrow portrait viewport',()=>{
 const m=sandbox();m.viewWidth=240;m.viewHeight=700;m.spells.chain=1;
 m.spawn('construct',{x:m.player.x+300,y:m.player.y});
 m.step(.025,idle);assert.equal(m.attackClock('chain').remaining,0);
 assert.equal(m.fx.filter(f=>f.kind==='chain').length,0);
 m.spawn('construct',{x:m.player.x+110,y:m.player.y});
 m.step(.025,idle);assert.ok(m.attackClock('chain').remaining>0);
});
