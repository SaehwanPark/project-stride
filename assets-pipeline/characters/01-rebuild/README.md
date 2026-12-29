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
| S66 | [sprinters.blend](sprinters.blend) | 66A \| Opaque running shorts | 도톰한 허리 아래로 하나로 이어진 불투명 쇼츠 |
| S66 | [sprint-hems.blend](sprint-hems.blend) | 66B \| Short hems | 양쪽 허벅지를 도는 밑단 |
| S66 | [sprint-flashes.blend](sprint-flashes.blend) | 66C \| Bi-colour side flashes | 허벅지 앞뒤 배색 |
| S66 | [sprint-band.blend](sprint-band.blend) | 66D \| Power knit band | 이너와 만나는 위 고무단 |
| S66 | [sprint-seams.blend](sprint-seams.blend) | 66E \| Short seams | 바짓부리와 허리 봉제 |
| S66 | [wrap-waist.blend](wrap-waist.blend) | 66F \| Wrap waist | 랩을 지지하는 요크 |
| S66 | [wrap-lining.blend](wrap-lining.blend) | 66G \| Wrap facing | 주름 뒤에 비치는 안감 |
| S66 | [wrap-insets.blend](wrap-insets.blend) | 66H \| Fold insets | 열리는 주름 사이 호박색 무 |
| S66 | [wrap-pleats.blend](wrap-pleats.blend) | 66I \| Wrap and box pleats | 높이가 다른 열 폭의 주름 |
| S66 | [wrap-underlap.blend](wrap-underlap.blend) | 66J \| Crossover underlap | 본인 오른쪽의 겹치는 속자락 |
| S66 | [wrap-facing.blend](wrap-facing.blend) | 66K \| Ivory facing | 안쪽으로 접은 흰 단 |
| S66 | [wrap-hem.blend](wrap-hem.blend) | 66L \| Ivory hems | 주름별 겉단 |
| S66 | [wrap-tape.blend](wrap-tape.blend) | 66M \| Gold soutache | 단 위의 금색 띠 |
| S66 | [wrap-press.blend](wrap-press.blend) | 66N \| Pressed diagonals | 앞뒤 사선 접힘 |
| S66 | [belt.blend](belt.blend) | 66O \| White web belt | 허리 둘레의 흰 웨빙 |
| S66 | [belt-end.blend](belt-end.blend) | 66P \| Belt tongue | 버클 뒤로 접어 넣은 끝 |
| S66 | [belt-frame.blend](belt-frame.blend) | 66Q \| Silver buckle | 은색 버클 |
| S66 | [belt-pin.blend](belt-pin.blend) | 66R \| Belt eyes and pin | 버클 핀과 구멍 |
| S66 | [belt-loops.blend](belt-loops.blend) | 66S \| Folded belt loops | 접어 박은 허리 고리 |
| S66 | [hip-pouch.blend](hip-pouch.blend) | 66T \| Hip pouch | 오른쪽 엉덩이 파우치 몸판 |
| S66 | [pouch-mount.blend](pouch-mount.blend) | 66U \| Pouch anchor tabs | 웨빙과 파우치 연결 |
| S66 | [pouch-pocket.blend](pouch-pocket.blend) | 66V \| Pouch front pocket | 앞판 주머니 |
| S66 | [pouch-flap.blend](pouch-flap.blend) | 66W \| Arched cover | 말린 덮개 |
| S66 | [pouch-rim.blend](pouch-rim.blend) | 66X \| Gilt flap rim | 덮개 금테 |
| S66 | [pouch-latch.blend](pouch-latch.blend) | 66Y \| Pouch latch | 앞 잠금쇠 |
| S66 | [pouch-gussets.blend](pouch-gussets.blend) | 66Z \| Pouch gussets | 양옆의 두께와 주름 |
| S66 | [charm-clip.blend](charm-clip.blend) | 66AA \| Gilt charm rail | 왼쪽 고정쇠 |
| S66 | [charm-chain.blend](charm-chain.blend) | 66AB \| Linked fine chain | 번갈아 끼운 일곱 고리 |
| S66 | [charm-bail.blend](charm-bail.blend) | 66AC \| Charm bail | 참의 회전 고리 |
| S66 | [charm-curl.blend](charm-curl.blend) | 66AD \| Wing curl | 하얀 날개 뿌리 |
| S66 | [charm-primary.blend](charm-primary.blend) | 66AE \| Porcelain primary | 긴 윗깃 |
| S66 | [charm-middle.blend](charm-middle.blend) | 66AF \| Middle feather | 겹친 가운데 깃 |
| S66 | [charm-lower.blend](charm-lower.blend) | 66AG \| Winglet | 짧은 덮깃 |
| S66 | [wrist-bands.blend](wrist-bands.blend) | 66AH \| Terry sweatbands | 양 손목의 흰 땀받이 |
| S66 | [wrist-binding.blend](wrist-binding.blend) | 66AI \| Looped cotton edges | 두툼한 끝단 |
| S66 | [wrist-emblem.blend](wrist-emblem.blend) | 66AJ \| Right cuff embroidery | 오른쪽 금사 자수 |
| S66 | [wrist-quill.blend](wrist-quill.blend) | 66AK \| Right cuff primary | 오른쪽 큰 날개 |
| S66 | [wrist-plume.blend](wrist-plume.blend) | 66AL \| Right cuff secondary | 중간 날개 |
| S66 | [wrist-tuft.blend](wrist-tuft.blend) | 66AM \| Right cuff tuft | 짧은 날개 |
| S66 | [knee-socks.blend](knee-socks.blend) | 66AN \| Knee-high running socks | 64O를 감싸는 양말 |
| S66 | [sock-ribs.blend](sock-ribs.blend) | 66AO \| Turned double stripes | 두 줄의 흰 골지 |
| S66 | [sock-flashes.blend](sock-flashes.blend) | 66AP \| Curved cyan and sun stripe | 종아리를 감는 사선 |
| S66 | [sock-stars.blend](sock-stars.blend) | 66AQ \| Raised running stars | 각각 한 개의 큰 별 |
| S66 | [sock-glint.blend](sock-glint.blend) | 66AR \| Spark on the inner knit | 왼쪽 안쪽의 작은 금빛 |
| S66 | [midsole.blend](midsole.blend) | 66AS \| White rolling midsole | 흰 중창 |
| S66 | [insole.blend](insole.blend) | 66AT \| Arched insole | 발등 아래의 안창 |
| S66 | [toe-blocks.blend](toe-blocks.blend) | 66AU \| Mint toe sections | 앞코의 민트 조각 |
| S66 | [ball-lugs.blend](ball-lugs.blend) | 66AV \| Rolling metatarsal pads | 발볼 아래 분리 패드 |
| S66 | [side-lugs.blend](side-lugs.blend) | 66AW \| Purple outside edge and turquoise return | 바깥 모서리와 안쪽 회귀선 |
| S66 | [heel-lugs.blend](heel-lugs.blend) | 66AX \| Open heel and arch relief | 뒤축과 아치 고무 |
| S66 | [heel-bow.blend](heel-bow.blend) | 66AY \| Segmented heel arc | 뒤꿈치 둥근 단 |
| S66 | [toe-cleft.blend](toe-cleft.blend) | 66AZ \| Rocker cap treads | 굴러 올라간 앞창 |
| S66 | [shoe-prow.blend](shoe-prow.blend) | 66BA \| Low violet rollover | 발가락 끝 보라색 고무 |
| S66 | [heel-gel.blend](heel-gel.blend) | 66BB \| Mint heel stabilizer | 뒤꿈치 완충부 |
| S66 | [ball-gel.blend](ball-gel.blend) | 66BC \| Forefoot flex rail | 앞창 완충부 |
| S66 | [heel-rail.blend](heel-rail.blend) | 66BD \| Split-level heel rail | 뒤축의 흰 물결 |
| S66 | [arch-flute.blend](arch-flute.blend) | 66BE \| Carved flex channel | 발허리 중창 홈 |
| S66 | [shoe-upper.blend](shoe-upper.blend) | 66BF \| Buttercup upper | 노란 갑피 |
| S66 | [vamp-mesh.blend](vamp-mesh.blend) | 66BG \| Cream knit vamp | 앞코 크림색 편물 |
| S66 | [toe-shield.blend](toe-shield.blend) | 66BH \| Marigold toe guard | 앞코 덧댐 |
| S66 | [vamp-dart.blend](vamp-dart.blend) | 66BI \| Bent leather stays | 옆면의 가죽 지지선 |
| S66 | [shoe-welt.blend](shoe-welt.blend) | 66BJ \| Violet joining welt | 보라색 접합단 |
| S66 | [shoe-flare.blend](shoe-flare.blend) | 66BK \| Violet lower darts | 아래쪽 보라 번개 |
| S66 | [shoe-streak.blend](shoe-streak.blend) | 66BL \| Deep blue side cuts | 위쪽 남색 번개 |
| S66 | [shoe-counter.blend](shoe-counter.blend) | 66BM \| Violet heel cup | 뒤꿈치 지지대 |
| S66 | [counter-tape.blend](counter-tape.blend) | 66BN \| Counter straps | 뒤축의 사선 테이프 |
| S66 | [collar-facing.blend](collar-facing.blend) | 66BO \| Ivory collar return | 발목 안쪽의 밝은 안감 |
| S66 | [shoe-collar.blend](shoe-collar.blend) | 66BP \| Violet ankle roll | 두툼한 보라색 목 |
| S66 | [shoe-lining.blend](shoe-lining.blend) | 66BQ \| Rolled pearl lining | 안쪽 흰 테 |
| S66 | [shoe-loop.blend](shoe-loop.blend) | 66BR \| Saffron pull loop | 뒤축 금색 고리 |
| S66 | [shoe-tongue.blend](shoe-tongue.blend) | 66BS \| Cloud tongue | 끈 밑의 혀 |
| S66 | [tongue-label.blend](tongue-label.blend) | 66BT \| Saffron tongue tag | 혀 위 금색 탭 |
| S66 | [eyestays.blend](eyestays.blend) | 66BU \| Six-hole eyestays | 양쪽 여섯 구멍의 덧댐 |
| S66 | [shoe-facing.blend](shoe-facing.blend) | 66BV \| Lower tongue fold | 혀 아래 접힌 단 |
| S66 | [eyelets.blend](eyelets.blend) | 66BW \| Rolled honey eyelets | 금색 아일릿 |
| S66 | [shoe-lacing.blend](shoe-lacing.blend) | 66BX \| Cross lacing | 엇갈린 흰 끈 |
| S66 | [lace-risers.blend](lace-risers.blend) | 66BY \| Risers to knot | 매듭으로 올라오는 끈 |
| S66 | [lace-knot.blend](lace-knot.blend) | 66BZ \| White central knot | 중앙 매듭 |
| S66 | [lace-loops.blend](lace-loops.blend) | 66CA \| Shoe loops | 양옆 고리 |
| S66 | [lace-ends.blend](lace-ends.blend) | 66CB \| Falling lace ends | 처진 끝 |
| S66 | [heel-scroll.blend](heel-scroll.blend) | 66CC \| Heel wing curls | 뒤축 흰 깃의 뿌리 |
| S66 | [heel-primary.blend](heel-primary.blend) | 66CD \| Heel primary | 뒤축 긴 깃 |
| S66 | [heel-secondary.blend](heel-secondary.blend) | 66CE \| Secondary heel vane | 뒤축 중간 깃 |
| S66 | [heel-coverts.blend](heel-coverts.blend) | 66CF \| Small wing coverts | 뒤축 덮깃 |
| S66 | [carbon-road.blend](carbon-road.blend) | 66CG \| Carbon split road pads | 도로용 앞 패드 |
| S66 | [carbon-heel.blend](carbon-heel.blend) | 66CH \| Carbon heel horseshoe | 말굽형 뒤 패드 |
| S66 | [carbon-plate.blend](carbon-plate.blend) | 66CI \| Carbon flex plate | 갈라진 카본 판 |
| S66 | [carbon-sail.blend](carbon-sail.blend) | 66CJ \| Carbon scarlet sail | 붉은 앞전 |
| S66 | [carbon-brace.blend](carbon-brace.blend) | 66CK \| Carbon blade stays | 사선 보강판 |
| S66 | [trail-climb.blend](trail-climb.blend) | 66CL \| Trail climbing blocks | 등판용 앞 돌기 |
| S66 | [trail-brake.blend](trail-brake.blend) | 66CM \| Trail braking blocks | 뒤 제동 돌기 |
| S66 | [trail-teeth.blend](trail-teeth.blend) | 66CN \| Trail shoulder spurs | 양옆 어깨 돌기 |
| S66 | [trail-harness.blend](trail-harness.blend) | 66CO \| Trail side harness | 끈 고정 덧댐 |
| S66 | [trail-cradle.blend](trail-cradle.blend) | 66CP \| Trail ribbed cradle | 뒤꿈치 보호대 |
| S66 | [hydro-front.blend](hydro-front.blend) | 66CQ \| Hydro forefoot channels | 앞창 배수 홈 |
| S66 | [hydro-rear.blend](hydro-rear.blend) | 66CR \| Hydro heel channels | 뒤축 배수 홈 |
| S66 | [hydro-gills.blend](hydro-gills.blend) | 66CS \| Hydro open gills | 측면 통풍구 |
| S66 | [hydro-guard.blend](hydro-guard.blend) | 66CT \| Hydro spray guard | 물결 보호판 |

## 단계별 접합 메모


- S61에서 S60의 `head.blend`를 안와와 관자·이마 접합에 맞춰 갱신했다. 60A는 현재 파일 한 개만 가져온다. S60 당시 해시는 `936b0b1`에 대응한다. 61A–H는 좌우를 선수 본인 기준의 L/R로 구분한다. 눈과 함께 움직이는 재질·가느다란 획도 접합 시 포함한다.
- S62의 60A는 62B–F와 입구를 공유하며 S61 당시 파일은 `434803d`에 남는다. 열린 웃음은 60A–C, 61A–H, 62A–G를 원점에 겹쳐 쓴다.
- 다른 표정은 `expressions.blend`에서 이름에 맞는 컬렉션 **하나**를 선택한다. 이때 60–62의 낱개 파일을 추가하지 않는다. `Object.location`은 도판 배치용이므로 0으로 바꾼다. `PartID`를 맞춰 같은 순번의 메시 로컬 점을 대응시킨다. `Expression`과 `Plate`는 표정과 파츠 식별자다. S62의 표정 조형에는 본·셰이프 키·Action이 없다.
- S63은 63A–T를 한 벌로 쓴다. 각 다발의 `Lock ID`에 맞춰 빛과 가는 획을 함께 움직여야 한다. `Root`부터 `Fine tip`까지의 단면은 위치 표식이다. 머리핀과 리본의 고리·꼬리는 별도 원본으로 유지한다. 실제 본과 가중치, 바람 반응은 S68에서 만든다.
- S64의 좌표는 마스터의 가로·세로 1단위에 2.16mm를 적용한다. 정면 x=330, 측면 x=956을 좌우와 깊이의 원점으로 두고 신발 밑창이 닿을 y=775가 Z=0이다. 60C의 `Clavicle seam`에 64A, `Armhole.L/R`에 64D, `Wrist seam`에 64F를 잇는다. 64C의 `Thigh.L/R`부터 64O까지 각각 32점이다. 안쪽 바탕은 불투명 운동복이다. 최종 의상과 신발은 S65·66의 별도 파일로 붙인다.
- S65는 65A–N을 이너 한 벌로, 65O–AD를 겉옷으로 착용한다. 65Y–Z의 테두리와 65U 윗단의 겹침은 고정 부위다. 머리끝이 어깨를 뚫던 63G·H의 이전 조합을 [착장 후 교정](../../../docs/review/S65.md)했다. 63G는 9차, 63H는 25차를 사용한다.
- S66은 66A–AR과 신발 한 켤레를 착용한다. 64O는 덧댐 안쪽에서 발등이 튀던 문제를 고친 4차다. 66AA에 AB의 첫 고리를 끼우고 마지막 고리에 AC와 AD–AG를 단다. 66AJ–AM은 오른쪽, AR은 왼쪽이다.
- [신발 구성표](footwear.json)의 `shared`와 선택한 `choices[id].modules`에 적힌 파일만 합친다. `tempo_hybrid`면 66AS–CF가 된다. 컬러 변경과 접지 표식은 [검수 기록](../../../docs/review/S66.md)을 따른다.
- S67의 [정적 전신](../../../docs/review/S67.md)은 `assembly.blend`에서 연다. [구성표](assembly.json)의 `groups`가 상대경로로 연결되는 167개 파일이다. `materials`에는 표정 원본 두 개도 들어 있다. 64D–K와 66AH–AM은 S67 차수가 우선이다. 파일 한 개만 떼어 옮기면 연결이 끊긴다.
- `flight.blend`는 ART2의 달리기 한 장면을 조형한 독립 파일이다. 기본 카메라에서 F12로 본다. 이 파일은 정적 목표 자세이며 리그의 기본 자세는 `assembly.blend`다. 원화나 시트는 두 파일 모두에 넣지 않았다.
- S68의 [anatomy.blend](anatomy.blend)는 S67을 옆에 둔 관절 배치 원본이다. 완성 동작은 [field.blend](field.blend)의 독립 데이터가 정본이다. 두 파일을 한꺼번에 붙이지 않는다. 추월할 때 옆 선수를 보는 방향도 L은 선수의 왼쪽, R은 오른쪽이다.
- [motion.json](motion.json)은 원본 해시, 단위와 드라이버 명칭, 초 단위 구령·발 디딤·표정 순서 및 루프 길이를 담았다. `Iseol`을 선택하고 Action Editor에서 동작 한 개와 연결된 슬롯을 고른다. 60fps의 0프레임부터 `Duration × 60`까지가 한 구간이다. 프레임을 정수로 반올림한 포즈 표식보다 초 단위 시점이 우선이다. `base`가 있는 동작도 파일에서는 온전한 전신을 볼 수 있다. 엔진에서 같은 위상의 기본 동작과 비교해 차이를 적용한다.
- `Source01`은 각 메시의 파츠 식별자다. 표정·시선, 소매, 골반, 머리 모양을 고칠 때는 해당 조형의 셰이프 키와 `Role=key` 본의 로컬 X 위치를 연결한 드라이버를 보존한다. 0.00216m가 1이다. 위치 이동과 코스 경사는 게임에서 더한다. [제작·검수 기록](../../../docs/review/S68.md)에 추월 자세와 정상 속도 재생 방법을 남겼다.

### S70 · 기본 추격용 파츠와 관성

`field.blend`의 `Sprint`에서 `Lock01`–`Lock12`의 출발과 끝 곡선, `SilkL/R`의 앞뒤 순서를 비교한다. 뒤에서 보이는 `WingL/R`과 앞 사선 `PassR`의 접힌 안쪽을 함께 확인한다. `Hood`의 낮은 V와 `WakeL/R`에 물린 재킷 밑단, `Edge`의 흰 단과 골드 테이프를 분리했다. 오른쪽 `Pouch`의 덮개는 허리 옆으로 돌아간다. 왼쪽 `Slider`는 손목이 지나갈 때 사슬이 안으로 돌아오게 한다. 이 변경은 게임용 전신에 있으며 S67 이전의 개별 납품 파츠는 당시 상태로 남긴다.

모션의 원래 한 걸음은 Action에서 온다. [바람](../../../src/view/isol/wind.ts)은 표시되는 속도·기울기 변화에 따라 뿌리와 끝에 시차를 더한다. 따라서 Blender의 정적 포즈만으로 코너 후 움직임을 판정할 수 없다.

### S71 · 한 보폭과 가속

`field.blend`에서 `Sprint` 왼발 착지(주기 0), 무릎 압축(0.05), 발끝 밀기(0.11), 회수(0.26), 반대발 착지(0.5)를 본다. `Pelvis`와 `Rib`은 서로 다르게 돌아가고 `Collar`, `Upper`, `Fore`, `Hand`와 각 손가락에 별도 키가 있다. `Gather`는 움직이는 어깨 주변의 소매 접힘을 따른다. `Drive`·`CornerR`의 지지 구간은 주기 0.15까지다. 보폭마다 주기 길이가 달라지는 게임에서는 [동작 혼합](../../../src/view/isol/performance.ts)이 실제 접지 길이에 맞춘 뒤 [접지 계산](../../../src/view/isol/contact.ts)을 적용한다.

[코너 출구와 ZONE](../../../src/view/isol/drive.ts)은 스냅샷의 발 디딤으로 동작과 바람의 시작을 정한다. [S71 장면별 판독](../../../docs/review/S71.md)에 런타임 검수와 정적 포즈의 차이를 남겼다.

### S72 · 시선과 호흡

`field.blend`의 눈 바깥쪽 단면은 얼굴, 흰자, 홍채와 눈꺼풀이 공유한다. 얼굴의 볼륨을 수정하면 눈을 감을 때의 경계, 사선에서 먼 눈썹이 드러나는 부분, 관자놀이의 잔머리와 땀방울까지 확인한다. 입술과 입 안에는 같은 발음과 숨 모양을 적용한다.

`Start` 0.89 → 1.15 → 1.62 → 2.31초에서 시선, 웃음, 입꼬리, 출발 준비를 본다. `Coast`는 결승 사진 뒤 감속을 시작한 시점부터 0.71초와 1.68초에 입이 크게 열린다. 그 사이 1.26초에 눈을 감는다. `Cheer`의 윙크는 입이 먼저 움직인다. 경기 중 [옆 선수와 관중석을 보는 방향](../../../src/view/isol/attention.ts)과 [눈과 손의 반응](../../../src/view/isol/face.ts)은 게임에서 더한다. [S72 실주와 중계](../../../docs/review/S72.md)에 출처별 판독을 남겼다.

### S73 · 지지와 회수

01.73.1의 `Sprint`에서 왼발 접촉은 주기 0, 하중은 약 0.05, 발을 떼는 때는 약 0.11, 접힌 발과 올라오는 손은 0.31 부근이다. 반대쪽은 반 주기 뒤다. `Pelvis`와 `Rib`을 고칠 때는 반대 `Collar`와 `Gather` 소매, 주름마다 `Fold`와 `Edge`까지 이어서 본다. `Tuck`과 `Release`는 발목을 둔 채 회수 무릎이 팔 바깥으로 열리지 않게 한다.

`Tired`는 `Piston`과 시간만 맞춘 독립 자세다. [부위별 가중치](../../../src/view/isol/sampler.ts)로 골반과 지지발을 유지한다. [S73 판독](../../../docs/review/S73.md)처럼 빠른 보폭의 첫 탈진에서 한쪽 밑창, 뒤로 가던 손, 숙인 머리 아래 `Lock04`와 후드의 간격을 본다.

## 게임용 01 내보내기

[실제 경기와 검수 기록](../../../docs/review/S69.md) · [런타임 로더](../../../src/view/athlete.ts) · [슬롯 계약](../../../src/view/isol/slot.ts)

게임의 01은 `field.blend`에서 읽은 374개 관절과 33개 제어 본에서 온 모프 채널을 쓴다. [동작표](motion.json)와 입력 해시를 확인하고 17개 Action의 초 단위 키를 보존한다. [신발 구성표](footwear.json)에 따른 추가 신발 부품도 이 디렉터리에 있어야 한다. 원화나 참조 시트는 내보내기에 필요하지 않다.

1. 프로젝트 루트에서 `pnpm install --frozen-lockfile`로 인코더를 준비한다. Blender가 실행하는 하위 프로세스에서 `node`를 찾을 수 있어야 한다.
2. [배포 명령](../README.md)은 [build.py](../build.py)에서 [export.py](export.py)의 `main`을 호출한다. 배포본을 덮어쓰지 않고 따로 확인하려면 아래처럼 기존 출력 디렉터리에 다른 파일명을 지정한다. macOS에서 `blender` 대신 `/Applications/Blender.app/Contents/MacOS/Blender`를 사용할 수 있다.
3. S68 이후 작업으로 원본이 바뀌면 실제 변경 파츠 검수 후 `motion.json`의 해시와 [슬롯](../../../src/view/isol/slot.ts)의 `source`를 함께 갱신한다. 전달물이 바뀔 때마다 `motion.json`의 `revision`과 로더의 `edition`을 맞춰 이전 캐시와 분리한다.

```sh
blender -b --factory-startup --python-exit-code 1 \
  --python assets-pipeline/characters/01-rebuild/export.py -- preview-01.glb
```

- [takes.py](takes.py)가 각 본의 정지 축을 게임의 단위 회전으로 맞춘다. `Pelvis`가 `Iseol`의 자식이다. 주행 거리와 경사는 게임 좌표를 쓴다. 얼굴은 `Portrait`, 눈·눈썹과 시선은 `Gaze`, 입 안과 볼 표시는 `Expression`에서 움직인다. `Stride`와 `Shoulders`는 관절 보정, `Indigo`는 모발 변형을 포함한다.
- [surfaces.py](surfaces.py)는 스플릿 노멀, 스킨과 모프를 같은 점 순서로 분리한다. `Brush`와 발광 강도는 선형 `COLOR_0`에 담는다. `uv.y`가 0이면 뒤집힌 윤곽, 0.5이면 표면이며 `uv.x`가 확산광의 비중이다. 고무의 태그는 (0.5, 1)이다.
- [equipment.py](equipment.py)는 신발마다 좌우 `Foot`와 `Toe`의 굽힘축에 맞춰 한 쌍을 스키닝한다. `Ball`·`Tip`·`Heel` 각각의 안쪽·바깥쪽에 실제 고무 좌표를 둔다. [게임](../../../src/view/isol/runner.ts)에서는 선택한 신발만 보이고 기록용 복제는 본과 표정, 신발을 별도로 갖는다.
- [packet.py](packet.py)와 [encode.mjs](encode.mjs)가 `EXT_meshopt_compression`을 사용하는 독립 GLB를 쓴다. 일반 뷰어에서 열 때는 디코더가 필요하다. 반전 윤곽과 얼굴의 빛은 [게임 셰이더](../../../src/view/isol/paint.ts)에서 최종 판정한다.

## S83–87 · 01.87.1 제작 원본

[S87 실주와 원본 비교](../../../docs/review/S87.md) · [이전 01.86.1](https://github.com/SaehwanPark/project-stride/tree/11c2d79/assets-pipeline/characters/01-rebuild). 01.87.1은 지지 궤적, 골반·흉곽, 어깨부터 손목까지의 타이밍을 바꿨다. Sprint 기준 한 주기는 모델 5 m, 2.54 Hz다. 접지에서 같은 발의 다음 접지까지를 한 주기로 센다. 새 경기 화면은 고정 코스 중심선을 따라 경기 2 m를 모델 공간 1 m로 표시한다. 시뮬레이션 값을 원본에 다시 곱하지 않는다.

[포즈 시트와 검수](../../../docs/review/S83.md) · [동작표](performance/chart.py) · [전신 구성](performance/sequence.py) · [기립 출발](performance/push.py)

`field.blend`를 바로 내보낼 수 있다. 동작 키를 다시 만들 때에만 Blender 5.3.1에서 아래 절차를 쓴다. 출발 이전, 부착물, 얼굴 제어 등 유지한 채널을 중복 리타이밍하지 않도록 이전 바인드 원본을 읽는다. Blender 저장마다 바이너리 해시는 달라질 수 있다. 새로 저장한 파일과 같은 실행에서 작성한 동작표를 쌍으로 관리한다.

```sh
source_dir=assets-pipeline/characters/01-rebuild
scratch=$(mktemp -d)
git show "835133c:$source_dir/field.blend" > "$scratch/bind.blend"
blender -b "$scratch/bind.blend" --python-exit-code 1 \
  --python "$source_dir/performance/bake.py" -- "$scratch"
```

`$scratch`의 새 두 파일을 검토한 뒤 배포할 때만 원본과 동작표를 교체하고 위 내보내기 절차를 따른다. 한 주기 동안 지면이 지나가는 거리는 모델 좌표의 길이다. 게임 기록용 미터와 속도는 사용하지 않는다.

01.83.1의 출발과 11개 주행 루프의 원형은 `4b4d8ed`에서 확인할 수 있다. 01.85.1에는 감속 전신 키 `Brake`와 탈진 중 머리끈의 지연을 더했다. `Brake`는 `Drive`의 지지 시점에 맞아 두 동작의 차이를 가감속 전환에서 쓸 수 있다. 01.86.1은 경합 때 상대 쪽 팔을 모으고 반대 팔꿈치를 여는 좌우 동작이다. 상대의 위치는 선수 자신의 기준을 쓴다. Blender에서 왼쪽은 +X, 전방은 −Y다.

## S88 · 01.88.1 직선 시안과 아래 볼

[원래 사선과 주행 재인수 기준](../../../docs/review/isol-reacceptance.md) · [이전 경기 후보](https://github.com/SaehwanPark/project-stride/tree/b57cf8e/assets-pipeline/characters/01-rebuild)

[portrait.py](performance/portrait.py)는 바인드 좌표에서 하악 옆면을 안으로 옮긴다. 한 파일 안의 중립 피부를 기준으로 같은 정점 이동량을 표정과 잉크에 적용한다. 스플릿 노멀은 국소 변환의 역전치로 옮긴다. 배포된 `head.blend`와 `expressions.blend`에는 이미 반영돼 있다. 개별 조형을 재생성할 때에만 이전 후보의 두 파일을 사용한다.

```sh
source_dir=assets-pipeline/characters/01-rebuild
scratch=$(mktemp -d)
for part in head expressions
do
  git show "b57cf8e:$source_dir/$part.blend" > "$scratch/$part.blend"
  blender -b "$scratch/$part.blend" --python-exit-code 1 \
    --python "$source_dir/performance/portrait.py" -- "$scratch"
done
```

위 결과를 교체하면 `assembly.json`의 해당 두 해시를 갱신한다. 전신은 위 S83–87 절의 835133c 바인드에서 [bake.py](performance/bake.py)를 실행한다. 전신에 누적된 눈가·입가 보정을 유지하기 위해 그 파일의 중립 메시에서 같은 조형 작업을 한 번만 수행한다. 조립본과 개별 조형의 기저 정점은 서로 다르다. 내보내기 전에 `field.blend`와 `motion.json`을 한 쌍으로 바꾸고 [런타임 검사](../../../src/view/isol/slot.ts)의 소스 해시를 맞춘다. 예전 조립 및 비행 포즈 파일은 해당 단계의 기록이다.

`Straight`는 템포 하이브리드 전용 정속 시안이다. 왼발 기준 주기 0에서 착지, 0.084에서 최저 골반, 지지의 76%에서 압력 이전, 주기 0.1938에서 이탈한다. 오른발은 0.5주기 뒤다. [차트](performance/chart.py)의 별도 골반·흉곽, 팔, 회수, 구름 키를 쓴다. [접지](performance/support.py)가 76%에서 실제 밑창의 굽힘선과 발끝 간격을 구해 동작표 `transfer`에 저장한다. 각 배열은 선수 왼쪽과 전방 거리(m)다. 신발이나 키를 바꾸면 이 간격과 [직선 진행량](../../../src/sim/straight.ts)을 함께 검토한다. 경기용 `Sprint`와 속도를 공유하지 않는다.

## S89 · 01.89.1 직선 착지 접근

[S89 검수 기록](../../../docs/review/S89.md). 동일한 S88 전신 바인드와 조립 규칙에서 Straight 전용 접근 키를 조정했다. 당시 field.blend·motion.json·GLB 및 런타임 소스는 01.89.1이다. 경기용 Sprint는 이전 동작을 유지하며 새 실거리 경기 통합은 별도다.

## S90 · 01.90.1 실거리 8인전

[S90 검수 기록](../../../docs/review/S90.md). [바인드 원본](https://github.com/SaehwanPark/project-stride/commit/835133cd0eef7df2ff5cc44a89112aaeea16bd48)에서 `performance/bake.py`를 실행해 `field.blend`와 `motion.json`을 만들고 `export.py`로 내보냈다. 새 `Race`는 기존 대회 `Sprint`와 직선 `Straight`를 유지한 채 실거리 경기의 최고속 쪽에만 혼합한다. 0.076주기 접근 키, 손목·앞팔 통로와 뒤꿈치 회수, 굽힘선에서 발끝으로 넘어가는 지지 오프셋은 함께 갱신한다. 해당 GLB의 기존 18개 클립과 스킨 메시를 디코딩해 비교했다. 채택된 신체·얼굴·의상과 표정은 변하지 않았다.

## S100 · 01.100.1 실거리 전경과 뒤팔

[S100 검수 기록](../../../docs/review/S100.md). S90의 바인드에서 같은 순서로 굽는다. `performance/chart.py`의 `RACE_CORE`와 `RACE_ARM`은 실거리 전용이다. 지지 이탈까지 흉곽의 기울기를 남기고 팔꿈치를 열어 손이 골반 뒤로 빠지게 한다. 앞손은 반대편 어깨가 돌아 나올 때 볼 바깥을 지나간다. 다음 재출력에서도 [동작표](motion.json)·블렌드 파일·[내보낸 파일](../../../public/assets/characters/01.glb)과 [검사 코드](../../../src/view/isol/slot.ts)를 함께 맞춘다.
