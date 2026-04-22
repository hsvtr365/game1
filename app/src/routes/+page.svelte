<script lang="ts">
	import { browser, dev } from '$app/environment';
	import { onMount } from 'svelte';
	import {
		clearAllSaves,
		deleteSaveSlot,
		ensureGameStorage,
		listSaveSlots,
		loadAutosave,
		loadSaveSlot,
		MANUAL_SAVE_SLOTS,
		saveAutosave,
		saveManualSlot,
		type SaveSlotId,
		type SaveSlotSummary
	} from '$lib/db/sqlite';
	import { CHARACTER_PROFILES } from '$lib/game/data';
	import {
		advanceAfterResult,
		createInitialGameState,
		enterDialogue,
		getCancelOptions,
		getCurrentMomentLabel,
		getDebugSnapshot,
		getDialogueChoices,
		getDialogueEvent,
		getExpressionLabel,
		getSlotActions,
		getVisibleAppointments,
		getVisibleCharacterCards,
		goBackToDialogue,
		resolveCancelChoice,
		resolveDialogueChoice,
		resolveSlotAction,
		restartGame,
		toggleSkipSeen
	} from '$lib/game/engine';
	import type { CharacterId, DialogueChoiceId, SaveData, SlotAction } from '$lib/game/types';
	import ConfirmModal from '$lib/ui/vn/ConfirmModal.svelte';
	import CreditsModal from '$lib/ui/vn/CreditsModal.svelte';
	import ChoiceOverlay from '$lib/ui/vn/ChoiceOverlay.svelte';
	import DialogueBox from '$lib/ui/vn/DialogueBox.svelte';
	import EndingScreen from '$lib/ui/vn/EndingScreen.svelte';
	import GalleryHub from '$lib/ui/vn/GalleryHub.svelte';
	import InGameMenu from '$lib/ui/vn/InGameMenu.svelte';
	import ModalFrame from '$lib/ui/vn/ModalFrame.svelte';
	import SaveLoadModal from '$lib/ui/vn/SaveLoadModal.svelte';
	import ScheduleOverlay from '$lib/ui/vn/ScheduleOverlay.svelte';
	import SettingsModal from '$lib/ui/vn/SettingsModal.svelte';
	import ShopHub from '$lib/ui/vn/ShopHub.svelte';
	import StageScreen from '$lib/ui/vn/StageScreen.svelte';
	import TitleScreen from '$lib/ui/vn/TitleScreen.svelte';
	import UtilityHub from '$lib/ui/vn/UtilityHub.svelte';
	import { buildGallerySections, clearGalleryProgress, deriveGalleryUnlocks, loadGalleryProgress, mergeGalleryProgress, saveGalleryProgress } from '$lib/ui/vn/gallery';
	import { DEFAULT_UI_PREFERENCES, getUiMetrics, loadUiPreferences, saveUiPreferences } from '$lib/ui/vn/preferences';
	import type { ChoiceCard, ChoiceGroup, CreditLine, EndingAction, EndingViewModel, ShopCard, UiPreferences } from '$lib/ui/vn/types';

	type AppMode = 'title' | 'play';
	type OverlayView =
		| null
		| 'hub'
		| 'menu'
		| 'save'
		| 'load'
		| 'settings'
		| 'gallery'
		| 'shop'
		| 'credits'
		| 'log'
		| 'schedule'
		| 'confirm-title'
		| 'confirm-reset'
		| 'confirm-exit';

	const APP_VERSION = '0.1.0';

	const SHOP_CARDS: ShopCard[] = [
		{
			id: 'premium',
			title: '프리미엄 해제',
			description: '기본판 제약을 풀기 위한 상위 상품 진입점.',
			unlocks: '후속 정책 정의 필요',
			status: '구매 준비중'
		},
		{
			id: 'illustration-pack',
			title: '일러스트 팩',
			description: '추가 배경, CG, 보너스 아트 팩 진입 구조.',
			unlocks: '갤러리 확장 콘텐츠',
			status: '구매 준비중'
		},
		{
			id: 'sound-pack',
			title: '사운드 / OST 팩',
			description: '추가 음악 및 음성 패키지 진입 구조.',
			unlocks: '음악 카테고리 확장',
			status: '구매 준비중'
		},
		{
			id: 'support',
			title: '후원 / 지원',
			description: '기능 해금이 아닌 선택적 후원 진입 구조.',
			unlocks: '후원 전용 배지 또는 표기',
			status: '구매 준비중'
		},
		{
			id: 'restore',
			title: '복원 안내',
			description: '기존 구매 복원 UX의 진입점.',
			unlocks: '플랫폼 복원 플로우',
			status: '후속 설계 필요'
		}
	];

	const CREDIT_LINES: CreditLine[] = [
		{ label: '앱 버전', value: APP_VERSION },
		{ label: '프레임워크', value: 'SvelteKit + Svelte 5 + Vite' },
		{ label: '모바일 셸', value: 'Capacitor 8' },
		{ label: '저장 계층', value: '@capacitor-community/sqlite + jeep-sqlite' },
		{ label: 'UI 방향', value: 'Ren’Py형 타이틀 / 스테이지 / 대사창 / 오버레이 구조' },
		{ label: '문서 기준', value: 'docs/renpy-menu-map.md, docs/renpy-feature-definition.md' }
	];

	const ENDING_ACTIONS: EndingAction[] = [
		{ id: 'restart', label: '다시 시작' },
		{ id: 'gallery', label: '갤러리' },
		{ id: 'title', label: '타이틀' }
	];

	let appMode: AppMode = 'title';
	let overlayView: OverlayView = null;
	let gameState: SaveData = createInitialGameState();
	let loading = true;
	let busy = false;
	let errorMessage = '';
	let infoMessage = '초기화 중';
	let preferences: UiPreferences = DEFAULT_UI_PREFERENCES;
	let saveSlots: SaveSlotSummary[] = [];
	let galleryProgress = { unlocked: ['music_title'] };
	let condensedResult = false;
	let lastFocusCharacter: CharacterId | null = null;

	function isChoiceScreen(state: SaveData): boolean {
		return ['slot', 'dialogue', 'cancel'].includes(state.screen.kind);
	}

	function setInfo(message: string) {
		infoMessage = message;
	}

	async function syncFullscreenPreference(enabled: boolean) {
		if (typeof document === 'undefined') return;

		try {
			if (enabled) {
				if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
					await document.documentElement.requestFullscreen();
				}
			} else if (document.fullscreenElement) {
				await document.exitFullscreen();
			}
		} catch {
			setInfo('전체화면 전환은 현재 환경에서 즉시 반영되지 않을 수 있다.');
		}
	}

	async function refreshSaveSlots() {
		saveSlots = await listSaveSlots();
	}

	function syncGallery(state: SaveData) {
		const merged = mergeGalleryProgress(galleryProgress, deriveGalleryUnlocks(state));
		galleryProgress = merged;
		saveGalleryProgress(merged);
	}

	async function commitState(nextState: SaveData) {
		gameState = nextState;
		syncGallery(nextState);

		try {
			if (preferences.data.autosaveEnabled && (isChoiceScreen(nextState) || nextState.screen.kind === 'ending')) {
				await saveAutosave(nextState);
				await refreshSaveSlots();
				setInfo(`오토세이브: ${getCurrentMomentLabel(nextState)}`);
			}
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : '상태 저장 중 오류가 발생했다.';
		}
	}

	onMount(async () => {
		try {
			preferences = loadUiPreferences();
			galleryProgress = loadGalleryProgress();
			await ensureGameStorage();
			const autosave = await loadAutosave();

			if (autosave) {
				gameState = autosave;
				syncGallery(autosave);
				setInfo(`최근 자동 저장: ${getCurrentMomentLabel(autosave)}`);
			} else {
				gameState = createInitialGameState();
				setInfo('새 게임을 시작할 수 있다.');
			}

			await refreshSaveSlots();
			await syncFullscreenPreference(preferences.display.fullscreen);
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : '초기화 중 오류가 발생했다.';
		} finally {
			loading = false;
		}
	});

	async function handleNewGame() {
		errorMessage = '';
		overlayView = null;
		condensedResult = false;
		lastFocusCharacter = null;
		const fresh = restartGame();
		gameState = fresh;
		syncGallery(fresh);

		if (preferences.data.autosaveEnabled) {
			await saveAutosave(fresh);
			await refreshSaveSlots();
		}

		appMode = 'play';
		setInfo('새 게임을 시작했다.');
	}

	async function handleContinue() {
		errorMessage = '';
		const autosave = await loadAutosave();
		if (!autosave) {
			setInfo('이어할 자동 저장이 없다.');
			return;
		}

		gameState = autosave;
		syncGallery(autosave);
		appMode = 'play';
		overlayView = null;
		setInfo(`이어하기: ${getCurrentMomentLabel(autosave)}`);
	}

	async function handleLoadSlot(slot: SaveSlotId) {
		errorMessage = '';
		busy = true;
		try {
			const loaded = await loadSaveSlot(slot);
			if (!loaded) {
				setInfo('선택한 슬롯에 저장 데이터가 없다.');
				return;
			}

			gameState = loaded;
			syncGallery(loaded);
			appMode = 'play';
			overlayView = null;
			setInfo(`불러오기 완료: ${getCurrentMomentLabel(loaded)}`);
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : '불러오기 중 오류가 발생했다.';
		} finally {
			busy = false;
		}
	}

	async function handleSaveSlot(slot: SaveSlotId) {
		if (appMode !== 'play' || slot === 'autosave') return;

		errorMessage = '';
		busy = true;
		try {
			await saveManualSlot(slot, gameState);
			await refreshSaveSlots();
			setInfo(`${slot.replace('manual_', '수동 슬롯 ')}에 저장했다.`);
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : '저장 중 오류가 발생했다.';
		} finally {
			busy = false;
		}
	}

	async function handleDeleteSlot(slot: SaveSlotId) {
		errorMessage = '';
		busy = true;
		try {
			if (slot === 'autosave') {
				setInfo('오토세이브 삭제는 데이터 초기화에서만 처리한다.');
				return;
			}
			await deleteSaveSlot(slot);
			await refreshSaveSlots();
			setInfo('수동 저장 슬롯을 비웠다.');
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : '슬롯 삭제 중 오류가 발생했다.';
		} finally {
			busy = false;
		}
	}

	async function handleConfirmReset() {
		errorMessage = '';
		try {
			await clearAllSaves();
			clearGalleryProgress();
			galleryProgress = { unlocked: ['music_title'] };
			gameState = createInitialGameState();
			appMode = 'title';
			overlayView = null;
			await refreshSaveSlots();
			setInfo('저장 및 갤러리 데이터를 초기화했다.');
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : '데이터 초기화 중 오류가 발생했다.';
		}
	}

	async function handleConfirmReturnToTitle() {
		errorMessage = '';
		if (preferences.data.autosaveEnabled) {
			try {
				await saveAutosave(gameState);
				await refreshSaveSlots();
			} catch (error) {
				errorMessage = error instanceof Error ? error.message : '타이틀 복귀 직전 저장 중 오류가 발생했다.';
			}
		}

		overlayView = null;
		appMode = 'title';
		setInfo('타이틀로 돌아왔다.');
	}

	function handleConfirmExit() {
		overlayView = null;
		setInfo('브라우저에서는 앱 종료를 지원하지 않는다.');
	}

	async function handleToggleSkipSeen() {
		await commitState(toggleSkipSeen(gameState));
	}

	async function updatePreference(
		section: keyof UiPreferences,
		key: string,
		value: string | number | boolean
	) {
		const next = {
			...preferences,
			[section]: {
				...preferences[section],
				[key]: value
			}
		} as UiPreferences;

		preferences = next;
		saveUiPreferences(next);

		if (section === 'display' && key === 'fullscreen') {
			await syncFullscreenPreference(Boolean(value));
		}

		if (section === 'data' && key === 'autosaveEnabled' && value === true && appMode === 'play') {
			await saveAutosave(gameState);
			await refreshSaveSlots();
			setInfo('오토세이브를 다시 활성화했다.');
		}
	}

	function rememberCharacter(characterId?: CharacterId | null) {
		if (characterId) {
			lastFocusCharacter = characterId;
		}
	}

	async function handleSlotAction(action: SlotAction) {
		errorMessage = '';
		rememberCharacter(action.characterId);

		const nextState =
			action.kind === 'character' && action.characterId
				? enterDialogue(gameState, action.characterId)
				: resolveSlotAction(gameState, action);

		if (nextState.screen.kind === 'result') {
			condensedResult = gameState.seen_text_ids.includes(nextState.screen.textId);
		}

		await commitState(nextState);
	}

	async function handleDialogueChoice(choiceId: DialogueChoiceId) {
		errorMessage = '';
		if (gameState.screen.kind === 'dialogue') {
			rememberCharacter(gameState.screen.characterId);
		}

		const nextState = resolveDialogueChoice(gameState, choiceId);
		if (nextState.screen.kind === 'result') {
			condensedResult = gameState.seen_text_ids.includes(nextState.screen.textId);
		}

		await commitState(nextState);
	}

	async function handleCancelChoice(appointmentId: string, method: 'direct' | 'messenger' | 'lie') {
		errorMessage = '';
		if (gameState.screen.kind === 'cancel') {
			rememberCharacter(gameState.screen.characterId);
		}
		const nextState = resolveCancelChoice(gameState, appointmentId, method);
		condensedResult =
			nextState.screen.kind === 'result' && gameState.seen_text_ids.includes(nextState.screen.textId);
		await commitState(nextState);
	}

	async function handleAdvance() {
		errorMessage = '';
		condensedResult = false;
		await commitState(advanceAfterResult(gameState));
	}

	async function handleBackFromCancel() {
		await commitState(goBackToDialogue(gameState));
	}

	function openOverlay(view: OverlayView) {
		overlayView = view;
	}

	function closeOverlay() {
		overlayView = null;
	}

	function handleTitleMenuAction(action: string) {
		if (action === 'new') {
			void handleNewGame();
			return;
		}
		if (action === 'continue') {
			void handleContinue();
			return;
		}
		if (action === 'load') {
			openOverlay('load');
			return;
		}
		if (action === 'settings') {
			openOverlay('settings');
			return;
		}
		if (action === 'gallery') {
			openOverlay('gallery');
			return;
		}
		if (action === 'shop') {
			openOverlay('shop');
			return;
		}
		if (action === 'credits') {
			openOverlay('credits');
			return;
		}
		if (action === 'hub') {
			openOverlay('hub');
			return;
		}
		if (action === 'exit') {
			openOverlay('confirm-exit');
		}
	}

	function handleHubAction(actionId: string) {
		if (actionId === 'save' && appMode === 'play') {
			openOverlay('save');
			return;
		}

		if (actionId === 'load') {
			openOverlay('load');
			return;
		}

		if (actionId === 'settings') {
			openOverlay('settings');
			return;
		}

		if (actionId === 'gallery') {
			openOverlay('gallery');
			return;
		}

		if (actionId === 'shop') {
			openOverlay('shop');
		}
	}

	function handleInGameMenuAction(actionId: string) {
		if (actionId === 'title') {
			openOverlay('confirm-title');
			return;
		}

		handleHubAction(actionId);
	}

	function handleShopEnter(cardId: string) {
		setInfo(`${cardId} 상품군은 현재 구매 진입 구조만 구현되어 있다.`);
	}

	function handleEndingAction(actionId: EndingAction['id']) {
		if (actionId === 'restart') {
			void handleNewGame();
			return;
		}
		if (actionId === 'gallery') {
			openOverlay('gallery');
			return;
		}
		appMode = 'title';
		setInfo('엔딩을 마치고 타이틀로 돌아왔다.');
	}

	function getSceneBody(): { speaker: string; kicker: string; title: string; body: string; showContinue: boolean } {
		if (gameState.screen.kind === 'dialogue' && dialogueEvent) {
			const profile = CHARACTER_PROFILES[gameState.screen.characterId];
			const expression = getExpressionLabel(gameState.characters[gameState.screen.characterId].expression_stage);
			return {
				speaker: profile.name,
				kicker: `${profile.archetype} / ${expression}`,
				title: dialogueEvent.title,
				body: dialogueEvent.body,
				showContinue: false
			};
		}

		if (gameState.screen.kind === 'cancel' && focusProfile) {
			return {
				speaker: focusProfile.name,
				kicker: '일정 조정',
				title: '약속 취소 방식 선택',
				body: '취소 방식과 시점에 따라 affection / trust 손실이 달라진다. 거짓말은 즉시 trust를 깎고, 이후 발각되면 크게 무너진다.',
				showContinue: false
			};
		}

		if (gameState.screen.kind === 'result') {
			return {
				speaker: 'Result',
				kicker: getCurrentMomentLabel(gameState),
				title: gameState.screen.title,
				body: condensedResult ? '이미 본 결과라 요약만 표시한다.' : gameState.screen.body,
				showContinue: true
			};
		}

		return {
			speaker: 'Narrator',
			kicker: getCurrentMomentLabel(gameState),
			title: gameState.current_day === 'sat' || gameState.current_day === 'sun' ? '주말 실행 구간' : '평일 준비 구간',
			body:
				gameState.current_day === 'sat' || gameState.current_day === 'sun'
					? '현재 슬롯에서 약속을 실행하거나, 알바를 택해 수입을 확보한다.'
					: '현재 슬롯에서 캐릭터와 대화하거나 알바를 택해 다음 주말을 준비한다.',
			showContinue: false
		};
	}

	function getBackgroundPath(state: SaveData): string {
		if (state.screen.kind === 'ending') {
			return `/assets/backgrounds/endings/${state.screen.ending}.webp`;
		}

		return `/assets/backgrounds/${state.current_day}-${state.current_slot}.webp`;
	}

	function getStandingPath(characterId: CharacterId | null): string | null {
		if (!characterId) return null;
		return `/assets/standing/${characterId}/stage-${gameState.characters[characterId].expression_stage}.png`;
	}

	function formatSlotSummary(slot: SaveSlotSummary | undefined) {
		if (!slot || slot.empty) return '자동 저장 없음';
		return slot.summary;
	}

	$: slotActions = getSlotActions(gameState);
	$: dialogueEvent = getDialogueEvent(gameState);
	$: dialogueChoices = getDialogueChoices(gameState);
	$: cancelOptions = getCancelOptions(gameState);
	$: visibleAppointments = getVisibleAppointments(gameState);
	$: visibleCharacters = getVisibleCharacterCards(gameState);
	$: debugSnapshot = getDebugSnapshot(gameState);
	$: metrics = getUiMetrics(preferences);
	$: if (browser) {
		const rootStyle = document.documentElement.style;
		rootStyle.setProperty('--vn-ui-scale', String(metrics.uiScale));
		rootStyle.setProperty('--vn-body-scale', String(metrics.bodyScale));
		rootStyle.setProperty('--vn-name-scale', String(metrics.nameScale));
		rootStyle.setProperty('--vn-dialogue-opacity', String(metrics.dialogueOpacity));
		rootStyle.setProperty('--vn-safe-area', `${metrics.safeAreaPadding}px`);
	}
	$: autosaveSlot = saveSlots.find((slot) => slot.slot === 'autosave');
	$: hasContinue = Boolean(autosaveSlot && !autosaveSlot.empty);
	$: gallerySections = buildGallerySections(galleryProgress);
	$: currentScene = getSceneBody();
	$: focusCharacterId =
		gameState.screen.kind === 'dialogue' || gameState.screen.kind === 'cancel'
			? gameState.screen.characterId
			: lastFocusCharacter;
	$: focusProfile = focusCharacterId ? CHARACTER_PROFILES[focusCharacterId] : null;
	$: focusExpression = focusCharacterId ? getExpressionLabel(gameState.characters[focusCharacterId].expression_stage) : '';
	$: backgroundPath = getBackgroundPath(gameState);
	$: standingPath = getStandingPath(focusCharacterId);
	$: pendingAppointments = visibleAppointments.filter((appointment) => appointment.status === 'planned').length;
	$: slotChoiceCards = slotActions.map<ChoiceCard>((action) => ({
		id: action.id,
		label: action.label,
		description: action.description,
		tone: action.kind === 'part_time' ? 'muted' : 'default'
	}));
	$: dialogueChoiceCards = dialogueChoices.map<ChoiceCard>((choice) => ({
		id: choice.id,
		label: choice.label,
		description: choice.description,
		disabled: choice.disabled,
		tone: choice.id === 'cancel_appointment' ? 'danger' : 'default'
	}));
	$: cancelChoiceGroups = cancelOptions.map<ChoiceGroup>((option) => ({
		id: option.appointmentId,
		label: option.label,
		choices: option.methods.map((method) => ({
			id: `${option.appointmentId}:${method.id}`,
			label: method.label,
			description: method.description,
			tone: method.id === 'lie' ? 'danger' : 'default'
		}))
	}));
	$: endingView = gameState.screen.kind === 'ending'
		? ({
				ending: gameState.screen.ending,
				title: gameState.screen.title,
				body: gameState.screen.body,
				assetPath: `/assets/endings/${gameState.screen.ending}.webp`
			} satisfies EndingViewModel)
		: null;
</script>

<svelte:head>
	<title>One Week, Three Hearts</title>
	<meta name="description" content="Ren'Py형 구조로 재구성 중인 비주얼노벨 일정/리스크 관리 프로토타입." />
</svelte:head>

{#if loading}
	<div class="loading-shell">
		<div class="loading-panel">
			<p>로딩 중</p>
			<h1>게임 상태와 메뉴 구조를 준비하는 중</h1>
		</div>
	</div>
{:else if appMode === 'title'}
	<TitleScreen
		continueAvailable={hasContinue}
		lastSaveSummary={formatSlotSummary(autosaveSlot)}
		helperMessage={infoMessage}
		on:action={(event) => handleTitleMenuAction(event.detail.action)}
	/>
{:else if endingView}
	<EndingScreen ending={endingView} actions={ENDING_ACTIONS} on:action={(event) => handleEndingAction(event.detail.id)} />
{:else}
	<StageScreen
		momentLabel={getCurrentMomentLabel(gameState)}
		money={gameState.money}
		{pendingAppointments}
		autosaveMessage={preferences.data.autosaveEnabled ? infoMessage : '오토세이브 꺼짐'}
		{backgroundPath}
		{standingPath}
		focusName={focusProfile?.name ?? ''}
		focusExpression={focusExpression}
		aspectPolicy={preferences.display.aspectPolicy}
		uiScale={metrics.uiScale}
		safeAreaPadding={metrics.safeAreaPadding}
		helperMessage={currentScene.body}
		on:hub={() => openOverlay('hub')}
		on:menu={() => openOverlay('menu')}
		on:log={() => openOverlay('log')}
		on:schedule={() => openOverlay('schedule')}
	>
		<svelte:fragment slot="overlay">
			{#if gameState.screen.kind === 'slot'}
				<ChoiceOverlay
					title="다음 행동"
					subtitle="한 슬롯에는 하나의 행동만 실행된다."
					choices={slotChoiceCards}
					on:select={(event) => {
						const action = slotActions.find((item) => item.id === event.detail.id);
						if (action) {
							void handleSlotAction(action);
						}
					}}
				/>
			{:else if gameState.screen.kind === 'dialogue'}
				<ChoiceOverlay
					title="대화 선택"
					subtitle="대화 하나당 1~2개의 선택만 허용하는 구조를 유지한다."
					choices={dialogueChoiceCards}
					on:select={(event) => void handleDialogueChoice(event.detail.id as DialogueChoiceId)}
				/>
			{:else if gameState.screen.kind === 'cancel'}
				<ChoiceOverlay
					title="취소 방식"
					subtitle="거짓말은 즉시 trust를 깎고 발각 시 더 크게 무너진다."
					groups={cancelChoiceGroups}
					backLabel="대화로 돌아가기"
					on:back={() => void handleBackFromCancel()}
					on:select={(event) => {
						const [appointmentId, method] = String(event.detail.id).split(':');
						void handleCancelChoice(appointmentId, method as 'direct' | 'messenger' | 'lie');
					}}
				/>
			{/if}
		</svelte:fragment>

		<svelte:fragment slot="dialogue">
			<DialogueBox
				speaker={currentScene.speaker}
				kicker={currentScene.kicker}
				title={currentScene.title}
				body={currentScene.body}
				showContinue={currentScene.showContinue}
				continueLabel="다음 슬롯으로"
				opacity={metrics.dialogueOpacity}
				bodyScale={metrics.bodyScale}
				nameScale={metrics.nameScale}
				on:advance={() => void handleAdvance()}
			/>
		</svelte:fragment>
	</StageScreen>
{/if}

{#if errorMessage}
	<div class="notice danger">{errorMessage}</div>
{/if}

{#if !errorMessage && infoMessage}
	<div class="notice">{infoMessage}</div>
{/if}

{#if overlayView === 'hub'}
	<UtilityHub inGame={appMode === 'play'} on:close={closeOverlay} on:action={(event) => handleHubAction(event.detail.id)} />
{/if}

{#if overlayView === 'menu' && appMode === 'play'}
	<InGameMenu on:close={closeOverlay} on:action={(event) => handleInGameMenuAction(event.detail.id)} />
{/if}

{#if (overlayView === 'save' || overlayView === 'load') && (appMode === 'play' || overlayView === 'load')}
	<SaveLoadModal
		mode={overlayView === 'save' ? 'save' : 'load'}
		slots={saveSlots}
		{busy}
		on:close={closeOverlay}
		on:switchmode={(event) => openOverlay(event.detail.mode)}
		on:save={(event) => void handleSaveSlot(event.detail.slot as SaveSlotId)}
		on:load={(event) => void handleLoadSlot(event.detail.slot as SaveSlotId)}
		on:delete={(event) => void handleDeleteSlot(event.detail.slot as SaveSlotId)}
	/>
{/if}

{#if overlayView === 'settings'}
	<SettingsModal
		{preferences}
		skipSeen={gameState.skip_seen_text}
		versionLabel={APP_VERSION}
		on:close={closeOverlay}
		on:update={(event) => void updatePreference(event.detail.section, event.detail.key, event.detail.value)}
		on:toggleskipseen={() => void handleToggleSkipSeen()}
		on:opensave={() => appMode === 'play' ? openOverlay('save') : setInfo('저장은 인게임에서만 가능하다.')}
		on:openload={() => openOverlay('load')}
		on:resetdata={() => openOverlay('confirm-reset')}
		on:opencredits={() => openOverlay('credits')}
	/>
{/if}

{#if overlayView === 'gallery'}
	<GalleryHub sections={gallerySections} on:close={closeOverlay} />
{/if}

{#if overlayView === 'shop'}
	<ShopHub cards={SHOP_CARDS} on:close={closeOverlay} on:enter={(event) => handleShopEnter(event.detail.id)} />
{/if}

{#if overlayView === 'credits'}
	<CreditsModal credits={CREDIT_LINES} on:close={closeOverlay} />
{/if}

{#if overlayView === 'schedule' && appMode === 'play'}
	<ScheduleOverlay visibleCharacters={visibleCharacters} visibleAppointments={visibleAppointments} on:close={closeOverlay} />
{/if}

{#if overlayView === 'log'}
	<ModalFrame title="대화 로그" subtitle="현재 세션 기준 최근 대사를 역순으로 확인한다." wide on:close={closeOverlay}>
		{#if gameState.dialogue_log.length === 0}
			<p class="empty-log">아직 기록된 로그가 없다.</p>
		{:else}
			<div class="log-list">
				{#each [...gameState.dialogue_log].reverse() as entry}
					<article class="log-card">
						<strong>{entry.speaker}</strong>
						<small>{entry.day} / {entry.slot}</small>
						<p>{entry.text}</p>
					</article>
				{/each}
			</div>
		{/if}
	</ModalFrame>
{/if}

{#if overlayView === 'confirm-title'}
	<ConfirmModal
		title="타이틀로 돌아가기"
		body="현재 장면을 빠져나간다. 오토세이브가 켜져 있으면 복귀 직전에 한 번 더 저장한다."
		confirmLabel="타이틀로"
		on:close={closeOverlay}
		on:confirm={() => void handleConfirmReturnToTitle()}
	/>
{/if}

{#if overlayView === 'confirm-reset'}
	<ConfirmModal
		title="데이터 초기화"
		body="수동 저장, 오토세이브, 갤러리 해금 상태를 모두 지운다."
		confirmLabel="초기화"
		tone="danger"
		on:close={closeOverlay}
		on:confirm={() => void handleConfirmReset()}
	/>
{/if}

{#if overlayView === 'confirm-exit'}
	<ConfirmModal
		title="종료"
		body="브라우저 환경에서는 실제 종료 대신 안내만 표시한다."
		confirmLabel="확인"
		on:close={closeOverlay}
		on:confirm={handleConfirmExit}
	/>
{/if}

{#if dev}
	<details class="debug-panel">
		<summary>개발용 디버그</summary>
		<pre>{JSON.stringify(debugSnapshot, null, 2)}</pre>
	</details>
{/if}

<style>
	.loading-shell {
		min-height: 100vh;
		display: grid;
		place-items: center;
		padding: 1.5rem;
		background:
			radial-gradient(circle at top, rgba(255, 210, 168, 0.18), transparent 32%),
			linear-gradient(180deg, #15111a, #09080d);
	}

	.loading-panel {
		width: min(640px, 100%);
		padding: 2rem;
		border-radius: 28px;
		background: rgba(16, 12, 20, 0.82);
		border: 1px solid rgba(255, 255, 255, 0.08);
		color: #fff7ec;
	}

	.loading-panel p,
	.loading-panel h1 {
		margin: 0;
	}

	.loading-panel h1 {
		margin-top: 0.75rem;
		font-size: clamp(2rem, 5vw, 3rem);
		font-family: 'Georgia', 'Times New Roman', serif;
	}

	.notice {
		position: fixed;
		left: 50%;
		bottom: 1rem;
		transform: translateX(-50%);
		z-index: 60;
		max-width: min(840px, calc(100vw - 2rem));
		padding: 0.85rem 1rem;
		border-radius: 999px;
		background: rgba(15, 12, 22, 0.86);
		border: 1px solid rgba(255, 255, 255, 0.08);
		color: #fff7ec;
		backdrop-filter: blur(12px);
		text-align: center;
	}

	.notice.danger {
		background: rgba(103, 26, 26, 0.92);
	}

	.log-list {
		display: grid;
		gap: 0.75rem;
	}

	.log-card {
		display: grid;
		gap: 0.25rem;
		padding: 1rem;
		border-radius: 18px;
		background: rgba(255, 255, 255, 0.05);
		border: 1px solid rgba(255, 255, 255, 0.08);
		color: #fff7ec;
	}

	.log-card p,
	.log-card small {
		margin: 0;
		color: rgba(255, 247, 236, 0.72);
		line-height: 1.55;
	}

	.empty-log {
		margin: 0;
		color: rgba(255, 247, 236, 0.72);
	}

	.debug-panel {
		position: fixed;
		right: 1rem;
		bottom: 4.8rem;
		z-index: 60;
		width: min(420px, calc(100vw - 2rem));
		padding: 0.75rem;
		border-radius: 18px;
		background: rgba(15, 12, 22, 0.86);
		color: #fff7ec;
		border: 1px solid rgba(255, 255, 255, 0.08);
		backdrop-filter: blur(12px);
	}

	.debug-panel summary {
		cursor: pointer;
	}

	pre {
		margin: 0.75rem 0 0;
		overflow: auto;
		font-size: 0.78rem;
		line-height: 1.55;
	}
</style>
