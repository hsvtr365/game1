<script lang="ts">
	import { createEventDispatcher } from 'svelte';

	export let momentLabel = '';
	export let money = 0;
	export let pendingAppointments = 0;
	export let autosaveMessage = '';
	export let backgroundPath = '';
	export let standingPath: string | null = null;
	export let focusName = '';
	export let focusExpression = '';
	export let aspectPolicy: 'contain' | 'cover' | 'letterbox' = 'letterbox';
	export let uiScale = 1;
	export let safeAreaPadding = 14;
	export let helperMessage = '';

	const dispatch = createEventDispatcher();
</script>

<section
	class={`stage-shell ${aspectPolicy}`}
	style={`--ui-scale:${uiScale}; --safe-area:${safeAreaPadding}px;`}
>
	<div class="backdrop-layer">
		<img src={backgroundPath} alt="" class="background-art" />
		<div class="backdrop-shade"></div>
	</div>

	<header class="hud">
		<div class="hud-group">
			<button class="hud-button" type="button" on:click={() => dispatch('hub')}>허브</button>
			<button class="hud-button" type="button" on:click={() => dispatch('schedule')}>일정</button>
			<button class="hud-button" type="button" on:click={() => dispatch('log')}>로그</button>
			<button class="hud-button" type="button" on:click={() => dispatch('menu')}>메뉴</button>
		</div>
		<div class="hud-meta">
			<span>{momentLabel}</span>
			<span>소지금 {money}원</span>
			<span>예약 {pendingAppointments}건</span>
			<span>{autosaveMessage}</span>
		</div>
	</header>

	<div class="stage-plate">
		{#if standingPath}
			<img src={standingPath} alt={focusName} class="standing-art" />
			<div class="focus-tag">
				<strong>{focusName}</strong>
				<small>{focusExpression}</small>
			</div>
		{:else}
			<div class="empty-stage">
				<p>{helperMessage}</p>
			</div>
		{/if}
	</div>

	<div class="overlay-layer">
		<slot name="overlay" />
	</div>

	<div class="dialogue-layer">
		<slot name="dialogue" />
	</div>
</section>

<style>
	.stage-shell {
		position: relative;
		min-height: 100vh;
		padding: calc(var(--safe-area) + 0.9rem);
		padding-bottom: calc(var(--safe-area) + 1.35rem);
		transform: scale(var(--ui-scale));
		transform-origin: top center;
	}

	.backdrop-layer,
	.backdrop-shade,
	.background-art {
		position: absolute;
		inset: 0;
	}

	.background-art {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.stage-shell.letterbox .background-art {
		object-fit: contain;
		background: #08070b;
	}

	.stage-shell.contain .background-art {
		object-fit: contain;
	}

	.stage-shell.cover .background-art {
		object-fit: cover;
	}

	.backdrop-shade {
		background:
			linear-gradient(180deg, rgba(7, 7, 11, 0.8), rgba(7, 7, 11, 0.24) 28%, rgba(7, 7, 11, 0.7)),
			radial-gradient(circle at center, transparent 0%, rgba(7, 7, 11, 0.18) 65%, rgba(7, 7, 11, 0.6) 100%);
	}

	.hud {
		position: relative;
		z-index: 2;
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		align-items: flex-start;
	}

	.hud-group {
		display: flex;
		flex-wrap: wrap;
		gap: 0.55rem;
	}

	.hud-button {
		border: 1px solid rgba(255, 255, 255, 0.14);
		border-radius: 999px;
		padding: 0.72rem 1rem;
		background: rgba(15, 12, 22, 0.6);
		color: #fff6ea;
		cursor: pointer;
		font: inherit;
	}

	.hud-meta {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		justify-content: flex-end;
		max-width: 38rem;
	}

	.hud-meta span {
		border-radius: 999px;
		padding: 0.6rem 0.9rem;
		background: rgba(15, 12, 22, 0.54);
		border: 1px solid rgba(255, 255, 255, 0.08);
		color: rgba(255, 246, 234, 0.82);
		font-size: 0.88rem;
	}

	.stage-plate {
		position: relative;
		z-index: 1;
		min-height: calc(100vh - 15rem);
		display: flex;
		align-items: flex-end;
		justify-content: center;
		padding: 1rem 1rem 15rem;
	}

	.standing-art {
		max-height: min(74vh, 980px);
		width: auto;
		object-fit: contain;
		filter: drop-shadow(0 18px 30px rgba(0, 0, 0, 0.45));
	}

	.focus-tag {
		position: absolute;
		left: max(1rem, 3vw);
		bottom: 15rem;
		border-radius: 18px;
		padding: 0.8rem 1rem;
		background: rgba(14, 11, 20, 0.74);
		border: 1px solid rgba(255, 255, 255, 0.08);
		color: #fff6ea;
		display: grid;
		gap: 0.2rem;
	}

	.focus-tag small {
		color: rgba(255, 246, 234, 0.7);
	}

	.empty-stage {
		border-radius: 24px;
		padding: 1.25rem 1.4rem;
		background: rgba(14, 11, 20, 0.62);
		border: 1px solid rgba(255, 255, 255, 0.08);
		color: rgba(255, 246, 234, 0.76);
	}

	.overlay-layer {
		position: absolute;
		inset: auto 0 13.6rem 0;
		z-index: 3;
		display: flex;
		justify-content: center;
		pointer-events: none;
	}

	.overlay-layer :global(*) {
		pointer-events: auto;
	}

	.dialogue-layer {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 4;
		padding: 0 var(--safe-area) var(--safe-area);
	}

	@media (max-width: 900px) {
		.hud {
			flex-direction: column;
		}

		.hud-meta {
			justify-content: flex-start;
		}

		.stage-plate {
			min-height: calc(100vh - 18rem);
			padding-bottom: 16rem;
		}

		.focus-tag {
			bottom: 16rem;
		}
	}
</style>
