
import type { Vec } from './sim.ts';

export const ITEMS={
  potion:{name:'회복약',effect:'최대 체력의 30% 회복',color:0xff6279,seconds:0},
  nova:{name:'황금 결정',effect:'경험치 8부터 스테이지에 따라 증가',color:0xffda59,seconds:0},
  vacuum:{name:'강력 자석',effect:'전장 전체 경험치 흡수',color:0xff8392,seconds:8},
  ward:{name:'별의 방패',effect:'모든 피해 차단',color:0x6abaff,seconds:6},
  boots:{name:'날개 신발',effect:'이동 속도 +35%',color:0x6dffd3,seconds:12},
  fury:{name:'불꽃 장갑',effect:'기본 공격과 마법 피해 +50%',color:0xff8747,seconds:12},
  bomb:{name:'별폭탄',effect:'주변 적에게 폭발 피해',color:0xffb346,seconds:0}
} as const;
export type ItemKind=keyof typeof ITEMS;
export const itemKinds=Object.keys(ITEMS) as ItemKind[];
export type Pickup=Vec & {kind:ItemKind};
export type Buff='vacuum'|'ward'|'boots'|'fury';
export const bombRadius=340;

// Item placement is independent of the spawn and level-up random sequence.
export class Field {
  items:Pickup[]=[];
  buffs:Record<Buff,number>={vacuum:0,ward:0,boots:0,fury:0};
  drop(pos:Vec,random:()=>number,stageIndex=0,pressure=1){
    if(random()>=.01/(1+Math.max(0,stageIndex)*.14)/Math.max(1,pressure)||this.items.length>=18)return;
    this.items.push({x:pos.x,y:pos.y,kind:itemKinds[Math.floor(random()*itemKinds.length)]});
  }
  tick(dt:number){
    for(const key of Object.keys(this.buffs) as Buff[])this.buffs[key]=Math.max(0,this.buffs[key]-dt);
  }
}
