import {asset} from './data.ts';
import {TALISMANS,talismanIds,canGrow,profileBonuses,type TalismanId,type TalismanProfile} from './talismans.ts';

export const percent=(value:number)=>Number(value.toFixed(2)).toString();
export function treeMarkup(profile:TalismanProfile,selected:TalismanId){
  const lines=talismanIds.map(id=>{
    const node=TALISMANS[id],parent=node.parent==='origin'?{x:300,y:42}:TALISMANS[node.parent];
    const open=node.parent==='origin'||!!profile.ranks[node.parent];
    return `<path class="${open?'open':''} ${(profile.ranks[id]??0)>0?'grown':''}" d="M ${parent.x} ${parent.y} L ${node.x} ${node.y}"/>`;
  }).join('');
  const nodes=talismanIds.map(id=>{
    const node=TALISMANS[id],rank=profile.ranks[id]??0;
    const locked=node.parent!=='origin'&&!profile.ranks[node.parent];
    return `<button class="tree-node ${rank?'grown':''} ${locked?'locked':''} ${canGrow(profile,id)?'available':''}" data-node="${id}" aria-label="${node.name} ${rank} / ${node.max}" aria-pressed="${id===selected}" style="left:${node.x/6}%;top:${node.y/4.6}%"><img src="${asset('talismans/'+node.icon+'.webp')}" alt=""><strong>${node.name}</strong><small>${rank} / ${node.max}</small></button>`;
  }).join('');
  return `<svg viewBox="0 0 600 460" preserveAspectRatio="none" aria-hidden="true">${lines}</svg><div class="tree-origin"><img src="${asset('icons/star.webp')}" alt=""><span>별의 씨앗</span></div>${nodes}`;
}
export function detailMarkup(profile:TalismanProfile,id:TalismanId){
  const node=TALISMANS[id],rank=profile.ranks[id]??0;
  const sign=node.effect==='cooldown'?'-':'+';
  const parent=node.parent==='origin'?null:TALISMANS[node.parent];
  const requirement=rank===node.max?'최대 성장':parent&&!profile.ranks[node.parent as TalismanId]?parent.name+' 1단계 필요':profile.tp<node.cost?'TP가 부족합니다.':'다음 단계로 강화할 수 있습니다.';
  return `<div><strong>${node.name} <small>${rank} / ${node.max}</small></strong><p>${node.stat} ${sign}${percent(rank*node.value)}%${rank<node.max?' → '+sign+percent((rank+1)*node.value)+'%':''}</p><span>${requirement}</span></div><button id="grow-node" class="primary" ${canGrow(profile,id)?'':'disabled'}>${rank===node.max?'최대 단계':node.cost+' TP · '+(rank?'강화':'해금')}</button>`;
}
export function bonusMarkup(profile:TalismanProfile){
  const bonuses=profileBonuses(profile);
  return Object.entries(bonuses).map(([id,value])=>{
    const labels={attack:'공격력',area:'마법 범위',cooldown:'기본마법 쿨타임',ultimate:'궁극마법 위력'};
    return `<span>${labels[id as keyof typeof labels]} ${id==='cooldown'?'-':'+'}${percent(value*100)}%</span>`;
  }).join('');
}
