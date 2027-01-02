---
name: stride-asset-pipeline
description: Create Blender runner models, rigs, skin weights, facial shape keys and hand-keyed running Actions. Build or validate assets (skinned GLB, VRM compatibility, shoes, motion clips, licensed sounds, Bndrwe/bob .pipe props with UV and bbox JSON) and technical stage CatmullRomCurve3 spline JSONs.
---

# Stride Asset Pipeline

**[02–08 전면 기각 · Dot 승인 장부](../../../docs/review/roster-reset.md)** · 01.100.1 원화·모델·모션과 기존 시연본을 보존한다. #193–199는 사용자 판정 실패다. #209·#212는 별도 보류다.

#298 반성회 G0 승인 전 제작 금지 → #299 신규 원화 7인 각각과 8인 로스터 전부 승인 전 시트·Blender 금지 → 한 명씩 #300 시트·각 파츠·정적 전신 → #301 공통 질주와 원속도 비교 → #302 실제 경기 승인 후 해당 선수만 main 병합. 매 단계 Dot의 독립 검수와 대상·단계·산출물 SHA-256을 명시한 승인 원문을 대조한다. 독립 판정 대기 시 다음 단계는 금지한다. 2027-01-02 사용자 연속 개발 재개 지시 범위에서는 해당 단계가 승인된 즉시 다음 순서로 진행하고, 미달이면 원인 파츠를 교정한다. 사용자 중지·별도 사람 판단 요구가 있을 때는 멈춘다. 이 규칙이 아래 자체 검수·선병합·구 제작 순서보다 우선한다.

02 G5에서는 [Kimodo 도구 검증과 전달 계획](../../../docs/03-roadmap-qa-strategy.md#g5-질주-모션과-nvidia-kimodo)을 우선 적용한다. G4 승인과 별도 재개 전에는 설치·추론·리타기팅을 시작하지 않는다. 생성 후에도 Blender에서 발 접지와 키프레임을 수작업으로 교정하고 기존 동작과 01을 포함한 1배속 대조를 남긴다.

[Booca](../../../docs/review/booca-motion-reference.md)는 G5 연속 질주/접지·관절 위상 참고용이다. 기존 참조·자체 리그·1배속 비교·Dot 기준을 대체하지 않으며, 데이터/메시 이식·설치·새 승인 단계는 자동 허용하지 않는다.

**원본과 시트부터 한 명씩** · [S58–S69 완전 신규 리빌드](../../../docs/review/isol-from-scratch.md)·[참조 시트 원문](../../../docs/review/isol-reference-sheets.md). 기존 01 모델/메시/표정/모션은 기각됐고 S52–57은 역사적 실패 기록만 남긴다. 이전 선수 메시·표정·키를 복사하지 않는다. 원본/정본 시트부터 실제로 확보하고 일관성을 확인한다. 한 파츠 단위의 독립 Blender 원본과 렌더, 대조 근거를 남긴다. 조합 시 미감이 무너지면 개별 합격도 철회한다. 정적 전신 S67 합격 전 리깅과 게임 통합을 시작하지 않는다. 노멀·모프·본·GLB 왕복은 이후 실제 전달 검사이지 미감 합격 기준이 아니다. 원본/파생 시트는 비공개로 유지한다.

[독립 두 안과 시각 판정](../../../docs/06-review-guide.md#독립-두-안과-시각-판정)은 필요한 대안 가설에만 쓴다. 원화 절대 기준을 우선하고 상대 우위만으로 승인하지 않는다. 필수 원본/실제 이미지 생성 도구가 없으면 임의 대체 없이 블로커를 보고한다.

선수와 전신 동작은 Blender를 주 제작 도구로 사용한다. Bob은 정적 프롭, 스플라인 에디터는 트랙에 쓴다. 도구 역할과 리스크 대응은 [02-tech-architecture-domain.md](../../../docs/02-tech-architecture-domain.md)와 [03-roadmap-qa-strategy.md](../../../docs/03-roadmap-qa-strategy.md)를 따른다.

v0.63.0의 01은 [전용 Blender 원본과 내보내기](../../../assets-pipeline/characters/01-rebuild/README.md#게임용-01-내보내기), [게임 인수](../../../docs/review/S69.md)를 따른다. `assets-pipeline/characters/build.py`는 검수한 `01-rebuild/field.blend`를 내보낸다. 이전 `01/runner.blend`와 다른 선수들은 건드리지 않는다.

## Blender 제작 순서 (신규 01은 S58–S67을 먼저 충족)

1. [전달 계약](../../../docs/02-tech-architecture-domain.md#13-blender-제작과-게임-전달-계약)에 따라 원본과 게임 출력을 나눈다. Blender 실행 파일을 찾아 직접 제작한다. macOS에서 PATH에 없으면 `/Applications/Blender.app/Contents/MacOS/Blender`를 확인한다. 반복 추출과 회전 렌더에는 Blender 백그라운드 실행과 내장 bpy를 쓴다.
2. 일반 선수는 후방 3/4 원화와 경기 크기 실루엣을 먼저 맞춘다. 신규 01은 마스터·상세 시트에 맞춘 개별 파츠와 정적 전신의 절대 검수를 먼저 끝낸 뒤 실제 동작을 제작한다. 쇄골·골반·무릎의 에지 흐름과 웨이트를 조정하고 스타트·최대 팔치기·린에서 교정 키를 만든다. 홍채·눈꺼풀·입, 모발 체인, 신발 소켓과 접점은 독립 제어한다.
3. Action마다 좌우 접촉에서 다음 접촉까지 전신 포즈를 직접 키잉한다. Graph Editor로 발목 회수·어깨 반발의 가속과 루프 접선을 점검한다. 리타게팅 원본이나 절차 포즈만으로 완료하지 않는다.
4. S68 신규 리깅·동작에서 Blender 변형·키·축·단위·웨이트를 확인한다. S69에서 게임용 내보내기와 해당 구간의 실제 경기 로드·변형·장비·캐시 및 정체성을 최종 검수한다. S58–67에는 GLB/게임 통합 검사를 요구하지 않는다.

## 1. 제작물 인수

[화면 V2~V5](../../../docs/04-visual-animation-spec.md)와 [소리 A3~A6](../../../docs/05-audio-spec.md)에 맞춰 원본·저작자·허용 범위·변환 설정·출력 경로를 기록한다. 임시 자산을 승인본과 구분한다.

- 선수는 후방 3/4 실루엣부터 본다. 얼굴 채널·머리카락 충돌·장비 슬롯·신발별 밑창 표본을 확인한다. 주법 전환과 중계에서도 같은 선수와 신발을 유지한다.
- 전신 클립에 좌우 접지·이탈 위상과 루트 처리 방식을 남긴다. 실제 스키닝 후 V3으로 검수한다.
- 프롭은 배치 후 항공·측면에서 바닥 지지, 석축, 도로 끝, 두 지름길을 확인한다.
- 음원은 [오디오 스킬](../stride-audio/SKILL.md)과 루프·채널·피크·샘플 변형 및 로딩 실패 처리를 확인한다.


| 영역 | 담당 도구 | 산출물 / 위치 |
| --- | --- | --- |
| 캐릭터 & 모션 | Blender 전용 제작, VRoid·Mixamo는 비교·호환용 | 스킨 GLB + 제자리 전신 Action·위상 정보 (`public/assets/`) |
| 정적 코스 구조물·프롭 | `Bndrwe/bob` (네이티브 / WSL·Docker) | `.pipe` 스크립트(`assets-pipeline/`) → Y-up GLB + UV 변환 + `bbox` JSON (`public/assets/`) |
| 테크니컬 코스 레이아웃 | 브라우저 스플라인 에디터 | `CatmullRomCurve3` 트랙 JSON (고저차·뱅크각·5종 노면·지름길·프롭 앵커) |

## 2. Python 스크립트 도구 규칙

- `glb_uv.py` 등 Blender 외부 파이프라인의 Python 스크립트와 검증 도구는 반드시 **`uv`**로 실행·관리한다(`uv run`, `uv add`). 시스템 `python`/`pip`를 임의로 오염시키지 않는다.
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
