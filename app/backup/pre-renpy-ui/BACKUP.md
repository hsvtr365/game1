# pre-renpy-ui 백업 메모

## 목적
- Ren'Py형 UI 전환 전에 현재 플레이어블 프로토타입의 로직과 화면 기준선을 보존한다.
- 이후 UI 재구성 과정에서 로직 회귀가 발생하면 이 백업본을 비교 기준으로 사용한다.

## 포함 파일
- `src/lib/game/types.ts`
- `src/lib/game/data.ts`
- `src/lib/game/engine.ts`
- `src/lib/db/sqlite.ts`
- `src/routes/+page.svelte`

## 백업 시점 기준 동작 범위
- 1주 루프 진행
- 평일/주말 슬롯 진행
- 약속 생성, 취소, 노쇼
- 거짓말, same-day conflict, yandere 난입 판정
- 엔딩 계산
- SQLite 오토세이브
- 대시보드형 프로토타입 UI

## 작업 원칙
1. UI 전환 초기 단계에서는 `engine.ts`, `types.ts`, `data.ts`, `sqlite.ts`를 재사용한다.
2. 첫 단계 목표는 로직 변경이 아니라 화면 교체다.
3. 신규 시스템 추가는 UI 레이어 분리 이후에만 검토한다.
