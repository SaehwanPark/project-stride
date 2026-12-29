# 03 카제노 미나 · 파츠별 Blender 원본

본 프로젝트용 신규 제작물이다. Blender 5.3.1에서 저장한 형상과 고유 색을 포함한다. [제작 시트](../../../docs/review/S112.md)와 원화는 렌더에 투영하지 않았다. 가로 위치의 원점은 원화 정면 x=231, 앞뒤는 측면 x=577, 바닥은 y=986이다. `drafting.py`는 (본인 왼쪽, 원화 아래, 정면) 순의 세 좌표를 m 단위 (+X, −Z, −Y)로 옮긴다. 원화의 978단위를 경기장 배치용 1.69m에 맞췄다. 신장 설정은 없다.

## S113 · 얼굴

[정면과 양 사선](../../../docs/review/S113.md) · [저장본](ready.blend) · [독립 원본](ready/) · [해시](s113.sha256)

저장소 루트에서 아래처럼 실행한다. 출력은 한 번도 쓴 적 없는 폴더를 지정한다. `parts`로 각 파츠의 .blend를 함께 저장한다. 본문은 검수용 카메라와 배경을 추가하기 전의 메시와 재질이다.

```sh
blender -b --factory-startup --python-exit-code 1 \
  --python assets-pipeline/characters/03-rebuild/portrait.py -- \
  .stride-03.local/prints/head ready parts
```

- 마지막 두 인자를 `oval clay`로 바꾸면 단색 판독용이다. `ear`, `whites`, `lagoon`, `lid`, `tips`, `arch`, `bridge`, `breath`, `ready` 순으로 단계 조합을 확인한다.
- `ready prepare`는 아래를 보며 들이쉬기, `ready laugh`는 눈을 감고 웃는 입이다. 정적 원본에서 작화를 결정하고 리깅은 전신 조합 이후로 분리한다.
- `03A`와 `03B`는 두상과 귀, `03C–G`는 눈꺼풀 안 흰자, 홍채와 반사, 눈선과 속눈썹, 눈썹, `03H`는 코선이다. `03I`는 입을 닫을 때와 벌릴 때의 두 테두리, `03J`는 치아·혀와 안쪽이다. 중립에서 얇게 접힌 내부는 숨을 들이쉴 때 벌어진다.

## S114 · 낮은 왼쪽 묶음

[머리](tied.blend) · [15개 파츠](tied/) · [출력 해시](s114.sha256) · [검수](../../../docs/review/S114.md)

- `blender -b --factory-startup --python-exit-code 1 --python assets-pipeline/characters/03-rebuild/gather.py -- .stride-03.local/prints/knot tied parts`를 실행한다. 검수 화면에만 S113의 얼굴을 덧붙인다. `tied turn`으로 양쪽 사선을 볼 수 있다.
- 03K–O는 안쪽 머리와 목덜미, 뒤통수와 귀를 지나가는 옆머리다. 03P–S는 왼쪽 쓸어 넘긴 머리, 오른쪽 긴 옆머리와 중앙의 가닥, 잔머리다. 03T–U는 핀과 두 겹의 끈이다. 03V–Y는 부채처럼 벌어지는 큰 세 갈래와 잔가닥이다.
- 각 갈래에서 `spine`과 `flex_start`는 부드럽게 휘는 부분의 중앙선과 해당 시작 지점을 나타낸다. `mark`와 `ink`는 반사광과 외곽선이 따를 원본의 이름이다. 현재 관절은 없다.

## S115 · 몸통과 손, 다리

[운동복 위의 체형](athlete.blend) · [개별 파츠](athlete/) · [13개 해시와 소스](s115.sha256) · [검수](../../../docs/review/S115.md)

- `blender -b --factory-startup --python-exit-code 1 --python assets-pipeline/characters/03-rebuild/build.py -- .stride-03.local/prints/body athlete fit parts`에서 S113–114를 검수할 때만 붙인다. `digits hand`로 왼손을 분리해 본다.
- 03Z01 목, 02 파란 상의 재단면, 03–04 팔, 05–06 손바닥, 07–08 엄지, 09–10 네 손가락, 11 쇼츠, 12–13 다리다. 손가락의 `joints`에 손가락마다 굽히는 중심 세 곳과 끝점을 원화 좌표로 남겼다.
- `body.knit`과 `shorts.panel`은 미나 전용 의상 원단의 좌표다. `legs.contour`는 양말을 신길 때 사용할 발목까지의 윤곽이다. 다리 메시는 흰 양말 안쪽에서 끝난다.

## S116 · 비대칭 경기복

[경기복](uniform.blend) · [개별 12개](uniform/) · [해시](s116.sha256) · [검수](../../../docs/review/S116.md)

- `blender -b --factory-startup --python-exit-code 1 --python assets-pipeline/characters/03-rebuild/kit.py -- .stride-03.local/prints/kit uniform head parts`. `watch wrist`는 시계를 찬 왼쪽 팔만 보여 준다.
- 03W00이 S115의 03Z02 연습복 재단면을 대신한다. 함께 붙이지 않는다. 01–04는 테두리와 옆선, 사선과 03, 05–06은 오른팔 소매와 끝, 07–08은 왼손 시곗줄과 문자판이다. 09는 쇼츠 밑단과 솔기다.
- 10과 11은 왼쪽과 오른쪽의 독립 옆자락이다. `ribs`는 위에서 아래로 다섯 점씩, 앞에서 뒤로 다섯 줄이다. 뒷면은 반대로 감긴 별도 원단이다. 불투명한 아래 테두리와 `opacity`가 있는 원단을 구분해 내보내야 한다.

## S117 · 템포 하이브리드

[양말과 신발](tempo.blend) · [개별 26개](tempo/) · [해시](s117.sha256) · [검수](../../../docs/review/S117.md)

- `blender -b --factory-startup --python-exit-code 1 --python assets-pipeline/characters/03-rebuild/tempo.py -- .stride-03.local/prints/foot tempo legs parts`. `tempo left`로 왼쪽을 확대하고 `tempo bottom`으로 바닥을 보며 `CONTACT` 줄로 실제 고무의 12개 지점을 읽는다.
- 03F01–02는 양말, 03–12는 고무와 아치, 흰 중창과 앞뒤 보호부, 13–18은 갑피와 발목 안쪽, 청록색 테이프, 19–26은 혀와 교차 끈, 매듭과 앞덮개다.
- `rubber`가 있는 메시에 한해 접촉에 쓴다. `contact`는 이름, `soleIndex`는 실제 고무 꼭짓점 번호다. Blender에서 읽은 (x, y, z)를 (x, z, −y)로 기록한다.

## S118 · 전신

[미나의 정적 조합](mina.blend) · [입력 목록 및 해시](s118.sha256) · [판정](../../../docs/review/S118.md)

- `blender -b --factory-startup --python-exit-code 1 --python assets-pipeline/characters/03-rebuild/assemble.py -- .stride-03.local/prints/full mina`. S113–117의 각 파일을 먼저 대조한다. 얼굴 10, 머리 15, 체형 12, 의상 12, 양말과 신발 26이다.
- `draft`는 S114 반사면 그대로, `effort head run`과 `laugh head laugh`는 조합한 두 표정, `shape`는 머리와 등번호를 빼고 단색으로 인쇄한다. 인쇄 때만 검수용 사본과 카메라가 생긴다.
- S114의 39개 `.spark` 면은 S118 `light.py`에서 대체한다. 원래 가닥의 단면에서 보간한 곡면을 쓰며 각도와 길이에 따라 청색의 세기가 변한다. `mark`와 `chain`은 계속 같은 가닥을 가리킨다.

## S119 · 균형 주법

[관절과 동작](runner.blend) · [해시](s119.sha256) · [판정](../../../docs/review/S119.md)

```sh
script=assets-pipeline/characters/03-rebuild/training.py
out=.stride-03.local/prints
blender -b --factory-startup --python-exit-code 1 -P "$script" -- "$out/skin" skin
blender -b --factory-startup --python-exit-code 1 -P "$script" -- "$out/motion" runner "$out/skin/skin.blend"
blender -b --factory-startup --python-exit-code 1 -P "$script" -- "$out/check" stored "$out/motion/runner.blend"
```

- 관절과 표정이 붙은 skin에서 `read`, `start`, `beat`, `seam`, `after`, `contact`를 선택한다. `stored`만 저장된 runner의 액션과 얼굴 곡선을 읽는다. 시간 단위는 1칸에 0.01초다.
- Balance의 처음은 왼발 지지다. Watch 끝과 First 시작, First에서 Jog로 넘기는 구간을 지킨다. 표정의 키와 이름은 `feeling.py`, 액션 목록과 루프는 `actions.py`를 따른다. 옆자락과 묶음은 각 액션에 들어 있다.

## S120 · 03 경기 전달

[대열 검수](../../../docs/review/S120.md) · [게임 해시](s120.sha256) · [03.120.1](../../../public/assets/characters/03.glb)

- 저장소 루트에서 `blender -b --factory-startup --python-exit-code 1 -P assets-pipeline/characters/03-rebuild/delivery.py -- .stride-03.local/prints/03.glb`로 내보낸다. 출력 폴더는 먼저 만든다. S119의 runner.blend를 입력으로 쓰며 SHA-256은 GLB scene의 source에 들어간다.
- Y 위, Z 전방의 19개 경주용 메시다. ChiffonL/R은 각각 앞뒷면을 가진다. 색상의 네 번째 성분만 원단 불투명도에 쓰고 Piping은 별도로 그린다. FaceLight는 Oval의 첫 번째 UV에, 고무 표지는 tempo_hybrid의 UV와 노드에 남긴다. Acting은 눈과 입술·턱의 표정 연습이다. 경기에서는 두 부위에 호흡과 시선을 따로 적용한다.
- [이전 경기용 03](https://github.com/SaehwanPark/project-stride/blob/d3b75b9c9f95a7163c289e95dec8a21049d04135/public/assets/characters/03.glb)은 교체 전 커밋에 보존한다. SHA-256 `b26b81e642df6a1ee473873b84d5ac67cef8d510095a1f15e23dd178f4aaa18b`.
