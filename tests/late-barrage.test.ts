import test from 'node:test';
import assert from 'node:assert/strict';
import {Barrage,SHOT_LIMIT,WINDUP} from '../src/barrage.ts';
import {GameModel} from '../src/sim.ts';
import {HARD_STAGES,BOSS_WARNING_SECONDS} from '../src/data.ts';

test('late seeded barrages vary and repeat deterministically with bounded shots',()=>{
 const sequence=(seed:number)=>{
  const b=new Barrage(seed),p={x:640,y:360},waves:string[]=[];
  let last='';
  for(let i=0;i<1400;i++){
   b.prepare(.025,{x:0,y:0},1280,720,p,19,false,false,Infinity);
   if(b.charge){const s=b.charge.lanes.map(l=>[Math.round(l.x),Math.round(l.y),l.style,l.color]);const key=JSON.stringify(s);if(key!==last){waves.push(key);last=key}}
   b.move(.025,p,p);
   assert.ok(b.shots.length<=SHOT_LIMIT);
  }
  return waves;
 };
 const first=sequence(17);
 assert.ok(first.length>=5);assert.deepEqual(first,sequence(17));
 assert.notDeepEqual(first,sequence(29));
 const wave=JSON.parse(first[0]);assert.ok(wave.length>=10);
 assert.ok(wave.some((v:unknown[])=>v[2]==='crystal'));
});

test('late boss warnings hold and fire without a negative warning duration',()=>{
 const b=new Barrage(17),p={x:640,y:360};
 for(let i=0;i<405;i++)b.prepare(.025,{x:0,y:0},1280,720,p,19,false,true,2);
 assert.ok(b.charge);
 for(let i=0;i<Math.ceil((WINDUP+1)/.025);i++)b.prepare(.025,{x:0,y:0},1280,720,p,19,false,true,.2);
 assert.equal(b.charge?.left,0);assert.equal(b.shots.length,0);
 b.prepare(.025,{x:0,y:0},1280,720,p,19,false,true,3);
 assert.equal(b.charge,undefined);assert.ok(b.shots.length>0);
 assert.equal(BOSS_WARNING_SECONDS,1.75);
});

test('last stage pauses projectiles, clears them when boss dies and uses unboosted player health',()=>{
 const m=new GameModel(27,HARD_STAGES);m.stageIndex=19;m.stageTime=60;
 m.bossSpawned=true;m.spawnTimer=999;m.spells={};m.player.hitCooldown=999;
 m.spawn('eclipse',{x:m.player.x-400,y:m.player.y});
 assert.equal(m.player.maxHp,150);assert.equal(m.passives.armor,undefined);
 for(let i=0;i<600;i++)m.step(.025,{x:0,y:0});
 if(m.phase!=='playing')throw Error('fixture player died before pause');
 const shots=structuredClone(m.barrage.shots);m.togglePause();m.step(.05,{x:1,y:0});
 assert.deepEqual(m.barrage.shots,shots);m.togglePause();
 m.boss!.hp=0;m.step(.025,{x:0,y:0});
 assert.equal(m.barrage.shots.length,0);assert.equal(m.barrage.charge,undefined);
});

test('late mobile settings ease mob contact pressure without changing player stats',()=>{
 const desktop=new GameModel(27,HARD_STAGES,undefined,false),mobile=new GameModel(27,HARD_STAGES,undefined,true);
 desktop.stageIndex=mobile.stageIndex=19;
 assert.equal(desktop.player.maxHp,mobile.player.maxHp);
 assert.ok(mobile.encounter.spawnScale<desktop.encounter.spawnScale);
 assert.ok(mobile.encounter.speedScale<desktop.encounter.speedScale);
 assert.ok(mobile.encounter.runnerChance<desktop.encounter.runnerChance);
});
