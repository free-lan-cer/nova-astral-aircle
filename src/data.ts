export const W=1280, H=720; // viewport only
export interface Stage {
 name:string; map:string; width:number; height:number;
 duration:number; bossAt:number; wavesEnd:number;
 waves:readonly {at:number;interval:number;count:number;constructChance:number}[];
}
export const STAGES:readonly [Stage,...Stage[]]=[{
 name:'별의 성소',map:'maps/sanctuary.webp',width:2304,height:1536,
 duration:300,bossAt:245,wavesEnd:295,
 waves:[
  {at:0,interval:.78,count:1,constructChance:0},
  {at:35,interval:.55,count:1,constructChance:.14},
  {at:75,interval:.79,count:2,constructChance:.23},
  {at:135,interval:.58,count:2,constructChance:.32},
  {at:195,interval:.56,count:3,constructChance:.4},
  {at:245,interval:.58,count:2,constructChance:.38}
 ]
}];
export const GROWTH={first:20,increment:30,minGap:6};
export const CIRCLES=[
 {n:1,time:0,title:'점화',school:'마력 감응',description:'별빛과 원소를 다루는 기초.'},
 {n:2,time:60,title:'정련',school:'술식 구성',description:'화염·중력 등 복합 술식 개방.'},
 {n:3,time:150,title:'공명',school:'술식 융합',description:'숙련된 두 마법의 공명, 고유 각성 개방.'},
 {n:4,time:420,title:'영역',school:'공간 투사',description:'지속되는 마법 영역.'},
 {n:5,time:720,title:'해석',school:'개념 조율',description:'상태와 속성의 재구성.'},
 {n:6,time:1080,title:'성좌',school:'복합 영역',description:'독립적인 마법 궤도와 소환.'},
 {n:7,time:1500,title:'법칙',school:'현상 재정의',description:'시공과 중력 법칙의 국소 변형.'},
 {n:8,time:2100,title:'신역',school:'신성 투영',description:'별의 탄생과 차원 균열.'},
 {n:9,time:2700,title:'창세',school:'초월',description:'고유 세계의 규칙을 창조.'}
] as const;
export const SPELLS={
 star:{name:'별빛 화살',circle:1,element:'빛',description:'가까운 적을 따라가는 화살을 쏩니다. 4레벨부터 두 발씩 쏩니다.',color:0x80edfa,cooldown:.65,damage:22,max:5,range:490,speed:680,width:8},
 frost:{name:'고드름 부채',circle:1,element:'냉기',description:'고드름 다섯 개가 부채꼴로 날아가 적을 꿰뚫고 느리게 합니다.',color:0x96bfff,cooldown:2.25,damage:28,max:5,range:360,speed:510,width:10},
 orbit:{name:'달빛 낫',circle:1,element:'궤도',description:'두 자루의 낫이 리라 주위를 돌며 닿은 적을 벱니다.',color:0xffdb86,cooldown:.48,damage:20,max:5,range:78,width:28},
 flare:{name:'불꽃 꼬리별',circle:2,element:'화염',description:'불덩이가 곧게 날아가 처음 맞은 적 주변에서 터집니다.',color:0xff976f,cooldown:1.45,damage:48,max:5,range:690,speed:500,width:13,blast:105},
 gravity:{name:'별의 틈',circle:2,element:'공간',description:'앞쪽 바닥을 길게 갈라 적을 틈으로 끌어당기고 피해를 줍니다.',color:0xbca4ff,cooldown:2.9,damage:42,max:5,range:450,width:96},
 prism:{name:'무지개 광선',circle:3,element:'빛·냉기',description:'별빛 화살 3 + 고드름 부채 2. 세 갈래 빛줄기가 적을 꿰뚫고 느리게 합니다.',color:0xaef8dc,cooldown:.95,damage:45,max:3,range:640,width:15},
 sunwheel:{name:'불꽃 부메랑',circle:3,element:'화염·궤도',description:'불꽃 꼬리별 2 + 달빛 낫 2. 날아갈 때와 돌아올 때 한 번씩 적을 벱니다.',color:0xffc766,cooldown:1.4,damage:36,max:3,range:330,speed:720,width:34}
} as const;
export type SpellId=keyof typeof SPELLS;
export type UpgradeId=SpellId|'heal'|'vigor'|'haste';
export const ENEMIES={
 wisp:{name:'그림자 정령',hp:23,speed:76,radius:19,xp:4,damage:9},
 construct:{name:'수정 수호체',hp:68,speed:51,radius:25,xp:9,damage:15},
 eclipse:{name:'일식의 파수자',hp:1550,speed:40,radius:54,xp:50,damage:24}
} as const;
export type EnemyKind=keyof typeof ENEMIES;
export const ASSET_KEYS={
 lyra:'characters/lyra.png',wisp:'enemies/wisp.png',construct:'enemies/construct.png',eclipse:'enemies/eclipse.png',glow:'effects/glow.png',
 portrait:'portraits/lyra.webp'
} as const;
export const asset=(path:string)=>import.meta.env.BASE_URL+'assets/'+path;
