# 구현 순서와 품질 승인

**main v0.79.5** · [03 미나 G6 R02 대표 경기 통합 승인](https://github.com/SaehwanPark/project-stride/issues/302#issuecomment-8212292845). 01·02·03·04를 고정한다. [04 렌 G2 정지 시트 8장](review/roster-reset.md#04-g2-정지-참조-시트)과 [G3 얼굴 R02 단독 정지 조형](review/roster-reset.md#04-g3-얼굴-r02)을 승인했다. [04 헤어 H02](review/roster-reset.md#04-g3-헤어-h02)는 단독 정지 조형만 승인했다. [체형 B01](review/roster-reset.md#04-g3-체형-b01)은 정지 비례와 체형만 승인했다. 04 의상 C01은 보류됐고 [의상 C02](review/roster-reset.md#04-g3-의상-c02)는 단독 정지 조형만 승인했다. [장비 F01](review/roster-reset.md#04-g3-장비-f01)은 장비 단독 정지 조형만 승인했다. [04 G4 정적 전신 A01](review/roster-reset.md#04-g4-정적-전신-a01)은 정지 조립만 승인됐다. [04 G5 M02](review/roster-reset.md#04-g5-질주-m02)는 G6 진입에 한해 승인됐다. [04 G6 R01](review/roster-reset.md#04-g6-대표-경기-r01)은 [대표 경기 통합만 승인됐다](https://github.com/SaehwanPark/project-stride/issues/302#issuecomment-8221826982).

[05 카이 G2 정지 시트 8장](review/roster-reset.md#05-g2-정지-참조-시트)의 일관성과 [G3 얼굴 R02](review/roster-reset.md#05-g3-얼굴-r02)의 단독 정지 조형을 승인했다. [G3 헤어 H02](review/roster-reset.md#05-g3-헤어-h02)도 단독 정지 조형만 승인했다. [G3 체형 B01](review/roster-reset.md#05-g3-체형-b01)의 정지 비례를 승인했다. [G3 의상 C02](review/roster-reset.md#05-g3-의상-c02)는 의상 단독 정지 조형만 승인했다. [G3 장비 F01](review/roster-reset.md#05-g3-장비-f01)까지 개별 정지 파츠 승인을 마쳤다. [G4 정적 전신 A01](review/roster-reset.md#05-g4-정적-전신-a01)은 정지 조립만 승인됐다. [05 G5 M01](review/roster-reset.md#05-g5-질주-m01-부분-검수)은 리그·접지·대표 자세 근거만 부분 확인하고 비공개 보존했다. 2027-01-02 [Dot G5 M01 승인](https://github.com/SaehwanPark/project-stride/issues/301#issuecomment-8305582673)은 실제 영상 프레임 대조·1배속 재생 확인 후 G6 후보 제작 진입에 한한다. 사용자 재개 지시로 05 G6만 진행하며 게임 통합과 06–08은 G6 승인까지 잠근다.

**[02–08 전면 기각 · Dot 승인 장부](review/roster-reset.md)** · 01.100.1 원화·모델·모션과 기존 시연본을 보존한다. #193–199는 사용자 판정 실패다. #209·#212는 별도 보류다.

#298 반성회 G0 승인 전 제작 금지 → #299 신규 원화 7인 각각과 8인 로스터 전부 승인 전 시트·Blender 금지 → 한 명씩 #300 시트·각 파츠·정적 전신 → #301 공통 질주와 원속도 비교 → #302 실제 경기 승인 후 해당 선수만 main 병합. 매 단계 Dot의 독립 검수와 대상·단계·산출물 SHA-256을 명시한 승인 원문을 대조한다. 대기 시 보고하고 종료한다. 별도 재개 지시가 필요하다. 이 규칙이 아래 자체 검수·선병합·구 제작 순서보다 우선한다.

**02–08 재제작 외에는 시연 가능한 main 우선** · 정상 실행되는 체크포인트는 부분 범위와 미달·미확인 사항을 기록하고 병합한다. 미학·사용자 인수 대기로 Draft를 장기 유지하지 않는다. 미완료 이슈는 열어 두고 후속 교정은 최신 main에서 새 브랜치와 PR로 시작한다.

**[한이솔 실거리 제작 판정](review/S102.md)** · 2026-12-28 18:51 EST 지시를 따른다. [주행 재감사](review/isol-motion-reassessment.md)에서 기각한 구판은 보존한다. 01.100.1의 실제 지지와 전경·양팔, 가감속, 경합과 채택 외형을 검수했다. 구판 검수는 역사 기록이다. [선수별 전달 원본](../assets-pipeline/characters/README.md)과 각 판본의 실제 경기·한계를 확인한다. #209·#212의 사용자 확인은 별도다.

**01 직접 선행** · [재감사와 단계별 인수](review/isol-motion-reassessment.md) → S83 전신 동작 원본 → S84 실주 보폭과 위상 → S85 전신 전환과 관성 → S86 경합 → [실주 감사](review/isol-s86-play-audit.md) → [S87 고정 노면과 주행 개정](review/S87.md). S76–82 번호는 보류 설계에 남긴다.

[S88](review/S88.md) 일반 경기와 분리 직선 → [재인수](review/isol-reacceptance.md) #201 → #202·#216 [해안 신사 한 경기](review/coastal-real-distance.md) · [S90 선택 경기](review/S90.md) · [S91 지지 이탈과 추격](review/S91.md) → #203 [S92 출발과 회복](review/S92.md) · [S93 분기 시야](review/S93.md) → #204 [S94 카이와의 경합](review/S94.md) → #216 [S96 분기 노면](review/S96.md) → #204 [S97 실제 경합 중계](review/S97.md) → #201 [S98 실주 접지](review/S98.md) → #202 [S99 기본 추격](review/S99.md) → #201 [S100 뒤팔과 상체](review/S100.md) → #211·#212 [S101 준비와 일시정지](review/S101.md). #209 [S95 소개 표정](review/S95.md)은 사용자 확인을 남긴다.

### G5 질주 모션과 NVIDIA Kimodo

02 아오이의 G4 정적 전신을 Dot가 승인하고 별도 재개 지시를 내리면 [G5 #301](https://github.com/SaehwanPark/project-stride/issues/301)에서 [NVIDIA 공식 구현](https://github.com/nv-tlabs/kimodo)의 [Kimodo-SOMA-RP-v1.2](https://research.nvidia.com/labs/sil/projects/kimodo/docs/getting_started/quick_start.html)를 우선 평가한다. 현재는 계획 단계다. 개발 중 오프라인에서만 추론하며 게임 런타임·물리·능력치는 바꾸지 않는다.

1. **도구 검증(PoC)** · 별도 환경에서 짧은 출발과 정속 두 구간을 직접 생성해 Blender와 GLB까지 왕복한다. [공식 설치 안내](https://research.nvidia.com/labs/sil/projects/kimodo/docs/getting_started/installation.html)의 Linux·CUDA 중심 환경을 기준으로 GPU·여유 디스크와 텍스트 인코더의 Hugging Face 제한 접근 권한을 확인한다. M3 Max의 Apple Silicon MPS 실행과 [비공식 Blender 애드온](https://github.com/atticus-lv/kimodo_motion)은 각각 미검증이다. [NVIDIA Open Model License](https://www.nvidia.com/en-us/agreements/enterprise-software/nvidia-open-model-license/)와 코드·인코더·기타 구성요소별 조건을 따로 확인한다. 사용자 토큰은 요청·저장·공유하지 않으며 모델·가중치·인증 정보·외부 코드는 저장소에 넣지 않는다.
2. **전달 검증** · [SOMA 출력 규격](https://research.nvidia.com/labs/sil/projects/kimodo/docs/user_guide/output_formats.html)에 따라 77관절 BVH와 NPZ를 함께 보존한다. NPZ의 양발 뒤꿈치·발끝 접지 표시(`foot_contacts`)와 실제 루트 경로(`root_positions`)를 대조한다. NPZ의 T 포즈와 기본 BVH의 BONES-SEED 기준 자세 차이를 해소하고 Blender에서 별도 관절 대응표로 기준 자세·축·단위와 프레임률을 맞춘다. 리타기팅 후 발 IK·접지·루프 경계를 보정하고 키프레임을 수작업으로 다듬어 GLB 애니메이션에 굽는다. 왕복 후 축·발 지지·진행 거리와 위상이 어긋나면 도구 검증에서 멈춘다.
3. **후보 제작과 판정** · 도구 검증에 합격하면 승인 01과 기존의 자연스러운 질주를 읽기 전용으로 참고해 출발·정속·감속·코너 진입·출구 재가속·회복 클립을 만든다. 실제 초고속 구간에서 보폭과 접지가 어긋나면 제작 단계에서 속도대별 주법을 접지 위상에 맞춰 혼합하고 지지발의 미끄러짐·관통을 다시 본다. 기존 절차식 동작과 새 후보, 01을 동일 노면·속도·카메라·배율의 1배속으로 나란히 비교한다. [기존 G5 생체역학 기준](review/roster-reset.md#승인-순서)과 02의 경쟁적인 출발·팔 구동을 함께 판정한다. 자동 생성이나 도구 검증만으로 채택하지 않는다. 무편집 원본과 비교 영상, 생성 조건·판본·SHA-256을 남기고 Dot 독립 승인 전에는 G6를 열지 않는다.

### G5 정지 자세 참고 Karada Pose

선수별 G4 승인과 별도 재개 뒤에만 [Karada Pose](https://hanageruge.github.io/karada-pose/)를 선택적으로 참고한다. [원본 코드와 자세는 CC0 1.0](https://github.com/hanageruge/karada-pose#licence)이다. [정지 자세 1,824개](https://github.com/hanageruge/karada-pose/blob/c5cd3f51298aeba10d25045b751bc4263cacc304/data/poses.json)는 각각 독립적인 작화용 추정치다. [17개 관절의 부모 기준 회전과 가동 범위, 팔·견갑골·쇄골과 허벅지·골반의 연동](https://github.com/hanageruge/karada-pose/blob/c5cd3f51298aeba10d25045b751bc4263cacc304/docs/how-it-works.md)을 살필 때 [가속 접지](https://hanageruge.github.io/karada-pose/#lib/3083) · [최고속 허벅지 들기](https://hanageruge.github.io/karada-pose/#lib/3084) · [뒤꿈치 회수](https://hanageruge.github.io/karada-pose/#lib/3085) · [곡선 주행](https://hanageruge.github.io/karada-pose/#lib/3087)을 비교한다.

[가속 비행](https://hanageruge.github.io/karada-pose/#lib/3082)은 이름과 달리 `air` 표시가 없다. [바닥 보정](https://github.com/hanageruge/karada-pose/blob/c5cd3f51298aeba10d25045b751bc4263cacc304/model/figure.js#L106-L134)이 피부 최저점을 지면에 맞추고 발 고정을 추정할 수 있다. [내보낸 한 자세](https://github.com/hanageruge/karada-pose/blob/c5cd3f51298aeba10d25045b751bc4263cacc304/model/pose.js#L37)의 `contacts`와 `root`는 `t=0`의 상태다. 모션 캡처·지면 반력·비행 시간이나 연속 동작의 근거로 쓰지 않는다. 메시·리그·헤어를 가져오지 않고 원속도 실주와 생체역학, 우마무스메의 동세 원리를 우선해 [G5의 동조건 연속 비교](review/roster-reset.md#승인-순서)로 판정한다.

### G5 연속 동작 참고 Booca All Sports

[Booca 적용·출처/판정 지침](review/booca-motion-reference.md)을 선택적 연속 질주/생체역학 진단 보조로 사용한다. Karada는 정지, Booca는 연속, Kimodo는 초안, Blender는 자체 리그와 최종 수정이다. 현행 05 G6 후보 범위와 독립 승인·06–08 잠금은 그대로다.

### 과거 제작 이력 · 02–08 전체 기각 · 2026-12-28 18:51 EST

한이솔의 채택 외형과 원래 사선의 연속 표정(#209), 실제 경기에서의 질주·발 지지·가감속·소재 지연과 상대 경합(#201–204, #216)을 같은 판본에서 확인한다. 미달과 미확인을 남긴 시연 체크포인트만으로 선수 확대를 시작하지 않는다. 제작 중 검수와 비동기 사용자 평가는 구분한다.

[S102](review/S102.md)에서 01 제작 검수를 마쳤다. 이후 [S165](review/S165.md)까지 기존 이슈 7건을 순서대로 진행했다. 기각된 시안과 과거 보류 기록을 남겼다.

| 선수와 이슈 | 원화·시트 | 파츠 | 조립·동작·경기 |
| --- | --- | --- | --- |
| [02 아오이](https://github.com/SaehwanPark/project-stride/issues/193) | [S103 제작 시트](review/S103.md) | [S104 얼굴](review/S104.md) · [S105 단발](review/S105.md) · [S106 체형](review/S106.md) · [S107 경기복](review/S107.md) · [S108 신발](review/S108.md) | [S109 전신](review/S109.md) · [S110 피치](review/S110.md) · [S111 실거리 경기 채택](review/S111.md) |
| [03 미나](https://github.com/SaehwanPark/project-stride/issues/194) | [S112 제작 시트](review/S112.md) | [S113 눈매](review/S113.md) · [S114 묶음](review/S114.md) · [S115 체형](review/S115.md) · [S116 경기복](review/S116.md) · [S117 신발](review/S117.md) | [S118 전신](review/S118.md) · [S119 균형 주법](review/S119.md) · [S120 실거리 경기 채택](review/S120.md) |
| [04 렌](https://github.com/SaehwanPark/project-stride/issues/195) | [S121 제작 시트](review/S121.md) | [S122 눈매](review/S122.md) · [S123 올림머리](review/S123.md) · [S124 체형](review/S124.md) · [S125 경기복](review/S125.md) · [S126 신발](review/S126.md) | [S127 전신](review/S127.md) · [S128 스트라이드](review/S128.md) · [S129 실거리 경기 채택](review/S129.md) |
| [05 카이](https://github.com/SaehwanPark/project-stride/issues/196) | [S130 제작 시트](review/S130.md) | [S131 얼굴](review/S131.md) · [S132 곱슬머리](review/S132.md) · [S133 체형](review/S133.md) · [S134 경기복](review/S134.md) · [S135 트레일화](review/S135.md) | [S136 전신](review/S136.md) · [S137 추입](review/S137.md) · [S138 실거리 경기 채택](review/S138.md) |
| [06 소라](https://github.com/SaehwanPark/project-stride/issues/197) | [S139 제작 시트](review/S139.md) | [S140 얼굴](review/S140.md) · [S141 매듭](review/S141.md) · [S142 체형](review/S142.md) · [S143 경기복](review/S143.md) · [S144 하이드로](review/S144.md) | [S145 전신](review/S145.md) · [S146 리그와 동작](review/S146.md) · [S147 실거리 경기 채택](review/S147.md) · [S167 교정](review/S167.md) |
| [07 유즈](https://github.com/SaehwanPark/project-stride/issues/198) | [S148 제작 시트](review/S148.md) | [S149 얼굴](review/S149.md) · [S150 양갈래](review/S150.md) · [S151 체형](review/S151.md) · [S152 경기복](review/S152.md) · [S153 신발](review/S153.md) | [S154 전신](review/S154.md) · [S155 동작](review/S155.md) · [S156 실거리 경기 채택](review/S156.md) |
| [08 아키](https://github.com/SaehwanPark/project-stride/issues/199) | [S157 제작 시트](review/S157.md) | [S158 얼굴](review/S158.md) · [S159 단발](review/S159.md) · [S160 체형](review/S160.md) · [S161 경기복](review/S161.md) · [S162 템포화](review/S162.md) | [S163 정적 전신](review/S163.md) · [S164 리그와 동작](review/S164.md) · [S165 실거리 경기 채택](review/S165.md) · [S166 교정](review/S166.md) |

각 선수의 고유한 얼굴·체형·머리·의상과 뒤 실루엣을 개별 시트에서 먼저 검수한다. 파츠별 원본 → 전신 조립 → 리깅 → 고유 주법과 표정 → 실제 대열에서 가림·접지·가감속 검수까지 한 명을 마치고 다음 번호로 간다. 공통 물리를 쓰더라도 01의 메시·키·통과 판정을 복사하지 않는다.

**이전 직접 선행** · [v0.63.0 재감사](review/isol-063-audit.md) · #161 → [S70 #177 기본 추격](review/S70.md) → [S71 #178 가속과 접지](review/S71.md) → [S72 #179 경기 감정과 통합 판정](review/S72.md). 01 한정. 근접 슬링샷과 실주 1위 환호는 미확인으로 두고 02–08 동결을 유지한다.

[v0.68.0 감사](review/isol-068-audit.md) 후속으로 [S74 #185](review/S74.md) → [S75 #189 두 선수가 겨루는 재역전 중계](review/S75.md)를 완료했다. [v0.69.0 독립 감사](review/isol-069-audit.md)에서 채택한 내부 기준은 조형에만 유효하다.

[독립 비교 감사](review/isol-066-audit.md) 후속은 #179 → [S73 #184 기본 추격에서 힘의 변화](review/S73.md) → [S74 #185 재역전 중계](review/S74.md) 순이다. 두 건 모두 01 한정이며 최종 채택은 별도 판정한다.

**01 당시 정적 제작 기준** · [S58–S69 원화 기반 전면 리빌드](review/isol-from-scratch.md) — 이전 01 모델은 기각됐다. 02–08 동결. [마스터 및 파츠 시트](review/isol-reference-sheets.md) → 각 파츠별 제작/검수 → S67 정적 전신 → S68 리깅/동작 → S69 실제 게임 인수. 하나라도 미달/미확인되면 원인 단계부터 재작업한다. 기존 PR 병합 및 수치만으로 미감 합격 판단 금지.

**기존 제작 순서** · #149 → #150–151 (S58–59 시트) → #152–158 (S60–66 개별 신규 파츠) → #159 (S67 정적 전신) → #160 (S68 신규 리깅·동작) → #161 (S69 게임 통합). [정본 DAG](review/isol-from-scratch.md#순차-이슈-dag)와 [원화·전문가 의견](review/expert-feedback-2.md)을 따른다. 기존 #138–143은 대체됐으며 새 작업으로 재개하지 않는다.

v0.14.3에서 출발해 v0.58.0까지 51개 슬라이스를 구현했다. **S 번호는 고정 식별자**, P는 제작 단계다. 진행 상태와 담당자는 연결된 GitHub 이슈에서 관리한다. 상세 조건은 [게임 기획](01-game-design-proposal.md) · [V 화면](04-visual-animation-spec.md) · [A 소리](05-audio-spec.md) · [검수표](06-review-guide.md)에 둔다.

**당시 P9 제작 완료 기록 (현행 미감 합격 아님)** · [S35 · #80](https://github.com/SaehwanPark/project-stride/issues/80)에서 [해안 신사](https://github.com/SaehwanPark/project-stride/blob/230451b3c17ea7b93ea40a26d617c6bb923912e5/docs/review/s35/coast-tour.mp4)와 [노을항](https://github.com/SaehwanPark/project-stride/blob/230451b3c17ea7b93ea40a26d617c6bb923912e5/docs/review/s35/harbor-tour.mp4)의 8인 주행을 확인했다. [일반 레이스 비교와 남은 반례](review/S35.md#p9-통합-판정)는 제작 중 AI 자체 판정이다.

**Pass Gate** — PC Chrome 1280×720, DPR 1, WebGL2, 게임 기본 그래픽·효과와 기본 스테레오 믹스에서 변경된 기능의 정상 작동과 화면·소리 품질만 판정한다. 메모리·FPS·프레임 시간·드로콜 수치는 승인과 분리한다. 모든 단계에서 [최우선 지침](../AGENTS.md#s25-이후-최우선-지침)을 따른다. P1~P5의 증거는 완료 이력으로 보존한다. 사람 검수는 전체 제작이 끝난 뒤 비동기로 진행한다.

[P1~P3의 AI 판독과 대표 구간](review/AI-review.md) · [P4의 두 경기와 중계](review/S23.md) · [P5의 두 대회와 저장·균형 검증](review/S24.md)

아래 P1–P9 및 11차까지의 표는 **당시 작업·인수 이력**이다. [검수·감사 인덱스](review/INDEX.md)에서 필요한 증거만 찾아본다. 과거 단계의 병행, 성능, 다중 환경 및 8인 확대 기준을 다시 실행하지 않는다. 현행 계획은 순차 S58–69이며 미달이나 미확인은 원인 단계로 회귀한다.

## P1 · 기존 경기의 구도와 사운드 복구

| 슬라이스 | 직접 선행 | 명세 | 검수 기록 |
|---|---|---|---|
| [S01 · #21 고속에서도 주인공과 코너 출구가 보이는 추격 카메라](https://github.com/SaehwanPark/project-stride/issues/21) | — | V1 | [동일 주행 전후 영상과 30·60·120fps 구도 표](review/S01.md) |
| [S02 · #22 한 번의 착지에 소리와 입자가 한 번씩 반응하도록 보장](https://github.com/SaehwanPark/project-stride/issues/22) | — | A1 | [소비자별 틱 로그와 착지 동기 영상](review/S02.md) |
| [S03 · #23 바람의 전자음 제거와 완주 후 잔류음 차단](https://github.com/SaehwanPark/project-stride/issues/23) | — | A2 | [속도 변화와 모드 전환을 포함한 녹음 및 주파수 비교](review/S03.md) |
| [S04 · #24 다섯 노면을 발소리와 발밑 반응으로 구분](https://github.com/SaehwanPark/project-stride/issues/24) | S02 | A3 V3 | [무작위 청취 결과표와 다섯 접지 확대 영상](review/S04.md) |
| [S05 · #25 뒤에서 접근하는 라이벌을 귀로 찾기](https://github.com/SaehwanPark/project-stride/issues/25) | S03, S04 | A4 | [좌우 무작위 청취 기록과 밀집 구간 스테레오 녹음](review/S05.md) |
| [S06 · #26 출발 항공 샷과 신사길에서 떠 있는 구조물 제거](https://github.com/SaehwanPark/project-stride/issues/26) | — | V5 | [같은 위치 전후 컷과 분기 통과 영상](review/S06.md) |
| [S07 · #27 숲과 해안에서 얼굴·머리카락·의상 명암 복원](https://github.com/SaehwanPark/project-stride/issues/27) | — | V2 | [같은 포즈의 4광원 정면·후면 비교](review/S07.md) |
| [S08 · #28 중계에서 플레이 HUD를 걷어내고 추월 두 사람을 담기](https://github.com/SaehwanPark/project-stride/issues/28) | — | V6 | [동일 추월의 플레이·중계 비교 영상](review/S08.md) |

**단계 승인** — 고속에서 주자와 라인이 보이고, 효과음 유실·중복과 잔류음이 없다. 노면·접근 방향 청취, 프롭·노출·중계 가림을 검수한다.

## P2 · 선수 한 명을 최종 품질로 제작

| 슬라이스 | 직접 선행 | 명세 | 검수 기록 |
|---|---|---|---|
| [S09 · #29 전용 주인공과 실제 장착 러닝화를 개러지에서 트랙까지 연결](https://github.com/SaehwanPark/project-stride/issues/29) | S07 | V2 A3 | [4종 비교 컷·재질 청취와 에셋 명세](review/S09.md) |
| [S10 · #30 전신 가속과 순항에 실제 신발 접지 검수 적용](https://github.com/SaehwanPark/project-stride/issues/30) | S01, S09 | V3 | [측면 슬로모션과 신발별 월드 궤적·최댓값](review/S10.md) |
| [S11 · #31 코너 진입과 탈출을 전신 기울기와 관성으로 표현](https://github.com/SaehwanPark/project-stride/issues/31) | S10 | V3 V4 | [양방향 성공·실패 후방과 측면 영상](review/S11.md) |
| [S12 · #32 체력과 의지를 표정·호흡·탈진 자세로 전달](https://github.com/SaehwanPark/project-stride/issues/32) | S09, S10 | V4 A5 | [무음 영상 및 화면 없는 청취 판독표](review/S12.md) |
| [S13 · #33 개러지에서 선수와 주법을 먼저 보여주기](https://github.com/SaehwanPark/project-stride/issues/33) | S09, S10 | V6 | [두 화면 크기의 선택→출발 영상](review/S13.md) |

**단계 승인** — 주인공 한 명의 장비 선택부터 가속·코너·탈진까지 얼굴과 몸, 소리가 연결된다. 실제 신발 접지와 네 광원에서 승인한다.

## P3 · 숲에서 해안까지 대표 20초

| 슬라이스 | 직접 선행 | 명세 | 검수 기록 |
|---|---|---|---|
| [S14 · #34 숲 출구에서 해안으로 열리는 약 20초의 무대 제작](https://github.com/SaehwanPark/project-stride/issues/34) | S06, S07 | V5 A4 | [양 경로의 연속 영상과 환경음 단독 녹음](review/S14.md) |
| [S15 · #35 바람막이에서 옆으로 빠져나오는 수동 슬링샷](https://github.com/SaehwanPark/project-stride/issues/35) | S05, S11, S14 | V1 A4 | [성공·실패 입력 테이프와 무HUD 스테레오 영상](review/S15.md) |
| [S16 · #36 ZONE과 마지막 스퍼트를 서로 다른 동작과 소리로 연출](https://github.com/SaehwanPark/project-stride/issues/36) | S12, S15 | V4 A5 | [발동 전후 입력·틱과 영상, 축소 효과 비교](review/S16.md) |
| [S17 · #37 경기 흐름에 맞춰 변하는 오리지널 음악과 믹스](https://github.com/SaehwanPark/project-stride/issues/37) | S03, S12, S14 | A6 | [스템 출처와 두 페이스 전체 믹스·무음악 비교](review/S17.md) |
| [S18 · #38 직접 만든 역전 20초를 다시 보고 싶은 장면으로 완성](https://github.com/SaehwanPark/project-stride/issues/38) | S08, S13, S16, S17 | V6 A6 | [20초 실시간 원본·중계·실패 영상과 검수표](review/S18.md) |

**단계 승인** — 일반 입력으로 성공과 실패를 재현한다. 경쟁자도 주인공과 구분되는 전용 외형을 쓴다. AI 판독·재관람 평가를 통과한 원본을 이후 비교 기준으로 동결한다.

## P4 · 출발부터 결과와 중계까지 한 경기

| 슬라이스 | 직접 선행 | 명세 | 검수 기록 |
|---|---|---|---|
| [S19 · #39 출발 전 선수 소개와 스타트 신호를 조작에 연결](https://github.com/SaehwanPark/project-stride/issues/39) | S18 | V4 A5 | [정상·생략 두 경로의 녹화와 틱 비교](review/S19.md) |
| [S20 · #40 더트·얕은 물·신사 계단에 높이와 재질 부여](https://github.com/SaehwanPark/project-stride/issues/40) | S18 | V3 V5 A3 | [두 분기 주행과 접지 확대·기록 비교](review/S20.md) |
| [S21 · #41 일곱 라이벌과 관중이 기억되는 최종 직선](https://github.com/SaehwanPark/project-stride/issues/41) | S18 | V2 A6 | [8인 후방 비교표와 선두 교체 영상·믹스](review/S21.md) |
| [S22 · #42 결승선에서 승패와 개인 기록을 분리해 보여주기](https://github.com/SaehwanPark/project-stride/issues/42) | S19, S20, S21 | V6 A2 | [승패별 장면과 기록·고스트 비교](review/S22.md) |
| [S23 · #43 한 경기의 승부처를 압축한 개인 하이라이트](https://github.com/SaehwanPark/project-stride/issues/43) | S22 | V6 A1 | [두 입력 테이프의 전체 리플레이와 성능·청취 보고](review/S23.md) |

**단계 승인** — 정규와 두 분기, 승패와 기록, 8인 밀집·완주·재시작·중계 복귀 전체를 검수한다. 대표 구간과 동일한 판독·재관람 조건을 적용한다.

## P5 · 검증된 경험을 캠페인으로 확장

| 슬라이스 | 직접 선행 | 명세 | 검수 기록 |
|---|---|---|---|
| [S24 · #44 두 번째 대회에서 캠페인 진출과 고스트 재도전 연결](https://github.com/SaehwanPark/project-stride/issues/44) | S23 | V5 A6 | [두 대회 연속 주행·저장 호환·밸런스 보고](review/S24.md) |

**단계 승인** — 두 대회의 해금·기록·저장 호환과 균형을 검토한다. 이전 대회 품질이 유지될 때만 추가 코스와 장비를 확대한다.

## S25 이후 제작 순서

**최우선 목표는 Blender로 만든 독자적인 선수 조형과 전신 질주가 우마무스메 일반 레이스를 능가하는 것이다.** P1~P5는 완료 이력이다. 이전의 성능·종합 승인 항목을 반복하지 않는다. 새 대회·장비 확장과 성능 최적화는 이 순서에서 제외한다.

한 번에 8명을 제작하면 리그·타이밍·미감 결함이 전체로 퍼진다. 기존 S25–57 01 모델은 사용자 결정으로 기각되었다. 현재는 [S58–S69](review/isol-from-scratch.md)의 원화 기반 신규 제작이 최우선이다. 02–08 동결, 01 정본의 파츠별·정적 통합·실제 게임 검수가 모두 합격하기 전 7인 확대 금지. 아래 P6~11차는 역사적 기록이다. 일반 검수는 [독립 두 안과 시각 판정](06-review-guide.md#독립-두-안과-시각-판정), S58–S69는 절대 원화/시트 검수를 우선한다.

### P6 · 한이솔의 조형과 변형

| 슬라이스 | 직접 선행 | 명세 | 완료 증거 |
|---|---|---|---|
| [S25 · #70 한이솔의 후방 실루엣과 질주 원화 확정](https://github.com/SaehwanPark/project-stride/issues/70) | S24 | V2 V3 | [원화·흑백 회전과 두 보폭의 포즈 판독](review/S25.md) |
| [S26 · #71 Blender에서 한이솔의 얼굴과 전신을 연속 메시로 제작](https://github.com/SaehwanPark/project-stride/issues/71) | S25 | V2 V3 | [회전과 최대 굴곡, 개러지 시험 로드](review/S26.md) |
| [S27 · #72 포니테일·경기복·네 러닝화에 고유 형태와 재질 부여](https://github.com/SaehwanPark/project-stride/issues/72) | S26 | V2 | [무채색 신발 네 켤레와 다섯 광원의 얼굴·등판](review/S27.md) |
| [S28 · #73 전용 변형 리그와 표정으로 개러지에서 출발까지 연결](https://github.com/SaehwanPark/project-stride/issues/73) | S27 | V2 V4 | [한이솔의 준비와 첫 두 걸음](review/S28.md) |

### P7 · 전신 질주와 실시간 접지

| 슬라이스 | 직접 선행 | 명세 | 완료 증거 |
|---|---|---|---|
| [S29 · #74 Blender 키프레임으로 가속·고속 순항·전력질주 재제작](https://github.com/SaehwanPark/project-stride/issues/74) | S28 | V3 | [세 주기·착지와 저속 영상](review/S29.md) |
| [S30 · #75 세 주법과 네 신발에서 지지와 반발을 실시간으로 연결](https://github.com/SaehwanPark/project-stride/issues/75) | S29 | V3 A3 | [세 주법과 네 신발의 좌우 지지, 두 계단과 자기 발 387회의 동시 녹화](review/S30.md) |
| [S31 · #76 코너·추월·ZONE과 탈진에 서로 다른 전신 연기 부여](https://github.com/SaehwanPark/project-stride/issues/76) | S30 | V1 V3 V4 | [좌우 추월과 실패·회복·결승, 가림 시험 12/12](review/S31.md) |

### P8 · 두 선수의 추월

| 슬라이스 | 직접 선행 | 명세 | 완료 증거 |
|---|---|---|---|
| [S32 · #77 02번 라이벌의 체형과 주법을 한이솔과 구별](https://github.com/SaehwanPark/project-stride/issues/77) | S31 | V2 V4 | [등번호·색을 가린 6개 구도와 양 코스의 교차·가림·발 고정 검사](review/S32.md) |
| [S33 · #78 해안 추월과 ZONE을 직접 조작하고 다시 보고 싶은 장면으로 완성](https://github.com/SaehwanPark/project-stride/issues/78) | S32 | V1 V4 V6 | [성공·이른 이탈 무편집 주행, 연속 632틱의 경합·중계와 결과 복귀](review/S33.md) |

### P9 · 8인과 두 대회

| 슬라이스 | 직접 선행 | 명세 | 완료 증거 |
|---|---|---|---|
| [S34 · #79 03~08번까지 전용 외형과 달리기 개성 확장](https://github.com/SaehwanPark/project-stride/issues/79) | S33 | V2 V3 V4 | [3방향 24회 식별표, 밀집 출발과 양 코스의 고무 접지·교차, 실시간 추월](review/S34.md) |
| [S35 · #80 두 대회에서 선수 중심의 조명·노면·중계 완성](https://github.com/SaehwanPark/project-stride/issues/80) | S34 | V1 V2 V5 V6 | [두 코스의 8인 영상·비교표, 분기·순위·PB·결과 복귀와 남은 반례](review/S35.md) |

## 일반 레이스 비교감사 후속

| 슬라이스 | 직접 선행 | 명세 | 완료 증거 |
|---|---|---|---|
| [S36 · #94 연속 추월 전후 순위와 재역전 상대](https://github.com/SaehwanPark/project-stride/issues/94) | S33, S35 | V6 | [해안 5위 → 1위와 04번의 재역전](review/S36.md) |
| [S37 · #93 단독 결승 직선에서의 표정과 힘](https://github.com/SaehwanPark/project-stride/issues/93) | S31, S35 | V4, V6 | [해안 단독 질주와 측면 판정, 결과 복귀](review/S37.md) |
| [S38 · #97 조작 중 선두 진입 실황](https://github.com/SaehwanPark/project-stride/issues/97) | S35, S36 | A6, V6 | [두 잔디 구간과 해안 ZONE 뒤의 선두 교체](review/S38.md) |
| [S39 · #100 추종과 돌파 종료 뒤의 안내](https://github.com/SaehwanPark/project-stride/issues/100) | S33, S38 | V1, V6 | [해안 재역전·이른 이탈·재시작과 노을항의 추종 해제](review/S39.md) |
| [S40 · #103 발걸음을 따라 흐르는 ZONE 후류](https://github.com/SaehwanPark/project-stride/issues/103) | S31, S33, S39 | V1, V3 | [해안 조향·감속과 02 돌파, 04 재역전 전후의 소진](review/S40.md) |
| [S41 · #106 도움말 버튼과 Space 주행 입력 분리](https://github.com/SaehwanPark/project-stride/issues/106) | S33, S39, S40 | V6 | [마우스로 닫은 뒤 스퍼트·ZONE과 키보드 버튼 조작](review/S41.md) |
| [S42 · #109 탈진 회복과 ZONE 재입력](https://github.com/SaehwanPark/project-stride/issues/109) | S31, S39, S40, S41 | V6 | [해안 탈진 중 입력과 회복 직후 해제·발동](review/S42.md) |
| [S43 · #115 한이솔의 부드러운 눈매와 한 호흡](https://github.com/SaehwanPark/project-stride/issues/115) | S26, S28, S31, S37 | V2, V4 | [해안 소개와 단독 결승에서 본 시선과 입술 접촉](review/S43.md) |

## 10차 · 여덟 선수 아트 개선

[전문가 의견](review/expert-feedback-10.md)과 [선수별 제작 방향 및 공통 인수 조건](review/cast-art-10.md)으로 일곱 슬라이스를 구현했다. [통합 결과](review/S50.md)에 실제 경기 근거와 가림 구간을 남겼다. 이슈 제목의 P0–P2는 이번 작업 내 우선순위다.

| 슬라이스 | 직접 선행 | 명세와 검수 기록 |
|---|---|---|
| [S44 · #120 조명 속에서 살아나는 얼굴과 전신 윤곽](https://github.com/SaehwanPark/project-stride/issues/120) | S34, S43 | V2 · [숲길과 해안 추월](review/S44.md) |
| [S45 · #121 눈매와 홍채로 구별되는 여덟 얼굴](https://github.com/SaehwanPark/project-stride/issues/121) | S44 | V2 · [눈매와 홍채](review/S45.md) |
| [S46 · #122 추격의 호흡부터 결승의 감정까지](https://github.com/SaehwanPark/project-stride/issues/122) | S45 | V4 · [경기 중 호흡과 감속](review/S46.md) |
| [S47 · #123 첫 발과 팔치기에서 유연한 관절과 손](https://github.com/SaehwanPark/project-stride/issues/123) | S44 | V2·V3 · [관절과 손](review/S47.md) |
| [S48 · #124 주법마다 다른 반발과 결승 뒤 이완](https://github.com/SaehwanPark/project-stride/issues/124) | S46, S47 | V3·V4 · [주법과 결승 검수](review/S48.md) |
| [S49 · #125 머리부터 옷단까지 이어지는 경기복과 바람](https://github.com/SaehwanPark/project-stride/issues/125) | S48 | V2·V4 · [재단과 바람](review/S49.md) |
| [S50 · #126 밀집 추월과 중계에서도 이어지는 개인차](https://github.com/SaehwanPark/project-stride/issues/126) | S49 | V1·V2·V3·V4·V6 · [출전표·가림과 중계](review/S50.md) |

## 11차 · 질주 중 뒤팔

[S51 · #134 뒤팔의 궤적과 손의 회수](https://github.com/SaehwanPark/project-stride/issues/134) · 직접 선행 S50 · V3·V4 · [비교 근거](review/race-audit-11.md) · [8인 교정과 정속 확인](review/S51.md)

## 12차 · 01 이전 모델 기각 및 원화 기반 전면 재구축

[전문가 2차 의견](review/expert-feedback-2.md), [기존 실패 기록](review/isol-progress.md), [신규 상세 계획/DAG](review/isol-from-scratch.md), [사용자 지정 참조 시트 프롬프트](review/isol-reference-sheets.md). #138–143/S52–S57 및 PR #144–148은 당시 모델의 미적 목표 실패로 대체한다. **[#149 총괄](https://github.com/SaehwanPark/project-stride/issues/149) 순서**: #150–151 마스터 및 상세 시트 → #152–158 파츠별 Blender 제작/검수 → #159 정적 전신 → #160 리깅·동작 → #161 실제 게임 인수. 개별 또는 통합 미달/미확인 시 문제 파츠나 시트로 회귀한다. 01만, 이전 베이스 재사용 금지. 이전 버전과 이력 보존.

v0.63.0에 [정적 전신](review/S67.md), [새 리깅과 동작](review/S68.md), [통합과 실제 경기](review/S69.md)를 차례로 반영했다. 마지막 기록에는 검수한 추월과 별도로 슬링샷을 비롯한 확인 범위의 한계를 적었다. 제작 AI의 판단과 사용자·전문가 확인을 구분한다. 당시 02–08은 동결했다.

## 검증 계층

[정본 Pass Gate](06-review-guide.md#pass-gate)와 [테스트 전략](engineering/testing-strategy.md)을 따른다. S58–67은 시트·정적 파츠/전신 인수, S68은 Blender 리깅·동작, S69에서만 실제 게임 통합 인수를 평가한다. 문서·스킬 변경에서 테스트·CI를 실행하지 않으며 코드 변경분에 기본 검증 명령을 한 번 적용하고 영향받는 계층만 추가한다.

1. **계약** — 동일 시드·입력의 최종 좌표와 순위, 이벤트 순서, 성공·실패 경계를 확인한다. 주행 변경 시 정규·두 분기 완주에서 끼임과 추락 0건. 대량 밸런스 조사는 별도 과제로 둔다.
2. **에셋** — 출처·사용 조건·변환 설정과 로딩 실패 대안을 기록한다. 리그·표정·밑창, GLB 단위·UV·bbox·앵커, 음원 루프·채널·피크를 해당 자산별로 확인한다.
3. **실시간 경험** — 정상 재생을 우선하고 필요한 경우에만 해당 구간을 고정 틱으로 진단한다. 변경된 화면·소리와 동작 오류를 [검수표](06-review-guide.md)에 남긴다. 과도한 단위 테스트로 주관적 판독을 대신하지 않는다.

## 범위 통제

팔 각도 하나, 렌더러 전환, 효과 개수만을 완료 목표로 삼지 않는다. 근접 비교에서 원인을 찾고 실제 주행에서 개선을 보인다. 전용 원화·애니메이션·연기·음악이 필요하면 선행 제작물과 권리 상태를 이슈에 적는다. 임시 자산은 승인본과 구분한다.
