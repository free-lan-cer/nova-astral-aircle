# 테스트 하네스
## 실행
- npm ci
- npm run assets:check (33 파일 존재 검사)
- npm run test (Node.js 24 순수 TS 모델)
- npm run build (TS + Vite)
- npx playwright install chromium
- npm run test:e2e (Vite 테스트 서버 + Chromium, headless)
- 시스템 브라우저 지정: CHROMIUM_PATH 환경변수.

## 모델 검사

- tests/sim.test.ts에서 레벨별 해금, 공격 마법 5칸과 같은 칸에서의 진화, 패시브 상한, Q, 패배와 스테이지 전환, 난수와 적 상한을 확인한다.
- tests/stage.test.ts에서 전장 경계, 성장 유지, 경험치 대기, 마법과 진화의 실제 타격 및 발사 방식, 패시브 적용, 다섯 보스의 예고와 폭발을 확인한다.
- tests/full-run.test.ts에서 봇이 결정을 따라 이동하며 25분 전투를 진행한다. 시간 이동이나 보스 체력 조작 없이 다섯 전장을 통과해야 한다.

## 브라우저 디버그
개발 서버 URL에 ?harness=1 추가. 프로덕션 빌드에서는 제외한다. 개발자 콘솔:
    window.__NOVA_HARNESS__.snapshot()
    window.__NOVA_HARNESS__.grantXP(20)
    window.__NOVA_HARNESS__.setTime(245)
    window.__NOVA_HARNESS__.defeatBoss()
    window.__NOVA_HARNESS__.setTime(300)
    window.__NOVA_HARNESS__.spawn('construct')
    window.__NOVA_HARNESS__.choose('star')

setTime은 현재 전장의 시간을 바꾼다. 강화 선택 중에는 먼저 후보 중 하나를 선택한다. 일반 URL에서는 테스트 객체가 없다. e2e/game.spec.ts에서 이동, 패시브 선택, 레벨 8 Q, 일시정지, 진화, 보스 처치 후 5개 스테이지 이동, 승리, 재도전과 시간 초과 패배를 검사하고 test-results에 화면을 저장한다. 브라우저 테스트는 경험치와 보스 처치, 시간을 조작한다.

## 수동 플레이 체크리스트
- [ ] 25분 전체 플레이, 승리 및 패배 각각 끝까지 확인
- [ ] 적 190/투사체 150 최대 상황, 평균/최저 FPS와 메모리 측정
- [ ] 이동 중 업그레이드 카드 등장/선택 이후 이동 고착 없음
- [ ] 보스 경고 표시와 실제 범위/타이밍 일치
- [ ] 오디오 토글 및 탭 이동 자동 정지
- [ ] 재도전/타이틀 복귀, 최고 기록 보존
- [ ] GitHub Pages 하위 경로 새로고침 및 에셋 로드
- [ ] 화면 크기와 브라우저 확대 확인

권장 성능 목표(보장 아님): 1920×1080 PC 브라우저 적 150/탄 100에서 60FPS. 현재 프레임마다 그래픽을 다시 그리고 projectile–enemy 순회. 뷰 재사용 일부 적용. 병목 측정 후 오브젝트 풀/공간 격자/파티클 예산 도입.
