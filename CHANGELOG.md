# Changelog

모든 의미 있는 코드베이스 및 런타임 변경 이력을 기록한다.

## 버전 규칙 (`a.b.c`)

- **변화 없음:** 코드베이스·런타임 수정이 없는 변경(문서, 에이전트 설정, 가이드라인 등)은 버전을 올리지 않는다.
- **Patch (`c++`):** 수직 슬라이스 1건 구현 완료 시.
- **Minor (`b++`, `c=0`):** 엔드유저 입장에서 의미 있는 행동 변화나 경험 변화가 드러날 때.
- **Major (`a++`, `b=0`, `c=0`):** 메이저 릴리즈 변경 시.

현재 런타임 기준 버전: `0.0.0` (코드 스캐폴딩 전)

## [Unreleased]

### Documentation & Harness
- `Bndrwe/bob`의 macOS Apple Silicon 네이티브(Metal) 지원 반영: 아키텍처·로드맵 문서 및 `stride-asset-pipeline` 스킬의 실행 환경 설명을 네이티브 우선(WSL/Docker 폴백)으로 갱신 (코드베이스/런타임 변경 없음 → 버전 변화 없음).
- 기획·아키텍처·로드맵 문서 기반 `AGENTS.md`, `docs/engineering/` 표준 문서, 6개 도메인 특화 에이전트 스킬(`.agents/skills/`), `.editorconfig`, `CHANGELOG.md` 추가 (코드베이스/런타임 변경 없음 → 버전 변화 없음).
