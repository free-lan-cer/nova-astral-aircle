export type Difficulty='easy'|'normal'|'hard';
export interface GlobalBonuses {attack:number;area:number;cooldown:number;ultimate:number}
export const noBonuses=():GlobalBonuses=>({attack:0,area:0,cooldown:0,ultimate:0});
export const PROFILE_KEY='nova-talismans-v1';
export const clearTP={easy:10,normal:18,hard:28} as const;
export const TALISMANS={
  ember:{name:'새벽의 별',stat:'공격력',effect:'attack',icon:'ember',parent:'origin',max:3,cost:2,value:.6,x:75,y:150},
  blaze:{name:'타오르는 별',stat:'공격력',effect:'attack',icon:'ember',parent:'ember',max:3,cost:4,value:.8,x:75,y:270},
  sunrise:{name:'여명의 빛',stat:'공격력',effect:'attack',icon:'ember',parent:'blaze',max:3,cost:6,value:1,x:75,y:390},
  moon:{name:'달의 궤도',stat:'마법 범위',effect:'area',icon:'moon',parent:'origin',max:3,cost:2,value:.8,x:225,y:150},
  orbit:{name:'은빛 물결',stat:'마법 범위',effect:'area',icon:'moon',parent:'moon',max:3,cost:4,value:1,x:225,y:270},
  cosmos:{name:'별의 바다',stat:'마법 범위',effect:'area',icon:'moon',parent:'orbit',max:3,cost:6,value:1.2,x:225,y:390},
  hourglass:{name:'별의 모래',stat:'기본마법 쿨타임',effect:'cooldown',icon:'hourglass',parent:'origin',max:3,cost:2,value:.6,x:375,y:150},
  flow:{name:'시간의 흐름',stat:'기본마법 쿨타임',effect:'cooldown',icon:'hourglass',parent:'hourglass',max:3,cost:4,value:.8,x:375,y:270},
  eternity:{name:'찰나의 영원',stat:'기본마법 쿨타임',effect:'cooldown',icon:'hourglass',parent:'flow',max:3,cost:6,value:1,x:375,y:390},
  soul:{name:'영혼의 이슬',stat:'궁극마법 위력',effect:'ultimate',icon:'soul',parent:'origin',max:3,cost:2,value:1,x:525,y:150},
  resonance:{name:'영혼의 공명',stat:'궁극마법 위력',effect:'ultimate',icon:'soul',parent:'soul',max:3,cost:4,value:1.3,x:525,y:270},
  awakening:{name:'대자연의 숨결',stat:'궁극마법 위력',effect:'ultimate',icon:'soul',parent:'resonance',max:3,cost:6,value:1.7,x:525,y:390}
} as const;
export type TalismanId=keyof typeof TALISMANS;
export const talismanIds=Object.keys(TALISMANS) as TalismanId[];
export interface TalismanProfile {version:3;tp:number;ranks:Partial<Record<TalismanId,number>>;lastClear:string}
export function emptyProfile():TalismanProfile{return {version:3,tp:0,ranks:{},lastClear:''}}
export function migrateLegacyProfile(data:{grades?:Record<string,unknown>}):TalismanProfile{
  const profile=emptyProfile();
  for(const id of ['ember','moon','hourglass','soul']){
    const grade=data.grades?.[id];
    if(typeof grade==='number'&&Number.isInteger(grade)&&grade>=1&&grade<=3)profile.tp+=grade*4;
  }
  return profile;
}
export function readProfile(raw:string|null):TalismanProfile {
  if(!raw)return emptyProfile();
  try{
    const data=JSON.parse(raw);
    if(!data||typeof data!=='object')return emptyProfile();
    if(data.version!==2&&data.version!==3)return migrateLegacyProfile(data);
    const profile=emptyProfile();
    if(Number.isSafeInteger(data.tp)&&data.tp>=0&&data.tp<=1e9)profile.tp=data.tp;
    for(const id of talismanIds){
      const rank=data.ranks?.[id],node=TALISMANS[id];
      if(Number.isInteger(rank)&&rank>=1&&rank<=node.max&&(node.parent==='origin'||profile.ranks[node.parent]))profile.ranks[id]=rank;
    }
    if(data.version===2&&data.mission?.won&&typeof data.mission.id==='string')profile.lastClear=data.mission.id;
    if(data.version===3&&typeof data.lastClear==='string'&&data.lastClear.length<=200)profile.lastClear=data.lastClear;
    return profile;
  }catch{return emptyProfile()}
}
export function profileBonuses(profile:TalismanProfile):GlobalBonuses {
  const bonuses=noBonuses();
  for(const id of talismanIds){
    const node=TALISMANS[id];
    bonuses[node.effect]+=(profile.ranks[id]??0)*node.value/100;
  }
  return bonuses;
}
export function canGrow(profile:TalismanProfile,id:TalismanId){
  const node=TALISMANS[id];
  return (profile.ranks[id]??0)<node.max&&profile.tp>=node.cost&&(node.parent==='origin'||!!profile.ranks[node.parent]);
}
export function growTalisman(profile:TalismanProfile,id:TalismanId){
  if(!canGrow(profile,id))return false;
  profile.tp-=TALISMANS[id].cost;profile.ranks[id]=(profile.ranks[id]??0)+1;return true;
}
export function awardClearTP(profile:TalismanProfile,runId:string,difficulty:Difficulty){
  if(!runId||profile.lastClear===runId)return 0;
  const reward=clearTP[difficulty];
  profile.tp+=reward;profile.lastClear=runId;return reward;
}
