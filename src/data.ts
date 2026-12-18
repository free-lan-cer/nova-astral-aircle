export const W=1280, H=720; // viewport only
export interface Stage {
 name:string; map:string; width:number; height:number;
 duration:number; bossAt:number; wavesEnd:number;
 bossName:string; tint:number; health:number; speed:number; bossHp:number;
 pattern:'pulse'|'roots'|'line'|'cross'|'eclipse';
 waves:readonly {at:number;interval:number;count:number;constructChance:number}[];
}
export const STAGES:readonly [Stage,...Stage[]]=[{
 name:'별의 성소',map:'maps/sanctuary.webp',width:2304,height:1536,
 bossName:'일식의 파수자',tint:0xffffff,health:1,speed:1,bossHp:1550,pattern:'pulse',
 duration:300,bossAt:245,wavesEnd:295,
 waves:[
  {at:0,interval:.78,count:1,constructChance:0},
  {at:35,interval:.55,count:1,constructChance:.14},
  {at:75,interval:.79,count:2,constructChance:.23},
  {at:135,interval:.58,count:2,constructChance:.32},
  {at:195,interval:.56,count:3,constructChance:.4},
  {at:245,interval:.58,count:2,constructChance:.38}
 ]
},{
 name:'달빛 숲',map:'maps/grove.webp',width:2496,height:1664,
 bossName:'가시나무 수호자',tint:0xaaffc2,health:1.8,speed:1.08,bossHp:3400,pattern:'roots',
 duration:300,bossAt:245,wavesEnd:295,
 waves:[
  {at:0,interval:.64,count:2,constructChance:.14},
  {at:65,interval:.73,count:3,constructChance:.21},
  {at:145,interval:.62,count:3,constructChance:.3},
  {at:205,interval:.65,count:4,constructChance:.28},
  {at:245,interval:.74,count:3,constructChance:.2}
 ]
},{
 name:'얼어붙은 호수',map:'maps/glacier.webp',width:2688,height:1792,
 bossName:'빙하의 눈',tint:0x9de2ff,health:2.4,speed:1.1,bossHp:5100,pattern:'line',
 duration:300,bossAt:245,wavesEnd:295,
 waves:[
  {at:0,interval:.78,count:3,constructChance:.4},
  {at:80,interval:.65,count:3,constructChance:.52},
  {at:155,interval:.74,count:4,constructChance:.42},
  {at:210,interval:.67,count:4,constructChance:.51},
  {at:245,interval:.78,count:3,constructChance:.36}
 ]
},{
 name:'잿불 유적',map:'maps/embers.webp',width:2688,height:1792,
 bossName:'잿불 사냥꾼',tint:0xffaf89,health:3.1,speed:1.19,bossHp:6900,pattern:'cross',
 duration:300,bossAt:245,wavesEnd:295,
 waves:[
  {at:0,interval:.64,count:3,constructChance:.26},
  {at:60,interval:.72,count:4,constructChance:.36},
  {at:125,interval:.95,count:6,constructChance:.28},
  {at:205,interval:.72,count:5,constructChance:.41},
  {at:245,interval:.78,count:4,constructChance:.32}
 ]
},{
 name:'일식의 신전',map:'maps/eclipse.webp',width:2880,height:1920,
 bossName:'검은 태양',tint:0xffbaff,health:3.8,speed:1.22,bossHp:9400,pattern:'eclipse',
 duration:300,bossAt:235,wavesEnd:295,
 waves:[
  {at:0,interval:.75,count:4,constructChance:.36},
  {at:60,interval:.8,count:5,constructChance:.47},
  {at:125,interval:.86,count:6,constructChance:.4},
  {at:190,interval:.78,count:6,constructChance:.48},
  {at:235,interval:.81,count:4,constructChance:.38}
 ]
}];
export const GROWTH={first:20,increment:30,minGap:6,awakenLevel:8};
export const MAX_SPELLS=5;
export const SPELLS={
 star:{name:'별빛 화살',unlockedAt:1,evolution:{name:'유성우',description:'네 발의 화살이 여러 적을 따라갑니다.'},element:'빛',description:'가까운 적을 따라가는 화살을 쏩니다. 4레벨부터 두 발씩 쏩니다.',color:0x80edfa,cooldown:.65,damage:22,max:5,range:490,speed:680,width:8},
 frost:{name:'고드름 부채',unlockedAt:1,evolution:{name:'눈보라',description:'고드름 아홉 개가 넓게 퍼지고 3초간 둔화합니다.'},element:'냉기',description:'고드름 다섯 개가 부채꼴로 날아가 적을 꿰뚫고 느리게 합니다.',color:0x96bfff,cooldown:2.25,damage:28,max:5,range:360,speed:510,width:10},
 orbit:{name:'달빛 낫',unlockedAt:1,evolution:{name:'초승달 춤',description:'네 자루의 낫이 더 빠르게 돕니다.'},element:'궤도',description:'두 자루의 낫이 리라 주위를 돌며 닿은 적을 벱니다.',color:0xffdb86,cooldown:.48,damage:20,max:5,range:78,width:28},
 flare:{name:'불꽃 꼬리별',unlockedAt:4,evolution:{name:'혜성 폭발',description:'폭발 반경이 160으로 늘고 주변에도 온전한 피해를 줍니다.'},element:'화염',description:'불덩이가 곧게 날아가 처음 맞은 적 주변에서 터집니다.',color:0xff976f,cooldown:1.45,damage:48,max:5,range:690,speed:500,width:13,blast:105},
 gravity:{name:'별의 틈',unlockedAt:4,evolution:{name:'갈라진 별',description:'세 방향에 균열을 열어 적을 끌어모읍니다.'},element:'공간',description:'앞쪽 바닥을 길게 갈라 적을 틈으로 끌어당기고 피해를 줍니다.',color:0xbca4ff,cooldown:2.9,damage:42,max:5,range:450,width:96},
 prism:{name:'무지개 광선',unlockedAt:7,evolution:{name:'오로라',description:'다섯 갈래 빛줄기로 적을 꿰뚫습니다.'},element:'빛·냉기',description:'세 갈래 빛줄기가 적을 꿰뚫고 느리게 합니다.',color:0xaef8dc,cooldown:.95,damage:45,max:5,range:640,width:15},
 sunwheel:{name:'불꽃 부메랑',unlockedAt:7,evolution:{name:'쌍둥이 불꽃',description:'엇갈려 날아가는 두 부메랑이 각각 왕복합니다.'},element:'화염·궤도',description:'날아갈 때와 돌아올 때 한 번씩 적을 벱니다.',color:0xffc766,cooldown:1.4,damage:36,max:5,range:330,speed:720,width:34}
} as const;
export type SpellId=keyof typeof SPELLS;
export const PASSIVES={
 vigor:{name:'별빛 갑옷',description:'최대 체력과 현재 체력이 20 늘어납니다.',max:5,icon:'vigor'},
 haste:{name:'바람걸음',description:'이동 속도가 22 늘어납니다.',max:5,icon:'haste'},
 power:{name:'별의 힘',description:'모든 공격 마법의 피해가 10% 늘어납니다.',max:5,icon:'power'},
 focus:{name:'빠른 주문',description:'공격 마법의 재사용 대기 시간이 6% 줄어듭니다.',max:5,icon:'focus'},
 magnet:{name:'별빛 자석',description:'결정을 끌어당기는 거리가 35 늘어납니다.',max:5,icon:'magnet'},
 armor:{name:'달의 방패',description:'받는 피해가 1 줄어듭니다.',max:5,icon:'armor'},
 regen:{name:'새싹',description:'전투 중 5초마다 체력을 1 회복합니다.',max:5,icon:'regen'},
 wisdom:{name:'별 읽기',description:'결정에서 얻는 경험치가 8% 늘어납니다.',max:5,icon:'wisdom'}
} as const;
export type PassiveId=keyof typeof PASSIVES;
export type UpgradeId=SpellId|PassiveId|'heal'|`evolve:${SpellId}`;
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
