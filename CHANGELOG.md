# Changelog

모든 의미 있는 코드베이스 및 런타임 변경 이력을 기록한다.

## 버전 규칙 (`a.b.c`)

- **변화 없음:** 코드베이스·런타임 수정이 없는 변경(문서, 에이전트 설정, 가이드라인 등)은 버전을 올리지 않는다.
- **Patch (`c++`):** 수직 슬라이스 1건 구현 완료 시.
- **Minor (`b++`, `c=0`):** 엔드유저 입장에서 의미 있는 행동 변화나 경험 변화가 드러날 때.
- **Major (`a++`, `b=0`, `c=0`):** 메이저 릴리즈 변경 시.

현재 런타임 기준 버전은 `0.72.10`이다.

## [Unreleased]

- [S95 소개 표정 대조](docs/review/S95.md) 추가. 얼굴·렌즈·실행 파일과 버전을 유지한다.
- [01 재인수 명세](docs/review/isol-reacceptance.md) 추가. 원래 사선과 주행 재검수 범위만 정리했다. 런타임 변경 없음.

## [0.72.10] - 2026-12-28

### [출발 준비와 일시정지](docs/review/S101.md)

- 불러온 선수와 장비만 센다. 필수 파일·경기장·출발 화면의 준비 실패를 구분하고 개러지에서 대체 모델과 누락된 코스를 안내한다.
- 새로고침과 무음 직선 링크에서 개러지 오디오를 미리 요청하지 않는다. 기록을 보존한 중단과 ESC 재개, 결승과 중계 복귀를 점검했다.

## [0.72.9] - 2026-12-28

### [한이솔의 전경과 뒤팔](docs/review/S100.md)

- 실거리 질주에서 발끝이 떨어질 때까지 가슴을 앞으로 싣고 팔꿈치를 더 일찍 열어 뒤로 민다. 앞손은 볼 바깥으로 작게 접는다.
- 01.100.1 편집 원본·동작표·GLB와 관절 반복 검사를 갱신했다. 얼굴과 의상, 구판과 직선 동작은 유지했다.

## [0.72.8] - 2026-12-28

### [한이솔의 양팔이 보이는 추격](docs/review/S99.md)

- 실거리에서 앞이 트이고 고속으로 달릴 때 낮은 후방 시점을 선수 뒤로 좁힌다. 근접 경합과 추종의 시점을 유지한다.
- 양손과 정강이의 실제 투영 및 기본 추격에서 추월·가속·신사 뒷길·막판 회복을 확인했다.

## [0.72.7] - 2026-12-28

### [곡선에서 앞발 회수와 착지](docs/review/S98.md)

- 실거리 한이솔의 접점을 해당 틱 중간에 실제로 도달한 차로와 진행각에서 정한다. 가속 중에도 밑창을 일찍 당겨 곡면을 따라 낮춘다.
- 구판과 독립 직선의 키를 유지한다. 실거리의 양발 네 걸음과 정상 속도 전신을 대조했다.

## [0.72.6] - 2026-12-28

### [근접 추월과 다음 걸음 중계](docs/review/S97.md)

- 실거리판 하이라이트에서 서로 다른 갈래에서 일어난 순위 변동을 어깨 경합으로 고르지 않는다. 같은 길에서 같은 상대가 1초 안에 다시 앞서면 다음 한 걸음까지 보여 준다.
- 구판 편집과 최종 순위·전체 중계·기존 렌즈·기록을 유지한다.

## [0.72.5] - 2026-12-28

### [분기의 물막과 발밑 경계](docs/review/S96.md)

- 해안 신사 실거리판에서 본선과 지름길의 재질이 바뀌어도 같은 경계선을 쓴다. 절벽의 잔디·흙길이 아스팔트와 겹치던 톱니와 신사 수막의 흙길 침범을 없앴다.
- 난간과 발이 닿을 바닥은 두 길을 모두 덮는다. 구판, 신판 진행선·조작 폭·순위·기록은 유지한다.

## [0.72.4] - 2026-12-28

### [05와의 추월과 되받기](docs/review/S94.md)

- 실거리 8인전에서 앞선 선수에게 다가가면 눈과 턱이 순서대로 돌아온다. 같은 쪽에서 다시 따라잡힐 때는 다음 지지에서 골반과 반대 무릎, 어깨로 반응한다.
- 해안 신사 실주에서 429틱과 470틱의 순위 교차를 확인했다. 경기 판정, 기존 대회와 다른 선수의 모델은 유지한다.

## [0.72.3] - 2026-12-28

### [분기 시야와 거리 표시](docs/review/S93.md)

- 실거리판 본선과 지름길에 걸쳐 있던 섬·주택·요트·화단·도리이와 등불을 옮겼다. 도로가 포개지는 곳의 안쪽 난간을 잘라 통행로를 열었다.
- 마지막 100 m 안내와 HUD가 같은 시각의 본선 거리를 쓰도록 조정했다. 결승 전에는 진행률이 100%가 되지 않는다.

## [0.72.2] - 2026-12-28

### [출발과 재가속, 머리와 옷의 반응](docs/review/S92.md)

- 실거리판 첫 지지와 다음 발을 잇고, 추종에서 벗어날 때 몸이 갑자기 일어서던 현상을 줄였다. 탈진에서 회복할 때 발을 먼저 되감는다.
- 머리·리본·후드·옷단이 몸의 가속, 세계 중력과 바람에 각기 다른 시차로 반응한다. 후드와 허벅지에 맞춰 포니테일과 앞주름에 여유를 둔다.

## [0.72.1] - 2026-12-28

### [한이솔의 발끝 이탈과 실거리 중계](docs/review/S91.md)

- 실거리판 오르막에서 발끝이 갑자기 뜨던 순간을 바로잡고, 앞이 트이면 추격 각도를 넓혀 무릎을 보이게 했다.
- 마지막 100 m 안내 도중 ZONE이 시작돼도 끝음절과 박차기 기합을 들을 수 있다. 기존 대회와 저장은 유지한다.

## [0.72.0] - 2026-12-28

### 01.90.1 · [개러지에서 고르는 해안 신사 실거리 8인전](docs/review/S90.md)

- 기존 두 대회와 직선 시안을 유지하고 612 m 선택 경기와 별도 기록을 추가했다. 커브·경사·횡이동에 실제 이동 거리를 쓰며, 추종·AI·보폭·발소리·HUD와 재생이 같은 경기 단위를 따른다.
- 한이솔의 앞손과 뒤꿈치 회수, 착지 직전 감속을 새 Race 클립에 담았다. 기존 조형·표정·클립과 다른 선수의 모델은 유지한다.
- 실제 77.33초 완주, 하이라이트와 기록 복귀를 확인했다. 지지 이탈 경계의 높이 변화, 후방 무릎 가림, ZONE 직전 중계 음성의 끝이 끊기는 사례는 후속 교정한다. 최종 인수는 보류한다.

## [0.71.1] - 2026-12-28

### 01.89.1 · [직선 착지 접근과 팔의 통로](docs/review/S89.md)

- #201 직선 시안의 착지 직전 감속, 앞손 경로와 낮은 추격 시점을 국소 수정했다. 기존 일반 경기 규칙과 동작은 유지한다. 시연 및 저장 불변을 확인했으나 질주 자연스러움의 최종 인수와 실거리 경기 통합은 미완료다.

## [0.71.0] - 2026-12-28

### 01.88.1 · [한이솔 원래 사선과 직선 주행 시안](docs/review/S88.md)

- #209 소개의 원래 사선과 화각을 복원하고 광대 아래에서 턱끝으로 이어지는 옆면과 선을 함께 조정했다. 표정별 입 모양과 눈 위치는 유지했다.
- #201 한이솔에게 정속 전신 동작 `Straight`를 추가했다. 발을 뒤로 끌어내리고 반대쪽 무릎이 지나갈 때 팔꿈치와 손이 차례로 돌아선다.
- #202 개러지에서 1대1 직선 시안을 열 수 있다. 실제 10.5 m/s 주행과 기존 경기의 등속 설계값을 분리해 표시한다. 대회 속도·밸런스·고스트·기록은 유지한다. 거리 정책과 사람의 인수는 미결이다.

## [0.70.1] - 2026-12-28

- #213 · #214의 실행 버전 표시를 #208 후보에 반영했다. 기존 S87의 한이솔 01.87.1과 경기 동작은 그대로 유지한다.

## [0.70.0] - 2026-12-28

### [S87](docs/review/S87.md) · 01.87.1 플레이 후보, 인수 전

- 발 근처 도로를 구부리던 보정을 걷어냈다. 고정 코스와 접지·자국이 하나의 표시 거리를 쓰며 경기 거리·순위 규칙은 유지한다. 01의 지지와 회수, 전경 자세, 팔의 시차, 경합 직후 하중을 다시 만들었다.
- 출발 클로즈업에서 볼 아래가 넓어 보이던 구도를 조절했다. 얼굴 메시와 표정은 보존했다.
- Esc로 경기를 멈추고 기존 음량과 움직임 감소 설정을 바꾸거나, 중단을 확인한 뒤 메인 메뉴로 돌아갈 수 있다.
- 처음 열 때와 레이스 진입 시 실제 준비 단계와 로딩 막대를 표시한다. 준비 실패 시 다시 시도할 수 있다.

**[2026-12-28 사용자 재검수](docs/review/isol-motion-reassessment.md) 우선** · 01 한이솔의 조형·얼굴·의상은 채택하고 주행 모션 합격은 철회한다. 실제 사람 같은 자세와 동작, 역동적인 질주감, 지정 우마무스메 달리기 포즈 참조가 모두 필요하다. S76–82 (#193–199)는 보류다. 01 모션 재인수 후 사용자의 새 확인까지 02–08 제작·확대·재개 금지.

### 01 주행 재제작 · 인수 전
- [S83](docs/review/S83.md)에서 01.83.1 동작 원본과 선 출발·주행 시트를 새로 작성했다. 얼굴·체형·의상은 유지했다.
- S84에서 01의 착지와 발소리가 같은 주기를 쓰게 했다. 경기 미터와 모델의 지지 거리를 분리했다. 실제 코스 좌표의 차이도 함께 표시한다.
- S85에서는 01.85.1에 전신 제동 동작을 추가했다. 피로와 가속·대열의 영향이 지지발과 골반을 거쳐 상체로 전달되고, 결승에서는 각자의 통과 보폭과 걸음 시점을 이어간다.
- [S86](docs/review/S86.md)의 01.86.1에서는 나란히 달리는 상대의 거리와 접근 방향에 따라 받치는 다리·무릎·흉곽·팔의 힘을 이어 준다. S75 단일 중계와 05는 유지했다.

### 문서와 작업 절차
- [v0.69.0 독립 감사](docs/review/isol-069-audit.md)에서 내부적으로 채택한 한이솔의 주행 판정은 이후 사용자 재검수로 철회했다.
- [v0.68.0 독립 감사](docs/review/isol-068-audit.md)에서 재역전 중계의 두 선수 연출을 #189로 등록했다.
- [v0.66.0 한이솔 독립 감사](docs/review/isol-066-audit.md)에서 기본 추격과 재역전 중계를 후속 #184·185로 분리했다.
- [한이솔 경기 화면 재감사](docs/review/isol-063-audit.md)와 후속 #177–179를 등록했다. 런타임과 버전은 유지한다.
- [01 원화 기반 리빌드](docs/review/isol-from-scratch.md)에서 [S58 마스터](docs/review/isol-s58.md)와 [S59 상세 시트](docs/review/isol-s59.md)의 비공개 식별자, 수정 이력과 정적 검수를 기록했다. 이전 S52–57은 사용자 결정으로 기각됐다.
- [2차 전문가 의견](docs/review/expert-feedback-2.md)과 [한이솔 단독 재설계](docs/review/isol-rebuild.md)를 S52–S57 (#138–#143)으로 등록했다. 등록 시점의 런타임 버전은 v0.58.0이다. [제작 기록](docs/review/isol-progress.md)을 이어간다.
- [v0.57.0 일반 레이스 11차 감사](docs/review/race-audit-11.md)에 이솔과 아오이의 뒤팔 궤적 개선 과제 #134를 기록했다.
- [10차 전문가 의견과 8인 제작 계획](docs/review/cast-art-10.md)을 S44–S50 (#120–#126)으로 등록했다. 기획 문서 등록 당시에는 버전을 유지했다. [실제 구현과 검수](docs/review/S50.md)는 v0.51.0–v0.57.0에 반영했다.
- [v0.50.0 일반 레이스 9차 감사](docs/review/race-audit-09.md)에 한이솔의 우승·8위 감속과 결과 표정을 비교했다.
- [v0.49.0 일반 레이스 8차 감사](docs/review/race-audit-08.md)에 한이솔의 호흡 표현 #115와 달리기 비교를 기록했다.
- [v0.49.0 일반 레이스 7차 감사](docs/review/race-audit-049.md)에 감속 중 05의 추월 방향과 속도판 가림을 기록했다. 신규 이슈는 없다.
- [v0.48.0 일반 레이스 6차 감사](docs/review/race-audit-048.md)에 탈진 뒤 잔디 재추격과 ZONE 입력 안내 #109를 기록했다.
- [v0.47.0 일반 레이스 5차 감사](docs/review/race-audit-047.md)에 #103 종료 확인과 스퍼트·도움말 입력 충돌 #106을 기록했다.
- [v0.46.0 일반 레이스 4차 감사](docs/review/race-audit-046.md)에 팔·접지·머리카락·후류의 연속 관찰과 #103을 기록했다. 런타임 변경은 없다.
- S24 이후 [S25~S35](docs/03-roadmap-qa-strategy.md#s25-이후-제작-순서)와 GitHub #70~#80을 등록했다. Blender 조형·수작업 질주, 독립 두 안의 비교와 AI 자율 판정을 우선한다. 구현 및 버전 변경은 없다.
- v0.14.3 감사에 따라 기획·시청각 명세·검수표·에이전트 스킬을 개편하고 [다음 24개 슬라이스](docs/03-roadmap-qa-strategy.md)를 등록했다. 런타임 변경과 버전 인상은 없다.

## [0.69.1] - 2026-12-28

- #213 개러지에 앱 버전, 한이솔 리비전과 실행 코드의 소스 커밋을 표시한다. 브랜치, 분리된 HEAD, 로컬 변경을 구별하며 Git 정보가 없으면 식별 불가로 안내한다.

## [0.69.0] - 2026-12-28

- **S75 · 이솔과 카이의 재역전 중계** (#189). 분할 화면과 측정선을 걷어내고 같은 난간 앞에서 두 선수의 팔과 표정을 함께 보여준다. 상대가 곧바로 자리를 되찾으면 후방 제목도 ‘재추격’으로 바뀐다. [첫 경합과 497틱의 육안 동률](docs/review/S75.md)

## [0.68.0] - 2026-12-28

- **S74 · 01과 05의 재역전 중계** (#185). 같은 노면에서 오른쪽으로 달리는 두 몸통과 이솔의 얼굴을 함께 보여준다. 옆 간격이 벌어지면 시선이 먼저 앞으로 돌아오고 턱과 호흡이 뒤따른다. [정속 경합과 497틱의 판독 한계](docs/review/S74.md)

## [0.67.0] - 2026-12-28

- **S73 · 기본 추격에서 밀고 풀리는 한이솔의 첫 보폭** (#184). 지지발에 맞춰 골반과 반대 어깨가 돌아가고, 탈진하면 팔과 뒤꿈치가 낮아진 뒤 머리와 옷이 따라온다. [정속에서 같은 쪽 발을 접은 가속과 탈진, 근접 한계](docs/review/S73.md)

## [0.66.0] - 2026-12-28

- **S72 · 한이솔의 시선과 호흡** (#179). 소개에서 웃음을 거두고 출발을 준비한다. 상대를 따라잡을 때 눈이 먼저 움직이며, 기존 중계에서 두 선수의 발과 이솔의 반응을 함께 볼 수 있다. 탈진과 결승 뒤에는 눈꺼풀과 입, 손과 어깨가 다른 박자로 풀린다. [8위 실주와 일반 추월 중계, 확인하지 못한 장면](docs/review/S72.md)

## [0.65.0] - 2026-12-28

- **S71 · 한이솔의 발 디딤과 가속** (#178). 지지발이 앞꿈치로 구를 때 골반과 반대 어깨, 손끝이 차례로 돌아오도록 다듬었다. 골반과 발목을 따라 코너 탈출과 ZONE의 바람이 흐르고, 01 추격에서 앞 주자의 속도선을 짧게 했다. [접지와 기류, 뒤축의 겹침](docs/review/S71.md)

## [0.64.0] - 2026-12-28

- **S70 · 한이솔의 기본 추격 화면** (#177). 가까운 선수가 앞을 가릴 때 시야를 조정하고 잔디와 수목의 명암을 낮췄다. 다발과 리본의 곡선, 겹쳐 입은 후드와 조끼, 랩과 허리 장식이 보폭과 방향 전환을 따라 움직인다. [장면별 판독과 남은 겹침](docs/review/S70.md)

## [0.63.0] - 2026-12-28

- **S69 · 한이솔의 새 경기 모델** (#161). 개러지와 출발 소개, 실주, 결승과 하이라이트에 같은 01을 연결했다. 눈과 입, 옷의 겹과 뒤로 날리는 머리·리본, 네 켤레의 접지와 코너의 상체 동작을 바꿨다. 02–08, 기록과 규칙, 카메라, 입력과 오디오는 유지한다. [제작과 검수](docs/review/S69.md)

## [0.62.9] - 2026-12-28

- **S68 · 한이솔의 새 리그와 동작** (#160). S67 원본에 맞춘 스킨과 표정, 손과 몸의 키, 옷·머리·리본의 반응을 별도 Blender 파일에 담았다. 추월 자세, 지면과 어깨 교정, 실제 속도 영상을 검수했다. 라이브 선수 교체는 S69에 남아 있다. [제작과 검수](docs/review/S68.md)

## [0.62.8] - 2026-12-28

- **S67 · 이솔의 정적 전신과 질주 자세** (#159) — 중립 전신과 원화 방향의 한 장면을 Blender에서 조립했다. 팔·손·손목 장식을 다시 맞추고 소매 틈과 후면의 헤어 뭉침을 고쳤다. 게임은 그대로다. [제작과 검수](docs/review/S67.md)

## [0.62.7] - 2026-12-28

- **S66 · 이솔의 랩·쇼츠·소품·신발** (#158) — 허리와 손목 장식, 양말, 기본화와 장비 세 켤레를 분리 제작했다. 왼발 안쪽 별의 근거와 신발 속 발등을 교정했다. 정적 제작물이며 게임은 그대로다. [제작과 검수](docs/review/S66.md)

## [0.62.6] - 2026-12-28

- **S65 · 이솔의 이너와 후드 조끼** (#157, #155). 가슴판·소매·조끼·안감·여밈을 따로 만들고 후드 위로 포니테일 두 끝을 다시 잡았다. 01의 정적 Blender 원본이며 출시 게임의 로딩과 동작은 유지한다. [제작과 검수](docs/review/S65.md)

## [0.62.5] - 2026-12-28

- **S64 · 이솔의 전신 체형과 사지** (#156) 목 아래에서 손끝과 발끝까지 신규 원본 15개를 만들었다. 손가락 사이의 틈과 무릎의 짧은 음영을 수정하고 머리와 조립한 5방향 비례를 확인했다. 게임은 변경하지 않았다. [제작과 검수](docs/review/S64.md)

## [0.62.4] - 2026-12-28

- **S63 · 높은 포니테일과 리본, 머리핀** (#155) 앞머리와 귀 옆의 층, 뒤쪽 묶음과 끝 갈래, 리본 양쪽과 두 핀을 신규 제작했다. 다섯 각도와 세 표정을 대조해 다발 사이의 틈과 앞머리 반사를 교정했다. 정적 Blender 원본이며 게임은 그대로다. [제작과 검수](docs/review/S63.md)

## [0.62.3] - 2026-12-28

- **S62 · 이솔의 코와 입, 표정 원형** (#154) — 새 헤드의 입구와 구강·치열·혀를 맞추고, 눈꺼풀과 볼까지 변하는 아홉 표정과 세 중간 형상을 직접 편집 가능한 Blender 원본으로 만들었다. 게임의 01과 02–08은 그대로다. [제작과 검수](docs/review/S62.md)

## [0.62.2] - 2026-12-28

- **S61 · 신규 눈과 눈매** (#153) 안와와 관자 접합을 고치고 흰자·홍채·반사·위아래 눈꺼풀·아이라인·속눈썹·눈썹을 나눠 제작했다. 정적 Blender 원본만 변경했다. [제작과 검수](docs/review/S61.md)

## [0.62.1] - 2026-12-28

- **S60 · 신규 두상·귀·목** (#152) 빈 Blender 파일에서 시작해 안와와 입 루프, 얼굴 노멀, 귓바퀴와 목 접합부를 만들었다. 사선의 하관과 코 아래를 다시 조형하고 볼과 목의 붉은 음영을 줄였다. 정적 제작 원본만 변경했다. [제작과 검수](docs/review/S60.md)

## [0.62.0] - 2026-12-27

- **S55 · 포니테일과 두 갈래 리본** (#141) 이솔의 높은 매듭 아래 장단 다발과 가는 끝을 나누고, 코너와 감속에서 두 리본이 서로 다른 속도로 휘어 돌아오게 했다. [제작과 검수](docs/review/S55.md)

## [0.61.0] - 2026-12-27

- **S54 · 후드와 사선 랩 경기복** (#140) 이솔의 후드, 짧은 재킷, 벨트와 날개 참, 안감을 댄 겹단을 각각 만들었다. 무릎이 들릴 때 앞주름이 접히고 뒤쪽 단과 파우치가 다른 속도로 따라온다. [제작과 검수](docs/review/S54.md)

## [0.60.0] - 2026-12-27

- **S53 · 한이솔의 눈매와 열린 웃음** (#139) 우승 뒤 숨을 내쉬며 활짝 웃는 동안에도 볼과 눈꺼풀이 맞물린다. 지친 숨과 웃음에 서로 다른 턱과 치열을 적용했다. [제작과 검수](docs/review/S53.md)

## [0.59.0] - 2026-12-27

- **S52 · 한이솔 전용 얼굴 조형과 빛** (#138) 밝은 볼과 짧은 코 옆선이 움직여도 이어지도록 두상과 입·눈의 변형 루프, 전사 노멀과 명암을 함께 바꿨다. [제작과 검수](docs/review/S52.md)

## [0.58.0] - 2026-12-27

- **S51 · 어깨에서 손끝까지 이어지는 뒤팔의 회수** (#134) 여덟 선수의 뒤팔 궤적을 각자 다시 잡았다. 이솔은 길게 뻗은 뒤 손을 말아 올리고 아오이는 무릎 바깥에서 짧게 당긴다. [교차와 마지막 질주](docs/review/S51.md)

## [0.57.0] - 2026-12-27

- **S50 · 밀집 추월과 중계에서도 이어지는 개인차** (#126) 여덟 선수의 경기 ID와 전용 리그를 묶고 뒷머리·겉옷의 빛과 팔치기 박자를 나눴다. 출발과 추월에서 가려진 선수를 다시 찾고 하이라이트에서 같은 시선과 반응을 확인했다. [출전표·가림과 중계](docs/review/S50.md)

## [0.56.0] - 2026-12-27

- **S49 · 머리부터 옷단까지 이어지는 경기복과 바람** (#125) 등판부터 옆선까지 각자 다른 안감과 주름, 고정구를 재단했다. 머리와 옷단이 추종·이탈·감속에 서로 다른 시점으로 반응한다. [재단과 바람](docs/review/S49.md)

## [0.55.0] - 2026-12-27

- **S48 · 주법마다 다른 반발과 결승 뒤 이완** (#124) 8인의 네 Action에 발 회수와 골반 이동, 쇄골부터 손목까지의 반동을 따로 키잉했다. 결승 뒤 어깨·손과 시선은 각자 선을 넘은 시각에 맞춰 풀린다. [주법과 결승 검수](docs/review/S48.md)

## [0.54.0] - 2026-12-27

- **S47 · 첫 발과 팔치기에서 유연한 관절과 손** (#123) 여덟 체형의 쇄골 경사·팔꿈치·무릎 위치와 접히는 면을 함께 조정했다. 손목 회전과 엄지 이완에 시차를 두고 손가락 뿌리를 이었다. [관절과 손](docs/review/S47.md)

## [0.53.0] - 2026-12-27

- **S46 · 추격의 호흡부터 결승의 감정까지** (#122) 전원의 입술 접촉과 입 안 반사를 두상별로 맞추고 가슴과 날숨, 추월에 답하는 시선, 감속의 미소와 피로를 분리했다. [경기 중 호흡과 감속](docs/review/S46.md)

## [0.52.0] - 2026-12-27

- **S45 · 눈매와 홍채로 구별되는 여덟 얼굴** (#121) 눈 사이와 볼·턱·눈꺼풀을 각 두상에 맞춰 바꾸고 갈라지는 속눈썹과 여덟 가지 홍채의 위 그늘·아래 반사를 감김과 시선에 묶었다. [눈매와 홍채](docs/review/S45.md)

## [0.51.0] - 2026-12-27

- **S44 · 조명 속에서 살아나는 얼굴과 전신 윤곽** (#120) 고개가 돌아가도 코와 볼의 그늘이 얼굴을 따른다. 피부는 가는 적갈색, 모발과 옷은 선수마다 다른 배색으로 가장자리를 마무리하고 무릎 뒤의 붉은 띠를 걷어 냈다. [숲길과 해안 추월](docs/review/S44.md)

## [0.50.0] - 2026-12-27

- **S43 · 한이솔의 눈매와 한 호흡** (#115) 청록빛 눈의 바깥 각과 볼에서 턱으로 이어지는 선을 부드럽게 다듬었다. 출전 소개와 마지막 질주에서 숨을 모을 때 입술이 잠깐 닿고, 깊게 열 때만 입 안 아래쪽이 따뜻하게 밝아진다. [두상과 호흡 비교](docs/review/S43.md)

## [0.49.0] - 2026-12-27

- **S42 · 탈진 회복과 ZONE 재입력** (#109) ZONE이 완충돼도 탈진 중에는 ‘회복 중’이 표시된다. 회복할 때까지 스퍼트를 누르고 있으면 ‘떼고 다시 누르기’가 뜨고, 손을 떼면 Space 안내가 나온다. [해안 재추격과 발동 시점](docs/review/S42.md)

## [0.48.0] - 2026-12-27

- **S41 · 도움말과 스퍼트 입력 분리** (#106) 마우스로 도움말을 닫은 뒤 Space로 스퍼트하거나 ZONE을 발동해도 메뉴가 다시 열리지 않는다. Tab으로 선택한 버튼에 초점 테두리가 보이며 Space로 버튼을 눌러도 스퍼트가 시작되지 않는다. [해안 조작과 키보드 초점 확인](docs/review/S41.md)

## [0.47.0] - 2026-12-27

- **S40 · 발걸음을 따라 흐르는 ZONE 후류** (#103) 청록빛이 양발의 움직임에 맞춰 뒤로 흘러가고 조향과 속도에 따라 방향과 길이가 바뀐다. ZONE이 끝날 때는 발 주변부터 빛이 걷히고 남은 꼬리가 사라진다. [해안 돌파와 재역전 비교](docs/review/S40.md)

## [0.46.0] - 2026-12-27

- **S39 · 추종과 돌파가 끝난 뒤의 안내** (#100) 상대를 놓치거나 돌파가 끝나면 이전 방향·거리·충전량과 A/D 안내가 바로 사라진다. 다시 추종하면 새 상대의 정보만 표시한다. [해안 재역전·이른 이탈·노을항 검증](docs/review/S39.md)

## [0.45.0] - 2026-12-27

- **S38 · 조작 중 선두 진입 실황** (#97) 먼 선두 교체에는 추종 안내를 그대로 두고, 한이솔이 추월해 1위를 지키면 “한이솔, 선두로!”가 한 번 뜬다. ZONE 기합에 자리를 내주고 선두를 잃으면 바로 거둔다. [해안·노을항 비교와 검증](docs/review/S38.md)

## [0.44.0] - 2026-12-27

- **S37 · 단독 결승 직선의 마지막 질주** (#93) [해안 하이라이트](https://github.com/SaehwanPark/project-stride/blob/230451b3c17ea7b93ea40a26d617c6bb923912e5/docs/review/s37/last-drive.mp4)에서 결승선을 앞둔 한이솔의 시선과 팔을 1.6초 동안 앞에서 보여준다. 접전이면 기존 후방과 측면 판정 구도를 유지한다. 중계 길이와 조작 카메라는 그대로다. [구도·연기 비교와 검증](docs/review/S37.md)

## [0.43.0] - 2026-12-27

- **S36 · 연속 추월과 재역전 중계** (#94) [해안 하이라이트](https://github.com/SaehwanPark/project-stride/blob/230451b3c17ea7b93ea40a26d617c6bb923912e5/docs/review/s36/breakthrough.mp4)에서 여러 명을 연달아 제치면 시작 순위와 현재 순위가 함께 보인다. 같은 상대가 곧바로 되받으면 등번호와 내 순위를 따로 표시한다. [중계 바 비교와 검증](docs/review/S36.md)

## [0.42.0] - 2026-12-27

- **S35 · 두 대회의 빛과 노면, 고스트와 중계** (#80) [해안 신사](https://github.com/SaehwanPark/project-stride/blob/230451b3c17ea7b93ea40a26d617c6bb923912e5/docs/review/s35/coast-tour.mp4)의 낮과 [노을항](https://github.com/SaehwanPark/project-stride/blob/230451b3c17ea7b93ea40a26d617c6bb923912e5/docs/review/s35/harbor-tour.mp4)의 역광에서 손·머리·옷의 그늘과 밑창 아래 그림자를 조정했다. 계단 합류부와 지름길 표식을 고치고 얕은 물의 물보라와 발소리, 관중석의 방향별 응원을 더했다.
- 네 러닝화를 개러지에서 비교하고, 출전 장비와 완주 동작을 결과에서 다시 본다. 새 PB 고스트는 당시의 주법과 신발을 착용한다. [추월 하이라이트](docs/review/S35.md#zone에서-따라잡은-주자들의-순서)는 8인 대열의 선후와 옆에서 본 전체 보폭을 이어 보여준다.

## [0.41.0] - 2026-12-26

- **S34 · 여덟 명의 출발선** (#79) 03~08번에 선수마다 다른 체형, 머리, 복장, 준비 동작과 세 가지 질주 동작을 적용했다. 추월 때 서로 길을 내주고 결승선 뒤까지 자기 신발로 감속한다. 계단과 지름길의 합류부에서 발과 골반이 튀던 현상도 고쳤다. [여덟 선수의 식별표와 경기 영상](docs/review/S34.md)

## [0.40.0] - 2026-12-26

- **S33 · 해안 추월과 ZONE** (#78) 추종 중 두 선수의 발과 진행선을 남기고, 02가 추격을 알아차리며 어깨를 여는 반응을 더했다. 하이라이트가 추종·이탈·역전·ZONE을 한 흐름으로 다시 보여준다. 놓쳤다가 되찾은 추종은 별도 재추격 장면이 된다. 뒤집힌 순위 알림과 좁은 창 HUD 겹침도 고쳤다. [S33 제작과 검증](docs/review/S33.md)

## [0.39.0] - 2026-12-26

- **S32 · 아오이 스칼렛** (#77) 단발과 민소매, 짧은 골반과 강한 다리, 먼저 회수하는 팔을 가진 두 번째 Blender 선수를 적용했다. 주자별 준비·세 주법·호흡과 신발을 분리하고, 라이벌이 플레이어에게 추월 공간을 내줄 때 실제 지지점까지 옮긴다. 01의 대기 중 손과 바지가 겹치던 문제도 고쳤다. [S32 제작과 검증](docs/review/S32.md)

## [0.38.0] - 2026-12-26

- 한이솔이 코너에서 바깥발로 버티고 앞선 선수를 살피며, 추월과 ZONE에서 다른 박자로 몸을 편다. 스퍼트·탈진·회복과 결승 후 승패 반응을 전신과 표정에 연결하고 감속로의 발 미끄러짐을 고쳤다. [S31 제작과 검증](docs/review/S31.md)

## [0.37.1] - 2026-12-26

- 네 켤레 각각의 실제 고무로 지지하는 발을 고정하고, 단의 높이에 맞춰 골반과 무릎을 이어 움직인다. 같은 장면을 다시 그려도 보정이 누적되지 않는다. 발이 하중을 받을 때 입자가 나온다. [S30 제작과 검증](docs/review/S30.md)

## [0.37.0] - 2026-12-26

- 기본 01의 달리기를 Blender에서 가속·순항·전력질주 세 전신 동작으로 만들었다. 주법별 지지와 체공에 맞춰 혼합하고 출발의 두 번째 디딤에서 연결한다. 주행 거리와 접촉 판정은 유지한다. [S29 제작과 검증](docs/review/S29.md)

## [0.36.0] - 2026-12-26

- 01 한이솔과 네 러닝화를 기본 개러지·경기에 연결했다. 들숨과 시선, 준비와 두 번째 지지, 관절과 모발 보정, 첫 발에서 후방으로 이어지는 구도와 로드 실패 복구를 포함한다. [S28 제작과 검증](docs/review/S28.md)

## [0.35.3] - 2026-12-26

- 한이솔 시험 모델에 포니테일과 리본, 절개선이 있는 유니폼, 실제 장착한 네 신발을 적용했다. 얼굴·머리·원단·고무에 시간대와 지형별 빛을 반영했다. 전용 모델은 `?cast=atelier`로 볼 수 있다. [S27 제작과 검증](docs/review/S27.md)

## [0.35.2] - 2026-12-26

- 01 한이솔의 두상과 쇄골, 겨드랑이, 골반, 무릎이 이어지는 전신을 Blender에서 제작했다. `?cast=atelier`로 개러지에서 시범 동작과 새 피부 음영을 시험한다. 일반 접속은 기존 선수를 유지한다. [S26 제작과 검증](docs/review/S26.md)

## [0.35.1] - 2026-12-26

- 한이솔의 전후측 원화와 후방 3/4, Blender 리그와 두 보폭의 질주 시안을 제작했다. 게임의 기본 모델과 주행은 유지했다. [S25 제작과 검증](docs/review/S25.md)

## [0.35.0] - 2026-12-25

- S24 (#44) 해안 신사 첫 완주로 노을항 스카이런을 해금합니다. 두 대회에서 장비 설정과 PB 고스트를 독립적으로 보관하고 결과에서 다음 대회로 진출합니다.
- 두 대회의 갈림길과 합류 구간에서 도로와 발이 같은 면을 사용합니다. 경기장 소품을 구역별로 묶고 코스 전환 때 이전 자원을 정리합니다. [주행 영상과 밸런스 보고](docs/review/S24.md)를 첨부했습니다.

## [0.34.0] - 2026-12-25

- S23 (#43) 완주 후 추종·추월·ZONE과 선두 변화·탈진·결승을 선별해 하이라이트로 재생합니다. 전체 중계를 따로 보고 Esc로 원래 결과에 복귀할 수 있습니다.

## [0.33.0] - 2026-12-25

- S22 (#42) 실제 판정선과 측면 사진, 감속·승패 동작을 연결하고 첫 기록·개인 최고·기권을 구분했다.

## [0.32.0] - 2026-12-25

- S21 (#41) 8명의 등번호와 경주복·머리 모양을 구분하고 추월·선두 교체·마지막 100m에 관중과 실황을 연결했다.

## [0.31.0] - 2026-12-25

- S20 (#40) 더트 배수로와 자갈 바닥·수면을 분리하고 신사 계단 단차에 발과 접지 효과를 맞췄다.

## [0.30.0] - 2026-12-25

- S19 (#39) 준비 동작·선수 소개와 3단 신호를 추가했다. Esc와 클릭으로 출발까지 건너뛸 수 있다.

## [0.29.0] - 2026-12-25

- S18 (#38) 바람막이에서 추월·ZONE으로 이어지는 중계 장면, 02번 전용 선수와 PB 고스트 재생 시각 보정. 첫 표시용 셰이더를 미리 준비하고 발소리 지연을 줄였다. [주행·동기·검수](docs/review/S18.md).

## [0.28.0] - 2026-12-25

- S17 (#37) STRIDE 전용 음악을 리듬·저역·선율로 나눠 경기 흐름에 맞추고 전체·효과·음악·보이스 음량을 저장.

## [0.27.0] - 2026-12-25

- S16 (#36) ZONE을 새 입력과 착지에 맞춰 연출하고 스퍼트의 전신 동작 및 움직임 감소 옵션을 분리.

## [0.26.0] - 2026-12-25

- S15 (#35) 추종 중 웅크린 뒤 A/D 조향으로 발동하는 슬링샷, 대상의 방향·거리와 첫 박차기 접지음.

## [0.25.0] - 2026-12-25

- S14 (#34) 나뭇잎 그늘과 해안 절벽·표식, 위치에 맞춘 환경음과 풍압, 경사진 분기의 노면 정렬.

## [0.24.0] - 2026-12-25

- S13 (#33) 주법·러닝화 미리보기, 능력 증감과 코스트 복구, 좁은 창 키보드 출발 및 개발 도구 분리.

## [0.23.0] - 2026-12-25

- S12 (#32) 한이솔의 호흡 음성과 입·눈꺼풀·어깨를 주행 리듬에 맞추고 탈진 후 자세를 점차 회복.

## [0.22.0] - 2026-12-25

- S11 (#31) 좌우 체중 이동·외측 지지, 포니테일과 끈의 복원 및 성공한 린 탈출 동작.

## [0.21.0] - 2026-12-25

- S10 (#30) 주법별 체공과 전신 가속, 월드 접지 IK를 적용하고 네 신발의 최종 트레드 이동을 측정했다.

## [0.20.0] - 2026-12-25

- S09 (#29) 전용 주자 한이솔의 등번호·포니테일·러닝 키트와 신발 4종을 개러지, 경기, 중계와 착지음에 연결했다.

## [0.19.0] - 2026-12-25

- S08 (#28) 중계 HUD를 분리하고 추월 쌍과 슬링샷 대상의 위치에 맞춰 구도를 잡는다.

## [0.18.2] - 2026-12-25

- S07 (#27) MToon 림과 광원별 노출, 숲·해안·역광 전환을 조율했다.

## [0.18.1] - 2026-12-25

- S06 (#26) 출발 후방 도로와 교각, 벚나무·등롱 받침, 두 분기의 측벽을 연결했다.

## [0.18.0] - 2026-12-25

- S05 (#25) 주자 기준 근접 스테레오 발소리와 원거리 집단음, 상대 음원 상한을 적용했다.

## [0.17.0] - 2026-12-25

- S04 (#24) 5개 노면의 샘플 40개와 접지별 반응, 물 파문을 추가했다. 참여자 판독은 별도 검수한다.

## [0.16.0] - 2026-12-25

- S03 (#23) 스테레오 풍압과 추종 감쇠를 적용하고 중단·결과·재시작에서 예약음과 심박을 초기화한다. M으로 음소거를 저장한다.

## [0.15.1] - 2026-12-25

- S02 (#22) 한 렌더 사이의 발 착지와 경기 사건을 모두 보존하고 마지막 틱까지 한 번씩 소비한다.

## [0.15.0] - 2026-12-25

- S01 (#21) 주자 기준 추격 카메라로 고속 구도를 유지하고 자유 시점을 1초 이내에 복원한다.

## [0.14.3] - 2026-12-25

### Changed (Diagonal Rear-Outward L-Drive Backswing)
- `src/view/cc0-motion.ts`: 백스윙 시 팔을 아래로 펴는 대신 어깨선 가까이 올리며 대각 후방(`~43°`)으로 힘차게 치는 L자 드라이브로 조정(`backAmp 1.08 + speedNorm * 0.32 + zone 0.12 / spurt 0.06`, `elbowBase 1.38 / elbowDyn 0.16` → 전방 `~88°` / 후방 `~70°`, `backDropBonus 0.14 → 0.21`, `inwardY` 백스윙 `0.18 → 0.24`). 전방 펀치(`fwdAmp`)는 현 수준 유지.

## [0.14.2] - 2026-12-25

### Fixed (Rear-Chase Arm Visibility & Back-Drive `inwardY` Sign)
- `src/view/cc0-motion.ts`: 백스윙(`drive < 0`) 시 `inwardY` 부호가 반전되어 팔이 등·머리카락 안쪽으로 숨던 버그(`+0.08 * -drive` → `+0.18 * drive`)를 수정하고, 긴머리 VRM(`Sendagaya_Shino`)을 유지한 상태에서도 후방 추격 시점에서 팔 실루엣이 선명하게 드러나도록 `dropZ -1.36 → -1.28`, 백스윙 외측 오픈 보너스(`backDropBonus 0.14`), `backAmp 0.96 + speedNorm * 0.30 + (zone 0.08 / spurt 0.04)`, `elbowBase 1.22 / elbowDyn 0.36`으로 튜닝.

## [0.14.1] - 2026-12-25

### Changed (Dynamic Back-Drive Sprinter Arm Swing)
- `src/view/cc0-motion.ts`: 3인칭 후방 시점에서 팔이 등 뒤 머리카락·몸통에 가리지 않고 힘찬 추진 실루엣을 그리도록 비대칭 후방 드라이브 팔 스윙으로 튜닝(`fwdAmp 67° → ~53°`, `backAmp 55° → ~70°~74°`, 팔꿈치 굴곡 `96°/73° → ~92°/55°`, `dropZ -1.42 → -1.36`, 백스윙 외측 미세 오픈 `inwardY` 보정).

## [0.14.0] - 2026-12-25

### Fixed (C1 Tangent-Matched Shortcut Branches & Track-Sprinter Arm/Posture Form)
- `src/sim/track-math.ts`: `compileBranch()`에 양끝 ~42m 구간 **3차 Hermite C1 접선·폭·뱅크 블렌딩**(`smoothstep`) 및 끝점 본선 프레임 고정 추가. `cliff_ledge_cut`(진입 `67.2°` / 합류 `87.1°`) 및 `shrine_back_alley`(진입 `35.7°` / 합류 `46.2°`)의 급각도 단절·폭 급축소 점프를 **`0.0°` / `0.00m`**로 해소.
- `src/sim/physics/step-runner.ts`·`src/app/main.ts`: 분기 조기 진입 조건(`-2/+2m`)을 정확한 교차 판정(`prevS < forkS && nextS >= forkS`)으로 수정해 진입 워프 제거, `main.ts` 렌더 보간이 `branchId` 전환 틱에도 계속 유지되도록 개선(`jumpDist <= 6.0m`).
- `src/view/cc0-motion.ts`: Quaternius `Sprint_Loop`의 과도한 상체 고꾸라짐(`50°~68°` → **`16°~25°`**), 과다 상체 트위스트(`±31°` → **`±11°`**), 옆구리 벌림 닭날개 팔(`±40°`)을 억제하고, 다리 위상(`p = 0.56` 왼무릎 정점)과 반대교차하는 **실제 육상 단거리 `cheek-to-hip` 팔 스윙**(옆구리 밀착 `~8°`, 팔꿈치 `71°~98°` 직각 L자 스윙, 가볍게 말린 주먹) 및 머리 수평 안정화로 교정.

## [0.13.0] - 2026-12-25

### Added (CC0 Motion-Capture Locomotion Blend + Procedural Additive Layers)
- `assets-pipeline/extract_ual_motions.py`·`public/assets/motions/cc0-locomotion.json` (59KB)·`public/assets/motions/ATTRIBUTION.md`: **CC0 1.0 Universal** 검증된 Quaternius *Universal Animation Library*의 `Idle_Loop`, `Jog_Fwd_Loop`, `Sprint_Loop` 3종을 왼발 착지 `phase = 0.0` 자동 위상 정렬된 32프레임 VRM 1.0 정규화 델타 쿼터니언 번들로 추출·편입.
- `src/view/cc0-motion.ts`·`src/view/vrm-pipeline.ts`·`src/view/runner-view.ts`: VRM 0.x/1.0 자동 회전 극성 변환(`(-x, y, -z, w)`), `upperChest` 부재 시 `chest` 폴백 합성, `Idle ↔ Jog ↔ Sprint` 위상 동기화 Slerp 블렌딩 구현. 실제 모션 캡처 클립 위에 코너 린·스퍼트/존 전경각·탈진 슬라우치·머리 수평 안정화 가산 레이어(Additive Layer), SpringBone 바람, 표정, 트랙 법선 평면(`dot(toe - root, trackUp) = 0`) 밑창 접지 클램프 통합. (미로드 시 기존 2-Bone IK 절차적 폴백 자동 유지.)

## [0.12.0] - 2026-12-25

### Fixed (Track Spline Continuity, Branch Snapping, Continuous Guardrails & Surface Transitions)
- `src/sim/track-math.ts`·`public/assets/stages/coastal-shrine.json`: 호 길이(arc-length) 등간격 재매개변수화(샘플 편차 `2.3배` 제거) 및 5-tap 곡률 가우시안 스무딩 추가. 지름길 `forkT`/`mergeT`를 실제 호 길이 좌표로 교정(`cliff_ledge_cut`: `0.3516/0.4959`, `shrine_back_alley`: `0.7134/0.8581`)하고 `compileBranch()`에서 본선 좌표로 양끝 자동 스냅(최대 **47.63m 순간이동 → 0.00m**). 오픈 1랩 트랙 클램핑 및 노면 저항/스태미나 ±10m 연속 블렌딩(`sampleBlendedSurfaceFactor`) 추가.
- `src/sim/physics/step-runner.ts`: 분기 진입·합류 시 `nextD = 0` 스냅을 제거하고 실제 상대 횡좌표를 보존하며, 완주 후 NPC가 `0 m/s`로 멈추지 않고 가벼운 위닝런 조깅(`3.2 m/s`)으로 감속하도록 수정.
- `src/view/track-builder.ts`: 가드레일을 `6.0m` GLB 기준 `5.8m` 호 길이 등간격 연속 배치로 전환(기존 `8.5~11m` 틈 77/77개 완전 제거), 분기 메쉬 절단 대신 본선 아래로 `-0.015m` 테이퍼 합류, 노면 전환 그라데이션 데칼, 입체 3D 화강암 계단 단차(`buildStairStepRidges`), 숲길 터널 양끝 지형 뱅크 테이퍼 추가.
- `src/app/main.ts`: 미사용이던 `TrackPhysicsWorld`(Rapier WASM)를 런타임에 연결·동기화·재생성.

## [0.11.0] - 2026-12-25

### Fixed (Gait Grounding, 2-Bone Stance IK, Stride Sync & 60Hz Interpolation)
- `src/sim/constants.ts`·`src/sim/physics/step-runner.ts`·`src/view/gait-solver.ts`: 단일 정본 `GAIT_STRIDE_TABLE` / `computeBlendedStrideMeta()` 공유로 과속 케이던스(~2배, `10.8~14.8보/초` → 정상 스프린트 케이던스) 및 보폭 불일치(`0.31~0.52m`) 해소.
- `src/view/gait-solver.ts`·`src/view/vrm-pipeline.ts`·`src/view/runner-view.ts`: `bodyForwardPitch`/`bodyRoll` 월드 좌표계 규약 통일(+18.4cm 공중 부양 / -51.2cm 관통 제거), 해석적 2-Bone 스탠스 IK, 발꿈치→발가락 구르기(ankle rocker), 반대쪽 골반 하강(pelvic drop), 거짓 `Math.min(2.6, footSlideErrorCm)` 클램핑 제거, 과도한 체공 피크 현실화.
- `src/view/vrm-pipeline.ts`·`src/view/runner-view.ts`·`src/view/vfx-pool.ts`: `hips.position.y` `heightScale` 나눗셈 보정, 로드 시 실제 신발 밑창 오프셋(`shoeSoleOffset`) 실측, 경사/뱅크 법선 평면(`dot(toe - root, trackUp) = 0`) 기준 접지 클램프 및 발먼지 VFX 앵커, `root.quaternion` 지면 법선 72% 정렬 적용.
- `src/sim/physics/step-runner.ts`·`src/app/main.ts`: `headingYaw` 최단 각도차 감쇠 보간 및 60Hz 고정 시뮬레이션 ↔ 렌더 프레임 간 `alpha` 스냅샷 보간 추가(120Hz/144Hz 떨림 제거).

## [0.10.0] - 2026-12-25

### Added (Slice 2 — Cinematic Post-FX, Alpha-Card Foliage & Bob Stadium Architecture)
- `src/view/postfx-pass.ts`·`src/view/scene.ts`: `DepthTexture` 기반 8-tap 골든 앵글 보케 DOF(전경 피사체 헤일로 억제를 위한 깊이 인식 가중치 적용), 고속 주행 연동 12-tap 인터리브드 방사형 모션 블러(히어로 중앙부 보호 및 고스팅 제거), 브로드캐스트 채도 부스트(+9%) 및 비네팅을 결합한 선형 HDR 시네마틱 포스트 FX 패스 편입(`RenderPass` 단일 렌더 통합).
- `src/view/foliage-cards.ts`·`src/view/track-builder.ts`: 512×512 절차적 알파 컷아웃 활엽수·5잎 벚꽃 클러스터 텍스처와 6평면 교차 곡면 크라운(`clusterGeo`), 바람 흔들림 버텍스 스웨이 및 선형 색공간 보정으로 숲길 터널·해안 섬·신사 벚꽃 가로수의 구형 수목을 전면 교체.
- `assets-pipeline/props/`(`scoreboard.pipe`, `light_tower.pipe`, `distance_pole.pipe`, 업그레이드된 `grandstand.pipe`) 및 `public/assets/props/`: `Bndrwe/bob` 기반 신규·보강 스타디움 프롭 4종 제작 및 10/10 watertight 검증 완료(`manifest.json` 갱신).
- `src/view/track-builder.ts`: 스타트/피니시 직선 대형 LED 전광판(`PROJECT STRIDE · GRAND PRIX` / `LIVE · 1,402m`), 4기 조명탑(`tower_lamps` 발광), 200m 단위 양면 원판 거리 표지폴(`2`/`4`/`6`/`8`/`10`/`12`), 해안 만 위 관중석·전광판·조명탑 콘크리트 기초 교각(pier) 접지 추가.

## [0.9.0] - 2026-12-25

### Added (Slice 1 — Real CC0 VRoid VRM Cast, Humanoid Gait & Mixamo Pipeline)
- `public/assets/characters/` (`Sendagaya_Shino.vrm`, `Victoria_Rubin.vrm`, `Vita.vrm`, `Vivi.vrm`, `manifest.json`, `ATTRIBUTION.md`) 및 `assets-pipeline/optimize_vrms.py`: 내장 메타데이터(`licenseName: "CC0"`, `commercialUssageName: "Allow"`) 검증을 통과한 공식 VRoid Studio 샘플 아바타 4종 편입 및 `uv run --with pillow` 텍스처 최적화(~63MB → ~22MB, 리그·알파·메타데이터 100% 보존).
- `src/view/vrm-pipeline.ts`: `ArrayBuffer` 캐시 기반 8주자 독립 인스턴스 파싱(`createVrmInstanceFromBuffer`), `VRMUtils.rotateVRM0` 기반 **VRM 0.x / 1.0 자동 회전 극성 보정** 쿼터니언 리타게팅(`applyGaitPoseToVrm` — 골반·척추·가슴·목·머리·어깨·양팔·팔꿈치·손가락 컬·허벅지·무릎·발목·SpringBone·BlendShape 전신 구동), 공식 Mixamo 본 매핑 기반 `AnimationClip` 리타게팅 로더(`loadMixamoClipIntoVrm`), 원본 텍스처를 보존하는 MToon 1.0Outdoor 튜닝 추가.
- `src/view/spring-expression.ts`: 정지 상태(`speed = 0`)에서 머리카락이 중력 방향(`-Y`)으로 자연스럽게 떨어지고 고속 주행 시 후방 바람 방향과 난류가 스케일링되도록 `applyWindToVrmSpringBones` 개선.
- `src/view/runner-view.ts`·`src/view/scene.ts`·`src/ui/garage.ts`·`src/ui/styles.css`·`src/app/debug-bridge.ts`·`src/app/main.ts`: 4종 CC0 VRM 자동 로드(로드 전 절차적 캐릭터 심리스 폴백), VRM 발끝/머리 본 기반 VFX/프레이밍 연동, 개러지 헤더 `VRM 교체`·`모션 교체` 라이브 파일 업로더, `window.__GAME_DEBUG__.getLoadedVrmCount()` 추가.

## [0.8.0] - 2026-12-25

### Changed (Iterative Uma Musume Visual Overhaul — 5-Pass Screenshot QA)
- `src/view/character-geometry.ts`·`src/view/runner-view.ts`: 원시 구/판넬·마디형 머리카락을 전면 교체. 평면 정면 UV·V라인 턱선·코 브릿지를 갖춘 조형 애니메이션 두상(`createAnimeHeadGeometry`), 이음매 없는 연속 `CatmullRomCurve3` 테이퍼 리본 헤어·말총·뒷리본(`createRibbonHairGeometry`), 4종 고유 캐릭터 아키타입(`ponytail`, `twintails`, `long_wave`, `bob_sidetail`) 및 8색 주얼 헤어 팔레트, 허벅지 캡슐+전면 헴 엔벨로프로 클리핑 0건·내부 페티코트 Z겹침 0건을 보장하는 연속 나이프 플리츠 스커트(`createContinuousPleatedSkirtGeometry`), 곡선형 스프린트 러닝화(`createRunningShoeGeometry`), 손가락·엄지 실루엣 핸드, 곡선형 존/스퍼트 바람 리본 트레일 추가. 카메라 근접(1.9m 이내) 라이벌 컬링으로 팩 주행 시 렌즈 가림 해소.
- `src/view/mtoon-materials.ts`·`src/view/gait-solver.ts`: 1024×1024 보석 홍채·에어브러시 볼터치·쌍꺼풀 속눈썹 페이스 아틀라스 및 UV 극점 핀치 제거 헤어 스트랜드 텍스처로 업그레이드, `angelRingFactor`·`rimLift` 밸런스 조정으로 주얼 헤어·의상 채도 복원, 오르막 상체 전경각 상한(`38.5°`) 및 지지 구간 `hipHeight` 하한(`0.78m`) 보정.
- `src/view/scene.ts`·`src/view/camera-rig.ts`·`src/app/main.ts`: 뿌연 AgX 과다 노출을 `NeutralToneMapping`(`0.96`) + 고임계 선택형 `UnrealBloomPass`(`threshold: 1.18, strength: 0.14`)로 교체, 개러지 쇼케이스 좌측 단독 히어로 프레이밍 수정(`soloShot`), 3인칭 추격 카메라 시야 개선 및 `advance(ticks)` 스냅 보정.
- `src/view/environment-fx.ts`·`src/view/track-builder.ts`·`public/assets/stages/coastal-shrine.json`: `SKY_FRAG`·`OCEAN_FRAG`·구름·식생 셰이더를 선형 색공간 출력으로 전환해 선명한 여름 하늘·신카이풍 적운 구름·길게 반짝이는 바다 윤슬 구현. 1024×1024 5종 노면 텍스처(잔디 결, 레이싱 아스팔트, 레이크 더트, 간섭파 물 커스틱, 이끼 낀 화강암 계단), 구면 노멀 전이 페인터리 수목·벚꽃 군락(숲길 터널 암부 리프트 + 부드러운 볼류메트릭 광선), 해안 섬 지층 정점 컬러·요트·신사 본전 지붕·200m 단위 스트라이프 거리 표지폴·스타디움 조명탑·그래픽 GP 깃발·도리이 시메나와·시데 추가. 관중석 정방향 회전 및 측면 스트라이프/VIP 유리창/좌석 밴드/응원 군중 스텝 내부 정렬 완료.
- `src/ui/hud.ts`·`src/ui/styles.css`: 상단 중앙 진행률 바를 5종 노면 색 구간과 실시간 플레이어/라이벌 위치 도트가 표시되는 미니 코스 리본으로 교체하고, 개러지·HUD에 골드/시안 브로드캐스트 스타일링 적용.

## [0.7.0] - 2026-12-25

### Changed (TA Visual, MToon 1.0, Biomechanics Gait & 6-Shot QA Upgrade)
- `src/view/mtoon-materials.ts`: `docs/04-visual-animation-spec.md` §2.1 기준 부위별(`skin`/`face`/`hair`/`cloth`/`metal`/`shoe_sole`) MToon 1.0 커스텀 GLSL 셰이더 추가. 무채색 그림자·검은 외곽선을 제거하고 따뜻한 코랄 피부 그림자(`#DFA092`), 스카이/라벤더 흰 천 그림자(`#B6C5E2`), ±15° 유채색 시프트, 월드 미터 단위 유채색 외곽선(`#6E4238` 등), `giEqualizationFactor 0.62~0.78`, 얼굴 구형 노멀 보정(`faceNormalMix: 0.90`), 동적 엔젤링, 금속 MatCap 적용. 고해상도 캔버스 아틀라스(얼굴/홍채/3캐치라이트 `1024×1024`, 이음매 없는 세로 결 머리카락 `1024×1024`, 주름 AO·스티치 의상 `2048×2048`, 밑창·스파이크 `1024×1024`, 빕 `512×512`, 소프트 방사형 Contact Shadow `256×256`) 및 로드된 VRM 자동 튜닝(`tuneLoadedVrmMToon`) 추가.
- `src/view/gait-solver.ts`: 3단계 기저 클립(`jog`, `run_drive`, `full_sprint`) 위상 동기화(Phase Sync) 블렌딩 및 `clipStrideLength` 재생률 공식 구현. 4단계 보행 역학(Contact, Mid-Stance, Drive/Toe-Off, Flight Apex), `LocomotionMode`·경사별 절차적 본 보정(`last_spurt` `33.0°`/`zone` `35.5°` + 머리 80% 역보정, `corner_lean` `-28.0°` + 머리 65% 수평 안정화·에이펙스 시선 선행, `bonk` 체공 소멸·고개 숙임 `+10.9°`), `hips` 중심 회전 및 지지 구간 해석 보정으로 발 미끄러짐 `≤ 2.60cm` 달성.
- `src/view/spring-expression.ts`: 이동 속도 기반 후방 바람 외력 `clamp((v/22)^1.5*3.5, 0, 5.0)` + `6.4~11.4Hz` 다주파 난류 주입, 상태별 귀 각도(`-35°` 젖힘/`bonk` 처짐), 5종 상태 Expression BlendShape·자연 눈 깜빡임·VRM `SpringBoneManager`/`expressionManager` 연동 훅 추가.
- `src/view/runner-view.ts`: `LatheGeometry` 자동 외향 와인딩 보정 기반 5.8등신(인심 ~51%) 체형, 이웃 연동 14패널 플리츠 스커트 + 허리 내부 요크 + 허벅지 캡슐 회피(클리핑 0건), 3D 눈썹·눈꺼풀·입 오버레이, 발끝 본 월드 좌표(`toeLWorld`/`toeRWorld`) 조회 및 후처리 바닥 클램프(`≥ 0.008m`), 지면 노멀 정렬·`hipHeight` 반응형 Contact Shadow, 뒤로 흐르는 속도 스트릭 오라로 전면 교체.
- `src/view/scene.ts`·`src/view/camera-rig.ts`·`src/view/vfx-pool.ts`·`src/view/track-builder.ts`: `AgXToneMapping`(`exposure: 1.06`) 및 주자 추적 키/쿨 림라이트 리빌드, 속도 연동 FOV(`52° → 58° → 68° → 76.0°`), 코너 바깥쪽 스윙(`-10.4°`), 3인칭 프레이밍(`28.7~56.9%`), 발끝 월드 좌표 소프트 더스트/물보라 파티클 풀, 터널 캐노피 측면 가시성 확장.
- `src/shared/snapshot.ts`·`src/app/debug-bridge.ts`·`src/app/main.ts`·`src/ui/hud.ts`: 6컷 시각 QA용 디버그 카메라 5종(`front_closeup`, `side_profile`, `foot_closeup`, `corner_front45`, `side_45`), `setPoseOverride`/`spawnFootstepVfx`, `DebugVisualMetrics` 텔레메트리 확장 및 `?testMode=1` HUD 즉시 갱신 추가.
- `docs/04-visual-animation-spec.md`: 비주얼·인체·모션·6컷 시각 검수 기준서 정본 편입.

## [0.6.0] - 2026-12-25

### Changed (Anime Cel-Shaded Visual Overhaul & Tier 3 Defect Fixes)
- `src/view/toon-utils.ts`·`src/view/runner-view.ts`: 3밴드 애니메이션 툰 그라데이션 맵, 웜 인디고 반전 헐(inverted-hull) 외곽선, 캔버스 안면(하이라이트 눈·속눈썹·볼터치·미소) 및 등번호 비브(`01`~`08`) 텍스처, 나비 리본·테이퍼드 세일러 칼라·레이스 프릴 스커트·하이삭스·운동화 리그, 출발 준비(ready) 자세, 회전하는 ZONE/슬링샷 이중 에너지 링으로 교체. 포니테일·꼬리·리본의 바람 물리 X축 부호 오류(가슴 관통)와 마디 외곽선(당근 줄무늬) 제거.
- `src/view/environment-fx.ts`·`src/view/scene.ts`: 커스텀 GLSL 그라데이션 스카이 돔(태양 헤일로), 적운 구름 군락, 애니메이션 해안 바다 셰이더(태양 윤슬 반사·너울), 흩날리는 벚꽃잎(`InstancedMesh`) 추가. 주자 추적형 2048×2048 디렉셔널 그림자 프러스텀 및 쿨 림라이트 적용.
- `src/view/track-builder.ts`: 5종 노면별 512×512 절차적 텍스처(잔디 예초 줄무늬, 미세 아스팔트/더트 그레인, 얕은 물 코스틱 스크롤, 신사 돌계단), 출발/피니시 체크 라인 데칼 및 양면 비중복 `PROJECT STRIDE · GRAND PRIX` 배너, 둑 기반 다층 숲길 터널, 조각된 해안 섬·바위섬·등대, 관중석 응원 군중·깃발·다중 벚꽃 나무·지름길 표지판 추가. `bridge_pillar` 실제 `Box3` 상단 정렬로 도로 관통 결함 수정 및 `shrine_back_alley` 분기 중첩 제거.
- `assets-pipeline/props/` (`start_gate`, `grandstand`, `torii_gate`, `bridge_pillar`): `rot` 피벗 오프셋 수정 및 디테일 보강 후 `uv run python build_props.py` Tier 2 검증 통과.
- `src/view/camera-rig.ts`·`src/app/main.ts`·`src/ui/styles.css`·`index.html`: 개러지를 라이브 3D 캐릭터 쇼케이스 레이아웃(1280×720 스크롤 없이 전체 노출)으로 개편, `?testMode=1` GLB 로드 완료 즉시 리렌더 연결, 인라인 SVG 파비콘 추가로 404 콘솔 오류 제거.

## [0.5.1] - 2026-12-25

### Fixed (Tier 3 Live Visual QA Polish)
- `src/sim/world.ts`: 출발 그리드에서 플레이어 추격 카메라 시야선을 가리던 2열 라이벌 배치를 교차 스태거드 그리드로 개선해 첫 프레임부터 선명한 시야 확보.
- `src/view/scene.ts`·`src/view/track-builder.ts`: `PMREMGenerator` + `RoomEnvironment` IBL 추가 및 금속성 머티리얼 보정으로 `start_gate.glb` 알루미늄 프레임이 어둡게 보이던 현상 해결.
- `src/view/track-builder.ts`: 숲길 터널 캐노피 아치 밀도·깊이를 보강해 원거리에서도 끊김 없는 숲 터널 실루엣으로 개선.

## [0.5.0] - 2026-12-25

### Added (Phase 5 — Broadcast Highlight Replay, Object-Pooled VFX, Procedural Web Audio & Perf Lock)
- `src/view/highlight-director.ts`: `ReplayTape`의 `DomainEvent` 타임라인(`runner_finished`, `zone_activated`, `slingshot_triggered`, `overtake`, `shortcut_entered`, `bonk_triggered`, `corner_exit_boost`)을 점수화해 비중복 중계 카메라 컷(`chase`, `side_track`, `low_hero`, `helicopter`, `finish_photo`)을 자동 편성.
- `src/view/vfx-pool.ts`: 무할당 `InstancedMesh` 파티클 풀(240슬롯, 스크래치 벡터·행렬 재사용)로 노면별 발구름 흙먼지/물보라/잔디/스파크 및 존·슬링샷 버스트 구현 + CSS 스피드라인 오버레이.
- `src/view/audio-engine.ts`: 외부 파일 의존성 없는 절차적 Web Audio 합성 엔진(노면별 발소리, 속도 연동 바람 소리, 존/슬링샷/추월/지름길 차임, 저체력·탈진 심박 사운드).
- `src/app/main.ts`: 완주 후 `ReplayTape` 결정론 재생 기반 **하이라이트 리플레이 감상** 모드 및 나가기 바 연결.
- `src/view/scene.ts`: `navigator.gpu` 능력 감지 기반 렌더러 백엔드 보고 및 안정적 WebGL2 폴백.
- Tier 1 `tests/highlight-director.test.ts`: 비중복·전체 구간 커버리지·우선순위 컷 선택 계약 검증.

## [0.4.0] - 2026-12-25

### Added (Phase 4 — Tuning Garage, Minimal HUD, Results, Ghost & Monte Carlo Balance)
- `src/ui/garage.ts`: 스테이지 분석 패널(SVG 고저차·5종 노면 프로필, 총 거리·상승 고도·지름길 수, 노면 구성 바, PB 고스트 배지), 주법·러닝화·조건부 스킬 선택 UI(`accent-color` 네이티브 radio/checkbox), 실시간 전후 스탯 변화(Δ) SVG 레이더 차트, `Result` 기반 `TuningError` 실행 가능 안내 메시지 구현.
- `src/ui/hud.ts`: 고속 주행 주변 시야용 미니멀 HUD(순위, 경과시간, 노면 아이콘+라벨, 시맨틱 `<progress>` 진행 바·체력 바·존 게이지, 지름길 배지, 색상+형태 동시 구분 액션 칩, 접이식 키 도움말, `DomainEvent` 구동 구석 PiP 표정 컷인, ~16Hz DOM 스로틀).
- `src/ui/results.ts`: 완주 결과창(순위, 기록, NEW RECORD/PB 비교, 추월·존·지름길·탈진 요약, 각질별 순위표, 리플레이/재도전/개러지 전환).
- `src/app/ghost-store.ts`: `localStorage` 격리 개인 최고 기록(10Hz 샘플 고스트) 저장·보간 재생 어댑터.
- Tier 1 `tests/balance-montecarlo.test.ts`: `coastal-shrine.json` 520판 고속 몬테카를로 밸런스 테스트 통과(어떠한 주법·각질도 승률 70% 미초과).

## [0.3.0] - 2026-12-25

### Added (Phase 3 — Technical Stage, Bob Prop Pipeline & Browser Spline Editor)
- `assets-pipeline/`: `uv` 기반 `build_props.py` 및 `glb_uv.py`(트라이플래너/박스 `TEXCOORD_0` UV 주입) 구축. `Bndrwe/bob` `.pipe` 모듈형 프롭 7종(`start_gate`, `guardrail`, `bridge_pillar`, `torii_gate`, `grandstand`, `lantern`, `stairs_step`) 네이티브 빌드 및 `bob inspect --json` watertight/non-manifold/bbox 규격 검증 통과(`public/assets/props/manifest.json`).
- `public/assets/stages/coastal-shrine.json`: 대표 테크니컬 스테이지 **"해안 신사 그랑프리"** (어두운 숲길 터널 → 해안 절벽 다리 개방 → 자갈 스위치백 → 얕은 물 도섭 → 붉은 도리이 신사 계단 내리막 → 해안 최종 직선, 5종 노면 모두 포함 및 지름길 2종).
- `src/view/track-builder.ts`: 절차적 텍스처(연석·중앙선·노면 그레인) 도로 리본, 교량 하부 데크 스커트, 숲길 터널 아치, 해안 절벽·바다·태양 환경, Bob GLB 프롭 스플라인 앵커 배치 및 가드레일 자동 배치.
- `src/ui/stage-editor.ts`: `?editor=1` 개발용 브라우저 스플라인 에디터(고도·폭·뱅크각·노면 수정, JSON 복사, 즉시 주행 리빌드).
- Tier 1 `tests/stage-autopilot.test.ts`: `coastal-shrine.json` 스키마·5종 노면 검증 및 정규 코스 + 모든 지름길(`cliff_ledge_cut`, `shrine_back_alley`) 오토파일럿 완주 테스트.

## [0.2.0] - 2026-12-25

### Added (Phase 2 — VRM Runner, Motion & 3rd-Person Chase Camera)
- `src/view/runner-view.ts`: `@pixiv/three-vrm` (`VRMLoaderPlugin`) 커스텀 VRM 로더 훅 및 툰 셰이딩 기반 관절형 서브컬처 러너 리그(포니테일·트윈 리본·꼬리 스프링-댐퍼 바람 물리, 속도 연동 보폭 동기화, 저체력/탈진 시 어깨 호흡 들썩임, 존·슬링샷·슬립스트림 시각 효과, 고스트 반투명 러너) 구현.
- `src/view/camera-rig.ts`: "등짝 문제"를 해결하는 코너 바깥쪽 다이나믹 스윙 3인칭 추격 카메라, 속도·스퍼트·존 연동 FOV 확장, 마우스 Free Look 및 0.65초 자동 정면 복귀(Auto-Centering), 무할당 스크래치 벡터, 멀티 디버그/중계 카메라 앵글(`rear`, `side`, `front`, `side_track`, `low_hero`, `helicopter`, `finish_photo`) 구현.

## [0.1.0] - 2026-12-25

### Added (Phase 1 — Headless Core & Test Bridge)
- Vite + TypeScript(Strict) + Three.js + `@pixiv/three-vrm` + `@dimforge/rapier3d-compat` + Vitest + ESLint 계층 단절 규칙(`src/shared/`, `src/sim/`의 `three`/DOM/`Math.random()` 금지) 스캐폴딩.
- `src/shared/` Branded Types(`Meters`, `MetersPerSec`, `Radians`, `Ratio01`, `Stamina`, `Tick`, `RunnerId`, `BranchId`, `StageId`, `ShoeId`, `SkillId`), `Result<T, E>`, 직교 ADT(`LocomotionMode`, `AeroState`, `RacePhase`, `SurfaceTable<T>`, `DomainEvent`), 런타임 트랙 스키마 검증기 구현.
- `src/sim/` 순수 결정론 60Hz `stepWorld`, 시드 PRNG(mulberry32), 순수 TS Catmull-Rom `(s, d, branchId)` 트랙 수학, Rapier WASM 접지 검증 어댑터, `Result` 기반 튜닝 솔버, `ReplayTape` 재생기, 기본 테스트 오벌 트랙 구현.
- `src/view/scene.ts` 기본 캡슐·리본 3D 투영 및 `src/app/main.ts` `?testMode=1` 결정론 수동 스텝 모드 + `window.__GAME_DEBUG__` 브릿지 구현.
- Tier 1 Vitest 계약 테스트 5종(`tests/sim-contract.test.ts`): 60초 완주 불변식, `bonk_triggered` 전이, `ReplayTape` 결정론 오차 0, `TuningError` 검증, Rapier WASM 지면 레이캐스트.

### Documentation & Harness
- `Bndrwe/bob`의 macOS Apple Silicon 네이티브(Metal) 지원 반영: 아키텍처·로드맵 문서 및 `stride-asset-pipeline` 스킬의 실행 환경 설명을 네이티브 우선(WSL/Docker 폴백)으로 갱신 (코드베이스/런타임 변경 없음 → 버전 변화 없음).
- 기획·아키텍처·로드맵 문서 기반 `AGENTS.md`, `docs/engineering/` 표준 문서, 6개 도메인 특화 에이전트 스킬(`.agents/skills/`), `.editorconfig`, `CHANGELOG.md` 추가 (코드베이스/런타임 변경 없음 → 버전 변화 없음).
