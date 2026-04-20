<script lang="ts">
	import { onMount } from 'svelte';
	import { dev } from '$app/environment';
	import { clearAutosave, ensureGameStorage, loadAutosave, saveAutosave } from '$lib/db/sqlite';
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
		shouldCondenseText,
		toggleSkipSeen
	} from '$lib/game/engine';
	import type { SaveData, SlotAction } from '$lib/game/types';

	let gameState: SaveData = createInitialGameState();
	let loading = true;
	let errorMessage = '';
	let autosaveMessage = '준비 중';
	let showLog = true;
	let condensedResult = false;

	function isChoiceScreen(state: SaveData): boolean {
		return ['slot', 'dialogue', 'cancel'].includes(state.screen.kind);
	}

	async function commitState(nextState: SaveData): Promise<void> {
		gameState = nextState;

		try {
			if (isChoiceScreen(nextState) || nextState.screen.kind === 'ending') {
				await saveAutosave(nextState);
				autosaveMessage = `저장됨: ${nextState.autosave_checkpoint}`;
			}
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : '저장 중 알 수 없는 오류가 발생했습니다.';
		}
	}

	onMount(async () => {
		try {
			await ensureGameStorage();
			const autosave = await loadAutosave();
			gameState = autosave ?? createInitialGameState();

			if (!autosave) {
				await saveAutosave(gameState);
				autosaveMessage = `저장됨: ${gameState.autosave_checkpoint}`;
			} else {
				autosaveMessage = `불러옴: ${gameState.autosave_checkpoint}`;
			}
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : '초기화 중 알 수 없는 오류가 발생했습니다.';
		} finally {
			loading = false;
		}
	});

	async function handleSlotAction(action: SlotAction) {
		errorMessage = '';

		const nextState =
			action.kind === 'character' && action.characterId
				? enterDialogue(gameState, action.characterId)
				: resolveSlotAction(gameState, action);

		if (nextState.screen.kind === 'result') {
			condensedResult = gameState.seen_text_ids.includes(nextState.screen.textId);
		}

		await commitState(nextState);
	}

	async function handleDialogueChoice(choiceId: 'ask_day' | 'weekend_plans' | 'cancel_appointment' | 'give_gift' | 'exit') {
		errorMessage = '';
		const nextState = resolveDialogueChoice(gameState, choiceId);

		if (nextState.screen.kind === 'result') {
			condensedResult = gameState.seen_text_ids.includes(nextState.screen.textId);
		}

		await commitState(nextState);
	}

	async function handleCancelChoice(appointmentId: string, method: 'direct' | 'messenger' | 'lie') {
		errorMessage = '';
		const nextState = resolveCancelChoice(gameState, appointmentId, method);
		condensedResult = nextState.screen.kind === 'result' && gameState.seen_text_ids.includes(nextState.screen.textId);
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

	async function handleRestart() {
		errorMessage = '';
		condensedResult = false;
		await clearAutosave();
		const fresh = restartGame();
		await commitState(fresh);
	}

	async function handleToggleSkipSeen() {
		await commitState(toggleSkipSeen(gameState));
	}

	$: slotActions = getSlotActions(gameState);
	$: dialogueEvent = getDialogueEvent(gameState);
	$: dialogueChoices = getDialogueChoices(gameState);
	$: cancelOptions = getCancelOptions(gameState);
	$: visibleAppointments = getVisibleAppointments(gameState);
	$: visibleCharacters = getVisibleCharacterCards(gameState);
	$: debugSnapshot = getDebugSnapshot(gameState);
</script>

<svelte:head>
	<title>VN Schedule Game Prototype</title>
	<meta
		name="description"
		content="설계 문서를 기반으로 만든 1주 루프형 비주얼노벨 일정/리스크 관리 프로토타입"
	/>
</svelte:head>

{#if loading}
	<div class="shell">
		<section class="panel hero">
			<p class="eyebrow">Loading</p>
			<h1>게임 상태를 준비하는 중</h1>
		</section>
	</div>
{:else}
	<div class="shell">
		<section class="panel hero">
			<div class="hero-top">
				<div>
					<p class="eyebrow">Weekly Loop</p>
					<h1>VN Schedule Game</h1>
					<p class="summary">
						평일에는 관계와 일정을 세팅하고, 주말에는 약속 충돌과 리스크를 감수하며 결과를 만든다.
					</p>
				</div>
				<div class="hero-actions">
					<button class="secondary" on:click={handleToggleSkipSeen}>
						기독문 스킵: {gameState.skip_seen_text ? '켜짐' : '꺼짐'}
					</button>
					<button class="secondary" on:click={() => (showLog = !showLog)}>
						대화 로그: {showLog ? '표시' : '숨김'}
					</button>
					<button class="danger" on:click={handleRestart}>새로 시작</button>
				</div>
			</div>
			<div class="status-grid">
				<div>
					<span>현재 시점</span>
					<strong>{getCurrentMomentLabel(gameState)}</strong>
				</div>
				<div>
					<span>소지금</span>
					<strong>{gameState.money}원</strong>
				</div>
				<div>
					<span>깨진 약속</span>
					<strong>{gameState.cancel_count}회</strong>
				</div>
				<div>
					<span>오토세이브</span>
					<strong>{autosaveMessage}</strong>
				</div>
			</div>
			{#if errorMessage}
				<p class="error">{errorMessage}</p>
			{/if}
		</section>

		<div class="main-grid">
			<section class="panel">
				<h2>현재 선택</h2>

				{#if gameState.screen.kind === 'slot'}
					<p class="section-copy">
						{gameState.current_day === 'sat' || gameState.current_day === 'sun'
							? '이번 슬롯에 수행할 행동을 하나 고른다.'
							: '이번 슬롯에서 누구를 만날지 또는 알바를 할지 고른다.'}
					</p>
					<div class="option-list">
						{#each slotActions as action}
							<button class="option-card" on:click={() => handleSlotAction(action)}>
								<strong>{action.label}</strong>
								<span>{action.description}</span>
							</button>
						{/each}
					</div>
				{:else if gameState.screen.kind === 'dialogue' && dialogueEvent}
					<p class="character-tag">
						{gameState.screen.characterId.toUpperCase()} / {getExpressionLabel(gameState.characters[gameState.screen.characterId].expression_stage)}
					</p>
					<h3>{dialogueEvent.title}</h3>
					<p class="section-copy">
						{shouldCondenseText(gameState, dialogueEvent.event_id)
							? '이미 본 이벤트라 본문을 줄여 표시한다.'
							: dialogueEvent.body}
					</p>
					<div class="option-list">
						{#each dialogueChoices as choice}
							<button
								class="option-card"
								disabled={choice.disabled}
								on:click={() => handleDialogueChoice(choice.id)}
							>
								<strong>{choice.label}</strong>
								<span>{choice.description}</span>
							</button>
						{/each}
					</div>
				{:else if gameState.screen.kind === 'cancel'}
					<h3>약속 취소 방식 선택</h3>
					<p class="section-copy">취소 방법과 시점에 따라 호감도와 신뢰 손실이 달라진다.</p>
					<div class="cancel-list">
						{#each cancelOptions as option}
							<div class="cancel-card">
								<strong>{option.label}</strong>
								<div class="method-list">
									{#each option.methods as method}
										<button class="method-button" on:click={() => handleCancelChoice(option.appointmentId, method.id)}>
											<span>{method.label}</span>
											<small>{method.description}</small>
										</button>
									{/each}
								</div>
							</div>
						{/each}
					</div>
					<button class="secondary" on:click={handleBackFromCancel}>대화로 돌아가기</button>
				{:else if gameState.screen.kind === 'result'}
					<h3>{gameState.screen.title}</h3>
					<p class="section-copy">
						{condensedResult && gameState.skip_seen_text
							? '이미 본 결과라 요약만 표시한다.'
							: gameState.screen.body}
					</p>
					<button on:click={handleAdvance}>다음 슬롯으로</button>
				{:else if gameState.screen.kind === 'ending'}
					<p class="eyebrow">Ending</p>
					<h3>{gameState.screen.title}</h3>
					<p class="section-copy">{gameState.screen.body}</p>
					<button on:click={handleRestart}>처음부터 다시</button>
				{/if}
			</section>

			<section class="panel">
				<h2>캐릭터 상태</h2>
				<div class="character-list">
					{#each visibleCharacters as character}
						<div class="character-card">
							<div>
								<strong>{character.name}</strong>
								<p>{character.archetype}</p>
							</div>
							<div class="character-meta">
								<span>표정 {character.expression}</span>
								<small>{character.interactedToday ? '오늘 만남 완료' : '오늘 만남 가능'}</small>
							</div>
						</div>
					{/each}
				</div>

				<h2>약속 현황</h2>
				{#if visibleAppointments.length === 0}
					<p class="section-copy">아직 잡힌 약속이 없다.</p>
				{:else}
					<div class="appointment-list">
						{#each visibleAppointments as appointment}
							<div class="appointment-card">
								<strong>{appointment.characterName} / {appointment.title}</strong>
								<span>{appointment.dayLabel} {appointment.slotLabel}</span>
								<small>상태: {appointment.status}</small>
							</div>
						{/each}
					</div>
				{/if}
			</section>
		</div>

		{#if showLog}
			<section class="panel">
				<h2>대화 로그</h2>
				{#if gameState.dialogue_log.length === 0}
					<p class="section-copy">아직 기록된 대사가 없다.</p>
				{:else}
					<div class="log-list">
						{#each [...gameState.dialogue_log].reverse() as entry}
							<div class="log-entry">
								<strong>{entry.speaker}</strong>
								<span>{entry.day} / {entry.slot}</span>
								<p>{entry.text}</p>
							</div>
						{/each}
					</div>
				{/if}
			</section>
		{/if}

		{#if dev}
			<section class="panel debug-panel">
				<h2>개발용 디버그 패널</h2>
				<p class="section-copy">일반 UI에 숨겨진 신뢰도와 Y 의심치, 플래그, 원시 저장 상태를 확인한다.</p>
				<pre>{JSON.stringify(debugSnapshot, null, 2)}</pre>
			</section>
		{/if}
	</div>
{/if}

<style>
	.shell {
		display: grid;
		gap: 1rem;
		max-width: 1200px;
		margin: 0 auto;
		padding: 1.25rem 1rem 4rem;
	}

	.panel {
		background: rgba(255, 249, 241, 0.92);
		border: 1px solid rgba(89, 59, 34, 0.12);
		border-radius: 24px;
		padding: 1.25rem;
		box-shadow: 0 16px 40px rgba(78, 50, 28, 0.08);
	}

	.hero {
		padding: 1.5rem;
	}

	.hero-top {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		align-items: flex-start;
	}

	.hero-actions {
		display: grid;
		gap: 0.5rem;
		min-width: 180px;
	}

	.status-grid,
	.main-grid {
		display: grid;
		gap: 1rem;
	}

	.status-grid {
		grid-template-columns: repeat(4, minmax(0, 1fr));
		margin-top: 1.25rem;
	}

	.status-grid div {
		background: rgba(255, 255, 255, 0.55);
		padding: 0.9rem 1rem;
		border-radius: 16px;
		display: grid;
		gap: 0.35rem;
	}

	.main-grid {
		grid-template-columns: minmax(0, 1.2fr) minmax(320px, 0.8fr);
	}

	.eyebrow {
		margin: 0 0 0.5rem;
		font-size: 0.78rem;
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #8d5c36;
	}

	h1,
	h2,
	h3,
	p,
	pre {
		margin: 0;
	}

	h1 {
		font-size: clamp(2rem, 4vw, 3.2rem);
		line-height: 1;
	}

	h2 {
		font-size: 1rem;
		margin-bottom: 0.9rem;
	}

	h3 {
		font-size: 1.45rem;
		margin-bottom: 0.75rem;
	}

	.summary,
	.section-copy {
		line-height: 1.6;
		color: #594635;
	}

	.summary {
		margin-top: 0.9rem;
		max-width: 48rem;
	}

	.option-list,
	.cancel-list,
	.character-list,
	.appointment-list,
	.log-list {
		display: grid;
		gap: 0.75rem;
	}

	.option-card,
	.method-button,
	button {
		border: 0;
		border-radius: 16px;
		padding: 0.95rem 1rem;
		cursor: pointer;
		font: inherit;
	}

	.option-card,
	.method-button {
		background: rgba(255, 255, 255, 0.78);
		border: 1px solid rgba(89, 59, 34, 0.12);
		display: grid;
		gap: 0.35rem;
		text-align: left;
		color: #2f241a;
	}

	button {
		background: #2d6a4f;
		color: white;
		font-weight: 700;
	}

	.secondary {
		background: #d9c8b3;
		color: #3d2c1b;
	}

	.danger {
		background: #a33d2f;
	}

	button:disabled {
		opacity: 0.55;
		cursor: not-allowed;
	}

	.cancel-card,
	.character-card,
	.appointment-card,
	.log-entry {
		background: rgba(255, 255, 255, 0.58);
		border-radius: 16px;
		padding: 0.95rem 1rem;
	}

	.method-list {
		display: grid;
		gap: 0.5rem;
		margin-top: 0.75rem;
	}

	.character-card {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		align-items: center;
	}

	.character-card p,
	.appointment-card small,
	.character-meta small,
	.log-entry span {
		color: #6c5746;
	}

	.character-meta {
		display: grid;
		gap: 0.2rem;
		text-align: right;
	}

	.character-tag {
		display: inline-flex;
		padding: 0.3rem 0.55rem;
		border-radius: 999px;
		background: rgba(141, 92, 54, 0.12);
		color: #8d5c36;
		font-size: 0.82rem;
		margin-bottom: 0.75rem;
	}

	.log-entry {
		display: grid;
		gap: 0.35rem;
	}

	.error {
		color: #b42318;
		font-weight: 600;
		margin-top: 0.8rem;
	}

	pre {
		overflow: auto;
		font-size: 0.82rem;
		line-height: 1.45;
		padding: 1rem;
		border-radius: 16px;
		background: #1f1a14;
		color: #f5e8dc;
	}

	@media (max-width: 900px) {
		.hero-top,
		.main-grid,
		.status-grid,
		.character-card {
			grid-template-columns: 1fr;
			flex-direction: column;
			align-items: stretch;
		}

		.status-grid {
			grid-template-columns: 1fr 1fr;
		}

		.character-meta {
			text-align: left;
		}
	}

	@media (max-width: 640px) {
		.shell {
			padding: 0.75rem 0.75rem 3rem;
		}

		.panel,
		.hero {
			padding: 1rem;
		}

		.status-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
