<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import ModalFrame from './ModalFrame.svelte';

	export let title = '';
	export let body = '';
	export let confirmLabel = '확인';
	export let tone: 'default' | 'danger' = 'default';

	const dispatch = createEventDispatcher();
</script>

<ModalFrame {title} subtitle={body} on:close={() => dispatch('close')}>
	<div class="actions">
		<button type="button" class="muted" on:click={() => dispatch('close')}>취소</button>
		<button type="button" class:danger={tone === 'danger'} on:click={() => dispatch('confirm')}>
			{confirmLabel}
		</button>
	</div>
</ModalFrame>

<style>
	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 0.6rem;
	}

	button {
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 999px;
		padding: 0.8rem 1.05rem;
		background: rgba(255, 255, 255, 0.05);
		color: #fff7ec;
		cursor: pointer;
		font: inherit;
	}

	.muted {
		color: rgba(255, 247, 236, 0.78);
	}

	.danger {
		background: rgba(182, 63, 56, 0.24);
	}
</style>
