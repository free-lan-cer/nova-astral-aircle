import type { Enemy, Vec } from './sim.ts';

export const ULTIMATES={
  void:{name:'블랙홀',effect:'적을 한곳으로 끌어당겨 압축 피해',duration:5,cooldown:30,radius:365,interval:.4,damage:41,color:'#bf9aff'},
  meteor:{name:'메테오 스톰',effect:'보스를 우선 추적하는 연속 광역 폭격',duration:6,cooldown:42,radius:590,interval:.5,damage:109,color:'#ff9970'},
  sun:{name:'프로미넌스',effect:'몸을 감싸는 화염 폭풍 · 받는 피해 70% 감소',duration:7,cooldown:38,radius:225,interval:.35,damage:37,color:'#ffd374'},
  storm:{name:'연쇄 낙뢰',effect:'최대 8명에게 번지는 번개와 감전 기절',duration:4,cooldown:28,radius:480,interval:.4,damage:56,color:'#94baff'},
  ice:{name:'겨울 왕관',effect:'주변의 적을 동결 · 해제 시 얼음 파편 폭발',duration:6,cooldown:36,radius:390,interval:.6,damage:22,color:'#74f4ff'},
  blade:{name:'천상의 검',effect:'조준 방향으로 적을 꿰뚫는 성검 세 자루 연사',duration:5,cooldown:34,radius:620,interval:.5,damage:85,color:'#fff1bd',speed:1360,width:21},
  dawn:{name:"여명의 파동",effect:"연속 충격파로 일반 적을 밀어냅니다",duration:4,cooldown:32,radius:430,interval:.5,damage:77,color:"#ffbd9c"},
  harvest:{name:"별빛 수확",effect:"명중한 파동마다 체력 4 회복",duration:5,cooldown:40,radius:310,interval:.7,damage:74,color:"#a0ffc2"},
  bastion:{name:"백야의 성벽",effect:"받는 피해 82% 감소 · 근접 파동",duration:6,cooldown:45,radius:210,interval:.4,damage:47,color:"#b4daff"},
  endstar:{name:"종언의 별",effect:"남은 체력 35% 이하의 적에게 3배 피해",duration:4,cooldown:50,radius:480,interval:.5,damage:96,color:"#ffa1cf"}
} as const;
export type UltimateId=keyof typeof ULTIMATES;
export const ultimateIds=Object.keys(ULTIMATES) as UltimateId[];
export const starterIds=ultimateIds.slice(0,6);
export const ultimateArt=(id:UltimateId)=>({dawn:'seal',harvest:'void',bastion:'ice',endstar:'meteor'} as Partial<Record<UltimateId,string>>)[id]??id;
export const blastRadius=158;
const distance=(a:Vec,b:Vec)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=({x,y}:Vec)=>({x,y});

export class Ultimate {
  id:UltimateId;
  center:Vec;
  age=0;
  nextPulse=0;
  strikes:Vec[]=[];
  // The simulation launches each volley as three independent moving projectiles.
  volleyAngle?:number;
  damageBonus=0;
  constructor(id:UltimateId,player:Vec,target?:Enemy){
    this.id=id;
    this.center=point(id==='void'&&target&&distance(player,target)<245?target:player);
  }
  get spec(){return ULTIMATES[this.id]}
  advance(dt:number,player:Vec & {steering:boolean;facing:number;hp:number;maxHp:number},enemies:Enemy[],stage:number){
    this.age+=dt;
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
        this.strikes.push(point(target));
        for(const e of enemies)if(distance(e,target)<=blastRadius)e.hp-=this.power(stage,e.kind==='eclipse');
      }else{
        while(targets.length&&this.strikes.length<8){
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
    if(this.id==='harvest'&&pulse&&targets.length)player.hp=Math.min(player.maxHp,player.hp+4);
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
        e.hp-=this.id==='endstar'&&e.hp<=e.maxHp*.35?power*3:power;
        if(this.id==='dawn'&&!boss){
          const d=Math.max(1,distance(e,player));
          e.x+=(e.x-player.x)*32/d;e.y+=(e.y-player.y)*32/d;
        }
      }
    }
    return finished;
  }
  power(stage:number,boss=false){return this.spec.damage*(1+stage*.32)*(1+this.damageBonus)*(boss?.65:1)}
  private closest(from:Vec,targets:Enemy[]){
    return targets.reduce((a,b)=>distance(from,b)<distance(from,a)?b:a);
  }
}
