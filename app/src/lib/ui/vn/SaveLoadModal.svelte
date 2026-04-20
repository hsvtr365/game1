<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import ModalFrame from './ModalFrame.svelte';
	import type { SaveSlotSummary } from '$lib/db/sqlite';

	export let mode: 'save' | 'load' = 'load';
	export let slots: SaveSlotSummary[] = [];
	export let busy = false;

	const dispatch = createEventDispatcher();

	$: manualSlots = slots.filter((slot) => slot.kind === 'manual');
	$: autosaveSlot = slots.find((slot) => slot.slot === 'autosave');

	function formatUpdatedAt(value: string | null): string {
		if (!value) return '빈 슬롯';
		return new Date(value).toLocaleString('ko-KR');
	}
</script>

<ModalFrame
	title={mode === 'save' ? '저장' : '불러오기'}
	subtitle={mode === 'save' ? '수동 슬롯에 현재 진행을 보관한다.' : '오토세이브 또는 수동 슬롯에서 진행을 복구한다.'}
	wide
	on:close={() => dispatch('close')}
>
	<div class="toolbar">
		<button type="button" class:active={mode === 'save'} on:click={() => dispatch('switchmode', { mode: 'save' })}>저장</button>
		<button type="button" class:active={mode === 'load'} on:click={() => dispatch('switchmode', { mode: 'load' })}>불러오기</button>
	</div>

	{#if mode === 'load' && autosaveSlot}
		<section class="section">
			<h3>오토세이브</h3>
			<article class="slot-card">
				<div>
					<strong>{autosaveSlot.label}</strong>
					<p>{autosaveSlot.summary}</p>
					<small>{formatUpdatedAt(autosaveSlot.updatedAt)}</small>
				</div>
				<div class="slot-actions">
					<button type="button" disabled={autosaveSlot.empty || busy} on:click={() => dispatch('load', { slot: autosaveSlot.slot })}>
						불러오기
					</button>
				</div>
			</article>
		</section>
	{/if}

	<section class="section">
		<h3>수동 슬롯</h3>
		<div class="slot-list">
			{#each manualSlots as slot}
				<article class="slot-card">
					<div>
						<strong>{slot.label}</strong>
						<p>{slot.summary}</p>
						<small>{formatUpdatedAt(slot.updatedAt)}</small>
					</div>
					<div class="slot-actions">
						{#if mode === 'save'}
							<button type="button" disabled={busy} on:click={() => dispatch('save', { slot: slot.slot })}>저장</button>
						{:else}
							<button type="button" disabled={slot.empty || busy} on:click={() => dispatch('load', { slot: slot.slot })}>불러오기</button>
						{/if}
						<button type="button" class="muted" disabled={slot.empty || busy} on:click={() => dispatch('delete', { slot: slot.slot })}>
							삭제
						</button>
					</div>
				</article>
			{/each}
		</div>
	</section>
</ModalFrame>

<style>
	.toolbar {
		display: flex;
		gap: 0.5rem;
		margin-bottom: 1rem;
	}

	.toolbar button,
	.slot-actions button {
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 999px;
		padding: 0.65rem 0.95rem;
		background: rgba(255, 255, 255, 0.05);
		color: #fff7ec;
		cursor: pointer;
		font: inherit;
	}

	.toolbar button.active {
		background: rgba(240, 141, 91, 0.22);
		border-color: rgba(240, 141, 91, 0.32);
	}

	.section + .section {
		margin-top: 1.1rem;
	}

	h3,
	p {
		margin: 0;
	}

	.slot-list {
		display: grid;
		gap: 0.75rem;
	}

	.slot-card {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		align-items: center;
		padding: 1rem;
		border-radius: 18px;
		background: rgba(255, 255, 255, 0.05);
		border: 1px solid rgba(255, 255, 255, 0.08);
	}

	.slot-card p,
	.slot-card small {
		color: rgba(255, 247, 236, 0.72);
		line-height: 1.55;
	}

	.slot-actions {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.slot-actions button.muted {
		background: rgba(255, 255, 255, 0.03);
		color: rgba(255, 247, 236, 0.78);
	}

	.slot-actions button:disabled,
	.toolbar button:disabled {
		opacity: 0.38;
		cursor: not-allowed;
	}

	@media (max-width: 720px) {
		.slot-card {
			flex-direction: column;
			align-items: stretch;
		}
	}
</style>
