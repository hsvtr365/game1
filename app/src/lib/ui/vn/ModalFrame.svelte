<script lang="ts">
	import { createEventDispatcher } from 'svelte';

	export let title = '';
	export let subtitle = '';
	export let wide = false;
	export let dismissible = true;

	const dispatch = createEventDispatcher();

	function close() {
		if (dismissible) {
			dispatch('close');
		}
	}
</script>

<div
	class="backdrop"
	role="button"
	tabindex="0"
	aria-label="모달 닫기"
	on:click|self={close}
	on:keydown={(event) => event.key === 'Escape' && close()}
>
	<div class:wide class="panel" role="dialog" aria-modal="true" aria-label={title}>
		<header class="header">
			<div>
				<h2>{title}</h2>
				{#if subtitle}
					<p>{subtitle}</p>
				{/if}
			</div>
			{#if dismissible}
				<button class="close" type="button" on:click={close}>닫기</button>
			{/if}
		</header>
		<div class="content">
			<slot />
		</div>
	</div>
</div>

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: 40;
		display: grid;
		place-items: center;
		padding: 1.25rem;
		background: rgba(10, 8, 13, 0.72);
		backdrop-filter: blur(16px);
	}

	.panel {
		width: min(720px, 100%);
		max-height: min(86vh, 920px);
		overflow: auto;
		border-radius: 28px;
		border: 1px solid rgba(255, 255, 255, 0.12);
		background: linear-gradient(180deg, rgba(31, 24, 37, 0.98), rgba(17, 13, 22, 0.98));
		box-shadow: 0 24px 80px rgba(0, 0, 0, 0.4);
		color: #f7efe7;
	}

	.panel.wide {
		width: min(1100px, 100%);
	}

	.header {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		align-items: flex-start;
		padding: 1.25rem 1.25rem 0;
	}

	h2,
	p {
		margin: 0;
	}

	h2 {
		font-size: 1.35rem;
	}

	p {
		margin-top: 0.35rem;
		color: rgba(247, 239, 231, 0.72);
		line-height: 1.5;
	}

	.content {
		padding: 1.25rem;
	}

	.close {
		border: 1px solid rgba(255, 255, 255, 0.14);
		background: rgba(255, 255, 255, 0.08);
		color: #f7efe7;
		border-radius: 999px;
		padding: 0.6rem 0.95rem;
		cursor: pointer;
	}
</style>
