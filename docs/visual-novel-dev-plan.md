# 비주얼노벨 일정/리스크 관리 게임 설계 문서 v2

## 요약
- 목표는 주차가 반복되는 비주얼노벨 일정/리스크 관리 게임이다. 월~금은 관계 형성 및 일정 세팅, 토~일은 약속 실행과 충돌 처리, 마지막 스크립트 주차의 일요일 오후 종료 후 엔딩 판정을 수행한다.
- 구현 기준은 `엔진 중립`, `실개발 착수용`, `데이터 저작형`이다. 즉, 시스템 로직은 코드로 고정하고, 범위값이 있는 수치는 이벤트/아이템 데이터에 명시한다.
- 절대 유지사항은 다음 세 가지다: 새 게임 시스템 추가 금지, 제시된 공식/엔딩 조건 변경 금지, 반복 이벤트는 주차별 플래그로 차단.
- 하네스 기준은 `docs/renpy-ui-harness.md`에 분리해 유지하고, 구현 변경 시 설계 문서와 함께 갱신한다.

## 핵심 구조와 인터페이스
- `GameState`: `current_week`, `current_day`, `current_slot`, `money`, `y_suspicion`, `cancel_count`, `flags`, `seen_text_ids`, `autosave_checkpoint`, `active_appointments`
- `CharacterState`: `id(t|y|s)`, `affection`, `trust`, `interacted_today`, `repeat_cancel_count`, `expression_stage`
- `Appointment`: `appointment_id`, `character_id`, `week`, `day`, `slot`, `status(planned|cancelled|fulfilled|no_show)`, `created_by_event`, `cancel_method`, `days_before_cancel`, `lied_flag`
- `EventDefinition`: `event_id`, `character_id?`, `day/slot availability`, `required_flags`, `blocked_flags`, `scriptLabel`, `affection_delta`, `trust_delta`, `money_delta`, `appointment_effect`, `lie_effect`, `next_flags`
- `EndingResolver`: 8개 고정 엔딩만 판정한다. 새로운 엔딩, 보정 엔딩, 히든 분기 추가 금지.
- `SaveData`: 모든 수치와 플래그를 저장하지만 UI에는 `trust`, `y_suspicion`을 직접 노출하지 않는다.

## 시스템 설계
- 시간 구조는 `Mon~Fri: lunch, afterschool`, `Sat~Sun: morning, afternoon`으로 고정한다. `Sun afternoon` 이벤트 종료 직후 마지막 스크립트 주차가 아니면 다음 주 `Mon lunch`로 이동하고, 마지막 스크립트 주차면 엔딩 판정을 실행한다.
- 한 슬롯에는 정확히 1개의 이벤트만 실행한다. 이벤트 유형은 `캐릭터 대화`, `주말 데이트`, `알바`, `강제 난입`, `엔딩 계산`으로만 구성한다.
- 캐릭터 상호작용은 하루 1회 제한이다. 같은 날 같은 캐릭터와 점심에 만났다면 방과 후 같은 캐릭터를 다시 고를 수 없다.
- 대화 메뉴는 스펙대로 `오늘 어땠는지`, `주말 계획`, `약속 취소`, `선물 주기`, `나가기`를 제공한다. 각 대화 이벤트는 1개의 주 선택지와 필요 시 1개의 확인 선택지만 허용해 `1 event + 1~2 choices` 규칙을 맞춘다.
- `Ask weekend plans`는 약속 생성 또는 힌트 제공만 수행한다. 약속 생성 여부는 이벤트 데이터에서 결정한다.
- `Give gift`는 별도 인벤토리 시스템을 만들지 않고, 해당 대화 안에서 구매 후 즉시 선물하는 방식으로 처리한다. 아이템 가격은 `30~50`, 효과는 `affection +10~15`, `trust +5`만 허용한다.
- `Part-time`은 빈 슬롯의 일반 이벤트로 처리한다. 평일은 `money +15`, 주말은 `money +25`를 지급한다.
- 호감도/신뢰도는 `0~100` 캡을 둔다. 표현 단계는 UI 전용으로 `0~29`, `30~59`, `60~79`, `80~100` 4단계 표정 테이블로 매핑한다.
- 반복 금지 규칙은 `seen_w{week}_{characterId}_{day}` 같은 주차별 이벤트 플래그로 관리한다. 같은 주차의 동일 이벤트는 재실행할 수 없고, 다음 주차의 같은 요일 이벤트는 별도 스크립트 주차로 다시 실행할 수 있다.

## Ren'Py식 스크립트 저작 규칙
- 스크립트는 `app/src/lib/game/scripts/{week}/{day}.rpy`에 둔다. 예: `01/mon.rpy`, `02/fri.rpy`
- 라벨은 `{characterId}_{day}` 형식으로 유지한다. 주차는 폴더명으로 구분하므로 라벨에 주차 접두사를 붙이지 않는다.
- 지원 문법은 하네스 문서의 `Ren'Py식 스크립트 하네스`를 따른다. 핵심 범위는 `scene`, `show`, `hide`, `with`, `play/queue/stop`, `pause`, 대사, `return`이다.
- 누락된 주차/요일/라벨은 fallback하지 않고 개발 오류로 처리한다.
- `scene black`은 내장 검은 배경으로 처리한다. 오디오와 이미지 파일이 없는 것은 하네스 정책대로 리소스 누락으로만 보고 기능 실패로 보지 않는다.

## 약속, 거짓말, 충돌, 얀데레 규칙
- 약속은 중복 생성 가능하다. 같은 날짜/같은 슬롯에 여러 약속이 존재할 수 있다.
- 취소 손실은 스펙의 공식을 그대로 사용한다. `final_loss = base_loss × time_mult × method_mult × trust_mult`
- `trust_mult = 1 + ((100 - trust) / 100)`을 그대로 사용한다.
- `time_mult`는 `3일 전 이상 = 0.5`, `2일 = 0.7`, `1일 = 1.0`, `당일 = 1.5`로 적용한다. 스펙상 3일보다 이른 구간이 없으므로 `3일 전 이상`을 `0.5`로 통일한다.
- 취소 유형 기본값은 스펙대로 고정한다. `직접 취소: affection -5 / trust -5 / method_mult 0.8`, `메신저 취소: -10 / -10 / 1.0`, `노쇼: -15 / -20 / 1.5`
- 반복 취소 추가 페널티는 같은 캐릭터 기준으로 누적한다. 기본 가정은 `이전 취소 횟수당 affection base_loss +3, trust base_loss +5`를 추가하는 방식이다. 이는 공식 자체를 바꾸지 않고 `base_loss`에 포함한다.
- `cancel_count`는 약속을 깨뜨린 행동 1회마다 1 증가시킨다. `broken_promises` 임계치는 `3회 초과`가 아니라 `3회 도달 시` 발동으로 고정한다. 이는 스펙의 `3 mistakes: collapse` 원칙에 맞춘다.
- 거짓말은 취소 또는 일정 설명 이벤트에서만 발생시킨다. 거짓말 선택 시 즉시 `trust -5`, `lied_flag`를 설정한다.
- 거짓말 발각은 `같은 날 다른 캐릭터를 만남`, `y 난입으로 현장 노출`, `이벤트 데이터상 발각 플래그 체크` 세 경우로 제한한다. 발각 시 `affection -30`, `trust -30`, 대상이 `y`면 `y_suspicion +25`
- 같은 날 충돌은 “취소 후 다른 캐릭터를 같은 날짜에 만났는가”만 판정한다. 페널티 수치는 데이터 저작값으로 `-10~-20`, `-10~-20`, `y 포함 시 suspicion +20~+30` 범위 안에서만 지정한다.
- `yandere` 트리거는 `y_affection ≥ 60 AND y_trust ≤ 40`이다.
- 기본 추적 확률 가정은 `stalk_chance = clamp(20 + floor((y_affection - 60) * 1.5) - floor((y_trust - 40) * 0.5), 0, 100)`이다.
- 극단 조건 `y_affection ≥ 85 AND y_trust ≤ 20`에서는 일반 공식 대신 `90~100` 범위의 데이터 저작값을 사용하고 기본값은 `95`로 둔다.
- 얀데레 효과는 스펙대로 `forced appearance`, `event interruption`, `y_suspicion +15~30`만 허용한다.

## 엔딩 판정과 우선순위
- 엔딩 조건은 스펙을 절대 수정하지 않는다.
- 판정 우선순위는 `y_caught` → `broken_promises` → `y_possessive` → `t_true` → `s_true` → `y_true` → `two_secret` → `failure`로 고정한다.
- 이유는 플레이어 행동 기반 결과를 우선 반영하기 위해서다. 즉, 높은 의심치나 약속 파기는 호감도 우위보다 먼저 처벌한다.
- 각 엔딩은 조건 충족 시 단일 결과만 반환한다. 복수 엔딩 동시 노출은 금지한다.
- `two_secret`은 정확히 2명 이상 `60+`면 성립 가능하되, 상위 우선순위 실패 엔딩이 없을 때만 반환한다.

## 구현 단계
1. 상태 모델과 턴 진행기부터 만든다. 요일/슬롯 전환, 하루 상호작용 초기화, 수치 캡, 플래그 저장, 자동 저장 트리거를 우선 확정한다.
2. 이벤트 데이터 레이어를 만든다. 캐릭터 대화, 약속 생성, 취소 반응, 선물 반응, 주말 데이트, 알바, 얀데레 난입 이벤트를 모두 `EventDefinition` 기반으로 구동한다.
3. 약속/취소/거짓말/충돌 연산기를 붙인다. 손실 공식, 시간 배수, 신뢰 배수, 반복 취소 누적, same-day conflict, lie discovery를 독립 모듈로 분리한다.
4. 얀데레 전용 판정기를 추가한다. 트리거 체크, 확률 산출, 난입 이벤트 삽입, `y_suspicion` 증가를 주말 실행 흐름에 연결한다.
5. UI 필수 기능을 붙인다. 선택지 직전 오토세이브, 기독문 스킵, 대화 로그, 숨김 스탯 처리, 표정 단계 표시를 구현한다.
6. 엔딩 리졸버와 밸런스 검증을 마무리한다. 마지막 스크립트 주차의 일요일 오후 종료 후 단일 엔딩 판정, 회복 가능/위험/붕괴 구간이 실제로 작동하는지 확인한다.

## 테스트 계획
- 평일 각 슬롯에서 한 캐릭터를 하루 2회 고를 수 없는지 검증한다.
- 동일 이벤트가 플래그 때문에 반복 실행되지 않는지 검증한다.
- `Lunch talk`, `Event`, `Weekend date`, `Gift` 보상이 허용 범위를 넘지 않는지 검증한다.
- 직접 취소/메신저 취소/노쇼 각각에 대해 `3일 전 이상`, `2일`, `1일`, `당일` 손실 계산이 공식대로 나오는지 검증한다.
- 낮은 신뢰일수록 동일 취소가 더 크게 손실되는지 검증한다.
- 같은 캐릭터 반복 취소 시 추가 페널티가 누적되고 `cancel_count`가 증가하는지 검증한다.
- 거짓말 후 발각되지 않은 경우와 발각된 경우를 분리해 페널티가 정확히 적용되는지 검증한다.
- 취소 후 같은 날 다른 캐릭터를 만났을 때 same-day conflict가 반드시 발생하는지 검증한다.
- `y` 트리거 전, 트리거 후, 극단 조건에서 stalk chance와 강제 난입 발생이 달라지는지 검증한다.
- `trust`와 `y_suspicion`이 저장은 되지만 UI에 직접 노출되지 않는지 검증한다.
- 마지막 주차가 아닌 `Sun afternoon` 종료 직후 다음 주 `Mon lunch`로 넘어가는지 검증한다.
- 마지막 스크립트 주차의 `Sun afternoon` 종료 직후 엔딩이 1회만 계산되고, 우선순위가 겹칠 때 지정 순서대로 반환되는지 검증한다.
- `.rpy`에서 `scene black with fade`, `show ... with dissolve`, `hide`, `play music`, `stop music fadeout`, `play sound`, `pause 1.0`이 파싱되고 진행을 막지 않는지 검증한다.
- 누락된 주차/요일/라벨은 명시 오류로 드러나고, 리소스 누락은 테스트 실패로 보지 않는지 검증한다.

## 가정과 기본값
- 범위 수치는 랜덤이 아니라 데이터 저작값으로 채운다. 따라서 QA는 난수 검증이 아니라 데이터 범위 준수 검증 중심으로 설계한다.
- 선물 구매는 별도 상점 시스템 없이 `Give gift` 행동 안에서 즉시 구매/적용한다.
- `3일 전`보다 더 이른 취소는 모두 `0.5` 배수로 묶는다.
- `broken_promises` 임계치는 `cancel_count >= 3`으로 둔다.
- 하네스 문서는 `docs/renpy-ui-harness.md`를 기준으로 유지하며, 주차 스크립트/연출 문법 변경 시 함께 갱신한다.
