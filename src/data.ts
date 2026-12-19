export const W=1280, H=720; // viewport only
export interface Stage {
 name:string; map:string; width:number; height:number;
 duration:number; bossAt:number; wavesEnd:number;
 bossName:string; tint:number; health:number; speed:number; bossHp:number;
 pattern:'pulse'|'roots'|'line'|'cross'|'eclipse'|'tide'|'clock'|'thorns'|'storm'|'nova';
 waves:readonly {at:number;interval:number;count:number;constructChance:number}[];
}
export const STAGE_SECONDS=240;
export const WAVE_RATE=1.6;
// Intervals are baseline seconds per group. Apply the campaign multiplier once.
function stage(spec:Omit<Stage,'duration'|'wavesEnd'|'bossAt'>):Stage{
 return {...spec,duration:STAGE_SECONDS,wavesEnd:STAGE_SECONDS-5,
  bossAt:spec.waves[spec.waves.length-1].at,
  waves:spec.waves.map(w=>({...w,interval:w.interval/WAVE_RATE}))};
}
export const STAGES:readonly [Stage,...Stage[]]=[stage({
 name:'별의 성소',map:'maps/sanctuary.webp',width:2304,height:1536,
 bossName:'일식의 파수자',tint:0xffffff,health:1,speed:1,bossHp:3150,pattern:'pulse',
 waves:[
  {at:0,interval:.78,count:1,constructChance:0},
  {at:28,interval:.55,count:1,constructChance:.14},
  {at:60,interval:.79,count:2,constructChance:.23},
  {at:108,interval:.58,count:2,constructChance:.32},
  {at:156,interval:.56,count:3,constructChance:.4},
  {at:196,interval:.58,count:2,constructChance:.38}
 ]
}),stage({
 name:'달빛 숲',map:'maps/grove.webp',width:2496,height:1664,
 bossName:'가시나무 수호자',tint:0xaaffc2,health:1.8,speed:1.08,bossHp:6300,pattern:'roots',
 waves:[
  {at:0,interval:.64,count:2,constructChance:.14},
  {at:52,interval:.73,count:3,constructChance:.21},
  {at:116,interval:.62,count:3,constructChance:.3},
  {at:164,interval:.65,count:4,constructChance:.28},
  {at:196,interval:.74,count:3,constructChance:.2}
 ]
}),stage({
 name:'얼어붙은 호수',map:'maps/glacier.webp',width:2688,height:1792,
 bossName:'빙하의 눈',tint:0x9de2ff,health:2.4,speed:1.1,bossHp:9100,pattern:'line',
 waves:[
  {at:0,interval:.78,count:3,constructChance:.4},
  {at:64,interval:.65,count:3,constructChance:.52},
  {at:124,interval:.74,count:4,constructChance:.42},
  {at:168,interval:.67,count:4,constructChance:.51},
  {at:196,interval:.78,count:3,constructChance:.36}
 ]
}),stage({
 name:'잿불 유적',map:'maps/embers.webp',width:2688,height:1792,
 bossName:'잿불 사냥꾼',tint:0xffaf89,health:3.1,speed:1.19,bossHp:12600,pattern:'cross',
 waves:[
  {at:0,interval:.64,count:3,constructChance:.26},
  {at:48,interval:.72,count:4,constructChance:.36},
  {at:100,interval:.95,count:6,constructChance:.28},
  {at:164,interval:.72,count:5,constructChance:.41},
  {at:196,interval:.78,count:4,constructChance:.32}
 ]
}),stage({
 name:'일식의 신전',map:'maps/eclipse.webp',width:2880,height:1920,
 bossName:'검은 태양',tint:0xffbaff,health:3.8,speed:1.22,bossHp:16100,pattern:'eclipse',
 waves:[
  {at:0,interval:.75,count:4,constructChance:.36},
  {at:48,interval:.8,count:5,constructChance:.47},
  {at:100,interval:.86,count:6,constructChance:.4},
  {at:152,interval:.78,count:6,constructChance:.48},
  {at:192,interval:.81,count:4,constructChance:.38}
 ]
}),stage({
 name:'산호 해협',map:'maps/lagoon.webp',width:2880,height:1920,
 bossName:'밀물의 여왕',tint:0x7df7de,health:4.1,speed:1.24,bossHp:18400,pattern:'tide',
 waves:[
  {at:0,interval:.74,count:4,constructChance:.35},
  {at:42,interval:.76,count:5,constructChance:.38},
  {at:88,interval:.81,count:6,constructChance:.51},
  {at:150,interval:.85,count:7,constructChance:.42},
  {at:196,interval:.8,count:4,constructChance:.37}
 ]
}),stage({
 name:'시계탑 옥상',map:'maps/clock.webp',width:2880,height:1920,
 bossName:'멈춰버린 시계',tint:0xffd896,health:4.5,speed:1.26,bossHp:21000,pattern:'clock',
 waves:[
  {at:0,interval:.8,count:5,constructChance:.45},
  {at:52,interval:.84,count:6,constructChance:.49},
  {at:100,interval:.76,count:5,constructChance:.64},
  {at:148,interval:.8,count:7,constructChance:.5},
  {at:196,interval:.8,count:4,constructChance:.43}
 ]
}),stage({
 name:'장미 미궁',map:'maps/roses.webp',width:3072,height:2048,
 bossName:'가시 왕관',tint:0xff93b7,health:4.8,speed:1.28,bossHp:23600,pattern:'thorns',
 waves:[
  {at:0,interval:.75,count:5,constructChance:.38},
  {at:48,interval:.78,count:6,constructChance:.48},
  {at:105,interval:.9,count:8,constructChance:.41},
  {at:145,interval:.75,count:7,constructChance:.46},
  {at:194,interval:.82,count:5,constructChance:.34}
 ]
}),stage({
 name:'폭풍의 뜰',map:'maps/storm.webp',width:3072,height:2048,
 bossName:'구름을 가르는 자',tint:0xabcaff,health:5.1,speed:1.3,bossHp:26100,pattern:'storm',
 waves:[
  {at:0,interval:.82,count:6,constructChance:.36},
  {at:50,interval:.77,count:6,constructChance:.55},
  {at:90,interval:.82,count:7,constructChance:.48},
  {at:146,interval:.84,count:8,constructChance:.53},
  {at:192,interval:.78,count:5,constructChance:.42}
 ]
}),stage({
 name:'별의 관측소',map:'maps/observatory.webp',width:3072,height:2048,
 bossName:'별을 삼키는 밤',tint:0xe5beff,health:5.5,speed:1.32,bossHp:29500,pattern:'nova',
 waves:[
  {at:0,interval:.8,count:6,constructChance:.46},
  {at:45,interval:.85,count:7,constructChance:.51},
  {at:98,interval:.88,count:8,constructChance:.53},
  {at:144,interval:.82,count:8,constructChance:.6},
  {at:190,interval:.81,count:5,constructChance:.45}
 ]
})];
export const GROWTH={first:20,increment:36,curve:.5,minGap:6,awakenLevel:8};
export const MAX_SPELLS=5;
export const SPELLS={
 star:{name:'별빛 화살',unlockedAt:1,evolution:{name:'유성우',description:'이동 중에는 네 발이 나란히 날고, 멈추면 여러 적을 추적합니다.'},element:'빛',description:'이동 방향으로 쏘고 멈추면 적을 추적합니다. 4레벨부터 두 발씩 쏩니다.',color:0x80edfa,cooldown:.65,damage:22,max:5,range:490,speed:680,width:8},
 frost:{name:'고드름 부채',unlockedAt:1,evolution:{name:'눈보라',description:'고드름 아홉 개가 넓게 퍼지고 3초간 둔화합니다.'},element:'냉기',description:'고드름 다섯 개가 부채꼴로 날아가 적을 꿰뚫고 느리게 합니다.',color:0x96bfff,cooldown:2.25,damage:28,max:5,range:360,speed:510,width:10},
 orbit:{name:'달빛 낫',unlockedAt:1,evolution:{name:'초승달 춤',description:'네 자루의 낫이 더 빠르게 돕니다.'},element:'궤도',description:'두 자루의 낫이 리라 주위를 돌며 닿은 적을 벱니다.',color:0xffdb86,cooldown:.48,damage:20,max:5,range:78,width:28},
 flare:{name:'불꽃 꼬리별',unlockedAt:4,evolution:{name:'혜성 폭발',description:'폭발 반경이 160으로 늘고 주변에도 온전한 피해를 줍니다.'},element:'화염',description:'불덩이가 곧게 날아가 처음 맞은 적 주변에서 터집니다.',color:0xff976f,cooldown:1.45,damage:48,max:5,range:690,speed:500,width:13,blast:105},
 gravity:{name:'별의 틈',unlockedAt:4,evolution:{name:'갈라진 별',description:'세 방향에 균열을 열어 적을 끌어모읍니다.'},element:'공간',description:'적을 균열로 끌어당깁니다. 보스는 끌려오지 않고 3배 피해를 받습니다.',color:0xbca4ff,cooldown:2.9,damage:42,bossMultiplier:3,max:5,range:450,width:96},
 prism:{name:'무지개 광선',unlockedAt:7,evolution:{name:'오로라',description:'다섯 갈래 빛줄기로 적을 꿰뚫습니다.'},element:'빛·냉기',description:'세 갈래 빛으로 적을 꿰뚫고 느리게 합니다. 멈추면 보스를 우선 조준합니다.',color:0xaef8dc,cooldown:.95,damage:45,max:5,range:640,width:15},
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
 eclipse:{name:'일식의 파수자',hp:STAGES[0].bossHp,speed:40,radius:54,xp:50,damage:24}
} as const;
export type EnemyKind=keyof typeof ENEMIES;
export const LYRA_SHEET={path:'characters/lyra-directions.webp',frameSize:192};
export const LYRA_RUN={
 path:'characters/lyra-run.webp',frameSize:224,frames:6,stride:96,
 // Sheet rows: east, southeast, south, north, northeast. Mirror the western poses.
 rows:[0,1,2,1,0,4,3,4]
} as const;
export const ASSET_KEYS={
 wisp:'enemies/wisp.png',construct:'enemies/construct.png',eclipse:'enemies/eclipse.png',glow:'effects/glow.png',
 portrait:'portraits/lyra.webp',impact:'effects/impact.webp'
} as const;
export const asset=(path:string)=>import.meta.env.BASE_URL+'assets/'+path;
