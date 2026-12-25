---
name: stride-asset-pipeline
description: Build or validate hybrid 3D assets (VRoid/Mixamo VRM and motion clips, Bndrwe/bob .pipe props with UV and bbox JSON) and technical stage CatmullRomCurve3 spline JSONs.
---

# Stride Asset Pipeline

블렌더 의존도를 최소화한 3분할 하이브리드 에셋 파이프라인을 일관되게 운영·검증한다. 도구 역할과 리스크 대응은 [02-tech-architecture-domain.md](../../../docs/02-tech-architecture-domain.md)와 [03-roadmap-qa-strategy.md](../../../docs/03-roadmap-qa-strategy.md)를 따른다.

## 1. 3분할 소유권

| 영역 | 담당 도구 | 산출물 / 위치 |
| --- | --- | --- |
| 캐릭터 & 모션 | `VRoid Studio` + `Mixamo` | VRM 모델 + 리타게팅 달리기·전력 질주·턴 클립 (`public/assets/`) |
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
