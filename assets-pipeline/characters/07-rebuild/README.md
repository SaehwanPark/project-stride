# 07 타카네 유즈 · Blender 원본

[#198](https://github.com/SaehwanPark/project-stride/issues/198) · [S34 X](../07/turnaround.png) · [S148 도면의 원본과 해시](../../../docs/review/S148.md)

[원화 기획](../../../docs/review/s34/prompts.md)과 이번 제작 도면을 기준으로 만든 게임 전용 신규 메시다. 이전 원형과 텍스처, 키를 사용하지 않는다. 정면의 244열에서 본인 왼쪽으로 u, 위에서 아래로 원화 행 v, 측면 579열에서 앞까지 f다. 흰 배경의 원화에서 지면을 991행에 두었다. Blender의 X는 본인 왼쪽, 전방은 −Y, 위는 +Z다. 한 칸을 0.00169 m로 놓은 것은 레이스용 축척이다.

Blender 5.3.1에서 `blender -b -noaudio --factory-startup --python-exit-code 1 -P assets-pipeline/characters/07-rebuild/스크립트.py -- <빈 폴더> <파츠>`로 작업한다. 파일은 새 경로에 저장하고 검수용 카메라와 복제는 저장 뒤에만 만든다.

## S149 얼굴

`sunny.py`에 `face quiet parts`를 넘기면 `face.blend`와 A 볼·턱, B 귀, C 흰자, D 홍채, E 윗눈썹, F 아랫눈매, G 눈썹, H 코선, I 입선과 입안, J 치아가 각각 `face/`에 저장된다. `face smile`과 `chart`는 새 폴더에서 렌더만 만든다. [SHA-256](s149.sha256) · [판정](../../../docs/review/S149.md)

## S150 양갈래

`pine.py`에 `hair parts`를 넘긴다. K 바탕, L 앞머리, M 정수리, N 목덜미, O 관자, P 잔가닥, QL·QR 땋은 머리, R 끈, SL·SR 짧은 다발이 `hair/`에 저장된다. `hair.blend`를 저장한 뒤 S149 얼굴을 불러와 여섯 방향의 조합을 검수한다. [SHA-256](s150.sha256) · [판정](../../../docs/review/S150.md)

## S151 체형

`hill.py`에 `body parts`를 넘기면 T 목과 쇄골, U·V 비례 확인용 상하의, W 허벅지와 무릎, X 종아리 훈련용 양말, Y 팔, Z 손바닥, ZA 열 손가락, ZB 손톱과 마디가 `body/`에 저장된다. 경기복 조합에서 U·V·X를 뺀다. [SHA-256](s151.sha256) · [판정](../../../docs/review/S151.md)

## S152 경기복

`trail.py`에 `kit parts`를 넘긴다. `kit/`의 AA–AE는 몸판·목둘레·반소매·절개선·앞뒤 07, AF–AI는 속바지·허리·겉바지·테두리, AJ–AK는 양말·사선, AL–AO는 반장갑·손목·손가락·손등과 손바닥이다. 조합은 S151의 U·V·X를 뺀다. [SHA-256](s152.sha256) · [판정](../../../docs/review/S152.md)

## S153 신발

`rocks.py`에 `shoes parts`를 넘긴다. `shoes/` AP–AR은 고무창·돌기·중창, AS–AV는 갑피·발목·앞뒤 덧댐과 옆 보강선, AW–AZ는 설포·구멍·교차 끈·매듭이다. `shoes.blend`를 먼저 저장하고 조립 검수용으로만 S152의 양말을 불러온다. [SHA-256](s153.sha256) · [판정](../../../docs/review/S153.md)

## S154 전신

`meetup.py`의 `stance`는 `stance.blend` 저장 후 다섯 방향을 보여 준다. `smile`은 미소와 어깨, `back`은 머리를 가린 후방이다. S149–153 해시를 확인하고 U·V·X를 제외한다. 조합에만 머리끝 위치, 어깨 띠 경계, 바지 양쪽 면의 두 겹 접힘이 반영된다. [SHA-256](s154.sha256) · [판정](../../../docs/review/S154.md)

## S155 동작

`switchback.py`에 새 출력 폴더와 `bind`를 준 뒤, 옆 폴더에서 `runner <bind 폴더명>`으로 `runner.blend`를 만든다. `launch`·`stride`·`finish`·`spark <runner 폴더명>`은 저장본을 다시 연다. `trailroll.py`는 실제 고무 정점과 발볼 표식을 쓰며 `acting07.py`는 유즈의 얼굴에서 채널을 만든다. [SHA-256](s155.sha256) · [판정](../../../docs/review/S155.md)

## S156 실거리 8인전

`blender -b -noaudio --factory-startup --python-exit-code 1 -P delivery.py -- <새 경로>/07.glb`로 [저장본](s155.sha256)을 확인하고 [07.156.1](../../../public/assets/characters/07.glb)을 만든다. 기존 파일은 덮어쓰지 않는다. 간격과 오르막에 반응하는 [경기 동작](../../../src/view/yuzu/stride.ts) · [해시](s156.sha256) · [경기 판정](../../../docs/review/S156.md)
