export type Difficulty='easy'|'normal'|'hard';
export interface GlobalBonuses {attack:number;area:number;cooldown:number;ultimate:number;health:number;speed:number}
export const noBonuses=():GlobalBonuses=>({attack:0,area:0,cooldown:0,ultimate:0,health:0,speed:0});
export const PROFILE_KEY='nova-talismans-v1';
export const clearTP={easy:10,normal:18,hard:28} as const;
export const TREE_WIDTH=900,TREE_HEIGHT=520;
export const TALISMANS={
  ember:{name:'새벽의 별',stat:'공격력',effect:'attack',icon:'ember',parent:'origin',requires:0,max:3,cost:10,value:.6,x:75,y:125},
  blaze:{name:'타오르는 별',stat:'공격력',effect:'attack',icon:'ember',parent:'ember',requires:2,max:3,cost:16,value:.8,x:75,y:235},
  sunrise:{name:'여명의 빛',stat:'공격력',effect:'attack',icon:'ember',parent:'blaze',requires:2,max:3,cost:26,value:1,x:75,y:345},
  radiance:{name:'찬란한 별빛',stat:'공격력',effect:'attack',icon:'ember',parent:'sunrise',requires:3,max:3,cost:42,value:1.2,x:75,y:455},
  moon:{name:'달의 궤도',stat:'마법 범위',effect:'area',icon:'moon',parent:'origin',requires:0,max:3,cost:10,value:.8,x:225,y:125},
  orbit:{name:'은빛 물결',stat:'마법 범위',effect:'area',icon:'moon',parent:'moon',requires:2,max:3,cost:16,value:1,x:225,y:235},
  cosmos:{name:'별의 바다',stat:'마법 범위',effect:'area',icon:'moon',parent:'orbit',requires:2,max:3,cost:26,value:1.2,x:225,y:345},
  horizon:{name:'끝없는 하늘',stat:'마법 범위',effect:'area',icon:'moon',parent:'cosmos',requires:3,max:3,cost:42,value:1.4,x:225,y:455},
  hourglass:{name:'별의 모래',stat:'기본마법 쿨타임',effect:'cooldown',icon:'hourglass',parent:'origin',requires:0,max:3,cost:10,value:.6,x:375,y:125},
  flow:{name:'시간의 흐름',stat:'기본마법 쿨타임',effect:'cooldown',icon:'hourglass',parent:'hourglass',requires:2,max:3,cost:16,value:.8,x:375,y:235},
  eternity:{name:'찰나의 영원',stat:'기본마법 쿨타임',effect:'cooldown',icon:'hourglass',parent:'flow',requires:2,max:3,cost:26,value:1,x:375,y:345},
  starlightClock:{name:'별빛의 시간',stat:'기본마법 쿨타임',effect:'cooldown',icon:'hourglass',parent:'eternity',requires:3,max:3,cost:42,value:1.1,x:375,y:455},
  soul:{name:'영혼의 이슬',stat:'궁극마법 위력',effect:'ultimate',icon:'soul',parent:'origin',requires:0,max:3,cost:10,value:1,x:525,y:125},
  resonance:{name:'영혼의 공명',stat:'궁극마법 위력',effect:'ultimate',icon:'soul',parent:'soul',requires:2,max:3,cost:16,value:1.3,x:525,y:235},
  awakening:{name:'대자연의 숨결',stat:'궁극마법 위력',effect:'ultimate',icon:'soul',parent:'resonance',requires:2,max:3,cost:26,value:1.7,x:525,y:345},
  celestial:{name:'천상의 축복',stat:'궁극마법 위력',effect:'ultimate',icon:'soul',parent:'awakening',requires:3,max:3,cost:42,value:2,x:525,y:455},
  vitality:{name:'생명의 빛',stat:'최대 체력',effect:'health',icon:'vigor',parent:'origin',requires:0,max:3,cost:10,value:1,x:675,y:125},
  heart:{name:'달빛의 심장',stat:'최대 체력',effect:'health',icon:'vigor',parent:'vitality',requires:2,max:3,cost:16,value:1.5,x:675,y:235},
  sanctuary:{name:'생명의 성소',stat:'최대 체력',effect:'health',icon:'vigor',parent:'heart',requires:2,max:3,cost:26,value:2,x:675,y:345},
  immortelle:{name:'영원의 생명',stat:'최대 체력',effect:'health',icon:'vigor',parent:'sanctuary',requires:3,max:3,cost:42,value:2.5,x:675,y:455},
  wind:{name:'바람의 깃털',stat:'이동 속도',effect:'speed',icon:'haste',parent:'origin',requires:0,max:3,cost:10,value:.6,x:825,y:125},
  breeze:{name:'은빛 바람',stat:'이동 속도',effect:'speed',icon:'haste',parent:'wind',requires:2,max:3,cost:16,value:.8,x:825,y:235},
  comet:{name:'혜성의 발걸음',stat:'이동 속도',effect:'speed',icon:'haste',parent:'breeze',requires:2,max:3,cost:26,value:1,x:825,y:345},
  skyward:{name:'하늘의 날개',stat:'이동 속도',effect:'speed',icon:'haste',parent:'comet',requires:3,max:3,cost:42,value:1.2,x:825,y:455}
} as const;
export type TalismanId=keyof typeof TALISMANS;
export const talismanIds=Object.keys(TALISMANS) as TalismanId[];
const legacyConnections=new Set<TalismanId>(['blaze','sunrise','orbit','cosmos','flow','eternity','resonance','awakening']);
export function savedConnectionValid(ranks:Partial<Record<TalismanId,number>>,id:TalismanId){
  const node=TALISMANS[id];
  return node.parent==='origin'||(ranks[node.parent]??0)>=(legacyConnections.has(id)?1:node.requires);
}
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
      if(Number.isInteger(rank)&&rank>=1&&rank<=node.max&&savedConnectionValid(profile.ranks,id))profile.ranks[id]=rank;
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
export function growthCost(profile:TalismanProfile,id:TalismanId){
  const node=TALISMANS[id];
  return node.cost+(profile.ranks[id]??0)*Math.ceil(node.cost/4);
}
export function parentReady(profile:TalismanProfile,id:TalismanId){
  const node=TALISMANS[id];
  return node.parent==='origin'||(profile.ranks[node.parent]??0)>=node.requires;
}
export function canGrow(profile:TalismanProfile,id:TalismanId){
  const node=TALISMANS[id];
  return (profile.ranks[id]??0)<node.max&&profile.tp>=growthCost(profile,id)&&parentReady(profile,id);
}
export function growTalisman(profile:TalismanProfile,id:TalismanId){
  if(!canGrow(profile,id))return false;
  profile.tp-=growthCost(profile,id);profile.ranks[id]=(profile.ranks[id]??0)+1;return true;
}
export function awardClearTP(profile:TalismanProfile,runId:string,difficulty:Difficulty){
  if(!runId||profile.lastClear===runId)return 0;
  const reward=clearTP[difficulty];
  profile.tp+=reward;profile.lastClear=runId;return reward;
}
