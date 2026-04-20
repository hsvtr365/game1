<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import ModalFrame from './ModalFrame.svelte';

	export let visibleCharacters: Array<{
		id: string;
		name: string;
		archetype: string;
		expression: string;
		interactedToday: boolean;
	}> = [];

	export let visibleAppointments: Array<{
		appointment_id: string;
		title: string;
		status: string;
		dayLabel: string;
		slotLabel: string;
		characterName: string;
	}> = [];

	const dispatch = createEventDispatcher();
</script>

<ModalFrame
	title="일정 관리"
	subtitle="약속 현황과 오늘의 상호작용 상태만 요약해서 보여준다."
	wide
	on:close={() => dispatch('close')}
>
	<div class="grid">
		<section>
			<h3>캐릭터 상태</h3>
			<div class="list">
				{#each visibleCharacters as character}
					<article class="card">
						<strong>{character.name}</strong>
						<span>{character.archetype}</span>
						<small>{character.expression} / {character.interactedToday ? '오늘 만남 완료' : '오늘 만남 가능'}</small>
					</article>
				{/each}
			</div>
		</section>

		<section>
			<h3>약속 현황</h3>
			{#if visibleAppointments.length === 0}
				<p class="empty">현재 등록된 약속이 없다.</p>
			{:else}
				<div class="list">
					{#each visibleAppointments as appointment}
						<article class="card">
							<strong>{appointment.characterName} / {appointment.title}</strong>
							<span>{appointment.dayLabel} {appointment.slotLabel}</span>
							<small>상태: {appointment.status}</small>
						</article>
					{/each}
				</div>
			{/if}
		</section>
	</div>
</ModalFrame>

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1rem;
	}

	h3,
	p {
		margin: 0 0 0.75rem;
	}

	.list {
		display: grid;
		gap: 0.75rem;
	}

	.card {
		display: grid;
		gap: 0.28rem;
		padding: 0.95rem 1rem;
		border-radius: 18px;
		background: rgba(255, 255, 255, 0.05);
		border: 1px solid rgba(255, 255, 255, 0.08);
	}

	span,
	small,
	.empty {
		color: rgba(255, 245, 234, 0.72);
	}

	@media (max-width: 860px) {
		.grid {
			grid-template-columns: 1fr;
		}
	}
</style>
