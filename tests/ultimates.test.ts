import test from 'node:test';
import assert from 'node:assert/strict';
import { GameModel } from '../src/sim.ts';
import { ULTIMATES, ultimateIds, type UltimateId } from '../src/ultimates.ts';

const idle={x:0,y:0};
function game(id:UltimateId){
  const m=new GameModel();
  m.learned.push(id);
  m.ultimateId=id;m.spells={};m.spawnTimer=100;m.bossSpawned=true;
  return m;
}
test('learned ultimates cost no points, overlap and keep independent cooldowns',()=>{
 const m=game('meteor');assert.ok(m.awaken());
 assert.equal(m.canAwaken('meteor'),false);assert.equal(m.canAwaken('storm'),false);
 m.learned.push('storm');assert.ok(m.canAwaken('storm'));
 m.ultimateId='storm';assert.ok(m.awaken());
 assert.deepEqual(m.activeUltimates.map(u=>u.id),['meteor','storm']);
 assert.equal(m.ultimateCooldown('meteor'),ULTIMATES.meteor.cooldown);assert.equal(m.ultimateCooldown('storm'),ULTIMATES.storm.cooldown);
 assert.equal(m.canAwaken('storm'),false);
 m.step(.05,idle);
 assert.equal(m.ultimateCooldown('meteor'),ULTIMATES.meteor.cooldown-.05);assert.equal(m.ultimateCooldown('storm'),ULTIMATES.storm.cooldown-.05);
});
for(const id of ultimateIds)test(id+' runs on combat time, respects cooldown and can be reused',()=>{
  const m=game(id),u=ULTIMATES[id];
  assert.ok(m.awaken());
  assert.ok(u.cooldown>=28&&u.cooldown>u.duration);
  m.togglePause();m.step(.05,idle);
  assert.equal(m.activeUltimate?.age,0);
  assert.equal(m.awakenCooldown,u.cooldown);
  m.togglePause();
  for(let i=0;i<u.duration*20;i++)m.step(.05,idle);
  assert.equal(m.activeUltimate,undefined);
  assert.equal(m.awaken(),false);
  for(let i=0;i<(u.cooldown-u.duration)*20+1;i++)m.step(.05,idle);
  assert.ok(m.awaken());
});

test('overlapping defensive ultimates use the strongest reduction, not multiplied immunity',()=>{
 const m=game('sun');m.learned.push('bastion');m.awaken();m.ultimateId='bastion';m.awaken();
 m.spawn('construct',{x:m.player.x+5,y:m.player.y});m.enemies[0].hp=100000;
 m.step(.05,idle);assert.equal(m.player.hp,96);
});
test('black hole pulls regular enemies, respects boss position and expires on stage change',()=>{
  const m=game('void'),{x,y}=m.player;
  m.spawn('eclipse',{x:x+70,y});
  m.spawn('construct',{x:x+230,y});
  const [boss,mob]=m.enemies;
  m.awaken();m.step(.05,idle);
  assert.ok(mob.x<x+210);
  assert.ok(boss.hp<boss.maxHp&&boss.stun===0&&boss.x>x+65);
  boss.hp=0;m.step(.01,idle);if(m.options.length)m.choose(m.options[0]);assert.ok(m.advanceStage());
  assert.equal(m.stageIndex,1);assert.equal(m.activeUltimate,undefined);
  assert.ok(m.awakenCooldown>0);
});
test('meteor prioritizes boss over closest enemy and deals splash damage',()=>{
  const m=game('meteor'),{x,y}=m.player;
  for(const d of [15,340])m.spawn('construct',{x:x+d,y});
  m.spawn('eclipse',{x:x+400,y});
  const [near,splash,boss]=m.enemies;
  m.awaken();
  for(let i=0;i<4;i++)m.step(.05,idle);
  assert.equal(splash.hp,splash.maxHp);assert.equal(boss.hp,boss.maxHp);
  m.step(.05,idle);
  assert.equal(near.hp,near.maxHp);assert.ok(splash.hp<=0&&boss.hp<boss.maxHp);
});
test('black hole gathers enemies before crushing them, and meteor targets the gathered pack',()=>{
 const m=game('void'),{x,y}=m.player;
 for(const offset of [-45,0,45])m.spawn('construct',{x:x+200,y:y+offset});
 m.spawn('eclipse',{x:x+550,y});
 const [a,b,c,boss]=m.enemies;
 for(const e of [a,b,c])e.hp=e.maxHp=500;
 m.awaken();
 assert.equal(a.hp,500);
 for(let i=0;i<10;i++)m.step(.05,idle);
 assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<20);
 assert.equal(a.hp,500);
 const center={...m.activeUltimate!.center},bossHp=boss.hp;
 m.learned.push('meteor');m.ultimateId='meteor';m.awaken();
 assert.deepEqual(m.activeUltimate!.strikes,[center]);
 for(let i=0;i<5;i++)m.step(.05,idle);
 assert.ok([a,b,c].every(e=>e.hp<500));
 assert.equal(boss.hp,bossHp);
});
test('meteor holds the landing point and applies each of the twelve impacts only once',()=>{
 const m=game('meteor'),{x,y}=m.player;
 m.spawn('construct',{x:x+180,y});
 const e=m.enemies[0];e.hp=e.maxHp=10000;e.stun=10;
 m.awaken();
 e.x=x+465;
 for(let i=0;i<120;i++)m.step(.05,idle);
 assert.equal(e.hp,10000-11*ULTIMATES.meteor.damage);
});
test('prominence follows the player and reduces contact damage',()=>{
  const m=game('sun'),{x,y}=m.player;
  m.spawn('construct',{x:x+5,y});m.awaken();m.step(.05,{x:1,y:0});
  assert.equal(m.player.hp,95);
  assert.equal(m.activeUltimate?.center.x,m.player.x);
});
test('lightning stuns up to ten separate targets',()=>{
  const m=game('storm'),{x,y}=m.player;
 for(let i=0;i<12;i++)m.spawn('construct',{x:x+25+i*12,y});
 m.awaken();assert.equal(m.enemies.filter(e=>e.stun>0).length,10);
 assert.equal(m.activeUltimate?.strikes.length,10);
});
test('ice stops contact, slows boss, shatters at timeout',()=>{
  const m=game('ice'),{x,y}=m.player;
  m.spawn('construct',{x:x+4,y});m.spawn('eclipse',{x:x+280,y});
  const [mob,boss]=m.enemies;
  mob.hp=500;
  m.awaken();m.step(.05,idle);
  assert.ok(boss.slow>0&&boss.stun===0);
  assert.equal(m.player.hp,100);
  for(let i=1;i<119;i++)m.step(.05,idle);
  assert.equal(mob.x,x+4);assert.equal(mob.hp,280);
  m.step(.05,idle);assert.ok(mob.hp<=0);
});

test('celestial swords pierce a row once per volley and follow new movement on the next volley',()=>{
  const m=game('blade'),p=m.player;
  m.step(.01,{x:1,y:0});
  for(const dx of [-80,45,270,720]){
    m.spawn('construct',{x:p.x+dx,y:p.y});
    m.enemies.at(-1)!.hp=300;
  }
  assert.ok(m.awaken());
  assert.equal(m.bullets.length,3);
  assert.equal(m.bullets[1].vy,0);
  for(let i=0;i<10;i++)m.step(.025,{x:0,y:-1});
  assert.deepEqual(m.enemies.map(e=>e.hp),[300,205,205,300]);
  for(let i=0;i<10;i++)m.step(.025,{x:0,y:-1});
  assert.equal(m.bullets.length,3);
  assert.ok(m.bullets.every(b=>b.spell==='blade'&&b.vy<0));
});
test('idle celestial swords aim at the boss and emit ten volleys in five seconds',()=>{
  const m=game('blade'),{x,y}=m.player;
  m.spawn('construct',{x:x-160,y});
  m.spawn('eclipse',{x:x+400,y});
  m.awaken();
  assert.ok(m.bullets.every(b=>b.vx>0));
  for(let i=0;i<200;i++)m.step(.025,idle);
  assert.equal(m.sounds.filter(s=>s==='ult-slice').length,9);
  assert.equal(m.activeUltimate,undefined);
  assert.equal(m.bullets.length,0);
  assert.ok(m.boss!.hp<m.boss!.maxHp);
});
