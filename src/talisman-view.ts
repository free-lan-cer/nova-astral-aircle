import {asset} from './data.ts';
import {TALISMANS,TREE_WIDTH,TREE_HEIGHT,talismanIds,canGrow,parentReady,growthCost,profileBonuses,type TalismanId,type TalismanProfile,type GlobalBonuses} from './talismans.ts';

export const percent=(value:number)=>Number(value.toFixed(2)).toString();
const branchLabels:Record<keyof GlobalBonuses,string>={attack:'공격력',area:'범위',cooldown:'재사용',ultimate:'궁극마법',health:'체력',speed:'이동 속도'};
export function branchMarkup(profile:TalismanProfile,selected:TalismanId){
  return talismanIds.filter(id=>TALISMANS[id].parent==='origin').map(id=>{
    const effect=TALISMANS[id].effect;
    const nodes=talismanIds.filter(key=>TALISMANS[key].effect===effect);
    const rank=nodes.reduce((sum,key)=>sum+(profile.ranks[key]??0),0);
    return `<button data-branch="${id}" aria-pressed="${effect===TALISMANS[selected].effect}">${branchLabels[effect]} <small>${rank} / ${nodes.reduce((sum,key)=>sum+TALISMANS[key].max,0)}</small></button>`;
  }).join('');
}
export function treeMarkup(profile:TalismanProfile,selected:TalismanId){
  const lines=talismanIds.map(id=>{
    const node=TALISMANS[id],parent=node.parent==='origin'?{x:TREE_WIDTH/2,y:38}:TALISMANS[node.parent];
    const open=parentReady(profile,id)||!!profile.ranks[id];
    return `<path class="${open?'open':''} ${(profile.ranks[id]??0)>0?'grown':''}" d="M ${parent.x} ${parent.y} L ${node.x} ${node.y}"/>`;
  }).join('');
  const nodes=talismanIds.map(id=>{
    const node=TALISMANS[id],rank=profile.ranks[id]??0;
    const locked=!rank&&!parentReady(profile,id);
    const image=node.icon==='vigor'||node.icon==='haste'?'icons/'+node.icon+'.png':'talismans/'+node.icon+'.webp';
    return `<button class="tree-node ${rank?'grown':''} ${locked?'locked':''} ${canGrow(profile,id)?'available':''}" data-node="${id}" aria-label="${node.name} ${rank} / ${node.max}" aria-pressed="${id===selected}" style="left:${100*node.x/TREE_WIDTH}%;top:${100*node.y/TREE_HEIGHT}%"><img src="${asset(image)}" alt=""><strong>${node.name}</strong><small>${rank} / ${node.max}</small></button>`;
  }).join('');
  return `<svg viewBox="0 0 ${TREE_WIDTH} ${TREE_HEIGHT}" preserveAspectRatio="none" aria-hidden="true">${lines}</svg><div class="tree-origin"><img src="${asset('icons/star.webp')}" alt=""><span>별의 씨앗</span></div>${nodes}`;
}
export function detailMarkup(profile:TalismanProfile,id:TalismanId){
  const node=TALISMANS[id],rank=profile.ranks[id]??0;
  const sign=node.effect==='cooldown'?'-':'+';
  const parent=node.parent==='origin'?null:TALISMANS[node.parent];
  const cost=growthCost(profile,id);
  const requirement=rank===node.max?'최대 성장':parent&&!parentReady(profile,id)?parent.name+' '+node.requires+'단계 필요':profile.tp<cost?'TP '+(cost-profile.tp)+' 부족':'다음 단계로 강화할 수 있습니다.';
  return `<div><strong>${node.name} <small>${rank} / ${node.max}</small></strong><p>${node.stat} ${sign}${percent(rank*node.value)}%${rank<node.max?' → '+sign+percent((rank+1)*node.value)+'%':''}</p><span>${requirement}</span></div><button id="grow-node" class="primary" ${canGrow(profile,id)?'':'disabled'}>${rank===node.max?'최대 단계':cost+' TP · '+(rank?'강화':'해금')}</button>`;
}
export function bonusMarkup(profile:TalismanProfile){
  const bonuses=profileBonuses(profile);
  return Object.entries(bonuses).map(([id,value])=>{
    const labels={attack:'공격력',area:'마법 범위',cooldown:'기본마법 쿨타임',ultimate:'궁극마법 위력',health:'최대 체력',speed:'이동 속도'};
    return `<span>${labels[id as keyof typeof labels]} ${id==='cooldown'?'-':'+'}${percent(value*100)}%</span>`;
  }).join('');
}
