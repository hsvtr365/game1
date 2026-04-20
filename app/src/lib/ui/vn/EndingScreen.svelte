<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import type { EndingAction, EndingViewModel } from './types';

	export let ending: EndingViewModel;
	export let actions: EndingAction[] = [];

	const dispatch = createEventDispatcher();
</script>

<section class="ending-shell">
	<div class="ending-backdrop"></div>
	<img class="ending-art" src={ending.assetPath} alt={ending.title} />

	<div class="ending-copy">
		<p class="eyebrow">Ending</p>
		<h1>{ending.title}</h1>
		<p>{ending.body}</p>
		<div class="actions">
			{#each actions as action}
				<button type="button" on:click={() => dispatch('action', { id: action.id })}>{action.label}</button>
			{/each}
		</div>
	</div>
</section>

<style>
	.ending-shell {
		position: relative;
		min-height: 100vh;
		display: grid;
		place-items: center;
		padding: 1.5rem;
		overflow: hidden;
	}

	.ending-backdrop,
	.ending-art {
		position: absolute;
		inset: 0;
	}

	.ending-art {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.ending-backdrop {
		background:
			linear-gradient(180deg, rgba(10, 8, 14, 0.86), rgba(10, 8, 14, 0.72)),
			radial-gradient(circle at center, transparent 0%, rgba(10, 8, 14, 0.4) 58%, rgba(10, 8, 14, 0.8));
	}

	.ending-copy {
		position: relative;
		z-index: 1;
		width: min(760px, 100%);
		padding: 1.5rem;
		border-radius: 28px;
		background: rgba(13, 10, 18, 0.76);
		border: 1px solid rgba(255, 255, 255, 0.08);
		backdrop-filter: blur(18px);
		color: #fff7ec;
		box-shadow: 0 24px 60px rgba(0, 0, 0, 0.36);
	}

	h1,
	p {
		margin: 0;
	}

	.eyebrow {
		margin-bottom: 0.55rem;
		color: #ffcf9f;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		font-size: 0.8rem;
	}

	h1 {
		font-family: 'Georgia', 'Times New Roman', serif;
		font-size: clamp(2rem, 5vw, 3.2rem);
	}

	p:last-of-type {
		margin-top: 1rem;
		line-height: 1.75;
		color: rgba(255, 247, 236, 0.8);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.65rem;
		margin-top: 1.35rem;
	}

	button {
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 999px;
		padding: 0.8rem 1.1rem;
		background: rgba(255, 255, 255, 0.05);
		color: #fff7ec;
		cursor: pointer;
		font: inherit;
	}
</style>
