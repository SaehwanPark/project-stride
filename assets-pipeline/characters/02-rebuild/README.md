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
