import { CIRCLES,STAGES,GROWTH,ENEMIES,SPELLS,W,H,type Stage,type EnemyKind,type SpellId,type UpgradeId } from './data.ts';
export interface Vec {x:number;y:number}
export interface Enemy extends Vec {id:number;kind:EnemyKind;hp:number;maxHp:number;slow:number;bladeDelay:number}
type Shot='star'|'frost'|'flare'|'sunwheel';
export interface Projectile extends Vec {
  spell:Shot;vx:number;vy:number;remaining:number;damage:number;target:number;
  returning:boolean;hit:Set<number>;
}
export interface Gem extends Vec {id:number;value:number}
export interface FX extends Vec {
  r:number;color:number;life:number;maxLife:number;
  kind:'ring'|'burst'|'warn'|'beam'|'rift'|'spark';angle:number;width:number;
}
export type Phase='playing'|'upgrade'|'paused'|'won'|'lost';
const length=Math.hypot;
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const sq=(x:number,y:number)=>x*x+y*y;

// Project the enemy centre onto a finite sweep, including the two end caps.
function sweep(from:Vec,to:Vec,e:Enemy,width:number){
  const dx=to.x-from.x,dy=to.y-from.y;
  const t=clamp(((e.x-from.x)*dx+(e.y-from.y)*dy)/(sq(dx,dy)||1),0,1);
  return sq(from.x+dx*t-e.x,from.y+dy*t-e.y)<=(width+ENEMIES[e.kind].radius)**2;
}
export class GameModel {
  player={x:0,y:0,hp:100,maxHp:100,speed:245,hitCooldown:0,facing:1};
  readonly stages:readonly [Stage,...Stage[]];
  stageIndex=0; stageTime=0;
  time=0; level=1; xp=0; circle=1; kills=0; phase:Phase='playing';
  spells:Partial<Record<SpellId,number>>={star:1};
  enemies:Enemy[]=[]; bullets:Projectile[]=[]; gems:Gem[]=[]; fx:FX[]=[];
  options:UpgradeId[]=[]; notices:string[]=[]; sounds:string[]=[];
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
  private centerPlayer(){
    this.player.x=this.stage.width/2;
    this.player.y=this.stage.height/2;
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
    this.enemies=[];this.bullets=[];this.gems=[];this.fx=[];
    this.bossSpawned=this.bossDefeated=false;
    this.bossPulse=4;this.spawnTimer=.2;
    this.notice(this.stage.name);
  }
  random(){this.rngState=(Math.imul(this.rngState,1664525)+1013904223)>>>0;return this.rngState/4294967296}
  get xpNeed(){return GROWTH.first+(this.level-1)*GROWTH.increment}
  get boss(){return this.enemies.find(e=>e.kind==='eclipse')}
  get awakened(){return this.circle>=3}
  notice(s:string){this.notices.push(s);if(this.notices.length>5)this.notices.shift()}
  pushFX(x:number,y:number,r:number,color:number,life=.34,kind:FX['kind']='ring',angle=0,width=0){
    if(this.fx.length<90)this.fx.push({x,y,r,color,life,maxLife:life,kind,angle,width});
  }
  spawn(kind:EnemyKind, pos?:Vec){
    if(this.enemies.length>=190){
      if(kind!=='eclipse'||this.boss)return;
      this.enemies.pop();
    }
    const p=pos??this.spawnPoint(),base=ENEMIES[kind];
    const hp=kind==='eclipse'?base.hp:Math.round(base.hp*(1+this.stageTime/380));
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
      this.notice('일식의 파수자가 나타났다!');this.sounds.push('boss');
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
  eligible(id:SpellId){
    if(SPELLS[id].circle>this.circle||(this.spells[id]??0)>=SPELLS[id].max)return false;
    if(id==='prism'&&((this.spells.star??0)<3||(this.spells.frost??0)<2))return false;
    if(id==='sunwheel'&&((this.spells.flare??0)<2||(this.spells.orbit??0)<2))return false;
    return true;
  }
  private offer(){
    const candidates=(Object.keys(SPELLS) as SpellId[]).filter(id=>this.eligible(id));
    const result:UpgradeId[]=[];
    // Prefer a newly opened fusion when eligible; otherwise sample without replacement.
    const fusion=candidates.find(x=>(x==='prism'||x==='sunwheel')&&!this.spells[x]);
    if(fusion&&!(this.spells[fusion]??0)){result.push(fusion);candidates.splice(candidates.indexOf(fusion),1)}
    while(result.length<2&&candidates.length){result.push(candidates.splice(Math.floor(this.random()*candidates.length),1)[0])}
    const support:UpgradeId[]=this.player.hp<this.player.maxHp*.78?['heal','vigor','haste']:['vigor','haste','heal'];
    for(const id of support){if(result.length>=3)break;result.push(id)}
    this.options=result;this.phase='upgrade';this.sounds.push('level')
  }
  grantXP(n:number){if(this.phase==='won'||this.phase==='lost')return;this.xp+=n;if(this.phase==='playing'&&this.time>=this.nextChoiceAt&&this.xp>=this.xpNeed)this.offer()}
  choose(id:UpgradeId){
    if(this.phase!=='upgrade'||!this.options.includes(id))return false;
    if(id in SPELLS&&!this.eligible(id as SpellId))return false;
    this.xp-=this.xpNeed;this.level++;
    if(id==='heal')this.player.hp=Math.min(this.player.maxHp,this.player.hp+40);
    else if(id==='vigor'){this.player.maxHp+=20;this.player.hp+=20}
    else if(id==='haste')this.player.speed=Math.min(390,this.player.speed+22);
    else this.spells[id]=(this.spells[id]??0)+1;
    this.options=[];this.phase='playing';
    this.nextChoiceAt=this.time+GROWTH.minGap;
    return true;
  }
  togglePause(){if(this.phase==='playing')this.phase='paused';else if(this.phase==='paused')this.phase='playing'}
  awaken(){
    if(this.phase!=='playing'||!this.awakened||this.awakenCooldown>0)return false;
    this.awakenCooldown=32;
    this.player.hp=Math.min(this.player.maxHp,this.player.hp+15);
    this.pushFX(this.player.x,this.player.y,315,0xfbe8aa,.8,'burst');
    this.pushFX(this.player.x,this.player.y,240,0x79e8ef,.65,'ring');
    for(const e of this.enemies)if(sq(e.x-this.player.x,e.y-this.player.y)<315**2)e.hp-=110;
    this.sounds.push('level');return true;
  }
  get blades(){
    if(!this.spells.orbit)return [];
    const p=this.player,r=SPELLS.orbit.range;
    return [this.time*5,this.time*5+Math.PI].map(angle=>({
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
        e.hp-=SPELLS.orbit.damage*(1+(level-1)*.52);
        e.bladeDelay=SPELLS.orbit.cooldown;
        this.pushFX(e.x,e.y,24,SPELLS.orbit.color,.16,'spark');
      }
    }
  }
  private fire(id:Exclude<SpellId,'orbit'>,level:number){
    const spell=SPELLS[id],p=this.player,damage=spell.damage*(1+(level-1)*.52);
    const target=this.nearest(p.x,p.y);
    if(!target||sq(target.x-p.x,target.y-p.y)>(spell.range+ENEMIES[target.kind].radius)**2)return false;
    const aim=Math.atan2(target.y-p.y,target.x-p.x);
    if(id==='prism'||id==='gravity'){
      const hit=new Set<number>();
      for(const offset of id==='prism'?[-.31,0,.31]:[0]){
        const angle=aim+offset,dx=Math.cos(angle),dy=Math.sin(angle);
        const end={x:p.x+dx*spell.range,y:p.y+dy*spell.range};
        this.pushFX(p.x,p.y,spell.range,spell.color,id==='prism'?.24:.46,id==='prism'?'beam':'rift',angle,spell.width);
        for(const e of this.enemies){
          if(e.hp<=0||hit.has(e.id)||!sweep(p,end,e,spell.width))continue;
          hit.add(e.id);e.hp-=damage;
          if(id==='prism')e.slow=Math.max(e.slow,2.2);
          else if(e.kind!=='eclipse'){
            const along=clamp((e.x-p.x)*dx+(e.y-p.y)*dy,0,spell.range);
            e.x+=(p.x+dx*along-e.x)*.8;e.y+=(p.y+dy*along-e.y)*.8;
          }
        }
      }
    }else{
      const count=id==='frost'?5:id==='star'&&level>=4?2:1;
      const volleyHits=new Set<number>();
      for(let i=0;i<count&&this.bullets.length<150;i++){
        const e=id==='star'&&i===1?this.nearest(p.x,p.y,[target.id])??target:target;
        const angle=Math.atan2(e.y-p.y,e.x-p.x)+(id==='frost'?(i-2)*.28:0);
        const speed=SPELLS[id].speed;
        this.bullets.push({spell:id,x:p.x,y:p.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
          remaining:spell.range,damage,target:e.id,returning:false,hit:id==='frost'?volleyHits:new Set()});
      }
    }
    if(this.sounds.length<3)this.sounds.push('cast');
    return true;
  }
  private travel(b:Projectile,dt:number){
    const spec=SPELLS[b.spell];
    const target=b.returning?this.player:b.spell==='star'?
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
      if(b.spell==='frost')e.slow=Math.max(e.slow,1.8);
      this.pushFX(e.x,e.y,20,spec.color,.14,'spark');
    }
    if(first){
      first.hp-=b.damage;
      this.pushFX(first.x,first.y,28,spec.color,.18,'spark');
      if(b.spell==='flare'){
        const r=SPELLS.flare.blast;
        this.pushFX(first.x,first.y,r,spec.color,.32,'burst');
        for(const e of this.enemies)if(e!==first&&sq(e.x-first.x,e.y-first.y)<=r*r)e.hp-=b.damage*.7;
      }
      return false;
    }
    if(b.remaining<=0&&b.spell==='sunwheel'&&!b.returning){
      b.returning=true;b.hit.clear();return true;
    }
    return b.remaining>0;
  }
  step(dt:number,input:Vec){
    if(this.phase!=='playing')return;
    dt=clamp(dt,0,.06);this.time+=dt;this.stageTime+=dt;
    const p=this.player;
    const norm=Math.max(1,length(input.x,input.y));
    p.x=clamp(p.x+input.x/norm*p.speed*dt,35,this.stage.width-35);p.y=clamp(p.y+input.y/norm*p.speed*dt,35,this.stage.height-35);
    if(input.x!==0)p.facing=input.x<0?-1:1;
    p.hitCooldown=Math.max(0,p.hitCooldown-dt);this.awakenCooldown=Math.max(0,this.awakenCooldown-dt);
    const next=Math.min(3,CIRCLES.filter(c=>c.time<=this.time).length);
    if(next>this.circle){this.circle=next;this.notice(next+'서클 개방 · '+CIRCLES[next-1].title);this.pushFX(p.x,p.y,190,0xffdfa0,.9,'burst');this.sounds.push('level')}
    this.reinforce(dt);
    this.spin(dt);
    for(const id of Object.keys(this.spells) as SpellId[]){
      if(id==='orbit')continue;
      const timer=(this.spellTimers[id]??0)-dt;
      this.spellTimers[id]=timer<=0&&this.fire(id,this.spells[id]!)?SPELLS[id].cooldown:timer;
    }
    this.bullets=this.bullets.filter(b=>this.travel(b,dt));
    for(const e of this.enemies){
      if(e.hp<=0)continue;
      const dx=p.x-e.x,dy=p.y-e.y,d=Math.max(1,length(dx,dy));e.slow=Math.max(0,e.slow-dt);
      const speed=ENEMIES[e.kind].speed*(e.slow>0?.52:1)*(1+this.stageTime/1200);
      if((e.kind!=='eclipse'||this.bossPulse>1)&&d>ENEMIES[e.kind].radius*.7){e.x+=dx/d*speed*dt;e.y+=dy/d*speed*dt}
      if(d<ENEMIES[e.kind].radius+16&&p.hitCooldown===0){p.hp-=ENEMIES[e.kind].damage;p.hitCooldown=.78;this.sounds.push('hit')}
    }
    const boss=this.boss;
    if(boss&&boss.hp>0){
      this.bossPulse-=dt;
      if(this.bossPulse<=1&&this.bossPulse+dt>1)this.pushFX(boss.x,boss.y,155,0xff718d,1,'warn');
      if(this.bossPulse<=0){this.bossPulse=5.5;this.pushFX(boss.x,boss.y,155,0xff718d,.4,'burst');if(sq(p.x-boss.x,p.y-boss.y)<155**2&&p.hitCooldown===0){p.hp-=22;p.hitCooldown=.75}}
    }
    for(const e of this.enemies)if(e.hp<=0){
      this.kills++;if(e.kind==='eclipse'){this.bossDefeated=true;this.fx=this.fx.filter(f=>f.kind!=='warn');this.notice('일식의 파수자 격파!')}
      if(this.gems.length<250)this.gems.push({id:this.nextId++,x:e.x,y:e.y,value:ENEMIES[e.kind].xp});
      else this.xp+=ENEMIES[e.kind].xp;
      this.pushFX(e.x,e.y,33,0x91e7f3,.28,'spark');
    }
    this.enemies=this.enemies.filter(e=>e.hp>0);
    let obtained=0;
    this.gems=this.gems.filter(g=>{
      const dx=p.x-g.x,dy=p.y-g.y,d=length(dx,dy);
      if(d<30){obtained+=g.value;return false}
      if(d<115&&d>0){g.x+=dx/d*430*dt;g.y+=dy/d*430*dt}
      return true;
    });
    if(obtained>0){this.sounds.push('collect');this.xp+=obtained}
    this.fx=this.fx.filter(f=>(f.life-=dt)>0);
    if(p.hp<=0){p.hp=0;this.phase='lost';return}
    if(this.stageTime>=this.stage.duration){this.finishStage();return}
    if(this.time>=this.nextChoiceAt&&this.xp>=this.xpNeed)this.offer();
  }
}
