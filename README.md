# NOVA

별빛 마법사 리라와 열 곳의 전장을 잇는 PC 웹 서바이버. 전장마다 4분 안에 보스를 처치하면 바로 다음 전장으로 이동한다. 전투 시간은 최대 40분이며 강화 선택과 일시정지 중에는 시간이 흐르지 않는다.

- 별의 성소 → 달빛 숲 → 얼어붙은 호수 → 잿불 유적 → 일식의 신전 → 산호 해협 → 시계탑 옥상 → 장미 미궁 → 폭풍의 뜰 → 별의 관측소
- 공격 마법 7종 중 최대 5개 장착. 마법 레벨 5에 도달하면 다음 강화에서 같은 칸에 진화를 선택할 수 있다.
- 패시브 8종은 공격 마법과 별도로 각각 5레벨까지 키운다. 스테이지 사이에는 체력을 전부 회복하고 성장 상태와 누적 격파 수를 유지한다.

## 바로 실행 (Windows PowerShell / macOS / Linux)
Node.js 24 권장. GitHub에 올리기 전에 프로젝트 폴더에서:

    npm ci
    npm run dev

브라우저에서 http://127.0.0.1:5173 접속. 기본 포트가 사용 중이면 Vite 출력 주소 확인.
빌드된 dist/도 제공한다. Node 프로젝트 설치 없이 확인하려면 dist 폴더에서 Python 사용:

    python -m http.server 8000

http://localhost:8000 접속. index.html을 file://로 직접 열지 않는다.

### 조작
- WASD 또는 방향키로 이동하고 조준한다. 두 키를 함께 누르면 대각선으로 이동한다.
- 이동 중에는 리라 앞의 화살표 방향으로 마법을 자동 시전한다. 이동 키를 떼면 다음 시전부터 적을 자동 조준한다. 달빛 낫과 Q는 리라를 중심으로 작동한다.
- 강화 선택: 1/2/3 또는 마우스. 선택 중 게임 시간이 정지한다.
- Q: 캐릭터 레벨 8부터 별의 축복 (32초 재사용 대기, 범위 피해/소량 회복).
- ESC: 일시정지. 탭 전환 및 창 포커스 상실 시 자동 정지.
- 보스는 전장에 따라 3분 10초~3분 16초에 등장한다. 분홍색 예고가 뜨면 1초 안에 벗어난다.
- 소리는 기본으로 꺼져 있다. 소리를 켜면 VARCO Sound로 만든 전투 음악 두 곡이 번갈아 재생된다. 마법 7종과 Q는 각각 별도 효과음을 쓴다.

## 개발 하네스

    npm run assets:check
    npm run test
    npm run build
    npm run check
    npx playwright install chromium
    npm run test:e2e

Node 24 TS strip-types 기반 순수 모델 테스트 + Playwright 브라우저 스모크 테스트.
시스템 Chromium 지정은 CHROMIUM_PATH 환경변수.
개발 서버에서 /?harness=1로 열면 window.__NOVA_HARNESS__가 노출된다. 배포 빌드에서는 제외한다. 로컬 `docs/TEST_HARNESS.md` 참고.

## 배포
1. 자신이 만든 GitHub 리포지토리 main 브랜치에 소스 push.
2. Settings > Pages > Build and deployment > Source를 GitHub Actions로 설정.
3. 제공된 .github/workflows/pages.yml이 검사/빌드/정적 배포. Vite base='./' 하위 경로 대응.
4. dist만 다른 정적 호스트로 배포 가능. 별도 서버, DB, API 키, 로그인 없음.
5. 현재 [VARCO Sound 무료 플랜](https://sound.varco.ai/ko) 생성 음원은 개인적·비상업적 용도로만 사용한다. 상업화 전 음원 사용권과 호스팅 정책을 확인하고 필요하면 음원을 교체한다.

## 파일 안내
- 로컬 `docs/AGENTS.md`: Codex 작업 규칙과 검수 기준
- 로컬 `docs/GAME_DESIGN.md`: 스테이지별 규칙, 레벨과 마법 진화, 패시브
- 로컬 `docs/ASSET_GUIDE.md`: 원화와 전투용 에셋, 생성 프롬프트, 규격
- 로컬 `docs/NEXT_TASK.md`: Codex에서 가장 먼저 진행할 다음 작업
- src/data.ts: 게임 데이터
- src/sim.ts: Phaser와 분리된 순수 전투 상태/마법 처리
- src/main.ts: Phaser 화면, 입력, HUD, 소리
- public/assets/: 검사 대상 48개, 이미지 원본은 art-source
- scripts/build_assets.py: 원본 시트 분리 및 기술용 이미지/음향 생성 (Pillow 필요)
- `node scripts/export-lyra.mjs`로 리라의 8방향 원화를 게임용 WebP 시트로 변환한다. Playwright Chromium 또는 CHROMIUM_PATH가 필요하다.
- scripts/export-varco.mjs에서 VARCO 3D 플로우의 이미지 원본을 WebP로 분리한다. Playwright Chromium 또는 CHROMIUM_PATH가 필요하다.
- dist/: 빌드, 소스 수정 후 다시 생성

## 범위와 검증

현재는 한 캐릭터로 열 스테이지를 순서대로 진행한다. 중간 저장이나 스테이지 선택은 없으며 로컬 최고 격파 수만 저장한다. 검증 결과와 남은 수동 플레이 항목은 로컬 `docs/VERIFICATION.md` 참고. `docs/`는 개인 작업 문서로 Git에서 제외한다.
