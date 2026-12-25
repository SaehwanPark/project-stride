---
name: stride-asset-pipeline
description: Build or validate hybrid 3D assets (original VRM runners, shoes, motion clips, licensed sounds, Bndrwe/bob .pipe props with UV and bbox JSON) and technical stage CatmullRomCurve3 spline JSONs.
---

# Stride Asset Pipeline

블렌더 의존도를 최소화한 3분할 하이브리드 에셋 파이프라인을 일관되게 운영·검증한다. 도구 역할과 리스크 대응은 [02-tech-architecture-domain.md](../../../docs/02-tech-architecture-domain.md)와 [03-roadmap-qa-strategy.md](../../../docs/03-roadmap-qa-strategy.md)를 따른다.

## 1. 제작물 인수

[화면 V2~V5](../../../docs/04-visual-animation-spec.md)와 [소리 A3~A6](../../../docs/05-audio-spec.md)에 맞춰 원본·저작자·허용 범위·변환 설정·출력 경로를 기록한다. 임시 자산을 승인본과 구분한다.

- 선수는 후방 3/4 실루엣부터 본다. 얼굴 채널·머리카락 충돌·장비 슬롯·신발별 밑창 표본을 확인한다. 주법 전환과 중계에서도 같은 선수와 신발을 유지한다.
- 전신 클립에 좌우 접지·이탈 위상과 루트 처리 방식을 남긴다. 실제 스키닝 후 V3으로 검수한다.
- 프롭은 배치 후 항공·측면에서 바닥 지지, 석축, 도로 끝, 두 지름길을 확인한다.
- 음원은 [오디오 스킬](../stride-audio/SKILL.md)과 루프·채널·피크·샘플 변형 및 로딩 실패 처리를 확인한다.


| 영역 | 담당 도구 | 산출물 / 위치 |
| --- | --- | --- |
| 캐릭터 & 모션 | 전용 제작 및 VRoid·Mixamo 호환 | VRM 모델 + 리타게팅 달리기·전력 질주·턴 클립 (`public/assets/`) |
| 정적 코스 구조물·프롭 | `Bndrwe/bob` (네이티브 / WSL·Docker) | `.pipe` 스크립트(`assets-pipeline/`) → Y-up GLB + UV 변환 + `bbox` JSON (`public/assets/`) |
| 테크니컬 코스 레이아웃 | 브라우저 스플라인 에디터 | `CatmullRomCurve3` 트랙 JSON (고저차·뱅크각·5종 노면·지름길·프롭 앵커) |

## 2. Python 스크립트 도구 규칙

- `glb_uv.py` 등 파이프라인의 Python 스크립트와 검증 도구는 반드시 **`uv`**로 실행·관리한다(`uv run`, `uv add`). 시스템 `python`/`pip`를 임의로 오염시키지 않는다.
- 코드 포맷(2스페이스 들여쓰기 등)은 [coding-standards.md](../../../docs/engineering/coding-standards.md)와 [.editorconfig](../../../.editorconfig)를 따른다.

## 3. Tier 2 — `Bndrwe/bob` 프롭 검증 게이트

- Bob은 Linux 및 macOS Apple Silicon 네이티브 실행을 지원하며(그 외 환경은 WSL/Docker 폴백), 기본 GLB에 UV가 없을 수 있으므로 빌드 단계에 **`glb_uv.py` UV 변환**을 표준화한다.
- 에셋 추가·수정 시 다음을 확인한다:
  - Y-up 좌표계 및 스케일 단위(`Meters`) 일치
  - 솔리드(watertight) 여부
  - 충돌체 `bbox` 치수와 대상 트랙 폭·클리어런스 정합성
- 에셋이 없으면 `view/`에서 임시 프리미티브를 하드코딩해 영구화하지 말고, 빌드 규격과 플레이스홀더 경계를 명확히 남긴다.

## 4. 테크니컬 스테이지 JSON 설계 체크리스트

스테이지 기획 원칙([01-game-design-proposal.md](../../../docs/01-game-design-proposal.md))을 반영한다.

- **고저차 리듬:** 체력 소모 승부 오르막 + 관성 가속·회복 내리막 배치.
- **복합 노면:** 5종(`asphalt`, `dirt`, `turf`, `shallow_water`, `stairs`)을 섞어 튜닝 전략 유도.
- **리스크-리턴 분기점:** 안전한 정규 코스 vs 좁고 조작·체력을 요구하지만 단축되는 지름길(`branchId`).
- **공간 개방감 전환:** 어두운 숲길 터널 → 탁 트인 해안 절벽 다리 같은 시각 전환 구간 배치.
- **프롭 앵커 정합성:** 게이트·난간·교량·계단 앵커가 스플라인 폭·뱅크각과 어긋나거나 주행 라인을 막지 않도록 확인한다.
