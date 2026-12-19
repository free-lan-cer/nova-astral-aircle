// This deterministic bot checks that a whole simulation can end in victory.
// It is not a human playtest or a claim about fun/balance/performance.
import test from 'node:test';import assert from 'node:assert/strict';import {GameModel} from '../src/sim.ts';
test('ten connected stages can be cleared by collecting gems and choosing real upgrades',()=>{
 const m=new GameModel(123);
 const clears:number[]=[];
 for(let i=0;i<97000&&m.phase!=='won'&&m.phase!=='lost';i++){
  if(m.phase==='upgrade'){
    const order=['prism','sunwheel','star','frost','orbit','flare','gravity','power','focus','regen','armor','vigor','magnet','haste','wisdom','heal'];
    const rank=(id:string)=>id.startsWith('evolve:')?-1:order.indexOf(id);
    assert.ok(m.choose([...m.options].sort((a,b)=>rank(a)-rank(b))[0]));
    continue;
  }
  // Stop to auto-aim when drops are close enough to collect, or when fighting a boss.
  const p=m.player;
  let dx=0,dy=0;
  const gem=m.gems.reduce<typeof m.gems[number]|null>((a,b)=>!a||Math.hypot(p.x-b.x,p.y-b.y)<Math.hypot(p.x-a.x,p.y-a.y)?b:a,null);
  if(!m.boss&&gem&&Math.hypot(gem.x-p.x,gem.y-p.y)>95){
    dx=gem.x-p.x;dy=gem.y-p.y;
  }
  const near=m.nearest(p.x,p.y);
  if(near&&Math.hypot(near.x-p.x,near.y-p.y)<(near.kind==='eclipse'?92:65)){
    dx=p.x-near.x;dy=p.y-near.y;
  }
  // Once a warning appears, head for the nearest reachable safe spot.
  const zones=m.fx.filter(f=>f.kind==='warn');
  if(zones.some(z=>Math.hypot(z.x-p.x,z.y-p.y)<z.r+20)){
    let best=-Infinity;
    for(let j=0;j<24;j++){
      const a=j*Math.PI/12,x=Math.cos(a),y=Math.sin(a);
      const tx=p.x+x*p.speed*m.bossPulse,ty=p.y+y*p.speed*m.bossPulse;
      if(tx<35||ty<35||tx>m.stage.width-35||ty>m.stage.height-35)continue;
      const gap=Math.min(...zones.map(z=>Math.hypot(z.x-tx,z.y-ty)-z.r));
      if(gap>best){best=gap;dx=x;dy=y}
    }
  }
  if(m.awakened&&m.awakenCooldown<=0&&m.enemies.length>8)m.awaken();
  // Use only directions available on a keyboard.
  if(dx||dy){
    const angle=Math.round(Math.atan2(dy,dx)*4/Math.PI)*Math.PI/4;
    dx=Math.round(Math.cos(angle));dy=Math.round(Math.sin(angle));
  }
  const stage=m.stageIndex;
  m.step(.025,{x:dx,y:dy});
  if(m.stageIndex!==stage||m.bossDefeated)clears.push(m.level);
 }
 console.log('Campaign:',{clears,time:m.time,kills:m.kills,level:m.level,hp:m.player.hp,spells:m.spells,passives:m.passives});
 assert.equal(m.phase,'won');assert.equal(m.bossDefeated,true);
 assert.equal(m.stageIndex,9);assert.equal(clears.length,10);
 assert.ok(clears[0]>=10&&clears[0]<=20);
 assert.ok(m.time>=1900&&m.time<=2400);
 assert.ok(clears[9]>clears[7]);
 assert.equal(Object.keys(m.spells).length,5);assert.ok(m.evolved.size>0);
});
