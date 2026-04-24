# Ren'Py형 UI 하네스 문서

## 목적
- Ren'Py형 UI 전환 후 화면 표시, 저장/로드, 캐릭터 리소스 렌더링을 검증하는 기준을 둔다.
- 에셋 미존재는 기존 정책대로 실패로 보지 않되, 파일명 규칙과 레이어 조합 로직은 검증 대상에 포함한다.

## 캐릭터 포트레이트 하네스
### 파일 경로
- 캐릭터 포트레이트 파츠는 브라우저 경로 기준 `/assets/images/{characterAssetId}/...`에서 가져온다.
- `characterAssetId`는 게임 캐릭터 ID와 분리한다. 예: `t`, `y`, `s` 같은 게임 캐릭터 ID는 별도 매핑을 통해 `hajeong-001`, `keon-001`, `sinwoo-001` 같은 에셋 ID로 변환한다.

### 레이어드 파일명 규칙
- 목/몸 베이스: `{characterAssetId}_neck_base.png`
- 옷: `{characterAssetId}_clothes_{outfitName}.png`
- 얼굴/표정: `{characterAssetId}_face_{faceConceptCode}_{moodCode}.png`
- 옷 위로 올라오는 머리카락: `{characterAssetId}_hair_front.png`
- 프로필: `{characterAssetId}_profile.png`
- 레거시 단일 스탠딩 예비 규칙: `{characterAssetId}_{outfitName}_{outfitStateCode}_{moodCode}.png`

### 레이어 순서
- 하트링크 기존 순서를 기준으로 유지한다.
- 현재 활성 렌더 순서: `neck_base` -> `hair_front` -> `clothes` -> `face`
- `hair_base` 뒷머리 레이어는 나중에 필요할 때 활성화할 수 있도록 경로 계약과 코드 주석만 남기고, 현재 렌더링에는 사용하지 않는다.

### 상태 매핑
- P3의 기존 `expression_stage`는 저장/게임 로직에 그대로 둔다.
- 화면 렌더링 직전에 `expression_stage`를 `moodCode`로 변환한다.
- 취소 화면처럼 상황이 명확한 UI 상태는 호감도 단계보다 상황별 표정을 우선할 수 있다.
- 복장과 얼굴 컨셉은 우선 캐릭터별 기본값을 사용하고, 후속 이벤트/선택지에서 표시 전용 상태로 확장한다.

### 수용 기준
1. 기존 `/assets/standing/{characterId}/stage-{n}.png` 단일 스탠딩 경로를 사용하지 않는다.
2. 캐릭터가 포커스될 때 `CharacterSprite`가 `/assets/images/{characterAssetId}` 아래 파츠를 조합한다.
3. 없는 파츠는 오류 토스트나 화면 차단 없이 숨겨진다.
4. `hair_base`는 현재 화면에 그리지 않지만, 향후 활성화 위치를 알 수 있는 주석과 예약 경로를 유지한다.
5. 저장 데이터 스키마와 엔진 규칙은 바꾸지 않는다. 캐릭터 파츠 선택은 UI 파생값으로 처리한다.

## 스모크 테스트 항목
- 새 게임 진입 후 캐릭터 선택지에서 대화 화면으로 들어갈 때 포트레이트가 파츠형으로 표시되는지 확인한다.
- 호감도 단계가 바뀌는 진행 후 `moodCode`가 다른 얼굴 파일명으로 바뀌는지 확인한다.
- 약속 취소 화면에서는 상황별 표정이 우선 적용되는지 확인한다.
- `hair_front` 또는 `hair_base`가 없는 캐릭터도 화면이 깨지지 않는지 확인한다.
- 리소스 404는 문서 정책대로 무시하되, 잘못된 기본 경로로 인해 모든 파츠가 누락되는 경우는 기능 이상으로 본다.

## Ren'Py식 스크립트 하네스
### 파일 위치
- 대사 스크립트는 주차/요일별로 `app/src/lib/game/scripts/{week}/{day}.rpy`에 작성한다.
- 주차 폴더는 2자리 숫자를 사용한다. 예: `01/mon.rpy`, `02/fri.rpy`
- 라벨명은 `{characterId}_{day}` 형식을 사용한다. 예: `t_mon`, `y_fri`
- 주차는 폴더명으로 구분하므로 라벨명에는 `w01` 같은 주차 접두사를 붙이지 않는다.
- TypeScript 데이터는 Vite eager glob로 `.rpy`를 raw 문자열로 읽고, 현재 `current_week`, `current_day`, `scriptLabel` 조합으로 조회한다.
- 누락된 주차/요일/라벨은 fallback하지 않는다. 개발 중 명시 오류로 드러나야 한다.

### 주차 진행 규칙
- `SaveData`는 `current_week`, `current_day`, `current_slot`을 함께 저장한다.
- `Appointment`와 `DialogueLogEntry`도 `week`를 저장해 1주차 토요일 약속이 2주차 토요일과 섞이지 않게 한다.
- 일요일 마지막 슬롯 이후 마지막 스크립트 주차가 아니면 다음 주 월요일 첫 슬롯으로 이동한다.
- 마지막 스크립트 주차의 일요일 마지막 슬롯에서만 엔딩 판정을 실행한다.

### 지원 문법
- `label {labelName}:`
- `scene {backgroundName}`
- `scene {backgroundName} with {transition}`
- `scene black`
- `show {characterId} {outfitName} {moodCode}`
- `show {characterId} {outfitName} {outfitStateCode} {moodCode}`
- `show {characterId} {outfitName} {moodCode} at {position}`
- `show {characterId} {outfitName} {moodCode} with {transition}`
- `hide {characterId}`
- `hide {characterId} with {transition}`
- `with fade`
- `with dissolve`
- `play music "audio/{file}"`
- `play music "audio/{file}" fadeout 1.0 fadein 1.0`
- `queue music "audio/{file}"`
- `stop music`
- `stop music fadeout 1.0`
- `play sound "audio/{file}"`
- `pause`
- `pause 1.0`
- `{characterId} "대사"`
- `"독백"`
- `return`

### 작성 예시
```renpy
label t_mon:
    scene black with fade
    play music "audio/week02_theme.ogg" fadeout 1.0 fadein 1.0
    pause 0.4
    scene back_corridor_01 with dissolve
    show t normal calm at center
    t "오늘은 좀 늦었네."
    show t normal smile with dissolve
    t "기다린 건 아니고."
    hide t with dissolve
    return
```

### 표시 규칙
- `scene back_corridor_01`은 `/assets/back/back_corridor_01.png`로 해석한다.
- `scene black`은 실제 이미지 파일 없이 내장 검은 배경으로 처리한다.
- `show t normal calm`은 `t`의 캐릭터 에셋 매핑을 유지한 채 의상과 표정만 덮어쓴다.
- `show ... at right` 같은 위치 지정은 P3가 지원하는 위치값이면 적용하고, 모르는 값은 기본 위치로 fallback한다.
- `hide t`는 현재 표시 중인 `t` 포트레이트를 숨긴다.
- `play music`, `queue music`, `stop music`, `play sound`는 브라우저 오디오 API로 처리한다.
- 오디오 경로는 `/assets/audio/...` 기준으로 해석한다. 예: `play sound "audio/click.ogg"` -> `/assets/audio/click.ogg`
- 대사 라인이 끝나기 전에는 기존 대화 선택지를 표시하지 않는다.
- 마지막 대사 이후 기존 `오늘 어땠는지`, `주말 계획`, `약속 취소`, `선물`, `나가기` 선택지를 표시한다.
- 리소스 파일이 없는 경우는 문서 정책대로 기능 이상으로 보지 않는다. 단, `.rpy` 문법 오류와 누락 라벨은 실패로 본다.

### 제외 범위
- Ren'Py 전체 런타임 호환은 목표가 아니다.
- `menu`, `jump`, `call`, Python 블록, 조건문, 변수 대입, ATL transform block, custom transition class 정의는 1차 범위에서 지원하지 않는다.
