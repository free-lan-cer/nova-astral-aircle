import test from 'node:test';
import assert from 'node:assert/strict';
import {GameModel} from '../src/sim.ts';
import {EVASION,STAGES,BOSS_WARNING_SECONDS} from '../src/data.ts';
const idle={x:0,y:0};
function sandbox(){const m=new GameModel(12);m.spells={};m.spawnTimer=1000;return m}

test('starstep follows all eight headings, costs no soul and cannot be spammed',()=>{
  for(let direction=0;direction<8;direction++){
    const m=sandbox();m.player.facing=direction;
    const {x,y}=m.player,angle=direction*Math.PI/4;
    assert.equal(m.evade(),true);
    assert.ok(Math.abs(m.player.x-x-Math.cos(angle)*EVASION.distance)<1e-8);
    assert.ok(Math.abs(m.player.y-y-Math.sin(angle)*EVASION.distance)<1e-8);
    assert.equal(m.player.facing,direction);
    assert.equal(m.evade(),false);assert.equal(m.evadeCooldown,EVASION.cooldown);
    assert.ok(m.fx.length>0);
  }
});
test('starstep clamps to the map, charges only for movement and freezes while paused',()=>{
  const m=sandbox();m.player.x=m.stage.width-35;m.player.facing=0;
  assert.equal(m.evade(),false);assert.equal(m.evadeCooldown,0);
  m.player.x-=80;assert.equal(m.evade(),true);assert.equal(m.player.x,m.stage.width-35);
  m.togglePause();m.step(.05,idle);assert.equal(m.evadeCooldown,EVASION.cooldown);assert.equal(m.evade(),false);
  m.togglePause();for(let i=0;i<=Math.ceil(EVASION.cooldown/.025);i++)m.step(.025,idle);
  assert.equal(m.evadeCooldown,0);m.player.facing=4;assert.equal(m.evade(),true);
});
test('a late starstep avoids the stage two boss blast and contact only during its brief immunity',()=>{
  const m=new GameModel(12,STAGES);m.stageIndex=1;m.spells={};m.spawnTimer=1000;m.bossSpawned=true;
  m.player.facing=0;m.spawn('eclipse',{x:m.player.x+220,y:m.player.y});m.bossPulse=BOSS_WARNING_SECONDS+.01;
  m.step(.025,idle);assert.equal(m.fx.filter(f=>f.kind==='warn').length,1);
  for(let i=0;i<Math.round((BOSS_WARNING_SECONDS-.2)/.025);i++)m.step(.025,idle);
  assert.equal(m.evade(),true);
  for(let i=0;i<10;i++)m.step(.025,idle);
  assert.equal(m.player.hp,100);assert.ok(m.fx.some(f=>f.spell==='boss'));
  for(let i=0;i<10;i++)m.step(.025,idle);
  assert.ok(m.player.hp<100);
});
