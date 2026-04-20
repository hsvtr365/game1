<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import ModalFrame from './ModalFrame.svelte';
	import type { CreditLine } from './types';

	export let credits: CreditLine[] = [];

	const dispatch = createEventDispatcher();
</script>

<ModalFrame title="크레딧" subtitle="현재 프로토타입의 기술 스택과 참고 문서를 정리한다." on:close={() => dispatch('close')}>
	<div class="list">
		{#each credits as line}
			<div class="row">
				<strong>{line.label}</strong>
				<span>{line.value}</span>
			</div>
		{/each}
	</div>
</ModalFrame>

<style>
	.list {
		display: grid;
		gap: 0.75rem;
	}

	.row {
		display: grid;
		gap: 0.25rem;
		padding: 0.9rem 1rem;
		border-radius: 18px;
		background: rgba(255, 255, 255, 0.05);
		border: 1px solid rgba(255, 255, 255, 0.08);
	}

	span {
		color: rgba(255, 246, 235, 0.72);
		line-height: 1.55;
	}
</style>
