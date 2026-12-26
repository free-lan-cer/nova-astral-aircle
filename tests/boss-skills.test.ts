import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bossZones,bossZoneHits,BOSS_SKILLS} from '../src/boss-skills.ts';
import {GameModel} from '../src/sim.ts';
import {HARD_STAGES,BOSS_WARNING_SECONDS} from '../src/data.ts';
test('all twenty authored boss attacks preserve escape gaps and arena bounds',()=>{
 for(let index=0;index<20;index++)for(const point of [{x:1200,y:800},{x:20,y:20},{x:2380,y:1580}]){
  const zones=bossZones(index,{x:900,y:750},point,2400,1600);
  assert.ok(zones.length>=1&&zones.length<=4);
  for(const [i,z] of zones.entries()){
   assert.ok(z.x-z.r>=0&&z.x+z.r<=2400&&z.y-z.r>=0&&z.y+z.r<=1600);
   assert.equal(bossZoneHits(z,{x:z.x+z.r*.8,y:z.y}),true);
   assert.equal(bossZoneHits(z,{x:z.x,y:z.y}),BOSS_SKILLS[index].hole===0);
   assert.equal(bossZoneHits(z,{x:z.x+z.r+1,y:z.y}),false);
   for(const other of zones.slice(i+1))assert.ok(Math.hypot(z.x-other.x,z.y-other.y)>=z.r+other.r+20);
  }
 }
});
test('every boss uses the same geometry for its fixed warning and actual impact',()=>{
 for(let index=0;index<20;index++){
  const m=new GameModel(12,HARD_STAGES);m.stageIndex=index;m.stageTime=m.stage.bossAt;
  m.player.x=m.stage.width/2;m.player.y=m.stage.height/2;m.player.hitCooldown=9999;
  m.spells={};m.spawnTimer=9999;m.bossSpawned=true;m.spawn('eclipse',{x:m.player.x-280,y:m.player.y});
  m.bossPulse=BOSS_WARNING_SECONDS+.01;m.step(.025,{x:0,y:0});
  const expected=m.fx.filter(f=>f.kind==='warn').map(({x,y,r,innerR})=>({x,y,r,innerR}));
  assert.ok(expected.length);
  for(let t=0;t<BOSS_WARNING_SECONDS+.08;t+=.025)m.step(.025,{x:1,y:0});
  assert.deepEqual(m.fx.filter(f=>f.spell==='boss').map(({x,y,r,innerR})=>({x,y,r,innerR})),expected);
  assert.ok(m.sounds.includes('boss-impact'));
 }
});
