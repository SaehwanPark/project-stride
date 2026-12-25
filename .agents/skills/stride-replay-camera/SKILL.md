---
name: stride-replay-camera
description: Implement or tune src/view rendering, 3rd-person chase/swing camera, VRM runner animation/SpringBone wind, surface VFX/audio feedback, or DomainEvent-driven broadcast highlight replays.
---

# Stride Replay & Camera

`src/view/` 명령형 셸에서 초고속 질주감, "등짝 문제" 해결 카메라, 중계 하이라이트 리플레이, 그리고 GC 없는 60fps+ 렌더링 성능을 동시에 달성한다. 기획 의도는 [01-game-design-proposal.md](../../../docs/01-game-design-proposal.md), 셸 성능 원칙은 [02-tech-architecture-domain.md](../../../docs/02-tech-architecture-domain.md)를 따른다.

## 1. 3인칭 추격 카메라 규칙

- **등짝 문제 해결:** 코너 선회 시 카메라가 바깥쪽으로 부드럽게 미끄러지며 각도를 틀어 캐릭터의 기울어진 측면 실루엣과 다리 스윙을 드러낸다.
- **속도감 연동:** 속도에 비례한 FOV 확장, 라스트 스퍼트·존 발동 시 과하지 않은 연출 강조.
- **마우스 Free Look + Auto-Centering:** 주변 라이벌·지름길 확인을 허용하되, 입력 정지 후 **0.5~1초 내 정면으로 자동 복귀**하여 고속 주행 중 시점 꼬임을 막는다.

## 2. 주자 비주얼·VFX·오디오 피드백

- **모션 동기화:** VRM 달리기·전력 질주·코너 린 클립의 재생 속도를 실제 이동 속도·보폭 페이즈에 맞춰 발 미끄러짐을 최소화한다.
- **후방 디테일:** 머리카락·꼬리·의상 SpringBone 바람 물리, 호흡 시 어깨 들썩임.
- **이벤트 구동 연출:** `DomainEvent`(`footstep`, `slipstream_locked`, `zone_activated`, `overtake`, `bonk_triggered`, `shortcut_entered`, `runner_finished`)만 구독해 노면별 흙먼지·물보라·스피드라인·발소리·바람·심박 사운드를 트리거한다.

## 3. 중계 하이라이트 리플레이

- 리플레이 원본은 거대한 프레임 덤프가 아니라 **`ReplayTape`(시드 + `InputFrame[]`)**를 `sim`에 결정론 재생해 얻는다.
- 카메라 컷 편성기는 `DomainEvent` 타임라인(추월, 존 발동, 슬링샷, 지름길 진입, 탈진, 피니시)을 점수화해 핵심 순간에 중계 앵글 컷을 자동 배치한다.
- 연출 변경으로 `sim` 상태를 오염시키지 않도록 리플레이 재생도 읽기 전용 스냅샷만 투영한다.

## 4. 명령형 셸 성능 불변식

- **읽기 전용 투영:** `view/`에서 `SimState`를 변이하거나 게임 규칙을 재계산하지 않는다.
- **무할당 핫패스:** 초당 120~144회 보간 루프는 스냅샷 더블 버퍼링, 사전 할당 스크래치 벡터, 오브젝트 풀링(`vfx-pool.ts`)을 사용해 프레임당 임시 객체 할당을 제거한다.
- **렌더러 호환:** Three.js `WebGPURenderer`를 기본으로 하되 WebGL 폴백 경로를 깨뜨리지 않는다.
