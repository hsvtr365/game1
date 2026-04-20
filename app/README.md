# VN Schedule Game App

비주얼노벨 일정/리스크 관리 게임의 프런트엔드 프로토타입이다.  
현재는 설계 문서를 기준으로 다음 범위까지 구현되어 있다.

- 1주 루프 진행
- 평일 관계/일정 세팅
- 주말 약속 실행
- 약속 중복, 취소, 노쇼, 거짓말, same-day conflict 처리
- Y 전용 얀데레 난입 판정
- 엔딩 우선순위 계산
- SQLite 기반 오토세이브
- 대화 로그, 기독문 스킵 토글, 개발용 디버그 패널

## 기술 스택

- SvelteKit 2
- Svelte 5
- Vite 8
- Capacitor 8
- `@capacitor-community/sqlite` 8
- `jeep-sqlite` + `sql.js`
- SQLite 저장소 사용

## 실행 환경

- Node `22.22.2` 이상
- `.nvmrc` 포함

권장:

```bash
nvm use
```

## 설치와 실행

```bash
npm install
npm run dev
```

브라우저에서 개발 서버를 열면 현재 게임 프로토타입 화면이 바로 뜬다.

## 주요 스크립트

```bash
npm run dev
```

- 개발 서버 실행
- 실행 전에 `sql-wasm.wasm`을 `static/assets`로 복사

```bash
npm run check
```

- Svelte 타입체크

```bash
npm run build
```

- 프로덕션 빌드
- Capacitor에서 읽을 `build/` 산출물 생성

```bash
npm run cap:sync
```

- 웹 빌드 후 Capacitor 플랫폼 자산 동기화

## 현재 구현 상태

### 게임 루프

- 월~금: `점심`, `방과 후`
- 토~일: `오전`, `오후`
- 일요일 오후 종료 후 엔딩 계산

### 현재 화면에서 가능한 것

- 캐릭터 만나기
- `오늘 어땠는지 묻기`
- `주말 계획 묻기`
- `약속 취소`
- `선물 주기`
- `나가기`
- 주말 데이트 실행
- 알바 선택
- 결과 확인 후 다음 슬롯 진행

### 저장

- 선택 화면에 들어가기 직전 오토세이브
- 저장 위치는 SQLite `game_saves` 테이블의 `autosave` 슬롯

## 디버그 방법

### 1. 가장 빠른 확인 방법

개발 서버에서 화면 하단의 `개발용 디버그 패널`을 본다.

여기서 바로 확인 가능:

- 현재 day / slot
- 캐릭터별 affection / trust
- `y_suspicion`
- `cancel_count`
- 플래그 목록
- 약속 상태 배열
- 엔딩 상태

주의:

- 일반 UI에서는 `trust`, `y_suspicion`을 숨긴다.
- 디버그 패널은 개발 모드에서만 보이게 되어 있다.

### 2. 브라우저 DevTools로 SQLite 확인

웹에서는 `jeep-sqlite`가 IndexedDB 위에 저장된다.

확인 순서:

1. 브라우저 DevTools 열기
2. `Application` 탭 이동
3. `IndexedDB` 확인
4. `jeepSqliteStore` 확인
5. 저장된 DB와 테이블 데이터 확인

주요 확인 대상:

- `bootstrap_meta`
- `game_saves`

### 3. 오토세이브 동작 확인

다음 시점마다 자동 저장된다.

- 슬롯 선택 화면 진입 시
- 대화 선택 화면 진입 시
- 취소 방법 선택 화면 진입 시
- 엔딩 화면 도달 시

확인 방법:

- 화면 상단 `오토세이브` 문구 확인
- `game_saves` 테이블의 `updated_at` 변경 확인

### 4. 콘솔 에러 확인

다음 상황은 브라우저 콘솔을 같이 보는 것이 좋다.

- SQLite 초기화 실패
- wasm 파일 로드 실패
- `jeep-sqlite` 커스텀 엘리먼트 초기화 실패
- Capacitor 플러그인 초기화 실패

개발 서버 실행 후 브라우저 콘솔에서 확인할 것:

- 초기 로드 오류
- `sql-wasm.wasm` 로딩 관련 404
- IndexedDB 접근 오류

### 5. 오토세이브 초기화

게임을 완전히 초기화하고 싶으면 UI의 `새로 시작` 버튼을 쓰면 된다.

이 버튼은:

- 현재 오토세이브 삭제
- 메모리 상태 초기화
- 새 초기 상태를 다시 저장

### 6. Capacitor 디버그

아직 플랫폼은 추가하지 않았다. 준비되면 다음 순서로 진행한다.

```bash
npx cap add android
npm run cap:sync
npx cap open android
```

```bash
npx cap add ios
npm run cap:sync
npx cap open ios
```

플랫폼 디버그 시 볼 것:

- WebView 콘솔 로그
- SQLite 플러그인 초기화 여부
- 파일 시스템/DB 접근 에러

## 구조

핵심 파일:

- `src/lib/game/types.ts`
- `src/lib/game/data.ts`
- `src/lib/game/engine.ts`
- `src/lib/db/sqlite.ts`
- `src/routes/+page.svelte`

의도:

- `types.ts`: 게임 상태와 데이터 타입 정의
- `data.ts`: 캐릭터, 이벤트, 엔딩 고정 데이터
- `engine.ts`: 턴 진행, 약속 처리, 얀데레 판정, 엔딩 판정
- `sqlite.ts`: SQLite 초기화와 오토세이브 입출력
- `+page.svelte`: 플레이 UI와 상태 연결

## 다음 작업 후보

- 스크립트/연출 데이터 분리
- 표정/CG/배경 에셋 슬롯 정의
- 수동 저장 슬롯 추가
- 테스트 하네스 작성
- 실제 게임 데이터와 밸런스 조정
