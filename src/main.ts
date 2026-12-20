import { itemKinds,ITEMS,type Buff } from './field.ts';
import { FieldView } from './fieldView.ts';
import { dragControl } from './controls.ts';
import { home,emblem } from './menu.ts';
import { ULTIMATES,starterIds,ultimateArt,type UltimateId } from './ultimates.ts';
import { drawUltimate, trails } from './effects.ts';
import Phaser from 'phaser';
import { asset,ASSET_KEYS,LYRA_SHEET,LYRA_RUN,STAGES,NORMAL_STAGES,HARD_STAGES,GROWTH,SPELLS,MAX_SPELLS,PASSIVES,W,H,type UpgradeId,type SpellId,type PassiveId } from './data.ts';
import { GameModel,type Enemy,type Cue,type FX } from './sim.ts';
import './style.css';

const root=document.querySelector<HTMLDivElement>('#app')!;
const timeText=(t:number)=>Math.floor(t/60).toString().padStart(2,'0')+':'+Math.floor(t%60).toString().padStart(2,'0');
root.classList.add('home');
root.innerHTML=`${home}
<header class="top">
  <div class="brand"><span class="brand-mark">✦</span>NOVA</div>
  <div class="top-actions"><button data-settings>설정</button><button id="pause" disabled>일시정지</button></div>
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
    <div class="fps" id="fps"></div>
    <div class="notifications" id="notifications" role="status"></div>
    <div class="boss-meter" id="boss-meter" hidden><span id="boss-name"></span><div class="track"><div id="boss-hp"></div></div></div>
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
        <button class="primary" id="retry">다시 도전</button><button class="secondary" id="back-title">타이틀로</button>
      </div>
    </section>
  </div>
  <div class="bottom">
    <div class="deck">
      <div class="eyebrow">공격 마법 <span id="slot-count"></span></div>
      <div id="spells" class="spell-row"></div>
    </div>
    <div class="traits">
      <div class="eyebrow">궁극기</div>
      <div id="ultimate-list"></div>
    </div>
    <div class="awakening"><select id="learned" aria-label="습득한 궁극기" hidden></select><button id="awaken" disabled><span id="sigil"></span><span class="key">Q</span><span><b id="ability"></b><small id="awaken-status"></small></span></button></div>
  </div>
  <footer>드래그 / WASD / 방향키 이동 · 정지 시 전방 조준 · Q 궁극기 · ESC 일시정지</footer>
</main>`;
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const btn=(id:string)=>el<HTMLButtonElement>(id);
let model:GameModel|null=null, scene:AstralScene|null=null, started=false;
let selected:UltimateId='void';
function selectUltimate(id:UltimateId){
  selected=id;
  const u=ULTIMATES[id];
  for(const button of Array.from(document.querySelectorAll<HTMLButtonElement>('#picker button'))){
    button.setAttribute('aria-pressed',String(button.dataset.id===id));
  }
  el('selection').innerHTML=`<strong style="color:${u.color}">${u.name}</strong> ${u.duration}초 지속 · 쿨타임 ${u.cooldown}초<br>${u.effect}`;
  el('sigil').innerHTML=emblem(id);
  el('ability').textContent=u.name;
}
el('picker').querySelectorAll('button').forEach(button=>button.onclick=()=>selectUltimate(button.dataset.id as UltimateId));
selectUltimate(selected);
const difficulty=el<HTMLSelectElement>('difficulty');
const learned=el<HTMLSelectElement>('learned');
function unlockNormal(){
  difficulty.options[1].disabled=false;
  difficulty.options[1].textContent='보통 · 15스테이지';
}
function unlockHard(){
  difficulty.options[2].disabled=false;
  difficulty.options[2].textContent='어려움 · 20스테이지';
}
try{if(localStorage.getItem('nova-normal-cleared')==='1')unlockHard()}catch{}
try{if(localStorage.getItem('nova-easy-cleared')==='1')unlockNormal()}catch{}
learned.onchange=()=>{
  const id=learned.value as UltimateId;
  if(model?.learned.includes(id)){model.ultimateId=id;paintUI(true)}
};
const stick=dragControl(el('game'),()=>model?.phase==='playing');
const settings=el<HTMLDialogElement>('settings');
const guide=el<HTMLDialogElement>('guide');
btn('guide-open').onclick=()=>guide.showModal();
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
for(const id of ['bgm','sfx'] as const){
  const input=el<HTMLInputElement>(id);
  let saved=null;
  try{saved=localStorage.getItem('nova-'+id)}catch{}
  input.value=saved??'100';
  const sync=()=>{
    gain[id]=input.valueAsNumber/100;
    input.nextElementSibling!.textContent=input.value+'%';
  };
  sync();
  input.oninput=()=>{
    sync();
    try{localStorage.setItem('nova-'+id,input.value)}catch{}
    if(id==='sfx')scene?.sound.setVolume(gain.sfx);
    else updateMusic();
  };
  if(id==='sfx')input.onchange=()=>sound('collect');
}
let best=0; try{best=Number(localStorage.getItem('nova-best-kills')??0)||0}catch{}
const keys=new Set<string>();
const pressed=(...s:string[])=>s.some(k=>keys.has(k));
const volumes:Record<Cue,number>={
  pickup:.26,garden:.17,butterfly:.14,'ult-slice':.16,star:.095,frost:.22,orbit:.13,flare:.18,gravity:.2,prism:.12,sunwheel:.15,awaken:.33,
  collect:.13,level:.28,hit:.28,boss:.36
};
const samples:Partial<Record<Cue,string>>={butterfly:'prism',garden:'gravity',pickup:'collect'};
const lastPlayed=new Map<Cue,number>();
function sound(name:Cue){
  const key=name==='awaken'?'ult-'+(model?.ultimateId==='dawn'?'sun':ultimateArt(model!.ultimateId)):samples[name]??name;
  if(!gain.sfx||!scene?.cache.audio.exists(key))return;
  const interval=name==='orbit'?310:name==='collect'?140:70;
  const now=scene.time.now;
  if(now-(lastPlayed.get(name)??-Infinity)<interval)return;
  lastPlayed.set(name,now);
  const evolved=name in SPELLS&&model?.evolved.has(name as SpellId);
  scene.sound.play(key,{volume:volumes[name],rate:evolved?1.12:name==='butterfly'?1.5:name==='garden'?.78:name==='pickup'?1.45:1});
}
// Start streaming on the first play gesture.
const music=document.createElement('audio');
music.preload='none';
music.id='battle-music';
root.appendChild(music);
const tracks=['garden-1','garden-2'];
let track=-1;
function playTrack(index:number){
  if(model&&model.stages!==STAGES&&(model.bossSpawned||model.stageIndex>=10))index=2;
  if(track!==index){
    track=index;
    music.src=asset(track===2?'audio/afterglow.wav':'audio/'+tracks[track]+'.mp3');
  }
  music.playbackRate=model?.bossSpawned?1.08:1;
  music.volume=gain.bgm*(model?.bossSpawned?.31:.23);
  void music.play().catch(()=>{ /* Playback can be interrupted by pause, mute or retry. */ });
}
function updateMusic(){
  if(!started||!model||model.phase==='lost'||model.phase==='won'){
    music.pause();track=-1;return;
  }
  music.volume=gain.bgm*(model.bossSpawned?.31:.23);
  if(!gain.bgm||model.phase==='paused'||document.hidden){music.pause();return}
  playTrack(track<0?model.stageIndex%tracks.length:track===2?model.stageIndex%2:music.ended?(track+1)%tracks.length:track);
}
music.onended=()=>{
  if(track>=0&&gain.bgm&&model&&model.phase!=='paused'&&!document.hidden){
    playTrack((track+1)%tracks.length);
  }
};
function show(id:string,yes:boolean){el(id).hidden=!yes}
function renderBest(){el('best-score').textContent='최고 격파 기록 · '+best}
renderBest();
function start(){
 if(!scene)return;
 root.classList.remove('home');
 lastPlayed.clear();track=-1;model=new GameModel(undefined,difficulty.value==='hard'&&!difficulty.options[2].disabled?HARD_STAGES:difficulty.value==='normal'&&!difficulty.options[1].disabled?NORMAL_STAGES:STAGES);model.ultimateId=selected;lastNotice='';noticeTime=-100;el('notifications').textContent='';started=true;scene.resetVisuals();show('title',false);show('result',false);show('pause-panel',false);show('upgrade',false);btn('pause').disabled=false;keys.clear();updateMusic();paintUI(true)
}
function toTitle(){
 root.classList.add('home');
 started=false;model=null;keys.clear();scene?.resetVisuals();updateMusic();
 show('title',true);renderBest();paintUI(true);
}
function select(id:UpgradeId){if(model?.choose(id)){sound('level');paintUI(true);keys.clear()}}
function pause(){if(model&&(model.phase==='playing'||model.phase==='paused')){model.togglePause();keys.clear();updateMusic();paintUI(true)}}
function awaken(){if(model?.awaken())paintUI(true)}
btn('start').onclick=start;btn('retry').onclick=start;btn('back-title').onclick=toTitle;btn('quit').onclick=toTitle;btn('pause').onclick=pause;btn('resume').onclick=pause;btn('awaken').onclick=awaken;
// A second finger during a drag does not produce a synthetic click.
btn('awaken').onpointerdown=e=>{
  if(e.pointerType==='touch'&&!btn('awaken').disabled){e.preventDefault();awaken()}
};
const controlKey=(e:KeyboardEvent)=>/^Key[WASDQ]$/.test(e.code)?e.code.slice(3).toLowerCase():e.key.toLowerCase();
document.addEventListener('keydown',e=>{
 if(settings.open||guide.open)return;
 const k=controlKey(e);if(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright','escape','q','1','2','3'].includes(k)&&started)e.preventDefault();
 if(e.repeat&&['escape','q','1','2','3'].includes(k))return;
 keys.add(k);if(k==='escape')pause();if(k==='q')awaken();if(model?.phase==='upgrade'&&['1','2','3'].includes(k)){const id=model.options[Number(k)-1];if(id)select(id)}
});
document.addEventListener('keyup',e=>keys.delete(controlKey(e)));
window.addEventListener('blur',()=>{keys.clear();if(model?.phase==='playing')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&model?.phase==='playing')pause();else updateMusic()});
let lastPhase='',lastNotice='',noticeTime=-100;
function icon(key:string){
  const extension=key in SPELLS?'.webp':key in PASSIVES&&key!=='vigor'&&key!=='haste'?'.svg':'.png';
  return `<img src="${asset('icons/'+key+extension)}" alt="">`;
}

function renderLoadout(m:GameModel){
  const spells=m.equipped;
  el('slot-count').textContent=spells.length+' / '+MAX_SPELLS;
  el('spells').innerHTML=Array.from({length:MAX_SPELLS},(_,slot)=>{
    const id=spells[slot];
    if(!id)return `<div class="empty-slot" aria-label="빈 마법 칸 ${slot+1}"><span>✧</span></div>`;
    const evolved=m.evolved.has(id);
    const info=evolved?SPELLS[id].evolution:SPELLS[id];
    const rank=m.evolutionRank(id);
    const label=evolved?('★'.repeat(Math.min(5,rank))+(rank>5?' +'+(rank-5):'')):m.spells[id]===SPELLS[id].max?'진화 가능':'Lv. '+m.spells[id];
    return `<div class="spell ${evolved?'evolved':''}" title="${info.name} · ${info.description} · ${m.growthText(id)}">
      ${icon(id)}<span><span class="spell-name">${info.name}</span><b>${label}</b></span>
    </div>`;
  }).join('');

}

function choiceInfo(m:GameModel,id:UpgradeId){
  if(id==='heal')return {icon:id,name:'별빛 회복',type:'즉시 회복',description:'체력을 최대 40 회복합니다.',bonus:'장착 칸을 쓰지 않습니다.'};
  if(id.startsWith('evolve:')){
    const base=id.slice('evolve:'.length) as Exclude<SpellId,'star'>;
    const spell=SPELLS[base];
    const rank=m.evolutionRank(base);
    return {icon:base,...spell.evolution,type:spell.name+' 진화 ★'+(rank+1),bonus:m.growthText(base,rank)+' → '+m.growthText(base,rank+1)+(rank?' · 피해 배율 +8%p':' · 피해 +25%')};
  }
  if(id in PASSIVES){
    const passive=PASSIVES[id as PassiveId];
    const level=m.passives[id as PassiveId]??0;
    return {...passive,type:'패시브 · Lv. '+(level+1)+' / '+passive.max,bonus:'공격 마법 칸을 쓰지 않습니다.'};
  }
  const key=id as SpellId;
  const spell=SPELLS[key],level=m.spells[key]??0;
  const type=level?'마법 강화 · Lv. '+level+' → '+(level+1):'새 마법 · Lv. 1';
  const bonus=level?'기본 피해의 52% 추가':'기본 피해 '+spell.damage+' · 마법 1칸';
  return {icon:key,name:spell.name,type,description:spell.description,bonus};
}

function renderChoices(m:GameModel){
  const used=m.equipped.length;
  const later=Object.values(SPELLS).filter(spell=>spell.unlockedAt>m.level+1);
  const next=Math.min(...later.map(spell=>spell.unlockedAt));
  let hint='';
  if(used===MAX_SPELLS)hint='새 마법 장착 불가';
  else if(later.length)hint='LV. '+next+'에 '+later.filter(s=>s.unlockedAt===next).map(s=>s.name).join(' · ')+' 추가';
  el('upgrade-context').textContent=[`LV. ${m.level+1}`,`공격 마법 ${used} / ${MAX_SPELLS}`,hint].filter(Boolean).join('　·　');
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
  if(force||(m.phase==='won'&&lastPhase!=='won')||lastStage!==m.stageIndex){
    renderStage(m);
    lastStage=m.stageIndex;
  }
  if(force)renderLoadout(m);
  const ul=el('ultimate-list');
  const signature=m.learned.join()+m.ultimateId+(m.ultimateReady?'ready':'waiting');
  if(ul.dataset.signature!==signature){
    ul.dataset.signature=signature;
    ul.replaceChildren(...m.learned.map(id=>{
      const button=document.createElement('button');
      button.innerHTML=emblem(id);
      button.title=ULTIMATES[id].name+' · 클릭 / 터치로 사용';
      button.setAttribute('aria-label',ULTIMATES[id].name);
      button.className=(m.ultimateId===id?'selected ':'')+(m.ultimateReady?'ready':'');
      const cast=()=>{
        if(m.phase!=='playing'||!m.ultimateReady)return;
        m.ultimateId=id;
        awaken();
      };
      button.onclick=cast;
      button.onpointerdown=event=>{
        if(event.pointerType==='touch'){event.preventDefault();cast()}
      };
      return button;
    }));
    if(!m.learned.length)ul.textContent='2스테이지 클리어 시 습득';
  }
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
  el('hp-number').textContent=Math.ceil(p.hp)+' / '+p.maxHp;
  el('hp-bar').style.width=(100*p.hp/p.maxHp)+'%';
  el('xp-number').textContent=m.xp+' / '+m.xpNeed;
  el('xp-bar').style.width=Math.min(100,100*m.xp/m.xpNeed)+'%';
  if(learned.dataset.ids!==m.learned.join()){
    learned.dataset.ids=m.learned.join();
    learned.innerHTML=m.learned.map(id=>`<option value="${id}">${ULTIMATES[id].name}</option>`).join('');
  }
  learned.hidden=true;
  learned.value=m.ultimateId;
  if(el('sigil').dataset.id!==m.ultimateId){
    el('sigil').dataset.id=m.ultimateId;
    el('sigil').innerHTML=emblem(m.ultimateId);
  }
  el('ability').textContent=ULTIMATES[m.ultimateId].name;
  if(m.phase==='won'&&m.stages===STAGES&&difficulty.options[1].disabled){
    unlockNormal();try{localStorage.setItem('nova-easy-cleared','1')}catch{}
  }
  if(m.phase==='won'&&m.stages===NORMAL_STAGES&&difficulty.options[2].disabled){
    unlockHard();try{localStorage.setItem('nova-normal-cleared','1')}catch{}
  }
  btn('awaken').disabled=!(model&&m.ultimateReady&&m.phase==='playing');
  el('awaken-status').textContent=!m.ultimateUnlocked?'2스테이지 클리어 시 해금':m.activeUltimate?'발동 중 '+Math.ceil(m.activeUltimate.spec.duration-m.activeUltimate.age)+'초':m.awakenCooldown>0?Math.ceil(m.awakenCooldown)+'초 후 준비':'사용 가능';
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
    el('result-stage').textContent=el('stage-number').textContent+' · '+m.stage.name;
    el('result-title').textContent=m.phase==='won'?'모든 스테이지 클리어':'별빛이 잠들다';
    const outOfTime=m.phase==='lost'&&m.stageTime>=m.stage.duration;
    el('result-info').textContent=timeText(m.time)+' 생존 · '+m.kills+' 격파 · LV. '+m.level+(outOfTime?' · 시간 내 보스 격파 실패':'');
    if(m.phase==='won'&&m.stages===STAGES)el('result-info').textContent+=' · 보통 난이도 해금';
    if(m.phase==='won'&&m.stages===NORMAL_STAGES)el('result-info').textContent+=' · 어려움 난이도 해금';
    if(m.phase==='won')el('result-info').textContent+=' · 습득 '+ULTIMATES[m.ultimateId].name;
    if(m.kills>best){best=m.kills;try{localStorage.setItem('nova-best-kills',String(best))}catch{}}
    updateMusic();
  }
  if(m.phase!=='playing'||!model)stick.reset();
  lastPhase=m.phase;
}
let lastStage=-1;
paintUI(true);

class AstralScene extends Phaser.Scene {
  private hero!:Phaser.GameObjects.Image;
  private ground!:Phaser.GameObjects.Image;
  private currentStage=-1;
  private fieldView!:FieldView;
  private dynamic!:Phaser.GameObjects.Graphics;
  private views=new Map<number,Phaser.GameObjects.Image>();
  private uiTick=0;private inBossFight=false;
  constructor(){super('astral')}
  preload(){
    this.load.spritesheet('walk',asset('enemies/walk.webp'),{frameWidth:192,frameHeight:192});
    for(const key of [...itemKinds,'butterfly','garden'])this.load.image(key,asset('icons/'+key+'.webp'));
    this.load.spritesheet('lyra',asset(LYRA_SHEET.path),{frameWidth:LYRA_SHEET.frameSize,frameHeight:LYRA_SHEET.frameSize});
    this.load.spritesheet('lyra-run',asset(LYRA_RUN.path),{frameWidth:LYRA_RUN.frameSize,frameHeight:LYRA_RUN.frameSize});
    STAGES.forEach((s,i)=>this.load.image('map'+i,asset(s.map)));
    for(const [key,path] of Object.entries(ASSET_KEYS))this.load.image(key,asset(path));
    for(const id of [...starterIds,'seal','slash','shatter']){
      this.load.image('ult-'+id,asset('effects/ult-'+id+'.webp'));
    }
    const cues=[...Object.keys(volumes).filter(k=>k!=='awaken'&&!(k in samples)),...starterIds.map(id=>'ult-'+id)];
    for(const name of cues)this.load.audio(name,asset('audio/'+name+'.wav'));
  }
  create(){
    this.ground=this.add.image(0,0,'map0').setOrigin(0).setTint(0xc2d4df);
    this.fieldView=new FieldView(this);
    this.dynamic=this.add.graphics().setDepth(2);
    this.warnings=this.add.graphics().setDepth(5);
    this.hero=this.add.image(W/2,H/2,'lyra',2).setDepth(4).setScale(80/LYRA_SHEET.frameSize);
    this.sound.setVolume(gain.sfx);
    new ResizeObserver(()=>this.resizeView()).observe(el('game'));
    this.resizeView();
    scene=this;this.hero.setVisible(false);btn('start').disabled=false;
  }
  private resizeView(){
    const {clientWidth:w,clientHeight:h}=el('game');
    if(!w||!h)return;
    const ratio=Math.min((w/h>2?1500:1280)/w,1160/h);
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if(width!==this.scale.width||height!==this.scale.height)this.scale.resize(width,height);
  }
  resetVisuals(){if(!this.hero)return;for(const v of this.views.values())v.destroy();this.views.clear();this.fieldView.clear();this.dynamic.clear();this.warnings.clear();
    for(const v of this.flashes.values())v.destroy();
    for(const light of this.spellLights)light.setVisible(false);
    this.flashes.clear();this.hero.setVisible(!!model)}
  private syncStage(m:GameModel){
    if(this.currentStage!==m.stageIndex){
      this.currentStage=m.stageIndex;
      this.ground.setTexture('map'+STAGES.findIndex(s=>s.map===m.stage.map)).setTint(m.stageIndex>=10?m.stage.tint:0xc2d4df).setDisplaySize(m.stage.width,m.stage.height);
    }
    m.viewWidth=this.scale.width;m.viewHeight=this.scale.height;
    const camera=m.camera;
    this.cameras.main.setScroll(camera.x,camera.y);
    el('arena').classList.toggle('near-top',m.player.y-camera.y<85);
  }
  private spellLights:Phaser.GameObjects.Image[]=[];
  private drawLights(m:GameModel){
    // Share soft, additive lights between casts without allocating sprites every frame.
    let count=0;
    const light=(x:number,y:number,color:number,size:number,alpha:number,texture='glow',angle=0)=>{
      const v=this.spellLights[count]??=this.add.image(0,0,'glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(2.5);
      if(v.texture.key!==texture)v.setTexture(texture);
      v.setVisible(true).setRotation(angle).setPosition(x,y).setTint(color).setDisplaySize(size,size).setAlpha(alpha);
      count++;
    };
    for(const b of m.bullets){
      if(b.spell==='blade'){
        const angle=Math.atan2(b.vy,b.vx);
        light(b.x,b.y,0xffc861,96,.33);
        light(b.x-28*Math.cos(angle),b.y-28*Math.sin(angle),0xfff3c9,133,1,'ult-blade',angle-Math.PI/2);
      }else light(b.x,b.y,SPELLS[b.spell].color,b.spell==='flare'?136:85,.65);
    }
    for(const b of m.blades){
      light(b.x,b.y,0xffcc65,98,.56);
      light(b.x,b.y,0xffdc93,100,.84,'ult-slash',b.angle-.8);
    }
    for(const f of m.fx){
      if(f.kind!=='beam'&&f.kind!=='rift')continue;
      const d=f.r*(1-f.life/f.maxLife);
      light(f.x+Math.cos(f.angle)*d,f.y+Math.sin(f.angle)*d,f.color,150,.8);
    }
    const u=m.activeUltimate;
    if(u){
      const color=parseInt(u.spec.color.slice(1),16);
      const t=u.age,a=Math.min(1,(u.spec.duration-t)*4);
      const pulse=Math.max(0,(u.nextPulse-t)/u.spec.interval);
      const {x,y}=u.center;
      light(m.player.x,m.player.y,0xffffff,174+10*pulse,a*(u.id==='blade'?.75:.48)*Math.min(1,.22+t*1.8),'ult-seal',-t*.85);
      if(u.id==='void')light(x,y,0xffffff,372+18*pulse,a,'ult-void',t*1.9);
      if(u.id==='sun')light(x,y,0xffffff,435,a*.58,'ult-sun',t*.54);
      if(u.id==='ice')light(x,y-68,0xffffff,94,a,'ult-ice');
      if(u.id==='storm'&&u.strikes.length){
        const first=u.strikes[0];
        light(first.x+24,first.y-55,0xffffff,166,a*pulse,'ult-storm');
      }
      if(u.id==='meteor')for(const pos of u.strikes){
        light(pos.x+56,pos.y-62,0xffffff,293,pulse,'ult-meteor',-.18);
        light(pos.x,pos.y,0xffbd68,262,pulse,'ult-shatter',t);
      }
      for(const pos of u.strikes)light(pos.x,pos.y,color,u.id==='meteor'?385:170,.9);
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
  private warnings!:Phaser.GameObjects.Graphics;
  private drawImpacts(m:GameModel){
    // Warnings must remain visible over sprites and player effects.
    this.warnings.clear();
    for(const [f,image] of this.flashes){
      if(!m.fx.includes(f)){image.destroy();this.flashes.delete(f)}
    }
    for(const f of m.fx){
      const a=f.life/f.maxLife,t=1-a;
      if(f.kind==='warn'){
        this.warnings.fillStyle(0xef3059,.12+.12*t).fillCircle(f.x,f.y,f.r)
          .lineStyle(6,0x531733,.8).strokeCircle(f.x,f.y,f.r)
          .lineStyle(3,f.color,1).strokeCircle(f.x,f.y,f.r)
          .lineStyle(2,0xffebcb,.9).strokeCircle(f.x,f.y,f.r*t);
        continue;
      }
      if(!f.spell)continue;
      const g=this.dynamic,r=f.r,c=f.color;
      let flash=this.flashes.get(f);
      if(!flash){
        flash=this.add.image(f.x,f.y,f.spell==='blade'||f.kind==='burst'?'ult-shatter':'impact').setDepth(3.5).setBlendMode(Phaser.BlendModes.ADD);
        this.flashes.set(f,flash);
      }
      const size=r*(1.45+t*.9);
      flash.setTint(c).setRotation(f.angle+t*.45).setDisplaySize(size,size).setAlpha(a*(f.spell==='awaken'?.4:.9));
      g.save().translateCanvas(f.x,f.y).rotateCanvas(f.angle);
      if(f.spell==='orbit'||f.spell==='sunwheel'){
        const turn=f.spell==='orbit'?1:-1;
        g.rotateCanvas(turn*t*2);
        for(let i=0;i<3;i++){
          g.lineStyle(5-i,c,a*(1-i*.25)).beginPath().arc(0,0,r*(.58+.22*i),-1.2,.85).strokePath();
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
      if(b.spell==='blade'||b.spell==='butterfly')continue;
      const color=SPELLS[b.spell].color;
      g.save().translateCanvas(b.x,b.y).rotateCanvas(Math.atan2(b.vy,b.vx));
      if(m.evolved.has(b.spell)){
        g.fillStyle(0xffe096,.58).fillTriangle(-6,-6,-46,-11,-6,-2).fillTriangle(-6,6,-46,11,-6,2);
      }
      if(b.spell==='sunwheel'){
        g.fillStyle(0xff732c,.2).fillTriangle(-68,0,0,-22,0,22);
        g.rotateCanvas(m.time*19);
        g.lineStyle(13,0xfd6628,.38).beginPath().arc(0,0,27,-1.6,1.6).strokePath();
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
        g.lineStyle(2,0xa9faff,.77).beginPath().arc(-orbitRadius,0,orbitRadius+12,-.86,0).strokePath();
      }
      g.lineStyle(12,0xffcd6a,.28).beginPath().arc(-orbitRadius,0,orbitRadius,-.96,0).strokePath();
      g.lineStyle(3,0xffdb86,.65).beginPath().arc(-orbitRadius,0,orbitRadius,-.75,0).strokePath();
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
      if(f.kind==='warn'||(f.spell&&f.kind==='spark'))continue;
      const a=f.life/f.maxLife,r=f.r,c=f.color;
      g.save().translateCanvas(f.x,f.y).rotateCanvas(f.angle);
      if(f.kind==='beam'){
        g.lineStyle(f.width*2,c,.26*a).lineBetween(0,0,r,0);
        g.lineStyle(5,0xa989ff,a).lineBetween(0,-6,r,-6);
        g.lineStyle(5,0x63fff3,a).lineBetween(0,6,r,6);
        g.lineStyle(6,0xffffff,a).lineBetween(0,0,r,0);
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
    if(m.evolved.size)g.lineStyle(1,0xffd69c,.42).strokeEllipse(p.x,ground,66,21);
  }
  get enemyFrames(){return Array.from(this.views.values(),v=>Number(v.frame.name))}
  get displayedPose(){
    return {sheet:this.hero.texture.key,frame:Number(this.hero.frame.name),mirrored:this.hero.flipX};
  }
  private renderEnemy(e:Enemy,m:GameModel){
    const boss=e.kind==='eclipse',spider=e.kind==='construct';
    const size=boss?142:spider?69:56;
    const phase=e.stride/(boss?76:spider?41:37)+e.id*.37;
    const step=e.moving?Math.floor(phase*4)%4:0;
    const frame=(boss?8:spider?4:0)+step;
    let v=this.views.get(e.id);
    if(!v){
      v=this.add.image(e.x,e.y,'walk',frame).setDepth(3).setDisplaySize(size,size);
      this.views.set(e.id,v);
    }
    if(Number(v.frame.name)!==frame)v.setFrame(frame);
    const lift=e.moving?Math.sin(phase*Math.PI*2)**2:0;
    const ground=e.y+size*(.37-lift*.019);
    this.dynamic.fillStyle(0x02091c,.48).fillEllipse(e.x,ground,size*(.74-.11*lift),size*.22);
    v.setPosition(e.x,e.y-size*(.05+lift*.041)).setFlipX(e.left)
      .setTint(e.stun>0?0x73f5ff:e.slow>0?0xa2cdff:e.kind==='runner'?0xff794a:m.stage.tint);
    if(e.kind==='eclipse'||e.hp<e.maxHp){this.dynamic.fillStyle(0x091326,.8);this.dynamic.fillRoundedRect(e.x-size*.36,e.y-size*.45,size*.72,5,2);this.dynamic.fillStyle(e.kind==='eclipse'?0xff718d:0x80cfb0);this.dynamic.fillRect(e.x-size*.36,e.y-size*.45,size*.72*e.hp/e.maxHp,4)}
  }
  update(_now:number,delta:number){
    if(!model||!started)return;const m=model;
    const prevPulse=m.activeUltimate?.nextPulse;
    // Sub-step large frames; background tab is paused by visibility handlers.
    if(m.phase==='playing'){
      const dx=Number(pressed('d','arrowright'))-Number(pressed('a','arrowleft')),dy=Number(pressed('s','arrowdown'))-Number(pressed('w','arrowup'));
      let remaining=Math.min(delta/1000,.12);while(remaining>1e-9){const dt=Math.min(remaining,.025);m.step(dt,stick.input.x||stick.input.y?stick.input:{x:dx,y:dy});remaining-=dt}
    }
    this.syncStage(m);
    this.dynamic.clear();const g=this.dynamic,p=m.player;
    if(m.activeUltimate)drawUltimate(g,m.activeUltimate);
    this.fieldView.draw(m,g);
    this.drawHero(m);
    const ids=new Set(m.enemies.map(e=>e.id));for(const [id,v] of this.views)if(!ids.has(id)){v.destroy();this.views.delete(id)}
    for(const e of m.enemies)this.renderEnemy(e,m);
    for(const gem of m.gems){g.fillStyle(0x87f4e6,.92);g.fillTriangle(gem.x,gem.y-6,gem.x+4,gem.y,gem.x,gem.y+6);g.fillTriangle(gem.x,gem.y-6,gem.x-4,gem.y,gem.x,gem.y+6)}
    trails(g,m);
    this.drawMagic(m);
    this.drawLights(m);
    if(p.steering){
      g.save().translateCanvas(p.x,p.y).rotateCanvas(m.facingAngle);
      g.lineStyle(7,0x082235,.85).lineBetween(43,-9,56,0).lineBetween(56,0,43,9);
      g.lineStyle(3,0x8ffcff,1).lineBetween(43,-9,56,0).lineBetween(56,0,43,9);
      g.fillStyle(0xffedb1).fillTriangle(43,-4,49,0,43,4).restore();
    }
    this.drawImpacts(m);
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
    if(this.inBossFight!==m.bossSpawned){
      this.inBossFight=m.bossSpawned;
      updateMusic();
    }
    const ult=m.activeUltimate;
    if(ult&&prevPulse!==ult.nextPulse&&ult.strikes.length)sound(ult.id==='meteor'?'flare':'prism');
    for(const cue of new Set(m.sounds))sound(cue);
    m.sounds.length=0;
    this.uiTick+=delta;if(this.uiTick>=80||lastPhase!==m.phase){this.uiTick=0;paintUI();el('fps').textContent=Math.round(this.game.loop.actualFps)+' FPS'}
  }
}
btn('start').disabled=true;
new Phaser.Game({type:Phaser.AUTO,parent:'game',width:W,height:H,backgroundColor:'#10243b',scale:{mode:Phaser.Scale.NONE},input:{keyboard:false,mouse:false,touch:false},render:{antialias:true,pixelArt:false},scene:AstralScene,disableContextMenu:true,audio:{disableWebAudio:false}});
if(import.meta.env.DEV&&new URLSearchParams(location.search).get('harness')==='1'){
  const api={
    snapshot:()=>model?{
      time:model.time,stageTime:model.stageTime,camera:model.camera,stage:model.stageIndex,
      phase:model.phase,xpNeed:model.xpNeed,level:model.level,spells:{...model.spells},passives:{...model.passives},
      evolved:[...model.evolved],player:{...model.player},options:[...model.options],kills:model.kills,boss:!!model.boss,
      playingAudio:scene?.sound.getAllPlaying().map(s=>s.key),
      ultimate:model.activeUltimate?.id,cooldown:model.awakenCooldown,viewport:[model.viewWidth,model.viewHeight],
      items:model.field.items,buffs:model.field.buffs,gardens:model.gardens.length,
      enemyFrames:scene?.enemyFrames,
      pose:scene?.displayedPose,shots:model.bullets.map(({spell,vx,vy})=>({spell,vx,vy}))
    }:null,
    dropFixture:()=>{if(model)model.field.drop({x:model.player.x,y:model.player.y-120},(()=>{let i=0;return ()=>i++===0?0:.34})())},
    clearItems:()=>{if(model)model.field.items=[]},
    grantXP:(n:number)=>{model?.grantXP(n);paintUI(true)},
    setTime:(n:number)=>{
      if(!model||model.phase!=='playing')return;
      model.time+=n-model.stageTime;model.stageTime=n;
      model.step(.02,{x:0,y:0});paintUI(true);
    },
    defeatBoss:()=>{
      if(!model?.boss||model.phase!=='playing')return;
      model.boss.hp=0;model.step(.02,{x:0,y:0});paintUI(true);
    },
    spawn:(kind:'wisp'|'construct'|'eclipse',dx?:number,dy?:number)=>{
      if(model)model.spawn(kind,dx===undefined?undefined:{x:model.player.x+dx,y:model.player.y+(dy??0)});
    },
    choose:(id:UpgradeId)=>select(id)
  };
  Object.assign(window,{__NOVA_HARNESS__:api});
}
