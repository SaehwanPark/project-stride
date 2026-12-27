# 이솔 단독 제작 기록

[원인과 실패 조건](isol-rebuild.md) · [전문가 의견](expert-feedback-2.md) · 시작점 v0.58.0 `6c3f96a`. 02–08의 원본과 동작, 공용 장비·규칙·카메라·소리는 동결한다. 비공개 원본은 두 SHA-256을 대조하고 직접 열었다. 원본이나 이를 포함한 합성판은 저장소와 이슈에 올리지 않는다.

|단계|직접 선행|현재 상태와 재개 지점|
|---|---|---|
|S52 #138|#137 병합|S52 내부 확인 · [PR #144](https://github.com/SaehwanPark/project-stride/pull/144) · 구현 `e101f7a` · [헤드 단면과 빛 분리](S52.md) · 병합 `9d57f4d`|
|S53 #139|#138|[PR #145](https://github.com/SaehwanPark/project-stride/pull/145) · 구현 `78e80df` · [들린 웃음과 눈감기](S53.md) · 병합 `3e38b85`|
|S54 #140|#139|[PR #146](https://github.com/SaehwanPark/project-stride/pull/146) · 구현 `c18c082` · [어깨 후드와 비대칭 랩](S54.md) · 병합 `9a697b1`|
|S55 #141|#139|[PR #147](https://github.com/SaehwanPark/project-stride/pull/147) · 구현 `aae3ac6` · [포니테일의 빈틈과 리본 끝](S55.md)|
|S56 #142|#140, #141|[진행 중](S56.md) · codex/isol-motion · 기준 591dbf7 · 어깨부터 손끝의 시간차와 접지를 확인한다.|
|S57 #143|#142|대기 · 한 항목이라도 미확인·실패면 보류한다.|

재개할 때 현재 단계의 PR과 작업 트리를 먼저 대조한다. [S51 입력](S51.md)과 검증된 구간을 재사용한다. PC Chrome 1280×720 DPR 1 WebGL2 기본 효과·스테레오 한 환경에서 변경된 구간만 확인한다. 내부 종합 미판정, 사람 선호 미판정, 전문가 재확인 미판정.
