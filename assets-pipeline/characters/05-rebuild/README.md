# 05 쿠로사키 카이

[S34 Y 원화](../05/turnaround.png)와 [작업 도면](../../../docs/review/S130.md)에서 새로 만든 Blender 5.3.1 원본. 각 독립 파일은 같은 좌표에 들어간다. 원화 x=263이 정중면, y=1002가 접지선이다. 측면 x=565에서 앞쪽으로 갈수록 깊이 값이 커진다. 1눈금은 1.856 mm다. 카이 자신의 왼쪽이 +X, 앞은 −Y, 위는 +Z다.

이 디렉터리에서 `blender -b --factory-startup --python-exit-code 1 -P SCRIPT.py -- EMPTY_FOLDER STAGE ...`로 빈 폴더에 만든다. 출력 폴더는 먼저 만든다. 단계별 sha256 파일은 보존본 기준이다. Blender의 파일 내부 ID는 새 저장에서 달라질 수 있다.

## S131 얼굴

`portrait.py -- EMPTY_FOLDER head calm parts`로 [head.blend](head.blend)와 [낱개 파일](head)을 만든다. 차례로 contour / ears / ivory / gold / wing / edge / arch / bridge / pen / teeth에서 멈출 수 있다. `head grin`은 이를 드러낸 웃음, `faces`는 열두 표정이다. 낱개 메시와 색 속성이 기준이며 이 단계에는 리그가 없다. [SHA-256](s131.sha256) · [판정](../../../docs/review/S131.md)

## S132 곱슬머리

`curl_study.py -- EMPTY_FOLDER curls large grin parts`로 [curls.blend](curls.blend)와 [낱개 파일](curls)을 만든다. cap / fray / combed / right / left / gold / heart / fore / crest / hooks / curls에서 멈출 수 있다. 장면에는 머리카락과 밴드를 저장하고, 도판에만 얼굴을 추가한다. `curl`은 양쪽 관자, `plume`은 높은 묶음의 영역이다. [SHA-256](s132.sha256) · [판정](../../../docs/review/S132.md)

## S133 체형

`build.py -- EMPTY_FOLDER athlete full parts`가 [athlete.blend](athlete.blend)와 [낱개 파일](athlete)을 쓴다. 목 neck, 팔 right / left, 손 palm / thumb / index / middle / ring / little / crease / mirror, 가봉 vest / shorts, 다리 lower / athlete 순이다. `crease hand study`와 `mirror hand study`는 양손을 따로 본다. 05AM과 05AN은 가봉용으로만 쓴다. [SHA-256](s133.sha256) · [판정](../../../docs/review/S133.md)

## S134 경기복

`uniform.py -- EMPTY_FOLDER kit full parts`가 [kit.blend](kit.blend)와 [낱개 파일](kit)을 쓴다. tank / neck / binding / shoulder / flank / blue / pearl / under / over / chest / back / hem까지는 block을 붙여 가봉 반바지와 함께 본다. belt / rshort / lshort / seam은 short, rwrap / lwrap은 wrist, rsock / lsock은 ankle을 붙인다. 05AX는 안쪽, 05AY는 겉의 사선 끈이다. [SHA-256](s134.sha256) · [판정](../../../docs/review/S134.md)

## S135 트레일화

`shoe.py -- EMPTY_FOLDER trail pair parts`로 [trail.blend](trail.blend)와 [낱개 파일](trail)을 만든다. base / split / claws / siping / mesh / lip / heel / cap / quarter / tongue / lace / bow 순서로 오른발을 본 뒤 왼발을 조립한다. 바닥을 보려면 `siping under`를 쓴다. `rubber` 표시가 있는 돌기의 `soleIndex`가 각 `contact`의 실제 정점이다. [SHA-256](s135.sha256) · [판정](../../../docs/review/S135.md)

## S136 전신

`assemble.py -- EMPTY_FOLDER kai`로 [kai.blend](kai.blend)를 만든다. 어깨와 손의 회색 가봉용 의상 AM·AN은 제외한다. grin / drive는 상의 목선과 얼굴 도판이고 back은 머리카락을 숨긴 진단용이다. 조립본의 기준 표정은 calm이다. [SHA-256](s136.sha256) · [판정](../../../docs/review/S136.md)

## S137 추입

Blender 5.3.1에서 `practice.py -- ROOT/02 skin` → `ROOT/03 express 02` → `ROOT/12 take 03`을 각각 빈 하위 폴더에서 실행한다. [runner.blend](runner.blend)의 Action Editor에서 0–100을 쓰고, 각 길이는 Action의 `seconds`에 있다. `ROOT/13 draw 12`와 `ROOT/14 attack 12`, `ROOT/15 line 12`는 저장본 렌더다. `ROOT/16 cross 12`는 세 자세의 겹침을 조사한다. [SHA-256](s137.sha256) · [판정](../../../docs/review/S137.md)

## S138 · 05 경기 전달

[전달 목록](s138.sha256) · [경기 판정](../../../docs/review/S138.md) · [표현과 판본](../../../src/view/kai)

빈 경로에서 S137의 해시, 안면 마스크, 컬과 주름의 명암층, 800개 메시와 110개 관절, 양쪽 신발의 접지점 12개를 확인한다. 익스포터는 17개 표면, 표정 16종, 골격 동작 12개와 Acting을 기록한다.

```sh
mkdir -p .stride-05.local/delivery
blender -b --factory-startup --python-exit-code 1 -P assets-pipeline/characters/05-rebuild/delivery.py -- .stride-05.local/delivery/05.glb
```

`05.glb?kai=05.138.1`의 내부 태그와 신발, 표면, 관절과 동작을 대조한다. 주행 중에는 같은 경로에서 앞 주자와의 거리가 줄어들거나 후반으로 진입하면 뒤로 뻗는 팔이 커진다. 나란히 있을 때는 상대 쪽 팔을 접는다. 감속은 통과 이후의 시간과 실제 속도, 머리카락 끝은 노출된 바람과 몸의 위상을 따른다.
