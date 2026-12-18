export const W=1280, H=720, DURATION=300;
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
 star:{name:'별빛 탄환',circle:1,element:'빛',description:'가장 가까운 적에게 유도 탄환.',color:0x80edfa,cooldown:.72,damage:17,max:5},
 frost:{name:'서리 파동',circle:1,element:'냉기',description:'주변 적에게 피해와 둔화.',color:0x96bfff,cooldown:3.0,damage:17,max:5},
 orbit:{name:'성환',circle:1,element:'궤도',description:'주변을 도는 성환으로 지속 피해.',color:0xffdb86,cooldown:.75,damage:11,max:5},
 flare:{name:'태양 씨앗',circle:2,element:'화염',description:'명중 지점에 작은 폭발.',color:0xff976f,cooldown:1.65,damage:30,max:5},
 gravity:{name:'중력 매듭',circle:2,element:'공간',description:'적을 중심으로 끌어당기고 피해.',color:0xbca4ff,cooldown:3.5,damage:24,max:5},
 prism:{name:'극광 프리즘',circle:3,element:'빛·냉기',description:'별빛 탄환 3 + 서리 파동 2 필요. 다중 탄환과 감속.',color:0xaef8dc,cooldown:.65,damage:25,max:3},
 sunwheel:{name:'태양 성륜',circle:3,element:'화염·궤도',description:'태양 씨앗 2 + 성환 2 필요. 넓은 순환 폭발.',color:0xffc766,cooldown:1.4,damage:36,max:3}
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
