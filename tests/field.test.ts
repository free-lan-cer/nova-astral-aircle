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
test('full HP consumes potion and crystal grants eight XP',()=>{
 const m=sandbox();take(m,'potion');take(m,'nova');
 assert.equal(m.field.items.length,0);assert.equal(m.xp,8);assert.equal(m.phase,'playing');
});
test('vacuum attracts distant gems and buffs freeze, refresh and expire',()=>{
  const m=sandbox();
  m.gems=[{id:500,x:55,y:74,value:4}];
  take(m,'vacuum');
  for(let i=0;i<30;i++)m.step(.05,idle);
  assert.equal(m.gems.length,0);assert.equal(m.xp,4);
  take(m,'vacuum');assert.equal(m.field.buffs.vacuum,8);
  m.togglePause();m.step(.05,idle);
  assert.equal(m.field.buffs.vacuum,8);m.togglePause();
  for(let i=0;i<161;i++)m.step(.05,idle);
  assert.equal(m.field.buffs.vacuum,0);
});
test('ward prevents contact, boots and gauntlet scale movement and damage without passive changes',()=>{
  const m=sandbox(),p=m.player;
  take(m,'ward');take(m,'boots');take(m,'fury');
  const {x,y}=p;m.spells.star=1;
  m.spawn('construct',{x:x+22,y});
  m.step(.05,{x:1,y:0});
  assert.equal(p.hp,100);assert.ok(Math.abs(p.x-x-p.speed*1.35*.05)<1e-6);
  assert.equal(m.enemies[0].hp,68-28*1.5);
  assert.deepEqual(m.passives,{});
});
test('bomb kills nearby enemies and leaves distant enemies untouched',()=>{
  const m=sandbox(),{x,y}=m.player;
  for(const d of [60,220,490])m.spawn('construct',{x:x+d,y});
  take(m,'bomb');
  assert.equal(m.kills,2);assert.equal(m.enemies.length,1);
  assert.equal(m.gems.length,2);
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
test('garden stays planted, hits six times, respects area and ends after three seconds',()=>{
  const m=sandbox(),{x,y}=m.player;
  m.spells.garden=1;m.player.facing=0;
  m.spawn('construct',{x:x+210,y});m.spawn('construct',{x:x+380,y});
  const [inside,outside]=m.enemies;
  inside.hp=500;inside.stun=outside.stun=10;
  m.step(.025,idle);
  const plot=m.gardens[0];
  for(let i=1;i<120;i++)m.step(.025,{x:-1,y:0});
  assert.equal(plot.x,x+210);assert.equal(inside.hp,500-6*SPELLS.garden.damage);
  assert.equal(outside.hp,outside.maxHp);assert.equal(m.gardens.length,0);
});
test('evolved garden roots ordinary foes and only slows bosses',()=>{
  const m=sandbox(),{x,y}=m.player;
  m.spells.garden=5;m.player.facing=0;m.evolved.add('garden');
  m.spawn('construct',{x:x+200,y});m.spawn('eclipse',{x:x+340,y});
  m.enemies[0].hp=500;m.step(.025,idle);
  assert.equal(m.gardens[0].radius,SPELLS.garden.evolvedRadius);
  assert.ok(m.enemies[0].stun>0);assert.ok(m.boss!.slow>0);assert.equal(m.boss!.stun,0);
});
