<script lang="ts">
	import { createEventDispatcher } from 'svelte';

	export let continueAvailable = false;
	export let lastSaveSummary = '자동 저장 없음';
	export let helperMessage = '메뉴를 선택해 진행을 시작한다.';

	const dispatch = createEventDispatcher();

	function select(action: string) {
		dispatch('action', { action });
	}
</script>

<section class="title-shell">
	<div class="title-backdrop"></div>
	<div class="title-art-frame">
		<img src="/assets/backgrounds/title-main.webp" alt="" class="title-art" />
	</div>

	<div class="title-copy">
		<p class="eyebrow">Visual Novel / Schedule Risk</p>
		<h1>One Week, Three Hearts</h1>
		<p class="summary">
			평일에는 관계와 약속을 쌓고, 주말에는 선택의 결과를 감당한다. Ren'Py형 화면으로 재구성된
			프로토타입 진입 메뉴다.
		</p>
		<div class="meta-grid">
			<div>
				<span>이어하기</span>
				<strong>{continueAvailable ? '가능' : '없음'}</strong>
			</div>
			<div>
				<span>최근 진행</span>
				<strong>{lastSaveSummary}</strong>
			</div>
		</div>
		<p class="helper">{helperMessage}</p>
	</div>

	<nav class="menu">
		<button type="button" class="primary" on:click={() => select('new')}>새 게임</button>
		<button type="button" disabled={!continueAvailable} on:click={() => select('continue')}>이어하기</button>
		<button type="button" on:click={() => select('load')}>불러오기</button>
		<button type="button" on:click={() => select('settings')}>설정</button>
		<button type="button" on:click={() => select('gallery')}>갤러리</button>
		<button type="button" on:click={() => select('shop')}>상점</button>
		<button type="button" on:click={() => select('credits')}>크레딧</button>
		<button type="button" class="muted" on:click={() => select('hub')}>보조 허브</button>
		<button type="button" class="muted" on:click={() => select('exit')}>종료</button>
	</nav>
</section>

<style>
	.title-shell {
		position: relative;
		min-height: 100vh;
		width: 100%;
		max-width: 100vw;
		overflow: hidden;
		display: grid;
		grid-template-columns: minmax(0, 1.2fr) minmax(0, 380px);
		align-items: stretch;
		padding: clamp(1rem, 2vw, 2rem);
		gap: clamp(1rem, 2vw, 2rem);
	}

	.title-backdrop {
		position: absolute;
		inset: 0;
		background:
			radial-gradient(circle at top, rgba(255, 222, 173, 0.2), transparent 34%),
			linear-gradient(180deg, rgba(22, 18, 28, 0.88), rgba(10, 10, 16, 0.96));
	}

	.title-art-frame,
	.title-copy,
	.menu {
		position: relative;
		z-index: 1;
	}

	.title-art-frame {
		border-radius: 32px;
		overflow: hidden;
		border: 1px solid rgba(255, 255, 255, 0.08);
		box-shadow: 0 28px 80px rgba(0, 0, 0, 0.45);
		background:
			linear-gradient(135deg, rgba(145, 114, 78, 0.32), rgba(48, 37, 28, 0.12)),
			url('/assets/backgrounds/title-main.webp') center / cover no-repeat;
		min-height: 72vh;
	}

	.title-art {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		opacity: 0.24;
	}

	.title-copy {
		position: absolute;
		left: clamp(1.4rem, 4vw, 4rem);
		bottom: clamp(1.4rem, 5vw, 4rem);
		max-width: min(48rem, calc(100vw - 2rem));
		color: #fff9f0;
	}

	.eyebrow {
		margin: 0 0 0.75rem;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: #e4c9a0;
		font-size: 0.8rem;
	}

	h1,
	p {
		margin: 0;
	}

	h1 {
		font-family: 'Georgia', 'Times New Roman', serif;
		font-size: clamp(2.7rem, 6vw, 5.4rem);
		line-height: 0.92;
		max-width: 10ch;
	}

	.summary,
	.helper {
		margin-top: 1rem;
		max-width: 40rem;
		line-height: 1.65;
		color: rgba(255, 249, 240, 0.8);
	}

	.meta-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.9rem;
		margin-top: 1.25rem;
		max-width: 30rem;
	}

	.meta-grid div {
		border-radius: 18px;
		padding: 0.95rem 1rem;
		background: rgba(255, 249, 240, 0.08);
		border: 1px solid rgba(255, 249, 240, 0.12);
		display: grid;
		gap: 0.3rem;
	}

	.meta-grid span {
		font-size: 0.75rem;
		color: rgba(255, 249, 240, 0.68);
	}

	.meta-grid strong {
		font-size: 1rem;
	}

	.menu {
		align-self: center;
		display: grid;
		gap: 0.75rem;
		padding: 1rem;
		width: 100%;
		min-width: 0;
		border-radius: 28px;
		border: 1px solid rgba(255, 255, 255, 0.1);
		background: rgba(12, 11, 18, 0.74);
		box-shadow: 0 20px 60px rgba(0, 0, 0, 0.35);
	}

	button {
		border: 0;
		border-radius: 18px;
		padding: 1rem 1.1rem;
		background: rgba(255, 255, 255, 0.08);
		color: #fff9f0;
		cursor: pointer;
		text-align: left;
		font: inherit;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	button.primary {
		background: linear-gradient(135deg, #f08d5b, #c34d36);
		font-weight: 700;
	}

	button.muted {
		background: rgba(255, 255, 255, 0.04);
		color: rgba(255, 249, 240, 0.74);
	}

	button:disabled {
		opacity: 0.42;
		cursor: not-allowed;
	}

	@media (max-width: 980px) {
		.title-shell {
			grid-template-columns: 1fr;
		}

		.title-copy {
			position: static;
			padding: 1.5rem;
			max-width: 100%;
		}

		.title-art-frame {
			min-height: 48vh;
		}
	}

	@media (max-width: 560px) {
		.title-shell {
			padding: 0.75rem;
			gap: 0.75rem;
		}

		.title-art-frame {
			min-height: 42vh;
			border-radius: 24px;
		}

		.title-copy {
			padding: 1rem 0.5rem;
		}

		.meta-grid {
			grid-template-columns: 1fr;
		}

		.menu {
			padding: 0.75rem;
			border-radius: 22px;
		}

		button {
			padding: 0.85rem 0.9rem;
		}
	}
</style>
