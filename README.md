# NOVA · Astral Circle
별빛 마법사 리라가 1–9서클을 개방하며 초월자로 성장하는 오리지널 싱글플레이 2D 서바이버.
현재는 **5분 수직 슬라이스(v0.1.0)**: 1–3서클, 마법 7종(융합 2종 포함), 공통 강화 3종, 적 2종 및 보스 1종, 원화/SD 스프라이트, 자동 시전, 레벨업, 일시정지, 결과 화면, 로컬 최고 기록.

1스테이지 별의 성소는 2304×1536 크기이며 카메라가 캐릭터를 따라간다. 스테이지 추가 방법과 마법별 타격 범위는 GAME_DESIGN.md에 정리했다.

## 바로 실행 (Windows PowerShell / macOS / Linux)
Node.js 24 권장. GitHub에 올리기 전에 프로젝트 폴더에서:

    npm ci
    npm run dev

브라우저에서 http://127.0.0.1:5173 접속. 기본 포트가 사용 중이면 Vite 출력 주소 확인.
빌드된 dist/도 제공한다. Node 프로젝트 설치 없이 확인하려면 dist 폴더에서 Python 사용:

    python -m http.server 8000

http://localhost:8000 접속. index.html을 file://로 직접 열지 않는다.

### 조작
- WASD 또는 방향키: 이동. 자동으로 마법 시전 및 가까운 결정 흡수.
- 강화 선택: 1/2/3 또는 마우스. 선택 중 게임 시간이 정지한다.
- Q: 3서클 이후 별의 축복 (32초 재사용 대기, 범위 피해/소량 회복).
- ESC: 일시정지. 탭 전환 및 창 포커스 상실 시 자동 정지.
- 일식의 파수자 (4분 5초 등장)를 격파하고 5분 생존하면 승리.
- 소리 기본 끔. 버튼으로 원본 합성 BGM/SFX 재생.

## 개발 하네스

    npm run assets:check
    npm run test
    npm run build
    npm run check
    npx playwright install chromium
    npm run test:e2e

Node 24 TS strip-types 기반 순수 모델 테스트 + Playwright 브라우저 스모크 테스트.
시스템 Chromium 지정은 CHROMIUM_PATH 환경변수.
개발 서버에서 /?harness=1로 열면 window.__NOVA_HARNESS__가 노출된다. 배포 빌드에서는 제외한다. docs/TEST_HARNESS.md 참고.

## 배포
1. 자신이 만든 GitHub 리포지토리 main 브랜치에 소스 push.
2. Settings > Pages > Build and deployment > Source를 GitHub Actions로 설정.
3. 제공된 .github/workflows/pages.yml이 검사/빌드/정적 배포. Vite base='./' 하위 경로 대응.
4. dist만 다른 정적 호스트로 배포 가능. 별도 서버, DB, API 키, 로그인 없음.
5. 상업화 시 GitHub Pages 이용 정책 확인 후 적합한 호스트 또는 PC 패키지로 이전.

## 파일 안내
- AGENTS.md: Codex 작업 규칙과 검수 기준
- GAME_DESIGN.md: 1–9서클, 주요 마법/융합, 50분 정식판 계획
- ASSET_GUIDE.md: 원화와 전투용 에셋, 생성 프롬프트, 규격
- NEXT_TASK.md: Codex에서 가장 먼저 진행할 다음 작업
- src/data.ts: 게임 데이터
- src/sim.ts: Phaser와 분리된 순수 전투 상태/마법 처리
- src/main.ts: Phaser 화면, 입력, HUD, 소리
- public/assets/: 실사용 23개 파일, 원본은 art-source
- scripts/build_assets.py: 원본 시트 분리 및 기술용 이미지/음향 생성 (Pillow 필요)
- dist/: 빌드, 소스 수정 후 다시 생성

## 범위/한계
첫 테스트 제품이다. 완성형 40–60분 게임, 추가 일러스트, 본격 스프라이트 프레임 애니메이션, 캠페인, 글로벌 랭킹, 모바일 터치 조작은 포함하지 않는다.
4–9서클은 디자인 단계이며 실제 게임은 3서클까지만 진행한다. 밸런스/최적화는 실플레이로 개선해야 한다.

검증 결과와 제한은 docs/VERIFICATION.md 참고. 최초 실행 시 5분 실제 플레이부터 확인하기를 권한다.
