// This deterministic bot checks that a whole simulation can end in victory.
// It is not a human playtest or a claim about fun/balance/performance.
import test from 'node:test';import assert from 'node:assert/strict';import {GameModel} from '../src/sim.ts';
test('five connected stages can be cleared by collecting gems and choosing real upgrades',()=>{
 const m=new GameModel(123);
 const clears:number[]=[];
 for(let i=0;i<60500&&m.phase!=='won'&&m.phase!=='lost';i++){
  if(m.phase==='upgrade'){
    const order=['prism','sunwheel','star','frost','orbit','flare','gravity','power','focus','regen','armor','vigor','magnet','haste','wisdom','heal'];
    const rank=(id:string)=>id.startsWith('evolve:')?-1:order.indexOf(id);
    assert.ok(m.choose([...m.options].sort((a,b)=>rank(a)-rank(b))[0]));
    continue;
  }
  const p=m.player;let dx=0,dy=0;const g=m.gems.reduce<typeof m.gems[number]|null>((a,b)=>!a||Math.hypot(p.x-b.x,p.y-b.y)<Math.hypot(p.x-a.x,p.y-a.y)?b:a,null);
  if(g){const d=Math.hypot(g.x-p.x,g.y-p.y);dx=(g.x-p.x)/Math.max(1,d);dy=(g.y-p.y)/Math.max(1,d)}else{dx=(m.stage.width/2-p.x)/200;dy=(m.stage.height/2-p.y)/200}
  for(const e of m.enemies){const d=Math.hypot(e.x-p.x,e.y-p.y);if(d<90&&d>0){dx+=(p.x-e.x)/d*(1-d/90)*2.5;dy+=(p.y-e.y)/d*(1-d/90)*2.5}}
  if(m.awakened&&m.awakenCooldown<=0&&m.enemies.length>8)m.awaken();
  const stage=m.stageIndex;
  m.step(.025,{x:dx,y:dy});
  if(m.stageIndex!==stage||m.bossDefeated&&m.time>=1500)clears.push(m.level);
 }
 console.log('Campaign:',{clears,time:m.time,kills:m.kills,level:m.level,hp:m.player.hp,spells:m.spells,passives:m.passives});
 assert.equal(m.phase,'won');assert.equal(m.bossDefeated,true);
 assert.equal(m.stageIndex,4);assert.equal(clears.length,5);
 assert.ok(clears[0]<23&&clears[0]>5);
 assert.equal(Object.keys(m.spells).length,5);assert.ok(m.evolved.size>0);
});
