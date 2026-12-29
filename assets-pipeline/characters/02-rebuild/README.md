# 02 아오이 스칼렛 · 조형 원본

[원화](../02/turnaround.png)와 [S103 시트](../../../docs/review/S103.md)를 기준으로 만든 Blender 5.3.1 파츠다. 게임의 02 GLB와 독립적으로 열 수 있다. 시트를 텍스처나 배경으로 사용하지 않는다.

- `atelier.py`는 원화 y=980을 지면으로 놓고 y=11까지의 969단위를 1.67 m에 맞춘다. 경기 격자 안의 제작 치수다. 선수의 공식 신장 설정은 없다. 얼굴 시트의 y=243이 원화의 y=154가 된다. +X가 본인 왼쪽, −Y가 정면, +Z가 위다.
- `skull.py`의 단면은 귀 앞을 기준으로 한다. 코끝·입둘레는 중앙에 국한하고 눈확은 관자까지 매끄럽게 잇는다. 같은 단면 위에 후속 파츠를 얹는다.
- 검수용 카메라와 조명은 파일을 저장한 **뒤** 적용한다. 작업 파일은 메시와 색, 컬렉션만 갖고 있다.

저장소 루트에서 아래처럼 실행한다. 마지막 인자 `clay`를 생략하면 원색과 그림자를 본다.

```sh
blender -b --factory-startup --python-exit-code 1 \
  --python assets-pipeline/characters/02-rebuild/portrait.py -- \
  .stride-02.local/prints/face skull clay
```

## S104 · 얼굴

정본은 이 디렉터리의 생성 스크립트와 그에 대응하는 조립본 [ready.blend](ready.blend)다. [파츠](ready/)는 별도 편집이 가능한 같은 리비전의 작업 파일이다. [저장 당시의 파일 해시](s104.sha256) · [비교 기록](../../../docs/review/S104.md). 원 출처는 프로젝트가 제공한 S32 Y, 상세 도판은 S103 내장 ImageGen, 실제 메시는 이 프로젝트 전용으로 신규 제작했다. 원본 도판과 지시문은 비공개로 유지한다.

- `portrait.py`의 마지막 단계를 `ready parts`로 두면 조립본, 인쇄용 PNG와 02A–J를 저장한다. `exhale`, `smile`, `laugh`, `wink`, `blink`, `alert`, `effort`는 정적인 변형을 확인하기 위한 입력이다. 등록된 본과 애니메이션은 없다.
- 02A의 관자와 02B 귓바퀴는 귀 중심 (±62.8, 162, 5) 부근에서 만난다. 02C–G의 각막·홍채·눈꺼풀·속눈썹·눈썹은 같은 두상 표면에 맞춘다. 02H–J의 코끝, 입술, 입 안은 각각 y≈186, 212, 213에 해당한다. 얼굴 1단위는 약 1.06 mm다.
- `Scarlet.mask`의 `FaceLight`는 얼굴 정점에 붙은 최소 밝기다. 앞으로 내보낼 때 보존해야 한다. `paint`와 `shade`는 표시용 sRGB다. `ink`는 안쪽으로 법선을 뒤집은 선에만 지정한다. 선에는 뒷면 제거가 필요하다.

## S105 · 구리 단발과 번개 핀

[조립본](bolt.blend) · [02K–W 독립 파츠](bolt/) · [저장 당시의 해시](s105.sha256) · [대조](../../../docs/review/S105.md). S103의 `hair-01`과 원화, S104의 얼굴이 기준이다. 스크립트가 정본이다.

- 저장소 루트에서 `blender -b --factory-startup --python-exit-code 1 --python assets-pipeline/characters/02-rebuild/bob.py -- .stride-02.local/prints/bob bolt cast parts`. 조립본에는 헤어만 저장한다. `cast`는 출력에만 날숨 표정을 덧붙인다. `cast` 대신 `ready` 또는 `laugh`를 쓰면 그 표정과 함께 저장한다.
- 이마의 가르마는 얼굴 좌표 (+33, 55, 98) 근처다. 뒤쪽 가르마까지 이어지는 다발은 `guide`에 지나는 점, `root`와 `tip`에 시작점과 끝점을 미터로 보존한다. `lock`이 같은 몸체와 색면·윤곽은 함께 움직여야 한다. 핀은 본인 왼쪽 관자 (+83, 100, 65)에서 머리를 모은다. 목덜미·단발 끝과 칼라·어깨의 간격은 전신에서 본다.
- S104 조립본·조형은 그대로다. 작업 중 현재 열려 있는 파일을 라이브러리로 다시 읽으려던 파츠 분리 명령을 고쳤다. `atelier.py`의 현행 해시는 S105에 있다.

## S106 · 체형과 손발

[몸 조립본](stance.blend) · [독립 파츠](stance/) · [저장 해시](s106.sha256) · [검수](../../../docs/review/S106.md). S32 Y와 S103 전신의 정면, 왼쪽과 뒤쪽에서 단면을 잡았다. 옷에 가려진 부분은 훈련복 기준의 보완이다. 머리는 S104·105의 조형을 출력할 때만 올린다. 생성 스크립트를 정본으로 삼는다.

- 저장소 루트에서 `blender -b --factory-startup --python-exit-code 1 --python assets-pipeline/characters/02-rebuild/athlete.py -- .stride-02.local/prints/body stance cast parts`. 손은 `hand fingers`, 발은 `foot ankle`로 본다.
- 02A1은 흉곽 양쪽 48점 경계에 삼각근을 직접 잇고 손목까지 하나로 연결했다. 02A2는 옆구리 단면이다. 02B1–6은 손바닥과 손가락, 02C1–3은 허리에서 갈라지는 훈련용 하의, 다리와 발이다. `Practice`는 임시 훈련복 윗판이다. 손톱과 근육의 색은 각 부위와 같은 파츠에 두었다.
- 뼈의 출발점은 원화 눈금으로 어깨 (±78, 218, 5), 팔꿈치 (±111, 332, 7), 손목 (±151, 453, 24), 엉덩 관절 (±48, 445, 24), 무릎 (±66, 654, 28), 발목 (±102, 886, 4) 부근이다. 실제 회전축·장비 접지·동작은 전신 조합 뒤에 정한다.

## S107 · 레이서백, 등번호와 쇼츠, 리스토밴드

[경기복](racekit.blend) · [독립 파츠](racekit/) · [해시](s107.sha256) · [정적 착장](../../../docs/review/S107.md). S32와 S103의 `kit-01`을 기준으로 S106의 단면에 맞췄다. 숫자와 색면은 같은 곡면을 따르는 자체 도안이다. 생성 스크립트가 정본이다.

- 저장소 루트에서 `blender -b --factory-startup --python-exit-code 1 --python assets-pipeline/characters/02-rebuild/kit.py -- .stride-02.local/prints/kit racekit cast parts`. 몸은 출력에만 붙는다. `vest fit`, `wedge hip`, `wrist bands`로 다른 조합을 본다.
- 02D1–8은 두 판과 파이핑, 옆판, 흰 곡선, Y, 쐐기, 앞뒤 번호다. 어깨 y=170과 옆구리 y=270에서 만난다. 02E1–5는 팬츠와 밑단, 두 색의 띠와 봉제선이다. 02F1은 양쪽 y=425–464의 밴드다. 쇼츠 뒤쪽 띠는 원화의 팔에 가린 구간을 보완했다. 달릴 때 상단과 밑단의 무게는 각각 인접한 몸통·골반을 따라야 한다.

## S108 · 아오이의 에어로 카본

[조립본](aero.blend) · [독립 파츠](aero/) · [해시](s108.sha256) · [검수](../../../docs/review/S108.md). S32와 S103의 `kit-01`에 맞춘 양말과 신발이다. 제작 스크립트를 정본으로 삼는다.

- 저장소 루트에서 `blender -b --factory-startup --python-exit-code 1 --python assets-pipeline/characters/02-rebuild/shoes.py -- .stride-02.local/prints/shoes aero fit parts`. `rubber bottom`으로 밑창을 따로 볼 수 있다. 양쪽을 모두 저장하고 왼발의 착장만 뽑는다. 견본 발 02C3은 출력에만 쓴다.
- 02G1–3은 양말, 중창과 밑창, 02G4–7은 갑피와 뒤축 둘레, 빨간 옆선과 앞코, 02G8–10은 설포, 구멍과 교차 끈이다. 지면 높이는 Z=0이다. 왼발의 뒤축은 원화 깊이 -21.88에서 -7.44, 앞꿈치는 56.56에서 86.67에 접지 정점이 있다. 깊이는 Blender의 -Y를 원화 단위로 환산한 값이다. 양말은 발목에서 종아리로 이어줘야 한다.
- 게임의 `rival_1`은 에어로 카본 고정이다. 흰색 솔의 굴곡과 검붉은 고무 분할을 직접 그렸다. 옆선은 안쪽으로 이어지고 발바닥 안쪽의 고무는 독립되어 있다. 보이지 않는 내부 판재는 모델링하지 않았다.

## S109 · 전신

[전신](lineup.blend) · [검수](../../../docs/review/S109.md) · [해시](s109.sha256). `lineup.py`는 S104–108의 독립 원본 56개를 라이브러리에서 가져온다. 훈련용 윗판·하의와 견본 발은 뺀다. 02U와 02V는 옆얼굴을 교정한 [04 앞머리](fringe/)로 대신한다. 최초 파츠 해시는 그대로 두고 [교정 해시](s109-parts.sha256)를 먼저 적용한다. Blender에서 각 컬렉션의 `source`로 원본을 찾을 수 있다.

- 저장소 루트에서 `blender -b --factory-startup --python-exit-code 1 --python assets-pipeline/characters/02-rebuild/lineup.py -- .stride-02.local/prints/lineup lineup`. 이 파일은 자체 완결형이다. 외부 링크와 프린트용 카메라가 들어가지 않는다. 마지막 인자를 `cut`, `effort`, `laugh`로 바꾸면 무채색 후방이나 해당 감정으로 바꾼 얼굴을 볼 수 있다.
- 교정 원본은 `bob.py`에서 `bolt cast parts`로 제작했다. 시트와 원화는 [S103](../../../docs/review/S103.md)의 로컬 원본을 참조한다. 이번에는 중립 착장까지만 판정했다. 출발과 주행 중 어깨·팔과 머리카락의 간격은 리그와 경기에서 검수한다.

## S110 · 피치 주법과 리깅

[리그·동작 원본](runner.blend) · [저장 해시](s110.sha256) · [검수](../../../docs/review/S110.md). [S109](lineup.blend)에서 출발한다. 관절 위치는 `joints.py`, 분포는 `weights.py`, 주행 키는 `pitch.py`, `pace.py`, `launch.py`, `race_takes.py`, `air.py`에 있다. 공통 기록 도구인 `../track_tools`에는 선수의 형상과 키가 없다.

- 생성 명령은 `blender -b --factory-startup --python-exit-code 1 --python assets-pipeline/characters/02-rebuild/training.py -- .stride-02.local/prints/rig runner`다. 마지막 인자 대신 `Pitch assets-pipeline/characters/02-rebuild/runner.blend 13.5/90 24/57 34/90 45/90 50/-117 58.5/177 66/-90 91/-27`을 쓰면 저장본에서 지정한 프레임과 각도를 본다.
- 앞은 −Y, 위는 Z다. 진행 거리는 게임의 지면이 담당하며 골반의 작은 앞뒤 왕복은 남겼다. 0–100이 한 주기다. 왼발 0–16, 오른발 50–66 지지다. 끝 100은 처음과 겹친다. `Set`은 정렬, `Break`는 출발 두 걸음이다. 출발 첫 50은 `50·√(phase/0.5)`로 읽으며 진입 뒤 84까지는 100배한 실제 위상이다. 첫발 이탈은 28.2843이다. `Short`, `Tempo`, `Pitch`는 2.10, 3.25, 4.43m에 맞췄다. 실제 거리는 시뮬레이션이 정한다.
- `Kick`, `Winded`, `Brake`, `InsideL`, `InsideR`, `Recover`는 추격, 소진, 감속, 좌우 경합, 완주 후 숨 고르기다. 타임라인 초기 선택은 `Pitch` 0–99, 주기당 약 0.422초다. 다른 동작은 Action의 `seconds`와 `loop`를 쓴다. 53가닥은 각각 시작과 끝에 별도 본이 있다. 손가락, 어깨와 무릎 보정, 앞꿈치·발끝과 옷단을 구분한다.
- 얼굴·눈매 12종과 어깨·무릎 4종은 메시별 편집 키다. `Read.*`는 시선·입·깜박임 및 실루엣 보정의 예시다. 게임에서는 달리는 위상과 독립적인 경합 시간으로 시선을 한 번 보낸다. 셰이더의 `FaceLight`와 `ink`, 신발 바닥의 실제 정점을 전달해야 한다.

## S111 · 02 게임용 출력

[시연 기록](../../../docs/review/S111.md) · [게임 파일](../../../public/assets/characters/02.glb) · [출력 해시](s111.sha256). Blender 5.3.1에서 `blender -b --factory-startup --python-exit-code 1 --python assets-pipeline/characters/02-rebuild/field.py -- .stride-02.local/prints/02.glb`로 내보낸다. `runner.blend`의 SHA-256을 확인하고 자체 모델만 기록한다.

- 게재 판본은 02.111.1이다. +Y가 위, +Z가 진행 방향이다. 단위는 m다. `COLOR_0`과 `_SHADE`에 두 색을 넣고, 얼굴은 UV의 첫 좌표에 빛 마스크, 밑창은 (0.5,1)에 고무를 표시했다. 뒤축·앞꿈치·발끝의 실제 좌우 정점은 신발의 extras에 있다.
- 11개 몸 동작은 골반과 각 관절 키를 전달한다. `Scan`은 눈과 입을 검수할 수 있는 예시다. 게임에서는 실제 경합과 호흡을 읽어 시선과 표정을 혼합한다. 기존 02는 [교체 직전](https://github.com/SaehwanPark/project-stride/blob/6fb1bbe/public/assets/characters/02.glb)에 남아 있다. 기록 형식과 주행 규칙을 바꾸지 않았다.
