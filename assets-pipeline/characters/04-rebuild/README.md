# 04 · 시라유키 렌

[원화 X](../04/turnaround.png) · [개인 제작 시트와 채택 기준](../../../docs/review/S121.md) · [#195](https://github.com/SaehwanPark/project-stride/issues/195)

각 단계의 파이썬 파일과 Blender 5.3.1 원본을 함께 관리한다. 폴더 안의 파일은 파츠별 편집용이다. 같은 이름의 통합 파일에는 해당 단계에서 처음 만든 파츠만 담는다. 제작 원화에서 똑바로 선 상태의 정면 x−244, 위에서부터의 행, 측면 570−x를 사용한다. `draft.point`가 바닥 1004, 전방 −Y, 본인 왼쪽 +X에 맞춘다. 도면 한 칸당 1.84mm는 조립 전 작업 축척이다. 신장 설정으로 쓰지 않는다.

검토용 출력은 저장소 루트에서 매번 비어 있는 출력 폴더를 지정한다. 각 단계의 해시는 이 디렉터리에서 `shasum -a 256 -c s번호.sha256`로 해당 커밋에서 확인한다.

## S122 · 얼굴 04A–J

`head.blend` · [검수](../../../docs/review/S122.md) · [해시](s122.sha256). A 턱과 얼굴, B 귀, C 흰자, D 채색한 홍채, E 윗속눈썹, F 아래와 꼬리, G 눈썹, H 코선, I 입선, J 입 안쪽이다. 얼굴 조명은 FaceLight를 유지한다. `head.TAKES`가 눈과 입, 턱의 같은 토폴로지에 값을 보낸다.

```sh
blender -b --factory-startup --python-exit-code 1 -P assets-pipeline/characters/04-rebuild/head.py -- .stride-04.local/prints/base head still parts
blender -b --factory-startup --python-exit-code 1 -P assets-pipeline/characters/04-rebuild/head.py -- .stride-04.local/prints/study faces
```

## S123 · 묶음 04K–S

`tied.blend` · [얼굴 조합과 검수](../../../docs/review/S123.md) · [해시](s123.sha256). K 뒤통수, L 올린 가닥, M 앞머리, NL·NR 귀 앞, O 가운데 고리, P·Q 양쪽 고리, R 묶음, SL·SR 정면·후면 장식이다. 묶음 방향과 옆머리는 `flow`로 구별한다. 밝은 쪽은 `Satin`, 그늘은 `SatinDark`를 각 정점에 기록했다. 두 색을 GLB로 옮길 때도 정점별로 보존한다.

```sh
blender -b --factory-startup --python-exit-code 1 -P assets-pipeline/characters/04-rebuild/gather.py -- .stride-04.local/prints/hair tied wide album parts
```

## S124 · 체형 04T01–08

`figure.blend` · [판정](../../../docs/review/S124.md) · [해시](s124.sha256). T01 목과 쇄골, T02 상의 바탕, T03 양팔, T04 손바닥 바탕, T05 엄지, T06 나머지 네 손가락, T07 쇼츠, T08 양다리. 양손과 양다리는 L·R 별도 원본이다. 각 말단 좌표가 팔과 다리의 단면과 함께 다음 단계의 의상에 쓰인다.

```sh
blender -b --factory-startup --python-exit-code 1 -P assets-pipeline/characters/04-rebuild/reach.py -- .stride-04.local/prints/fit figure total parts
blender -b --factory-startup --python-exit-code 1 -P assets-pipeline/characters/04-rebuild/reach.py -- .stride-04.local/prints/digits hands hand
```

## S125 · 04U–W 경기복

[검수 도판](../../../docs/review/S125.md) · [해시](s125.sha256). `kit.blend`에 상의와 흰 가슴판, 앞뒤 번호·양옆 가장자리와 소매, 윗깃과 금테, 양쪽 손목·장갑·패드, 쇼츠와 양말이 들어 있다. `figure`를 부를 때에는 `04T02`, `04T04L`, `04T04R`, `04T07` 바탕을 제외한다. U07·08의 목 쪽과 가슴 꼭짓점은 고정하고 바깥 가장자리만 반동하도록 분리했다.

```sh
blender -b --factory-startup --python-exit-code 1 -P assets-pipeline/characters/04-rebuild/regalia.py -- .stride-04.local/prints/uniform kit total parts
blender -b --factory-startup --python-exit-code 1 -P assets-pipeline/characters/04-rebuild/regalia.py -- .stride-04.local/prints/pads gloves hand
blender -b --factory-startup --python-exit-code 1 -P assets-pipeline/characters/04-rebuild/regalia.py -- .stride-04.local/prints/neckline gloves collar
```

## S126 · 에어로 카본 04X01–11

[정지 좌표와 근거](../../../docs/review/S126.md) · [해시](s126.sha256). `aero.blend`에 L·R 고무, 지지부, 중창, 갑피, 뒤축, 옆선, 앞코, 설포, 끈 구멍, 끈, 매듭을 저장했다. 접지 고무 오브젝트에는 `rubber` 속성, 표본이 있는 부분에는 `contact`와 `soleIndex`가 있다.

```sh
blender -b --factory-startup --python-exit-code 1 -P assets-pipeline/characters/04-rebuild/carbon.py -- .stride-04.local/prints/pair aero pair parts
blender -b --factory-startup --python-exit-code 1 -P assets-pipeline/characters/04-rebuild/carbon.py -- .stride-04.local/prints/underside aero tread
```

## S127 · 조립 원본

[`ren.blend`](ren.blend) · [다섯 방향의 판정](../../../docs/review/S127.md) · [해시](s127.sha256). `meet.make`가 72개 파츠를 불러오고 `neckline`이 T01에서 칼라 안쪽을 부분 보정한다. 원본과 이 조합의 차이를 유지한다. 제작 조명은 S122부터 동일하다.

```sh
blender -b --factory-startup --python-exit-code 1 -P assets-pipeline/characters/04-rebuild/meet.py -- .stride-04.local/prints/assembly ren
```

마지막 인수를 `shape`, `effort`, `joy`, `seam`으로 바꾸면 실루엣, 표정, 칼라 가림을 볼 수 있다. 중립 파일의 파츠 이름과 `Satin`, `SatinDark`, `FaceLight`, `contact`, `flow`를 리그와 GLB 전달 때 유지한다.

## S128 · 스트라이드

[runner.blend](runner.blend) · [검수](../../../docs/review/S128.md) · [해시](s128.sha256). Shirayuki 리그의 액션 편집 범위는 0–100이다. 각 액션의 seconds와 loop를 사용한다. Measure 5.2초의 마지막 자세에서 Pitch의 첫발로 이어진다. Long은 0과 50에서 각각 왼발과 오른발이 닿고 16과 66에서 이지한다. 얼굴의 Key 데이터에는 전체 표정 견본이 들어 있다. 별도로 볼 때는 Key 애니메이션을 해제하고 원하는 채널만 올린다.

```sh
d=.stride-04.local/prints
mkdir -p "$d"/{take,study}
blender -b --factory-startup --python-exit-code 1 -P assets-pipeline/characters/04-rebuild/fitting.py -- "$d"/take record
blender -b --factory-startup --python-exit-code 1 -P assets-pipeline/characters/04-rebuild/fitting.py -- "$d"/study race take
```

마지막 명령에서 race를 measure 또는 long으로 바꾸면 준비와 측면 인쇄본을 얻는다. check는 두 번째 인자 없이 출발·제동·가속·질주의 표본을 검사한다.

## S129 · 04 경기 전달

[경기 판정과 영상](../../../docs/review/S129.md) · [원본과 게임 파일별 해시](s129.sha256) · [04 슬롯](../../../src/view/ren/slot.ts)

빈 경로에 새 GLB를 만든다. S128의 runner.blend를 해시로 대조하고 관절 130개와 557개 메시, 얼굴 채널 16개, 두 신발의 접지 표지 12개가 모두 있어야 한다. Satin과 SatinDark는 밝은 부분과 그늘의 선형 RGB를 담는다. FaceLight는 별도로 유지한다. `04.glb?ren=04.129.1`로 불러오며 원본 식별자, 렌의 고리 관절·동작과 각 재질을 확인한다.

```sh
mkdir -p .stride-04.local/delivery
blender -b --factory-startup --python-exit-code 1 -P assets-pipeline/characters/04-rebuild/delivery.py -- .stride-04.local/delivery/04.glb
```

전방 거리는 같은 경로와 바퀴에 있는 선수를 진행 방향으로 투영한다. 상대와의 거리와 속도 차이, 슬링샷과 막판 스퍼트가 Break 비중을 바꾼다. 결승 이후에도 진행한 거리와 지지를 읽으며 Brace에서 Coast로 넘어간다.
