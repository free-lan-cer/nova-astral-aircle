// This deterministic bot checks that a whole simulation can end in victory.
// It is not a human playtest or a claim about fun/balance/performance.
import test from 'node:test';import assert from 'node:assert/strict';import {GameModel} from '../src/sim.ts';
test('one full 300-second model run can win with real game state',()=>{
 const m=new GameModel(123);
 for(let i=0;i<12250&&m.phase!=='won'&&m.phase!=='lost';i++){
  if(m.phase==='upgrade'){const order=['prism','sunwheel','star','frost','orbit','flare','gravity','vigor','heal','haste'];m.choose([...m.options].sort((a,b)=>order.indexOf(a)-order.indexOf(b))[0]);continue}
  const p=m.player;let dx=0,dy=0;const g=m.gems.reduce<typeof m.gems[number]|null>((a,b)=>!a||Math.hypot(p.x-b.x,p.y-b.y)<Math.hypot(p.x-a.x,p.y-a.y)?b:a,null);
  if(g){const d=Math.hypot(g.x-p.x,g.y-p.y);dx=(g.x-p.x)/Math.max(1,d);dy=(g.y-p.y)/Math.max(1,d)}else{dx=(m.stage.width/2-p.x)/200;dy=(m.stage.height/2-p.y)/200}
  for(const e of m.enemies){const d=Math.hypot(e.x-p.x,e.y-p.y);if(d<90&&d>0){dx+=(p.x-e.x)/d*(1-d/90)*2.5;dy+=(p.y-e.y)/d*(1-d/90)*2.5}}
  if(m.awakened&&m.awakenCooldown<=0&&m.enemies.length>8)m.awaken();
  m.step(.025,{x:dx,y:dy});
 }
 assert.equal(m.phase,'won');assert.equal(m.bossDefeated,true);assert.equal(m.circle,3);assert.ok(m.level>5);
 console.log('Full-model result:',{kills:m.kills,level:m.level,hp:m.player.hp});
 assert.ok(m.kills>600 && m.level<23,'denser waves with fewer choices than the original 594 kills / LV 28');
});
