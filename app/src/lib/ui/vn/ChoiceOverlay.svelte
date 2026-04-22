<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import type { ChoiceCard, ChoiceGroup } from './types';

	export let title = '';
	export let subtitle = '';
	export let choices: ChoiceCard[] = [];
	export let groups: ChoiceGroup[] = [];
	export let backLabel = '';

	const dispatch = createEventDispatcher();
</script>

<section class="choice-shell">
	{#if title}
		<header>
			<h3>{title}</h3>
			{#if subtitle}
				<p>{subtitle}</p>
			{/if}
		</header>
	{/if}

	{#if groups.length > 0}
		<div class="group-list">
			{#each groups as group}
				<section class="group-card">
					<strong>{group.label}</strong>
					{#if group.description}
						<small>{group.description}</small>
					{/if}
					<div class="choice-list">
						{#each group.choices as choice}
							<button
								type="button"
								class:danger={choice.tone === 'danger'}
								class:muted={choice.tone === 'muted'}
								disabled={choice.disabled}
								on:click={() => dispatch('select', { id: choice.id })}
							>
								<span>{choice.label}</span>
								<small>{choice.description}</small>
							</button>
						{/each}
					</div>
				</section>
			{/each}
		</div>
	{:else}
		<div class="choice-list">
			{#each choices as choice}
				<button
					type="button"
					class:danger={choice.tone === 'danger'}
					class:muted={choice.tone === 'muted'}
					disabled={choice.disabled}
					on:click={() => dispatch('select', { id: choice.id })}
				>
					<span>{choice.label}</span>
					<small>{choice.description}</small>
				</button>
			{/each}
		</div>
	{/if}

	{#if backLabel}
		<div class="back-row">
			<button type="button" class="back" on:click={() => dispatch('back')}>{backLabel}</button>
		</div>
	{/if}
</section>

<style>
	.choice-shell {
		width: min(820px, 100%);
		max-width: calc(100vw - 1rem);
		border-radius: 24px;
		padding: 1rem;
		background: rgba(11, 9, 17, 0.72);
		border: 1px solid rgba(255, 255, 255, 0.08);
		backdrop-filter: blur(18px);
		color: #fff7ec;
	}

	header h3,
	header p,
	strong,
	small,
	span {
		margin: 0;
	}

	header p {
		margin-top: 0.35rem;
		color: rgba(255, 247, 236, 0.72);
		line-height: 1.6;
	}

	.choice-list,
	.group-list {
		display: grid;
		gap: 0.75rem;
		margin-top: 0.8rem;
	}

	.group-card {
		padding: 0.85rem;
		border-radius: 18px;
		background: rgba(255, 255, 255, 0.04);
		display: grid;
		gap: 0.5rem;
	}

	button {
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 18px;
		padding: 0.9rem 1rem;
		background: rgba(255, 255, 255, 0.06);
		color: #fff7ec;
		cursor: pointer;
		display: grid;
		gap: 0.3rem;
		text-align: left;
		font: inherit;
	}

	button small {
		color: rgba(255, 247, 236, 0.7);
		line-height: 1.45;
	}

	button.danger {
		background: rgba(182, 63, 56, 0.22);
	}

	button.muted {
		background: rgba(255, 255, 255, 0.04);
		color: rgba(255, 247, 236, 0.78);
	}

	button:disabled {
		opacity: 0.42;
		cursor: not-allowed;
	}

	.back-row {
		display: flex;
		justify-content: flex-end;
		margin-top: 0.85rem;
	}

	.back {
		border-radius: 999px;
		padding-inline: 1.1rem;
	}
</style>
