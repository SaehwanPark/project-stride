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
