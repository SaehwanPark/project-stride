# 01 · 신규 Blender 원본

[정본과 순서](../../../docs/review/isol-from-scratch.md) · [전신](../../../docs/review/isol-s58.md) · [파츠](../../../docs/review/isol-s59.md)

각 파일의 직접 편집 가능한 Blender 데이터가 정본이다. Blender 5.3.1에서 빈 장면으로 시작해 해당 파츠를 만들었다. 제작자는 이 프로젝트의 Codex 세션이다. 사용자가 제공한 원화와 비공개 제작 도판은 프로젝트 안에서 참조용으로만 사용했고 파일에 넣지 않았다. 다른 게임 자산이나 이전 01의 조형·표정·애니메이션을 가져오지 않았다.

## 조합 규약

- 원점은 평평한 지면 위 양발 사이에 둔다. Blender의 축은 m 단위, +Z 위, −Y 전방, +X 선수 본인의 왼쪽이다. 화면 오른쪽이 본인 왼쪽인 정면으로 확인한다. glTF로 전달할 때 +Y 위, +Z 전방으로 바꾼다.
- S58 마스터의 세로 1px을 제작 공간 2.16mm로 대응시켰다. 바닥은 y775, 턱은 y166에 놓는다. S59 얼굴 도면에서 1px은 0.75mm, 정면 중심은 x284, 턱은 y527이다. 실제 인물 키나 나이를 설정하는 수치가 아니다.
- 파츠끼리 맞출 때는 File → Append → Collection에서 아래 컬렉션만 가져온다. 원점과 스케일을 바꾸지 않는다. 각 파일 안의 렌더 카메라와 광원은 검수용이다. 음영은 Standard 색 관리, Cycles, 중립 Sun에 맞췄다.
- 피부의 `Brush` 색상 레이어와 얼굴 전용 스플릿 노멀은 함께 유지한다. 외곽선용 메시에는 뒤집은 면 방향과 뒷면 컬링을 유지한다. 조형을 바꾸면 외곽선과 변형 대상도 함께 확인한다.

| 단계 | 제작 원본 | 컬렉션 | 접합과 용도 |
|---|---|---|---|
| S60 | [head.blend](head.blend) | 60A \| Head | `Orbit.L/R`과 `Labial`의 Rim·Fill 및 주변 루프. Fill은 다음 파츠를 붙이기 전의 닫힌 바탕이다. |
| S60 | [ears.blend](ears.blend) | 60B \| Ears | 양쪽 귓바퀴, 속주름과 외곽선을 분리했다. 머리 중심에 대해 좌우 한 쌍으로 유지한다. |
| S60 | [neck.blend](neck.blend) | 60C \| Neck | 턱 아래 상단이 두상 안으로 이어진다. `Clavicle seam` 48점을 S64 몸통 접합에 사용한다. |
| S61 | [sclera.blend](sclera.blend) | 61A \| Sclera | 흰자와 윗눈꺼풀 아래의 회보라색 그늘. 좌우마다 윗변과 아랫변을 구별했다. |
| S61 | [iris.blend](iris.blend) | 61B \| Iris | 홍채의 남색 테두리와 물빛 아래쪽, 각 눈의 동공을 분리했다. |
| S61 | [catchlights.blend](catchlights.blend) | 61C \| Catchlights | 두 눈의 같은 방향에서 들어오는 주 반사와 작은 점, 푸른 반사와 하단의 결. |
| S61 | [upper-lids.blend](upper-lids.blend) | 61D \| Upper lids | 윗눈꺼풀 피부와 접힘. Free margin은 눈꺼풀의 자유연이다. |
| S61 | [lower-lids.blend](lower-lids.blend) | 61E \| Lower lids | 아랫눈꺼풀 피부, 홍채 아래의 가는 경계와 짧은 빛. |
| S61 | [eyeliner.blend](eyeliner.blend) | 61F \| Eyeliner | 위쪽 아이라인과 눈 앞머리의 갈라진 획. |
| S61 | [lashes.blend](lashes.blend) | 61G \| Lashes | 윗속눈썹 네 다발과 짧은 아랫속눈썹. |
| S61 | [brows.blend](brows.blend) | 61H \| Brows | 가장 두꺼운 부분이 안쪽에 있고 양끝으로 가늘어지는 눈썹. |

## 단계별 접합 메모

- S61에서 S60의 `head.blend`를 안와와 관자·이마 접합에 맞춰 갱신했다. 60A는 현재 파일 한 개만 가져온다. S60 당시 해시는 `936b0b1`에 대응한다. 61A–H는 좌우를 선수 본인 기준의 L/R로 구분한다. 눈과 함께 움직이는 재질·가느다란 획도 접합 시 포함한다.
