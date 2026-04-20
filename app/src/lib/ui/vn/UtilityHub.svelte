<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import ModalFrame from './ModalFrame.svelte';

	export let inGame = false;

	const dispatch = createEventDispatcher();

	const baseActions = [
		{ id: 'settings', label: '설정', description: '공통 옵션을 조정한다.' },
		{ id: 'load', label: '불러오기', description: '오토/수동 저장을 불러온다.' },
		{ id: 'gallery', label: '갤러리', description: '해금된 CG와 엔딩을 본다.' },
		{ id: 'shop', label: '상점', description: '상품군과 구매 진입 구조를 확인한다.' }
	];

	$: actions = inGame
		? [{ id: 'save', label: '저장', description: '현재 진행을 수동 슬롯에 저장한다.' }, ...baseActions]
		: baseActions;
</script>

<ModalFrame title="보조 허브" subtitle="공통 기능을 빠르게 여는 모바일 친화 패널." on:close={() => dispatch('close')}>
	<div class="grid">
		{#each actions as action}
			<button type="button" on:click={() => dispatch('action', { id: action.id })}>
				<strong>{action.label}</strong>
				<span>{action.description}</span>
			</button>
		{/each}
	</div>
</ModalFrame>

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 0.75rem;
	}

	button {
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 20px;
		padding: 1rem;
		background: rgba(255, 255, 255, 0.05);
		color: #fff5ea;
		text-align: left;
		cursor: pointer;
		display: grid;
		gap: 0.35rem;
		font: inherit;
	}

	span {
		color: rgba(255, 245, 234, 0.7);
		line-height: 1.5;
	}
</style>
