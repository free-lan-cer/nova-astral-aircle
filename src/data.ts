export const W=1280, H=720; // viewport only
export interface Stage {
 name:string; map:string; width:number; height:number;
 duration:number; bossAt:number; wavesEnd:number;
 bossName:string; tint:number; health:number; speed:number; bossHp:number;
 pattern:'pulse'|'roots'|'line'|'cross'|'eclipse'|'tide'|'clock'|'thorns'|'storm'|'nova'|'spiral'|'fault';
 waves:readonly {at:number;interval:number;count:number;constructChance:number}[];
}
export const STAGE_SECONDS=120;
export const BOSS_SECONDS=60;
export const BOSS_WARNING_SECONDS=1.75;
export const STAGE_RECOVERY=.28; // fraction of missing HP restored on a cleared stage
export const killXP=(base:number,stageIndex:number)=>Math.round(base*(1+stageIndex*.22));
let stageNumber=0;
function stage(spec:Omit<Stage,'duration'|'wavesEnd'|'bossAt'|'health'|'bossHp'>):Stage{
 const index=stageNumber++;
 const last=spec.waves.at(-1)!.at;
 return {...spec,width:Math.round(spec.width*.85),height:Math.round(spec.height*.92),duration:STAGE_SECONDS,wavesEnd:STAGE_SECONDS-5,
  health:Math.round((1+index*.22+index*index*.008)*1000)/1000,
  bossHp:Math.round((2900+index*640+index*index*130)*1.08),bossAt:BOSS_SECONDS,
  waves:spec.waves.map((w,i)=>({...w,at:Math.round(w.at/last*BOSS_SECONDS),
    interval:w.count/((1.05+index*.47)*(1+i*.15))}))};
}
export const STAGES:readonly [Stage,...Stage[]]=[stage({
 name:'별의 성소',map:'maps/sanctuary.webp',width:2304,height:1536,
 bossName:'일식의 파수자',tint:0xffffff,speed:1,pattern:'pulse',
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
 bossName:'가시나무 수호자',tint:0xaaffc2,speed:1.08,pattern:'roots',
 waves:[
  {at:0,interval:.64,count:2,constructChance:.14},
  {at:52,interval:.73,count:3,constructChance:.21},
  {at:116,interval:.62,count:3,constructChance:.3},
  {at:164,interval:.65,count:4,constructChance:.28},
  {at:196,interval:.74,count:3,constructChance:.2}
 ]
}),stage({
 name:'얼어붙은 호수',map:'maps/glacier.webp',width:2688,height:1792,
 bossName:'빙하의 눈',tint:0x9de2ff,speed:1.1,pattern:'line',
 waves:[
  {at:0,interval:.78,count:3,constructChance:.4},
  {at:64,interval:.65,count:3,constructChance:.52},
  {at:124,interval:.74,count:4,constructChance:.42},
  {at:168,interval:.67,count:4,constructChance:.51},
  {at:196,interval:.78,count:3,constructChance:.36}
 ]
}),stage({
 name:'잿불 유적',map:'maps/embers.webp',width:2688,height:1792,
 bossName:'잿불 사냥꾼',tint:0xffaf89,speed:1.19,pattern:'cross',
 waves:[
  {at:0,interval:.64,count:3,constructChance:.26},
  {at:48,interval:.72,count:4,constructChance:.36},
  {at:100,interval:.95,count:6,constructChance:.28},
  {at:164,interval:.72,count:5,constructChance:.41},
  {at:196,interval:.78,count:4,constructChance:.32}
 ]
}),stage({
 name:'일식의 신전',map:'maps/eclipse.webp',width:2880,height:1920,
 bossName:'검은 태양',tint:0xffbaff,speed:1.22,pattern:'eclipse',
 waves:[
  {at:0,interval:.75,count:4,constructChance:.36},
  {at:48,interval:.8,count:5,constructChance:.47},
  {at:100,interval:.86,count:6,constructChance:.4},
  {at:152,interval:.78,count:6,constructChance:.48},
  {at:192,interval:.81,count:4,constructChance:.38}
 ]
}),stage({
 name:'산호 해협',map:'maps/lagoon.webp',width:2880,height:1920,
 bossName:'밀물의 여왕',tint:0x7df7de,speed:1.24,pattern:'tide',
 waves:[
  {at:0,interval:.74,count:4,constructChance:.35},
  {at:42,interval:.76,count:5,constructChance:.38},
  {at:88,interval:.81,count:6,constructChance:.51},
  {at:150,interval:.85,count:7,constructChance:.42},
  {at:196,interval:.8,count:4,constructChance:.37}
 ]
}),stage({
 name:'시계탑 옥상',map:'maps/clock.webp',width:2880,height:1920,
 bossName:'멈춰버린 시계',tint:0xffd896,speed:1.26,pattern:'clock',
 waves:[
  {at:0,interval:.8,count:5,constructChance:.45},
  {at:52,interval:.84,count:6,constructChance:.49},
  {at:100,interval:.76,count:5,constructChance:.64},
  {at:148,interval:.8,count:7,constructChance:.5},
  {at:196,interval:.8,count:4,constructChance:.43}
 ]
}),stage({
 name:'장미 미궁',map:'maps/roses.webp',width:3072,height:2048,
 bossName:'가시 왕관',tint:0xff93b7,speed:1.28,pattern:'thorns',
 waves:[
  {at:0,interval:.75,count:5,constructChance:.38},
  {at:48,interval:.78,count:6,constructChance:.48},
  {at:105,interval:.9,count:8,constructChance:.41},
  {at:145,interval:.75,count:7,constructChance:.46},
  {at:194,interval:.82,count:5,constructChance:.34}
 ]
}),stage({
 name:'폭풍의 뜰',map:'maps/storm.webp',width:3072,height:2048,
 bossName:'구름을 가르는 자',tint:0xabcaff,speed:1.3,pattern:'storm',
 waves:[
  {at:0,interval:.82,count:6,constructChance:.36},
  {at:50,interval:.77,count:6,constructChance:.55},
  {at:90,interval:.82,count:7,constructChance:.48},
  {at:146,interval:.84,count:8,constructChance:.53},
  {at:192,interval:.78,count:5,constructChance:.42}
 ]
}),stage({
 name:'별의 관측소',map:'maps/observatory.webp',width:3072,height:2048,
 bossName:'별을 삼키는 밤',tint:0xe5beff,speed:1.32,pattern:'nova',
 waves:[
  {at:0,interval:.8,count:6,constructChance:.46},
  {at:45,interval:.85,count:7,constructChance:.51},
  {at:98,interval:.88,count:8,constructChance:.53},
  {at:144,interval:.82,count:8,constructChance:.6},
  {at:190,interval:.81,count:5,constructChance:.45}
 ]
})];
const beyond=[
 ['수몰된 회랑','심해의 종지기',5,0x69d5ef],
 ['유리 사막','유리발톱 여왕',3,0xffbb76],
 ['황혼의 과수원','황혼 사냥꾼',7,0xdf85d4],
 ['무너진 천문대','역행하는 별',6,0x91abff],
 ['여명의 왕좌','여명을 삼킨 왕',9,0xffdd88]
] as const;
function normalStage(s:Stage,index:number):Stage{
 const opening=index<3;
 return {...s,health:s.health*(opening?1.05:1.09),bossHp:Math.round(s.bossHp*.93*.95*1.15),waves:s.waves.map(w=>({...w,interval:w.interval*(opening?.98:.96)}))};
}
export const NORMAL_STAGES:readonly [Stage,...Stage[]]=[
 normalStage(STAGES[0],0),...STAGES.slice(1).map((s,i)=>normalStage(s,i+1)),
 ...beyond.map(([name,bossName,source,tint],i):Stage=>({
   ...STAGES[source],name,bossName,tint,pattern:'spiral',health:5.2+i*.35,speed:1.36+i*.02,
   bossHp:Math.round((20500+i*2200)*1.08),waves:STAGES[9].waves.map(w=>({...w,count:w.count+1,interval:w.interval/(1.03+i*.03)}))
 }))
];
const finalFrontiers=[
 ['잿빛 협곡','재의 군주',3,0xf29370],['침묵의 빙벽','서리 발톱',2,0x83f2ed],
 ['그림자 정원','가시 심장',7,0xac8cc8],['끝없는 태엽','시간의 감시자',6,0xcabd79],
 ['마지막 별문','밤의 종결자',9,0xeaa7f2]
] as const;
function hardStage(s:Stage,index=0):Stage{
 const late=Math.min(1,Math.max(0,(index-8)/6));
 return {...s,health:s.health*1.12,speed:s.speed*1.008,bossHp:Math.round(s.bossHp*1.35*(1-.25*late)),
   waves:s.waves.map(w=>({...w,interval:w.interval*.95}))};
}
// Interpolate the final five bosses from the actual hard stage 15 rather than
// dropping below its HP at the difficulty extension.
const hard15=hardStage(NORMAL_STAGES[14],14).bossHp;
export const HARD_STAGES:readonly [Stage,...Stage[]]=[
 hardStage(NORMAL_STAGES[0]),...NORMAL_STAGES.slice(1).map((s,i)=>hardStage(s,i+1)),
 ...finalFrontiers.map(([name,bossName,source,tint],i):Stage=>({
   ...NORMAL_STAGES[14],map:STAGES[source].map,name,bossName,tint,pattern:'fault',
   health:7.7+i*.4,speed:1.5+i*.02,bossHp:Math.round(hard15+(51516*.75-hard15)*(i+1)/finalFrontiers.length),
   waves:hardStage(NORMAL_STAGES[14]).waves.map(w=>({...w,count:w.count+2,interval:w.interval/(1+i*.025)}))
 }))
];
export const GROWTH={first:24,increment:38,curve:.52};
export const EVASION={name:'별걸음',distance:220,cooldown:3.7,invulnerability:.38} as const;
export const MAX_SPELLS=5;
export const SPELLS={
 star:{name:'별빛 화살',unlockedAt:1,element:'빛',description:'마지막으로 바라본 방향으로 직선 화살을 계속 발사합니다.',color:0x80edfa,cooldown:.65,damage:28,max:1,range:490,speed:680,width:8},
 frost:{name:'고드름 부채',unlockedAt:1,evolution:{name:'눈보라',description:'별마다 고드름이 한 발 늘고 부채 범위가 넓어집니다.'},element:'냉기',description:'고드름 세 개가 부채꼴로 날아가 적을 꿰뚫고 느리게 합니다.',color:0x96bfff,cooldown:2.5,damage:25,max:5,range:300,speed:510,width:8},
 orbit:{name:'달빛 낫',unlockedAt:1,evolution:{name:'초승달 춤',description:'별이 늘면 낫의 수와 회전 반경이 커집니다.'},element:'궤도',description:'두 자루의 낫이 리라 주위를 돌며 닿은 적을 벱니다.',color:0xffdb86,cooldown:.48,damage:20,max:5,range:78,width:28},
 butterfly:{name:'별나비',unlockedAt:3,evolution:{name:'은하 나비떼',description:'별이 늘면 나비 수와 추적 사거리가 증가합니다.'},element:'유도',description:'두 마리가 곡선을 그리며 적을 추적하고, 표적이 사라지면 다른 적을 찾습니다.',color:0xff99fc,cooldown:1.3,damage:36,max:5,range:880,speed:470,width:14},
 garden:{name:'서리 결계',unlockedAt:4,evolution:{name:'빙결 성역',description:'별마다 결계가 조금 넓어지고 일반 적을 잠시 동결합니다.'},element:'냉기',description:'리라를 따라다니는 작은 서리 영역입니다. 0.5초마다 냉기 피해를 주고 적을 느리게 합니다.',color:0x94e5ff,cooldown:.5,damage:24,max:5,range:0,radius:115,evolvedRadius:121,interval:.5},
 chain:{name:'연쇄 번개',unlockedAt:4,evolution:{name:'폭풍 사슬',description:'별마다 전이 대상이 하나씩 늘고 번개가 닿는 거리가 증가합니다.'},element:'연쇄 전격',description:'화면 안의 적을 자동 포착하고 주변으로 번개를 전이합니다. 보스가 사거리 안에 있으면 우선 공격하며 경로가 끊기면 다른 갈래로 이어집니다.',color:0x83dfff,cooldown:2.4,damage:38,max:5,range:560,jumpRange:250,targets:5},
 thunder:{name:'천둥 고리',unlockedAt:5,evolution:{name:'폭풍 결계',description:'별마다 번개가 닿는 반경이 12씩 늘어납니다.'},element:'전격',description:'주변의 적에게 전격 충격파를 터뜨리고 잠깐 기절시킵니다.',color:0x9cbcff,cooldown:2.9,damage:50,max:5,range:0,radius:164},
 flare:{name:'불꽃 꼬리별',unlockedAt:4,evolution:{name:'혜성 폭발',description:'별마다 폭발 반경이 12씩 늘고 주변에도 온전한 피해를 줍니다.'},element:'화염',description:'불덩이가 곧게 날아가 처음 맞은 적 주변에서 터집니다.',color:0xff976f,cooldown:1.35,damage:60,max:5,range:690,speed:500,width:18,blast:105},
 gravity:{name:'별의 틈',unlockedAt:4,evolution:{name:'갈라진 별',description:'별이 늘면 균열의 수와 사거리가 증가합니다.'},element:'공간',description:'적을 균열로 끌어당깁니다. 보스는 끌려오지 않고 3배 피해를 받습니다.',color:0xbca4ff,cooldown:2.9,damage:42,bossMultiplier:3,max:5,range:450,width:96},
 prism:{name:'무지개 광선',unlockedAt:7,evolution:{name:'오로라',description:'별이 늘면 광선 수와 사거리가 증가합니다.'},element:'빛·냉기',description:'두 갈래 빛으로 적을 꿰뚫고 느리게 합니다. 멈추면 전방의 가까운 적을 조준합니다.',color:0xaef8dc,cooldown:1.15,damage:45,max:5,range:640,width:15},
 sunwheel:{name:'불꽃 부메랑',unlockedAt:7,evolution:{name:'쌍둥이 불꽃',description:'별이 늘면 부메랑 수와 왕복 사거리가 증가합니다.'},element:'화염·궤도',description:'날아갈 때와 돌아올 때 한 번씩 적을 벱니다.',color:0xffc766,cooldown:1.25,damage:43,max:5,range:390,speed:720,width:40}
} as const;
export type SpellId=keyof typeof SPELLS;
export const PASSIVES={
 vigor:{name:'별빛 갑옷',description:'레벨마다 최대·현재 체력 +20.',max:10,icon:'vigor'},
 haste:{name:'바람걸음',description:'레벨마다 이동 속도 +22.',max:10,icon:'haste'},
 power:{name:'별의 힘',description:'레벨마다 기본마법 피해 +10%p. 레벨별 증가량은 합산됩니다.',max:10,icon:'power'},
 armor:{name:'달의 방패',description:'받는 피해가 레벨당 3% 감소합니다.',max:10,icon:'armor'},
 regen:{name:'새싹',description:'전투 중 5초마다 체력을 1 회복합니다.',max:10,icon:'regen'},
 wisdom:{name:'별 읽기',description:'레벨마다 몬스터 처치 경험치 +8%p.',max:10,icon:'wisdom'}
} as const;
export type PassiveId=keyof typeof PASSIVES;
export type UpgradeId=SpellId|PassiveId|`evolve:${SpellId}`;
export const ENEMIES={
 runner:{name:'황혼 추적자',hp:48,speed:112,radius:18,xp:6,damage:11},
 wisp:{name:'그림자 정령',hp:23,speed:60,radius:19,xp:4,damage:6},
 construct:{name:'수정 수호체',hp:68,speed:41,radius:25,xp:9,damage:12},
 eclipse:{name:'일식의 파수자',hp:STAGES[0].bossHp,speed:34,radius:54,xp:50,damage:21}
} as const;
export type EnemyKind=keyof typeof ENEMIES;
export const LYRA_SHEET={path:'characters/lyra-polished-directions.webp',frameSize:192};
export const LYRA_RUN={
 path:'characters/lyra-polished-run.webp',frameSize:224,frames:6,stride:96,
 // Sheet rows: east, southeast, south, north, northeast. Mirror the western poses.
 rows:[0,1,2,1,0,4,3,4]
} as const;
export const ASSET_KEYS={
 glow:'effects/glow.png',
 portrait:'portraits/lyra.webp',impact:'effects/impact.webp'
} as const;
export const asset=(path:string)=>import.meta.env.BASE_URL+'assets/'+path;
