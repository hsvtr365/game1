<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import ModalFrame from './ModalFrame.svelte';
	import type { ShopCard } from './types';

	export let cards: ShopCard[] = [];

	const dispatch = createEventDispatcher();
</script>

<ModalFrame title="상점" subtitle="이번 단계에서는 상품군과 구매 진입 구조만 설계한다." wide on:close={() => dispatch('close')}>
	<div class="grid">
		{#each cards as card}
			<article class="card">
				<div class="badge">{card.status}</div>
				<h3>{card.title}</h3>
				<p>{card.description}</p>
				<small>해금 대상: {card.unlocks}</small>
				<button type="button" on:click={() => dispatch('enter', { id: card.id })}>구매 진입</button>
			</article>
		{/each}
	</div>
</ModalFrame>

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 0.85rem;
	}

	.card {
		display: grid;
		gap: 0.6rem;
		padding: 1rem;
		border-radius: 20px;
		background: rgba(255, 255, 255, 0.05);
		border: 1px solid rgba(255, 255, 255, 0.08);
	}

	h3,
	p,
	small {
		margin: 0;
	}

	p,
	small {
		line-height: 1.55;
		color: rgba(255, 246, 235, 0.72);
	}

	.badge {
		justify-self: start;
		border-radius: 999px;
		padding: 0.25rem 0.55rem;
		background: rgba(240, 141, 91, 0.16);
		color: #ffd9b9;
		font-size: 0.78rem;
	}

	button {
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 16px;
		padding: 0.8rem 0.95rem;
		background: rgba(255, 255, 255, 0.05);
		color: #fff6eb;
		cursor: pointer;
		font: inherit;
	}
</style>
