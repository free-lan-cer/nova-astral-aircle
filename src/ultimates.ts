import type { Enemy, Vec } from './sim.ts';

export const ULTIMATES={
  void:{name:'블랙홀',effect:'적을 모은 뒤 압축 피해',duration:5,cooldown:36,radius:365,interval:.4,damage:41,color:'#bf9aff'},
  meteor:{name:'메테오 스톰',effect:'보스 또는 블랙홀에 모인 적을 집중 폭격',duration:6,cooldown:46,radius:590,interval:.5,damage:109,color:'#ff9970'},
  sun:{name:'프로미넌스',effect:'몸을 감싸는 화염 폭풍 · 받는 피해 55% 감소',duration:7,cooldown:50,radius:225,interval:.35,damage:37,color:'#ffd374'},
  storm:{name:'연쇄 낙뢰',effect:'최대 10명에게 번지는 번개와 감전 기절',duration:4,cooldown:53,radius:510,interval:.4,damage:60,targets:10,color:'#94baff'},
  ice:{name:'겨울 왕관',effect:'넓은 범위의 적을 동결 · 해제 시 얼음 파편 폭발',duration:6,cooldown:58,radius:415,interval:.6,damage:22,color:'#74f4ff'},
  blade:{name:'천상의 검',effect:'조준 방향으로 적을 꿰뚫는 성검 세 자루 연사',duration:5,cooldown:63,radius:650,interval:.5,damage:95,color:'#fff1bd',speed:1360,width:24},
  dawn:{name:'여명의 파동',effect:'넓은 충격파가 적을 크게 밀어내고 둔화',duration:4,cooldown:71,radius:520,interval:.5,damage:90,knockback:72,color:'#ffbd9c'},
  harvest:{name:'별빛 수확',effect:'명중한 파동마다 최대 체력의 2.5% 회복 (최소 4)',duration:5,cooldown:79,radius:350,interval:.7,damage:86,healFraction:.025,color:'#a0ffc2'},
  bastion:{name:'백야의 성벽',effect:'받는 피해 68% 감소 · 주변 적과 보스 둔화',duration:7,cooldown:86,radius:285,interval:.4,damage:56,color:'#b4daff'},
  endstar:{name:'종언의 별',effect:'넓은 범위 공격 · 일반 적은 체력 절반 이하일 때 4배 피해',duration:5,cooldown:94,radius:650,interval:.5,damage:116,color:'#ffa1cf'}
} as const;
export type UltimateId=keyof typeof ULTIMATES;
export const ultimateIds=Object.keys(ULTIMATES) as UltimateId[];
export const starterIds=ultimateIds.slice(0,6);
export const ultimateArt=(id:UltimateId)=>({dawn:'seal',harvest:'void',bastion:'ice',endstar:'meteor'} as Partial<Record<UltimateId,string>>)[id]??id;
export const blastRadius=158;
export const METEOR_FLIGHT=.23;
export const ULTIMATE_BOSS_DAMAGE=.5;
const distance=(a:Vec,b:Vec)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=({x,y}:Vec)=>({x,y});

export class Ultimate {
  id:UltimateId;
  center:Vec;
  age=0;
  nextPulse=0;
  strikes:Vec[]=[];
  get strikeAge(){return this.age-this.nextPulse+this.spec.interval}
  get meteorLanded(){return this.id==='meteor'&&this.strikes.length>0&&this.strikeAge>=METEOR_FLIGHT}
  // The simulation launches each volley as three independent moving projectiles.
  volleyAngle?:number;
  damageBonus=0;
  constructor(id:UltimateId,player:Vec,target?:Enemy){
    this.id=id;
    this.center=point(id==='void'&&target&&distance(player,target)<245?target:player);
  }
  get spec(){return ULTIMATES[this.id]}
  advance(dt:number,player:Vec & {steering:boolean;facing:number;hp:number;maxHp:number},enemies:Enemy[],stage:number,focus?:Vec){
    const landed=this.meteorLanded;
    this.age+=dt;
    if(!landed&&this.meteorLanded){
      const impact=this.strikes[0];
      for(const e of enemies)if(distance(e,impact)<=blastRadius)e.hp-=this.power(stage,e.kind==='eclipse');
    }
    const {interval,duration,radius}=this.spec;
    const finished=this.age>=duration-1e-8;
    if(this.id!=='void')this.center=point(player);
    const pulse=!finished&&this.age>=this.nextPulse-1e-8;
    if(pulse){this.nextPulse+=interval;this.strikes=[]}
    this.volleyAngle=undefined;
    if(!pulse&&(this.id==='blade'||this.id==='storm'||this.id==='meteor'))return finished;
    const targets=enemies.filter(e=>e.hp>0&&distance(e,this.center)<=radius);
    if(this.id==='blade'){
      const target=!player.steering&&targets.length
        ?targets.find(e=>e.kind==='eclipse')??this.closest(player,targets):undefined;
      this.volleyAngle=target?Math.atan2(target.y-player.y,target.x-player.x):player.facing*Math.PI/4;
      return finished;
    }
    if(this.id==='meteor'||this.id==='storm'){
      if(!targets.length)return finished;
      // Select a boss first, then chain to the closest remaining target.
      let target=targets.find(e=>e.kind==='eclipse')??this.closest(player,targets);
      if(this.id==='meteor'){
        const gathered=focus&&distance(player,focus)<=radius&&targets.filter(e=>e.kind!=='eclipse'&&distance(e,focus)<=blastRadius).length>=3;
        const impact=gathered?focus:target;
        this.strikes.push(point(impact));
        // Keep the impact point fixed while the meteor descends.
      }else{
        while(targets.length&&this.strikes.length<ULTIMATES.storm.targets){
          this.strikes.push(point(target));
          target.hp-=this.power(stage,target.kind==='eclipse');
          if(target.kind==='eclipse')target.slow=Math.max(target.slow,.6);
          else target.stun=.48;
          targets.splice(targets.indexOf(target),1);
          if(targets.length)target=this.closest(target,targets);
        }
      }
      return finished;
    }
    if(this.id==='harvest'&&pulse&&targets.length)player.hp=Math.min(player.maxHp,player.hp+Math.max(4,Math.ceil(player.maxHp*ULTIMATES.harvest.healFraction)));
    for(const e of targets){
      const boss=e.kind==='eclipse';
      const power=this.power(stage,boss);
      if(this.id==='void'){
        if(!boss){
          const pull=1-Math.exp(-dt*3.8);
          e.x+=(this.center.x-e.x)*pull;
          e.y+=(this.center.y-e.y)*pull;
          e.stun=.15;
        }
      }else if(this.id==='ice'){
        if(boss)e.slow=Math.max(e.slow,.8);
        else e.stun=.18;
        if(finished)e.hp-=power*15;
      }
      if(pulse){
        let damage=power;
        if(this.id==='void'&&!boss){
          // Gather before the first burst; the third pulse releases the held damage.
          const pulseNumber=Math.round(this.nextPulse/interval);
          if(pulseNumber<=2)damage=0;
          else if(pulseNumber===3)damage*=3;
        }
        if(this.id==='endstar'&&e.hp<=e.maxHp*(boss?.25:.5))damage*=boss?3:4;
        e.hp-=damage;
        if(this.id==='dawn'&&!boss){
          const d=Math.max(1,distance(e,player));
          e.x+=(e.x-player.x)*ULTIMATES.dawn.knockback/d;e.y+=(e.y-player.y)*ULTIMATES.dawn.knockback/d;
          e.slow=Math.max(e.slow,.9);
        }
        if(this.id==='bastion')e.slow=Math.max(e.slow,boss?.55:1.1);
      }
    }
    return finished;
  }
  power(stage:number,boss=false){return this.spec.damage*(1+stage*.24)*(1+this.damageBonus)*(boss?ULTIMATE_BOSS_DAMAGE:1)}
  private closest(from:Vec,targets:Enemy[]){
    return targets.reduce((a,b)=>distance(from,b)<distance(from,a)?b:a);
  }
}
