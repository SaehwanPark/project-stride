# Project STRIDE — Agent Guide

웹 브라우저 기반 초고속 달리기 아케이드 레이싱 게임(PC 키보드+마우스, 싱글플레이 캠페인 & 고스트 타임어택).

[로드맵](docs/03-roadmap-qa-strategy.md)에서 해당 S 번호와 선행 이슈를 확인한다. 목표는 직접 만든 추월을 다시 보고 싶은 경험이다. 현재 구현과 목표를 구분하고 시청각 변경은 최종 출력으로 평가한다. 제작 중 승인은 [AI 검수](docs/06-review-guide.md#제작-중-ai-검수)로 진행하며, 사람 검수는 제작 완료 후 비동기로 분리한다.

## S25 이후 최우선 지침

- **검증 최우선 원칙** — PC Chrome의 1280×720 뷰포트, DPR 1, WebGL2, 게임 기본 그래픽·효과와 기본 스테레오 믹스를 유일한 기준으로 쓴다. 이 환경에서 정상 속도의 화면과 소리 품질을 먼저 잡는다. 이 지침은 기존 검수표·스킬·단계 승인 조건보다 우선한다.
- **Pass Gate** — 표준 환경에서의 최소 기능과 시각·음향 품질만으로 판정한다. 실행 불가·멈춤·입력 유실처럼 실제 정상 동작을 막는 문제는 해결한다. 메모리·힙, FPS, 프레임 시간(p95·p99), 드로콜 등 성능 수치를 통과·보류·롤백 근거로 쓰지 않는다. 이 수치 때문에 개선을 멈추거나 품질을 낮추지 않는다.
- 코드 변경분을 모아 아래 기본 검증을 한 번 적용하고, 추가로는 변경에 직접 필요한 최소 계약·스모크 및 시청각 확인만 한다. 통과한 조건은 기존 증거를 재사용하고 확인이 끝나면 멈춘다. 해상도·품질·하드웨어·렌더러·주사율을 바꾼 비교, 같은 검증의 대량 반복, 성능 측정·최적화 실험은 하지 않는다. 실제 문제가 발견되면 해당 구간만 재현해 수정하고 성능 최적화는 별도 과제로 둔다.
- **S58–S69 신규 01 리빌드 우선** — 기존 01 모델과 S52–S57 접근은 사용자에게 기각됐다. [전문가 의견·원화 기준과 단계](docs/review/isol-from-scratch.md), [사용자 원문 및 시트 제작](docs/review/isol-reference-sheets.md)을 먼저 읽는다. 기존 01 메시/기하 생성 베이스/표정·모션 키를 재사용하지 않고, 원본 → 일관된 마스터 및 상세 시트 → 한 파츠씩 Blender 제작·시각 검수 → 정적 전신 합격 → 리깅·모션 → 정상 게임 인수 순으로 진행한다. 미달·미확인은 해당 파츠/시트 재작업 사유이며 다음 단계에 진입하지 않는다. PR의 자기평가·같은 원형의 상대 비교·테스트 통과는 미학적 합격이 아니다. 02–08은 동결하고 01의 원화 기준점 합격 전 추가 7인 확대 금지. 사람 선호·전문가 확인은 별도 미판정. 원본과 그 파생 도판은 비공개로 유지한다.
- **제작 중 사람에게 입력·결정·검수·자료를 요청하거나 기다리지 않는다.** AI가 근거와 대안을 검토해 가장 합리적인 결정을 기록하고 진행한다. 자료가 부족하면 직접 제작하거나 적법한 대체 자료로 계속한다. 단, 새 01의 정본 원화와 시트는 임의 대체하거나 미확인 승인하지 않는다; 실제 참조/생성 기능이 막힌 경우에만 구체적인 블로커로 보고한다. 사람 검수는 제품 완성 후 비동기로만 분리한다.
- **S58–S69에서는 원화 기준의 단계별 절대 검수가 우선한다.** 그 밖의 설계·구현 단계 및 새 파츠의 가설을 비교할 때 [독립 두 안과 시각 판정](docs/06-review-guide.md#독립-두-안과-시각-판정)을 적용한다. 서로 다른 가정에서 독립 생성하고 동일 기준으로 가림 비교한다. 둘 다 미달이면 두 안 모두 다시 만든다. 사람에게 선택을 넘기지 않는다. 시트/Blender 파츠의 합격 기준은 런타임 이전에 적용하고 S69에서만 전체 게임 인수한다.

## 검증 명령 (Verification Commands)

- 타입 검사: `pnpm typecheck`
- 린트(계층 단절 포함): `pnpm lint`
- Tier 1 Headless 테스트: `pnpm test`
- 프로덕션 빌드: `pnpm build`
- 개발 서버: `pnpm dev` (`?testMode=1`로 결정론 수동 스텝 모드 진입)

## 정본 문서 (Canonical Docs)

- 기획·게임 루프·조작·튜닝: [01-game-design-proposal.md](docs/01-game-design-proposal.md)
- 아키텍처·도메인 ADT·에셋 파이프라인: [02-tech-architecture-domain.md](docs/02-tech-architecture-domain.md)
- 로드맵·3계층 QA 전략: [03-roadmap-qa-strategy.md](docs/03-roadmap-qa-strategy.md)
- 01 원화 기반 파츠별 리빌드: [isol-from-scratch.md](docs/review/isol-from-scratch.md) · [isol-reference-sheets.md](docs/review/isol-reference-sheets.md)
- 비주얼·인체·모션·시각 검수 기준: [04-visual-animation-spec.md](docs/04-visual-animation-spec.md)
- 소리·보이스·음악·공간 믹스 [05-audio-spec.md](docs/05-audio-spec.md)
- 감사 기준선·실시간 검수 양식 [06-review-guide.md](docs/06-review-guide.md)
- 코딩 표준·언어별 가드레일: [coding-standards.md](docs/engineering/coding-standards.md)
- 테스트 전략·리팩토링 기준: [testing-strategy.md](docs/engineering/testing-strategy.md)
- 변경 이력·버전 규칙(`a.b.c`): [CHANGELOG.md](CHANGELOG.md)

## 핵심 불변식 (Non-Negotiable)

- **계층 단절:** `src/shared/`·`src/sim/`에서 `three` 및 브라우저 DOM API import 금지. (`src/view/`·`src/ui/`는 읽기 전용 스냅샷·이벤트만 소비.)
- **함수형 코어:** 상태 전이는 순수 함수(`StepWorld`)와 불변 데이터로 작성. `Math.random()` 금지(시드 PRNG 사용), 도메인 검증은 `throw` 대신 `Result`.
- **타입 안전:** Branded Types·직교 ADT·완전성 검사로 불가능한 상태를 타입으로 차단.
- **코드 규율:** 2스페이스 들여쓰기([.editorconfig](.editorconfig)), 작은 함수·파일, 린터·포맷터 적극 사용, 언어별 최적 패키지 매니저 사용(Python은 `uv`). 상세는 [coding-standards.md](docs/engineering/coding-standards.md).
- **테스트 게이트:** 계약 기반 유닛테스트만 유지하고 과도한 테스트 금지. **코드베이스/런타임 행동 변화가 없으면 테스트·CI를 실행하지 않는다.** 상세는 [testing-strategy.md](docs/engineering/testing-strategy.md).
- **UI 원칙:** 엔드유저 인지부하 최소화, 단정하고 유용한 UI, 동종 성공작 패턴 벤치마킹.
- **버전·문서:** 수직 슬라이스 완료 시 관련 문서와 [CHANGELOG.md](CHANGELOG.md)를 갱신하고, WIP PR부터 `main` 병합·브랜치 삭제까지 표준 워크플로를 따른다.
- **임시 산출물 정리:** 작업별로 임시 경로를 구분한다. 각 단계가 끝날 때 이번 작업에서 생성한 임시 파일·로그·빌드 및 테스트 산출물 중 다시 쓸 필요가 없다고 확인한 항목만 명시적으로 정리한다. 삭제 전 생성 주체와 활성 프로세스의 사용 여부를 확인한다. `/private/tmp` 등 공용 경로를 일괄 삭제하지 않는다. 다른 세션의 파일, 사용 중인 파일, 사용자 데이터, 보존할 검수 증거·빌드 산출물·캐시와 용도가 불분명한 항목은 남긴다.
- **검수 미디어 용량:** [검수 산출물 용량 관리](docs/06-review-guide.md#검수-산출물-용량-관리)를 따른다. 큰 중간 영상/프레임은 Git에 누적하지 않고, 판정에 필요한 대표 자료와 재현 기록만 보존한다.

## 작업별 스킬 라우팅

| 작업 유형 | 활성화할 스킬 |
| --- | --- |
| 수직 슬라이스 구현, PR/이슈 처리, `CHANGELOG` 갱신, `main` 병합 | [vertical-slice-workflow](.agents/skills/vertical-slice-workflow/SKILL.md) |
| `src/shared/`·`src/sim/` 도메인 모델, ADT, 물리, 튜닝, AI, `DomainEvent` | [stride-domain-modeling](.agents/skills/stride-domain-modeling/SKILL.md) |
| 테스트 작성·리팩토링, Headless 시뮬레이션, 밸런스·결정론, Playwright QA | [stride-headless-qa](.agents/skills/stride-headless-qa/SKILL.md) |
| Blender 모델링·리깅·키프레임·전용 선수·신발·모션·음원 인수, `VRoid`/`Mixamo`, `Bndrwe/bob` 프롭 빌드, 스플라인 코스 JSON | [stride-asset-pipeline](.agents/skills/stride-asset-pipeline/SKILL.md) |
| `src/ui/` 개러지·HUD·결과창·에디터 UX 및 화면 설계 | [stride-ui-design](.agents/skills/stride-ui-design/SKILL.md) |
| `src/view/` 카메라·모션·바람 물리·VFX·중계 하이라이트 리플레이 | [stride-replay-camera](.agents/skills/stride-replay-camera/SKILL.md) |
| 오디오 이벤트·발소리·풍압·근접 주자·보이스·음악·중계 믹스 | [stride-audio](.agents/skills/stride-audio/SKILL.md) |

## 주의 사항

- 코드 변경 후에는 `pnpm typecheck && pnpm lint && pnpm test && pnpm build`를 통해 계층 단절·타입·계약·번들 정합성을 확인한다.
- **코드베이스/런타임 행동 변화가 없으면 테스트·CI를 실행하지 않는다.**
