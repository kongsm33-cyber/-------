2026-11-18 15:59:57 / 전투 화면 형식 중심의 design.md 초안 작성 / design.md, prompt.txt, work-log.md / 명세가 비어 있어 요청과 첨부 이미지를 기준으로 체력·골드 및 카드 영역만 정의함
2026-11-18 16:18:51 / 전투 화면 UI 디자인 초안 작성 / design.md, prompt.txt, work-log.md / 비어 있는 명세 템플릿과 요청·첨부 이미지를 기준으로 구현 범위를 제외한 시각 형식을 정의함
2026-11-18 16:23:09 / 배경 이미지 생성 프롬프트 추가 / design.md, prompt.txt, work-log.md / 기존 색상·배치 지침을 반영하고 전투 UI와 글자 요소는 생성 대상에서 제외함
2026-11-18 16:37:48 / MVP 미완료 작업 목록 재작성 / tasks.md, prompt.txt, work-log.md / 기존 tasks.md가 없어 모든 MVP 항목을 독립 검증 가능한 단위와 Live Server 확인 기준으로 분해함
2026-11-18 16:40:52 / Phaser 실행 진입점과 전투 화면 골격 구현 / index.html, assets/styles/game.css, src/game.js, src/scenes/BattleScene.js, tasks.md, prompt.txt, work-log.md / 전체 MVP는 큰 범위이므로 첫 기반 작업만 디자인 초안과 제공된 1층 배경에 맞춰 모듈화함
2026-11-18 16:56:37 / 수학 카드 75장과 단일 전투 루프 구현 / index.html, src/game.js, src/data/mathCards.js, src/battle/BattleState.js, src/scenes/BattleScene.js, tasks.md, prompt.txt, work-log.md / MATH.md의 수치와 효과를 데이터화하고 명세의 3에너지·5드로우·적 의도·턴 종료 규칙을 전투 상태에 연결함
2026-11-18 16:59:11 / 첨부 전투 배경 이미지 반영 상태 확인 / prompt.txt, work-log.md / firstfloor.jpeg가 이미 전투 씬의 배경으로 연결되어 있고 design.md의 시각 조건과 일치함
2026-11-25 12:12:36 / 빈 전투 화면의 Phaser 로드 경로 보완 / index.html, assets/styles/game.css, prompt.txt, work-log.md / 전투 씬 구현은 존재하므로 CDN 실패 시 대체 CDN을 시도하고 실패 원인을 표시하도록 진입점을 보강함
2026-11-25 14:50:11 / 전투 화면이 보이지 않는 문제 수정 / index.html, assets/styles/game.css, src/data/mathCards.js, src/battle/BattleState.js, src/scenes/BattleScene.js, src/game.js, prompt.txt, work-log.md / 숨겨진 오류 화면이 캔버스를 덮는 CSS와 로컬 파일에서 차단되는 모듈 로드를 수정함
2026-11-25 14:51:58 / 기존 도서관 배경 표시 수정 / assets/styles/game.css, src/game.js, src/scenes/BattleScene.js, prompt.txt, work-log.md / 로컬 파일에서도 배경 이미지를 표시하도록 캔버스 배경으로 적용하고 게임 화면을 투명하게 설정함
2026-11-25 14:59:02 / 사서 플레이어와 호흡 애니메이션 추가 / index.html, assets/images/librarian.png, assets/styles/game.css, src/game.js, src/scenes/BattleScene.js, prompt.txt, work-log.md / 참고 이미지의 의상과 도서관 분위기를 살린 투명 이미지를 생성하고 플레이어 위치에 배치함
2026-11-25 15:01:46 / 사서 캐릭터의 색상과 폭 수정 / index.html, assets/images/librarian-monochrome.png, assets/styles/game.css, prompt.txt, work-log.md / 참고 이미지의 흰 코트와 회색조를 반영하고 캐릭터의 화면상 폭을 넓혀 배경과 구분함
2026-11-25 15:03:35 / 사서 이미지 비율 복원 및 좌우 반전 / assets/styles/game.css, prompt.txt, work-log.md / 기존 이미지를 유지하고 비율을 보존하며 움직임은 위치 변화로 표현함
2026-11-25 15:05:16 / 얼굴을 크게 표현한 사서 이미지 적용 / index.html, assets/images/librarian-large-face.png, prompt.txt, work-log.md / 기존 흑백 디자인을 유지하면서 작은 화면에서도 얼굴이 보이도록 캐릭터 비율을 새로 그림
2026-11-25 15:08:51 / 상단 상태 바와 손패 왼쪽 에너지 표시 / src/scenes/BattleScene.js, src/battle/BattleState.js, prompt.txt, work-log.md / 이름·체력·골드를 상단에 배치하고 에너지를 손패 옆에 강조하며 전투 보상을 골드에 반영함
2026-11-25 15:15:14 / 플레이어 체력바와 방어도·상태 아이콘 표시 / src/scenes/BattleScene.js, prompt.txt, work-log.md / 전투 상태에 따라 체력 게이지와 유효한 방어도·효과만 표시함
2026-11-25 15:22:56 / 부채꼴 손패와 최대 손패 버리기 및 더미 배치 / src/scenes/BattleScene.js, src/battle/BattleState.js, spec.md, tasks.md, prompt.txt, work-log.md / 요청한 9장 제한과 10장 선택을 명세에 기록하고 카드 수에 따른 배치를 적용함
2026-11-25 15:32:15 / 에너지 및 덱 이미지 교체 / index.html, src/game.js, src/scenes/BattleScene.js, assets/images/energy-token.png, assets/images/draw-deck.png, assets/images/discard-deck.png, prompt.txt, work-log.md / 숫자를 겹쳐 표시할 노란 에너지와 구분되는 카드 더미 이미지를 적용함
2026-11-25 15:37:26 / 턴 시작 안내 문구 제거 / src/battle/BattleState.js, src/scenes/BattleScene.js, prompt.txt, work-log.md / 일반 턴 안내만 지우고 손패 초과 등 필요한 안내는 유지함
2026-11-25 15:39:08 / 턴 종료 버튼 질감과 버림 더미 크기 조정 / src/scenes/BattleScene.js, prompt.txt, work-log.md / 기존 목재·황동 테마의 층과 음영을 더하고 버림 이미지를 비율에 맞춰 확대함
2026-11-25 15:41:10 / 버림 더미를 턴 종료 버튼 아래로 이동 / src/scenes/BattleScene.js, prompt.txt, work-log.md / 더미와 수치를 함께 배치하고 새 전투 버튼과 겹치지 않도록 조정함
2026-11-25 15:42:58 / 버림 아이콘 위에 이름과 수치 표시 / src/scenes/BattleScene.js, prompt.txt, work-log.md / 버림 상태를 아이콘과 한 묶음으로 표시함
2026-11-25 15:55:05 / 버림 더미 위치와 라벨 조정 / src/scenes/BattleScene.js, prompt.txt, work-log.md / 턴 종료 버튼 하단선과 화면 하단의 중간 높이에 오른쪽 정렬하고, 아이콘 위에 버림 수치를 표시함
2026-11-25 16:08:54 / 출시 정책 명세 추가 / spec.md, prompt.txt, work-log.md / 요청한 GitHub Pages 배포, 원스토어 SDK 연동, 일반 브라우저 정책과 광고·결제 제외만 명세 끝에 기록함
2026-11-25 16:12:58 / 원스토어 웹게임 SDK 기본 연동 / index.html, src/oneStore.js, src/game.js, prompt.txt, work-log.md / SDK 초기화 및 실제 로딩 진행과 게임 정지·재개를 연결하고 일반 브라우저 대체 경로를 유지함
2026-11-25 16:29:08 / index.html 실행 중단 원인 진단 / prompt.txt, work-log.md / 자바스크립트 문법은 정상이나 외부 SDK 초기화를 Phaser 이전에 무기한 대기하는 구조가 일반 브라우저 실행을 막을 수 있음을 확인함
