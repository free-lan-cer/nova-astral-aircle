import { ITEMS,itemKinds } from './field.ts';
import { asset, MAX_SPELLS, STAGES } from './data.ts';
import { ULTIMATES, ultimateIds, starterIds, ultimateArt, type UltimateId } from './ultimates.ts';

export function emblem(id:UltimateId){
  return `<img src="${asset('effects/ult-'+ultimateArt(id)+'.webp')}" alt="">`;
}

const logo=`<svg viewBox="0 0 450 152" role="img" aria-label="NOVA">
  <defs><linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="#fff"/><stop offset=".5" stop-color="#fff1ce"/><stop offset="1" stop-color="#d6a469"/>
  </linearGradient></defs>
  <g fill="url(#gold)">
    <path d="M8 120h30l-12-5V46l73 78V32l12-5H81l12 5v64L29 27H6l14 10v78Z"/>
    <path fill-rule="evenodd" d="M174 24a50 50 0 1 0 .1 100 50 50 0 1 0-.1-100m0 5a35 45 0 1 1-.1 90 35 45 0 1 1 .1-90"/>
    <path d="M227 27h41l-13 5 31 68 29-68-12-5h31l-12 6-41 91h-2l-42-91ZM321 120h31l-12-5 31-68 31 68-12 5h47l-16-6-44-92h-2l-42 92Z"/>
    <path d="M174 43Q176 72 198 74Q176 76 174 105Q172 76 150 74Q172 72 174 43M380 72l5 10 11 3-11 3-5 10-4-10-12-3 12-3Z"/>
  </g>
  <path d="M242 11C197 0 49 155 113 140Q160 131 243 53Q166 133 111 144C43 157 193 0 242 11" fill="#a9f6ef"/>
</svg>`;
export const home=`
<section id="title">
  <img class="title-art" src="${asset('portraits/lyra.webp')}" alt="">
  <div class="sky" aria-hidden="true"></div>
  <nav><button id="guide-open">플레이 가이드</button><button data-settings>설정</button></nav>
  <div class="title-copy">
    <h1>${logo}</h1>
    <label>난이도 <select id="difficulty"><option value="easy">쉬움 · 10스테이지</option><option value="normal" disabled>보통 · 쉬움 완주 후 해금</option><option value="hard" disabled>어려움 · 보통 완주 후 해금</option></select></label>
    <div class="picker-label">2스테이지 클리어 보상 선택</div>
    <div id="picker" role="group" aria-label="궁극기 선택">${starterIds.map(id=>
      `<button data-id="${id}" aria-label="${ULTIMATES[id].name}" style="--accent:${ULTIMATES[id].color}">${emblem(id)}</button>`).join('')}</div>
    <div id="selection" aria-live="polite"></div>
    <button class="primary" id="start">전투 시작</button>
  </div>
</section>
<dialog id="guide" aria-labelledby="guide-name">
  <form method="dialog"><button>닫기</button></form>
  <h2 id="guide-name">플레이 가이드</h2>
  <p>전장을 드래그하거나 WASD / 방향키로 이동하며 발사합니다. 멈춰도 마지막 방향을 유지하며 전방의 가까운 적을 조준합니다. 2스테이지 클리어 후부터 궁극기 버튼이나 Q로 발동할 수 있습니다. ESC로 일시정지합니다.</p>
  <p>결정을 모아 레벨을 올리세요. 별빛 화살은 고정 기본 공격입니다. 추가 마법은 최대 ${MAX_SPELLS}개까지 장착하고, 각 마법은 5레벨 후 진화할 수 있습니다. 2스테이지마다 진화 상한이 1단계 늘며 같은 마법의 다음 진화에는 5레벨의 성장이 필요합니다.</p>
  <h3>궁극기</h3>
  ${ultimateIds.map(id=>{const u=ULTIMATES[id];return `<p><b style="color:${u.color}">${u.name}</b> · ${u.duration}초 지속 · 재사용 ${u.cooldown}초<br>${u.effect}</p>`}).join('')}
  <p>보스는 흡입에 저항하며 동결과 기절은 둔화로 적용됩니다.</p>
  <h3>필드 아이템</h3>
  <p>아이템 위로 이동해 획득하세요. 같은 효과를 다시 얻으면 시간이 갱신됩니다. 몬스터 처치 시 처음에는 1%, 이후 전장에 따라 감소하는 확률로 아이템이 떨어집니다.</p>
  ${itemKinds.map(id=>{const it=ITEMS[id];return `<p class="guide-item"><img src="${asset('icons/'+id+'.webp')}" alt=""><span>${it.name} · ${it.effect} ${it.seconds?it.seconds+'초':''}</span></p>`}).join('')}
  <h3>스테이지</h3>
  <p>각 전장에서 4분 안에 보스를 쓰러뜨리면 다음 전장으로 이동합니다.</p>
  <ol class="journey">${STAGES.map(stage=>`<li><img loading="lazy" src="${asset(stage.map)}" alt="">${stage.name}</li>`).join('')}</ol>
  <div id="best-score"></div>
  <p>Art by NOVA with VARCO 3D · Powered by VARCO Sound</p>
</dialog>
<dialog id="settings" aria-labelledby="settings-name">
  <form method="dialog"><button>닫기</button></form>
  <h2 id="settings-name">소리 설정</h2>
  ${['배경음','효과음'].map((label,i)=>`<label>${label}<input type="range" min="0" max="100" id="${i?'sfx':'bgm'}"><output></output></label>`).join('')}
</dialog>`;
