import { CIRCLES,DURATION,ENEMIES,SPELLS,W,H,type EnemyKind,type SpellId,type UpgradeId } from './data.ts';
export interface Vec {x:number;y:number}
export interface Enemy extends Vec {id:number;kind:EnemyKind;hp:number;maxHp:number;slow:number}
export interface Projectile extends Vec {id:number;spell:SpellId;vx:number;vy:number;life:number;damage:number;target:number}
export interface Gem extends Vec {id:number;value:number}
export interface FX extends Vec {id:number;r:number;color:number;life:number;maxLife:number;kind:'ring'|'burst'|'warn'}
export type Phase='playing'|'upgrade'|'paused'|'won'|'lost';
const length=(x:number,y:number)=>Math.hypot(x,y);
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const sq=(x:number,y:number)=>x*x+y*y;
export class GameModel {
  player={x:W/2,y:H/2,hp:100,maxHp:100,speed:245,hitCooldown:0,facing:1};
  time=0; level=1; xp=0; circle=1; kills=0; phase:Phase='playing';
  spells:Partial<Record<SpellId,number>>={star:1};
  enemies:Enemy[]=[]; bullets:Projectile[]=[]; gems:Gem[]=[]; fx:FX[]=[];
  options:UpgradeId[]=[]; notices:string[]=[]; sounds:string[]=[];
  bossSpawned=false; bossDefeated=false; awakenCooldown=0; bossPulse=4;
  spawnTimer=.2; private nextId=1; private rngState:number;
  private spellTimers:Partial<Record<SpellId,number>>={};
  constructor(seed=73189){this.rngState=seed>>>0}
  random(){this.rngState=(Math.imul(this.rngState,1664525)+1013904223)>>>0;return this.rngState/4294967296}
  get xpNeed(){return 10+(this.level-1)*8}
  get boss(){return this.enemies.find(e=>e.kind==='eclipse')}
  get awakened(){return this.circle>=3}
  notice(s:string){this.notices.push(s);if(this.notices.length>5)this.notices.shift()}
  pushFX(x:number,y:number,r:number,color:number,life=.34,kind:FX['kind']='ring'){if(this.fx.length<90)this.fx.push({id:this.nextId++,x,y,r,color,life,maxLife:life,kind})}
  spawn(kind:EnemyKind, pos?:Vec){
    if(this.enemies.length>=190&&kind!=='eclipse')return;
    const p=pos??this.spawnPoint(),base=ENEMIES[kind];
    const hp=kind==='eclipse'?base.hp:Math.round(base.hp*(1+this.time/380));
    this.enemies.push({id:this.nextId++,kind,x:p.x,y:p.y,hp,maxHp:hp,slow:0});
  }
  private spawnPoint():Vec{
    const side=Math.floor(this.random()*4),v=this.random();
    if(side===0)return {x:18,y:25+v*(H-50)};
    if(side===1)return {x:W-18,y:25+v*(H-50)};
    if(side===2)return {x:25+v*(W-50),y:18};
    return {x:25+v*(W-50),y:H-18};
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
    const fusion=candidates.find(x=>x==='prism'||x==='sunwheel');
    if(fusion&&!(this.spells[fusion]??0)){result.push(fusion);candidates.splice(candidates.indexOf(fusion),1)}
    while(result.length<2&&candidates.length){result.push(candidates.splice(Math.floor(this.random()*candidates.length),1)[0])}
    const support:UpgradeId[]=this.player.hp<this.player.maxHp*.78?['heal','vigor','haste']:['vigor','haste','heal'];
    for(const id of support){if(result.length>=3)break;result.push(id)}
    this.options=result;this.phase='upgrade';this.sounds.push('level')
  }
  grantXP(n:number){if(this.phase==='won'||this.phase==='lost')return;this.xp+=n;if(this.phase==='playing'&&this.xp>=this.xpNeed)this.offer()}
  choose(id:UpgradeId){
    if(this.phase!=='upgrade'||!this.options.includes(id))return false;
    if(id in SPELLS&&!this.eligible(id as SpellId))return false;
    this.xp-=this.xpNeed;this.level++;
    if(id==='heal')this.player.hp=Math.min(this.player.maxHp,this.player.hp+40);
    else if(id==='vigor'){this.player.maxHp+=20;this.player.hp+=20}
    else if(id==='haste')this.player.speed=Math.min(390,this.player.speed+22);
    else this.spells[id]=(this.spells[id]??0)+1;
    this.options=[];this.phase='playing';
    if(this.xp>=this.xpNeed)this.offer();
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
  private fire(id:SpellId,level:number){
    if(!this.enemies.length)return;
    const spell=SPELLS[id],p=this.player,damage=spell.damage*(1+(level-1)*.52);
    if(id==='star'||id==='flare'||id==='prism'){
      const count=id==='prism'?3: id==='star'&&level>=4?2:1;
      const targets:number[]=[];
      for(let i=0;i<count&&this.bullets.length<150;i++){
        const e=this.nearest(p.x,p.y,targets)??this.nearest(p.x,p.y);if(!e)break;targets.push(e.id);
        const dir=Math.atan2(e.y-p.y,e.x-p.x),speed=id==='flare'?430:620;
        this.bullets.push({id:this.nextId++,spell:id,x:p.x,y:p.y-8,vx:Math.cos(dir)*speed,vy:Math.sin(dir)*speed,life:2.6,damage,target:e.id})
      }
    }else{
      const radius=id==='frost'?125+level*14:id==='orbit'?96+level*11:id==='gravity'?160+level*13:170+level*10;
      const center=id==='gravity'?(this.nearest(p.x,p.y)??p):p;
      this.pushFX(center.x,center.y,radius,spell.color,id==='gravity'?.65:.4);
      for(const e of this.enemies){
        const dx=center.x-e.x,dy=center.y-e.y,d=length(dx,dy);
        if(d<radius+ENEMIES[e.kind].radius){e.hp-=damage;
          if(id==='frost')e.slow=Math.max(e.slow,1.8);
          if(id==='gravity'&&e.kind!=='eclipse'&&d>1){e.x+=dx/d*40;e.y+=dy/d*40}
        }
      }
    }
    if(this.sounds.length<3)this.sounds.push('cast');
  }
  step(dt:number,input:Vec){
    if(this.phase!=='playing')return;
    dt=clamp(dt,0,.06);this.time+=dt;
    const p=this.player;
    const norm=Math.max(1,length(input.x,input.y));
    p.x=clamp(p.x+input.x/norm*p.speed*dt,35,W-35);p.y=clamp(p.y+input.y/norm*p.speed*dt,35,H-35);
    if(input.x!==0)p.facing=input.x<0?-1:1;
    p.hitCooldown=Math.max(0,p.hitCooldown-dt);this.awakenCooldown=Math.max(0,this.awakenCooldown-dt);
    const next=Math.min(3,CIRCLES.filter(c=>c.time<=this.time).length);
    if(next>this.circle){this.circle=next;this.notice(next+'서클 개방 · '+CIRCLES[next-1].title);this.pushFX(p.x,p.y,190,0xffdfa0,.9,'burst');this.sounds.push('level')}
    if(this.time>=245&&!this.bossSpawned){this.bossSpawned=true;this.spawn('eclipse');this.notice('일식의 파수자가 나타났다!');this.sounds.push('boss')}
    this.spawnTimer-=dt;
    if(this.spawnTimer<=0&&this.time<280){
      this.spawnTimer=Math.max(.35,1.0-this.time/450);
      this.spawn(this.time>30&&this.random()<Math.min(.55,this.time/450)?'construct':'wisp');
      if(this.time>90&&this.random()<.5)this.spawn('wisp');
    }
    for(const id of Object.keys(this.spells) as SpellId[]){
      this.spellTimers[id]=(this.spellTimers[id]??0)-dt;
      if(this.spellTimers[id]!<=0){this.fire(id,this.spells[id]!);this.spellTimers[id]=SPELLS[id].cooldown}
    }
    for(const b of this.bullets){
      const target=this.enemies.find(e=>e.id===b.target&&e.hp>0)??this.nearest(b.x,b.y);
      if(target&&b.spell!=='flare'){const d=Math.max(1,length(target.x-b.x,target.y-b.y));const speed=620;b.vx=(target.x-b.x)/d*speed;b.vy=(target.y-b.y)/d*speed}
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
      for(const e of this.enemies){if(e.hp>0&&sq(e.x-b.x,e.y-b.y)<(ENEMIES[e.kind].radius+10)**2){
        e.hp-=b.damage;b.life=0;this.pushFX(e.x,e.y,25,SPELLS[b.spell].color,.13,'burst');
        if(b.spell==='flare'){this.pushFX(e.x,e.y,78,SPELLS.flare.color,.35,'burst');for(const other of this.enemies)if(other.id!==e.id&&sq(other.x-e.x,other.y-e.y)<78**2)other.hp-=b.damage*.7}
        if(b.spell==='prism')e.slow=2.2;
        break
      }}
    }
    this.bullets=this.bullets.filter(b=>b.life>0&&b.x>-80&&b.x<W+80&&b.y>-80&&b.y<H+80);
    for(const e of this.enemies){
      if(e.hp<=0)continue;
      const dx=p.x-e.x,dy=p.y-e.y,d=Math.max(1,length(dx,dy));e.slow=Math.max(0,e.slow-dt);
      const speed=ENEMIES[e.kind].speed*(e.slow>0?.52:1)*(1+this.time/1200);
      if(d>ENEMIES[e.kind].radius*.7){e.x+=dx/d*speed*dt;e.y+=dy/d*speed*dt}
      if(d<ENEMIES[e.kind].radius+16&&p.hitCooldown===0){p.hp-=ENEMIES[e.kind].damage;p.hitCooldown=.78;this.sounds.push('hit')}
    }
    const boss=this.boss;
    if(boss&&boss.hp>0){
      this.bossPulse-=dt;
      if(this.bossPulse<=1&&this.bossPulse+dt>1)this.pushFX(boss.x,boss.y,155,0xff718d,1,'warn');
      if(this.bossPulse<=0){this.bossPulse=5.5;this.pushFX(boss.x,boss.y,155,0xff718d,.4,'burst');if(sq(p.x-boss.x,p.y-boss.y)<155**2&&p.hitCooldown===0){p.hp-=22;p.hitCooldown=.75}}
    }
    for(const e of this.enemies)if(e.hp<=0){
      this.kills++;if(e.kind==='eclipse'){this.bossDefeated=true;this.notice('일식의 파수자 격파!')}
      if(this.gems.length<250)this.gems.push({id:this.nextId++,x:e.x,y:e.y,value:ENEMIES[e.kind].xp});
      else this.xp+=ENEMIES[e.kind].xp;
      this.pushFX(e.x,e.y,33,0x91e7f3,.28,'burst');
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
    if(this.time>=DURATION){this.phase=this.bossDefeated?'won':'lost';return}
    if(this.xp>=this.xpNeed)this.offer();
  }
}
