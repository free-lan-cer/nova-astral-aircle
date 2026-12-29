import { itemKinds,ITEMS,type Buff } from './field.ts';
import { FieldView } from './fieldView.ts';
import {RenderView} from './render-view.ts';
import {strokeArc} from './render-shapes.ts';
import {setupDisplay} from './display.ts';
import {SceneryView} from './scenery.ts';
import {Soundtrack} from './music.ts';
import {spellProgress} from './spell-view.ts';
import { dragControl,KeyboardMovement,ULTIMATE_KEYS } from './controls.ts';
import { home,emblem } from './menu.ts';
import { ULTIMATES,starterIds,ultimateArt,type UltimateId } from './ultimates.ts';
import { Barrage } from './barrage.ts';
import { drawUltimate, drawBarrage, meteorPose, trails } from './effects.ts';
import Phaser from 'phaser';
import { asset,ASSET_KEYS,LYRA_SHEET,LYRA_RUN,STAGES,NORMAL_STAGES,HARD_STAGES,GROWTH,EVASION,BOSS_WARNING_SECONDS,SPELLS,MAX_SPELLS,PASSIVES,W,H,type UpgradeId,type SpellId,type PassiveId } from './data.ts';
import { GameModel,type Enemy,type Cue,type FX } from './sim.ts';
import {TALISMANS,PROFILE_KEY,readProfile,profileBonuses,growTalisman,awardClearTP,type Difficulty,type TalismanId} from './talismans.ts';
import {treeMarkup,detailMarkup,bonusMarkup,branchMarkup} from './talisman-view.ts';
import {createSaveCode,parseSaveCode,SAVE_KEY,type SaveData} from './save-code.ts';
import './style.css';
import './home.css';

const root=document.querySelector<HTMLDivElement>('#app')!;
const timeText=(t:number)=>Math.floor(t/60).toString().padStart(2,'0')+':'+Math.floor(t%60).toString().padStart(2,'0');
root.classList.add('home');
root.innerHTML=`${home}
<header class="top">
  <div class="brand"><span class="brand-mark">✦</span>NOVA</div>
  <div class="top-actions"><button data-fullscreen aria-pressed="false">가로 전체화면</button><button data-settings>설정</button><button id="pause" disabled>일시정지</button></div>
</header>
<main class="shell">
  <div class="hud" aria-live="off">
    <div class="hud-avatar">
      <img src="${asset('portraits/lyra.webp')}" alt="리라">
      <div><div class="eyebrow">별빛 마법사 리라</div><b id="level">LV. 1</b></div>
    </div>
    <div class="progresses">
      <div class="bar-label"><span>HP</span><span id="hp-number">100 / 100</span></div>
      <div class="track"><div class="hp-fill" id="hp-bar"></div></div>
      <div class="bar-label"><span>XP</span><span id="xp-number">0 / ${GROWTH.first}</span></div>
      <div class="track"><div class="xp-fill" id="xp-bar"></div></div>
    </div>
    <div class="route">
      <div class="eyebrow" id="stage-number"></div>
      <strong id="stage-name"></strong>
      <div id="stage-progress">${STAGES.map(stage=>`<span title="${stage.name}"></span>`).join('')}</div>
    </div>
    <div class="hud-stat">
      <span>스테이지 시간</span><strong id="timer">00:00</strong><small id="stage-limit"></small>
    </div>
    <div class="hud-stat"><span>격파</span><strong id="kills">0</strong></div>
  </div>
  <div class="arena" id="arena">
    <div id="game"></div>
    <div id="buffs"></div>
    <div id="display-status" role="status" hidden></div>
    <button id="evade" class="evade-button" aria-label="별걸음" aria-keyshortcuts="Space" title="별걸음 · Space · 바라보는 방향으로 순간 이동 · 재사용 ${EVASION.cooldown}초" disabled>
      <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M4 21h19M1 32h16M7 43h16" fill="none" stroke="#79dce9" stroke-width="3" stroke-linecap="round"/><path d="m42 5 5 18 14 9-14 9-5 18-6-18-15-9 15-9Z" fill="#b8f8ff"/><path d="m42 18 3 10 7 4-7 4-3 10-3-10-7-4 7-4Z" fill="#fff4cf"/></svg>
      <kbd class="combat-key">Space</kbd>
    </button>
    <div class="fps" id="fps"></div>
    <div class="mobile-kills">격파 <strong id="mobile-kills">0</strong></div>
    <div class="kill-combo" id="kill-combo" hidden><strong id="combo-count">0</strong><span>연속 격파</span></div>
    <div class="notifications" id="notifications" role="status"></div>
    <div class="boss-meter" id="boss-meter" hidden><span id="boss-name"></span><div class="track"><div id="boss-hp"></div></div></div>
    <button class="primary" id="next-stage" hidden>다음 스테이지 →</button>
    <section class="overlay choice-overlay" id="upgrade" hidden>
      <div class="panel">
        <div class="eyebrow">레벨 업</div><h2>강화 선택</h2><p id="upgrade-context"></p>
        <div class="choice-grid" id="choices"></div><span class="how" id="choice-help"></span>
      </div>
    </section>
    <section class="overlay" id="pause-panel" hidden>
      <div class="panel small">
        <h2>일시정지</h2><p id="pause-info"></p>
        <button class="primary" id="resume">계속하기</button><button class="secondary" id="quit">타이틀</button>
      </div>
    </section>
    <section class="overlay" id="result" hidden>
      <div class="panel small">
        <div class="eyebrow" id="result-stage"></div><h2 id="result-title"></h2><p id="result-info"></p>
        <div id="result-reward" hidden></div>
        <button id="result-save" class="secondary" hidden>저장 코드 받기</button>
        <button class="primary" id="retry">다시 도전</button><button class="secondary" id="back-title">타이틀로</button>
      </div>
    </section>
  </div>
  <div class="bottom">
    <div class="deck">
      <div class="eyebrow">기본마법 <span id="slot-count"></span></div>
      <div id="spells" class="spell-row"></div>
    </div>
    <div class="traits">
      <div class="eyebrow">궁극마법</div>
      <div id="ultimate-list"></div>
    </div>
  </div>
  <footer>WASD / 방향키 이동 · Space 별걸음 · Y U I O P / G H J K L 궁극마법 · ESC 일시정지</footer>
</main>`;
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const btn=(id:string)=>el<HTMLButtonElement>(id);
setupDisplay();
let model:GameModel|null=null, scene:AstralScene|null=null, started=false;
let best=0;
try{
  const savedBest=Number(localStorage.getItem('nova-best-kills')??0);
  if(Number.isSafeInteger(savedBest)&&savedBest>=0&&savedBest<=1e9)best=savedBest;
}catch{}
let selectedMode:Difficulty='easy';
let clears:Record<Difficulty,boolean>={easy:false,normal:false,hard:false};
function unlockNormal(){
  clears.easy=true;
}
function unlockHard(){
  clears.easy=clears.normal=true;
}
try{if(localStorage.getItem('nova-normal-cleared')==='1')unlockHard()}catch{}
try{if(localStorage.getItem('nova-easy-cleared')==='1')unlockNormal()}catch{}
try{clears.hard=localStorage.getItem('nova-hard-cleared')==='1'}catch{}
let profile=readProfile(null);
let storageWarning='';
function saveProfile(){
  try{
    localStorage.setItem(SAVE_KEY,createSaveCode(captureSave()));
    storageWarning='';
  }
  catch{storageWarning='브라우저 저장 공간을 사용할 수 없어 이번 성장은 현재 화면에서만 유지됩니다.';return}
  try{localStorage.setItem(PROFILE_KEY,JSON.stringify(profile))}catch{}
}
try{
  const saved=localStorage.getItem(PROFILE_KEY);
  profile=readProfile(saved);
  // Honor campaign victories recorded before talismans were introduced.
  if(!saved&&!localStorage.getItem(SAVE_KEY)){
    const grade=localStorage.getItem('nova-hard-cleared')==='1'?3:localStorage.getItem('nova-normal-cleared')==='1'?2:localStorage.getItem('nova-easy-cleared')==='1'?1:0;
    if(grade){profile.tp=grade*4;saveProfile()}
  }
}catch{}
function captureSave():SaveData{
  return {version:3,profile,clears,best,difficulty:currentDifficulty()};
}
try{
  const saved=localStorage.getItem(SAVE_KEY);
  if(saved){
    const data=parseSaveCode(saved);
    profile=data.profile;clears=data.clears;best=data.best;selectedMode=data.difficulty;
  }
}catch{}
let runDifficulty:Difficulty='easy';
let victoryId='';
let selectedNode:TalismanId='ember';
let runTP=0;
function currentDifficulty():Difficulty{
  return selectedMode==='hard'&&clears.normal?'hard':selectedMode==='normal'&&clears.easy?'normal':'easy';
}
function renderPreparation(){
  const mode=currentDifficulty();
  const count=mode==='hard'?20:mode==='normal'?15:10;
  el('route-summary').textContent=count+'스테이지 · 최대 '+count*2+'분';
  document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(button=>{
    const id=button.dataset.mode as Difficulty;
    const unlocked=id==='easy'||(id==='normal'?clears.easy:clears.normal);
    button.disabled=!unlocked;button.setAttribute('aria-pressed',String(id===mode));
    button.querySelector('.mode-state')!.textContent=clears[id]?'완주':id===mode?'선택됨':unlocked?'':'잠김';
    button.querySelector('.mode-access')!.textContent=unlocked?'선택하여 도전':id==='normal'?'쉬움 완주 시 해금':'보통 완주 시 해금';
  });
}
function renderTalismans(message=''){
  el('tp-balance').textContent='TP '+profile.tp;
  el('talisman-branches').innerHTML=branchMarkup(profile,selectedNode);
  el('talisman-tree').innerHTML=treeMarkup(profile,selectedNode);
  el('node-detail').innerHTML=detailMarkup(profile,selectedNode);
  el('global-bonuses').innerHTML=bonusMarkup(profile);
  el('talisman-status').textContent=storageWarning||message;
  el('talisman-branches').querySelectorAll<HTMLButtonElement>('[data-branch]').forEach(button=>button.onclick=()=>{
    selectedNode=button.dataset.branch as TalismanId;renderTalismans();
    const tree=el('talisman-tree'),scroll=tree.parentElement!;
    const node=tree.querySelector<HTMLElement>('[data-node="'+selectedNode+'"]')!;
    scroll.scrollTo({left:node.offsetLeft-scroll.clientWidth/2,top:0,behavior:'auto'});
  });
  el('talisman-tree').querySelectorAll<HTMLButtonElement>('[data-node]').forEach(button=>button.onclick=()=>{
    selectedNode=button.dataset.node as TalismanId;renderTalismans();
  });
  btn('grow-node').onclick=()=>{
    if(!growTalisman(profile,selectedNode))return;
    saveProfile();renderTalismans(TALISMANS[selectedNode].name+' 성장 완료');
  };
}
document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(button=>button.onclick=()=>{
  selectedMode=button.dataset.mode as Difficulty;saveProfile();renderPreparation();
});
renderPreparation();
const stick=dragControl(el('game'),()=>model?.phase==='playing');
const settings=el<HTMLDialogElement>('settings');
const guide=el<HTMLDialogElement>('guide');
btn('guide-open').onclick=()=>guide.showModal();
btn('talismans-open').onclick=()=>{renderTalismans();el<HTMLDialogElement>('talisman-dialog').showModal()};
const saveDialog=el<HTMLDialogElement>('save-dialog');
const saveInput=el<HTMLTextAreaElement>('save-input');
let pendingSave:SaveData|null=null;
function openSave(){
  el<HTMLTextAreaElement>('save-output').value=createSaveCode(captureSave());
  saveInput.value='';pendingSave=null;btn('load-save').disabled=true;
  el('save-preview').textContent='';el('save-status').textContent='';saveDialog.showModal();
}
btn('save-open').onclick=openSave;btn('result-save').onclick=openSave;
btn('copy-save').onclick=async()=>{
  const output=el<HTMLTextAreaElement>('save-output');
  try{await navigator.clipboard.writeText(output.value);el('save-status').textContent='저장 코드를 복사했습니다.'}
  catch{output.focus();output.select();el('save-status').textContent='코드를 선택했습니다. 길게 누르거나 Ctrl+C로 복사하세요.'}
};
saveInput.oninput=()=>{
  pendingSave=null;btn('load-save').disabled=true;el('save-status').textContent='';
  if(!saveInput.value.trim()){el('save-preview').textContent='';return}
  try{
    pendingSave=parseSaveCode(saveInput.value);
    const nodes=Object.keys(pendingSave.profile.ranks).length;
    const cleared=pendingSave.clears.hard?'어려움':pendingSave.clears.normal?'보통':pendingSave.clears.easy?'쉬움':'없음';
    el('save-preview').textContent='최고 완주 '+cleared+' · TP '+pendingSave.profile.tp+' · 성장 노드 '+nodes+'개 · 최고 격파 '+pendingSave.best+' · 불러오면 현재 성장 기록을 교체합니다.';
    btn('load-save').disabled=false;
  }catch(error){el('save-preview').textContent=error instanceof Error?error.message:'코드를 확인하세요.'}
};
btn('load-save').onclick=()=>{
  if(!pendingSave)return;
  const data=pendingSave;
  try{localStorage.setItem(SAVE_KEY,createSaveCode(data))}
  catch{el('save-status').textContent='브라우저 저장 공간을 사용할 수 없습니다. 저장 설정을 확인하세요.';return}
  profile=data.profile;clears=data.clears;best=data.best;selectedMode=data.difficulty;
  if(model){model=null;toTitle()}
  storageWarning='';
  try{
    localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));
    for(const mode of ['easy','normal','hard'] as const)localStorage.setItem('nova-'+mode+'-cleared',clears[mode]?'1':'0');
    localStorage.setItem('nova-best-kills',String(best));
  }catch{}
  pendingSave=null;btn('load-save').disabled=true;
  renderPreparation();renderBest();el<HTMLTextAreaElement>('save-output').value=createSaveCode(captureSave());
  el('save-status').textContent='성장 기록을 불러왔습니다.';el('save-preview').textContent='';saveInput.value='';
};
let resumeOnClose=false;
document.querySelectorAll<HTMLButtonElement>('[data-settings]').forEach(button=>button.onclick=()=>{
  resumeOnClose=model?.phase==='playing';
  if(resumeOnClose)pause();
  settings.showModal();
});
settings.onclose=()=>{
  if(resumeOnClose&&model?.phase==='paused'&&!document.hidden)pause();
  resumeOnClose=false;
};
const gain={bgm:1,sfx:1};
const installedApp=matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
const audioStoragePrefix=installedApp?'nova-app-':'nova-';
if(installedApp){
  const note=document.createElement('p');
  note.textContent='설치 앱은 다른 앱의 음악을 위해 기본 무음으로 시작합니다. 게임 소리를 켜면 기기에 따라 다른 앱의 재생이 멈출 수 있습니다.';
  settings.append(note);
}
for(const id of ['bgm','sfx'] as const){
  const input=el<HTMLInputElement>(id);
  let saved=null;
  try{saved=localStorage.getItem(audioStoragePrefix+id)}catch{}
  input.value=saved??(installedApp?'0':'100');
  const sync=()=>{
    gain[id]=input.valueAsNumber/100;
    input.nextElementSibling!.textContent=input.value+'%';
  };
  sync();
  input.oninput=()=>{
    sync();
    try{localStorage.setItem(audioStoragePrefix+id,input.value)}catch{}
    if(id==='sfx')scene?.sound.setVolume(gain.sfx);
    else updateMusic();
  };
  if(id==='sfx')input.onchange=()=>sound('collect');
}
const keys=new Set<string>();
const keyboardMovement=new KeyboardMovement();
const pressed=(...s:string[])=>s.some(k=>keys.has(k));
const volumes:Record<Cue,number>={
  pickup:.24,garden:.16,chain:.3,butterfly:.21,thunder:.32,'ult-slice':.23,star:.12,frost:.27,orbit:.13,flare:.29,gravity:.29,prism:.21,sunwheel:.24,awaken:.43,
  collect:.13,level:.28,hit:.28,boss:.42,explosion:.42,bomb:.46,'boss-warn':.35,'boss-impact':.48
};
const samples:Partial<Record<Cue,string>>={pickup:'collect'};
const SOFT_SOUNDS=new Set(['orbit', 'frost', 'chain', 'prism', 'sunwheel', 'level', 'ult-blade', 'ult-ice', 'ult-slice', 'ult-storm']);
const FORGE_SOUNDS=new Set(['star', 'frost', 'orbit', 'butterfly', 'garden', 'chain', 'thunder', 'flare', 'gravity', 'prism', 'sunwheel', 'explosion', 'ult-void', 'ult-meteor', 'ult-sun', 'ult-storm', 'ult-ice', 'ult-blade', 'ult-slice', 'boss-warn', 'hit', 'collect', 'level']);
const bossSkillAudioKey=(stageIndex:number)=>`boss-skill-${Math.max(1,Math.min(20,stageIndex+1))}`;
const lastPlayed=new Map<Cue,number>();
function sound(name:Cue){
  const biome=model?.stageIndex??0;
  const bossCue=[1,7,12,17].includes(biome)?'boss-forest':[2,6,11,13,16,18].includes(biome)?'boss-crystal':'boss';
  const key=name==='awaken'?'ult-'+(model?.ultimateId==='dawn'?'sun':ultimateArt(model!.ultimateId)):name==='boss'?bossCue:name==='boss-impact'?bossSkillAudioKey(biome):name==='boss-warn'?'boss-warn':samples[name]??name;
  if(!gain.sfx||!scene?.cache.audio.exists(key))return;
  const interval=name==='orbit'?310:name==='collect'?140:name==='explosion'?180:70;
  const now=scene.time.now;
  if(now-(lastPlayed.get(name)??-Infinity)<interval)return;
  lastPlayed.set(name,now);
  const evolved=name in SPELLS&&model?.evolved.has(name as SpellId);
  const bossPitch=name==='boss-warn'?1-(model?.stageIndex??0)*.012:1;
  scene.sound.play(key,{volume:volumes[name],rate:evolved?1.08:name==='pickup'?1.45:bossPitch});
}
// Start streaming on the first play gesture.
const music=document.createElement('audio');
music.preload='none';
music.id='battle-music';
root.appendChild(music);
const soundtrack=new Soundtrack(music,asset);
function updateMusic(){
  const context=started&&model?{stage:model.stageIndex,map:model.stage.map,boss:!!model.boss,bossDefeated:model.bossDefeated,phase:model.phase}:null;
  soundtrack.update(context,gain.bgm,document.hidden);
}
function show(id:string,yes:boolean){el(id).hidden=!yes}
function renderBest(){el('best-score').textContent='최고 격파 기록 · '+best}
renderBest();
function start(){
 if(!scene)return;
 root.classList.remove('home');
 keyboardMovement.reset();
 runDifficulty=currentDifficulty();victoryId=crypto.randomUUID();runTP=0;
 lastPlayed.clear();soundtrack.reset();model=new GameModel(undefined,runDifficulty==='hard'?HARD_STAGES:runDifficulty==='normal'?NORMAL_STAGES:STAGES,profileBonuses(profile),matchMedia('(pointer: coarse)').matches);lastNotice='';noticeTime=-100;el('notifications').textContent='';started=true;scene.resetVisuals();show('title',false);show('result',false);show('pause-panel',false);show('upgrade',false);btn('pause').disabled=false;keys.clear();updateMusic();paintUI(true)
}
function toTitle(){
 saveProfile();
 root.classList.add('home');
 started=false;model=null;keys.clear();scene?.resetVisuals();updateMusic();
 show('title',true);renderBest();renderPreparation();paintUI(true);
}
function select(id:UpgradeId){if(model?.choose(id)){sound('level');paintUI(true)}}
function pause(){if(model&&(model.phase==='playing'||model.phase==='paused')){model.togglePause();keys.clear();updateMusic();paintUI(true)}}
btn('start').onclick=start;btn('retry').onclick=start;btn('back-title').onclick=toTitle;btn('quit').onclick=toTitle;btn('pause').onclick=pause;btn('resume').onclick=pause;
const evade=()=>{if(model?.evade())paintUI()};
function castUltimate(id:UltimateId){
 if(model?.phase!=='playing'||!model.canAwaken(id))return;
 model.ultimateId=id;
 if(model.awaken())paintUI(true);
}
btn('evade').onclick=event=>{if((event as PointerEvent).pointerType!=='touch')evade()};
btn('evade').onpointerdown=event=>{if(event.pointerType==='touch'){event.preventDefault();evade()}};
btn('next-stage').onclick=()=>{if(model?.advanceStage()){keys.clear();paintUI(true)}};
const controlKey=(e:KeyboardEvent)=>/^Key[WASD]$/.test(e.code)?e.code.slice(3).toLowerCase():e.key.toLowerCase();
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]'))return;
 if(e.code==='Space'&&model?.phase==='playing'){
   e.preventDefault();
   if(!e.repeat)evade();
   return;
 }
 const slot=ULTIMATE_KEYS.findIndex(key=>e.code==='Key'+key);
 if(slot>=0&&started&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
   e.preventDefault();
   const id=model?.learned[slot];
   if(id&&!e.repeat)castUltimate(id);
   return;
 }
 const k=controlKey(e);if(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright','escape','1','2','3'].includes(k)&&started)e.preventDefault();
 if(e.repeat&&['escape','q','1','2','3'].includes(k))return;
 keys.add(k);if(k==='escape')pause();if(model?.phase==='upgrade'&&['1','2','3'].includes(k)){const id=model.options[Number(k)-1];if(id)select(id)}
});
document.addEventListener('keyup',e=>keys.delete(controlKey(e)));
window.addEventListener('blur',()=>{keys.clear();if(model?.phase==='playing')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&model?.phase==='playing')pause();else updateMusic()});
let lastPhase='',lastNotice='',noticeTime=-100;
function icon(key:string){
  return `<img src="${asset('effects/forge-'+key+'.webp')}" alt="">`;
}

function renderLoadout(m:GameModel){
  const spells=m.equipped;
  el('slot-count').textContent=spells.length+' / '+MAX_SPELLS;
  el('spells').innerHTML=Array.from({length:MAX_SPELLS},(_,slot)=>{
    const id=spells[slot];
    if(!id)return `<div class="empty-slot" aria-label="빈 마법 칸 ${slot+1}"><span>✧</span></div>`;
    const evolved=m.evolved.has(id);
    const info=evolved?SPELLS[id].evolution:SPELLS[id];
    const star=m.spellStar(id),level=m.spells[id];
    return `<div class="spell ${evolved?'evolved':''}" data-spell="${id}" title="${info.name} · ${info.description} · ${m.growthText(id)}">
      <div class="spell-tile">${icon(id)}<div class="cooldown-mask"></div><small class="cooldown-label"></small></div><span><span class="spell-name">${info.name}</span>${spellProgress(star,level!)}</span>
    </div>`;
  }).join('');

}

function choiceInfo(m:GameModel,id:UpgradeId){
    if(id.startsWith('evolve:')){
    const base=id.slice('evolve:'.length) as Exclude<SpellId,'star'>;
    const spell=SPELLS[base];
    const rank=m.evolutionRank(base);
    return {icon:base,...spell.evolution,type:'★'.repeat(rank+1)+' Lv. 5 → '+'★'.repeat(rank+2)+' Lv. 1',bonus:m.growthText(base,rank)+' → '+m.growthText(base,rank+1)+' · 위력 유지, 성급별 레벨 성장 재개'};
  }
  if(id in PASSIVES){
    const passive=PASSIVES[id as PassiveId];
    const level=m.passives[id as PassiveId]??0;
    return {...passive,type:'패시브 · Lv. '+(level+1)+' / '+m.passiveLimit(id as PassiveId),bonus:'기본마법 칸을 쓰지 않습니다.'};
  }
  const key=id as SpellId;
  const spell=SPELLS[key],level=m.spells[key]??0;
  const type=level?'★'.repeat(m.spellStar(key))+' Lv. '+level+' → '+(level+1):'새 마법 · ★ Lv. 1';
  const bonus=level?'기본 피해의 25% 추가':'기본 피해 '+spell.damage+' · 마법 1칸';
  return {icon:key,name:spell.name,type,description:spell.description,bonus};
}

function renderChoices(m:GameModel){
  const used=m.equipped.length;
  const later=Object.values(SPELLS).filter(spell=>spell.unlockedAt>m.level+1);
  const next=Math.min(...later.map(spell=>spell.unlockedAt));
  let hint='';
  if(used===MAX_SPELLS)hint='새 마법 장착 불가';
  else if(later.length)hint='LV. '+next+'에 '+later.filter(s=>s.unlockedAt===next).map(s=>s.name).join(' · ')+' 추가';
  el('upgrade-context').textContent=[`LV. ${m.level+1}`,`기본마법 ${used} / ${MAX_SPELLS}`,hint].filter(Boolean).join('　·　');
  el('choice-help').textContent=m.options.length>1?'클릭하거나 숫자 1–'+m.options.length+' 키로 선택':'클릭하거나 숫자 1 키로 선택';
  el('choices').replaceChildren(...m.options.map((id,i)=>{
    const info=choiceInfo(m,id);
    const b=document.createElement('button');
    b.className=id.startsWith('evolve:')?'choice evolution':'choice';
    b.innerHTML=`<span class="choice-key">${i+1}</span>${icon(info.icon)}
      <span class="choice-name">${info.name}</span><span class="choice-tier">${info.type}</span>
      <span class="choice-desc">${info.description}</span><span class="choice-gain">${info.bonus}</span>`;
    b.onclick=()=>select(id);
    return b;
  }));
}

function renderStage(m:GameModel){
  el('stage-progress').innerHTML=m.stages.map(s=>`<span title="${s.name}"></span>`).join('');
  el('stage-number').textContent='STAGE '+(m.stageIndex+1)+' / '+m.stages.length;
  el('stage-name').textContent=m.stage.name;
  el('stage-limit').textContent=' / '+timeText(m.stage.duration);
  el('boss-name').textContent=m.stage.bossName;
  Array.from(el('stage-progress').children).forEach((item,index)=>{
    item.className=index<m.stageIndex||m.phase==='won'?'cleared':index===m.stageIndex?'current':'';
  });
}

function paintUI(force=false){
  const m=model??new GameModel(),p=m.player;
  btn('evade').disabled=!model||m.phase!=='playing'||m.evadeCooldown>0;
  btn('evade').style.setProperty('--evade-cooldown',(100*m.evadeCooldown/EVASION.cooldown)+'%');
  if(force||(m.phase==='won'&&lastPhase!=='won')||lastStage!==m.stageIndex){
    renderStage(m);
    lastStage=m.stageIndex;
  }
  if(force)renderLoadout(m);
  const ul=el('ultimate-list');
  const signature=m.learned.join()+m.ultimateId+m.learned.map(id=>m.canAwaken(id)?'1':'0').join();
  if(ul.dataset.signature!==signature){
    ul.dataset.signature=signature;
    ul.replaceChildren(...m.learned.map((id,slot)=>{
      const button=document.createElement('button');
      const key=ULTIMATE_KEYS[slot];
      button.innerHTML=emblem(id);
      button.title=ULTIMATES[id].name+' · '+key+' · 재사용 '+ULTIMATES[id].cooldown+'초 · 클릭 / 터치로 사용';
      button.setAttribute('aria-label',ULTIMATES[id].name);
      button.setAttribute('aria-keyshortcuts',key);
      button.className=m.canAwaken(id)?'ready':'';
      button.dataset.ultimate=id;
      button.insertAdjacentHTML('beforeend',`<kbd class="combat-key">${key}</kbd><small aria-hidden="true"></small>`);
      const cast=()=>castUltimate(id);
      button.onclick=event=>{if((event as PointerEvent).pointerType!=='touch')cast()};
      button.onpointerdown=event=>{
        if(event.pointerType==='touch'){event.preventDefault();cast()}
      };
      return button;
    }));
    ul.classList.toggle('empty',!m.learned.length);
    if(!m.learned.length)ul.textContent='2스테이지 클리어 시 습득';
  }
  ul.querySelectorAll<HTMLButtonElement>('[data-ultimate]').forEach(button=>{
    const id=button.dataset.ultimate as UltimateId;
    const active=m.activeUltimates.find(u=>u.id===id),remaining=m.ultimateCooldown(id);
    const status=active?'발동 '+Math.ceil(active.spec.duration-active.age)+'초':remaining>0?Math.ceil(remaining)+'초':'준비';
    button.querySelector('small')!.textContent=active?String(Math.ceil(active.spec.duration-active.age)):remaining>0?String(Math.ceil(remaining)):'';
    button.classList.toggle('active',!!active);
    button.classList.toggle('ready',m.canAwaken(id));
    button.disabled=m.phase!=='playing'||!m.canAwaken(id);
    const fraction=active?(active.spec.duration-active.age)/active.spec.duration:remaining/ULTIMATES[id].cooldown;
    button.style.setProperty('--ultimate-cooldown',(100*fraction)+'%');
    button.title=ULTIMATES[id].name+' · '+button.getAttribute('aria-keyshortcuts')+' · '+status+' · 클릭 / 터치로 사용';
  });
  el('level').textContent='LV. '+m.level;
  const buffs=m.field.buffs;
  const active=(Object.keys(buffs) as Buff[]).filter(id=>buffs[id]>0);
  const buffBar=el('buffs');
  const stamp=active.map(id=>id+Math.ceil(buffs[id])).join();
  if(buffBar.dataset.stamp!==stamp){
    buffBar.dataset.stamp=stamp;
    buffBar.innerHTML=active.map(id=>`<span title="${ITEMS[id].name}"><img src="${asset('icons/'+id+'.webp')}" alt="${ITEMS[id].name}">${Math.ceil(buffs[id])}초</span>`).join('');
  }
  el('timer').textContent=timeText(m.stageTime);
  el('kills').textContent=String(m.kills);
  el('mobile-kills').textContent=String(m.kills);
  const combo=m.killCombo;
  show('kill-combo',combo>=10&&m.phase==='playing');
  if(combo>=10)el('combo-count').textContent=combo.toLocaleString('ko-KR');
  for(const tile of Array.from(el('spells').querySelectorAll<HTMLElement>('[data-spell]'))){
    const id=tile.dataset.spell as SpellId;
    const clock=m.attackClock(id);
    tile.style.setProperty('--cooldown',Math.min(100,100*clock.remaining/clock.duration)+'%');
    tile.querySelector('.cooldown-label')!.textContent=id==='orbit'||id==='garden'?'상시':clock.remaining>0?clock.remaining.toFixed(1):'준비';
  }
  show('next-stage',m.bossDefeated&&m.phase==='playing');
  btn('next-stage').textContent=m.stageIndex===m.stages.length-1?'전투 종료 ✓':'다음 스테이지 →';
  el('hp-number').textContent=Math.ceil(p.hp)+' / '+p.maxHp;
  el('hp-bar').style.width=(100*p.hp/p.maxHp)+'%';
  el('xp-number').textContent=m.xp+' / '+m.xpNeed;
  el('xp-bar').style.width=Math.min(100,100*m.xp/m.xpNeed)+'%';
  if(m.phase==='won'&&m.stages===STAGES&&!clears.easy){
    unlockNormal();try{localStorage.setItem('nova-easy-cleared','1')}catch{}
  }
  if(m.phase==='won'&&m.stages===NORMAL_STAGES&&!clears.normal){
    unlockHard();try{localStorage.setItem('nova-normal-cleared','1')}catch{}
  }
  const boss=m.boss;
  show('boss-meter',!!boss);
  el('boss-hp').style.width=(boss?100*boss.hp/boss.maxHp:0)+'%';
  const n=m.notices.at(-1)??'';
  if(n!==lastNotice){lastNotice=n;noticeTime=m.time;el('notifications').textContent=n}
  el('notifications').classList.toggle('visible',!!n&&m.time-noticeTime<4);

  if(m.phase==='upgrade'&&(force||lastPhase!=='upgrade'))renderChoices(m);
  show('upgrade',m.phase==='upgrade');
  show('pause-panel',m.phase==='paused');
  show('result',m.phase==='won'||m.phase==='lost');
  btn('pause').disabled=!model||(m.phase!=='playing'&&m.phase!=='paused');
  btn('pause').textContent=m.phase==='paused'?'계속하기':'일시정지';
  if(m.phase==='paused'&&lastPhase!==m.phase){
    el('pause-info').textContent=m.stage.name+' · '+timeText(m.stageTime)+' / '+timeText(m.stage.duration);
  }
  if((m.phase==='won'||m.phase==='lost')&&(lastPhase!==m.phase||force)){
    if(m.phase==='won'){
      clears[runDifficulty]=true;
      runTP=awardClearTP(profile,victoryId,runDifficulty)||runTP;
      try{localStorage.setItem('nova-'+runDifficulty+'-cleared','1')}catch{}
    }
    show('result-reward',runTP>0);
    show('result-save',true);
    if(runTP>0)el('result-reward').innerHTML='<span><strong>완주 보상 +'+runTP+' TP</strong>보유 TP '+profile.tp+' · 설정에서 탈리스만 성장</span>';
    el('result-stage').textContent=el('stage-number').textContent+' · '+m.stage.name;
    el('result-title').textContent=m.phase==='won'?'모든 스테이지 클리어':'별빛이 잠들다';
    const outOfTime=m.phase==='lost'&&m.stageTime>=m.stage.duration;
    el('result-info').textContent=timeText(m.time)+' 생존 · '+m.kills+' 격파 · LV. '+m.level+(m.bestKillCombo>=10?' · 최대 연속 격파 '+m.bestKillCombo:'')+(outOfTime?' · 시간 내 보스 격파 실패':'');
    if(m.phase==='won'&&m.stages===STAGES)el('result-info').textContent+=' · 보통 난이도 해금';
    if(m.phase==='won'&&m.stages===NORMAL_STAGES)el('result-info').textContent+=' · 어려움 난이도 해금';
    if(m.phase==='won')el('result-info').textContent+=' · 습득 '+ULTIMATES[m.ultimateId].name;
    if(m.kills>best){best=m.kills;try{localStorage.setItem('nova-best-kills',String(best))}catch{}}
    saveProfile();
    updateMusic();
  }
  if(m.phase!=='playing'||!model)stick.reset();
  if(m.phase!==lastPhase&&(m.phase==='upgrade'||lastPhase==='upgrade'))updateMusic();
  lastPhase=m.phase;
  // DOM controls remain responsive while the canvas loop sleeps behind menus.
  scene?.game.loop.wake();
}
let lastStage=-1;
paintUI(true);

class AstralScene extends Phaser.Scene {
  private hero!:Phaser.GameObjects.Image;
  private ground!:Phaser.GameObjects.Image;
  private currentStage=-1;
  private fieldView!:FieldView;
  private scenery!:SceneryView;
  private dynamic!:Phaser.GameObjects.Graphics;
  private views=new Map<number,Phaser.GameObjects.Image>();
  private crowdCells=new Map<number,number>();
  private shadows=new Map<number,Phaser.GameObjects.Image>();
  private enemyPool:{sprite:Phaser.GameObjects.Image,shadow:Phaser.GameObjects.Image}[]=[];
  private view=new RenderView();
  private loadErrors=new Set<string>();
  private audioFailed=false;
  private paintedTime=-1;private paintedPhase='';
  private compact=matchMedia('(pointer:coarse)').matches;
  private uiTick=0;private inBossFight=false;
  constructor(){super('astral')}
  preload(){
    this.load.on('progress',(value:number)=>{
      const percent=Math.min(99,Math.round(value*100));
      el<HTMLProgressElement>('boot-progress').value=percent;
      btn('start').textContent='전투 준비 중 · '+percent+'%';
      if(percent===99)el('boot-status').textContent='리소스를 확인하고 있어요. 잠시만 기다려 주세요.';
    });
    this.load.on('loaderror',(file:Phaser.Loader.File)=>{
      if(file.type==='audio')this.audioFailed=true;
      else this.loadErrors.add(file.key);
    });
    this.load.spritesheet('stage-mobs',asset('enemies/stage-mobs-polished.webp'),{frameWidth:192,frameHeight:192});
    this.load.spritesheet('stage-bosses',asset('enemies/stage-bosses-polished.webp'),{frameWidth:192,frameHeight:192});
    this.load.spritesheet('stage-props',asset('scenery/stage-props.webp'),{frameWidth:160,frameHeight:160});
    this.load.spritesheet('stage-fauna',asset('scenery/stage-fauna.webp'),{frameWidth:96,frameHeight:96});
    for(const key of itemKinds)this.load.image(key,asset('icons/'+key+'.webp'));
    for(const id of [...Object.keys(SPELLS),'void','ice','storm','blade','sun','evade']){
      this.load.image('forge-'+id,asset('effects/forge-'+id+'.webp'));
    }
    this.load.spritesheet('lyra',asset(LYRA_SHEET.path),{frameWidth:LYRA_SHEET.frameSize,frameHeight:LYRA_SHEET.frameSize});
    this.load.spritesheet('lyra-run',asset(LYRA_RUN.path),{frameWidth:LYRA_RUN.frameSize,frameHeight:LYRA_RUN.frameSize});
    STAGES.forEach((s,i)=>this.load.image('map'+i,asset(s.map)));
    for(const [key,path] of Object.entries(ASSET_KEYS))this.load.image(key,asset(path));
    this.load.image('barrage-star',asset('effects/barrage-star.webp'));
    this.load.image('barrage-crystal',asset('effects/barrage-crystal.webp'));
    for(const id of [...starterIds,'seal','slash','shatter','magma','plume','burst','harvest','endstar']){
      this.load.image('ult-'+id,asset('effects/ult-'+id+'.webp'));
    }
    const cues=[...Object.keys(volumes).filter(k=>k!=='awaken'&&k!=='boss-impact'&&!(k in samples)),...starterIds.map(id=>'ult-'+id),'boss-forest','boss-crystal'];
    for(const name of cues)this.load.audio(name,asset('audio/'+(SOFT_SOUNDS.has(name)?'soft-':FORGE_SOUNDS.has(name)?'forge-':'')+name+'.wav'));
    for(let stage=1;stage<=20;stage++){
      this.load.audio(bossSkillAudioKey(stage-1),asset('audio/boss/s'+stage+'.wav'));
      this.load.image('boss-skill-'+stage,asset('enemies/boss/s'+stage+'.png'));
    }
  }
  create(){
    const shadow=this.make.graphics({x:0,y:0});
    shadow.fillStyle(0x02091c,1).fillEllipse(32,12,64,24,20);
    shadow.generateTexture('enemy-shadow',64,24);shadow.destroy();
    this.ground=this.add.image(0,0,'map0').setOrigin(0).setTint(0xc2d4df);
    this.fieldView=new FieldView(this);
    this.scenery=new SceneryView(this);
    this.dynamic=this.add.graphics().setDepth(2);
    this.warnings=this.add.graphics().setDepth(5);
    this.hero=this.add.image(W/2,H/2,'lyra',2).setDepth(4).setScale(80/LYRA_SHEET.frameSize);
    this.sound.setVolume(gain.sfx);
    this.bossImpactMask=this.add.graphics().setVisible(false);
    this.bossGeometryMask=this.bossImpactMask.createGeometryMask();
    new ResizeObserver(()=>this.resizeView()).observe(el('game'));
    this.resizeView();
    scene=this;this.hero.setVisible(false);
    el<HTMLProgressElement>('boot-progress').value=100;
    el('boot-progress').hidden=true;
    btn('start').setAttribute('aria-busy','false');
    btn('start').disabled=false;
    if(this.loadErrors.size){
      el('boot-status').textContent='리소스를 불러오지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요.';
      btn('start').textContent='다시 불러오기';
      btn('start').onclick=()=>location.reload();
    }else{
      el('boot-status').textContent=this.audioFailed?'준비 완료 · 일부 효과음을 불러오지 못했어요.':'준비 완료 · 드래그 또는 WASD로 이동';
      btn('start').innerHTML='전투 시작 <span aria-hidden="true">→</span>';
    }
    this.game.loop.sleep();
  }
  private resizeView(){
    const {clientWidth:w,clientHeight:h}=el('game');
    if(!w||!h)return;
    const ratio=Math.min((w/h>2?1500:1280)/w,1160/h);
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if(width!==this.scale.width||height!==this.scale.height){this.scale.resize(width,height);this.paintedTime=-1;this.game.loop.wake()}
  }
  private releaseEnemy(id:number){
    const sprite=this.views.get(id)!,shadow=this.shadows.get(id)!;
    sprite.setVisible(false);shadow.setVisible(false);
    this.enemyPool.push({sprite,shadow});this.views.delete(id);this.shadows.delete(id);
  }
  resetVisuals(){if(!this.hero)return;for(const id of this.views.keys())this.releaseEnemy(id);this.fieldView.clear();this.scenery.clear();this.dynamic.clear();this.warnings.clear();
    for(const v of this.flashes.values()){v.setVisible(false);this.flashPool.push(v)}
    for(const light of this.spellLights)light.setVisible(false);
    for(const star of this.barrageStars)star.setVisible(false);
    this.flashes.clear();this.paintedTime=-1;this.currentStage=-1;this.hero.setVisible(!!model)}
  private syncStage(m:GameModel){
    if(this.currentStage!==m.stageIndex){
      this.currentStage=m.stageIndex;
      this.ground.setTexture('map'+STAGES.findIndex(s=>s.map===m.stage.map)).setTint(m.stageIndex>=10?m.stage.tint:0xc2d4df).setDisplaySize(m.stage.width,m.stage.height);
      updateMusic();
    }
    m.viewWidth=this.scale.width;m.viewHeight=this.scale.height;
    this.view.sync(m);
    const camera=m.camera;
    this.cameras.main.setScroll(camera.x,camera.y);
    el('arena').classList.toggle('near-top',m.player.y-camera.y<85);
  }
  private barrageStars:Phaser.GameObjects.Image[]=[];
  private drawBarrageStars(m:GameModel){
    let count=0;
    for(const shot of m.barrage.shots){
      if((shot.style!=='star'&&shot.style!=='crystal')||!this.view.contains(shot.x,shot.y,36))continue;
      const sprite=this.barrageStars[count]??=this.add.image(0,0,'barrage-star').setDepth(4.9);
      const crystal=shot.style==='crystal';
      const texture=crystal?'barrage-crystal':'barrage-star';
      if(sprite.texture.key!==texture)sprite.setTexture(texture);
      sprite.setVisible(true).setPosition(shot.x,shot.y).setDisplaySize(crystal?16:30,crystal?36:30)
        .setTint(shot.color??0x64e7ff).setAlpha(.94)
        .setRotation(crystal?Math.atan2(shot.vy,shot.vx)+Math.PI/2:m.time*1.8+count*.9);
      count++;
    }
    for(let i=count;i<this.barrageStars.length;i++)this.barrageStars[i].setVisible(false);
  }
  private spellLights:Phaser.GameObjects.Image[]=[];
  private drawLights(m:GameModel){
    // Share soft, additive lights between casts without allocating sprites every frame.
    let count=0,glowCount=0;
    let limit=this.compact?48:88;
    const light=(x:number,y:number,color:number,size:number,alpha:number,texture='glow',angle=0,height=size)=>{
      if(!this.view.contains(x,y,size*.6))return;
      // Budget only decorative halos. Projectile and ultimate artwork must stay visible.
      if(texture==='glow'&&glowCount++>=limit)return;
      const v=this.spellLights[count]??=this.add.image(0,0,'glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(2.5);
      if(v.texture.key!==texture)v.setTexture(texture);
      const rock=texture==='ult-magma';
      const depth=rock||texture==='ult-burst'||texture==='ult-plume'?3.35:2.5;
      if(v.depth!==depth)v.setDepth(depth);
      v.setBlendMode(rock?Phaser.BlendModes.NORMAL:Phaser.BlendModes.ADD);
      v.setVisible(true).setRotation(angle).setPosition(x,y).setTint(color).setDisplaySize(size,height).setAlpha(alpha);
      count++;
    };
    for(const b of m.bullets){
      if(b.spell==='blade'){
        const angle=Math.atan2(b.vy,b.vx);
        light(b.x,b.y,0xffc861,96,.33);
        light(b.x-28*Math.cos(angle),b.y-28*Math.sin(angle),0xffffff,96,1,'forge-blade',angle+Math.PI/2,176);
      }else if(b.spell!=='butterfly'){
        const size=b.spell==='sunwheel'?101:b.spell==='flare'?76:b.spell==='frost'?56:50;
        const angle=b.spell==='sunwheel'?m.time*14:Math.atan2(b.vy,b.vx)+Math.PI/2;
        light(b.x,b.y,SPELLS[b.spell].color,size*1.4,.35);
        light(b.x,b.y,0xffffff,b.spell==='frost'?32:size,.96,'forge-'+b.spell,angle,size);
      }
    }
    for(const b of m.blades){
      light(b.x,b.y,0xffcc65,98,.56);
      light(b.x,b.y,0xffffff,98,.94,'forge-orbit',b.angle);
    }
    for(const field of m.gardens){
      light(field.x,field.y,0xffffff,field.radius*2.1,.52,'forge-garden',-field.age*.35);
    }
    if(m.evadeInvulnerability>0){
      light(m.player.x,m.player.y,0xffffff,152,m.evadeInvulnerability/EVASION.invulnerability,'forge-evade',m.facingAngle+Math.PI/2);
    }
    for(const f of m.fx){
      if(f.kind!=='beam'&&f.kind!=='rift'&&f.kind!=='chain')continue;
      const tex=f.kind==='beam'?'forge-prism':f.kind==='rift'?'forge-gravity':'forge-chain';
      const mid=f.r*.5;
      light(f.x+Math.cos(f.angle)*mid,f.y+Math.sin(f.angle)*mid,0xffffff,f.r*1.12,.88*f.life/f.maxLife,tex,f.angle,
        f.kind==='rift'?f.width*1.6:f.kind==='beam'?86:62);
      if(f.kind==='chain')continue;
      const d=f.r*(1-f.life/f.maxLife);
      light(f.x+Math.cos(f.angle)*d,f.y+Math.sin(f.angle)*d,f.color,150,.8);
    }
    // Reserve additional lights for the ultimate, even when projectiles fill the budget.
    limit=glowCount+32;
    for(const u of m.activeUltimates){
      const color=parseInt(u.spec.color.slice(1),16);
      const t=u.age,a=Math.min(1,(u.spec.duration-t)*4);
      const pulse=Math.max(0,(u.nextPulse-t)/u.spec.interval);
      const {x,y}=u.center;
      light(m.player.x,m.player.y,0xffffff,174+10*pulse,a*(u.id==='blade'?.75:.48)*Math.min(1,.22+t*1.8),'ult-seal',-t*.85);
      if(u.id==='void')light(x,y,0xffffff,548+32*pulse,a,'forge-void',t*1.9);
      if(u.id==='sun')light(x,y,0xffffff,495,a*.76,'forge-sun',t*.54);
      if(u.id==='ice')light(x,y-68,0xffffff,147,a,'forge-ice');
      if(u.id==='storm'&&u.strikes.length){
        const first=u.strikes[0];
        light(first.x,first.y-110,0xffffff,203,a*pulse,'forge-storm',0,305);
      }
      if(u.id==='meteor')for(const pos of u.strikes){
        const flight=meteorPose(u,pos);
        if(!u.meteorLanded){
          const len=240+32*Math.sin(t*39);
          light(flight.x+Math.sin(flight.angle)*len*.44,flight.y-Math.cos(flight.angle)*len*.44,0xffffff,157,1,'ult-plume',flight.angle,len);
          light(flight.x,flight.y,0xff8e32,221,.94);
          light(flight.x,flight.y,0xffffff,96,1,'ult-magma',-t*4.8);
        }else{
          const f=flight.fade;
          light(pos.x,pos.y,0xffbb67,310,f);
          light(pos.x,pos.y,0xffffff,362-158*f*f,Math.sqrt(f),'ult-burst',u.nextPulse+f*.2);
        }
      }
      if(u.id==='storm')for(const pos of u.strikes)light(pos.x,pos.y,color,170,.9);
      if(u.id==='harvest')light(x,y,0xffffff,480+82*pulse,a*.72,'ult-harvest',-t*.7);
      if(u.id==='endstar')light(x,y,0xffffff,840-280*pulse,a*(.45+.36*pulse),'ult-endstar',-t*.42);
      if(u.id==='dawn')light(x,y,0xffc17b,480-180*pulse,a*pulse,'ult-sun',t);
      if(u.id==='bastion')light(x,y,0x9fcfff,521+25*pulse,a*.55,'ult-seal',t*.23);
      if(u.id==='void'||u.id==='sun'||u.id==='ice'){
        for(let i=0;i<8;i++){
          const a=u.age*(u.id==='void'?2:.7)+i*Math.PI/4;
          const d=u.spec.radius*(u.id==='void'?.32:.8);
          light(u.center.x+d*Math.cos(a),u.center.y+d*Math.sin(a),color,200,.5);
        }
      }
    }
    for(let i=count;i<this.spellLights.length;i++)this.spellLights[i].setVisible(false);
  }
  private flashes=new Map<FX,Phaser.GameObjects.Image>();
  private flashPool:Phaser.GameObjects.Image[]=[];
  private warnings!:Phaser.GameObjects.Graphics;
  private bossImpactMask!:Phaser.GameObjects.Graphics;
  private bossGeometryMask!:Phaser.Display.Masks.GeometryMask;
  private drawImpacts(m:GameModel){
    // Warnings must remain visible over sprites and player effects.
    this.warnings.clear();
    const visibleEffects=new Set(m.fx.filter(f=>this.view.effect(f)));
    this.bossImpactMask.clear();
    for(const f of visibleEffects)if(f.spell==='boss'){
      const inner=f.innerR??0;
      if(inner>0)this.bossImpactMask.lineStyle(f.r-inner,0xffffff,1).strokeCircle(f.x,f.y,(f.r+inner)/2);
      else this.bossImpactMask.fillStyle(0xffffff,1).fillCircle(f.x,f.y,f.r);
    }
    for(const [f,image] of this.flashes){
      if(!visibleEffects.has(f)){image.setVisible(false);this.flashPool.push(image);this.flashes.delete(f)}
    }
    for(const f of visibleEffects){
      const a=f.life/f.maxLife,t=1-a;
      if(f.kind==='warn'){
        const inner=f.innerR??0;
        if(inner>0){
          this.warnings.lineStyle(f.r-inner,0xef3059,.12+.12*t).strokeCircle(f.x,f.y,(f.r+inner)/2)
            .lineStyle(3,f.color,1).strokeCircle(f.x,f.y,f.r).strokeCircle(f.x,f.y,inner)
            .lineStyle(2,0xffebcb,.9).strokeCircle(f.x,f.y,inner+(f.r-inner)*t);
        }else this.warnings.fillStyle(0xef3059,.12+.12*t).fillCircle(f.x,f.y,f.r)
          .lineStyle(6,0x531733,.8).strokeCircle(f.x,f.y,f.r)
          .lineStyle(3,f.color,1).strokeCircle(f.x,f.y,f.r)
          .lineStyle(2,0xffebcb,.9).strokeCircle(f.x,f.y,f.r*t);
        for(let i=0;i<8;i++){
          const angle=i*Math.PI/4;
          const x=f.x+Math.cos(angle)*f.r,y=f.y+Math.sin(angle)*f.r;
          this.warnings.lineStyle(3,0xffb4a0,.85).lineBetween(x,y,f.x+Math.cos(angle)*f.r*.79,f.y+Math.sin(angle)*f.r*.79);
        }
        continue;
      }
      if(!f.spell||f.kind==='chain')continue;
      const g=this.dynamic,r=f.r,c=f.color;
      let flash=this.flashes.get(f);
      if(!flash){
        const texture=f.spell==='thunder'?'forge-thunder':f.spell==='flare'?'forge-flare':f.spell==='bomb'?'ult-meteor':f.spell==='boss'?'boss-skill-'+(m.stageIndex+1):f.spell==='blade'||f.kind==='burst'?'ult-shatter':'impact';
        flash=this.flashPool.pop()??this.add.image(0,0,'impact').setDepth(3.5).setBlendMode(Phaser.BlendModes.ADD);
        flash.setTexture(texture).setPosition(f.x,f.y).setVisible(true);
        this.flashes.set(f,flash);
      }
      const size=r*(1.45+t*.9);
      if(f.spell==='boss'){
        // Preserve the authored colors and align the artwork with the hit circle.
        flash.setMask(this.bossGeometryMask).clearTint().setBlendMode(Phaser.BlendModes.NORMAL).setRotation(0)
          .setDisplaySize(r*2,r*2).setAlpha(Math.min(1,a*3));
        const inner=f.innerR??0;
        if(inner>0)g.lineStyle(2,c,a).strokeCircle(f.x,f.y,inner);
        g.lineStyle(3,c,a).strokeCircle(f.x,f.y,r);
        continue;
      }
      flash.clearMask().setBlendMode(Phaser.BlendModes.ADD);
      flash.setTint(c).setRotation(f.angle+t*.45).setDisplaySize(size,size).setAlpha(a*(f.spell==='awaken'?.4:.9));
      g.save().translateCanvas(f.x,f.y).rotateCanvas(f.angle);
      if(f.spell==='thunder'||f.spell==='bomb'||(f.spell==='flare'&&f.kind==='burst')){
        const thunder=f.spell==='thunder';
        const color=thunder?0xaedaff:0xffa54a;
        g.fillStyle(color,.18*a).fillCircle(0,0,r);
        g.lineStyle(12,color,.42*a).strokeCircle(0,0,r*(.3+.7*t));
        g.lineStyle(3,0xfff5dc,.9*a).strokeCircle(0,0,r*(.3+.7*t));
        for(let i=0;i<14;i++){
          g.rotateCanvas(Math.PI/7);
          const d=r*(.35+.6*t),j=Math.sin(i*8+t*14)*r*.13;
          if(thunder){
            g.lineStyle(8,color,.6*a).lineBetween(0,0,d*.42,j).lineBetween(d*.42,j,d*.7,-j).lineBetween(d*.7,-j,d,0);
            g.lineStyle(2,0xffffff,a).lineBetween(0,0,d*.42,j).lineBetween(d*.42,j,d*.7,-j).lineBetween(d*.7,-j,d,0);
          }else{
            g.fillStyle(color,.85*a).fillTriangle(d*.35,-9,d*.35,9,d,0);
            g.fillStyle(0xfff0bd,.9*a).fillTriangle(d*.45,-3,d*.45,3,d*.9,0);
          }
        }
      }else if(f.spell==='orbit'||f.spell==='sunwheel'){
        const turn=f.spell==='orbit'?1:-1;
        g.rotateCanvas(turn*t*2);
        for(let i=0;i<3;i++){
          strokeArc(g.lineStyle(5-i,c,a*(1-i*.25)),0,0,r*(.58+.22*i),-1.2,.85);
        }
      }else if(f.spell==='star'||f.spell==='prism'){
        const colors=f.spell==='star'?[c,0xffffff,c]:[0xff86bd,0xffed85,c,0x7adfff,0xb692ff];
        colors.forEach((color,i)=>{
          const y=(i-(colors.length-1)/2)*r*(.12+.3*t);
          g.fillStyle(color,a).fillTriangle(0,-3,0,3,r*(1.1+t),y);
        });
      }else{
        const fan=f.spell==='frost'&&f.kind==='spark';
        const count=fan?5:f.spell==='frost'?30:f.spell==='awaken'?16:8;
        if(f.spell==='frost')g.rotateCanvas(-1.7);
        for(let i=0;i<count;i++){
          g.rotateCanvas(fan?.56:Math.PI*2/count);
          const d=f.spell==='gravity'?r*a:r*(.3+t*.7),w=f.spell==='awaken'?9:4;
          const tip=d+(i%2?.22:.48)*r*a;
          g.fillStyle(c,a).fillTriangle(d,-w,d,w,tip,0);
          g.fillStyle(0xfff9e9,.9*a).fillTriangle(d,-w,d,0,tip,0);
          if(f.spell==='flare')g.fillStyle(0xffb32c,a).fillCircle(d*1.6,0,4*a);
        }
      }
      g.restore();
    }
  }
  private drawMagic(m:GameModel){
    const g=this.dynamic;
    for(const b of m.bullets){
      if(!this.view.contains(b.x,b.y,160))continue;
      if(b.spell==='blade'||b.spell==='butterfly')continue;
      const color=SPELLS[b.spell].color;
      g.save().translateCanvas(b.x,b.y).rotateCanvas(Math.atan2(b.vy,b.vx));
      if(m.evolved.has(b.spell)){
        g.fillStyle(0xffe096,.58).fillTriangle(-6,-6,-46,-11,-6,-2).fillTriangle(-6,6,-46,11,-6,2);
      }
      if(b.spell==='sunwheel'){
        g.fillStyle(0xff732c,.2).fillTriangle(-68,0,0,-22,0,22);
        g.rotateCanvas(m.time*19);
        strokeArc(g.lineStyle(13,0xfd6628,.38),0,0,27,-1.6,1.6);
        for(const sign of [-1,1]){
          g.fillStyle(0xff883b).fillTriangle(17,0,-21,32*sign,-3,0);
          g.fillStyle(0xffed98).fillTriangle(17,0,-21,32*sign,7,0);
          g.fillStyle(0xfffbe3).fillTriangle(17,0,-8,20*sign,12,0);
        }
      }else if(b.spell==='flare'){
        g.fillStyle(0xff562c,.45).fillTriangle(-62,0,0,-14,0,14);
        g.fillStyle(0xff8b36,.95).fillCircle(0,0,13).fillTriangle(-36,-6,1,11,6,-10);
        g.fillStyle(0xffee9a).fillCircle(1,0,9).fillTriangle(-21,3,1,8,0,-8);
        g.fillStyle(0xfffbe1).fillCircle(5,-1,5);
      }else if(b.spell==='frost'){
        g.fillStyle(color,.28).fillTriangle(-42,0,0,-12,0,12);
        g.fillStyle(0x73bfff).fillTriangle(-18,0,-8,9,17,0);
        g.fillStyle(0xbdf7ff).fillTriangle(-18,0,-8,-9,17,0);
        g.fillStyle(0xffffff).fillTriangle(-8,3,-8,-4,17,0);
      }else{
        g.fillStyle(color,.37).fillTriangle(-57,0,0,-6,0,6);
        g.lineStyle(2,0xe0ffff,.86).lineBetween(-39,0,10,0);
        g.fillStyle(color).fillTriangle(15,0,-8,10,-4,0).fillTriangle(15,0,-8,-10,-4,0);
        g.fillStyle(0xffffff).fillTriangle(15,0,-2,4,-2,-4);
      }
      g.restore();
    }
    for(const b of m.blades){
      const orbitRadius=m.spellGrowth('orbit').range;
      g.save().translateCanvas(b.x,b.y).rotateCanvas(b.angle);
      if(m.evolved.has('orbit')){
        strokeArc(g.lineStyle(2,0xa9faff,.77),-orbitRadius,0,orbitRadius+12,-.86,0);
      }
      strokeArc(g.lineStyle(12,0xffcd6a,.28),-orbitRadius,0,orbitRadius,-.96,0);
      strokeArc(g.lineStyle(3,0xffdb86,.65),-orbitRadius,0,orbitRadius,-.75,0);
      // Taper both ends of the crescent along the blade's orbit.
      for(let i=-12;i<12;i++){
        const a=i*Math.PI/24,b=(i+1)*Math.PI/24;
        const x1=32*Math.cos(a)-18,x2=32*Math.cos(b)-18;
        const y1=26*Math.sin(a),y2=26*Math.sin(b);
        g.lineStyle(2+11*Math.cos(a),0xffc858).lineBetween(x1,y1,x2,y2);
        g.lineStyle(1+5*Math.cos(a),0xffffde).lineBetween(x1+4,y1,x2+4,y2);
      }
      g.fillStyle(0x82ffff).fillTriangle(16,-7,20,0,11,1).fillTriangle(16,7,20,0,11,1);
      g.restore();
    }
    for(const f of m.fx){
      if(!this.view.effect(f))continue;
      if(f.kind==='warn'||f.kind==='chain'||(f.spell&&f.kind==='spark'))continue;
      const a=f.life/f.maxLife,r=f.r,c=f.color;
      g.save().translateCanvas(f.x,f.y).rotateCanvas(f.angle);
      if(f.kind==='beam'){
        g.lineStyle(f.width*2,c,.26*a).lineBetween(0,0,r,0);
        g.lineStyle(f.width*3,0x8b7dff,.14*a).lineBetween(0,0,r,0);
        g.lineStyle(5,0xa989ff,a).lineBetween(0,-6,r,-6);
        g.lineStyle(5,0x63fff3,a).lineBetween(0,6,r,6);
        g.lineStyle(6,0xffffff,a).lineBetween(0,0,r,0);
        for(let i=1;i<=5;i++){
          const x=r*i/6,span=14*a;
          g.fillStyle(0xd9ffff,.72*a).fillTriangle(x-span,0,x,span,x+span,0).fillTriangle(x-span,0,x,-span,x+span,0);
        }
      }else if(f.kind==='rift'){
        const w=f.width;
        g.fillStyle(0xa983fe,.19*a).fillRoundedRect(-w,-w,r+2*w,2*w,w);
        for(let i=0;i<18;i++){
          const x=i*r/18,next=(i+1)*r/18;
          const y=9*Math.sin(i*2.3),end=9*Math.sin((i+1)*2.3);
          g.lineStyle(16,0x270f55,a).lineBetween(x,y,next,end);
          g.lineStyle(4,0xc49aff,a).lineBetween(x,y,next,end);
          g.lineStyle(1,0xfff8ff,a).lineBetween(x,y,next,end);
          const side=i%2?1:-1,dy=side*w*(.55+.4*Math.cos(i*3.9));
          g.lineStyle(2,c,a).lineBetween(x,y,x+11,dy*.5).lineBetween(x+11,dy*.5,x+6,dy);
          g.fillStyle(0xf4dcff,a).fillTriangle(x-3,dy*a,x+3,dy*a,x+5,dy*a*.48);
        }
      }else if(f.kind==='spark'){
        for(let i=0;i<6;i++){
          g.rotateCanvas(Math.PI/3);
          g.fillStyle(c,a).fillTriangle(r*(1-a),-2,r*(1-a),2,r*(1.25-.72*a),0);
        }
      }else{
        const radius=r*(1-.35*a);
        g.lineStyle(3,c,a).strokeCircle(0,0,radius);
        g.fillStyle(c,a*.12).fillCircle(0,0,r);
        if(f.kind==='burst')for(let i=0;i<12;i++){
          g.rotateCanvas(Math.PI/6);
          g.fillStyle(c,.8*a).fillTriangle(radius*.62,-4,radius*.62,4,r,0);
        }
      }
      g.restore();
    }
  }
  private drawHero(m:GameModel){
    const p=m.player,g=this.dynamic;
    const running=p.runDistance>0;
    const phase=(p.runDistance%LYRA_RUN.stride)/LYRA_RUN.stride;
    const step=Math.floor(phase*LYRA_RUN.frames);
    const frame=running?LYRA_RUN.rows[p.facing]*LYRA_RUN.frames+step:p.facing;
    const texture=running?'lyra-run':'lyra';
    if(this.hero.texture.key!==texture)this.hero.setTexture(texture,frame);
    else if(Number(this.hero.frame.name)!==frame)this.hero.setFrame(frame);
    this.hero.setVisible(true).setFlipX(running&&p.facing>=3&&p.facing<=5)
      .setPosition(p.x,p.y-6)
      .setAlpha(p.hitCooldown>0&&Math.floor(m.time/.08)%2===0?.45:1);

    // The shadow stays on the ground while the boots lift during each stride.
    const ground=p.y+28;
    const lift=running&&step%3===2;
    g.fillStyle(0x071325,.24).fillEllipse(p.x,ground,58,18);
    g.fillStyle(0x020b1c,lift?.35:.64).fillEllipse(p.x,ground,lift?33:43,lift?9:12);
    g.lineStyle(1.5,m.ultimateReady?0xffdf92:0x76d6ec,.68).strokeEllipse(p.x,ground,56,17);
    g.save().translateCanvas(p.x,p.y).rotateCanvas(m.facingAngle)
      .fillStyle(0x07182c,.85).fillTriangle(55,0,42,-8,42,8)
      .fillStyle(0x9cf2ee,.95).fillTriangle(53,0,44,-5,44,5).restore();
    if(m.evolved.size)g.lineStyle(1,0xffd69c,.42).strokeEllipse(p.x,ground,66,21);
    if(m.evadeInvulnerability>0)g.lineStyle(2,0xb8f8ff,.9).strokeEllipse(p.x,p.y,67,83);
  }
  get enemyFrames(){return Array.from(this.views.values(),v=>Number(v.frame.name))}
  get bossEffectTextures(){return Array.from(this.flashes.entries()).filter(([f,v])=>f.spell==='boss'&&v.visible).map(([,v])=>v.texture.key)}
  get enemySkins(){return Array.from(this.views.values(),v=>v.texture.key)}
  get renderedEnemies(){let count=0;for(const v of this.views.values())if(v.visible)count++;return count}
  get displayedPose(){
    return {sheet:this.hero.texture.key,frame:Number(this.hero.frame.name),mirrored:this.hero.flipX};
  }
  private renderEnemy(e:Enemy,m:GameModel){
    const boss=e.kind==='eclipse',spider=e.kind==='construct';
    const size=boss?142:spider?69:56;
    const texture=boss?'stage-bosses':'stage-mobs';
    let phase=e.id*.37;
    let v=this.views.get(e.id);
    if(!this.view.contains(e.x,e.y,size)){
      v?.setVisible(false);this.shadows.get(e.id)?.setVisible(false);return;
    }
    if(!boss&&m.enemies.length>260){
      // Several bodies already cover the same few pixels inside a black hole.
      // Bound only that overdraw; every enemy still moves, hits and drops XP.
      const key=(Math.floor(e.x/18)&0xffff)|(Math.floor(e.y/18)<<16),count=this.crowdCells.get(key)??0;
      if(count>=3){v?.setVisible(false);this.shadows.get(e.id)?.setVisible(false);return}
      this.crowdCells.set(key,count+1);
    }
    if(!v){
      const pooled=this.enemyPool.pop();
      v=pooled?.sprite??this.add.image(0,0,texture).setDepth(3);
      v.setTexture(texture,Math.min(19,m.stageIndex)*4).setDisplaySize(size,size);
      v.setData({walkPhase:phase,walkTime:m.time,walkStride:e.stride});
      this.shadows.set(e.id,pooled?.shadow??this.add.image(0,0,'enemy-shadow').setDepth(1.5).setAlpha(.48));
      this.views.set(e.id,v);
    }
    const elapsed=Math.max(0,Math.min(.12,m.time-(v.getData('walkTime') as number)));
    const distance=Math.max(0,e.stride-(v.getData('walkStride') as number));
    // Cap cadence: fast late-game enemies must still show individual footfalls.
    phase=(v.getData('walkPhase') as number)+(e.moving?elapsed*Math.min(boss?1.8:2.5,Math.max(1.25,distance/Math.max(.001,elapsed)/(boss?115:75))):0);
    v.setData({walkPhase:phase%1,walkTime:m.time,walkStride:e.stride});
    const step=e.moving?Math.floor((phase%1)*4):0;
    const frame=Math.min(19,m.stageIndex)*4+step;
    if(v.texture.key!==texture)v.setTexture(texture,frame);
    else if(Number(v.frame.name)!==frame)v.setFrame(frame);
    v.setDepth(boss?3.2:e.kind==='runner'?3.1:3);
    const sway=e.moving?Math.sin(phase*Math.PI*2):0;
    const lift=e.moving?Math.abs(sway):0;
    const roll=sway*(boss?.035:.065);
    const ground=e.y+size*.37;
    this.shadows.get(e.id)!.setVisible(true).setPosition(e.x,ground).setDisplaySize(size*(.74-.15*lift),size*(.22-.025*lift));
    v.setVisible(true).setPosition(e.x+sway*size*.025,e.y-size*(.05+lift*.085)).setFlipX(e.left)
      .setDisplaySize(size*(1+.035*lift),size*(1-.025*lift)).setRotation(roll)
      .setTint(e.stun>0?0x73f5ff:e.slow>0?0xa2cdff:e.kind==='runner'?0xffb18c:e.kind==='construct'?0xd5e0ff:0xffffff);
    if(e.kind==='eclipse'||e.hp<e.maxHp){this.dynamic.fillStyle(0x091326,.8);this.dynamic.fillRect(e.x-size*.36,e.y-size*.45,size*.72,5);this.dynamic.fillStyle(e.kind==='eclipse'?0xff718d:0x80cfb0);this.dynamic.fillRect(e.x-size*.36,e.y-size*.45,size*.72*e.hp/e.maxHp,4)}
  }
  update(_now:number,delta:number){
    if(!model||!started){this.game.loop.sleep();return}const m=model;
    const prevPulses=m.activeUltimates.map(u=>[u,u.nextPulse,u.meteorLanded] as const);
    // Sub-step large frames; background tab is paused by visibility handlers.
    if(m.phase==='playing'){
      const dx=Number(pressed('d','arrowright'))-Number(pressed('a','arrowleft')),dy=Number(pressed('s','arrowdown'))-Number(pressed('w','arrowup'));
      let remaining=Math.min(delta/1000,.12);while(remaining>1e-9){const dt=Math.min(remaining,.025);m.step(dt,stick.input.x||stick.input.y?stick.input:keyboardMovement.read(dx,dy,_now));remaining-=dt}
    }
    if(m.phase!=='playing'&&this.paintedTime===m.time&&this.paintedPhase===m.phase){this.game.loop.sleep();return}
    this.paintedTime=m.time;this.paintedPhase=m.phase;
    this.syncStage(m);
    this.scenery.draw(m,this.view);
    this.dynamic.clear();const g=this.dynamic,p=m.player;
    for(const u of m.activeUltimates)drawUltimate(g,u);
    this.fieldView.draw(m,g,this.view);
    this.drawHero(m);
    const ids=new Set(m.enemies.map(e=>e.id));for(const id of this.views.keys())if(!ids.has(id))this.releaseEnemy(id);
    this.crowdCells.clear();
    // Retain threatening silhouettes above ordinary mobs in dense groups.
    for(const e of m.enemies)if(e.kind==='eclipse'||e.kind==='runner')this.renderEnemy(e,m);
    for(const e of m.enemies)if(e.kind!=='eclipse'&&e.kind!=='runner')this.renderEnemy(e,m);
    trails(g,m,this.view);
    this.drawMagic(m);
    this.drawLights(m);
    if(p.steering){
      g.save().translateCanvas(p.x,p.y).rotateCanvas(m.facingAngle);
      g.lineStyle(7,0x082235,.85).lineBetween(43,-9,56,0).lineBetween(56,0,43,9);
      g.lineStyle(3,0x8ffcff,1).lineBetween(43,-9,56,0).lineBetween(56,0,43,9);
      g.fillStyle(0xffedb1).fillTriangle(43,-4,49,0,43,4).restore();
    }
    this.drawImpacts(m);
    this.drawBarrageStars(m);
    drawBarrage(this.warnings,m,this.view);
    const boss=m.boss;
    if(boss){
      const {viewWidth:W,viewHeight:H}=m;
      const cx=m.camera.x+W/2,cy=m.camera.y+H/2;
      const dx=boss.x-cx,dy=boss.y-cy;
      const scale=Math.max(Math.abs(dx)/(W/2-24),Math.abs(dy)/(H/2-24));
      if(scale>1){
        g.save().translateCanvas(cx+dx/scale,cy+dy/scale).rotateCanvas(Math.atan2(dy,dx));
        g.fillStyle(0xff718d).fillTriangle(14,0,-9,-11,-9,11);
        g.fillStyle(0xffefec).fillTriangle(9,0,-6,-5,-6,5).restore();
      }
    }
    if(this.inBossFight!==!!m.boss){
      this.inBossFight=!!m.boss;
      updateMusic();
    }
    for(const [ult,prevPulse,landed] of prevPulses){
      if(!landed&&ult.meteorLanded)sound('explosion');
      if(ult.id==='storm'&&prevPulse!==ult.nextPulse&&ult.strikes.length)sound('prism');
    }
    for(const cue of new Set(m.sounds))sound(cue);
    m.sounds.length=0;
    this.uiTick+=delta;if(this.uiTick>=80||lastPhase!==m.phase){this.uiTick=0;paintUI();el('fps').textContent=Math.round(this.game.loop.actualFps)+' FPS'}
    if(m.phase!=='playing')this.game.loop.sleep();
  }
}
btn('start').disabled=true;
new Phaser.Game({type:Phaser.AUTO,parent:'game',width:W,height:H,backgroundColor:'#10243b',scale:{mode:Phaser.Scale.NONE},input:{keyboard:false,mouse:false,touch:false},render:{antialias:true,pixelArt:false},scene:AstralScene,disableContextMenu:true,audio:{disableWebAudio:false}});
if(import.meta.env.DEV&&new URLSearchParams(location.search).get('harness')==='1'){
  const api={
    snapshot:()=>model?{
      time:model.time,stageTime:model.stageTime,camera:model.camera,stage:model.stageIndex,bonuses:model.bonuses,evadeCooldown:model.evadeCooldown,evadeInvulnerability:model.evadeInvulnerability,enemies:model.enemies.length,enemyLimit:model.enemyLimit,pressure:model.encounter,
      phase:model.phase,learned:[...model.learned],bossKills:model.bossKills,tp:profile.tp,xpNeed:model.xpNeed,level:model.level,spells:{...model.spells},passives:{...model.passives},
      evolved:[...model.evolved],player:{...model.player},options:[...model.options],kills:model.kills,boss:!!model.boss,
      playingAudio:scene?.sound.getAllPlaying().map(s=>s.key),
      ultimate:model.activeUltimate?.id,ultimates:model.activeUltimates.map(u=>u.id),cooldown:model.awakenCooldown,ultimateCooldowns:{...model.ultimateCooldowns},bossDefeated:model.bossDefeated,viewport:[model.viewWidth,model.viewHeight],
      items:model.field.items,buffs:model.field.buffs,gardens:model.gardens.length,
      enemyFrames:scene?.enemyFrames,
      bossEffectTextures:scene?.bossEffectTextures,
      barrage:model.barrage.shots.length,charging:model.barrage.charge?.pattern,
      meteorLanded:model.activeUltimates.some(u=>u.meteorLanded),
      enemySkins:scene?.enemySkins,
      renderedEnemies:scene?.renderedEnemies,
      pose:scene?.displayedPose,shots:model.bullets.map(({spell,vx,vy})=>({spell,vx,vy}))
    }:null,
    dropFixture:()=>{if(model)model.field.drop({x:model.player.x,y:model.player.y-120},(()=>{let i=0;return ()=>i++===0?0:.34})())},
    clearItems:()=>{if(model)model.field.items=[]},
    bossSkillFixture:(stage:number)=>{
      if(!model)return;
      model.stageIndex=Math.max(0,Math.min(model.stages.length-1,stage));model.stageTime=model.stage.bossAt;
      model.phase='playing';model.options=[];model.spells={};model.activeUltimates=[];model.bullets=[];model.enemies=[];model.fx=[];
      model.player.x=model.stage.width/2;model.player.y=model.stage.height/2;model.player.hitCooldown=9999;
      model.barrage=new Barrage();
      model.spawnTimer=9999;model.bossSpawned=true;model.bossDefeated=false;model.bossPulse=BOSS_WARNING_SECONDS+.02;
      model.spawn('eclipse',{x:model.player.x-280,y:model.player.y});
      model.spawn('construct',{x:model.player.x+320,y:model.player.y+70});
      scene?.resetVisuals();paintUI(true);scene?.game.loop.wake();
    },
    grantXP:(n:number)=>{model?.grantXP(n);paintUI(true)},
    setTime:(n:number)=>{
      if(!model||model.phase!=='playing')return;
      model.time+=n-model.stageTime;model.stageTime=n;
      model.step(.02,{x:0,y:0});updateMusic();paintUI(true);
    },
    defeatBoss:()=>{
      if(!model?.boss||model.phase!=='playing')return;
      model.boss.hp=0;model.step(.02,{x:0,y:0});paintUI(true);
    },
    advanceStage:()=>{model?.advanceStage();paintUI(true)},
    grantSoul:(_amount:number)=>paintUI(true), // Older local fixtures; casting now costs no points.
    swarmFixture:(stage:number,count:number)=>{
      if(!model)return;
      model.stageIndex=Math.max(0,Math.min(model.stages.length-1,stage));model.stageTime=100;model.phase='playing';model.options=[];
      model.player.x=model.stage.width/2;model.player.y=model.stage.height/2;model.player.hitCooldown=9999;
      model.enemies=[];model.bullets=[];model.fx=[];model.activeUltimates=[];model.ultimateCooldowns={};
      model.barrage=new Barrage();
      model.spawnTimer=9999;model.bossSpawned=true;model.bossDefeated=false;model.level=80;model.xp=0;
      model.spells={star:1,frost:5,orbit:5,garden:5,chain:5,flare:5};model.evolved.clear();model.evolutionRanks={};
      for(const id of model.equipped){model.evolutionRanks[id]=model.evolutionLimit();model.evolved.add(id)}
      model.learned=[...starterIds] as UltimateId[];
      for(let i=0;i<Math.min(model.enemyLimit,count);i++){
        const radius=70+i%19*12,angle=i*2.399;
        model.spawn(i%9===0?'runner':i%3===0?'construct':'wisp',{x:model.player.x+Math.cos(angle)*radius,y:model.player.y+Math.sin(angle)*radius});
        const e=model.enemies.at(-1)!;e.hp=1e6;e.maxHp=2e6;
      }
      scene?.resetVisuals();paintUI(true);
    },
    spawn:(kind:'wisp'|'construct'|'eclipse'|'runner',dx?:number,dy?:number,fixtureHP?:number)=>{
      if(!model)return;
      const count=model.enemies.length;
      model.spawn(kind,dx===undefined?undefined:{x:model.player.x+dx,y:model.player.y+(dy??0)});
      if(model.enemies.length>count&&fixtureHP!==undefined&&Number.isFinite(fixtureHP)&&fixtureHP>0){
        const enemy=model.enemies.at(-1)!;enemy.hp=enemy.maxHp=fixtureHP;
      }
    },
    choose:(id:UpgradeId)=>select(id)
  };
  Object.assign(window,{__NOVA_HARNESS__:api});
}
