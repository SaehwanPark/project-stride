---
name: vertical-slice-workflow
description: Execute the project-stride vertical slice Git/PR workflow, handle GitHub issues, sync project docs and CHANGELOG.md versions, and merge to main.
---

# Vertical Slice Workflow

하나의 완료 가능한 수직 슬라이스(또는 GitHub 이슈)를 일관된 PR·문서·버전 규율로 완결한다.

## 0. 범위와 증거

[로드맵](../../../docs/03-roadmap-qa-strategy.md)에서 S 번호·직접 선행·단계 승인을 확인하고 이슈에 적힌 플레이 결과를 한 PR의 기준으로 삼는다. 기존 이슈의 상태를 확인해 중복 등록을 피한다. 백로그 등록만 한 경우 구현 완료로 닫지 않는다. 사용자가 직접 main 푸시를 명시하면 브랜치·PR 절차를 생략하고 비강제 푸시 후 원격 SHA와 워크트리를 확인한다.

화면·소리 변경은 [검수표](../../../docs/06-review-guide.md)로 해당 V·A의 성공과 반례를 남긴다. 미검증 항목을 통과로 기록하지 않는다. 단계 승인과 한 이슈의 완료를 구분한다.

## 1. 표준 수직 슬라이스 순서

1. **브랜치 확인/생성:** `git status --short --branch`로 작업 트리와 기준(`main`)을 확인하고, 기존 작업이 있으면 이어받고 없으면 `main`에서 임시 브랜치를 만든다. 무관한 변경은 보존한다.
2. **WIP(Draft) PR 조기 생성:** 첫 커밋을 푸시한 직후 `gh pr create --draft`로 PR을 연다. 본문에 슬라이스 범위를 **What / How / Why**로 기술하고, 체크리스트가 있으면 포함한다.
3. **점진적 푸시 및 코멘트:** 의미 있는 진척마다 원격 브랜치에 푸시한다. 설계 트레이드오프, 검증 결과, 블로커는 PR 스레드 코멘트로 남긴다.
4. **적절한 검증 게이트:**
   - 코드·런타임 행동 변화가 있으면 AGENTS.md의 네 명령과 변경 계층에 맞는 추가 검증을 실행한다([testing-strategy.md](../../../docs/engineering/testing-strategy.md)).
   - **코드·런타임 변화가 없으면 테스트·CI를 실행하지 않고** 생략 사유를 PR에 명시한다.
5. **문서·체크리스트 정합성 갱신:** 구현과 어긋나는 프로젝트 문서(`docs/`, `AGENTS.md`, 관련 스킬)와 PR 체크리스트를 갱신한다.
6. **`CHANGELOG.md` 갱신:** 아래 버전 규칙(`a.b.c`)에 따라 [CHANGELOG.md](../../../CHANGELOG.md)를 기록한다.
7. **병합 및 정리:** Draft를 해제하고 `main`에 병합한 뒤, 임시 브랜치(원격·로컬)를 삭제하고 로컬 `main`을 최신화한다.

## 2. GitHub 이슈 처리 규칙

1. 이슈를 하나 이상의 수직 슬라이스로 매핑하고 위 1번 표준 워크플로를 그대로 적용한다.
2. 병합·검증이 끝나면 **이슈에 처리 요약(무엇을 바꿨는지, PR 링크, 검증 결과)을 답글로 남긴 뒤 이슈를 닫는다.**

## 3. `CHANGELOG.md` 버전 규칙 (`a.b.c`)

| 변경 성격 | 버전 변화 |
| --- | --- |
| 코드베이스·런타임 수정 없음(문서·설정·하네스) | 변화 없음 |
| 수직 슬라이스 1건 완료 | `c++` |
| 엔드유저 관점의 의미 있는 행동·경험 변화 | `b++`, `c=0` |
| 메이저 릴리즈 변경 | `a++`, `b=0`, `c=0` |

## 4. 완료 전 체크

- PR 본문의 What / How / Why 및 체크리스트가 최종 diff와 일치하는가?
- 관련 문서와 `CHANGELOG.md`가 누락 없이 갱신되었는가?
- 병합 후 임시 브랜치가 삭제되고 `git status`가 깨끗한가?
