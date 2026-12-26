# 선수 제작 원본

01 한이솔의 [원화](01/turnaround.png)는 STRIDE를 위해 OpenAI 이미지 생성 도구로 제작했다. [입력과 선택 과정](../../docs/review/s25/prompts.md)을 보관한다. [실루엣 시안](01/silhouette.blend)은 이 프로젝트를 위해 Codex가 Blender 5.3.1에서 작성한 메시, 인쇄, 리그, 포즈다. 비교 영상의 모델이나 텍스처를 가져오지 않았다.

Blender에서 파일을 열어 Material Preview로 인쇄면을 보거나 Rake를 1~73에서 재생한다. 198fps에서 마지막 자세는 첫 자세의 반복이다. 독립 파일로 재출력하려면 Blender의 Python 콘솔에서 다음을 실행한다.

```py
import bpy
bpy.ops.export_scene.gltf(filepath=bpy.path.abspath("//study.glb"), export_format="GLB", export_yup=True, export_skins=True, export_animations=True, export_animation_mode="ACTIONS", export_vertex_color="ACTIVE")
```

`model.py`의 조형 좌표는 cm 단위에 위쪽 +Y, 진행 +Z, 선수의 왼쪽 +X다. Blender 데이터는 m 단위 Z축 위로 변환한다. `rig.py`는 골반이 루트인 뼈와 부모를 기준으로 회전하는 키를 만든다. 게임용 산출물은 선별 후 public 아래에 따로 둔다.

## 한이솔 시험 리그

[runner.blend](01/runner.blend)에서 원본 크기, 표정과 스키닝을 수정한다. 아래 명령은 해당 파일과 [배포 GLB](../../public/assets/characters/01.glb)를 다시 만든다. Blender에서 직접 편집한 부분은 재생성 전에 별도 저장한다. Blender 5.3.1, 프로젝트 루트 기준이다.

```sh
blender -b --factory-startup --python-exit-code 1 --python assets-pipeline/characters/build.py
```

- [face.py](01/face.py)가 얼굴에 눈과 입의 경계를 만들고 [iris.png](01/iris.png)를 채운다. 저지 인쇄 PNG와 직접 그린 홍채 SVG도 같은 디렉터리에 있다. SVG 수정 시 원본 크기 그대로 PNG를 다시 렌더한다.
- [body.py](01/body.py)는 앞·뒤 판을 나눠 겨드랑이와 안쪽 다리를 연결한다. [flex.py](01/flex.py)가 원래 뼈와 같은 중심을 가진 보조 뼈에 순차적인 회전을 걸고 가중치를 네 개 이내로 제한한다. [tailoring.py](01/tailoring.py)가 부위별 재질과 UV 좌표를 입힌다.
- 개발 서버에서 `?cast=atelier`를 열면 01에 한해 시험 리그를 볼 수 있다. 로드 실패 시 기존 모델을 유지하고 사용자 VRM을 불러오면 전용 모델을 내린다. `?testMode=1&cast=atelier`는 수동 자세 검사에 쓴다.

## 머리와 장비

[fringe.py](01/fringe.py)의 앞머리·옆머리·긴 묶음, [hair_bind.py](01/hair_bind.py)의 네 구간과 두 리본은 같은 Head 아래 변형된다. [kit.svg](01/kit.svg)에서 앞뒤 패널, 번호, 소매와 종아리 압박 밴드를 수정한다.

[shoes.blend](footwear/shoes.blend)는 별도 선수 없이 열어 신발만 편집하는 파일이다. Blender의 Outliner에서 보이는 템포를 끄고 다른 쌍의 눈 아이콘을 켠다. 공통 길이·볼·발바닥의 판과 고무는 [sole.py](footwear/sole.py), 갑피·발등끈은 [footwear.py](footwear/footwear.py), 좌우 반사와 스키닝은 [last.py](footwear/last.py)에 있다. sign0~3은 카본·트레일·하이드로·템포의 갑피 인쇄다. 네 SVG를 같은 이름·고유 크기의 PNG로 그린 뒤 다음 명령으로 원본과 게임용 신발을 함께 재생성한다.

```sh
blender -b --factory-startup --python-exit-code 1 --python assets-pipeline/characters/build_trainers.py
```

- 좌우의 Shin, Foot, Toe 여섯 뼈가 01의 같은 이름과 같은 바인드 위치를 사용한다. 뒤꿈치 지지대는 양말을 따라 휘고 앞코는 발끝을 따라 움직인다.
- 각 신발 메시의 glTF extras에 Heel, Ball, Tip과 Medial, Lateral 및 L, R을 조합한 열두 좌표를 넣었다. 예를 들어 `BallMedialL`은 왼쪽 앞꿈치 안쪽 고무 정점의 바인드 위치다. 단위는 m이다. 경사와 코너에서 스키닝된 실제 바닥을 검사할 때 출발점으로 쓴다.
- 신발의 인쇄가 없는 면은 내보낸 UV의 V가 0.96이다. U에 8을 곱하면 0 니트, 1 필름, 2 끈, 3 중창, 4 트레드, 5 판이다. 인쇄 영역은 V 0~0.823을 쓴다. UV가 같은 면 안에서 다른 재질로 넘어가지 않게 한다.
