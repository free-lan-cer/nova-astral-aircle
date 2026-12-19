import { PASSIVES,MAX_SPELLS,type PassiveId,STAGES,GROWTH,ENEMIES,SPELLS,W,H,type Stage,type EnemyKind,type SpellId,type UpgradeId } from './data.ts';
export interface Vec {x:number;y:number}
export interface Enemy extends Vec {id:number;kind:EnemyKind;hp:number;maxHp:number;slow:number;bladeDelay:number}
type Shot='star'|'frost'|'flare'|'sunwheel';
export interface Projectile extends Vec {
  spell:Shot;vx:number;vy:number;remaining:number;damage:number;target:number|null;
  returning:boolean;hit:Set<number>;
}
export interface Gem extends Vec {id:number;value:number}
export type Cue=SpellId|'awaken'|'hit'|'collect'|'level'|'boss';
export interface FX extends Vec {
  spell?:SpellId|'awaken';
  r:number;color:number;life:number;maxLife:number;
  kind:'ring'|'burst'|'warn'|'beam'|'rift'|'spark';angle:number;width:number;
}
export type Phase='playing'|'upgrade'|'paused'|'won'|'lost';
const length=Math.hypot;
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const sq=(x:number,y:number)=>x*x+y*y;
// Clockwise in screen coordinates, starting at east. South is the initial pose.
const TURN=Math.PI/4;
const facingIndex=(angle:number)=>(Math.round(angle/TURN)+8)%8;

// Project the enemy centre onto a finite sweep, including the two end caps.
function sweep(from:Vec,to:Vec,e:Enemy,width:number){
  const dx=to.x-from.x,dy=to.y-from.y;
  const t=clamp(((e.x-from.x)*dx+(e.y-from.y)*dy)/(sq(dx,dy)||1),0,1);
  return sq(from.x+dx*t-e.x,from.y+dy*t-e.y)<=(width+ENEMIES[e.kind].radius)**2;
}
export class GameModel {
  player={x:0,y:0,hp:100,maxHp:100,speed:245,hitCooldown:0,facing:2,steering:false,runDistance:0};
  readonly stages:readonly [Stage,...Stage[]];
  stageIndex=0; stageTime=0;
  time=0; level=1; xp=0; kills=0; phase:Phase='playing';
  spells:Partial<Record<SpellId,number>>={star:1};
  evolved=new Set<SpellId>();
  passives:Partial<Record<PassiveId,number>>={};
  private xpFraction=0;
  private regenTimer=0;
  enemies:Enemy[]=[]; bullets:Projectile[]=[]; gems:Gem[]=[]; fx:FX[]=[];
  options:UpgradeId[]=[]; notices:string[]=[]; sounds:Cue[]=[];
  bossSpawned=false; bossDefeated=false; awakenCooldown=0; bossPulse=4;
  spawnTimer=.2; private nextId=1; private rngState:number;
  private nextChoiceAt=0;
  private spellTimers:Partial<Record<SpellId,number>>={};
  constructor(seed=73189,stages:readonly [Stage,...Stage[]]=STAGES){
    this.rngState=seed>>>0;
    this.stages=stages;
    this.centerPlayer();
  }
  get stage(){return this.stages[this.stageIndex]}
  get facingAngle(){return this.player.facing*TURN}
  private centerPlayer(){
    this.player.x=this.stage.width/2;
    this.player.y=this.stage.height/2;
    this.player.runDistance=0;
  }
  get camera(){
    return {x:clamp(this.player.x-W/2,0,this.stage.width-W),y:clamp(this.player.y-H/2,0,this.stage.height-H)};
  }
  private finishStage(){
    if(!this.bossDefeated){this.phase='lost';return}
    if(this.stageIndex+1===this.stages.length){this.phase='won';return}
    this.stageIndex++;
    this.stageTime=0;
    this.centerPlayer();
    this.player.hitCooldown=0;
    this.warningZones=[];
    this.heal(this.player.maxHp);
    this.enemies=[];this.bullets=[];this.gems=[];this.fx=[];
    this.bossSpawned=this.bossDefeated=false;
    this.bossPulse=4;this.spawnTimer=.2;
    this.notice(this.stages[this.stageIndex-1].bossName+' 격파!  ·  '+this.stage.name);
  }
  random(){this.rngState=(Math.imul(this.rngState,1664525)+1013904223)>>>0;return this.rngState/4294967296}
  get xpNeed(){
    const n=this.level-1;
    return Math.round(GROWTH.first+n*GROWTH.increment+n*n*GROWTH.curve);
  }
  get boss(){return this.enemies.find(e=>e.kind==='eclipse')}
  get awakened(){return this.level>=GROWTH.awakenLevel}
  notice(s:string){this.notices.push(s);if(this.notices.length>5)this.notices.shift()}
  pushFX(x:number,y:number,r:number,color:number,life=.34,kind:FX['kind']='ring',angle=0,width=0,spell?:FX['spell']){
    if(this.fx.length<90)this.fx.push({x,y,r,color,life,maxLife:life,kind,angle,width,spell});
  }
  private impact(at:Vec,spell:SpellId,angle:number){
    const evolved=this.evolved.has(spell);
    this.pushFX(at.x,at.y,evolved?39:28,SPELLS[spell].color,evolved?.26:.19,'spark',angle,0,spell);
  }
  spawn(kind:EnemyKind, pos?:Vec){
    if(this.enemies.length>=190){
      if(kind!=='eclipse'||this.boss)return;
      this.enemies.pop();
    }
    const p=pos??this.spawnPoint(),base=ENEMIES[kind];
    const hp=kind==='eclipse'?this.stage.bossHp:Math.round(base.hp*this.stage.health*(1+this.stageTime/380));
    this.enemies.push({id:this.nextId++,kind,x:p.x,y:p.y,hp,maxHp:hp,slow:0,bladeDelay:0});
  }
  private spawnPoint():Vec{
    const {x,y}=this.camera;
    const {width,height}=this.stage;
    // Choose an available side beyond the visible play area, including at a map corner.
    const sides=[];
    if(x>=32)sides.push({x:x-32,y:y+this.random()*H});
    if(x+W<=width-32)sides.push({x:x+W+32,y:y+this.random()*H});
    if(y>=32)sides.push({x:x+this.random()*W,y:y-32});
    if(y+H<=height-32)sides.push({x:x+this.random()*W,y:y+H+32});
    return sides[Math.floor(this.random()*sides.length)]??{
      x:this.player.x<width/2?width-20:20,y:this.player.y<height/2?height-20:20
    };
  }
  private reinforce(dt:number){
    const stage=this.stage;
    if(this.stageTime>=stage.bossAt&&!this.bossSpawned){
      this.bossSpawned=true;this.spawn('eclipse');
      this.notice(stage.bossName+' 등장!');this.sounds.push('boss');
    }
    this.spawnTimer-=dt;
    if(this.spawnTimer>0||this.stageTime>=stage.wavesEnd)return;
    let wave=stage.waves[0];
    for(const w of stage.waves)if(w.at<=this.stageTime)wave=w;
    this.spawnTimer+=wave.interval;
    for(let i=0;i<wave.count;i++)this.spawn(this.random()<wave.constructChance?'construct':'wisp');
  }
  nearest(x:number,y:number,exclusions:number[]=[]){
    let best:Enemy|undefined,d=Infinity;
    for(const e of this.enemies){if(e.hp<=0||exclusions.includes(e.id))continue;const d2=sq(e.x-x,e.y-y);if(d2<d){best=e;d=d2}}
    return best;
  }
  eligible(id:UpgradeId){
    if(id==='heal')return this.player.hp<this.player.maxHp;
    if(id.startsWith('evolve:')){
      const key=id.slice(7) as SpellId;
      return this.spells[key]===SPELLS[key].max&&!this.evolved.has(key);
    }
    if(id in PASSIVES){
      const key=id as PassiveId;
      return (this.passives[key]??0)<PASSIVES[key].max;
    }
    const key=id as SpellId,level=this.spells[key]??0;
    if(level>0)return level<SPELLS[key].max;
    return this.level+1>=SPELLS[key].unlockedAt&&Object.keys(this.spells).length<MAX_SPELLS;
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
    const ready=ids.find(id=>this.eligible(`evolve:${id}`));
    if(ready)result.push(`evolve:${ready}`);
    while(result.length<2&&spells.length)draw(spells);
    if(this.player.hp<this.player.maxHp*.5&&this.random()<.55)result.push('heal');
    while(result.length<3&&passives.length)draw(passives);
    if(result.length<3&&this.eligible('heal')&&!result.includes('heal'))result.push('heal');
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
    if(this.level===GROWTH.awakenLevel)this.notice('별의 축복을 사용할 수 있습니다 · Q');
    if(id==='heal')this.heal(40);
    else if(id.startsWith('evolve:')){
      const spell=id.slice(7) as SpellId;
      this.evolved.add(spell);
      this.notice(SPELLS[spell].evolution.name+' 진화!');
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
    this.nextChoiceAt=this.time+GROWTH.minGap;
    return true;
  }
  private heal(amount:number){
    this.player.hp=Math.min(this.player.maxHp,this.player.hp+amount);
  }
  private hurt(amount:number){
    if(this.player.hitCooldown>0)return;
    this.player.hp-=Math.max(1,amount-(this.passives.armor??0));
    this.player.hitCooldown=.78;
    this.sounds.push('hit');
  }
  private damage(id:SpellId,level:number){
    return SPELLS[id].damage*(1+(level-1)*.52)*(1+(this.passives.power??0)*.1)*(this.evolved.has(id)?1.25:1);
  }
  private cooldown(id:SpellId){
    return SPELLS[id].cooldown*(1-(this.passives.focus??0)*.06);
  }
  togglePause(){if(this.phase==='playing')this.phase='paused';else if(this.phase==='paused')this.phase='playing'}
  awaken(){
    if(this.phase!=='playing'||!this.awakened||this.awakenCooldown>0)return false;
    this.awakenCooldown=32;
    this.player.hp=Math.min(this.player.maxHp,this.player.hp+15);
    this.pushFX(this.player.x,this.player.y,315,0xfbe8aa,.8,'burst',0,0,'awaken');
    this.pushFX(this.player.x,this.player.y,240,0x79e8ef,.65,'ring');
    for(const e of this.enemies)if(sq(e.x-this.player.x,e.y-this.player.y)<315**2)e.hp-=110;
    this.sounds.push('awaken');return true;
  }
  get blades(){
    if(!this.spells.orbit)return [];
    const p=this.player,r=SPELLS.orbit.range;
    const count=this.evolved.has('orbit')?4:2;
    return Array.from({length:count},(_,i)=>this.time*(count===4?7:5)+i*2*Math.PI/count).map(angle=>({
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
      if(blades.some(b=>sq(e.x-b.x,e.y-b.y)<=(SPELLS.orbit.width+ENEMIES[e.kind].radius)**2)){
        e.hp-=this.damage('orbit',level);
        e.bladeDelay=this.cooldown('orbit');
        if(!this.sounds.includes('orbit'))this.sounds.push('orbit');
        this.impact(e,'orbit',Math.atan2(e.y-this.player.y,e.x-this.player.x));
      }
    }
  }
  private autoTarget(id:Exclude<SpellId,'orbit'>){
    const p=this.player,spell=SPELLS[id];
    const boss=(id==='star'||id==='prism'||id==='gravity')&&this.bossSpawned?this.boss:null;
    const target=boss&&boss.hp>0&&sq(boss.x-p.x,boss.y-p.y)<=spell.range**2
      ?boss:this.nearest(p.x,p.y);
    if(target&&sq(target.x-p.x,target.y-p.y)<=(spell.range+ENEMIES[target.kind].radius)**2)return target;
  }
  private fire(id:Exclude<SpellId,'orbit'>,level:number){
    const spell=SPELLS[id],p=this.player,damage=this.damage(id,level);
    const evolved=this.evolved.has(id);
    const target=p.steering?undefined:this.autoTarget(id);
    if(!p.steering&&!target)return false;
    const aim=target?Math.atan2(target.y-p.y,target.x-p.x):this.facingAngle;
    if(target)p.facing=facingIndex(aim);
    if(id==='prism'||id==='gravity'){
      const hit=new Set<number>();
      const angles=id==='prism'?(evolved?[-.62,-.31,0,.31,.62]:[-.31,0,.31]):(evolved?[-.7,0,.7]:[0]);
      for(const offset of angles){
        const angle=aim+offset,dx=Math.cos(angle),dy=Math.sin(angle);
        const end={x:p.x+dx*spell.range,y:p.y+dy*spell.range};
        this.pushFX(p.x,p.y,spell.range,spell.color,id==='prism'?.24:.46,id==='prism'?'beam':'rift',angle,spell.width);
        for(const e of this.enemies){
          if(e.hp<=0||hit.has(e.id)||!sweep(p,end,e,spell.width))continue;
          hit.add(e.id);
          // A boss resists displacement. Convert the pull into a crushing hit.
          e.hp-=id==='gravity'&&e.kind==='eclipse'?damage*SPELLS.gravity.bossMultiplier:damage;
          if(hit.size<=8)this.impact(e,id,angle);
          if(id==='prism')e.slow=Math.max(e.slow,2.2);
          else if(e.kind!=='eclipse'){
            const along=clamp((e.x-p.x)*dx+(e.y-p.y)*dy,0,spell.range);
            e.x+=(p.x+dx*along-e.x)*.8;e.y+=(p.y+dy*along-e.y)*.8;
          }
        }
      }
    }else{
      let count=1;
      if(id==='frost')count=evolved?9:5;
      if(id==='star')count=evolved?4:level>=4?2:1;
      if(id==='sunwheel'&&evolved)count=2;
      const volleyHits=new Set<number>();
      const targets:number[]=[];
      for(let i=0;i<count&&this.bullets.length<150;i++){
        let angle=aim,lock:number|null=null,lateral=0;
        if(id==='star'&&target){
          const next=i>0?this.nearest(p.x,p.y,targets):target;
          const e=next&&sq(next.x-p.x,next.y-p.y)<=spell.range**2?next:target;
          targets.push(e.id);
          lock=e.id;
          angle=Math.atan2(e.y-p.y,e.x-p.x);
        }else if(id==='star'){
          // Parallel lanes keep the full volley on the chosen heading.
          lateral=(i-(count-1)/2)*16;
        }
        if(id==='frost')angle+=(i-(count-1)/2)*.28;
        if(id==='sunwheel'&&evolved)angle+=(i-(p.steering?.5:0))*.45;
        const speed=SPELLS[id].speed;
        const dx=Math.cos(angle),dy=Math.sin(angle);
        this.bullets.push({spell:id,x:p.x-dy*lateral,y:p.y+dx*lateral,vx:dx*speed,vy:dy*speed,
          remaining:spell.range,damage,target:lock,returning:false,hit:id==='frost'?volleyHits:new Set()});
      }
    }
    if(!this.sounds.includes(id))this.sounds.push(id);
    return true;
  }
  private travel(b:Projectile,dt:number){
    const spec=SPELLS[b.spell];
    const target=b.returning?this.player:b.spell==='star'&&b.target!==null?
      this.enemies.find(e=>e.id===b.target&&e.hp>0)??this.nearest(b.x,b.y):null;
    if(target){
      const d=length(target.x-b.x,target.y-b.y);
      if(b.returning)b.remaining=d;
      if(d>0){b.vx=(target.x-b.x)/d*spec.speed;b.vy=(target.y-b.y)/d*spec.speed}
    }
    const distance=Math.min(b.remaining,spec.speed*dt);
    const from={x:b.x,y:b.y};
    b.x+=b.vx*distance/spec.speed;b.y+=b.vy*distance/spec.speed;
    b.remaining-=distance;
    let first:Enemy|undefined;
    for(const e of this.enemies){
      if(e.hp<=0||b.hit.has(e.id)||!sweep(from,b,e,spec.width))continue;
      if(b.spell==='star'||b.spell==='flare'){
        if(!first||sq(from.x-e.x,from.y-e.y)<sq(from.x-first.x,from.y-first.y))first=e;
        continue;
      }
      b.hit.add(e.id);
      e.hp-=b.damage;
      if(b.spell==='frost')e.slow=Math.max(e.slow,this.evolved.has('frost')?3:1.8);
      this.impact(e,b.spell,Math.atan2(b.vy,b.vx));
    }
    if(first){
      first.hp-=b.damage;
      this.impact(first,b.spell,Math.atan2(b.vy,b.vx));
      if(b.spell==='flare'){
        const evolved=this.evolved.has('flare'),r=evolved?160:SPELLS.flare.blast;
        this.pushFX(first.x,first.y,r,spec.color,.32,'burst');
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
  private bossAttack(boss:Enemy,dt:number){
    const before=this.bossPulse;
    this.bossPulse-=dt;
    if(before>1&&this.bossPulse<=1){
      const {x,y}=this.player;
      const zones=this.warningZones;
      zones.length=0;
      switch(this.stage.pattern){
        case 'pulse':zones.push({x:boss.x,y:boss.y,r:155});break;
        case 'roots':zones.push({x,y,r:98},{x:boss.x,y:boss.y,r:126});break;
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
        case 'nova':
          zones.push({x,y,r:100});
          for(let i=0;i<12;i++){
            const angle=i*Math.PI/6+this.stageTime*.5,d=i%2?270:157;
            zones.push({x:x+d*Math.cos(angle),y:y+d*Math.sin(angle),r:i%2?82:64});
          }
          break;
      }
      // Keep all warnings visible even during a large simultaneous kill.
      this.fx.length=Math.min(this.fx.length,90-zones.length);
      for(const z of zones)this.pushFX(z.x,z.y,z.r,0xff718d,1,'warn');
    }
    if(this.bossPulse<=0){
      this.bossPulse=Math.max(2.9,4.8-this.stageIndex*.22)-(boss.hp<boss.maxHp*.4?.35:0);
      for(const z of this.warningZones){
        this.pushFX(z.x,z.y,z.r,0xff718d,.4,'burst');
        if(sq(this.player.x-z.x,this.player.y-z.y)<z.r*z.r)this.hurt(22+this.stageIndex*2);
      }
      this.warningZones=[];
    }
  }
  step(dt:number,input:Vec){
    if(this.phase!=='playing')return;
    dt=clamp(dt,0,.06);this.time+=dt;this.stageTime+=dt;
    const p=this.player;
    const prevX=p.x,prevY=p.y;
    const norm=Math.max(1,length(input.x,input.y));
    p.x=clamp(p.x+input.x/norm*p.speed*dt,35,this.stage.width-35);p.y=clamp(p.y+input.y/norm*p.speed*dt,35,this.stage.height-35);
    // Measure actual travel after clamping. A wall can stop movement without stopping aim.
    const distance=length(p.x-prevX,p.y-prevY);
    if(dt>0)p.runDistance=distance>0?p.runDistance+distance:0;
    p.steering=input.x!==0||input.y!==0;
    if(p.steering)p.facing=facingIndex(Math.atan2(input.y,input.x));
    p.hitCooldown=Math.max(0,p.hitCooldown-dt);this.awakenCooldown=Math.max(0,this.awakenCooldown-dt);
    if(this.passives.regen){
      this.regenTimer+=dt;
      if(this.regenTimer>=5){this.regenTimer-=5;this.heal(this.passives.regen)}
    }
    this.reinforce(dt);
    this.spin(dt);
    for(const id of Object.keys(this.spells) as SpellId[]){
      if(id==='orbit')continue;
      const timer=(this.spellTimers[id]??0)-dt;
      this.spellTimers[id]=timer<=0&&this.fire(id,this.spells[id]!)?this.cooldown(id):timer;
    }
    this.bullets=this.bullets.filter(b=>this.travel(b,dt));
    for(const e of this.enemies){
      if(e.hp<=0)continue;
      const dx=p.x-e.x,dy=p.y-e.y,d=Math.max(1,length(dx,dy));e.slow=Math.max(0,e.slow-dt);
      const isBoss=e.kind==='eclipse';
      const pursuit=isBoss?clamp((d-180)/320,0,1)*112:0;
      const slow=e.slow>0?(isBoss?.8:.52):1;
      const speed=(ENEMIES[e.kind].speed*this.stage.speed+pursuit)*slow*(1+this.stageTime/1200);
      if((e.kind!=='eclipse'||this.bossPulse>1)&&d>ENEMIES[e.kind].radius*.7){e.x+=dx/d*speed*dt;e.y+=dy/d*speed*dt}
      if(d<ENEMIES[e.kind].radius+16)this.hurt(ENEMIES[e.kind].damage);
    }
    const boss=this.boss;
    if(boss&&boss.hp>0)this.bossAttack(boss,dt);
    let obtained=0;
    for(const e of this.enemies)if(e.hp<=0){
      this.kills++;if(e.kind==='eclipse'){this.bossDefeated=true;this.fx=this.fx.filter(f=>f.kind!=='warn');this.notice(this.stage.bossName+' 격파!')}
      if(e.kind!=='eclipse'&&this.gems.length<250)this.gems.push({id:this.nextId++,x:e.x,y:e.y,value:ENEMIES[e.kind].xp});
      else obtained+=ENEMIES[e.kind].xp;
      this.pushFX(e.x,e.y,33,0x91e7f3,.28,'spark');
    }
    this.enemies=this.enemies.filter(e=>e.hp>0);
    this.gems=this.gems.filter(g=>{
      const dx=p.x-g.x,dy=p.y-g.y,d=length(dx,dy);
      if(d<30){obtained+=g.value;return false}
      if(d<115+(this.passives.magnet??0)*35&&d>0){g.x+=dx/d*430*dt;g.y+=dy/d*430*dt}
      return true;
    });
    if(obtained>0){
      this.sounds.push('collect');
      const hundredths=obtained*(100+8*(this.passives.wisdom??0))+this.xpFraction;
      this.xp+=Math.floor(hundredths/100);
      this.xpFraction=hundredths%100;
    }
    this.fx=this.fx.filter(f=>(f.life-=dt)>0);
    if(p.hp<=0){p.hp=0;this.phase='lost';return}
    if(this.bossDefeated||this.stageTime>=this.stage.duration){this.finishStage();return}
    if(this.time>=this.nextChoiceAt&&this.xp>=this.xpNeed)this.offer();
  }
}
