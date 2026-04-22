<script lang="ts">
	import { createEventDispatcher } from 'svelte';

	export let speaker = 'Narrator';
	export let kicker = '';
	export let title = '';
	export let body = '';
	export let continueLabel = '다음';
	export let showContinue = false;
	export let opacity = 0.9;
	export let bodyScale = 1;
	export let nameScale = 1;

	const dispatch = createEventDispatcher();
</script>

<section
	class="dialogue-shell"
	style={`--dialogue-opacity:${opacity}; --body-scale:${bodyScale}; --name-scale:${nameScale};`}
>
	<div class="nameplate">
		<strong>{speaker}</strong>
		{#if kicker}
			<span>{kicker}</span>
		{/if}
	</div>

	<div class="dialogue-panel">
		{#if title}
			<h2>{title}</h2>
		{/if}
		<p>{body}</p>

		{#if showContinue}
			<div class="actions">
				<button type="button" on:click={() => dispatch('advance')}>{continueLabel}</button>
			</div>
		{/if}
	</div>
</section>

<style>
	.dialogue-shell {
		width: min(1100px, 100%);
		max-width: calc(100vw - 1rem);
		margin: 0 auto;
	}

	.nameplate {
		display: inline-grid;
		gap: 0.18rem;
		border-radius: 18px 18px 0 0;
		padding: calc(0.55rem * var(--name-scale)) calc(0.9rem * var(--name-scale));
		background: linear-gradient(135deg, rgba(238, 135, 94, 0.94), rgba(168, 61, 63, 0.94));
		color: #fff9f1;
		box-shadow: 0 12px 24px rgba(0, 0, 0, 0.24);
	}

	.nameplate strong {
		font-size: calc(0.95rem * var(--name-scale));
	}

	.nameplate span {
		font-size: calc(0.73rem * var(--name-scale));
		color: rgba(255, 249, 241, 0.76);
	}

	.dialogue-panel {
		padding: 1.1rem 1.2rem 1rem;
		border-radius: 0 24px 24px 24px;
		background: rgba(13, 10, 18, var(--dialogue-opacity));
		border: 1px solid rgba(255, 255, 255, 0.08);
		backdrop-filter: blur(18px);
		color: #fff6eb;
		box-shadow: 0 18px 32px rgba(0, 0, 0, 0.32);
	}

	h2,
	p {
		margin: 0;
	}

	h2 {
		font-size: calc(1rem * var(--body-scale));
		margin-bottom: 0.55rem;
		color: #ffd8b2;
	}

	p {
		line-height: 1.75;
		font-size: calc(1rem * var(--body-scale));
		white-space: pre-line;
	}

	.actions {
		display: flex;
		justify-content: flex-end;
		margin-top: 0.9rem;
	}

	button {
		border: 0;
		border-radius: 999px;
		padding: 0.72rem 1.05rem;
		background: linear-gradient(135deg, #f08d5b, #c34d36);
		color: #fff9f1;
		cursor: pointer;
		font: inherit;
	}
</style>
