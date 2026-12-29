# 06 하야세 소라 · Blender 제작 원본

[정본과 제작 도면의 판정](../../../docs/review/S139.md) · [#197](https://github.com/SaehwanPark/project-stride/issues/197)

Blender 5.3.1을 저장소 루트에서 `blender -b -noaudio --factory-startup --python-exit-code 1 -P assets-pipeline/characters/06-rebuild/파일명.py -- 인수`로 실행한다. 출력 경로는 기존 결과를 덮어쓰지 않도록 빈 폴더를 쓴다. 상대 길이는 1774×887 원화의 픽셀을 기준으로 한다. 본인의 왼쪽이 +x, 아래가 +y, 정면이 +z이고 Blender에서는 정면이 −Y다. 게임 공간으로 옮기는 계수는 픽셀당 1.955 mm다. 설정 키를 뜻하지 않는다.

## S140 얼굴

`feature.py -- EMPTY_FOLDER face still parts`가 [face.blend](face.blend)와 [낱개 파일](face)을 쓴다. jaw / ear / white / iris / lash / rims / brows / tip / sun / mouth / enamel 순이다. 표정은 `enamel grin profile`처럼 고른다. `tiles.py -- EMPTY_FOLDER moods`와 `move`에서 표정과 사선을 본다. [SHA-256](s140.sha256) · [판정](../../../docs/review/S140.md)

## S141 매듭

`comb.py -- <빈 폴더> braids grin parts`로 06L–U를 각각 기록한 뒤 얼굴을 조합해 그린다. `braids smile back`은 반대편과 위에서 본다. `braids.blend`는 머리카락과 핀만 담는다. [SHA-256](s141.sha256) · [판정](../../../docs/review/S141.md)

## S142 체형

`form.py -- <빈 폴더> form all parts`로 06V–AG를 나눠 저장한다. `form hands`로 왼손을 따로 본다. 조합에서 연습복 W·X·Z는 빼고 목·다리·양손만 남긴다. [SHA-256](s142.sha256) · [판정](../../../docs/review/S142.md)

## S143 경기복

`kit.py -- <빈 폴더> track all parts`로 연습복을 제외하고 06AH–AU를 저장한다. `track shorts`는 허리·옆선·밑단만 남긴다. `track.blend`에는 새 경기복만 있다. [SHA-256](s143.sha256) · [판정](../../../docs/review/S143.md)

## S144 하이드로

`hydro.py -- <빈 폴더> hydro parts`로 06AV–BH를 저장한다. `hydro sole`은 발바닥과 발등, `hydro pair`는 발목에 양쪽을 맞춘다. 접점은 AY의 `contact`와 `soleIndex`에 있다. [SHA-256](s144.sha256) · [판정](../../../docs/review/S144.md)

## S145 전신

`startline.py -- <빈 폴더> stance`로 S140–144를 대조하고 중립 전신을 묶는다. `head grin`과 `field`는 웃음 및 머리를 가린 옷 비교다. `stance.blend`는 촬영용 복제와 카메라를 뺀 정적 원본이다. [SHA-256](s145.sha256) · [판정](../../../docs/review/S145.md)

## S146 리그와 동작

Blender 5.3.1에서 `trial.py -- <검수 폴더>/34 bind` → `36 channel 34` → `37 runner 36`. 각 번호마다 새 형제 폴더를 쓴다. 같은 방식으로 `38 attack 37`, `39 field 37`, `40 grid 37`을 렌더한다. `runner.blend`의 Hayase06 동작은 0–100이며 `seconds`가 한 동작 길이다. 얼굴 동작은 별도 키 데이터에 있다. [SHA-256](s146.sha256) · [판정](../../../docs/review/S146.md)

## S147 · 06 경기 전달

[S146 저장본](s146.sha256)을 확인하고 [06.147.1 GLB](../../../public/assets/characters/06.glb)로 전달한다. 출력 경로는 새로 만든다. [해시](s147.sha256) · [슬롯](../../../src/view/sora/slot.ts) · [한 경기](../../../docs/review/S147.md)

```sh
mkdir -p .stride-06.local/delivery
blender -b -noaudio --factory-startup --python-exit-code 1 -P assets-pipeline/characters/06-rebuild/delivery.py -- .stride-06.local/delivery/06.glb
```

하나의 스킨에 105개 본과 18개 표면, 13개 골격 동작과 Acting을 담았다. 눈과 입, 턱이 따로 움직인다. 밝은 면과 어두운 면의 정점색과 얼굴의 밝기를 유지한다. `hydro_runner`에 실제 고무 접점 12개를 실었다. `rival_5`는 구간 속도와 발 교대에 맞춰 민트색 끝가닥이 짧은 매듭보다 늦게 돌아오고, 가까운 쪽 팔꿈치를 접는다.

## S167 · 소라의 턱 아래와 옷깃, 두 팔의 교대

같은 delivery.py 명령으로 보존된 리그를 열어 전달 시점에 동작과 색을 갱신한다. 이전 전달 스크립트는 S147 당시 커밋에 있다. [변경 원본과 출력](s167.sha256) · [경기 비교](../../../docs/review/S167.md)
