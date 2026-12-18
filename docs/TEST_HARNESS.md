# 테스트 하네스
## 실행
- npm ci
- npm run assets:check (23 파일 존재 검사)
- npm run test (Node.js 24 순수 TS 모델)
- npm run build (TS + Vite)
- npx playwright install chromium
- npm run test:e2e (Vite 테스트 서버 + Chromium, headless)
- 시스템 브라우저 지정: CHROMIUM_PATH 환경변수.

## 모델 검사
tests/sim.test.ts: 이동 정규화/경계, XP 및 일시정지, 서클과 융합 게이트, 각성/쿨다운, 보스 및 시간 종료, 스폰 한도/결정론적 RNG. 새 마법에 부모 조건/피해 범위/시전 서클/재시작 초기화 검사 추가.

tests/stage.test.ts는 모서리 스폰, 테스트용 후속 스테이지 연결, 초과 경험치 대기, 7개 마법의 타격 판정과 보스 경고를 검사한다. tests/full-run.test.ts는 5분간 결정을 따라 이동하며 자동으로 강화하는 봇으로 클리어와 성장 속도를 검사한다.

## 브라우저 디버그
개발 서버 URL에 ?harness=1 추가. 프로덕션 빌드에서는 제외한다. 개발자 콘솔:
    window.__NOVA_HARNESS__.snapshot()
    window.__NOVA_HARNESS__.grantXP(20)
    window.__NOVA_HARNESS__.setTime(150)
    window.__NOVA_HARNESS__.spawn('construct')
    window.__NOVA_HARNESS__.choose('star')

일반 URL에서는 객체 없음. 공개 데모 점수는 로컬 기록으로만 사용. 치팅 방지 시스템 없음. e2e/game.spec.ts는 시작/키 이동/선택/3서클/Q/일시정지/보스 등장/시간 초과 결과/재도전을 검사하고 test-results에 화면을 저장한다.

## 수동 플레이 체크리스트
- [ ] 5분 전체 플레이, 승리 및 패배 각각 끝까지 확인
- [ ] 적 190/투사체 150 최대 상황, 평균/최저 FPS와 메모리 측정
- [ ] 이동 중 업그레이드 카드 등장/선택 이후 이동 고착 없음
- [ ] 보스 경고 표시와 실제 범위/타이밍 일치
- [ ] 오디오 토글 및 탭 이동 자동 정지
- [ ] 재도전/타이틀 복귀, 최고 기록 보존
- [ ] GitHub Pages 하위 경로 새로고침 및 에셋 로드
- [ ] 화면 크기와 브라우저 확대 확인

권장 성능 목표(보장 아님): 1920×1080 PC 브라우저 적 150/탄 100에서 60FPS. 현재 프레임마다 그래픽을 다시 그리고 projectile–enemy 순회. 뷰 재사용 일부 적용. 병목 측정 후 오브젝트 풀/공간 격자/파티클 예산 도입.
