import { ITEMS,itemKinds } from './field.ts';
import { asset, EVASION, MAX_SPELLS, STAGES } from './data.ts';
import { ULTIMATES, ultimateIds, ultimateArt, type UltimateId } from './ultimates.ts';
import {clearTP} from './talismans.ts';
import {ULTIMATE_KEYS} from './controls.ts';

export function emblem(id:UltimateId){
  const path=['void','sun','storm','ice','blade'].includes(id)?'effects/forge-'+id+'.webp':id==='bastion'?'icons/ward.webp':id==='endstar'?'effects/ult-shatter.webp':'effects/ult-'+ultimateArt(id)+'.webp';
  return `<img src="${asset(path)}" alt="">`;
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
  <div class="home-layout">
    <header class="home-header"><h1>${logo}</h1><nav><button id="save-open">저장 / 불러오기</button><button id="guide-open">가이드</button><button data-settings>설정</button></nav></header>
    <div class="home-content">
      <figure class="hero-card">
        <img class="title-art" src="${asset('portraits/lyra.webp')}" alt="별빛 마법사 리라">
        <figcaption><span>별빛 마법사</span><h2>리라</h2><p>별의 성소에서 시작되는 여정</p></figcaption>
      </figure>
      <div class="preparation">
        <section class="expedition-panel">
          <div class="section-heading"><h2>전장 선택</h2><span id="route-summary">10스테이지 · 최대 20분</span></div>
          <div id="difficulty-cards" role="group" aria-label="난이도 선택">
            ${(['easy','normal','hard'] as const).map((mode,i)=>`<button class="battle-card" data-mode="${mode}" aria-pressed="${i===0}" ${i?'disabled':''}>
              <img src="${asset(STAGES[[0,4,9][i]].map)}" alt="">
              <span class="battle-card-title">${['쉬움','보통','어려움'][i]}<span class="mode-state"></span></span>
              <span class="battle-card-route">${[10,15,20][i]}스테이지 · 최대 ${[20,30,40][i]}분</span>
              <span class="battle-card-reward">완주 보상 +${clearTP[mode]} TP</span>
              <span class="mode-access">${['바로 시작 가능','쉬움 완주 시 해금','보통 완주 시 해금'][i]}</span>
            </button>`).join('')}
          </div>
        </section>
        <div class="screen-choice"><button data-fullscreen aria-pressed="false">가로 전체화면</button><span id="display-hint" role="status">주소창이 남으면 가로 전체화면을 누르거나 홈 화면에 설치해 실행하세요.</span></div>
        <div class="launch-bar"><div class="launch-state"><span id="boot-status" role="status">전장과 효과음을 준비하고 있어요.</span><progress id="boot-progress" max="100" value="0" aria-label="게임 준비 진행률"></progress></div><button class="primary" id="start" disabled aria-busy="true">전투 준비 중 · 0%</button></div>
      </div>
    </div>
  </div>
</section>
<dialog id="talisman-dialog" aria-labelledby="talisman-heading">
  <form method="dialog"><button>닫기</button></form>
  <h2 id="talisman-heading">탈리스만 성장</h2><strong id="tp-balance">TP 0</strong>
  <p>연결된 노드를 강화하고 상위 노드를 해금하세요. 단계가 오를수록 필요한 TP가 증가합니다.</p>
  <div id="talisman-branches" aria-label="성장 갈래"></div>
  <div class="talisman-content">
    <div class="tree-scroll"><div id="talisman-tree" role="group" aria-label="탈리스만 성장 트리"></div></div>
    <aside class="talisman-detail"><div id="node-detail"></div><p id="talisman-status" role="status"></p><div id="global-bonuses" aria-label="영구 성장 능력치"></div></aside>
  </div>
</dialog>
<dialog id="save-dialog" aria-labelledby="save-heading">
  <form method="dialog"><button>닫기</button></form>
  <h2 id="save-heading">성장 기록 옮기기</h2><p>완주 기록, TP와 성장 트리를 다른 브라우저에서도 이어가세요.</p>
  <label for="save-output">현재 저장 코드</label><textarea id="save-output" readonly rows="3" spellcheck="false"></textarea>
  <button id="copy-save" class="secondary">코드 복사</button>
  <label for="save-input">불러올 저장 코드</label><textarea id="save-input" rows="3" placeholder="NOVA 저장 코드 붙여 넣기" spellcheck="false" autocapitalize="off"></textarea>
  <p id="save-preview"></p><button id="load-save" class="primary" disabled>기록 불러오기</button><p id="save-status" role="status"></p>
</dialog>
<dialog id="guide" aria-labelledby="guide-name">
  <form method="dialog"><button>닫기</button></form>
  <h2 id="guide-name">플레이 가이드</h2>
  <p>모바일은 가로 화면을 권장합니다. 가로 전체화면 버튼으로 주소창을 숨기고 화면 회전을 요청할 수 있습니다. 지원하지 않는 브라우저에서는 기기를 직접 가로로 돌려 주세요. 별걸음 아이콘을 누르면 바라보는 방향으로 220만큼 순간 이동하며 0.38초간 피해를 피합니다. 재사용은 ${EVASION.cooldown}초이며 포인트를 쓰지 않습니다.</p>
  <p>전장을 드래그하거나 WASD / 방향키로 이동하며 발사합니다. PC에서는 Space로 별걸음을, Y U I O P / G H J K L로 습득한 궁극마법을 사용하세요. 궁극마법 아이콘 클릭·터치도 가능합니다. 기본 공격은 마지막 방향으로 계속 직선 발사하며 기본마법 쿨타임은 하단에서 확인할 수 있습니다. ESC로 일시정지합니다.</p>
  <p>몬스터를 처치하면 즉시 경험치를 얻어 레벨을 올립니다. 별빛 화살은 고정 기본 공격입니다. 추가 마법은 최대 ${MAX_SPELLS}개까지 장착합니다. 1성 Lv. 1부터 Lv. 5까지 키운 뒤 2성 Lv. 1로 진화하며, 이후에도 각 성급에서 다시 레벨을 올립니다. 쉬움은 최대 3성, 보통 5성, 어려움 7성까지 성장합니다. 높은 성급은 전장을 진행하며 차례로 열립니다.</p>
  <h3>궁극마법</h3>
  ${ultimateIds.map((id,slot)=>{const u=ULTIMATES[id];return `<p><b style="color:${u.color}">${u.name}</b> · ${ULTIMATE_KEYS[slot]} · ${u.duration}초 지속 · 재사용 ${u.cooldown}초<br>${u.effect}</p>`}).join('')}
  <p>시작 체력은 150입니다. 화면 가장자리의 붉은 화살표는 탄이 날아올 방향입니다. 청록색 점을 탄 사이로 움직이세요. 탄막을 피하며 이동할 때 별빛 화살은 사거리 안의 보스를 자동 조준합니다.</p>
  <p>보스는 흡입에 저항하며 동결과 기절은 둔화로 적용됩니다.</p>
  <h3>탈리스만</h3>
  <p>설정의 탈리스만 성장에서 트리를 엽니다. 난이도 완주 시 쉬움 10 TP, 보통 18 TP, 어려움 28 TP를 받아 여섯 갈래의 24개 노드를 강화합니다. 선행 노드 2단계 이상이 필요하며 최상위 노드는 선행 3단계가 필요합니다. 각 노드의 3단계 효과는 모두 누적되고 강화 비용은 단계별로 증가합니다.</p>
  <p>저장 코드에는 TP 잔액, 성장 트리, 완주 보상 지급 기록과 해금 기록이 포함됩니다. 이전 코드의 TP와 성장 단계도 이어받습니다.</p>
  <h3>필드 아이템</h3>
  <p>아이템 위로 이동해 획득하세요. 같은 효과를 다시 얻으면 시간이 갱신됩니다. 몬스터 처치 시 처음에는 1%, 이후 전장과 밀집도에 따라 감소하는 확률로 아이템이 떨어집니다. 결정이 많아지면 경험치를 가까운 결정에 합쳐 크게 표시하므로 몰이사냥 뒤에 회수하세요.</p>
  ${itemKinds.map(id=>{const it=ITEMS[id];return `<p class="guide-item"><img src="${asset('icons/'+id+'.webp')}" alt=""><span>${it.name} · ${it.effect} ${it.seconds?it.seconds+'초':''}</span></p>`}).join('')}
  <h3>스테이지</h3>
  <p>궁극마법은 포인트 소모 없이 각자의 쿨타임으로 사용하며 여러 종류를 함께 발동할 수 있습니다. 기본마법으로 생존하고 궁극마법을 조합해 몬스터를 모아 파밍하세요. 1분에 보스가 등장하고 2분에 전장이 끝납니다. 보스 격파 후 다음 전장으로 이동하거나 남은 시간 동안 파밍할 수 있습니다.</p>
  <ol class="journey">${STAGES.map(stage=>`<li><img loading="lazy" src="${asset(stage.map)}" alt="">${stage.name}</li>`).join('')}</ol>
  <div id="best-score"></div>
</dialog>
<dialog id="settings" aria-labelledby="settings-name">
  <form method="dialog"><button>닫기</button></form>
  <h2 id="settings-name">설정</h2>
  ${['배경음','효과음'].map((label,i)=>`<label>${label}<input type="range" min="0" max="100" id="${i?'sfx':'bgm'}"><output></output></label>`).join('')}
  <button id="talismans-open" class="secondary">탈리스만 성장</button>
</dialog>`;
