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
| S60 | [head.blend](head.blend) | 60A \| Head | `Orbit.L/R`의 눈 자리와 `Labial.Rim` 개구부. S62부터 62B–F와 한 벌로 쓴다. |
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
| S62 | [nose.blend](nose.blend) | 62A \| Nose | 미간 아래의 작은 반사와 코끝 표시. 옆모습의 돌출은 60A에 있다. |
| S62 | [lips.blend](lips.blend) | 62B \| Lips | 입 둘레의 얇은 선과 아랫입술의 빛. 60A의 열린 웃음에 맞췄다. |
| S62 | [corners.blend](corners.blend) | 62C \| Mouth corners | 웃을 때 양옆으로 살짝 올라가는 짧은 선. |
| S62 | [cavity.blend](cavity.blend) | 62D \| Oral cavity | 입술 경계에서 안으로 말리는 벽과 후면 윤곽. |
| S62 | [teeth.blend](teeth.blend) | 62E \| Teeth | 윗니가 연속된 얇은 호. 윙크의 넓은 치열 형상은 62I에 있다. |
| S62 | [tongue.blend](tongue.blend) | 62F \| Tongue | 구강에 맞물리는 윗면과 혀끝의 가는 외곽. |
| S62 | [cheeks.blend](cheeks.blend) | 62G \| Cheeks | 좌우 볼의 짧은 획과 작은 빛. 홍조 바탕은 60A에 있다. |
| S62 | [sweat.blend](sweat.blend) | 62H \| Effort bead | 지친 숨에서만 왼쪽 볼에 맺히는 땀방울과 반사광. |
| S62 | [expressions.blend](expressions.blend) | 62I \| 표정별 9개 컬렉션 | 각 표정의 두상·목·안면 전체. 62J에는 보통→열린 웃음, 열린 웃음→윙크, 보통→지친 숨의 중간 형태가 있다. |
| S63 | [bangs.blend](bangs.blend) | 63A \| Bangs | 이마 중앙과 두 눈썹 위의 갈래, 아래쪽 틈과 얇은 겉가닥. |
| S63 | [temple.blend](temple.blend) | 63B \| Temple falls | 관자에서 볼까지 내려오는 짧은 머리. 왼쪽에 두 핀이 걸린다. |
| S63 | [side-locks.blend](side-locks.blend) | 63C \| Side locks | 턱 아래까지 내려오는 양옆의 긴 머리와 안쪽으로 감기는 끝. |
| S63 | [flyaways.blend](flyaways.blend) | 63D \| Loose arcs | 귀 앞 가닥과 관자 바깥쪽의 틈. |
| S63 | [crown.blend](crown.blend) | 63E \| Swept crown | 가르마에서 뒤의 묶음으로 수렴하는 두피 바탕과 결. |
| S63 | [nape.blend](nape.blend) | 63F \| Nape wisps | 목덜미 경계의 잔머리. |
| S63 | [ponytail.blend](ponytail.blend) | 63G \| Long plume | 높은 묶음에서 아래쪽으로 돌아오는 가장 긴 다발. |
| S63 | [underlocks.blend](underlocks.blend) | 63H \| Inner tails | 묶음 안쪽 세 갈래. 목과 후드 쪽 여백을 유지한다. |
| S63 | [crossing.blend](crossing.blend) | 63I \| Crossing lock | 뒤를 가로질러 선수 오른쪽으로 빠지는 겉다발. |
| S63 | [trailing.blend](trailing.blend) | 63J \| Feathered tails | 옆에서 가장 뒤로 멀어지는 갈래. |
| S63 | [wake.blend](wake.blend) | 63K \| Splayed tips | 양옆으로 빠져나오는 가닥. |
| S63 | [crest.blend](crest.blend) | 63L \| Crest and flick | 묶음 위로 솟는 머리와 오른쪽의 짧은 삐침. |
| S63 | [knot.blend](knot.blend) | 63M \| Knot and tie | 짙은 묶음끈과 리본 고리 사이의 금색 매듭. |
| S63 | [bow-left.blend](bow-left.blend) | 63N \| Bow left | 왼쪽의 접힌 고리와 안쪽 골. |
| S63 | [bow-right.blend](bow-right.blend) | 63O \| Bow right | 오른쪽 고리. 반대편과 깊이가 다르다. |
| S63 | [ribbon-left.blend](ribbon-left.blend) | 63P \| Trailing silk left | 왼쪽으로 길게 돌아나가는 V자 꼬리. |
| S63 | [ribbon-right.blend](ribbon-right.blend) | 63Q \| Trailing silk right | 오른쪽 옆으로 펼쳐져 안으로 돌아오는 꼬리. |
| S63 | [pin-high.blend](pin-high.blend) | 63R \| Temple pin high | 선수 왼쪽 관자 윗핀. 머리 곡면을 따라 휘는 금색 앞면과 받침. |
| S63 | [pin-low.blend](pin-low.blend) | 63S \| Temple pin low | 선수 왼쪽의 아랫핀. 63R보다 아래, 뒤에 자리한다. |
| S63 | [feathered.blend](feathered.blend) | 63T \| Feathered ends | 뒤쪽 큰 다발 사이의 길이가 다른 두 가닥. 뿌리가 내부로 이어진다. |
| S64 | [rib-cage.blend](rib-cage.blend) | 64A \| Rib cage | 목 아래 48점과 양쪽 진동을 가진 불투명 훈련용 바탕. |
| S64 | [waist.blend](waist.blend) | 64B \| Waist | 아랫갈비와 골반 사이의 굽힘 여유, 얕은 배꼽. |
| S64 | [pelvis.blend](pelvis.blend) | 64C \| Hips | 두 다리로 갈라지는 32점 경계와 훈련용 쇼츠의 윗부분. |
| S64 | [upper-arms.blend](upper-arms.blend) | 64D \| Upper arms | 쇄골 바깥에서 겨드랑이 안쪽으로 감기는 어깨. |
| S64 | [forearms.blend](forearms.blend) | 64E \| Elbows and forearms | 팔꿈치에서 손목까지 돌아가는 단면. |
| S64 | [palms.blend](palms.blend) | 64F \| Palms | 손목 32점, 엄지 뿌리 20점, 나머지 네 손가락은 각 14점. |
| S64 | [thumbs.blend](thumbs.blend) | 64G \| Thumbs | 손바닥의 옆으로 벌어지는 마디와 손톱. |
| S64 | [index.blend](index.blend) | 64H \| Index fingers | 살짝 굽은 검지. 엄지 앞에 틈을 둔다. |
| S64 | [middle.blend](middle.blend) | 64I \| Middle fingers | 가장 긴 중지. 손바닥 쪽으로 말리는 끝. |
| S64 | [ring.blend](ring.blend) | 64J \| Ring fingers | 중지보다 조금 깊게 접히는 약지. |
| S64 | [little.blend](little.blend) | 64K \| Little fingers | 낮게 벌어진 새끼손가락과 작은 손톱. |
| S64 | [thighs.blend](thighs.blend) | 64L \| Thighs | 훈련용 바탕의 아랫단에서 무릎 위까지. |
| S64 | [knees.blend](knees.blend) | 64M \| Knees | 안쪽으로 기운 면과 짧은 빛, 뒤쪽 접힘. |
| S64 | [shins.blend](shins.blend) | 64N \| Lower legs | 정강이와 종아리의 다른 기울기, 양쪽 복사뼈. |
| S64 | [feet.blend](feet.blend) | 64O \| Training feet | 뒤꿈치·안쪽 아치·앞꿈치와 발끝을 감싼 바탕. |
| S65 | [stand-collar.blend](stand-collar.blend) | 65A \| Split collar | 앞 트임과 목덜미 곡선. |
| S65 | [jersey.blend](jersey.blend) | 65B \| Race jersey | 칼라에서 짧은 허리선까지는 이너다. |
| S65 | [jersey-insets.blend](jersey-insets.blend) | 65C \| Jersey inserts | 두 옆판의 남색 천. |
| S65 | [sun-stripes.blend](sun-stripes.blend) | 65D \| Sun stripes | 몸통을 따라 떨어지는 두 금색 띠. |
| S65 | [race-bib.blend](race-bib.blend) | 65E \| Number bib | 흰 V형 가슴판. |
| S65 | [race-number.blend](race-number.blend) | 65F \| Race number | 0과 1 각각의 외곽과 안쪽 구멍. |
| S65 | [bib-wings.blend](bib-wings.blend) | 65G \| Chest wings | 가슴판의 좌우 깃을 따라 이어지는 굴곡. |
| S65 | [neck-loops.blend](neck-loops.blend) | 65H \| Neck loops | 목 앞쪽 두 고리. |
| S65 | [neck-knot.blend](neck-knot.blend) | 65I \| Neck knot | 중앙의 감긴 매듭과 고정 탭. |
| S65 | [neck-ends.blend](neck-ends.blend) | 65J \| Neck ends | 두 갈래와 가는 끝단. |
| S65 | [jersey-seams.blend](jersey-seams.blend) | 65K \| Jersey seams | 라글란과 밑단의 봉제선. |
| S65 | [sleeves.blend](sleeves.blend) | 65L \| Puff sleeves | 이너의 진동둘레와 닿는 반소매. |
| S65 | [sleeve-bands.blend](sleeve-bands.blend) | 65M \| Sleeve bands | 소매를 조이는 남색 단. |
| S65 | [sleeve-wing.blend](sleeve-wing.blend) | 65N \| Right sleeve wing | 본인 오른팔만 감싸는 흰 자수. |
| S65 | [race-vest.blend](race-vest.blend) | 65O \| Open flight vest | 후드를 받치는 열린 민소매 겉감. |
| S65 | [vest-lining.blend](vest-lining.blend) | 65P \| Sateen inner facing | 앞은 회색, 등은 푸른 안감. |
| S65 | [vest-yoke.blend](vest-yoke.blend) | 65Q \| Ivory shoulder yoke | 흰 어깨 요크와 등 위쪽. |
| S65 | [vest-binding.blend](vest-binding.blend) | 65R \| Crescent piping | 요크 아래를 따라 휜 두 금색 띠. |
| S65 | [vest-hem.blend](vest-hem.blend) | 65S \| Ribbed jacket hem | 뒤에서 높아지는 짧은 골지 밑단. |
| S65 | [vest-pockets.blend](vest-pockets.blend) | 65T \| Slash pocket welts | 옆구리의 어두운 틈과 노란 입술단. |
| S65 | [zip-tape.blend](zip-tape.blend) | 65U \| Open zip tape | 양쪽 앞단을 감싸는 테이프. |
| S65 | [zip-teeth.blend](zip-teeth.blend) | 65V \| Silver open teeth | 양쪽 은색 이. |
| S65 | [zip-tabs.blend](zip-tabs.blend) | 65W \| Sliders and gold pulls | 두 슬라이더와 고리, 구멍이 있는 손잡이. |
| S65 | [vest-seams.blend](vest-seams.blend) | 65X \| Armhole piping and darts | 팔둘레 마감과 등판의 봉제선·접힘. |
| S65 | [hood.blend](hood.blend) | 65Y \| Dropped sports hood | 어깨 위로 넘어가 등에 모이는 겉감과 밑면. |
| S65 | [hood-lining.blend](hood-lining.blend) | 65Z \| Saffron hood lining | 접혀 들어간 따뜻한 노랑 안감. |
| S65 | [hood-seams.blend](hood-seams.blend) | 65AA \| Hood turn and centre seam | 접힌 가장자리와 중앙 봉제선, 길이가 다른 주름. |
| S65 | [hood-eyelets.blend](hood-eyelets.blend) | 65AB \| Brass eyelets | 끈이 나오는 양쪽 고리. |
| S65 | [hood-cords.blend](hood-cords.blend) | 65AC \| Twin drawcords | 양쪽 어깨에서 내려오는 흰 조임끈. |
| S65 | [hood-slides.blend](hood-slides.blend) | 65AD \| Nickel cord slides | 은색 고정쇠와 좁은 금색 단. |

## 단계별 접합 메모

- S61에서 S60의 `head.blend`를 안와와 관자·이마 접합에 맞춰 갱신했다. 60A는 현재 파일 한 개만 가져온다. S60 당시 해시는 `936b0b1`에 대응한다. 61A–H는 좌우를 선수 본인 기준의 L/R로 구분한다. 눈과 함께 움직이는 재질·가느다란 획도 접합 시 포함한다.
- S62의 60A는 62B–F와 입구를 공유하며 S61 당시 파일은 `434803d`에 남는다. 열린 웃음은 60A–C, 61A–H, 62A–G를 원점에 겹쳐 쓴다.
- 다른 표정은 `expressions.blend`에서 이름에 맞는 컬렉션 **하나**를 선택한다. 이때 60–62의 낱개 파일을 추가하지 않는다. `Object.location`은 도판 배치용이므로 0으로 바꾼다. `PartID`를 맞춰 같은 순번의 메시 로컬 점을 대응시킨다. `Expression`과 `Plate`는 표정과 파츠 식별자다. S62의 표정 조형에는 본·셰이프 키·Action이 없다.
- S63은 63A–T를 한 벌로 쓴다. 각 다발의 `Lock ID`에 맞춰 빛과 가는 획을 함께 움직여야 한다. `Root`부터 `Fine tip`까지의 단면은 위치 표식이다. 머리핀과 리본의 고리·꼬리는 별도 원본으로 유지한다. 실제 본과 가중치, 바람 반응은 S68에서 만든다.
- S64의 좌표는 마스터의 가로·세로 1단위에 2.16mm를 적용한다. 정면 x=330, 측면 x=956을 좌우와 깊이의 원점으로 두고 신발 밑창이 닿을 y=775가 Z=0이다. 60C의 `Clavicle seam`에 64A, `Armhole.L/R`에 64D, `Wrist seam`에 64F를 잇는다. 64C의 `Thigh.L/R`부터 64O까지 각각 32점이다. 안쪽 바탕은 불투명 운동복이다. 최종 의상과 신발은 S65·66의 별도 파일로 붙인다.
- S65는 65A–N을 이너 한 벌로, 65O–AD를 겉옷으로 착용한다. 65Y–Z의 테두리와 65U 윗단의 겹침은 고정 부위다. 머리끝이 어깨를 뚫던 63G·H의 이전 조합을 [착장 후 교정](../../../docs/review/S65.md)했다. 63G는 9차, 63H는 25차를 사용한다.
