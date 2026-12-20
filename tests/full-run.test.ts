// Deterministic campaign integration test. Boss health and position are controlled
// so this checks stage transitions and real projectile kills, not game balance.
import test from 'node:test';
import assert from 'node:assert/strict';
import {GameModel} from '../src/sim.ts';

test('ten connected stages carry upgrades through projectile boss kills',()=>{
 const m=new GameModel(123);
 const levels:number[]=[];
 for(let stage=0;stage<10;stage++){
  assert.equal(m.stageIndex,stage);
  m.time+=7;
  m.grantXP(m.xpNeed);
  assert.equal(m.phase,'upgrade');
  assert.ok(m.choose(m.options[0]));
  levels.push(m.level);
  m.enemies=[];m.gems=[];m.bullets=[];
  m.player.hp=m.player.maxHp;
  m.player.facing=0;
  m.stageTime=m.stage.bossAt;
  m.spawnTimer=100;
  m.step(.025,{x:0,y:0});
  const boss=m.boss;
  assert.ok(boss);
  m.enemies=[boss];
  boss.x=m.player.x+150;boss.y=m.player.y;boss.hp=1;
  for(let tick=0;tick<100&&!m.bossDefeated;tick++)m.step(.025,{x:0,y:0});
  assert.ok(m.bossDefeated);
  assert.equal(m.stageIndex,stage);
  assert.ok(m.advanceStage());
  assert.equal(m.phase,stage===9?'won':'playing');
  if(stage<9)assert.equal(m.stageIndex,stage+1);
 }
 assert.equal(m.kills,10);
 assert.equal(m.stageIndex,9);
 assert.equal(levels.at(-1),11);
 assert.equal(new Set(m.learned).size,5);
});
