<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import ModalFrame from './ModalFrame.svelte';

	const dispatch = createEventDispatcher();
</script>

<ModalFrame title="인게임 메뉴" subtitle="현재 장면을 유지한 채 저장, 설정, 복귀를 제어한다." on:close={() => dispatch('close')}>
	<div class="menu-grid">
		<button type="button" on:click={() => dispatch('action', { id: 'save' })}>저장</button>
		<button type="button" on:click={() => dispatch('action', { id: 'load' })}>불러오기</button>
		<button type="button" on:click={() => dispatch('action', { id: 'settings' })}>설정</button>
		<button type="button" on:click={() => dispatch('action', { id: 'gallery' })}>갤러리</button>
		<button type="button" on:click={() => dispatch('action', { id: 'shop' })}>상점</button>
		<button type="button" class="danger" on:click={() => dispatch('action', { id: 'title' })}>타이틀로</button>
	</div>
</ModalFrame>

<style>
	.menu-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.75rem;
	}

	button {
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 18px;
		padding: 1rem;
		background: rgba(255, 255, 255, 0.05);
		color: #fff6eb;
		cursor: pointer;
		font: inherit;
	}

	.danger {
		background: rgba(178, 61, 54, 0.22);
	}
</style>
