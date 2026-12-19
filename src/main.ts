import Phaser from 'phaser';
import { asset,ASSET_KEYS,LYRA_SHEET,LYRA_RUN,STAGES,GROWTH,SPELLS,MAX_SPELLS,PASSIVES,W,H,type UpgradeId,type SpellId,type PassiveId } from './data.ts';
import { GameModel,type Enemy,type Cue,type FX } from './sim.ts';
import './style.css';

const root=document.querySelector<HTMLDivElement>('#app')!;
const timeText=(t:number)=>Math.floor(t/60).toString().padStart(2,'0')+':'+Math.floor(t%60).toString().padStart(2,'0');
const unlockText='LV. '+GROWTH.awakenLevel+'에서 해금';
root.innerHTML=`
<header class="top">
  <div class="brand"><span class="brand-mark">✦</span>NOVA</div>
  <div class="top-actions"><button id="sound" aria-label="소리 전환">소리 켜기</button><button id="pause" disabled>일시정지</button></div>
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
    <div class="fps" id="fps"></div>
    <div class="notifications" id="notifications" role="status"></div>
    <div class="boss-meter" id="boss-meter" hidden><span id="boss-name"></span><div class="track"><div id="boss-hp"></div></div></div>
    <section class="overlay title-overlay" id="title">
      <div class="title-copy">
        <span class="title-kicker">별빛 마법사 · 리라</span>
        <h1>NOVA</h1>
        <p>마법을 골라 진화시키고 패시브로 힘을 더하세요.<br>4분 안에 보스를 쓰러뜨리면 바로 다음 전장으로 이동합니다.</p>
        <div class="title-meta">스테이지 ${STAGES.length}개 <span>·</span> 각 ${STAGES[0].duration/60}분 <span>·</span> 공격 마법 최대 ${MAX_SPELLS}개</div>
        <ol class="journey">${STAGES.map(stage=>`<li><img src="${asset(stage.map)}" alt="">${stage.name}</li>`).join('')}</ol>
        <button class="primary" id="start">전투 시작 <span>✦</span></button>
        <div class="how">WASD / 방향키로 이동·조준　·　멈추면 자동 조준　·　Q 별의 축복</div>
        <div class="record" id="best-score"></div>
      </div>
      <div class="title-art"><img src="${asset('portraits/lyra.webp')}" alt="별빛 마법사 리라"></div>
    </section>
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
      <div class="eyebrow">패시브</div>
      <div id="passives"></div>
    </div>
    <div class="awakening"><button id="awaken" disabled><img src="${asset('icons/awaken.webp')}" alt=""><span class="key">Q</span><span><b>별의 축복</b><small id="awaken-status">${unlockText}</small></span></button></div>
  </div>
  <footer>마법 레벨 5 달성 후 진화 가능 <span>·</span> 결정으로 경험치 획득 <span>·</span> ESC 일시정지<br><small>Art by NOVA with VARCO 3D · Powered by VARCO Sound</small></footer>
</main>`;
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const btn=(id:string)=>el<HTMLButtonElement>(id);
let model:GameModel|null=null, scene:AstralScene|null=null, started=false, muted=true;
let best=0; try{best=Number(localStorage.getItem('nova-best-kills')??0)||0}catch{}
const keys=new Set<string>();
const pressed=(...s:string[])=>s.some(k=>keys.has(k));
const volumes:Record<Cue,number>={
  star:.095,frost:.22,orbit:.13,flare:.18,gravity:.2,prism:.12,sunwheel:.15,awaken:.33,
  collect:.13,level:.28,hit:.28,boss:.36
};
const lastPlayed=new Map<Cue,number>();
function sound(name:Cue){
  if(muted||!scene?.cache.audio.exists(name))return;
  const interval=name==='orbit'?310:name==='collect'?140:70;
  const now=scene.time.now;
  if(now-(lastPlayed.get(name)??-Infinity)<interval)return;
  lastPlayed.set(name,now);
  const evolved=name in SPELLS&&model?.evolved.has(name as SpellId);
  scene.sound.play(name,{volume:volumes[name],rate:evolved?1.12:1});
}
// Stream from the static site only after the player enables sound.
const music=document.createElement('audio');
music.preload='none';
music.id='battle-music';
root.appendChild(music);
const tracks=['garden-1','garden-2'];
let track=-1;
function playTrack(index:number){
  if(track!==index){
    track=index;
    music.src=asset('audio/'+tracks[track]+'.mp3');
  }
  music.playbackRate=model?.bossSpawned?1.08:1;
  music.volume=model?.bossSpawned?.31:.23;
  void music.play().catch(()=>{ /* Playback can be interrupted by pause, mute or retry. */ });
}
function updateMusic(){
  if(!started||!model||model.phase==='lost'||model.phase==='won'){
    music.pause();track=-1;return;
  }
  if(muted||model.phase==='paused'||document.hidden){music.pause();return}
  playTrack(track<0?model.stageIndex%tracks.length:music.ended?(track+1)%tracks.length:track);
}
music.onended=()=>{
  if(track>=0&&!muted&&model&&model.phase!=='paused'&&!document.hidden){
    playTrack((track+1)%tracks.length);
  }
};
function show(id:string,yes:boolean){el(id).hidden=!yes}
function renderBest(){el('best-score').textContent='최고 격파 기록 · '+best}
renderBest();
function start(){
 if(!scene)return;
 lastPlayed.clear();track=-1;model=new GameModel();lastNotice='';noticeTime=-100;el('notifications').textContent='';started=true;scene.resetVisuals();show('title',false);show('result',false);show('pause-panel',false);show('upgrade',false);btn('pause').disabled=false;keys.clear();updateMusic();paintUI(true)
}
function toTitle(){
 started=false;model=null;keys.clear();scene?.resetVisuals();updateMusic();
 show('title',true);renderBest();paintUI(true);
}
function select(id:UpgradeId){if(model?.choose(id)){sound('level');paintUI(true);keys.clear()}}
function pause(){if(model&&(model.phase==='playing'||model.phase==='paused')){model.togglePause();keys.clear();updateMusic();paintUI(true)}}
function awaken(){if(model?.awaken())paintUI(true)}
btn('start').onclick=start;btn('retry').onclick=start;btn('back-title').onclick=toTitle;btn('quit').onclick=toTitle;btn('pause').onclick=pause;btn('resume').onclick=pause;btn('awaken').onclick=awaken;
btn('sound').onclick=()=>{muted=!muted;if(muted)scene?.sound.stopAll();btn('sound').textContent=muted?'소리 켜기':'음소거';updateMusic()};
const controlKey=(e:KeyboardEvent)=>/^Key[WASDQ]$/.test(e.code)?e.code.slice(3).toLowerCase():e.key.toLowerCase();
document.addEventListener('keydown',e=>{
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
  const spells=Object.keys(m.spells) as SpellId[];
  el('slot-count').textContent=spells.length+' / '+MAX_SPELLS;
  el('spells').innerHTML=Array.from({length:MAX_SPELLS},(_,slot)=>{
    const id=spells[slot];
    if(!id)return `<div class="empty-slot" aria-label="빈 마법 칸 ${slot+1}"><span>✧</span></div>`;
    const evolved=m.evolved.has(id);
    const info=evolved?SPELLS[id].evolution:SPELLS[id];
    const label=evolved?'✦ 진화':m.spells[id]===SPELLS[id].max?'진화 가능':'Lv. '+m.spells[id];
    return `<div class="spell ${evolved?'evolved':''}" title="${info.name} · ${info.description}">
      ${icon(id)}<span><span class="spell-name">${info.name}</span><b>${label}</b></span>
    </div>`;
  }).join('');
  const passives=Object.keys(m.passives) as PassiveId[];
  el('passives').innerHTML=passives.length?passives.map(id=>{
    const passive=PASSIVES[id],level=m.passives[id];
    return `<span class="passive" title="${passive.name} Lv. ${level} · ${passive.description}" aria-label="${passive.name} 레벨 ${level}">
      ${icon(passive.icon)}<b>${level}</b>
    </span>`;
  }).join(''):'<span class="traits-empty">레벨 업 시 선택 가능</span>';
}

function choiceInfo(m:GameModel,id:UpgradeId){
  if(id==='heal')return {icon:id,name:'별빛 회복',type:'즉시 회복',description:'체력을 최대 40 회복합니다.',bonus:'장착 칸을 쓰지 않습니다.'};
  if(id.startsWith('evolve:')){
    const base=id.slice('evolve:'.length) as SpellId;
    const spell=SPELLS[base];
    return {icon:base,...spell.evolution,type:spell.name+' 진화',bonus:'피해 +25% · 기존 칸 유지'};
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
  const used=Object.keys(m.spells).length;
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
  el('level').textContent='LV. '+m.level;
  el('timer').textContent=timeText(m.stageTime);
  el('kills').textContent=String(m.kills);
  el('hp-number').textContent=Math.ceil(p.hp)+' / '+p.maxHp;
  el('hp-bar').style.width=(100*p.hp/p.maxHp)+'%';
  el('xp-number').textContent=m.xp+' / '+m.xpNeed;
  el('xp-bar').style.width=Math.min(100,100*m.xp/m.xpNeed)+'%';
  btn('awaken').disabled=!(m.awakened&&m.awakenCooldown<=0&&m.phase==='playing');
  el('awaken-status').textContent=!m.awakened?unlockText:m.awakenCooldown>0?Math.ceil(m.awakenCooldown)+'초 후 준비':'사용 가능';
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
    if(m.kills>best){best=m.kills;try{localStorage.setItem('nova-best-kills',String(best))}catch{}}
    updateMusic();
  }
  lastPhase=m.phase;
}
let lastStage=-1;
paintUI(true);

class AstralScene extends Phaser.Scene {
  private hero!:Phaser.GameObjects.Image;
  private ground!:Phaser.GameObjects.Image;
  private currentStage=-1;
  private dynamic!:Phaser.GameObjects.Graphics;
  private views=new Map<number,Phaser.GameObjects.Image>();
  private uiTick=0;private inBossFight=false;
  constructor(){super('astral')}
  preload(){
    this.load.spritesheet('lyra',asset(LYRA_SHEET.path),{frameWidth:LYRA_SHEET.frameSize,frameHeight:LYRA_SHEET.frameSize});
    this.load.spritesheet('lyra-run',asset(LYRA_RUN.path),{frameWidth:LYRA_RUN.frameSize,frameHeight:LYRA_RUN.frameSize});
    STAGES.forEach((s,i)=>this.load.image('map'+i,asset(s.map)));
    for(const [key,path] of Object.entries(ASSET_KEYS))this.load.image(key,asset(path));
    for(const name of Object.keys(volumes))this.load.audio(name,asset('audio/'+name+'.wav'));
  }
  create(){
    this.ground=this.add.image(0,0,'map0').setOrigin(0).setTint(0xc2d4df);
    this.dynamic=this.add.graphics().setDepth(2);
    this.warnings=this.add.graphics().setDepth(5);
    this.hero=this.add.image(W/2,H/2,'lyra',2).setDepth(4).setScale(80/LYRA_SHEET.frameSize);
    scene=this;this.hero.setVisible(false);btn('start').disabled=false;
  }
  resetVisuals(){if(!this.hero)return;for(const v of this.views.values())v.destroy();this.views.clear();this.dynamic.clear();this.warnings.clear();
    for(const v of this.flashes.values())v.destroy();
    this.flashes.clear();this.hero.setVisible(!!model)}
  private syncStage(m:GameModel){
    if(this.currentStage!==m.stageIndex){
      this.currentStage=m.stageIndex;
      this.ground.setTexture('map'+m.stageIndex).setDisplaySize(m.stage.width,m.stage.height);
    }
    const camera=m.camera;
    this.cameras.main.setScroll(camera.x,camera.y);
    el('arena').classList.toggle('near-top',m.player.y-camera.y<85);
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
        flash=this.add.image(f.x,f.y,'impact').setDepth(3.5).setBlendMode(Phaser.BlendModes.ADD);
        this.flashes.set(f,flash);
      }
      const size=r*(1.45+t*.9);
      flash.setTint(c).setRotation(f.angle+t*.45).setDisplaySize(size,size).setAlpha(a*.9);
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
        const count=f.spell==='awaken'?16:f.spell==='frost'?5:8;
        if(f.spell==='frost')g.rotateCanvas(-1.7);
        for(let i=0;i<count;i++){
          g.rotateCanvas(f.spell==='frost'?.56:Math.PI*2/count);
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
      g.save().translateCanvas(b.x,b.y).rotateCanvas(b.angle);
      if(m.evolved.has('orbit')){
        g.lineStyle(2,0xa9faff,.77).beginPath().arc(-78,0,90,-.86,0).strokePath();
      }
      g.lineStyle(12,0xffcd6a,.28).beginPath().arc(-78,0,78,-.96,0).strokePath();
      g.lineStyle(3,0xffdb86,.65).beginPath().arc(-78,0,78,-.75,0).strokePath();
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
    g.lineStyle(1.5,m.awakened?0xffdf92:0x76d6ec,.68).strokeEllipse(p.x,ground,56,17);
    if(m.evolved.size)g.lineStyle(1,0xffd69c,.42).strokeEllipse(p.x,ground,66,21);
  }
  get displayedPose(){
    return {sheet:this.hero.texture.key,frame:Number(this.hero.frame.name),mirrored:this.hero.flipX};
  }
  private renderEnemy(e:Enemy,m:GameModel){
    let v=this.views.get(e.id);const size=e.kind==='eclipse'?126:e.kind==='construct'?60:49;
    if(!v){v=this.add.image(e.x,e.y,e.kind).setDepth(3).setDisplaySize(size,size);this.views.set(e.id,v)}
    v.setPosition(e.x,e.y+Math.sin(m.time*5.5+e.id)*2.5);v.setTint(e.slow>0?0xa2cdff:m.stage.tint);
    if(e.kind==='eclipse'||e.hp<e.maxHp){this.dynamic.fillStyle(0x091326,.8);this.dynamic.fillRoundedRect(e.x-size*.36,e.y-size*.45,size*.72,5,2);this.dynamic.fillStyle(e.kind==='eclipse'?0xff718d:0x80cfb0);this.dynamic.fillRect(e.x-size*.36,e.y-size*.45,size*.72*e.hp/e.maxHp,4)}
  }
  update(_now:number,delta:number){
    if(!model||!started)return;const m=model;
    // Sub-step large frames; background tab is paused by visibility handlers.
    if(m.phase==='playing'){
      const dx=Number(pressed('d','arrowright'))-Number(pressed('a','arrowleft')),dy=Number(pressed('s','arrowdown'))-Number(pressed('w','arrowup'));
      let remaining=Math.min(delta/1000,.12);while(remaining>1e-9){const dt=Math.min(remaining,.025);m.step(dt,{x:dx,y:dy});remaining-=dt}
    }
    this.syncStage(m);
    this.dynamic.clear();const g=this.dynamic,p=m.player;
    this.drawHero(m);
    const ids=new Set(m.enemies.map(e=>e.id));for(const [id,v] of this.views)if(!ids.has(id)){v.destroy();this.views.delete(id)}
    for(const e of m.enemies)this.renderEnemy(e,m);
    for(const gem of m.gems){g.fillStyle(0x87f4e6,.92);g.fillTriangle(gem.x,gem.y-6,gem.x+4,gem.y,gem.x,gem.y+6);g.fillTriangle(gem.x,gem.y-6,gem.x-4,gem.y,gem.x,gem.y+6)}
    this.drawMagic(m);
    if(p.steering){
      g.save().translateCanvas(p.x,p.y).rotateCanvas(m.facingAngle);
      g.lineStyle(7,0x082235,.85).lineBetween(43,-9,56,0).lineBetween(56,0,43,9);
      g.lineStyle(3,0x8ffcff,1).lineBetween(43,-9,56,0).lineBetween(56,0,43,9);
      g.fillStyle(0xffedb1).fillTriangle(43,-4,49,0,43,4).restore();
    }
    this.drawImpacts(m);
    const boss=m.boss;
    if(boss){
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
    for(const cue of new Set(m.sounds))sound(cue);
    m.sounds.length=0;
    this.uiTick+=delta;if(this.uiTick>=80||lastPhase!==m.phase){this.uiTick=0;paintUI();el('fps').textContent=Math.round(this.game.loop.actualFps)+' FPS'}
  }
}
btn('start').disabled=true;
new Phaser.Game({type:Phaser.AUTO,parent:'game',width:W,height:H,backgroundColor:'#10243b',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},render:{antialias:true,pixelArt:false},scene:AstralScene,disableContextMenu:true,audio:{disableWebAudio:false}});
if(import.meta.env.DEV&&new URLSearchParams(location.search).get('harness')==='1'){
  const api={
    snapshot:()=>model?{
      time:model.time,stageTime:model.stageTime,camera:model.camera,stage:model.stageIndex,
      phase:model.phase,xpNeed:model.xpNeed,level:model.level,spells:{...model.spells},passives:{...model.passives},
      evolved:[...model.evolved],player:{...model.player},options:[...model.options],kills:model.kills,boss:!!model.boss,
      pose:scene?.displayedPose,shots:model.bullets.map(({spell,vx,vy})=>({spell,vx,vy}))
    }:null,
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
    spawn:(kind:'wisp'|'construct'|'eclipse')=>model?.spawn(kind),
    choose:(id:UpgradeId)=>select(id)
  };
  Object.assign(window,{__NOVA_HARNESS__:api});
}
