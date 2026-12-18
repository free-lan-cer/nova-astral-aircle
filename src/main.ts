import Phaser from 'phaser';
import { asset,ASSET_KEYS,CIRCLES,DURATION,SPELLS,W,H,type UpgradeId,type SpellId } from './data.ts';
import { GameModel,type Enemy } from './sim.ts';
import './style.css';
const root=document.querySelector<HTMLDivElement>('#app')!;
root.innerHTML=`
<header class="top"><div class="brand"><span class="brand-mark">✦</span><span>NOVA <small>ASTRAL CIRCLE</small></span></div><div class="top-actions"><button id="sound" aria-label="소리 전환">소리 켜기</button><button id="pause" disabled>일시정지</button></div></header>
<main class="shell">
  <div class="hud" aria-live="off">
    <div class="hud-avatar"><img src="${asset('portraits/lyra.webp')}" alt="리라"><div><div class="eyebrow">리라 · 별빛 마법사</div><b id="circle">1서클 · 점화</b></div></div>
    <div class="progresses"><div class="bar-label"><span>HP</span><span id="hp-number">100 / 100</span></div><div class="track"><div class="hp-fill" id="hp-bar"></div></div><div class="bar-label"><span id="level">LV. 1</span><span id="xp-number">0 / 10</span></div><div class="track"><div class="xp-fill" id="xp-bar"></div></div></div>
    <div class="hud-stat"><span>생존 시간</span><strong id="timer">00:00</strong></div>
    <div class="hud-stat"><span>격파</span><strong id="kills">0</strong></div>
  </div>
  <div class="arena" id="arena">
    <div id="game"></div>
    <div class="arena-tag"><span class="gem">✧</span> 별의 성소 <span class="sub">/ 5분 시험</span></div>
    <div class="fps" id="fps"></div>
    <div class="notifications" id="notifications" role="status"></div>
    <div class="boss-meter" id="boss-meter" hidden><span>일식의 파수자</span><div class="track"><div id="boss-hp"></div></div></div>
    <section class="overlay title-overlay" id="title">
      <div class="title-copy"><span class="title-kicker">별빛 마법사 · 리라</span><h1>NOVA<span>ASTRAL CIRCLE</span></h1><p>흩어진 별의 힘을 모아 서클을 개방하고,<br>일식의 파수자로부터 성소를 지켜라.</p><div class="title-meta">5분 생존 <span>·</span> 1–3서클 <span>·</span> 마법 융합</div><button class="primary" id="start">전투 시작 <span>✦</span></button><div class="how">WASD / 방향키 이동　·　자동 시전　·　Q 각성</div><div class="record" id="best-score"></div></div>
      <div class="title-art"><img src="${asset('portraits/lyra.webp')}" alt="오리지널 별빛 마법사 리라"></div>
    </section>
    <section class="overlay choice-overlay" id="upgrade" hidden><div class="panel"><div class="eyebrow">마력의 공명</div><h2>새로운 술식 선택</h2><p id="upgrade-context"></p><div class="choice-grid" id="choices"></div><span class="how">숫자 1–3 키로 선택</span></div></section>
    <section class="overlay" id="pause-panel" hidden><div class="panel small"><h2>일시정지</h2><p>전투 시간은 흐르지 않아.</p><button class="primary" id="resume">계속하기</button><button class="secondary" id="quit">타이틀</button></div></section>
    <section class="overlay" id="result" hidden><div class="panel small"><div class="eyebrow">성소의 기록</div><h2 id="result-title"></h2><p id="result-info"></p><button class="primary" id="retry">다시 도전</button><button class="secondary" id="back-title">타이틀로</button></div></section>
  </div>
  <div class="bottom"><div class="deck"><span class="eyebrow">장착 술식</span><div id="spells" class="spell-row"></div></div><div class="awakening"><button id="awaken" disabled><span class="key">Q</span><span><b>천광 개방</b><small id="awaken-status">3서클에서 해금</small></span></button></div></div>
  <footer>키보드 전용 초기 버전 <span>·</span> 자동 공격 <span>·</span> 경험치 결정 흡수 <span>·</span> ESC 일시정지</footer>
</main>`;
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const btn=(id:string)=>el<HTMLButtonElement>(id);
let model:GameModel|null=null, scene:AstralScene|null=null, started=false, muted=true;
let best=0; try{best=Number(localStorage.getItem('nova-best-kills')??0)||0}catch{}
const keys=new Set<string>();
const pressed=(...s:string[])=>s.some(k=>keys.has(k));
function sound(name:string){if(!muted&&scene?.sound&&scene.cache.audio.exists(name)){try{scene.sound.play(name,{volume:name==='cast'?.12:.3})}catch{}}}
let music:Phaser.Sound.BaseSound|null=null;
function updateMusic(){if(!scene)return;if(muted||!started){music?.stop();return}if(music?.isPlaying)return;try{music=scene.sound.add('ambient',{volume:.3,loop:true});music.play()}catch{}}
function show(id:string,yes:boolean){el(id).hidden=!yes}
function renderBest(){el('best-score').textContent='최고 격파 기록 · '+best}
renderBest();
function start(){
 if(!scene)return;
 model=new GameModel();lastNotice='';noticeTime=-100;el('notifications').textContent='';started=true;scene.resetVisuals();show('title',false);show('result',false);show('pause-panel',false);show('upgrade',false);btn('pause').disabled=false;keys.clear();updateMusic();paintUI(true)
}
function toTitle(){started=false;model=null;keys.clear();scene?.resetVisuals();updateMusic();show('title',true);show('result',false);show('pause-panel',false);show('upgrade',false);btn('pause').disabled=true;btn('awaken').disabled=true;renderBest()}
function select(id:UpgradeId){if(model?.choose(id)){sound('level');paintUI(true);keys.clear()}}
function pause(){if(model&&(model.phase==='playing'||model.phase==='paused')){model.togglePause();keys.clear();paintUI(true)}}
function awaken(){if(model?.awaken())paintUI(true)}
btn('start').onclick=start;btn('retry').onclick=start;btn('back-title').onclick=toTitle;btn('quit').onclick=toTitle;btn('pause').onclick=pause;btn('resume').onclick=pause;btn('awaken').onclick=awaken;
btn('sound').onclick=()=>{muted=!muted;btn('sound').textContent=muted?'소리 켜기':'음소거';updateMusic()};
document.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright','escape','q','1','2','3'].includes(k)&&started)e.preventDefault();
 if(e.repeat&&['escape','q','1','2','3'].includes(k))return;
 keys.add(k);if(k==='escape')pause();if(k==='q')awaken();if(model?.phase==='upgrade'&&['1','2','3'].includes(k)){const id=model.options[Number(k)-1];if(id)select(id)}
});
document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();if(model?.phase==='playing')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&model?.phase==='playing')pause()});
const timeText=(t:number)=>Math.floor(t/60).toString().padStart(2,'0')+':'+Math.floor(t%60).toString().padStart(2,'0');
let lastChoice='',lastDeck='',lastPhase='',lastNotice='';let noticeTime=-100;
const SUPPORT={heal:{name:'별빛 회복',description:'체력을 40 회복한다.'},vigor:{name:'마력 외피',description:'최대 체력과 현재 체력 +20.'},haste:{name:'순풍 보행',description:'이동 속도 +22 (상한 390).'}} as const;
function paintUI(force=false){
 if(!model)return;const m=model,p=m.player;
 el('circle').textContent=m.circle+'서클 · '+CIRCLES[m.circle-1].title;el('level').textContent='LV. '+m.level;el('timer').textContent=timeText(m.time);el('kills').textContent=String(m.kills);
 el('hp-number').textContent=Math.ceil(p.hp)+' / '+p.maxHp;el('hp-bar').style.width=(100*p.hp/p.maxHp)+'%';
 el('xp-number').textContent=m.xp+' / '+m.xpNeed;el('xp-bar').style.width=Math.min(100,100*m.xp/m.xpNeed)+'%';
 btn('awaken').disabled=!(m.awakened&&m.awakenCooldown<=0&&m.phase==='playing');el('awaken-status').textContent=!m.awakened?'3서클에서 해금':m.awakenCooldown>0?Math.ceil(m.awakenCooldown)+'초 후 준비':'사용 가능';
 show('boss-meter',!!m.boss);el('boss-hp').style.width=(m.boss?100*m.boss.hp/m.boss.maxHp:0)+'%';
 const deck=JSON.stringify(m.spells);
 if(deck!==lastDeck||force){lastDeck=deck;el('spells').innerHTML=Object.entries(m.spells).map(([id,lv])=>`<div class="spell" title="${SPELLS[id as SpellId].name}"><img src="${asset('icons/'+id+'.png')}" alt=""><span>${SPELLS[id as SpellId].name}<b>Lv.${lv}</b></span></div>`).join('')}
 const n=m.notices.at(-1)??'';
 if(n!==lastNotice){lastNotice=n;noticeTime=m.time;el('notifications').textContent=n}el('notifications').classList.toggle('visible',!!n&&m.time-noticeTime<4);
 const choice=m.options.join(',');
 if(m.phase==='upgrade'&&(lastChoice!==choice||force||lastPhase!=='upgrade')){
  lastChoice=choice;el('upgrade-context').textContent='LV. '+(m.level+1)+' · '+m.circle+'서클';
  el('choices').replaceChildren(...m.options.map((id,i)=>{
   const spell=id in SPELLS?SPELLS[id as SpellId]:null;
   const info=spell??SUPPORT[id as keyof typeof SUPPORT];const b=document.createElement('button');b.className='choice';b.innerHTML=`<span class="choice-key">${i+1}</span><img src="${asset('icons/'+id+'.png')}" alt=""><span class="choice-name">${info.name}</span><span class="choice-tier">${spell?spell.circle+'서클 · '+((m.spells[id as SpellId]??0)+1)+'레벨':'공통 특성'}</span><span class="choice-desc">${info.description}</span>`;b.onclick=()=>select(id);return b
  }));
 }
 show('upgrade',m.phase==='upgrade');show('pause-panel',m.phase==='paused');show('result',m.phase==='won'||m.phase==='lost');
 btn('pause').disabled=m.phase!=='playing'&&m.phase!=='paused';btn('pause').textContent=m.phase==='paused'?'계속하기':'일시정지';
 if((m.phase==='won'||m.phase==='lost')&&(lastPhase!==m.phase||force)){
   el('result-title').textContent=m.phase==='won'?'성소 방어 성공':'별빛이 잠들다';
   el('result-info').textContent=timeText(m.time)+' 생존 · '+m.kills+' 격파 · '+m.circle+'서클 · LV. '+m.level+(m.phase==='lost'&&m.time>=DURATION?' · 제한 시간 내 보스 격파 실패':'');
   if(m.kills>best){best=m.kills;try{localStorage.setItem('nova-best-kills',String(best))}catch{}}
   music?.stop();
 }
 lastPhase=m.phase;
}
class AstralScene extends Phaser.Scene {
  private hero!:Phaser.GameObjects.Image;
  private ground!:Phaser.GameObjects.Graphics;
  private dynamic!:Phaser.GameObjects.Graphics;
  private views=new Map<number,Phaser.GameObjects.Image>();
  private uiTick=0;private lastSound=0;
  constructor(){super('astral')}
  preload(){for(const [key,path] of Object.entries(ASSET_KEYS))this.load.image(key,asset(path));for(const name of ['cast','collect','hit','level','boss','ambient'])this.load.audio(name,asset('audio/'+name+'.wav'))}
  create(){
    this.ground=this.add.graphics().setDepth(0);this.drawGround();
    this.dynamic=this.add.graphics().setDepth(2);
    this.hero=this.add.image(W/2,H/2,'lyra').setDepth(4).setDisplaySize(74,74);
    scene=this;this.hero.setVisible(false);btn('start').disabled=false;
  }
  resetVisuals(){if(!this.hero)return;for(const v of this.views.values())v.destroy();this.views.clear();this.dynamic.clear();this.hero.setVisible(!!model)}
  drawGround(){
    const g=this.ground;g.fillStyle(0x0e213b);g.fillRect(0,0,W,H);
    for(let y=0;y<H;y+=64)for(let x=0;x<W;x+=64){g.fillStyle((Math.floor(x/64)+Math.floor(y/64))%2?0x152c45:0x11283f,.75);g.fillRect(x+1,y+1,62,62)}
    g.lineStyle(1,0x55788b,.23);for(let x=0;x<W;x+=64)g.lineBetween(x,0,x,H);for(let y=0;y<H;y+=64)g.lineBetween(0,y,W,y);
    g.lineStyle(2,0x79c7ce,.22);[110,205,304].forEach(r=>g.strokeCircle(W/2,H/2,r));
    g.lineStyle(1,0xf0d69f,.22);for(let i=0;i<12;i++){let a=i*Math.PI/6;g.lineBetween(W/2+Math.cos(a)*205,H/2+Math.sin(a)*205,W/2+Math.cos(a)*304,H/2+Math.sin(a)*304)}
    let seed=123;for(let i=0;i<150;i++){seed=(seed*16807)%2147483647;let x=seed%W;seed=(seed*16807)%2147483647;let y=seed%H;g.fillStyle(i%7===0?0xffd994:0x6eb0cc,.27);g.fillCircle(x,y,i%7===0?2:1)}
    g.lineStyle(3,0xa1bdc0,.45);g.strokeRoundedRect(11,11,W-22,H-22,17);
  }
  private renderEnemy(e:Enemy){
    let v=this.views.get(e.id);const size=e.kind==='eclipse'?126:e.kind==='construct'?60:49;
    if(!v){v=this.add.image(e.x,e.y,e.kind).setDepth(3).setDisplaySize(size,size);this.views.set(e.id,v)}
    v.setPosition(e.x,e.y+Math.sin(this.time.now/180+e.id)*2.5);v.setTint(e.slow>0?0xa2cdff:0xffffff);
    if(e.kind==='eclipse'||e.hp<e.maxHp){this.dynamic.fillStyle(0x091326,.8);this.dynamic.fillRoundedRect(e.x-size*.36,e.y-size*.45,size*.72,5,2);this.dynamic.fillStyle(e.kind==='eclipse'?0xff718d:0x80cfb0);this.dynamic.fillRect(e.x-size*.36,e.y-size*.45,size*.72*e.hp/e.maxHp,4)}
  }
  update(_now:number,delta:number){
    if(!model||!started)return;const m=model;
    // Sub-step large frames; background tab is paused by visibility handlers.
    if(m.phase==='playing'){
      const dx=Number(pressed('d','arrowright'))-Number(pressed('a','arrowleft')),dy=Number(pressed('s','arrowdown'))-Number(pressed('w','arrowup'));
      let remaining=Math.min(delta/1000,.12);while(remaining>0){const dt=Math.min(remaining,.025);m.step(dt,{x:dx,y:dy});remaining-=dt}
    }
    this.dynamic.clear();const g=this.dynamic,p=m.player;
    g.fillStyle(0x76d6ec,.13);g.fillCircle(p.x,p.y,37);g.lineStyle(2,m.circle>=3?0xffdf92:0x76d6ec,.55);g.strokeCircle(p.x,p.y,31);
    if(m.circle>=2){g.lineStyle(1,0xffd69c,.48);g.strokeCircle(p.x,p.y,41)}
    this.hero.setVisible(true).setPosition(p.x,p.y-6+(m.phase==='playing'?Math.sin(this.time.now/150)*2:0)).setFlipX(p.facing===-1).setAlpha(p.hitCooldown>0&&Math.floor(this.time.now/80)%2===0?.45:1);
    const ids=new Set(m.enemies.map(e=>e.id));for(const [id,v] of this.views)if(!ids.has(id)){v.destroy();this.views.delete(id)}
    for(const e of m.enemies)this.renderEnemy(e);
    for(const gem of m.gems){g.fillStyle(0x87f4e6,.92);g.fillTriangle(gem.x,gem.y-6,gem.x+4,gem.y,gem.x,gem.y+6);g.fillTriangle(gem.x,gem.y-6,gem.x-4,gem.y,gem.x,gem.y+6)}
    for(const b of m.bullets){const c=SPELLS[b.spell].color;g.lineStyle(3,c,.5);g.lineBetween(b.x,b.y,b.x-b.vx*.022,b.y-b.vy*.022);g.fillStyle(c,.32);g.fillCircle(b.x,b.y,11);g.fillStyle(0xf9ffff,.96);g.fillCircle(b.x,b.y,4)}
    for(const f of m.fx){const a=f.life/f.maxLife,r=f.kind==='warn'?f.r:f.r*(.62+.38*(1-a));g.lineStyle(f.kind==='warn'?4:3,f.color,a);g.strokeCircle(f.x,f.y,r);g.fillStyle(f.color,a*(f.kind==='warn'?.12:.07));g.fillCircle(f.x,f.y,r)}
    if(m.spells.orbit){for(let j=0;j<2;j++){const a=this.time.now/450+j*Math.PI;g.fillStyle(0xffdb86,.9);g.fillCircle(p.x+Math.cos(a)*53,p.y+Math.sin(a)*53,6)}}
    if(m.sounds.length){const s=m.sounds.includes('boss')?'boss':m.sounds.includes('level')?'level':m.sounds.includes('hit')?'hit':m.sounds.includes('collect')?'collect':'cast';if(this.time.now-this.lastSound>90){sound(s);this.lastSound=this.time.now}m.sounds=[]}
    this.uiTick+=delta;if(this.uiTick>=80||lastPhase!==m.phase){this.uiTick=0;paintUI();el('fps').textContent=Math.round(this.game.loop.actualFps)+' FPS'}
  }
}
btn('start').disabled=true;
new Phaser.Game({type:Phaser.AUTO,parent:'game',width:W,height:H,backgroundColor:'#10243b',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},render:{antialias:true,pixelArt:false},scene:AstralScene,disableContextMenu:true,audio:{disableWebAudio:false}});
if(new URLSearchParams(location.search).get('harness')==='1'){
 const api={snapshot:()=>model?{time:model.time,phase:model.phase,level:model.level,circle:model.circle,player:{...model.player},options:[...model.options],kills:model.kills,boss:!!model.boss}:null,
 grantXP:(n:number)=>{model?.grantXP(n);paintUI(true)},setTime:(n:number)=>{if(model){model.time=n;model.step(.02,{x:0,y:0});paintUI(true)}},
 spawn:(kind:'wisp'|'construct'|'eclipse')=>model?.spawn(kind),choose:(id:UpgradeId)=>select(id)};
 Object.assign(window,{__NOVA_HARNESS__:api});
}
