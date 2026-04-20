<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import ModalFrame from './ModalFrame.svelte';
	import type { GallerySectionView } from './types';

	export let sections: GallerySectionView[] = [];

	const dispatch = createEventDispatcher();
	let selectedSectionId: GallerySectionView['id'] = 'cg';

	$: if (sections.length > 0 && !sections.some((section) => section.id === selectedSectionId)) {
		selectedSectionId = sections[0].id;
	}

	$: activeSection = sections.find((section) => section.id === selectedSectionId) ?? sections[0];
</script>

<ModalFrame title="갤러리" subtitle="전체 수집형 구조. 미해금 항목은 개수만 노출한다." wide on:close={() => dispatch('close')}>
	<div class="tabs">
		{#each sections as section}
			<button type="button" class:active={section.id === selectedSectionId} on:click={() => (selectedSectionId = section.id)}>
				{section.title}
				<small>{section.completionLabel}</small>
			</button>
		{/each}
	</div>

	{#if activeSection}
		<header class="section-copy">
			<h3>{activeSection.title}</h3>
			<p>{activeSection.description}</p>
		</header>

		<div class="gallery-grid">
			{#each activeSection.items as item}
				<article class:locked={!item.unlocked} class="card">
					<div class="thumb">
						{#if item.unlocked}
							<img src={item.assetPath} alt={item.title} />
						{:else}
							<div class="lockplate">Locked</div>
						{/if}
					</div>
					<div class="copy">
						<strong>{item.unlocked ? item.title : '잠금 상태'}</strong>
						<span>{item.meta}</span>
						<p>{item.unlocked ? item.description : '해금 후 상세 내용이 열린다.'}</p>
					</div>
				</article>
			{/each}
		</div>
	{/if}
</ModalFrame>

<style>
	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.55rem;
	}

	.tabs button {
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 999px;
		padding: 0.65rem 0.9rem;
		background: rgba(255, 255, 255, 0.04);
		color: #fff6eb;
		cursor: pointer;
		display: inline-grid;
		gap: 0.15rem;
		font: inherit;
	}

	.tabs button.active {
		background: rgba(240, 141, 91, 0.24);
	}

	.tabs small {
		color: rgba(255, 246, 235, 0.68);
	}

	.section-copy {
		margin-top: 1rem;
	}

	.section-copy h3,
	.section-copy p {
		margin: 0;
	}

	.section-copy p {
		margin-top: 0.35rem;
		color: rgba(255, 246, 235, 0.74);
	}

	.gallery-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 0.85rem;
		margin-top: 1rem;
	}

	.card {
		border-radius: 20px;
		overflow: hidden;
		background: rgba(255, 255, 255, 0.04);
		border: 1px solid rgba(255, 255, 255, 0.08);
	}

	.thumb {
		aspect-ratio: 16 / 9;
		background: rgba(255, 255, 255, 0.04);
	}

	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}

	.lockplate {
		display: grid;
		place-items: center;
		width: 100%;
		height: 100%;
		background: linear-gradient(135deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.03));
		color: rgba(255, 246, 235, 0.56);
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}

	.copy {
		display: grid;
		gap: 0.3rem;
		padding: 0.9rem;
	}

	.copy span,
	.copy p {
		color: rgba(255, 246, 235, 0.74);
		margin: 0;
		line-height: 1.55;
	}
</style>
