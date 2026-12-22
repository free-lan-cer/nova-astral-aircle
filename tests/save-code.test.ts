import test from 'node:test';
import assert from 'node:assert/strict';
import {createSaveCode,parseSaveCode,type SaveData} from '../src/save-code.ts';
import {emptyProfile,awardClearTP,growTalisman} from '../src/talismans.ts';
function fixture():SaveData{
  const profile=emptyProfile();
  awardClearTP(profile,'이전-쉬움','easy');awardClearTP(profile,'이전-어려움','hard');
  awardClearTP(profile,'완주-1','normal');
  growTalisman(profile,'ember');growTalisman(profile,'ember');growTalisman(profile,'blaze');growTalisman(profile,'wind');
  return {version:3,profile,clears:{easy:true,normal:true,hard:false},best:4700,difficulty:'hard'};
}
const wrap=(value:unknown,prefix='NOVA3.')=>prefix+Buffer.from(JSON.stringify(value),'utf8').toString('base64url');
test('save codes round trip TP, growth and paid clear rewards including unicode',()=>{
  const data=fixture(),code=createSaveCode(data);
  assert.match(code,/^NOVA3\.[A-Za-z0-9_-]+$/);
  assert.deepEqual(parseSaveCode(code),data);
  assert.deepEqual(parseSaveCode(code.replace(/.{60}/g,'$&\n')),data);
  const loaded=parseSaveCode(code);
  const tp=loaded.profile.tp;
  awardClearTP(loaded.profile,'완주-1','normal');
  assert.equal(loaded.profile.tp,tp);
});
test('legacy NOVA1 codes restore unlocks and refund all talisman grades as TP',()=>{
  const legacy={version:1,profile:{grades:{ember:3,moon:2},equipped:['ember'],lastVictory:'old'},clears:{easy:true,normal:false,hard:false},best:1000,ultimate:'ice',difficulty:'normal'};
  const data=parseSaveCode(wrap(legacy,'NOVA1.'));
  assert.equal(data.version,3);assert.equal(data.profile.tp,20);assert.equal(data.clears.easy,true);assert.deepEqual(data.profile.ranks,{});
});
test('invalid points, broken dependencies, invalid clear receipts and damaged codes are rejected',()=>{
  const data=fixture();
  for(const code of ['', 'NOVA2.???',createSaveCode(data).slice(0,-9),'NOVA2.'+'a'.repeat(16001),
    wrap({...data,version:4}),wrap({...data,best:-1}),wrap({...data,profile:{...data.profile,tp:-1}}),
    wrap({...data,profile:{...data.profile,ranks:{blaze:1}}}),
    wrap({...data,profile:{...data.profile,ranks:{wind:1,breeze:1}}}),
    wrap({...data,profile:{...data.profile,ranks:{ember:4}}}),
    wrap({...data,profile:{...data.profile,lastClear:4}})]){
    assert.throws(()=>parseSaveCode(code));
  }
});
test('previously unlocked old connections survive the new minimum rank requirements',()=>{
  const data=fixture();data.profile.ranks={ember:1,blaze:3,sunrise:1};data.profile.tp=100;
  const restored=parseSaveCode(wrap(data));
  assert.deepEqual(restored.profile.ranks,data.profile.ranks);
  assert.equal(restored.profile.tp,100);
  assert.equal(growTalisman(restored.profile,'sunrise'),true);
});
test('unlock prerequisites are restored and unavailable selected modes fall back to easy',()=>{
  const data=fixture();data.clears={easy:false,normal:false,hard:true};
  assert.deepEqual(parseSaveCode(createSaveCode(data)).clears,{easy:true,normal:true,hard:true});
  data.clears={easy:false,normal:false,hard:false};
  assert.equal(parseSaveCode(createSaveCode(data)).difficulty,'easy');
});
test('NOVA2 mission-era codes retain earned points and convert the last paid clear receipt',()=>{
  const data={...fixture(),version:2,profile:{version:2,tp:44,ranks:{ember:1},mission:{id:'old-run',difficulty:'normal',kills:500,bosses:15,won:true,claimed:['clear']}}};
  const restored=parseSaveCode(wrap(data,'NOVA2.'));
  assert.equal(restored.profile.tp,44);assert.equal(restored.profile.ranks.ember,1);
  assert.equal(awardClearTP(restored.profile,'old-run','normal'),0);
});
