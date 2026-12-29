# 07 타카네 유즈 · Blender 원본

[#198](https://github.com/SaehwanPark/project-stride/issues/198) · [S34 X](../07/turnaround.png) · [S148 도면의 원본과 해시](../../../docs/review/S148.md)

[원화 기획](../../../docs/review/s34/prompts.md)과 이번 제작 도면을 기준으로 만든 게임 전용 신규 메시다. 이전 원형과 텍스처, 키를 사용하지 않는다. 정면의 244열에서 본인 왼쪽으로 u, 위에서 아래로 원화 행 v, 측면 579열에서 앞까지 f다. 흰 배경의 원화에서 지면을 991행에 두었다. Blender의 X는 본인 왼쪽, 전방은 −Y, 위는 +Z다. 한 칸을 0.00169 m로 놓은 것은 레이스용 축척이다.

Blender 5.3.1에서 `blender -b -noaudio --factory-startup --python-exit-code 1 -P assets-pipeline/characters/07-rebuild/스크립트.py -- <빈 폴더> <파츠>`로 작업한다. 파일은 새 경로에 저장하고 검수용 카메라와 복제는 저장 뒤에만 만든다.
