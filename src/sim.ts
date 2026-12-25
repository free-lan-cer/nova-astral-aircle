import { Field, ITEMS, bombRadius } from './field.ts';
import { Ultimate, ultimateIds, ULTIMATES, ULTIMATE_BOSS_DAMAGE, type UltimateId } from './ultimates.ts';
import {noBonuses,type GlobalBonuses} from './talismans.ts';
import {encounterPlan,type EncounterPlan} from './encounters.ts';
import {EnemyGrid} from './enemy-grid.ts';
import { PASSIVES,MAX_SPELLS,type PassiveId,STAGES,GROWTH,EVASION,STAGE_RECOVERY,BOSS_WARNING_SECONDS,ENEMIES,SPELLS,W,H,killXP,type Stage,type EnemyKind,type SpellId,type UpgradeId } from './data.ts';
export interface Vec {x:number;y:number}
export interface MovementInput extends Vec {facing?:number}
export interface Enemy extends Vec {id:number;kind:EnemyKind;hp:number;maxHp:number;slow:number;stun:number;bladeDelay:number;stride:number;moving:boolean;left:boolean}
export interface Garden extends Vec {age:number;nextHit:number;radius:number;evolved:boolean;level:number}
type Shot='butterfly'|'blade'|'star'|'frost'|'flare'|'sunwheel';
export interface Projectile extends Vec {
  spell:Shot;vx:number;vy:number;remaining:number;damage:number;target:number|null;
  returning:boolean;hit:Set<number>;
}
export type Cue=SpellId|'pickup'|'explosion'|'bomb'|'boss-warn'|'boss-blast'|'ult-slice'|'awaken'|'hit'|'collect'|'level'|'boss';
export interface FX extends Vec {
  spell?:SpellId|'awaken'|'blade'|'bomb'|'boss';
  r:number;color:number;life:number;maxLife:number;
  kind:'ring'|'burst'|'warn'|'beam'|'rift'|'spark'|'chain';angle:number;width:number;
}
export type Phase='playing'|'upgrade'|'paused'|'won'|'lost';
const length=Math.hypot;
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const sq=(x:number,y:number)=>x*x+y*y;
// Clockwise in screen coordinates, starting at east. South is the initial pose.
const TURN=Math.PI/4;
const MAX_ENEMY_RADIUS=Math.max(...Object.values(ENEMIES).map(e=>e.radius));
const facingIndex=(angle:number)=>(Math.round(angle/TURN)+8)%8;

// Project the enemy centre onto a finite sweep, including the two end caps.
function sweep(from:Vec,to:Vec,e:Enemy,width:number){
  const dx=to.x-from.x,dy=to.y-from.y;
  const t=clamp(((e.x-from.x)*dx+(e.y-from.y)*dy)/(sq(dx,dy)||1),0,1);
  return sq(from.x+dx*t-e.x,from.y+dy*t-e.y)<=(width+ENEMIES[e.kind].radius)**2;
}
export class GameModel {
  player={x:0,y:0,hp:100,maxHp:100,speed:190,hitCooldown:0,facing:2,steering:false,runDistance:0};
  readonly stages:readonly [Stage,...Stage[]];
  stageIndex=0; stageTime=0;
  time=0; level=1; xp=0; kills=0; bossKills=0; phase:Phase='playing';
  private chainKills=0;
  private chainUntil=0;
  bestKillCombo=0;
  get killCombo(){return this.time<this.chainUntil?this.chainKills:0}
  evadeCooldown=0;evadeInvulnerability=0;
  spells:Partial<Record<SpellId,number>>={star:1};
  evolved=new Set<SpellId>();
  evolutionRanks:Partial<Record<SpellId,number>>={};
  evolutionRank(id:SpellId){return this.evolutionRanks[id]??(this.evolved.has(id)?1:0)}
  spellGrowth(id:SpellId,rank=this.evolutionRank(id)){
    rank=clamp(rank,0,10);
    const count=id==='chain'?SPELLS.chain.targets+rank:id==='frost'?3+rank:
      id==='butterfly'||id==='orbit'?2+Math.ceil(rank/2):
      id==='prism'?2+Math.ceil(rank/2):
      id==='gravity'?1+2*Math.ceil(rank/5):
      id==='sunwheel'?1+Math.ceil(rank/4):1;
    const range=SPELLS[id].range*(id==='orbit'?1:1+rank*.02);
    const radius=id==='garden'?SPELLS.garden.radius+rank*6:id==='thunder'?SPELLS.thunder.radius+rank*12:id==='flare'?105+rank*12:0;
    return {count,range:(id==='orbit'?78+rank*4:range)*(1+this.bonuses.area),radius:radius*(1+this.bonuses.area)};
  }
  growthText(id:SpellId,rank=this.evolutionRank(id)){
    const g=this.spellGrowth(id,rank);
    if(id==='thunder'||id==='garden')return '반경 '+g.radius;
    if(g.radius)return '반경 '+g.radius+' · 사거리 '+Math.round(g.range);
    return g.count+'개 · 사거리 '+Math.round(g.range);
  }
  starLimit(){return this.stages.length<=10?3:this.stages.length<=15?5:7}
  passiveLimit(id:PassiveId){return Math.min(PASSIVES[id].max,this.stages.length<=10?5:this.stages.length<=15?8:10)}
  spellStar(id:SpellId){return 1+this.evolutionRank(id)}
  evolutionLimit(){return Math.min(this.starLimit()-1,1+Math.floor(this.stageIndex/(this.starLimit()===3?5:this.starLimit()===5?4:3)))}
  attackClock(id:SpellId){
    const duration=this.cooldown(id);
    return {remaining:Math.max(0,this.spellTimers[id]??0),duration};
  }
  passives:Partial<Record<PassiveId,number>>={};
  private xpFraction=0;
  private regenTimer=0;
  enemies:Enemy[]=[]; bullets:Projectile[]=[]; fx:FX[]=[];
  field:Field;
  gardens:Garden[]=[];
  options:UpgradeId[]=[]; notices:string[]=[]; sounds:Cue[]=[];
  bossSpawned=false; bossDefeated=false; bossPulse=4;
  spawnTimer=.2; private nextId=1; private rngState:number;
  private nextChoiceAt=0;
  private spellTimers:Partial<Record<SpellId,number>>={};
  private enemyGrid=new EnemyGrid();
  readonly bonuses:GlobalBonuses;
  readonly mobileAssist:boolean;
  constructor(seed=73189,stages:readonly [Stage,...Stage[]]=STAGES,bonuses:GlobalBonuses=noBonuses(),mobileAssist=false){
    this.bonuses={...bonuses};
    this.player.maxHp=Math.round(this.player.maxHp*(1+this.bonuses.health));
    this.player.hp=this.player.maxHp;
    this.player.speed*=1+this.bonuses.speed;
    this.mobileAssist=mobileAssist;
    this.rngState=seed>>>0;
    this.stages=stages;
    this.field=new Field();
    this.centerPlayer();
  }
  get stage(){return this.stages[this.stageIndex]}
  get encounter(){
    const plan=encounterPlan(this.stages.length,this.stageIndex,this.stageTime);
    return this.mobileAssist?{...plan,spawnScale:plan.spawnScale*.94,speedScale:plan.speedScale*.92,runnerChance:plan.runnerChance*.9}:plan;
  }
  get enemyLimit(){return this.encounter.enemyLimit}
  get facingAngle(){return this.player.facing*TURN}
  private centerPlayer(){
    this.player.x=this.stage.width/2;
    this.player.y=this.stage.height/2;
    this.player.runDistance=0;
  }
  viewWidth=W;viewHeight=H;
  ultimateId:UltimateId='void';
  learned:UltimateId[]=[];
  activeUltimates:Ultimate[]=[];
  ultimateCooldowns:Partial<Record<UltimateId,number>>={};
  get activeUltimate(){return this.activeUltimates.at(-1)}
  ultimateCooldown(id:UltimateId){return this.ultimateCooldowns[id]??0}
  get awakenCooldown(){return this.ultimateCooldown(this.ultimateId)}
  get equipped(){return (Object.keys(this.spells) as SpellId[]).filter(id=>id!=='star')}
  get camera(){
    const {viewWidth:W,viewHeight:H}=this;
    return {x:clamp(this.player.x-W/2,0,this.stage.width-W),y:clamp(this.player.y-H/2,0,this.stage.height-H)};
  }
  private finishStage(){
    if(!this.bossDefeated){this.phase='lost';return}
    let reward='';
    const cleared=this.stageIndex+1;
    if(cleared%2===0||(this.stages.length===20&&cleared===19)){
      const next=ultimateIds.find(id=>!this.learned.includes(id));
      if(next){
        this.learned.push(next);
        this.ultimateId=next;
        reward=' · '+ULTIMATES[next].name+' 습득';
      }
    }
    if(this.stageIndex+1===this.stages.length){this.phase='won';return}
    this.stageIndex++;
    this.stageTime=0;
    this.field=new Field();
    this.gardens=[];
    this.centerPlayer();
    this.player.hitCooldown=0;
    this.evadeCooldown=this.evadeInvulnerability=0;
    this.warningZones=[];this.activeUltimates=[];
    const recovered=Math.round((this.player.maxHp-this.player.hp)*STAGE_RECOVERY);
    this.heal(recovered);
    this.enemies=[];this.bullets=[];this.fx=[];
    this.chainKills=0;this.chainUntil=0;
    this.bossSpawned=this.bossDefeated=false;
    this.bossPulse=4;this.spawnTimer=.2;
    this.notice(this.stages[this.stageIndex-1].bossName+' 격파!  ·  '+this.stage.name+reward+(recovered?' · HP +'+recovered:''));
  }
  advanceStage(){
    if(this.phase!=='playing'||!this.bossDefeated)return false;
    this.finishStage();return true;
  }
  random(){this.rngState=(Math.imul(this.rngState,1664525)+1013904223)>>>0;return this.rngState/4294967296}
  get xpNeed(){
    const n=this.level-1;
    return Math.round(GROWTH.first+n*GROWTH.increment+n*n*GROWTH.curve);
  }
  get boss(){return this.enemies.find(e=>e.kind==='eclipse')}
  notice(s:string){this.notices.push(s);if(this.notices.length>5)this.notices.shift()}
  pushFX(x:number,y:number,r:number,color:number,life=.34,kind:FX['kind']='ring',angle=0,width=0,spell?:FX['spell']){
    if(this.fx.length<90)this.fx.push({x,y,r,color,life,maxLife:life,kind,angle,width,spell});
  }
  private impact(at:Vec,spell:SpellId,angle:number){
    const evolved=this.evolved.has(spell);
    this.pushFX(at.x,at.y,evolved?39:28,SPELLS[spell].color,evolved?.26:.19,'spark',angle,0,spell);
  }
  spawn(kind:EnemyKind, pos?:Vec){
    if(this.enemies.length>=this.enemyLimit){
      if(kind!=='eclipse'||this.boss)return;
      this.enemies.pop();
    }
    const p=pos??this.spawnPoint(),base=ENEMIES[kind];
    const swarmHealth=kind==='wisp'?this.encounter.wispHealth:1;
      const hp=kind==='eclipse'?this.stage.bossHp:Math.round(base.hp*this.stage.health*(.96+this.stageTime/430)*swarmHealth);
    this.enemies.push({id:this.nextId++,kind,x:p.x,y:p.y,hp,maxHp:hp,slow:0,stun:0,bladeDelay:0,stride:0,moving:false,left:p.x>this.player.x});
  }
  private spawnPoint(focused=false):Vec{
    const {viewWidth:W,viewHeight:H}=this;
    const {x,y}=this.camera;
    const {width,height}=this.stage;
    // Choose an available side beyond the visible play area, including at a map corner.
    const sides=[];
    if(x>=32)sides.push({x:x-32,y:y+this.random()*H});
    if(x+W<=width-32)sides.push({x:x+W+32,y:y+this.random()*H});
    if(y>=32)sides.push({x:x+this.random()*W,y:y-32});
    if(y+H<=height-32)sides.push({x:x+this.random()*W,y:y+H+32});
    if(focused){
      // Bring the next pack in along the shortest safe approach from outside the view.
      const p=this.player;
      const approaches=sides.map(side=>side.x<x||side.x>x+W
        ?{x:side.x,y:clamp(p.y,y,y+H)}
        :{x:clamp(p.x,x,x+W),y:side.y});
      const nearest=approaches.filter(side=>sq(side.x-p.x,side.y-p.y)>=350**2)
        .sort((a,b)=>sq(a.x-p.x,a.y-p.y)-sq(b.x-p.x,b.y-p.y))[0];
      if(nearest)return nearest;
    }
    return sides[Math.floor(this.random()*sides.length)]??{
      x:this.player.x<width/2?width-20:20,y:this.player.y<height/2?height-20:20
    };
  }
  private reinforce(dt:number,plan:EncounterPlan){
    const stage=this.stage;
    if(this.stageTime>=stage.bossAt&&!this.bossSpawned){
      this.bossSpawned=true;this.spawn('eclipse');
      this.notice(stage.bossName+' 등장!');this.sounds.push('boss');
    }
    this.spawnTimer-=dt;
    if(this.spawnTimer>0||this.stageTime>=stage.wavesEnd)return;
    let wave=stage.waves[0];
    for(const w of stage.waves)if(w.at<=this.stageTime)wave=w;
    // Refill a sparse battlefield after a sweep without boosting already crowded fights.
    const sparse=this.stageTime>=35&&this.learned.length>0&&!this.activeUltimates.length&&!this.boss&&!plan.breather
      &&this.enemies.length<plan.enemyLimit*.32
      &&this.enemies.filter(e=>e.hp>0&&sq(e.x-this.player.x,e.y-this.player.y)<=620**2).length<12+this.stageIndex;
    const count=wave.count+plan.packBonus+(sparse?(this.mobileAssist?2:3):0);
    const rate=Math.min(plan.maxSpawnRate,wave.count/wave.interval*plan.spawnScale*(sparse?1.12:1));
    this.spawnTimer+=count/rate;
    const opening=this.stageTime<=25&&this.enemies.length<12;
    const anchor=this.spawnPoint(sparse||opening),camera=this.camera;
    const vertical=anchor.x<camera.x||anchor.x>camera.x+this.viewWidth;
    for(let i=0;i<count;i++){
      const roll=this.random();
      const kind=roll<plan.runnerChance?'runner':this.random()<wave.constructChance?'construct':'wisp';
      const spread=(this.random()-.5)*Math.min(220,60+count*15);
      this.spawn(kind,{x:clamp(anchor.x+(vertical?0:spread),20,stage.width-20),y:clamp(anchor.y+(vertical?spread:0),20,stage.height-20)});
    }
  }
  nearest(x:number,y:number,exclusions:number[]=[]){
    let best:Enemy|undefined,d=Infinity;
    for(const e of this.enemies){if(e.hp<=0||exclusions.includes(e.id))continue;const d2=sq(e.x-x,e.y-y);if(d2<d){best=e;d=d2}}
    return best;
  }
  eligible(id:UpgradeId){
    if(id==='star'||id==='evolve:star')return false;
    if(id.startsWith('evolve:')){
      const key=id.slice(7) as SpellId;
      return this.spells[key]===SPELLS[key].max&&this.evolutionRank(key)<this.evolutionLimit();
    }
    if(id in PASSIVES){
      const key=id as PassiveId;
      return (this.passives[key]??0)<this.passiveLimit(key);
    }
    if(!(id in SPELLS))return false;
    const key=id as SpellId,level=this.spells[key]??0;
    if(level>0)return level<SPELLS[key].max;
    return this.level+1>=SPELLS[key].unlockedAt&&this.equipped.length<MAX_SPELLS;
  }
  private offer(){
    const ids=Object.keys(SPELLS) as SpellId[];
    const spells=ids.filter(id=>this.eligible(id));
    const passives=(Object.keys(PASSIVES) as PassiveId[]).filter(id=>this.eligible(id));
    const result:UpgradeId[]=[];
    const draw=(from:UpgradeId[])=>{
      if(from.length&&result.length<3)result.push(from.splice(Math.floor(this.random()*from.length),1)[0]);
    };
    // Offer an evolution at the next level without displacing the passive choice.
    const ready=ids.filter(id=>this.eligible(`evolve:${id}`)).sort((a,b)=>this.evolutionRank(a)-this.evolutionRank(b))[0];
    if(ready)result.push(`evolve:${ready}`);
    while(result.length<2&&spells.length)draw(spells);
    while(result.length<3&&passives.length)draw(passives);
    if(result.length===0)return;
    this.options=result;this.phase='upgrade';this.sounds.push('level');
  }
  grantXP(n:number){
    if(this.phase==='won'||this.phase==='lost'||!Number.isFinite(n)||n<=0)return;
    this.xp+=n;
    if(this.phase==='playing'&&this.time>=this.nextChoiceAt&&this.xp>=this.xpNeed)this.offer();
  }
  choose(id:UpgradeId){
    if(this.phase!=='upgrade'||!this.options.includes(id)||!this.eligible(id))return false;
    this.xp-=this.xpNeed;this.level++;
    if(id.startsWith('evolve:')){
      const spell=id.slice(7) as SpellId;
      this.evolutionRanks[spell]=this.evolutionRank(spell)+1;
      this.spells[spell]=1;
      this.evolved.add(spell);
      this.notice(SPELLS[spell as Exclude<SpellId,'star'>].evolution.name+' · '+this.spellStar(spell)+'성 Lv. 1');
      this.pushFX(this.player.x,this.player.y,155,0xffdfa0,.75,'burst');
    }else if(id in PASSIVES){
      const key=id as PassiveId;
      this.passives[key]=(this.passives[key]??0)+1;
      if(key==='vigor'){this.player.maxHp+=20;this.heal(20)}
      if(key==='haste')this.player.speed+=22;
    }else{
      const key=id as SpellId;
      this.spells[key]=(this.spells[key]??0)+1;
    }
    this.options=[];this.phase='playing';
    this.player.hitCooldown=Math.max(this.player.hitCooldown,.75);
    this.nextChoiceAt=this.time+GROWTH.minGap;
    return true;
  }
  private collectItems(){
    const p=this.player,{items,buffs}=this.field;
    for(let i=items.length-1;i>=0;i--){
      const {x,y,kind}=items[i],info=ITEMS[kind];
      if(sq(x-p.x,y-p.y)>37**2)continue;

      items.splice(i,1);
      let detail=info.effect as string;
      if(kind==='potion'){
        const before=p.hp;
        this.heal(Math.ceil(p.maxHp*.3));
        detail='HP +'+(p.hp-before);
      }else if(kind==='bomb'){
        for(const e of this.enemies){
          if(sq(e.x-x,e.y-y)<=bombRadius**2)e.hp-=180*this.stage.health;
        }
        this.pushFX(x,y,bombRadius,SPELLS.flare.color,.7,'burst',0,0,'bomb');
        this.sounds.push('bomb');
      }else{
        buffs[kind]=info.seconds;
        detail+=' · '+info.seconds+'초';
      }
      this.notice(info.name+' · '+detail);
      this.sounds.push('pickup');
      this.pushFX(x,y,58,info.color,.32,'burst');
    }
  }
  private heal(amount:number){
    this.player.hp=Math.min(this.player.maxHp,this.player.hp+amount);
  }
  private hurt(amount:number){
    if(this.player.hitCooldown>0||this.evadeInvulnerability>0||this.field.buffs.ward>0)return;
    if(this.activeUltimates.some(u=>u.id==='bastion'))amount=Math.ceil(amount*.32);
    else if(this.activeUltimates.some(u=>u.id==='sun'))amount=Math.ceil(amount*.45);
    amount*=1+Math.max(0,this.stageIndex-1)*.025;
    amount=Math.ceil(amount*(1-Math.min(.3,(this.passives.armor??0)*.03)));
    this.player.hp-=Math.max(1,amount);
    this.player.hitCooldown=.78;
    this.sounds.push('hit');
  }
  private damage(id:SpellId,level:number){
    return SPELLS[id].damage*(1+this.bonuses.attack)*(this.field.buffs.fury>0?1.5:1)*(1+this.evolutionRank(id)+(level-1)*.25)*(1+(this.passives.power??0)*.1);
  }
  private cooldown(id:SpellId){
    return SPELLS[id].cooldown*(1-this.bonuses.cooldown);
  }
  togglePause(){if(this.phase==='playing')this.phase='paused';else if(this.phase==='paused')this.phase='playing'}
  evade(){
    if(this.phase!=='playing'||this.evadeCooldown>0)return false;
    const p=this.player,angle=this.facingAngle,from={x:p.x,y:p.y};
    p.x=clamp(p.x+Math.cos(angle)*EVASION.distance,35,this.stage.width-35);
    p.y=clamp(p.y+Math.sin(angle)*EVASION.distance,35,this.stage.height-35);
    if(length(p.x-from.x,p.y-from.y)<1)return false;
    this.evadeCooldown=EVASION.cooldown;this.evadeInvulnerability=EVASION.invulnerability;
    p.runDistance=0;
    this.pushFX(from.x,from.y,34,0x9eefff,.3,'ring');
    for(let i=1;i<=3;i++)this.pushFX(from.x+(p.x-from.x)*i/4,from.y+(p.y-from.y)*i/4,14,0xc4faff,.25,'spark',angle);
    this.pushFX(p.x,p.y,42,0xd4fcff,.32,'burst');
    this.sounds.push('ult-slice');return true;
  }
  get ultimateUnlocked(){return this.learned.includes(this.ultimateId)}
  canAwaken(id:UltimateId){return this.learned.includes(id)&&this.ultimateCooldown(id)<=0&&!this.activeUltimates.some(u=>u.id===id)}
  get ultimateReady(){return this.canAwaken(this.ultimateId)}
  awaken(){
    if(this.phase!=='playing'||!this.ultimateReady)return false;
    const p=this.player;
    const u=new Ultimate(this.ultimateId,p,this.nearest(p.x,p.y));
    u.damageBonus=this.bonuses.ultimate;
    this.activeUltimates.push(u);
    this.ultimateCooldowns[u.id]=u.spec.cooldown;
    this.pushFX(p.x,p.y,108,parseInt(u.spec.color.slice(1),16),.48,'burst',0,0,'awaken');
    this.advanceUltimate(u,0);
    this.sounds.push('awaken');return true;
  }
  private advanceUltimate(u:Ultimate,dt:number){
    const p=this.player;
    const focus=u.id==='meteor'?this.activeUltimates.find(active=>active.id==='void'&&active.age<active.spec.duration)?.center:undefined;
    const done=u.advance(dt,p,this.enemies,this.stageIndex,focus);
    if(u.volleyAngle!==undefined){
      const spec=ULTIMATES.blade;
      // Overlapping blades can only hit the same enemy once per volley.
      const hit=new Set<number>();
      for(const offset of [-.32,0,.32]){
        if(this.bullets.length>=150)break;
        const a=u.volleyAngle+offset;
        this.bullets.push({spell:'blade',x:p.x,y:p.y,vx:Math.cos(a)*spec.speed,vy:Math.sin(a)*spec.speed,
          damage:u.power(this.stageIndex),remaining:spec.radius,hit,target:null,returning:false});
      }
      if(dt>0)this.sounds.push('ult-slice');
    }
    return done;
  }
  get blades(){
    if(!this.spells.orbit)return [];
    const p=this.player,r=this.spellGrowth('orbit').range;
    const count=this.spellGrowth('orbit').count;
    return Array.from({length:count},(_,i)=>this.time*(this.evolved.has('orbit')?7:5)+i*2*Math.PI/count).map(angle=>({
      x:p.x+r*Math.cos(angle),y:p.y+r*Math.sin(angle),angle
    }));
  }
  private spin(dt:number){
    const level=this.spells.orbit;
    if(!level)return;
    const blades=this.blades;
    for(const e of this.enemies){
      e.bladeDelay=Math.max(0,e.bladeDelay-dt);
      if(e.hp<=0||e.bladeDelay>0)continue;
      if(blades.some(b=>sq(e.x-b.x,e.y-b.y)<=(SPELLS.orbit.width*(1+this.bonuses.area)+ENEMIES[e.kind].radius)**2)){
        e.hp-=this.damage('orbit',level);
        e.bladeDelay=this.cooldown('orbit');
        if(!this.sounds.includes('orbit'))this.sounds.push('orbit');
        this.impact(e,'orbit',Math.atan2(e.y-this.player.y,e.x-this.player.x));
      }
    }
  }
  private autoTarget(id:Exclude<SpellId,'orbit'>){
    const p=this.player,spell=SPELLS[id];
    let target:Enemy|undefined;
    let best=Infinity;
    for(const enemy of this.enemies){
      const dx=enemy.x-p.x,dy=enemy.y-p.y,d=Math.hypot(dx,dy);
      if(enemy.hp<=0||d>this.spellGrowth(id).range+ENEMIES[enemy.kind].radius)continue;
      const alignment=d?(dx*Math.cos(this.facingAngle)+dy*Math.sin(this.facingAngle))/d:1;
      if(alignment<Math.cos(Math.PI/8))continue;
      if(d<best){best=d;target=enemy}
    }
    return target;
  }
  private fire(id:Exclude<SpellId,'orbit'|'garden'>,level:number){
    const spell=SPELLS[id],p=this.player,damage=this.damage(id,level);
    const evolved=this.evolved.has(id);
    const growth=this.spellGrowth(id);
    if(id==='chain')return this.chainLightning(level);
    const target=id==='star'?undefined:(p.steering&&(id==='frost'||id==='flare')?this.nearest(p.x,p.y):p.steering?undefined:this.autoTarget(id));
    if(!p.steering&&!target&&id!=='star'&&id!=='thunder'&&id!=='butterfly')return false;
    const aim=target?Math.atan2(target.y-p.y,target.x-p.x):this.facingAngle;

    if(id==='thunder'){
      this.pushFX(p.x,p.y,growth.radius,spell.color,.55,'burst',0,0,'thunder');
      for(const e of this.enemies){
        if(e.hp<=0||sq(e.x-p.x,e.y-p.y)>growth.radius**2)continue;
        e.hp-=damage;
        if(e.kind==='eclipse')e.slow=Math.max(e.slow,.7);
        else e.stun=Math.max(e.stun,.45);
      }
    }else if(id==='prism'||id==='gravity'){
      const hit=new Set<number>();
      const span=id==='prism'?(growth.count===2?.18:.31):.55;
      const angles=Array.from({length:growth.count},(_,i)=>(i-(growth.count-1)/2)*span);
      for(const offset of angles){
        const angle=aim+offset,dx=Math.cos(angle),dy=Math.sin(angle);
        const end={x:p.x+dx*growth.range,y:p.y+dy*growth.range};
        const width=SPELLS[id].width*(1+this.bonuses.area);
        this.pushFX(p.x,p.y,growth.range,spell.color,id==='prism'?.24:.46,id==='prism'?'beam':'rift',angle,width);
        for(const e of this.enemies){
          if(e.hp<=0||hit.has(e.id)||!sweep(p,end,e,width))continue;
          hit.add(e.id);
          // A boss resists displacement. Convert the pull into a crushing hit.
          e.hp-=id==='gravity'&&e.kind==='eclipse'?damage*SPELLS.gravity.bossMultiplier:damage;
          if(hit.size<=8)this.impact(e,id,angle);
          if(id==='prism')e.slow=Math.max(e.slow,2.2);
          else if(e.kind!=='eclipse'){
            const along=clamp((e.x-p.x)*dx+(e.y-p.y)*dy,0,growth.range);
            e.x+=(p.x+dx*along-e.x)*.8;e.y+=(p.y+dy*along-e.y)*.8;
          }
        }
      }
    }else{
      const count=growth.count;
      const locked:number[]=[];
      const volleyHits=new Set<number>();
      for(let i=0;i<count&&this.bullets.length<150;i++){
        let angle=aim;
        let lock:number|null=null;
        if(id==='butterfly'||id==='frost'||id==='flare'){
          if(id==='butterfly')angle+=(i-(count-1)/2)*.72;
          const next=this.nearest(p.x,p.y,locked)??this.nearest(p.x,p.y);
          if(next&&sq(next.x-p.x,next.y-p.y)<=growth.range**2){
            lock=next.id;locked.push(next.id);
          }
        }
        if(id==='frost')angle+=(i-(count-1)/2)*Math.min(.22,1.7/(count-1));
        if(id==='sunwheel')angle+=(i-(count-1)/2)*.35;
        const speed=SPELLS[id].speed;
        const dx=Math.cos(angle),dy=Math.sin(angle);
        this.bullets.push({spell:id,x:p.x,y:p.y,vx:dx*speed,vy:dy*speed,
          remaining:growth.range,damage,target:lock,returning:false,hit:id==='frost'?volleyHits:new Set()});
      }
    }
    if(!this.sounds.includes(id))this.sounds.push(id);
    return true;
  }
  private chainLightning(level:number){
    const growth=this.spellGrowth('chain');
    const hit=new Set<number>();
    const sources:Vec[]=[this.player],camera=this.camera;
    const visible=(e:Enemy)=>e.x+ENEMIES[e.kind].radius>=camera.x&&e.x-ENEMIES[e.kind].radius<=camera.x+this.viewWidth&&e.y+ENEMIES[e.kind].radius>=camera.y&&e.y-ENEMIES[e.kind].radius<=camera.y+this.viewHeight;
    for(let jump=0;jump<growth.count;jump++){
      const reach=jump===0?growth.range:SPELLS.chain.jumpRange*(1+this.evolutionRank('chain')*.025)*(1+this.bonuses.area);
      let target:Enemy|undefined,from=sources.at(-1)!;
      // Resume from an earlier struck enemy if the newest branch is isolated.
      for(let i=sources.length-1;i>=(jump===0?0:1);i--){
        from=sources[i];let best=Infinity;
        for(const e of this.enemies){
          if(e.hp<=0||hit.has(e.id)||(jump===0&&!visible(e)))continue;
          const d=sq(e.x-from.x,e.y-from.y);
          if(d>(reach+ENEMIES[e.kind].radius)**2)continue;
          if(jump===0&&e.kind==='eclipse'){target=e;break}
          if(d<best){best=d;target=e}
        }
        if(target)break;
      }
      if(!target)break;
      hit.add(target.id);
      const distance=length(target.x-from.x,target.y-from.y);
      this.pushFX(from.x,from.y,distance,SPELLS.chain.color,.32,'chain',Math.atan2(target.y-from.y,target.x-from.x),jump, 'chain');
      target.hp-=this.damage('chain',level);
      target.slow=Math.max(target.slow,.65);
      this.impact(target,'chain',0);
      sources.push(target);
    }
    if(!hit.size)return false;
    this.sounds.push('chain');return true;
  }
  private growGardens(dt:number){
    const level=this.spells.garden;
    if(!level){this.gardens=[];return}
    const p=this.player;
    const garden=this.gardens[0]??{x:p.x,y:p.y,age:0,nextHit:0,radius:0,level,evolved:false};
    Object.assign(garden,{x:p.x,y:p.y,radius:this.spellGrowth('garden').radius,level,evolved:this.evolved.has('garden')});
    this.gardens=[garden];
    garden.age+=dt;
    if(garden.age<garden.nextHit)return;
    garden.nextHit=garden.age+this.cooldown('garden');
    let hits=0;
    for(const enemy of this.enemies){
      if(enemy.hp<=0||sq(enemy.x-p.x,enemy.y-p.y)>garden.radius**2)continue;
      enemy.hp-=this.damage('garden',level);
      enemy.slow=Math.max(enemy.slow,.65);
      if(garden.evolved&&enemy.kind!=='eclipse')enemy.stun=Math.max(enemy.stun,.28);
      if(hits++<5)this.impact(enemy,'garden',-Math.PI/2);
    }
    if(hits)this.sounds.push('garden');
  }
  private travel(b:Projectile,dt:number){
    const spec=b.spell==='blade'?ULTIMATES.blade:SPELLS[b.spell];
    const guided=b.spell==='butterfly'||b.spell==='frost'||b.spell==='flare';
    const target=b.returning?this.player:guided?
      this.enemies.find(e=>e.id===b.target&&e.hp>0)??this.nearest(b.x,b.y):null;
    if(target){
      const d=length(target.x-b.x,target.y-b.y);
      if(b.returning)b.remaining=d;
      if(guided){
        if('id' in target)b.target=target.id;
        const heading=Math.atan2(b.vy,b.vx);
        const diff=Math.atan2(target.y-b.y,target.x-b.x)-heading;
        const agility=b.spell==='butterfly'?14:b.spell==='flare'?3.8:1.8;
        const trackRange=b.spell==='butterfly'?SPELLS.butterfly.range:b.spell==='flare'?SPELLS.flare.range:SPELLS.frost.range;
        const turn=dt*(d<68?35:trackRange-b.remaining<34?2:agility);
        const angle=heading+clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-turn,turn);
        b.vx=Math.cos(angle)*spec.speed;b.vy=Math.sin(angle)*spec.speed;
      }else if(d>0){b.vx=(target.x-b.x)/d*spec.speed;b.vy=(target.y-b.y)/d*spec.speed}
    }
    const distance=Math.min(b.remaining,spec.speed*dt);
    const from={x:b.x,y:b.y};
    b.x+=b.vx*distance/spec.speed;b.y+=b.vy*distance/spec.speed;
    b.remaining-=distance;
    let first:Enemy|undefined;
    const padding=spec.width*(b.spell==='blade'?1:1+this.bonuses.area)+MAX_ENEMY_RADIUS;
    const candidates=this.enemyGrid.query(Math.min(from.x,b.x)-padding,Math.min(from.y,b.y)-padding,Math.max(from.x,b.x)+padding,Math.max(from.y,b.y)+padding);
    for(const e of candidates){
      const width=spec.width*(b.spell==='blade'?1:1+this.bonuses.area);
      if(e.hp<=0||b.hit.has(e.id)||!sweep(from,b,e,width))continue;
      if(b.spell==='star'||b.spell==='flare'||b.spell==='butterfly'){
        if(!first||sq(from.x-e.x,from.y-e.y)<sq(from.x-first.x,from.y-first.y))first=e;
        continue;
      }
      b.hit.add(e.id);
      e.hp-=b.damage*(b.spell==='blade'&&e.kind==='eclipse'?ULTIMATE_BOSS_DAMAGE:1);
      if(b.spell==='frost')e.slow=Math.max(e.slow,this.evolved.has('frost')?3:1.8);
      if(b.spell==='blade')this.pushFX(e.x,e.y,51,0xffe4a8,.27,'spark',Math.atan2(b.vy,b.vx),0,'blade');
      else this.impact(e,b.spell,Math.atan2(b.vy,b.vx));
    }
    if(first&&(b.spell==='flare'||b.spell==='star'||b.spell==='butterfly')){
      first.hp-=b.damage;
      this.impact(first,b.spell,Math.atan2(b.vy,b.vx));
      if(b.spell==='flare'){
        const evolved=this.evolved.has('flare'),r=this.spellGrowth('flare').radius;
        this.pushFX(first.x,first.y,r,SPELLS.flare.color,.55,'burst',0,0,'flare');
        this.sounds.push('explosion');
        for(const e of this.enemies)if(e!==first&&sq(e.x-first.x,e.y-first.y)<=r*r)e.hp-=b.damage*(evolved?1:.7);
      }
      return false;
    }
    if(b.remaining<=0&&b.spell==='sunwheel'&&!b.returning){
      b.returning=true;b.hit.clear();return true;
    }
    return b.remaining>0;
  }
  private warningZones:{x:number;y:number;r:number}[]=[];
  private separate(e:Enemy,dt:number){
    let x=0,y=0,count=0;
    // Membership was built just before movement. The extra search margin covers
    // a frame of travel; narrow-phase distances use the current positions.
    for(const other of this.enemyGrid.query(e.x-80,e.y-80,e.x+80,e.y+80,48)){
      if(other===e||other.hp<=0)continue;
      let dx=e.x-other.x,dy=e.y-other.y,d=length(dx,dy);
      const spacing=(ENEMIES[e.kind].radius+ENEMIES[other.kind].radius)*.6;
      if(d>=spacing)continue;
      if(d<.001){
        const a=Math.min(e.id,other.id)*2.399+Math.max(e.id,other.id)*.731,sign=e.id>other.id?1:-1;
        dx=Math.cos(a)*sign;dy=Math.sin(a)*sign;d=1;
      }
      const push=(spacing-d)/spacing;x+=dx/d*push;y+=dy/d*push;
      if(++count>=6)break;
    }
    const scale=22*dt/Math.max(1,length(x,y));
    const beforeX=e.x,beforeY=e.y;
    e.x=clamp(e.x+x*scale,20,this.stage.width-20);e.y=clamp(e.y+y*scale,20,this.stage.height-20);
    const movement=length(e.x-beforeX,e.y-beforeY);
    if(movement>0){e.stride+=movement;e.moving=true}
  }
  private bossAttack(boss:Enemy,dt:number){
    const before=this.bossPulse;
    this.bossPulse-=dt;
    if(before>BOSS_WARNING_SECONDS&&this.bossPulse<=BOSS_WARNING_SECONDS){
      const {x,y}=this.player;
      const zones=this.warningZones;
      zones.length=0;
      switch(this.stage.pattern){
        case 'pulse':{
          zones.push({x:boss.x,y:boss.y,r:155});
          if(this.stageIndex===0){
            const angle=Math.atan2(y-boss.y,x-boss.x);
            for(const offset of [-.62,.62])zones.push({x:boss.x+190*Math.cos(angle+offset),y:boss.y+190*Math.sin(angle+offset),r:62});
          }
          break;
        }
        case 'roots':zones.push({x,y,r:82},{x:boss.x,y:boss.y,r:110});break;
        case 'line':{
          const aim=Math.atan2(y-boss.y,x-boss.x);
          for(let i=-2;i<=2;i++)zones.push({x:x+i*118*Math.cos(aim),y:y+i*118*Math.sin(aim),r:76});
          break;
        }
        case 'cross':
          zones.push({x,y,r:82});
          for(const d of [-160,160])zones.push({x:x+d,y,r:81},{x,y:y+d,r:81});
          break;
        case 'eclipse':
          zones.push({x,y,r:96},{x:boss.x,y:boss.y,r:145});
          for(let i=0;i<6;i++){
            const angle=i*Math.PI/3+this.stageTime*.4;
            zones.push({x:x+190*Math.cos(angle),y:y+190*Math.sin(angle),r:67});
          }
          break;
        case 'tide':
          for(let i=-3;i<=3;i++)zones.push({x:x+i*113,y:y+74*Math.sin(i*1.25),r:82});
          break;
        case 'clock':{
          const aim=this.stageTime*.9;
          zones.push({x,y,r:92});
          for(const angle of [aim,aim+Math.PI*.65]){
            for(let i=1;i<=4;i++)zones.push({x:x+i*108*Math.cos(angle),y:y+i*108*Math.sin(angle),r:70});
          }
          break;
        }
        case 'thorns':
          zones.push({x,y,r:95});
          for(const d of [-202,-101,101,202])zones.push({x:x+d,y:y+d,r:80},{x:x+d,y:y-d,r:80});
          break;
        case 'storm':
          for(let i=-2;i<=2;i++)zones.push({x:x+i*136,y:y+i*45,r:78},{x:x+i*136+62,y:y+i*45-180,r:78});
          zones.push({x:boss.x,y:boss.y,r:130});
          break;
        case 'fault':{
          const angle=this.stageTime*.23;
          const arms=this.stageIndex-12;
          zones.push({x,y,r:76});
          for(let j=0;j<arms;j++){
            const a=angle+j*2*Math.PI/arms;
            for(const d of [115,225])zones.push({x:x+d*Math.cos(a),y:y+d*Math.sin(a),r:59});
          }
          break;
        }
        case 'spiral':{
          const arms=2+(this.stageIndex-10)%3;
          zones.push({x,y,r:74});
          for(let j=0;j<arms;j++)for(let i=1;i<=4;i++){
            const angle=this.stageTime*.46+j*Math.PI*2/arms+i*(this.stageIndex%2?.32:-.45);
            zones.push({x:x+i*80*Math.cos(angle),y:y+i*80*Math.sin(angle),r:54+i*3});
          }
          break;
        }
        case 'nova':
          zones.push({x,y,r:100});
          for(let i=0;i<12;i++){
            const angle=i*Math.PI/6+this.stageTime*.5,d=i%2?270:157;
            zones.push({x:x+d*Math.cos(angle),y:y+d*Math.sin(angle),r:i%2?82:64});
          }
          break;
      }
      for(const zone of zones)zone.r*=.9;
      // Keep all warnings visible even during a large simultaneous kill.
      this.fx.length=Math.min(this.fx.length,90-zones.length);
      for(const z of zones)this.pushFX(z.x,z.y,z.r,0xff718d,this.bossPulse+dt,'warn');
      this.sounds.push('boss-warn');
    }
    if(this.bossPulse<=0){
      this.bossPulse=Math.max(2.8,4.85-this.stageIndex*.14)-(boss.hp<boss.maxHp*.4?.2:0);
      for(const z of this.warningZones){
        this.pushFX(z.x,z.y,z.r,0xff718d,.6,'burst',0,0,'boss');
        if(sq(this.player.x-z.x,this.player.y-z.y)<z.r*z.r)this.hurt(Math.round(18+this.stageIndex*1.6));
      }
      this.warningZones=[];
      this.sounds.push('boss-blast');
    }
  }
  step(dt:number,input:MovementInput){
    if(this.phase!=='playing')return;
    dt=clamp(dt,0,.06);this.time+=dt;this.stageTime+=dt;
    const plan=this.encounter;
    this.evadeCooldown=Math.max(0,this.evadeCooldown-dt);
    this.evadeInvulnerability=Math.max(0,this.evadeInvulnerability-dt);
    const p=this.player;
    this.field.tick(dt);
    const speed=p.speed*(this.field.buffs.boots>0?1.35:1);
    const prevX=p.x,prevY=p.y;
    const norm=Math.max(1,length(input.x,input.y));
    p.x=clamp(p.x+input.x/norm*speed*dt,35,this.stage.width-35);p.y=clamp(p.y+input.y/norm*speed*dt,35,this.stage.height-35);
    // Measure actual travel after clamping. A wall can stop movement without stopping aim.
    const distance=length(p.x-prevX,p.y-prevY);
    if(dt>0)p.runDistance=distance>0?p.runDistance+distance:0;
    p.steering=input.x!==0||input.y!==0;
    if(p.steering)p.facing=input.facing??facingIndex(Math.atan2(input.y,input.x));
    p.hitCooldown=Math.max(0,p.hitCooldown-dt);
    for(const id of Object.keys(this.ultimateCooldowns) as UltimateId[])this.ultimateCooldowns[id]=Math.max(0,this.ultimateCooldown(id)-dt);
    if(this.passives.regen){
      this.regenTimer+=dt;
      if(this.regenTimer>=5){this.regenTimer-=5;this.heal(this.passives.regen)}
    }
    this.collectItems();
    this.reinforce(dt,plan);
    this.activeUltimates=this.activeUltimates.filter(u=>{
      if(!this.advanceUltimate(u,dt))return true;
      if(u.id==='ice')this.pushFX(p.x,p.y,u.spec.radius,0x94faff,.52,'burst',0,0,'frost');
      return false;
    });
    this.spin(dt);
    for(const id of Object.keys(this.spells) as SpellId[]){
      if(id==='orbit'||id==='garden')continue;
      const timer=(this.spellTimers[id]??0)-dt;
      this.spellTimers[id]=timer<=0&&this.fire(id,this.spells[id]!)?this.cooldown(id):timer;
    }
    this.growGardens(dt);
    this.enemyGrid.rebuild(this.enemies);
    this.bullets=this.bullets.filter(b=>this.travel(b,dt));
    for(const e of this.enemies){
      if(e.hp<=0)continue;
      e.moving=false;
      if(e.stun>0){e.stun=Math.max(0,e.stun-dt);continue}
      const dx=p.x-e.x,dy=p.y-e.y,d=Math.max(1,length(dx,dy));e.slow=Math.max(0,e.slow-dt);
      const isBoss=e.kind==='eclipse';
      const pursuit=isBoss?clamp((d-180)/320,0,1)*100:0;
      const slow=e.slow>0?(isBoss?.8:.52):1;
      const speed=isBoss?(ENEMIES[e.kind].speed*this.stage.speed+pursuit)*(this.stageIndex===0?1.18:1)*(this.mobileAssist?.94:1)*slow*(1+this.stageTime/1200):
        Math.min(plan.speedCaps[e.kind as Exclude<EnemyKind,'eclipse'>],ENEMIES[e.kind].speed*this.stage.speed*plan.speedScale)*slow;
      if((e.kind!=='eclipse'||this.bossPulse>BOSS_WARNING_SECONDS)&&d>ENEMIES[e.kind].radius*.7){
        const advance=speed*dt;
        e.x+=dx/d*advance;e.y+=dy/d*advance;
        e.stride+=advance;e.moving=advance>0;
        if(Math.abs(dx)>4)e.left=dx<0;
      }
      if(!isBoss)this.separate(e,dt);
      if(d<ENEMIES[e.kind].radius+16)this.hurt(ENEMIES[e.kind].damage);
    }
    const boss=this.boss;
    if(boss&&boss.hp>0)this.bossAttack(boss,dt);
    let obtained=0,ordinaryKills=0;
    for(const e of this.enemies)if(e.hp<=0){
      if(e.kind!=='eclipse'){
        ordinaryKills++;
        this.field.drop(e,()=>this.random(),this.stageIndex,plan.dropDivisor);
      }
      this.kills++;
      if(e.kind==='eclipse'){this.bossKills++;this.bossDefeated=true;this.bossSpawned=true;this.fx=this.fx.filter(f=>f.kind!=='warn');this.notice(this.stage.bossName+' 격파! · 추가 파밍 가능')}
      obtained+=killXP(ENEMIES[e.kind].xp,this.stageIndex);
      this.pushFX(e.x,e.y,33,0x91e7f3,.28,'spark');
    }
    if(ordinaryKills){
      this.chainKills=this.killCombo+ordinaryKills;
      this.chainUntil=this.time+1.4;
      this.bestKillCombo=Math.max(this.bestKillCombo,this.chainKills);
    }
    this.enemies=this.enemies.filter(e=>e.hp>0);
    if(obtained>0){
      const hundredths=obtained*(100+8*(this.passives.wisdom??0))+this.xpFraction;
      this.xp+=Math.floor(hundredths/100);
      this.xpFraction=hundredths%100;
    }
    this.fx=this.fx.filter(f=>(f.life-=dt)>0);
    if(p.hp<=0){p.hp=0;this.phase='lost';return}
    if(this.stageTime>=this.stage.duration){this.finishStage();return}
    if(this.time>=this.nextChoiceAt&&this.xp>=this.xpNeed)this.offer();
  }
}
