# 선수 제작 원본

**[02–08 전면 기각 · Dot 승인 장부](../../docs/review/roster-reset.md)** · 01.100.1 원화·모델·모션과 기존 시연본을 보존한다. #193–199는 사용자 판정 실패다. #209·#212는 별도 보류다.

## 경기 전달본 · v0.79.6

[실거리 출전표와 영상](../../README.md#실거리-8인전-출전표) · [게임의 슬롯 검사](../../src/view/athlete.ts). 선수마다 자기 관절과 신발이 들어 있는 파일을 쓴다. 01은 신발 네 켤레를 갖고 있다. 02–08에는 각자 선택한 한 켤레가 있다. 이전 공용 신발과 이전 선수의 제작물은 보존한다.

| 편집 원본과 전달 절차 | 판본 | 경기 파일 | 검사 | 경기 검수 |
| --- | --- | --- | --- | --- |
| [한이솔](01-rebuild/README.md) | 01.100.1 | [01.glb](../../public/assets/characters/01.glb) | [isol](../../src/view/isol/slot.ts) | [S102](../../docs/review/S102.md) |
| [아오이 스칼렛](#02-경기-전달본) | 02.G6.2 | [02.glb](../../public/assets/characters/02.glb) | [aoi](../../src/view/aoi/slot.ts) | [G6 대표 경기 승인](../../docs/review/roster-reset.md#02-g6-대표-경기-통합) |
| [카제노 미나](#03-경기-전달본) | 03.G6.1 | [03.glb](../../public/assets/characters/03.glb) | [mina](../../src/view/mina/slot.ts) | [G6 대표 경기 승인](../../docs/review/roster-reset.md#03-g6-대표-경기-r02) |
| [시라유키 렌](#04-경기-전달본) | 04.G6.1 | [04.glb](../../public/assets/characters/04.glb) | [ren](../../src/view/ren/slot.ts) | [대표 경기 승인](../../docs/review/roster-reset.md#04-g6-대표-경기-r01) |
| [쿠로사키 카이](#05-경기-전달본) | 05.G6.1 | [05.glb](../../public/assets/characters/05.glb) | [kai](../../src/view/kai/slot.ts) | [G6 대표 경기 승인](../../docs/review/roster-reset.md#05-g6-대표-경기-r01) |
| [하야세 소라](06-rebuild/README.md) | 06.167.1 | [06.glb](../../public/assets/characters/06.glb) | [sora](../../src/view/sora/slot.ts) | [S167](../../docs/review/S167.md) |
| [타카네 유즈](07-rebuild/README.md) | 07.156.1 | [07.glb](../../public/assets/characters/07.glb) | [yuzu](../../src/view/yuzu/slot.ts) | [S156](../../docs/review/S156.md) |
| [히노모토 아키](08-rebuild/README.md) | 08.166.1 | [08.glb](../../public/assets/characters/08.glb) | [aki](../../src/view/aki/slot.ts) | [S166](../../docs/review/S166.md) |

01과 06–08은 번호별 `-rebuild` 폴더에서 새 출력 경로와 전달 명령을 확인한다. Blender는 `-b -noaudio`로 실행한다. 루트의 [build.py](build.py)는 01만 배포하며 [S100에서 갱신한 원본](01-rebuild/README.md#s100--011001-실거리-전경과-뒤팔)을 쓴다.

> **이전 제작 기록** · 아래의 01–08 설명과 일괄 빌드 명령은 과거 판본에 해당한다. 현재 작업 폴더에서 구형 `build_cast.py`를 실행하면 이전 모델로 경기 파일을 덮어쓴다. 원화를 다시 확인할 때는 원화 파일과 선수별 제작 기록을 함께 본다.

## 05 경기 전달본

[05 G5 M01 원본 및 G6 승인](https://github.com/SaehwanPark/project-stride/issues/302#issuecomment-8305731929)에 근거한다. 비공개 M1 Max `g6/05/kai-r01`의 extract.py/pack.cjs로 385개 실제 메시·87본, 13개 원래 생성 텍스처와 얼굴/의상 보정 키를 전달한다. SHA-256 `0d55b84a7ab14ed693953266752671a1eaf70671e1b1412069cb5fb6d96b89bb`. 텍스처는 Non-Color 원본이 선형으로 저장된 것으로 새 Kai 렌더에서만 선형으로 읽는다. F01의 실제 Heel/Ball/Tip Medial·Lateral 12개로 지지를 검증한다. 고정 원화 및 G5 자료는 비공개이며 기존 05-rebuild 제작과 별개다. 이전 빌더로 05.glb를 덮어쓰지 않는다.

## 이전 01의 제작 이력

아래는 S25–55 당시 자료다. 이전 생성 명령과 GLB는 [교체 직전 버전](https://github.com/SaehwanPark/project-stride/tree/0a5fafd8dc98feea809471a8a6c03ed15e6a75ca/assets-pipeline/characters)에서만 재현한다. 그 원형, 표정과 주법은 새 01에 이식하지 않는다. 당시 02–08도 일부 공용 제작 모듈을 사용했다.

이전 01 한이솔의 [원화](01/turnaround.png)는 STRIDE를 위해 OpenAI 이미지 생성 도구로 제작했다. [입력과 선택 과정](../../docs/review/s25/prompts.md)을 보관한다. [실루엣 시안](01/silhouette.blend)은 이 프로젝트를 위해 Codex가 Blender 5.3.1에서 작성한 메시, 인쇄, 리그, 포즈다. 비교 영상의 모델이나 텍스처를 가져오지 않았다.

Blender에서 파일을 열어 Material Preview로 인쇄면을 보거나 Rake를 1~73에서 재생한다. 198fps에서 마지막 자세는 첫 자세의 반복이다. 독립 파일로 재출력하려면 Blender의 Python 콘솔에서 다음을 실행한다.

```py
import bpy
bpy.ops.export_scene.gltf(filepath=bpy.path.abspath("//study.glb"), export_format="GLB", export_yup=True, export_skins=True, export_animations=True, export_animation_mode="ACTIONS", export_vertex_color="ACTIVE")
```

`model.py`의 조형 좌표는 cm 단위에 위쪽 +Y, 진행 +Z, 선수의 왼쪽 +X다. Blender 데이터는 m 단위 Z축 위로 변환한다. `rig.py`는 골반이 루트인 뼈와 부모를 기준으로 회전하는 키를 만든다. 게임용 산출물은 선별 후 public 아래에 따로 둔다.

### S52–55 이전 모델

- [S55](../../docs/review/S55.md) [fringe.py](01/fringe.py), [plume.py](01/plume.py)와 [bow.py](01/bow.py)가 앞머리·장단 다발·노란 고리를 나눠 만든다. [hair_bind.py](01/hair_bind.py)의 free_hair는 01만 내보내는 build.py에서 기존 바람 키를 빼고 [isol-hair.ts](../../src/view/isol-hair.ts)에 회전을 맡긴다.

- [S54](../../docs/review/S54.md) 후드와 재킷은 [bolero.py](01/bolero.py), 사선 단과 무릎 교정은 [wrap.py](01/wrap.py), 보조 본은 [kit_rig.py](01/kit_rig.py)에서 조절한다. [kit.svg](01/kit.svg)를 2304×768 동명 PNG로 렌더한 뒤 01을 빌드한다. [isol-kit.ts](../../src/view/isol-kit.ts)는 최종 다리 포즈를 읽고 전후 단·참·목끈을 별도로 적분한다.

- [S53](../../docs/review/S53.md) 01의 [눈꺼풀](01/eyes.py)과 [구강](01/smile.py)을 [표정 제어](../../src/view/isol-expression.ts)에 연결한다. Ease·Set·Drain은 휴식·집중·탈진, Inhale은 호흡, Win은 입꼬리, OpenLips는 턱축, MouthDepth는 구강 안쪽이다. Blink는 Blender에서 양쪽을 함께 볼 때만 사용한다. 게임에서는 BlinkL/R·CheekL/R의 곱으로 SquintL/R를 걸고 열린 웃음에서 Grin과 Teeth를 올린다. 셋을 같이 확인할 때 Blink를 0으로 둔다.

[이전 runner.blend](01/runner.blend)에는 당시 원본 크기와 표정, 스키닝이 남아 있다. 현재 `build.py`는 이 파일을 읽거나 수정하지 않는다.

- [S52](../../docs/review/S52.md)부터 01의 정본은 [단면](01/sections.py), [헤드와 노멀](01/head.py), [눈·입 루프](01/sockets.py)와 build.py다. `Complexion`의 뒤 솔기를 따라 얼굴 UV를 펼치고 홍채에는 전용 [iris.png](01/iris.png)를 입힌다. 보조 타원체에서 전사한 노멀은 표정 중 고정하며 Head 스킨으로 회전한다. 이전 [face.py](01/face.py)는 02–08의 공용 제작 경로로 유지한다. 저지 인쇄 PNG와 직접 그린 홍채 SVG도 같은 디렉터리에 있다. SVG 수정 시 원본 크기 그대로 PNG를 다시 렌더한다.
- [body.py](01/body.py)는 앞·뒤 판을 나눠 겨드랑이와 안쪽 다리를 연결한다. [flex.py](01/flex.py)가 원래 뼈와 같은 중심을 가진 보조 뼈에 순차적인 회전을 걸고 가중치를 네 개 이내로 제한한다. [tailoring.py](01/tailoring.py)가 부위별 재질과 UV 좌표를 입힌다.
- [S47](../../docs/review/S47.md)부터 [01의 plan.py](01/plan.py)와 02–08의 각 plan.py에 별도의 [Frame](fit.py)을 둔다. 관절 높이·어깨 경사·팔꿈치 후퇴는 cm, 흉곽과 골반 폭은 원형에 더하는 비율이다. 인쇄 좌표는 체형 적용 전에 정한다. 고관절과 발목 높이를 유지한 채 무릎에서 두 마디의 길이를 나누고, 다리의 바인드 축은 수직으로 둔다.
- [손바닥과 손가락](01/digits.py)의 양쪽 `Grip`/`Free`와 `ThumbGrip`/`ThumbFree`는 각 쌍에서 하나만 올린다. 쥐었다 놓는 순서는 [근육 키](../../src/view/athlete-muscle.ts), 손목 회전은 [팔치기](../../src/view/athlete-hand.ts)를 따른다. 08의 장갑 끝은 Suit 메시에서 확인한다.
- S55의 기본 화면에서 01에 이 리그를 사용했다. 개발 서버의 `?testMode=1`은 수동 자세 검사, `?cast=vrm`은 기존 경로 비교에 쓴다. 로드 시 선수와 신발 중 실패한 파일을 한 번 다시 읽고 여전히 실패하면 기존 선수와 신발을 함께 쓴다. 사용자 VRM을 올리면 전용 선수를 내린다.
- [S50](../../docs/review/S50.md)부터 [출전표](../../src/view/athlete-cue.ts)의 경기 ID, GLB 번호, 리그 이름을 한 줄로 유지한다. [로드 시](../../src/view/athlete.ts) Pelvis의 부모, 머리·재킷 관절, 얼굴 키와 재질, 눈·저지 인쇄, 네 Action을 대조한다. 어긋난 파일만 캐시를 새로 읽는다. [팔의 반동](../../src/view/athlete-rebound.ts)은 발 주기를 기준으로 삼는다. phase와 lag는 라디안, 흉곽·팔의 회전은 도 단위다. [선수별 색](../../src/view/athlete-colors.ts)의 nape는 뒷머리 아랫빛, piping은 옷단의 솔기와 안감에 적용한다.
- 기존 02–08용 [expression.py](01/expression.py)의 Blink·Inhale·Set·Ease·Drain·Win은 원래 얼굴에서 독립 변형한다. [tissue.py](01/tissue.py)에 Breath와 좌우의 Knee·Curl·Sleeve·Crease 보정 키가 있다. 게임의 [표정](../../src/view/athlete-expression.ts)과 [관절](../../src/view/athlete-muscle.ts)에서 실제 굴곡과 호흡으로 가중치를 준다.
- S52 이전 원형과 당시 02–08에 해당하는 [S43](../../docs/review/S43.md)에서 시작한 [입술](01/lips.py)을 [S46](../../docs/review/S46.md)에서 8인에 맞췄다. 01의 `sculpt`와 02–08의 `paint`에서 단면·입꼬리·힘주기·반사색을 `Mouth`로 지정한다. 마지막 두상 변형 뒤 위아래 입술과 입 안 두 줄을 같은 접촉선으로 모은다. `InkPalate`는 `Pigment` 정점색을 읽는다. Blender에서 `Inhale`을 0.92에 두고 `OpenLips`만 올리면 가슴의 힘을 유지한 채 입술이 떨어진다. 깊게 열었을 때만 `MouthDepth`로 접어 둔 아래 면을 드러낸다. 게임은 벌림 0.54부터 안쪽 빛을 서서히 올린다. [개인별 날숨](../../src/view/athlete-breath.ts)은 소개 동작과 연속 호흡을 따르고, 병주와 결승은 [상황별 표정](../../src/view/athlete-expression.ts)에서 우선한다.
- 준비 Action `Start`는 60fps다. [inhale.py](01/inhale.py)에 준비 1~313과 첫 발 밀기, [launch.py](01/launch.py)에 오른발 지지와 연결 키를 둔다. [press.py](press.py)가 손으로 잡은 흉곽·팔·고무 위치에서 뼈 키를 굽는다. 맨 앞 5.2초 뒤 게임의 첫 주기 위상 p에 대해 1.30초 안에서 √(2p)를 쓴다. 프레임 313에 왼발, 373에 오른발 하중이 시작된다. 1.168~1.294초에 달리기로 넘긴다. 전진은 게임이 담당한다.
- [S48](../../docs/review/S48.md)의 각 `carry` 행은 시점, 골반의 가로 이동(cm, 왼발 쪽 양수), 흉곽의 추가 회전·쇄골·팔꿈치·손목의 상대각(도)이다. 준비는 5.2초 뒤 첫 발 시간까지 이어서 읽는다. 달리기는 36칸마다 좌우를 뒤집는다. [press.py](press.py)는 옮겨 간 골반에서 발목까지의 굽힘면을 기울이고, 발목에서 그 기울기를 되돌린다. [결승 연기](../../src/view/athlete-recovery.ts)는 각자 통과한 뒤의 시간으로 팔과 손을 푼다.
- [S51](../../docs/review/S51.md)의 달리기 `hand` 행은 위상, 위팔과 아래팔 피치, 팔 벌림, 손목 굽힘, 선택적인 아래팔 안쪽 회전(도)이다. 한 주기 안의 열 수를 맞춘다. 마지막 열을 생략한 시트에서는 0으로 둔다. 01–08의 Sprint와 05의 Drive에 적용한다. [회수](../../src/view/athlete-return.ts)는 01·02의 72칸 주기, 03–08의 실제 어깨·팔꿈치·손목 간격을 읽는다.
- [Piston](01/pressing.py) 가속, [Drive](01/coast.py) 순항, [Sprint](01/power.py) 전력질주가 게임용 세 주기다. 각 시트는 72칸, 반대 발은 36칸 뒤에 닿는다. [drive.py](drive.py)가 반 칸마다 하중·흉곽·팔과 발을 관절 공간으로 옮긴다. Blender Action Editor에서 주기 이름을 고르고 1~145를 스크럽한다. 1과 145는 같은 자세다. 공통 장면 60fps는 저속 검사용이다. [게임의 시간축](../../src/view/athlete-stride.ts)이 시뮬레이션의 속도와 주법에 맞게 양발 지지와 체공 시간을 각각 바꾼 뒤 혼합한다. 실루엣의 Rake는 시안에만 남는다.
- [모발](../../src/view/athlete-hair.ts)은 Head 아래 Tail0~3과 BowL·BowR를 마지막에 덮어쓴다. 프레임 탐색이나 긴 정지 뒤에는 과거 속도를 버린다.

## 04 경기 전달본

[비공개 M02의 승인 범위](../../docs/review/roster-reset.md#04-g5-질주-m02)를 따른다. R02·H02·B01·C02·F01을 조립한 A01과 같은 계보로, Blender M02에서 읽은 718개 메시를 17개 스킨 패널에 묶었다. 04-rebuild의 S129 출력은 기각된 구판이다. 현재 파일을 구판으로 덮어쓰지 않는다.

- 모델 `04.G6.1`, 원본 SHA-256 `8c1c26043e265e83340d3d612f4cbb1c05211f049ea22cccc2640ef13519c437`, 게임 파일 `ded9bd0b697f6e18141e2393753bff17bc0768151d2876920e14e17fe06c5391`.
- [슬롯 검사](../../src/view/ren/slot.ts)는 출처와 87본, 일곱 클립, 얼굴 세 패널과 양발의 고무 표식 12개를 확인한다. Travel은 게임에서 이동을 담당하며 나머지 86본의 회전과 골반 이동, 표정 가중치를 보존한다. 직접 변환한 Race는 27/60초에 접지 경계 포함 57시점이다.
- [경기 동작](../../src/view/ren/stride.ts)은 Passage의 준비와 발진, 정지 자세와 Race를 사용한다. Drive·CornerL·Brake·Jog는 Passage의 양발 지지를 맞춰 순환하도록 이었고 CornerR은 반 주기 떨어진 좌우 관절 운동을 교환했다. 빗과 의상은 좌우를 바꾸지 않는다.
- 선형 스키닝과 삼각형 단순화, 고정된 홍조와 경기 조명은 원본과 다르다. 반투명 소재와 접촉은 실제 카메라에서 별도로 검수한다.

## 03 경기 전달본

전용 모델과 재질, 리그와 동작을 비공개 M1 Max 작업본 `g5/03/motion-m02`에서 가져왔다. [미나의 G5 판정](../../docs/review/roster-reset.md#03-g5-질주-m02)은 정속 Race에 한정된다. 원본과 비교판은 비공개다. [기존 S120 제작 절차](03-rebuild/README.md)는 이 판본에 적용하지 않는다.

`g6/03/play-r02`의 `source/extract.py`와 `source/pack.cjs`가 만든 GLB의 SHA-256은 `6c2391c78291feb59ef6f672b171b4d1e7d3abad927d46aa414e97020156417b`다. 장면에 원본과 manifest 해시를 기록했다. 거리 단위는 m, +Y는 위, +Z는 전방, +X는 선수 왼쪽이다. 전진은 경기에서 결정한다. Travel을 뺀 70개 관절, 얼굴 표정 세 개, 양쪽 소매 압착 키를 사용한다. 정점당 최대 네 관절과 선형 스키닝, 단순화한 표면과 정점색을 쓰므로 Blender의 부피 보존, 눈 반사, 돛 투과와 소매 경계에 차이가 날 수 있다.

양발의 `tempo_hybrid`에는 F01의 고무 16개가 들어 있다. UV (0.5, 1)의 정점에서 뒤축은 Foot, 발볼과 발끝은 Toe로 읽고 굽힘 구간은 두 관절을 혼합한다. 03은 직접 연결된 다리와 관절별 이탈 키를 사용한다.

## 02 경기 전달본

[Dot의 02 G6 판정 기록](https://github.com/SaehwanPark/project-stride/issues/302#issuecomment-8207003154)에 따라 [PR #316](https://github.com/SaehwanPark/project-stride/pull/316)에서 02.G6.2를 병합했다. 원속도에서의 사용자 미감과 전체 동적 관통은 별도로 확인한다.

[Dot가 승인한 G5 M02](https://github.com/SaehwanPark/project-stride/issues/301#issuecomment-8202840605)의 Blender 5.3.1 파일 `aoi-motion-m02.blend` SHA-256은 `44f6b31158ab75ed83ed31807d076685afaf5acee78eaac8f4dc82064768a39a`이다. 프로젝트에서 직접 제작한 02 전용 메시와 동작만 사용했다. 원화·시트·제작 원본·파생 검수판·도구는 비공개다. 해당 자료를 외부에 게시하거나 재배포할 권한을 부여하지 않는다. [이전 S111 제작 절차](02-rebuild/README.md)로 승인된 전달본을 덮어쓰지 않는다.

M1 Max의 비공개 `g6/02/play-r02`에서 `source/extract.py`가 M02의 메시와 Action 키를 읽고 `source/pack.cjs`가 메시를 줄여 게임 파일로 묶는다. [전달본](../../public/assets/characters/02.glb) SHA-256은 `68f5186a2bf0244834ae9df3dc66a73a1f92427ad9dd7b7df17a34953d43f389`이다. 미터, Y 위, +Z 전방, +X 선수 왼쪽이다. Travel의 전진을 제거하고 Pelvis의 국소 움직임을 남겼다. 실제 77개 관절과 Resolve·Challenge·Call 키를 쓴다. 머리·자락의 후행은 동작에 포함된다. 최대 네 관절의 선형 스키닝과 정점 색을 사용하므로 원본의 부피 보존 변형이나 픽셀 단위 눈 반사와 차이가 날 수 있다.

- 출발은 Passage의 처음 1.5초를 담았다. 신호 0.70초, 첫 오른발 착지 1.12초를 경기 위상에 맞춘다. 좌·우 착지는 반복 주기의 0과 0.5다. Race는 25/60초, Drive·Brake·CornerL·CornerR은 27/60초다. 각 지지 길이 85·102·106·103.5·103.5 ms를 실제 지지 시간에 맞춰 읽는다.
- `aero_carbon`의 F01 고무에만 UV (0.5, 1)을 붙인다. 최종 정점 좌표에서 양쪽 Heel·Ball·Tip의 Medial·Lateral을 선택한다. 뒤축은 Foot, 발볼과 앞코는 Toe에 연결하고 가운데는 두 관절을 혼합한다. [슬롯](../../src/view/aoi/slot.ts)이 좌우 관절, 표식, 가중치와 표정 채널을 확인한다. 04–08은 종전 분할 관절을 유지한다.

## 이전 02 아오이 스칼렛

[원화](02/turnaround.png)와 [지시문](../../docs/review/s32/prompts.md)은 OpenAI 이미지 생성으로 작업했다. Blender 5.3.1에서 Codex가 직접 만든 [모델과 키](02/runner.blend)·[당시 경기용 GLB](https://github.com/SaehwanPark/project-stride/blob/6fb1bbe/public/assets/characters/02.glb)를 다음 명령으로 함께 다시 만든다. 다른 선수의 모듈과 섞이지 않도록 번호마다 Blender를 새로 시작한다.

```sh
blender -b -noaudio --factory-startup --python-exit-code 1 -P assets-pipeline/characters/build_cast.py -- 02
```

- [골격과 근육](02/plan.py)에 무릎 45.65, 골반 86.55, 어깨 124.65, 목 위 135.8cm를 둔다. [체형 변환](fit.py)은 뼈와 연속 표면에 같이 적용한다. 몸통의 원래 좌표에서 [절개선](02/kit.py)을 먼저 자르고 경계 양쪽에 같은 보간 가중치와 변형 키를 쓴다.
- [얼굴](02/portrait.py), [양옆으로 뻗은 단발](02/crown.py)과 [머리 끝](02/garnet.py), [앞뒤 경기복](02/jersey.svg), [홍채](02/iris.svg)는 이 선수 전용이다. 두 SVG는 같은 이름의 PNG로 렌더한 뒤 내보낸다. 단발도 Tail0~3와 BowL·R로 풍압을 받는다.
- [준비와 첫 두 걸음](02/ready.py) 및 [세 동작](02/strides.py)은 네 Action 이름과 프레임·접촉 위상을 공유한다. 몸통·팔·발목·뒤꿈치 곡선은 02가 따로 갖는다. [동작표](blocks.py)는 관절 회전으로 변환하기 전의 cm·도 단위 키다.

## 이전 03~08

[선수별 원화 제작 지시문](../../docs/review/s34/prompts.md)과 [가림 비교 및 최종 검수](../../docs/review/S34.md)를 남겼다. 각 선수의 두 시안은 OpenAI 이미지 생성으로 제작했다. 그중 선택한 `turnaround.png`를 보고 Codex가 이 프로젝트용으로 체형과 얼굴, 경기복·홍채 인쇄, 모발 조형, 준비와 세 보폭의 키를 작성했다. 외부 게임의 모델이나 동작 데이터를 쓰지 않는다.

| 번호와 원본 | 선수 | 팔·머리와 보폭 | 경기화 |
|---|---|---|---|
| [03](03/runner.blend) | 카제노 미나 | 한쪽 긴 소매와 낮은 묶음, 손목을 확인하고 낮게 밀기 | 템포 |
| [04](04/runner.blend) | 시라유키 렌 | 세 갈래로 접힌 매듭, 반동에 이어 높게 무릎 들기 | 카본 |
| [05](05/runner.blend) | 쿠로사키 카이 | 위로 말린 컬, 두 번 낮추고 큰 폭으로 펴기 | 트레일 |
| [06](06/runner.blend) | 하야세 소라 | 귀 뒤의 두 매듭, 뒤꿈치 확인 뒤 짧게 교대 | 하이드로 |
| [07](07/runner.blend) | 타카네 유즈 | 두 갈래 땋은 머리, 앞어깨로 체중을 싣고 차기 | 트레일 |
| [08](08/runner.blend) | 히노모토 아키 | 끝이 안으로 말린 수평 단발, 옆줄을 보며 주먹 당기기 | 템포 |

각 번호 폴더의 `plan.py`가 뼈와 표면을 함께 변형한다. `kit.py`가 경기복과 장갑·양말의 경계를, `jersey.svg`와 `iris.svg`에서 만든 동명 PNG가 인쇄면을 맡는다. `portrait.py`와 `crown.py`는 표정과 머리의 원본이다. `ready.py`와 `strides.py`는 02와 같은 접촉 규약을 쓰며 고유한 자세와 시간을 가진다. [시선과 반응](../../src/view/athlete-rhythm.ts) 및 [모발 뼈의 역할](../../src/view/athlete-haircuts.ts)을 각 리그 이름에 맞춘다.

다음은 03의 재생성 명령이다. Blender 5.3.1에서 번호마다 새 프로세스로 실행한다. 마지막 인수를 04~08로 바꾸면 해당 번호의 원본과 배포 파일만 갱신한다. 원본을 직접 수정했다면 먼저 별도 보존한다.

```sh
blender -b -noaudio --factory-startup --python-exit-code 1 --python assets-pipeline/characters/build_cast.py -- 03
```

## 여덟 얼굴과 눈

[S45](../../docs/review/S45.md)의 [Features](features.py)는 cm 단위다. 01의 `iseol`, 02의 `model`, 미나·유즈·아키의 `Carving`, 렌·카이·소라의 `Mask`가 만든 각자의 눈과 턱에 새 곡선을 얹는다. 속눈썹과 눈꺼풀, 감긴 끝점을 같은 함수로 옮기고 바뀐 눈 중심에 홍채 UV를 맞춘다. 숫자 폴더의 `iris.svg`에서 색환·아래 반사와 광점을 수정한 뒤 1024×512로 동명 PNG를 렌더한다. 게임은 동공에 고정한 반사와 위 눈꺼풀에 고정한 그늘을 분리한다.

## 손가락

01~08의 손은 [손가락 곡선](01/digits.py)에서 손목 뼈에 연결한다. `Figure`의 기본 자세에서 `GripL/R`은 엄지를 검지 바깥으로 감싸고 `FreeL/R`은 마디별로 길이를 유지하며 펼친다. 한쪽 손에는 한 번에 한 방향의 키만 더한다. 손 모양은 [현재 자세](../../src/view/athlete-muscle.ts)의 흉곽과 손목 간격, 출발 때의 [시선 시점과 손별 강도](../../src/view/athlete-rhythm.ts), 감속 때의 남은 힘으로 결정한다. 원본과 GLB를 갱신할 때는 위 각 번호의 빌드 명령을 쓴다.

## 머리와 장비

[fringe.py](01/fringe.py)의 앞머리·옆머리·긴 묶음, [hair_bind.py](01/hair_bind.py)의 네 구간과 두 리본은 같은 Head 아래 변형된다. [kit.svg](01/kit.svg)에서 앞뒤 패널, 번호, 소매와 종아리 압박 밴드를 수정한다.

[S49](../../docs/review/S49.md)의 [겉옷](outfit.py)은 01의 [재단](01/tailoring.py)과 경쟁 선수의 각 kit.py에서 지정한다. `fold`로 옷깃·어깨, `cuff`로 접힌 소매, `clasp`로 고정구를 그린다. `vent`는 몸통 뒤 솔기의 양 끝과 옷단 끝점들의 가로 위치·처짐·뒤로 나온 길이(cm)를 받는다. 양쪽 안감·겉감과 테두리까지 한 판으로 닫는다. 01의 kit.svg와 각 jersey.svg의 인쇄를 바꾸면 같은 이름과 원래 크기의 PNG를 함께 갱신한다.

Blender에서 `Figure`, `Yoke`, `Flaps`의 `Breath`를 함께 올리면 흉곽과 봉제선이 같이 움직인다. 접힌 부분은 저지에서 맞닿은 삼각형의 가중치와 들숨 변형을 따른다. 자유단은 왼쪽·오른쪽의 `HemL/R`에서 `EdgeL/R`로 이어진다. [게임의 옷단](../../src/view/athlete-hem.ts)은 [머리](../../src/view/athlete-hair.ts)와 같은 시각·바람막이를 쓰고 선수마다 복원 속도와 휘는 시점이 다르다. 해당 네 뼈는 신발 파일에 넣지 않는다.

[shoes.blend](footwear/shoes.blend)는 별도 선수 없이 열어 신발만 편집하는 파일이다. Blender의 Outliner에서 보이는 템포를 끄고 다른 쌍의 눈 아이콘을 켠다. 공통 길이·볼·발바닥의 판과 고무는 [sole.py](footwear/sole.py), 갑피·발등끈은 [footwear.py](footwear/footwear.py), 좌우 반사와 스키닝은 [last.py](footwear/last.py)에 있다. sign0~3은 카본·트레일·하이드로·템포의 갑피 인쇄다. 네 SVG를 같은 이름·고유 크기의 PNG로 그린 뒤 다음 명령으로 원본과 게임용 신발을 함께 재생성한다.

```sh
blender -b -noaudio --factory-startup --python-exit-code 1 --python assets-pipeline/characters/build_trainers.py
```

러닝화 원본이 달라지면 [개러지 카드](shoe_cards.py)도 만든다. 위 명령으로 저장한 파일을 Blender에서 읽어 오른발에 조명을 비춘다. 좌우를 나누는 작업은 렌더링하는 동안에만 유효하며 원본에는 저장하지 않는다. [네 투명 PNG](../../public/assets/characters/shoes)는 게임용 메시와 같은 식별자를 쓴다.

```sh
blender -b -noaudio --factory-startup --python-exit-code 1 --python assets-pipeline/characters/shoe_cards.py
```

- 좌우의 Shin, Foot, Toe 여섯 뼈의 순서를 보존한다. 로드 후 선수의 실제 무릎 높이에 맞춰 바인드 역행렬을 다시 만들며 각 스킨과 신발을 독립적으로 해제한다. 뒤꿈치 지지대는 양말을 따라 휘고 앞코는 발끝을 따라 움직인다.
- 각 신발 메시의 glTF extras에 Heel, Ball, Tip과 Medial, Lateral 및 L, R을 조합한 열두 좌표를 넣었다. 예를 들어 `BallMedialL`은 왼쪽 앞꿈치 안쪽 고무 정점의 바인드 위치다. 단위는 m이다. 경사와 코너에서 스키닝된 실제 바닥을 검사할 때 출발점으로 쓴다.
- 신발의 인쇄가 없는 면은 내보낸 UV의 V가 0.96이다. U에 8을 곱하면 0 니트, 1 필름, 2 끈, 3 중창, 4 트레드, 5 판이다. 인쇄 영역은 V 0~0.823을 쓴다. UV가 같은 면 안에서 다른 재질로 넘어가지 않게 한다.

## 관중석

[여섯 관중](supporters.blend)은 [인체·의복](supporters.py)과 [손동작·소품](salute.py)을 Blender에서 함께 작성한다. 원점은 발바닥이다. 좌우 고개 두 키를 독립적으로 적용하고 나머지 네 동작 키는 이웃한 두 자세 사이에서 보간한다. [경기용 관중](../../public/assets/characters/supporters.glb)은 프리뷰 배열에서 메시만 꺼내 [관중석](../props/grandstand.pipe)의 네 줄과 계단에 맞춰 [배치](../../src/view/arena/cheering.ts)한다. 선수 리그와 기록·접촉·발소리는 공유하지 않는다.

```sh
blender -b -noaudio --factory-startup --python-exit-code 1 -P assets-pipeline/characters/supporters.py
```
