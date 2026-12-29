# 08 히노모토 아키 · 전달 원본

[S34 X 정본](../08/turnaround.png)과 [S157의 개인별 도면](../../../docs/review/S157.md)에서 시작했다. 제작은 Project STRIDE의 Codex, Apple M1 Max 로컬 Blender 5.3.1이다. 이 프로젝트의 08을 제작·검수할 때 쓴다. 시트는 비공개로 둔다. 기존 선수의 조형과 생성 함수, 리그와 키는 가져오지 않는다. 저장본마다 입력과 출력을 해시로 구분한다.

- `grid08.py`의 좌표는 정면 237열에서 본인 왼쪽 거리, 위에서 읽은 행, 측면 587열에서 앞쪽 거리 순이다. 바닥은 985행이며 Blender에서 1단위는 1 m, 위쪽은 +Z, 전방은 -Y다. 화면에서 읽은 픽셀당 0.00170 m는 경기 배치를 위한 제작 값이다.
- `tint08.py`의 색은 sRGB 두 단계 또는 정점별 선형 RGB 쌍이다. 얼굴은 별도 밝기 마스크를 쓴다. `rack08.py`가 조립 전 원본을 보존하고 사본만 나열한다. 각 명령은 새 출력 폴더에서 실행한다.

```sh
blender -b -noaudio --factory-startup --python-exit-code 1 -P stare.py -- <출력 폴더> jaw
```

## S158 얼굴

`stare.py`의 `face plain parts`로 A–J와 조합 `face.blend`를 만든다. `sheet`는 표정 12개와 입 주변 교차를 읽고 `profile`은 측면의 입선을 펼친다. 눈의 위아래 경계와 홍채는 같은 곡면에 맞춘다. [SHA-256](s158.sha256) · [판정](../../../docs/review/S158.md)

## S159 단발

`glass.py`의 `hair parts`가 K–U를 보존한다. `back`은 반대편과 목덜미를, `drive`는 힘을 주는 얼굴을 펼친다. `hair.blend`에는 앞 단계 얼굴을 포함하지 않는다. [SHA-256](s159.sha256) · [판정](../../../docs/review/S159.md)

## S160 체형

`stance08.py`의 `body parts`가 머리를 붙이기에 앞서 체형 조립본과 31개 파츠를 따로 저장한다. `nail`은 손, `calf`는 다리다. W·H0·H5의 연습복과 손 전체는 경기복과 합칠 때 빼고, `tips08.py`의 손가락 각 마디가 장갑과 리그의 기준이 된다. [SHA-256](s160.sha256) · [판정](../../../docs/review/S160.md)

## S161 경기복

`uniform08.py`의 `kit parts`가 의상만 저장한 다음 S158–160과 조합한다. `wear08.fit(EXCLUDE)`는 임시 옷, 손과 덧신을 빼고 몸의 가려지는 부분만 조립 사본에서 줄인다. `back`, `padding`, `mint`는 상의와 손, 종아리의 근접도다. [SHA-256](s161.sha256) · [판정](../../../docs/review/S161.md)

## S162 템포화

`tempo08.py`의 `shoe parts`가 신발을 따로 저장한 뒤 S161의 양말을 끼운다. `opening`은 왼발 당김끈 아래, `underside`는 밑면과 양쪽 옆면이다. `seat08.fit()`으로 신발에 들어간 양말 아랫부분을 맞춘다. [SHA-256](s162.sha256) · [판정](../../../docs/review/S162.md)

## S163 정적 전신

`cast08.py`의 `stance parts`가 `stance.blend`를 보존한다. `face`는 양 사선의 얼굴과 목, `back`은 머리를 숨긴 등과 다리다. `finish08.py`에서 조합에만 적용한 어깨와 옷깃, 허리 안쪽의 색을 추적할 수 있다. [SHA-256](s163.sha256) · [판정](../../../docs/review/S163.md)

## S164 리그와 동작

`runner08.py`를 빈 출력 폴더에 순서대로 실행한다. 예를 들어 같은 상위 경로에서 `02`에 `bind`, `03`에 `faces 02`, `12`에 `runner 03`을 출력한다. 표정과 질주 도판은 `look 03`, `flash 03`, `stride 03`, 저장된 동작은 `rounds 12`, `settle 12`다. `runner.blend` 안의 `Aki08`과 각 Action의 초 단위 길이를 보존한다. [SHA-256](s164.sha256) · [판정](../../../docs/review/S164.md)

## S165 실거리 8인전

`blender -b -noaudio --factory-startup --python-exit-code 1 -P delivery.py -- <새 경로>/08.glb`가 [S164 원본](s164.sha256)의 해시와 Action을 확인한 뒤 [08.165.1](../../../public/assets/characters/08.glb)을 출력한다. [출력 해시](s165.sha256) · [아키의 동작](../../../src/view/aki/stride.ts) · [실제 경기](../../../docs/review/S165.md). 고무 12개 표식은 양쪽 템포 하이브리드 메시와 함께 들어 있다.

## S166 · 아키의 뒤팔과 장갑 회수

같은 delivery.py 명령으로 보존된 리그를 열어 전달 시점에 동작과 색을 갱신한다. 이전 전달 스크립트는 S165 당시 커밋에 있다. [변경 원본과 출력](s166.sha256) · [경기 비교](../../../docs/review/S166.md)
