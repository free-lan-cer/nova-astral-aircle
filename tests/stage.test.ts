import test from 'node:test';
import assert from 'node:assert/strict';
import { GameModel } from '../src/sim.ts';
import { W,H,STAGES,NORMAL_STAGES,HARD_STAGES,SPELLS,BOSS_WARNING_SECONDS,type SpellId } from '../src/data.ts';

const idle={x:0,y:0};
test('normal and hard open with greater wave pressure than easy',()=>{
 const games=[STAGES,NORMAL_STAGES,HARD_STAGES].map(stages=>new GameModel(12,stages));
 for(const m of games){
  m.spells={};m.player.hitCooldown=1000;
  for(let i=0;i<1000;i++)m.step(.025,idle);
 }
 assert.ok(games[1].enemies.length>games[0].enemies.length);
 assert.ok(games[2].enemies.length>games[1].enemies.length);
});
test('camera and reinforcements stay in the world even in a corner',()=>{
 const m=new GameModel();
 assert.ok(m.stage.width>W && m.stage.height>H);
 for(const x of [35,m.stage.width-35])for(const y of [35,m.stage.height-35]){
  Object.assign(m.player,{x,y});
  m.enemies=[];
  for(let i=0;i<50;i++)m.spawn('wisp');
  for(const e of m.enemies){
   assert.ok(e.x>=0&&e.x<=m.stage.width&&e.y>=0&&e.y<=m.stage.height);
   assert.ok(Math.hypot(e.x-x,e.y-y)>300);
  }
 }
});
test('clear advances only when another stage exists, carrying progress and resetting encounters',()=>{
 const first=STAGES[0];
 const m=new GameModel(42,[first,{...first,name:'next',width:2000}]);
 m.time=m.stageTime=first.duration-.02;
 m.spells.frost=2;m.spells.orbit=5;m.evolved.add('orbit');m.passives.wisdom=1;
 m.level=11;
 m.step(.01,idle);
 m.boss!.hp=0;
 m.step(.025,idle);
 assert.equal(m.stage.name,'next');
 assert.equal(m.stageTime,0);
 assert.equal(m.phase,'playing');
 assert.equal(m.bossSpawned,false);
 assert.equal(m.enemies.length+m.bullets.length+m.fx.length,0);
 assert.equal(m.spells.frost,2);
 assert.equal(m.level,11);assert.equal(m.passives.wisdom,1);assert.ok(m.evolved.has('orbit'));
 assert.equal(m.player.x,1000);
});
test('stockpiled XP offers the next choice without advancing while choosing',()=>{
 const m=new GameModel();
 assert.ok(m.xpNeed>10);
 m.grantXP(100);m.choose(m.options[0]);
 m.step(.025,idle);
 assert.equal(m.phase,'upgrade');
 const time=m.time;
 assert.ok(m.xp>=m.xpNeed);
 m.step(.025,idle);
 assert.equal(m.time,time);
 assert.ok(m.choose(m.options[0]));
 assert.equal(m.level,3);
 assert.equal(m.xp,13);
});
function cast(spell:SpellId){
 const m=new GameModel();
 m.player.facing=0;
 m.spawnTimer=100;m.spells={[spell]:1};
 for(const dx of [120,220,-110,750])m.spawn('construct',{x:m.player.x+dx,y:m.player.y});
 return m;
}
test('forward ice shards and beams pierce along their path, not behind or beyond reach',()=>{
 for(const spell of ['frost','prism'] as const){
  const m=cast(spell);
  // Put the rear enemy outside auto-aim priority.
  m.enemies[2].x-=50;
  for(let i=0;i<30;i++)m.step(.025,idle);
  const [near,far,behind,beyond]=m.enemies;
  assert.ok(near.slow>0&&far.slow>0);
  assert.equal(behind.hp,behind.maxHp);assert.equal(beyond.hp,beyond.maxHp);
 }
});
test('returning blade hits once per leg and returns to a moving player',()=>{
 const m=cast('sunwheel');m.enemies[2].x-=50;
 const e=m.enemies[0];e.hp=500;
 m.step(.025,{x:1,y:0});
 for(let i=1;i<45;i++)m.step(.025,{x:0,y:.1});
 assert.equal(e.hp,500-2*SPELLS.sunwheel.damage);
 assert.equal(m.bullets.length,0);
});

test('only a blade in contact can cut, and pausing freezes the orbit',()=>{
 const m=cast('orbit');
 const p=m.player;
 m.spawn('construct',{x:p.x,y:p.y+78});
 const side=m.enemies.at(-1)!;
 m.step(.01,idle);
 assert.equal(side.hp,side.maxHp);
 assert.ok(m.enemies[0].hp<m.enemies[0].maxHp);
 m.togglePause();
 const blades=m.blades;
 m.step(.06,idle);
 assert.deepEqual(m.blades,blades);
 m.togglePause();
 for(let i=0;i<12;i++)m.step(.025,idle);
 assert.ok(side.hp<side.maxHp);
});
test('rift pulls laterally inside its lane and does not move a boss',()=>{
 const m=cast('gravity');
 m.enemies[2].x-=100;
 const p=m.player;
 m.spawn('construct',{x:p.x+170,y:p.y+90});
 m.spawn('construct',{x:p.x+170,y:p.y+150});
 m.spawn('eclipse',{x:p.x+200,y:p.y+70});
 const [inside,outside,boss]=m.enemies.slice(-3);
 m.step(.01,idle);
 assert.ok(inside.y<p.y+30&&inside.hp<inside.maxHp);
 assert.equal(outside.hp,outside.maxHp);
 assert.ok(boss.y>p.y+69);
 assert.equal(boss.maxHp-boss.hp,42*3);
});
test('comet explodes on impact only, arrow does not splash',()=>{
 for(const id of ['flare','star'] as const){
  const m=cast(id);
  m.enemies[2].x-=100;
  m.enemies[1].x-=25;
  const [front,next,back]=m.enemies;
  for(let i=0;i<10;i++)m.step(.025,idle);
  assert.ok(front.hp<front.maxHp);
  assert.equal(next.hp<next.maxHp,id==='flare');
  assert.equal(back.hp,back.maxHp);
 }
});
test('boss warning and blast share the same centre while the player moves',()=>{
 const m=new GameModel();
 m.field.items=[]; // Keep the dodge path clear of level-up pickups.
 m.stageTime=m.stage.bossAt;m.bossPulse=BOSS_WARNING_SECONDS+.01;
 m.step(.025,idle);
 const warning=m.fx.find(f=>f.kind==='warn')!;
 for(let i=0;i<40;i++)m.step(.025,{x:-1,y:1});
 assert.ok(m.fx.includes(warning));
 assert.ok(!m.fx.some(f=>f.spell==='boss'));
 for(let i=40;i<Math.ceil(BOSS_WARNING_SECONDS/.025);i++)m.step(.025,{x:-1,y:1});
 const blast=m.fx.find(f=>f.spell==='boss'&&f.r===warning.r)!;
 assert.equal(blast.x,warning.x);assert.equal(blast.y,warning.y);
});

test('evolutions change blade count, projectile spread, beam count and blast reach',()=>{
 for(const id of ['frost','orbit','gravity','prism','sunwheel'] as const){
  const m=cast(id);
  m.spells[id]=5;
  m.evolved.add(id);
  m.step(.01,idle);
  if(id==='frost')assert.equal(m.bullets.length,4);
  if(id==='orbit')assert.equal(m.blades.length,3);
  if(id==='gravity')assert.equal(m.fx.filter(f=>f.kind==='rift').length,3);
  if(id==='prism')assert.equal(m.fx.filter(f=>f.kind==='beam').length,3);
  if(id==='sunwheel')assert.equal(m.bullets.length,2);
 }
 const comet=cast('flare');
 comet.spells.flare=5;comet.evolved.add('flare');
 comet.enemies[2].x-=100;
 comet.enemies[1].x+=30;
 for(let i=0;i<9;i++)comet.step(.025,idle);
 assert.ok(comet.kills>=1);
 assert.equal(comet.spellGrowth('flare').radius,117);
});
test('passive bonuses affect combat and fractional kill XP without advancing during pause',()=>{
 const m=new GameModel();
 m.passives={regen:2,wisdom:5,armor:3,power:5};
 m.player.facing=0;
 m.spawnTimer=100;
 const p=m.player;
 m.spawn('construct',{x:p.x+20,y:p.y});
 // Keep this target alive for two boosted hits to verify the cooldown and contact damage.
 const hit=SPELLS.star.damage*1.5;
 m.enemies[0].hp=m.enemies[0].maxHp=2*hit+2;
 m.spawn('wisp',{x:p.x-170,y:p.y});m.enemies[1].hp=0;
 m.step(.025,idle);
 assert.equal(p.hp,89);
 assert.equal(m.enemies[0].hp,hit+2);
 assert.equal(m.xp,5);
 for(let i=0;i<27;i++)m.step(.025,idle);
 assert.equal(m.enemies[0].hp,2);
 for(let i=0;i<26;i++)m.step(.025,idle);
 assert.equal(m.kills,2);
 assert.equal(m.xp,18);
 m.togglePause();
 for(let i=0;i<201;i++)m.step(.025,idle);
 assert.equal(p.hp,78);
 m.togglePause();
 for(let i=0;i<161;i++)m.step(.025,idle);
 assert.equal(p.hp,80);
});
test('each stage boss telegraphs distinct danger zones, a single dodge prevents damage',()=>{
 for(const [i,stage] of STAGES.entries()){
   const m=new GameModel(123);m.stageIndex=i;m.spawnTimer=999;m.spells={};
   m.player.x=stage.width/2;m.player.y=stage.height/2;
   m.stageTime=stage.bossAt;m.bossPulse=BOSS_WARNING_SECONDS+.01;
   m.step(.025,idle);
   const warnings=m.fx.filter(f=>f.kind==='warn');
   assert.equal(warnings.length,[1,1,1,3,1,1,1,1,3,1][i]);
   m.player.x=35;m.player.y=35;
   for(let tick=0;tick<Math.ceil(BOSS_WARNING_SECONDS/.025);tick++)m.step(.025,idle);
   const blasts=m.fx.filter(f=>f.kind==='burst');
   const positions=(zones:typeof m.fx)=>zones.map(({x,y,r})=>[x,y,r]);
   assert.deepEqual(positions(blasts),positions(warnings));
   assert.equal(m.player.hp,100);
 }
});

test('ten two-minute encounters have progressively denser waves and stronger bosses',()=>{
 assert.equal(STAGES.length,10);
 assert.equal(new Set(STAGES.map(s=>s.map)).size,10);
 assert.equal(new Set(STAGES.map(s=>s.pattern)).size,10);
 for(const [i,s] of STAGES.entries()){
   assert.equal(s.duration,120);
   assert.equal(s.bossAt,60);assert.ok(s.wavesEnd<=s.duration);
   assert.ok(s.bossHp>=1900);
   if(i>0){assert.ok(s.bossHp>STAGES[i-1].bossHp);assert.ok(s.bossHp/STAGES[i-1].bossHp<1.35)}
   assert.equal(s.waves.at(-1)?.at,s.bossAt);
   for(const wave of s.waves){
     assert.ok(wave.interval>0&&wave.count>0);
   }
   if(i>0)assert.ok(s.waves[0].count/s.waves[0].interval>STAGES[i-1].waves[0].count/STAGES[i-1].waves[0].interval);
 }
});

test('all campaign boss curves increase smoothly, including difficulty extensions',()=>{
 for(const campaign of [STAGES,NORMAL_STAGES,HARD_STAGES]){
  for(let i=1;i<campaign.length;i++){
   assert.ok(campaign[i].bossHp>campaign[i-1].bossHp);
   assert.ok(campaign[i].bossHp/campaign[i-1].bossHp<1.35);
  }
 }
 assert.ok(STAGES[1].health/STAGES[0].health<1.35);
});

test('second normal boss leaves room for pre-ultimate attacks',()=>{
 const m=new GameModel(1,NORMAL_STAGES);
 m.stageIndex=1;m.stageTime=m.stage.bossAt;m.time=300;m.spells={star:1,orbit:4,frost:3};
 m.spawnTimer=1000;m.player.hitCooldown=1000;m.player.facing=0;
 m.spawn('eclipse',{x:m.player.x+130,y:m.player.y});m.bossSpawned=true;
 assert.equal(m.boss!.hp,NORMAL_STAGES[1].bossHp);
 for(let i=0;i<2400&&m.boss;i++)m.step(.025,idle);
 assert.equal(m.bossDefeated,true);
 assert.ok(m.stageTime<m.stage.bossAt+40);
 const warning=new GameModel(1,NORMAL_STAGES);
 warning.stageIndex=1;warning.stageTime=warning.stage.bossAt;warning.bossSpawned=true;
 warning.spawn('eclipse',{x:warning.player.x+140,y:warning.player.y});
 warning.bossPulse=BOSS_WARNING_SECONDS+.01;warning.step(.025,idle);
 assert.deepEqual(warning.fx.filter(f=>f.kind==='warn').map(f=>[f.innerR,f.r]),[[76,190]]);
});
test('each attack and awakening queues its own cue, including contact with the orbit',()=>{
 for(const id of ['star','frost','orbit','gravity','prism','flare','sunwheel'] as const){
   const m=cast(id);
   m.step(.01,idle);
   assert.ok(m.sounds.includes(id),id);
   for(let i=0;i<20&&!m.fx.some(f=>f.spell===id);i++)m.step(.025,idle);
   assert.ok(m.fx.some(f=>f.spell===id),id+' impact');
 }
 const m=new GameModel();
 m.learned.push(m.ultimateId);m.awaken();
 assert.ok(m.sounds.includes('awaken'));
 assert.ok(m.fx.some(f=>f.spell==='awaken'));
});

test('basic arrows remain straight while beams pierce enemies in the facing direction',()=>{
 const m=new GameModel();
 m.spawnTimer=10;m.bossSpawned=true;
 m.spells={star:1,prism:1};
 m.player.facing=0;
 const {x,y}=m.player;
 m.spawn('construct',{x:x+120,y});
 m.spawn('eclipse',{x:x+430,y});
 const boss=m.boss!;
 m.step(.025,idle);
 assert.equal(m.bullets[0].target,null);
 assert.equal(m.bullets[0].vy,0);
 assert.ok(boss.hp<boss.maxHp);
 assert.ok(boss.x<x+430);
});
