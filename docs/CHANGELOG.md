# Changelog
## 0.1.0 — 2026-12-18
- 오리지널 성인 마법사 리라와 적 스프라이트 시트, 22개 리소스.
- Phaser 3.90.0 기반 정적 웹 게임 5분 MVP.
- 1–3서클, 마법 7종(융합 2종 포함), 공통 강화, Q 각성, 보스/성공·실패/재시작/로컬 최고 점수.
- Node pure model tests / Playwright smoke harness / GitHub Pages deploy workflow.
- 4–9서클은 계획. 5분 전체 수동 밸런스 플레이와 GitHub Pages 실배포는 미완료.
- 후기 검증: 에셋 22개, 단위/전체 모델 테스트 7개 및 브라우저 smoke 1개 통과. XP 성장 곡선 완화, 원화 위치와 PC 뷰포트 크기 조정. 상세 docs/VERIFICATION.md.

## 2026-12-18 초기 Pages 배포 사전 검증
- assets:check 22개 통과, check 모델 테스트 7개 및 프로덕션 빌드 통과.
- 설치된 Edge Chromium으로 E2E 1개 통과: 시작, 이동, 레벨업 선택, 3서클/Q, 일시정지, 보스 표시. UI 수동 시각 점검 및 결과 화면은 미확인.
- workflow는 main push → 검사/빌드 → dist 업로드 → Pages 배포 구성. Vite base는 상대 경로.
- 실제 Pages URL은 HTTP 404 응답. 배포 후 실서비스 에셋/새로고침/플레이 재검증 필요.
- 번들 크기 경고(약 1.23 MB)는 빌드 실패가 아님. 공개 URL harness=1 테스트 훅 노출은 정식 공개 전에 dev 플래그 적용 필요.

