# 선수 제작 원본

01 한이솔의 [원화](01/turnaround.png)는 STRIDE를 위해 OpenAI 이미지 생성 도구로 제작했다. [입력과 선택 과정](../../docs/review/s25/prompts.md)을 보관한다. [실루엣 시안](01/silhouette.blend)은 이 프로젝트를 위해 Codex가 Blender 5.3.1에서 작성한 메시, 인쇄, 리그, 포즈다. 비교 영상의 모델이나 텍스처를 가져오지 않았다.

Blender에서 파일을 열어 Material Preview로 인쇄면을 보거나 Rake를 1~73에서 재생한다. 198fps에서 마지막 자세는 첫 자세의 반복이다. 독립 파일로 재출력하려면 Blender의 Python 콘솔에서 다음을 실행한다.

```py
import bpy
bpy.ops.export_scene.gltf(filepath=bpy.path.abspath("//study.glb"), export_format="GLB", export_yup=True, export_skins=True, export_animations=True, export_animation_mode="ACTIONS", export_vertex_color="ACTIVE")
```

`model.py`의 조형 좌표는 cm 단위에 위쪽 +Y, 진행 +Z, 선수의 왼쪽 +X다. Blender 데이터는 m 단위 Z축 위로 변환한다. `rig.py`는 골반이 루트인 뼈와 부모를 기준으로 회전하는 키를 만든다. 게임용 산출물은 선별 후 public 아래에 따로 둔다.
