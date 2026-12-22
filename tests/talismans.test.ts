import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyProfile,readProfile,growTalisman,profileBonuses,awardClearTP,talismanIds,TALISMANS} from '../src/talismans.ts';
import {GameModel} from '../src/sim.ts';
import {STAGES,SPELLS} from '../src/data.ts';
import {ULTIMATE_BOSS_DAMAGE} from '../src/ultimates.ts';
test('growth requires the preceding node, consumes TP once and stops at the cap',()=>{
  const p=emptyProfile();p.tp=100;
  assert.equal(growTalisman(p,'blaze'),false);
  assert.ok(growTalisman(p,'ember'));assert.equal(p.tp,98);
  assert.ok(growTalisman(p,'blaze'));assert.equal(p.tp,94);
  growTalisman(p,'ember');growTalisman(p,'ember');
  assert.equal(growTalisman(p,'ember'),false);assert.equal(p.ranks.ember,3);
  assert.equal(profileBonuses(p).attack,.026);
});
test('all grown branches contribute permanently without an equipment limit',()=>{
  const p=emptyProfile();p.tp=1000;
  for(const id of talismanIds)for(let i=0;i<TALISMANS[id].max;i++)assert.ok(growTalisman(p,id));
  const b=profileBonuses(p);
  assert.ok(Math.abs(b.attack-.072)<1e-8);assert.ok(Math.abs(b.area-.09)<1e-8);
  assert.ok(Math.abs(b.cooldown-.072)<1e-8);assert.ok(Math.abs(b.ultimate-.12)<1e-8);
  assert.deepEqual(readProfile(JSON.stringify(p)),p);
});
test('only full clears pay TP and the same clear cannot pay twice after reload',()=>{
  const p=emptyProfile();assert.equal(awardClearTP(p,'run-a','easy'),10);
  assert.equal(awardClearTP(p,'run-a','easy'),0);assert.equal(p.tp,10);
  const restored=readProfile(JSON.stringify(p));assert.equal(awardClearTP(restored,'run-a','easy'),0);
  assert.equal(awardClearTP(restored,'run-b','normal'),18);
  assert.equal(awardClearTP(restored,'run-c','hard'),28);assert.equal(restored.tp,56);
});
test('legacy talismans convert all owned grades to spendable TP',()=>{
  const p=readProfile(JSON.stringify({grades:{ember:3,moon:2,hourglass:1,soul:3},equipped:['ember'],lastVictory:'old'}));
  assert.equal(p.tp,36);assert.deepEqual(p.ranks,{});assert.ok(growTalisman(p,'soul'));
  assert.deepEqual(readProfile('{broken'),emptyProfile());
});
test('growth scales actual combat damage, area, cooldown and ultimate power',()=>{
  const p=emptyProfile();p.tp=100;
  for(const id of ['ember','moon','hourglass','soul'] as const)growTalisman(p,id);
  const bonuses=profileBonuses(p),m=new GameModel(123,STAGES,bonuses);
  bonuses.attack=1;
  m.spells={star:1,garden:1};m.spawnTimer=100;m.player.facing=0;
  m.spawn('construct',{x:m.player.x+90,y:m.player.y});m.enemies[0].hp=1000;
  m.step(.025,{x:0,y:0});
  assert.equal(m.enemies[0].hp,1000-SPELLS.garden.damage*1.006);
  assert.equal(m.gardens[0].radius,SPELLS.garden.radius*1.008);
  assert.equal(m.attackClock('star').duration,SPELLS.star.cooldown*.994);
  m.learned=['meteor'];m.ultimateId='meteor';m.enemies=[];
  m.spawn('eclipse',{x:m.player.x+200,y:m.player.y});
  const before=m.boss!.hp;assert.ok(m.awaken());
  assert.ok(Math.abs(before-m.boss!.hp-109*1.01*ULTIMATE_BOSS_DAMAGE)<1e-8);
});
