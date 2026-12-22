import {readProfile,migrateLegacyProfile,talismanIds,TALISMANS,savedConnectionValid,type Difficulty,type TalismanProfile} from './talismans.ts';
import {ultimateIds} from './ultimates.ts';
export interface SaveData {version:3;profile:TalismanProfile;clears:Record<Difficulty,boolean>;best:number;difficulty:Difficulty}
export const SAVE_KEY='nova-progress-v1';
const modes=['easy','normal','hard'] as const;
function validateTree(value:unknown):TalismanProfile{
  const raw=value as Omit<TalismanProfile,'version'> & {version:number};
  if(!raw||(raw.version!==2&&raw.version!==3)||!Number.isSafeInteger(raw.tp)||raw.tp<0||raw.tp>1e9||
    !raw.ranks||typeof raw.ranks!=='object'||Array.isArray(raw.ranks))throw new Error('TP와 성장 기록이 올바르지 않습니다.');
  for(const [key,rank] of Object.entries(raw.ranks)){
    const id=key as typeof talismanIds[number],node=TALISMANS[id];
    if(!talismanIds.includes(id)||!Number.isInteger(rank)||rank<1||rank>node.max||
      !savedConnectionValid(raw.ranks,id))throw new Error('탈리스만 연결 기록이 올바르지 않습니다.');
  }
  const profile=readProfile(JSON.stringify(raw));
  if(raw.version===3&&(typeof raw.lastClear!=='string'||raw.lastClear.length>200))throw new Error('완주 보상 기록이 올바르지 않습니다.');
  return profile;
}
function validateLegacy(value:unknown):TalismanProfile{
  const raw=value as {grades:Record<string,number>;equipped:string[];lastVictory:string};
  const oldIds=['ember','moon','hourglass','soul'];
  if(!raw||!raw.grades||typeof raw.grades!=='object'||Array.isArray(raw.grades)||!Array.isArray(raw.equipped)||
    raw.equipped.length>3||new Set(raw.equipped).size!==raw.equipped.length||
    typeof raw.lastVictory!=='string'||raw.lastVictory.length>200)throw new Error('이전 탈리스만 기록이 올바르지 않습니다.');
  for(const [id,grade] of Object.entries(raw.grades)){
    if(!oldIds.includes(id)||!Number.isInteger(grade)||grade<1||grade>3)throw new Error('탈리스만 등급이 올바르지 않습니다.');
  }
  if(raw.equipped.some(id=>!oldIds.includes(id)||!raw.grades[id]))throw new Error('이전 탈리스만 기록이 올바르지 않습니다.');
  return migrateLegacyProfile(raw);
}
function validateSave(value:unknown):SaveData{
  if(!value||typeof value!=='object')throw new Error('저장 코드의 내용을 읽을 수 없습니다.');
  const data=value as SaveData;
  if(data.version!==3)throw new Error('지원하지 않는 저장 코드 버전입니다.');
  if(!data.clears||modes.some(mode=>typeof data.clears[mode]!=='boolean')||!Number.isSafeInteger(data.best)||
    data.best<0||data.best>1e9||!modes.includes(data.difficulty))throw new Error('성장 기록이 올바르지 않습니다.');
  const clears={easy:data.clears.easy||data.clears.normal||data.clears.hard,normal:data.clears.normal||data.clears.hard,hard:data.clears.hard};
  const difficulty=data.difficulty==='hard'&&clears.normal?'hard':data.difficulty==='normal'&&clears.easy?'normal':'easy';
  return {version:3,profile:validateTree(data.profile),clears,best:data.best,difficulty};
}
export function createSaveCode(data:SaveData){
  const bytes=new TextEncoder().encode(JSON.stringify(validateSave(data)));
  return 'NOVA3.'+btoa(Array.from(bytes,byte=>String.fromCharCode(byte)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
export function parseSaveCode(code:string):SaveData{
  const compact=code.replace(/\s/g,'');
  if(compact.length>16000||!/^NOVA[123]\.[A-Za-z0-9_-]+$/.test(compact))throw new Error('NOVA 저장 코드 전체를 저장 코드를 붙여 넣으세요.');
  try{
    const binary=atob(compact.slice(6).replace(/-/g,'+').replace(/_/g,'/'));
    const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(binary,char=>char.charCodeAt(0))));
    if(compact.startsWith('NOVA1.')){
      if(value.version!==1||!ultimateIds.includes(value.ultimate))throw new Error('이전 저장 코드의 버전이 올바르지 않습니다.');
      return validateSave({...value,version:3,profile:validateLegacy(value.profile)});
    }
    if(compact.startsWith('NOVA2.')){
      if(value.version!==2)throw new Error('이전 저장 코드의 버전이 올바르지 않습니다.');
      return validateSave({...value,version:3,profile:validateTree(value.profile)});
    }
    return validateSave(value);
  }catch(error){
    if(error instanceof Error&&/기록|등급|버전/.test(error.message))throw error;
    throw new Error('저장 코드가 손상되었거나 일부가 누락되었습니다. 전체 코드를 다시 확인하세요.');
  }
}
