# NOVA 에셋 제작 및 관리 규칙
## 주인공: 리라 (Lyra)
젊은 성인 여성, 은빛 라벤더색 긴 머리, 청록 눈, 작은 별/청록 장식. 순백+네이비의 단정한 코트, 금색 별 자수, 짧은 케이프, 어두운 부츠. 초승달 청록 장식과 황금 별 지팡이. 차분하고 탐구적, 고결하고 온화. 주조색 #8fe8e7 / #efce86 / #15253a. 오리지널 디자인. 원화와 SD에서 색과 실루엣 유지.

## 생성 자산 및 사용 위치
| 경로 | 규격/역할 | 방식 |
|---|---|---|
| art-source/lyra-concept.png | 1024×1536 전신 원화 | built-in ImageGen |
| art-source/combat-sheet.png | 1274×1235 투명 RGBA 2×2 시트 | built-in ImageGen |
| public/assets/portraits/lyra.webp | 원화 축소 768×1152 | 기술 변환 |
| public/assets/characters/lyra.png | 256×256 투명 SD | 시트 분리/정렬 |
| public/assets/enemies/wisp.png | 192×192 | 시트 분리 |
| public/assets/enemies/construct.png | 192×192 | 시트 분리 |
| public/assets/enemies/eclipse.png | 256×256 | 시트 분리 |
| public/assets/icons/*.png | 96×96 주문·공통 강화 10종 | 기하 기호 기술 생성 |
| public/assets/effects/glow.png | 128×128 RGBA | 절차적 광원 텍스처 (확장용) |
| public/assets/audio/*.wav | 22.05kHz mono PCM, 6종 | 오실레이터 합성 |
| public/assets/icons/*.svg | 96×96 viewBox, 추가 패시브 6종 | 직접 작성한 벡터 도형 |
| art-source/{grove,glacier,embers,eclipse}.png | 각 1536×1024, 2~5스테이지 배경 원본 | built-in ImageGen |
| public/assets/maps/{grove,glacier,embers,eclipse}.webp | 각 1536×1024 | 원본을 WebP 품질 0.91로 인코딩 |
| art-source/sanctuary.png | 1536×1024 별의 성소 원본 | built-in ImageGen |
| public/assets/maps/sanctuary.webp | 1536×1024 배경, 게임에서 2304×1536 표시 | 원본을 WebP 품질 0.91로 인코딩 |

별의 성소는 한 장으로 이어지는 탑다운 야간 정원이다. 중앙 달과 나침반, 모서리 별자리, 푸른 석재와 꽃이 위치 표식이며 통과할 수 있다. 배경은 build_assets.py의 생성 대상에서 제외한다.

2~5스테이지도 같은 시점으로 만든 단일 평면이다. 달빛 숲의 새싹, 얼어붙은 호수의 눈꽃, 잿불 유적의 불사조, 일식의 신전의 금빛 일식이 중심 표식이다. 각 배경은 캐릭터와 UI 없이 그렸으며 보스는 eclipse.png 한 장을 전장별로 색을 달리해 사용한다. 패시브 SVG와 배경 WebP는 생성 스크립트가 덮어쓰지 않는다.

33개 실제 배포 파일. 원본은 art-source에 보존. 리라는 단일 포즈 스프라이트 + 좌우 반전/호흡 표현. 프레임 애니메이션은 아직 없음. 신규 포즈, 일관성 검수, 정렬 작업이 다음 단계.

## ImageGen 프롬프트 기록
1. Character art: "Original indie fantasy action roguelite game key character art, high-quality Japanese anime illustration, portrait-oriented full body adult young woman celestial mage named Lyra, elegant silver-lavender long hair with two small teal hair ornaments, pale teal eyes, white and navy modest mage coat with gold star embroidery, layered short cape, dark boots, wand topped with a glowing golden star inside a teal crescent, confident gentle expression. Celestial blue-teal and gold palette, delicate star motif, clean designed silhouette, no text and no logos, neutral pale misty celestial background, game character design ready for reference, polished commercially original aesthetic."
2. Combat sheet: "A single transparent sprite asset sheet for an ORIGINAL top-down indie fantasy survivor game. EXACTLY 4 separate equally spaced objects in a strict 2 by 2 grid, each fully isolated inside its own quadrant, generous clear transparent margins, no extra marks or shadow crossing quadrants. Top left: cute clearly adult chibi anime female celestial mage in three-quarter front view, silver-lavender long hair, teal eyes, white-navy modest mage coat with gold star embroidery, dark boots, small teal crescent wand with golden star, standing, head/body readable at 64 pixels. Top right: cute dark purple floating round shadow wisp with glowing violet eyes and pointed horns. Bottom left: teal crystalline armored spider-like construct with gold core. Bottom right: large original ominous blue-indigo crescent eclipse guardian orb with bronze horns and golden eye. Consistent refined 2D hand-painted game graphics, clean crisp silhouettes, soft outlines, no letters, no labels, no decorative border, true transparent alpha background. Four non-overlapping assets, full visible outlines, strong readability."

## 후속 에셋 프롬프트 템플릿
입력: art-source/lyra-concept.png, public/assets/characters/lyra.png. 디자인 참고용 지정.
"Keep the same original adult celestial mage Lyra, same face, hair, costume palette and crescent-star wand. One clean full-body chibi 3/4 front standing/walking pose, no text, isolated on true transparent alpha, consistent silhouette and camera angle, centered with padding, crisp readability at 74 px. Pose: [idle/walk/cast/awakened]."
256×256 동일 프레임, 발 위치/중심점 고정, 동일 확대 비율. ~74px 표시. 걷기 4프레임 제작 후 중심점/크기/알파 테두리 검사. 방향 2종 대신 flipX 유지. 공격 모션은 몸과 효과 분리. 3/6/9서클 각성 원화 추가 시 정체성 고정.

## 기술 준비
    python -m pip install pillow
    python scripts/build_assets.py
    npm run assets:check
스크립트는 새 그림을 생성하지 않는다. 기술 정규화/기하 아이콘/광원/합성 소리를 재현하며 현재 에셋을 덮어쓴다. 새 입력 시트는 컷 위치 확인 후 수정. 제3자 리소스 무단 복사 금지, 공개 전 권리/배포 조건 확인.
