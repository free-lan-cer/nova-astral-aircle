import test from 'node:test';
import assert from 'node:assert/strict';
import {encounterPlan} from '../src/encounters.ts';
import {EnemyGrid} from '../src/enemy-grid.ts';
import {GameModel,type Enemy} from '../src/sim.ts';
import {Field} from '../src/field.ts';
import {STAGES,NORMAL_STAGES,HARD_STAGES,killXP,ENEMIES} from '../src/data.ts';
const idle={x:0,y:0};

test('the opening receives a modest boost while later waves escalate with short breathers',()=>{
 const opening=encounterPlan(10,0,10);
 assert.ok(opening.spawnScale>encounterPlan(10,0,45).spawnScale);
 const early=encounterPlan(10,0,20),middle=encounterPlan(10,4,80),late=encounterPlan(10,9,132);
 assert.ok(middle.spawnScale>encounterPlan(10,0,80).spawnScale);assert.ok(late.spawnScale>middle.spawnScale);
 assert.ok(late.surge);const rest=encounterPlan(10,9,156);assert.ok(rest.breather);
 assert.ok(rest.spawnScale<late.spawnScale);assert.ok(rest.maxSpawnRate<late.maxSpawnRate);
 assert.equal(early.runnerChance,0);assert.ok(encounterPlan(10,2,80).runnerChance>0);
});

test('the second boss briefly eases ordinary reinforcements until the first ultimate is learned',()=>{
 for(const stageCount of [15,20]){
  const early=encounterPlan(stageCount,1,45),preBoss=encounterPlan(stageCount,1,59),after=encounterPlan(stageCount,1,60);
  const sameTimeNextStage=encounterPlan(stageCount,2,59);
  assert.ok(preBoss.spawnScale<sameTimeNextStage.spawnScale*.9);
  assert.ok(preBoss.spawnScale<early.spawnScale*1.2);
  assert.ok(after.spawnScale<preBoss.spawnScale);
  assert.ok(after.enemyLimit-preBoss.enemyLimit<=1);
 }
 assert.ok(encounterPlan(10,1,60).spawnScale>encounterPlan(10,1,59).spawnScale*.85);
 assert.ok(encounterPlan(15,2,60).spawnScale>encounterPlan(15,1,60).spawnScale);
});

test('touch input slightly eases crowd pressure and enemy pursuit',()=>{
 const desktop=new GameModel(12,NORMAL_STAGES,undefined,false);
 const touch=new GameModel(12,NORMAL_STAGES,undefined,true);
 for(const model of [desktop,touch]){model.stageIndex=1;model.stageTime=110;model.spawnTimer=9999;model.bossSpawned=true;model.spells={}}
 assert.ok(touch.encounter.spawnScale<desktop.encounter.spawnScale);
 assert.ok(touch.encounter.speedScale<desktop.encounter.speedScale);
 const bossSpeed=(model:GameModel)=>{
  model.spawn('eclipse',{x:model.player.x+400,y:model.player.y});
  const boss=model.boss!,start=boss.x;
  model.step(.025,idle);
  return start-boss.x;
 };
 assert.ok(bossSpeed(touch)<bossSpeed(desktop));
});

test('normal pressure climbs smoothly through the early and middle stages',()=>{
 const first=encounterPlan(15,0,40),second=encounterPlan(15,1,40),third=encounterPlan(15,2,40),fourth=encounterPlan(15,3,40);
 assert.ok(first.spawnScale<second.spawnScale);
 assert.ok(second.spawnScale<third.spawnScale);
 assert.ok(third.spawnScale<fourth.spawnScale);
 assert.ok(third.speedScale<fourth.speedScale);
 assert.ok(third.runnerChance<fourth.runnerChance);
 for(let stage=3;stage<7;stage++){
  const prior=encounterPlan(15,stage-1,80),next=encounterPlan(15,stage,80);
  assert.ok(next.spawnScale/prior.spawnScale<1.16);
 }
});

test('late populations respect campaign caps, reserving a slot for the boss',()=>{
 for(const [stages,limit] of [[STAGES,361],[NORMAL_STAGES,480],[HARD_STAGES,546]] as const){
  const m=new GameModel(12,stages);m.stageIndex=stages.length-1;m.stageTime=140;
  for(let i=0;i<600;i++)m.spawn('wisp');
  assert.equal(m.enemyLimit,limit);assert.equal(m.enemies.length,limit);
  m.spawn('eclipse');assert.equal(m.enemies.length,limit);assert.ok(m.boss);
 }
});

test('a cleared battlefield draws the next pack nearer without accelerating an existing crowd',()=>{
 const prepare=(learned:boolean,crowded=false)=>{
  const m=new GameModel(12,NORMAL_STAGES);m.stageIndex=2;m.stageTime=80;m.bossSpawned=true;m.bossDefeated=true;m.spells={};m.spawnTimer=0;
  if(learned)m.learned.push('void');
  if(crowded)for(let i=0;i<30;i++)m.spawn('wisp',{x:m.player.x+220,y:m.player.y});
  const before=m.enemies.length;
  m.step(.025,idle);
  return {m,pack:m.enemies.slice(before)};
 };
 const empty=prepare(true),normal=prepare(false);
 assert.ok(empty.pack.length>normal.pack.length);
 for(const e of empty.pack){
  const distance=Math.hypot(e.x-empty.m.player.x,e.y-empty.m.player.y);
  assert.ok(distance>320&&distance<550);
 }
 assert.equal(prepare(true,true).pack.length,prepare(false,true).pack.length);
});

test('late ordinary enemies move faster while speed ceilings keep each role distinct',()=>{
 const speed=(stages:typeof STAGES,index:number,kind:'wisp'|'runner'|'construct',time:number)=>{
  const m=new GameModel(12,stages);m.stageIndex=index;m.stageTime=time;m.bossSpawned=true;m.spawnTimer=9999;m.spells={};
  m.spawn(kind,{x:m.player.x+400,y:m.player.y});const e=m.enemies[0],x=e.x;
  m.step(.025,idle);return (x-e.x)/.025;
 };
 const start=speed(STAGES,0,'wisp',10),late=speed(STAGES,9,'wisp',140);
 assert.ok(late>start*2);assert.ok(late<190);
 assert.ok(speed(STAGES,9,'runner',140)>190);
 assert.ok(speed(STAGES,9,'runner',140)<=235.0001);
 assert.ok(speed(HARD_STAGES,19,'runner',140)<=270.0001);
 assert.ok(speed(HARD_STAGES,19,'construct',140)<speed(HARD_STAGES,19,'wisp',140));
});

test('encounter timers and fast-enemy introduction freeze when paused',()=>{
 const m=new GameModel();m.stageIndex=3;m.stageTime=64;m.togglePause();const before=m.encounter;
 m.step(.05,idle);assert.deepEqual(m.encounter,before);assert.equal(m.enemies.length,0);
});

test('grid queries keep boundary overlaps and exclude stale or dead enemies after rebuild',()=>{
 const grid=new EnemyGrid();
 const enemies=[{id:1,x:95,y:96,hp:10},{id:2,x:96,y:95,hp:10},{id:3,x:-1,y:-1,hp:10}] as Enemy[];
 grid.rebuild(enemies);
 assert.deepEqual(grid.query(94,94,98,98).map(e=>e.id).sort(),[1,2]);
 assert.ok(grid.query(-2,-2,1,1).some(e=>e.id===3));
 enemies[0].hp=0;enemies[1].x=500;grid.rebuild(enemies);
 assert.equal(grid.query(94,94,98,98).length,0);assert.equal(grid.query(490,90,510,100)[0].id,2);
});

test('crowds separate softly while stunned groups stay clustered for area magic',()=>{
 const m=new GameModel();m.spawnTimer=9999;m.spells={};
 for(let i=0;i<2;i++)m.spawn('construct',{x:m.player.x+250,y:m.player.y});
 m.step(.025,idle);const [a,b]=m.enemies;
 assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>.1);
 const positions=m.enemies.map(e=>[e.x,e.y]);m.enemies.forEach(e=>e.stun=1);m.step(.025,idle);
 assert.deepEqual(m.enemies.map(e=>[e.x,e.y]),positions);
});

test('mass-kill XP is credited at once even for enemies far outside pickup range',()=>{
 const m=new GameModel(12,HARD_STAGES);m.stageIndex=19;m.stageTime=100;m.spawnTimer=9999;m.bossSpawned=true;m.spells={};
 m.level=100;
 const {x,y}=m.player;
 for(let i=0;i<300;i++){m.spawn('wisp',{x:x+500,y});m.enemies.at(-1)!.hp=0}
 m.step(.025,idle);
 const expected=300*killXP(ENEMIES.wisp.xp,19);
 assert.equal(m.kills,300);assert.equal(m.enemies.length,0);assert.equal(m.xp,expected);
 assert.equal(m.killCombo,300);assert.equal(m.bestKillCombo,300);
 assert.equal(m.phase,'playing');
 m.togglePause();m.step(.05,idle);assert.equal(m.killCombo,300);m.togglePause();
 for(let i=0;i<30;i++)m.step(.05,idle);
 assert.equal(m.killCombo,0);assert.equal(m.bestKillCombo,300);
 m.field.items=[];m.player.x=x+500;m.step(.025,idle);assert.equal(m.xp,expected);
});

test('denser waves reduce bonus item probability without removing ordinary XP',()=>{
 const basic=new Field(),dense=new Field();
 basic.drop({x:0,y:0},()=>.0025,0,1);dense.drop({x:0,y:0},()=>.0025,0,2);
 assert.equal(basic.items.length,1);assert.equal(dense.items.length,0);
});
