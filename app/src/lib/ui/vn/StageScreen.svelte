<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import CharacterSprite from './CharacterSprite.svelte';
	import type { CharacterAppearance } from './character-assets';

	export let momentLabel = '';
	export let money = 0;
	export let pendingAppointments = 0;
	export let autosaveMessage = '';
	export let backgroundPath = '';
	export let characterAppearance: CharacterAppearance | null = null;
	export let focusName = '';
	export let focusExpression = '';
	export let aspectPolicy: 'contain' | 'cover' | 'letterbox' = 'letterbox';
	export let uiScale = 1;
	export let safeAreaPadding = 14;
	export let helperMessage = '';
	export let blackout = false;
	export let transitionName: string | null = null;

	const dispatch = createEventDispatcher();
</script>

<section
	class={`stage-shell ${aspectPolicy}`}
	style={`--ui-scale:${uiScale}; --safe-area:${safeAreaPadding}px;`}
>
	<div class={`backdrop-layer transition-${transitionName ?? 'none'}`}>
		{#if !blackout && backgroundPath}
			<img src={backgroundPath} alt="" class="background-art" />
		{/if}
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
		{#if characterAppearance}
			<CharacterSprite appearance={characterAppearance} />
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
		width: 100%;
		max-width: 100%;
		min-height: 100vh;
		min-height: 100svh;
		padding: calc(var(--safe-area) + 0.9rem);
		padding-bottom: calc(var(--safe-area) + 1.35rem);
		overflow: hidden;
		font-size: 1rem;
	}

	.backdrop-layer,
	.backdrop-shade,
	.background-art {
		position: absolute;
		inset: 0;
	}

	.backdrop-layer {
		background: #030304;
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

	.transition-fade .background-art,
	.transition-dissolve .background-art {
		animation: backdrop-fade 420ms ease both;
	}

	@keyframes backdrop-fade {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	.hud {
		position: relative;
		z-index: 2;
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		align-items: flex-start;
		width: 100%;
		min-width: 0;
	}

	.hud-group {
		display: flex;
		flex-wrap: wrap;
		gap: 0.55rem;
		min-width: 0;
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
		min-width: 0;
	}

	.hud-meta span {
		border-radius: 999px;
		padding: 0.6rem 0.9rem;
		background: rgba(15, 12, 22, 0.54);
		border: 1px solid rgba(255, 255, 255, 0.08);
		color: rgba(255, 246, 234, 0.82);
		font-size: 0.88rem;
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.stage-plate {
		position: relative;
		z-index: 1;
		min-height: calc(100vh - 15rem);
		min-height: calc(100svh - 15rem);
		display: flex;
		align-items: flex-end;
		justify-content: center;
		padding: 1rem 1rem 15rem;
		min-width: 0;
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
		inset: auto var(--safe-area) 13.6rem var(--safe-area);
		z-index: 3;
		display: flex;
		justify-content: center;
		pointer-events: none;
		min-width: 0;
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
		min-width: 0;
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
			min-height: calc(100svh - 18rem);
			padding-bottom: 16rem;
		}

		.focus-tag {
			bottom: 16rem;
		}
	}

	@media (max-width: 560px) {
		.stage-shell {
			padding: calc(var(--safe-area) + 0.55rem);
			padding-bottom: calc(var(--safe-area) + 0.8rem);
		}

		.hud {
			gap: 0.65rem;
		}

		.hud-button {
			padding: 0.62rem 0.82rem;
		}

		.hud-meta span {
			max-width: calc(100vw - (var(--safe-area) * 2) - 1.5rem);
		}

		.stage-plate {
			padding-inline: 0;
		}

		.overlay-layer {
			bottom: 14.2rem;
		}
	}
</style>
