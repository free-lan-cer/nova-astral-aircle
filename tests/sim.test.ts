import test from 'node:test';import assert from 'node:assert/strict';
import {GameModel} from '../src/sim.ts';import {STAGES,NORMAL_STAGES,HARD_STAGES} from '../src/data.ts';
const DURATION=STAGES[0].duration,W=STAGES[0].width;
test('low health never offers or accepts the removed instant-heal upgrade',()=>{
 for(let seed=1;seed<=40;seed++){
  const m=new GameModel(seed);m.player.hp=10;m.grantXP(m.xpNeed);
  assert.ok(!m.options.some(id=>String(id)==='heal'));
  assert.equal(m.choose('heal' as never),false);
 }
});
test('movement is bounded, normalized diagonally',()=>{const m=new GameModel();const x=m.player.x;m.step(.06,{x:1,y:1});assert.ok(m.player.x-x<245*.06);m.player.x=W-35;m.step(.06,{x:1,y:0});assert.equal(m.player.x,W-35);m.player.y=35;m.step(.06,{x:0,y:-1});assert.equal(m.player.y,35)});
test('XP opens three distinct options and pauses combat until accepted',()=>{const m=new GameModel();m.grantXP(m.xpNeed);assert.equal(m.phase,'upgrade');assert.equal(new Set(m.options).size,3);const t=m.time;m.step(.06,{x:1,y:0});assert.equal(m.time,t);const id=m.options[0];assert.ok(m.choose(id));assert.equal(m.level,2);assert.equal(m.phase,'playing');assert.equal(m.xp,0)});
test('level gates use the upcoming level, never elapsed time',()=>{
 const m=new GameModel();
 m.time=1200;m.step(.025,{x:0,y:0});
 assert.equal(m.eligible('flare'),false);
 assert.equal(m.eligible('evolve:star'),false);
 m.level=3;assert.equal(m.eligible('flare'),true);
 m.level=7;assert.equal(m.eligible('prism'),true);
});
test('five slots still allow leveling and evolution, never a sixth active',()=>{
 const m=new GameModel();
 m.level=21;m.spells={star:1,sunwheel:1,orbit:2,frost:5,gravity:2,flare:1};
 assert.equal(m.eligible('prism'),false);
 assert.equal(m.eligible('orbit'),true);
 m.grantXP(m.xpNeed);
 assert.ok(!m.options.includes('prism'));
 assert.ok(m.choose('evolve:frost'));
 assert.ok(m.evolved.has('frost'));
 assert.equal(m.equipped.length,5);
 assert.equal(m.eligible('star'),false);
 m.player.facing=0;
 m.spawn('construct',{x:m.player.x+180,y:m.player.y});
 m.step(.01,{x:0,y:0});
 assert.equal(m.bullets.filter(b=>b.spell==='star').length,1);
});
test('passive levels are separate, capped and reset with a new run',()=>{
 const m=new GameModel();
 m.spells={star:1,orbit:1,frost:1,gravity:1,flare:1};
 m.passives.vigor=4;
 m.options=['vigor'];m.phase='upgrade';m.xp=m.xpNeed;
 assert.ok(m.choose('vigor'));
 assert.equal(m.passives.vigor,5);assert.equal(m.player.maxHp,120);
 assert.equal(m.eligible('vigor'),false);
 assert.deepEqual(new GameModel().passives,{});
});

test('passive caps extend with difficulty and every level keeps its full gain',()=>{
 const easy=new GameModel(1,STAGES),normal=new GameModel(1,NORMAL_STAGES);
 assert.equal(easy.passiveLimit('power'),5);
 assert.equal(normal.passiveLimit('power'),8);
 assert.equal(new GameModel(1,HARD_STAGES).passiveLimit('power'),10);
 normal.passives.vigor=5;normal.options=['vigor'];normal.phase='upgrade';normal.xp=normal.xpNeed;
 assert.ok(normal.choose('vigor'));
 assert.equal(normal.passives.vigor,6);
 assert.equal(normal.player.maxHp,120);
 for(const [game,limit] of [[easy,5],[normal,8]] as const){
   game.passives.power=5;
   assert.equal(game.eligible('power'),limit>5);
   game.passives.power=limit;
   assert.equal(game.eligible('power'),false);
 }
 const measured=(level:number)=>{
   const m=new GameModel(1,NORMAL_STAGES);
   m.passives.power=level;m.player.facing=0;m.spawnTimer=1000;
   m.spawn('construct',{x:m.player.x+90,y:m.player.y});
   const target=m.enemies[0];target.hp=target.maxHp=1000;
   for(let i=0;i<12;i++)m.step(.025,{x:0,y:0});
   return 1000-target.hp;
 };
 assert.ok(Math.abs(measured(5)-28*1.5)<.001);
 assert.ok(Math.abs(measured(8)-28*1.8)<.001);
 const xpAt=(level:number)=>{
   const m=new GameModel(1,NORMAL_STAGES);
   m.passives.wisdom=level;m.spawnTimer=1000;
   m.spells={};
   m.spawn('wisp',{x:m.player.x+200,y:m.player.y});
   m.spawn('runner',{x:m.player.x+400,y:m.player.y});
   for(const enemy of m.enemies)enemy.hp=0;
   m.step(.025,{x:0,y:0});
   return m.xp;
 };
 assert.equal(xpAt(5),14);
 assert.equal(xpAt(8),16);
});
test('normal awards seven distinct ultimates for even stage victories',()=>{
 const m=new GameModel(1,NORMAL_STAGES);
 for(let i=1;i<=15;i++){
   m.bossDefeated=true;m.phase='playing';assert.ok(m.advanceStage());
   assert.equal(new Set(m.learned).size,Math.floor(i/2));
 }
 assert.equal(m.phase,'won');
});

test('the final hard stage starts with all ten ultimate spells available',()=>{
 const m=new GameModel(1,HARD_STAGES);
 for(let i=1;i<=19;i++){
  m.bossDefeated=true;assert.ok(m.advanceStage());
  assert.equal(m.learned.length,i===19?10:Math.floor(i/2));
 }
 assert.equal(m.stageIndex,19);assert.ok(m.canAwaken('endstar'));
});

test('a cleared stage restores 28 percent of missing HP without erasing damage',()=>{
 for(const [before,after] of [[20,42],[50,64],[80,86],[100,100]] as const){
   const m=new GameModel(1,STAGES);
   m.player.hp=before;m.bossDefeated=true;
   assert.ok(m.advanceStage());
   assert.equal(m.player.hp,after);
   assert.equal(m.stageIndex,1);
 }
});
test('automatic ultimate learning follows campaign order regardless of the selected combat spell',()=>{
 const m=new GameModel();m.ultimateId='ice';
 m.bossDefeated=true;m.advanceStage();m.bossDefeated=true;m.advanceStage();
 assert.deepEqual(m.learned,['void']);
 m.ultimateId='void';
 m.bossDefeated=true;m.advanceStage();m.bossDefeated=true;m.advanceStage();
 assert.deepEqual(m.learned,['void','meteor']);
});
test('boss kill enables optional farming, timeout loses and final kill wins',()=>{
 const m=new GameModel();
 const idle={x:0,y:0};
 m.time=m.stageTime=m.stage.bossAt-.01;
 m.step(.06,idle);
 assert.ok(m.boss&&m.bossSpawned);
 const need=m.xpNeed;
 m.boss.hp=0;m.step(.02,idle);
 assert.equal(m.stageIndex,0);assert.ok(m.bossDefeated);assert.equal(m.bossKills,1);
 if(m.options.length)assert.ok(m.choose(m.options[0]));
 assert.ok(m.advanceStage());
 assert.equal(m.phase,'playing');assert.equal(m.stageIndex,1);assert.equal(m.stageTime,0);
 assert.equal(m.xp,50-need);assert.equal(m.ultimateReady,false);
 const n=new GameModel();
 n.time=n.stageTime=DURATION-.01;n.step(.06,idle);
 assert.equal(n.phase,'lost');
 const final=new GameModel(1,[STAGES[9]]);
 final.stageTime=final.stage.bossAt;final.step(.01,idle);
 final.boss!.hp=0;final.step(.01,idle);if(final.options.length)final.choose(final.options[0]);final.stageTime=DURATION-.01;final.step(.02,idle);
 assert.equal(final.phase,'won');
});
test('cap on enemy count and deterministic replay',()=>{const m=new GameModel(10),n=new GameModel(10);for(let i=0;i<250;i++){m.spawn('wisp');n.spawn('wisp')}assert.equal(m.enemies.length,m.enemyLimit);assert.deepEqual(m.enemies,n.enemies)});
