import test from 'node:test';
import assert from 'node:assert/strict';
import {GameModel} from '../src/sim.ts';
import {HARD_STAGES} from '../src/data.ts';
import {Barrage,SHOT_LIMIT} from '../src/barrage.ts';

const idle={x:0,y:0};
function fight(){
 const m=new GameModel();
 m.spells={};m.spawnTimer=999;m.bossSpawned=true;m.stageTime=60;
 m.spawn('eclipse',{x:m.player.x-320,y:m.player.y});
 return m;
}
function advance(m:GameModel,n:number,dir=idle){
 for(let i=0;i<n;i++)m.step(.025,dir);
}
test('the fan warns first, locks its aim, and a sidestep clears the centre shot',()=>{
 const still=fight(),moving=fight();
 for(const m of [still,moving]){
  advance(m,28);
  assert.ok(m.barrage.charge);
  assert.equal(m.barrage.shots.length,0);
 }
 advance(still,84);
 advance(moving,12,{x:0,y:1});advance(moving,72);
 assert.ok(still.player.hp<100&&still.player.hp>=90);
 assert.equal(moving.player.hp,100);
});
test('combat time freezes projectiles and a boss kill clears them before farming',()=>{
 const m=fight();advance(m,60);
 assert.ok(m.barrage.shots.length>0);
 const saved=structuredClone(m.barrage.shots);
 m.togglePause();advance(m,20);assert.deepEqual(m.barrage.shots,saved);m.togglePause();
 m.grantXP(m.xpNeed);assert.equal(m.phase,'upgrade');advance(m,20);
 assert.deepEqual(m.barrage.shots,saved);m.choose(m.options[0]);
 m.boss!.hp=0;m.step(.025,idle);
 assert.equal(m.barrage.shots.length,0);assert.equal(m.barrage.charge,undefined);
});
test('a projectile crossing between frames hits the small core once and obeys ward and dash',()=>{
 for(const defense of ['none','ward','dash']){
  const m=fight(),p=m.player;
  if(defense==='ward')m.field.buffs.ward=1;
  if(defense==='dash')m.evadeInvulnerability=.25;
  for(let i=0;i<2;i++)m.barrage.shots.push({x:p.x-19,y:p.y,vx:700,vy:0,life:1});
  m.step(.06,idle);
  assert.equal(m.barrage.shots.length,0);
  assert.equal(m.sounds.filter(c=>c==='hit').length,defense==='none'?1:0);
  assert.equal(p.hp===100,defense!=='none');
 }
});
test('short range is safe from point-blank spawns, late waves stay bounded on both controls',()=>{
 for(const touch of [false,true]){
  const m=new GameModel(12,HARD_STAGES,undefined,touch);
  m.stageIndex=19;m.spells={};m.spawnTimer=999;m.bossSpawned=true;m.player.hitCooldown=999;
  m.spawn('eclipse',{...m.player});advance(m,100);
  assert.equal(m.barrage.shots.length,0);
  const patterns=new Set<string>();
  for(let i=0;i<900;i++){
   m.boss!.x=m.player.x-310;m.boss!.y=m.player.y;
   m.step(.025,idle);
   if(m.barrage.charge)patterns.add(m.barrage.charge.pattern);
   assert.ok(m.barrage.shots.length<=SHOT_LIMIT);
  }
  assert.equal(patterns.size,3);
 }
});
test('a near miss at the edge of the sprite leaves HP intact',()=>{
 const b=new Barrage();
 b.shots.push({x:-10,y:18,vx:320,vy:0,life:1});
 assert.equal(b.move(.06,idle,idle),false);
});
