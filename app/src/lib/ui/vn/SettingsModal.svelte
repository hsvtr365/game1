<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import ModalFrame from './ModalFrame.svelte';
	import type { UiPreferences } from './types';

	export let preferences: UiPreferences;
	export let skipSeen = false;
	export let versionLabel = 'prototype-0.1.0';

	const dispatch = createEventDispatcher();

	function update(section: keyof UiPreferences, key: string, value: string | number | boolean) {
		dispatch('update', { section, key, value });
	}
</script>

<ModalFrame title="설정" subtitle="사운드, UI, 데이터 정책을 조정한다." wide on:close={() => dispatch('close')}>
	<div class="settings-grid">
		<section class="section">
			<h3>오디오</h3>
			<label>
				<span>마스터 음량 {preferences.audio.masterVolume}</span>
				<input type="range" min="0" max="100" value={preferences.audio.masterVolume} on:input={(e) => update('audio', 'masterVolume', Number((e.currentTarget as HTMLInputElement).value))} />
			</label>
			<label class="toggle"><input type="checkbox" checked={preferences.audio.bgmEnabled} on:change={(e) => update('audio', 'bgmEnabled', (e.currentTarget as HTMLInputElement).checked)} />BGM on/off</label>
			<label class="toggle"><input type="checkbox" checked={preferences.audio.sfxEnabled} on:change={(e) => update('audio', 'sfxEnabled', (e.currentTarget as HTMLInputElement).checked)} />SFX on/off</label>
			<label class="toggle"><input type="checkbox" checked={preferences.audio.voiceEnabled} on:change={(e) => update('audio', 'voiceEnabled', (e.currentTarget as HTMLInputElement).checked)} />보이스 on/off</label>
		</section>

		<section class="section">
			<h3>텍스트 / 진행</h3>
			<label>
				<span>텍스트 속도 {preferences.text.textSpeed}</span>
				<input type="range" min="0" max="100" value={preferences.text.textSpeed} on:input={(e) => update('text', 'textSpeed', Number((e.currentTarget as HTMLInputElement).value))} />
			</label>
			<label>
				<span>오토 진행 속도 {preferences.text.autoSpeed}</span>
				<input type="range" min="0" max="100" value={preferences.text.autoSpeed} on:input={(e) => update('text', 'autoSpeed', Number((e.currentTarget as HTMLInputElement).value))} />
			</label>
			<button type="button" class="line-button" on:click={() => dispatch('toggleskipseen')}>
				기독문 스킵: {skipSeen ? '사용' : '해제'}
			</button>
			<label class="toggle"><input type="checkbox" checked={preferences.text.allowFullSkip} on:change={(e) => update('text', 'allowFullSkip', (e.currentTarget as HTMLInputElement).checked)} />전체 스킵 허용</label>
		</section>

		<section class="section">
			<h3>UI</h3>
			<label>
				<span>UI 크기</span>
				<select value={preferences.ui.uiScale} on:change={(e) => update('ui', 'uiScale', (e.currentTarget as HTMLSelectElement).value)}>
					<option value="small">작게</option>
					<option value="medium">기본</option>
					<option value="large">크게</option>
				</select>
			</label>
			<label>
				<span>대사창 투명도 {preferences.ui.dialogueOpacity}</span>
				<input type="range" min="40" max="100" value={preferences.ui.dialogueOpacity} on:input={(e) => update('ui', 'dialogueOpacity', Number((e.currentTarget as HTMLInputElement).value))} />
			</label>
			<label>
				<span>글자 크기</span>
				<select value={preferences.ui.fontScale} on:change={(e) => update('ui', 'fontScale', (e.currentTarget as HTMLSelectElement).value)}>
					<option value="small">작게</option>
					<option value="medium">기본</option>
					<option value="large">크게</option>
				</select>
			</label>
			<label>
				<span>이름표 크기</span>
				<select value={preferences.ui.nameplateScale} on:change={(e) => update('ui', 'nameplateScale', (e.currentTarget as HTMLSelectElement).value)}>
					<option value="small">작게</option>
					<option value="medium">기본</option>
					<option value="large">크게</option>
				</select>
			</label>
			<label>
				<span>세이프 영역 보정 {preferences.ui.safeAreaPadding}px</span>
				<input type="range" min="0" max="36" value={preferences.ui.safeAreaPadding} on:input={(e) => update('ui', 'safeAreaPadding', Number((e.currentTarget as HTMLInputElement).value))} />
			</label>
		</section>

		<section class="section">
			<h3>디스플레이</h3>
			<label class="toggle"><input type="checkbox" checked={preferences.display.fullscreen} on:change={(e) => update('display', 'fullscreen', (e.currentTarget as HTMLInputElement).checked)} />전체화면</label>
			<label>
				<span>화면 비율 대응</span>
				<select value={preferences.display.aspectPolicy} on:change={(e) => update('display', 'aspectPolicy', (e.currentTarget as HTMLSelectElement).value)}>
					<option value="letterbox">여백 유지</option>
					<option value="cover">화면 채움</option>
					<option value="contain">원본 보존</option>
				</select>
			</label>
			<label>
				<span>해상도 스케일</span>
				<select value={preferences.display.resolutionScale} on:change={(e) => update('display', 'resolutionScale', (e.currentTarget as HTMLSelectElement).value)}>
					<option value="low">낮음</option>
					<option value="medium">보통</option>
					<option value="high">높음</option>
				</select>
			</label>
		</section>

		<section class="section">
			<h3>모바일 확장</h3>
			<label class="toggle"><input type="checkbox" checked={preferences.mobile.vibrationEnabled} on:change={(e) => update('mobile', 'vibrationEnabled', (e.currentTarget as HTMLInputElement).checked)} />진동 on/off</label>
			<label>
				<span>백그라운드 복귀 정책</span>
				<select value={preferences.mobile.resumePolicy} on:change={(e) => update('mobile', 'resumePolicy', (e.currentTarget as HTMLSelectElement).value)}>
					<option value="resume">즉시 복귀</option>
					<option value="confirm">확인 후 복귀</option>
					<option value="title">타이틀 복귀</option>
				</select>
			</label>
			<label class="toggle"><input type="checkbox" checked={preferences.mobile.notificationsEnabled} on:change={(e) => update('mobile', 'notificationsEnabled', (e.currentTarget as HTMLInputElement).checked)} />알림 on/off</label>
			<label class="toggle"><input type="checkbox" checked={preferences.mobile.showBatteryNotice} on:change={(e) => update('mobile', 'showBatteryNotice', (e.currentTarget as HTMLInputElement).checked)} />배터리 절약 안내 표시</label>
		</section>

		<section class="section">
			<h3>데이터</h3>
			<label class="toggle"><input type="checkbox" checked={preferences.data.autosaveEnabled} on:change={(e) => update('data', 'autosaveEnabled', (e.currentTarget as HTMLInputElement).checked)} />오토세이브 사용</label>
			<div class="button-row">
				<button type="button" class="line-button" on:click={() => dispatch('opensave')}>저장 화면 열기</button>
				<button type="button" class="line-button" on:click={() => dispatch('openload')}>불러오기 화면 열기</button>
			</div>
			<button type="button" class="danger" on:click={() => dispatch('resetdata')}>저장 / 갤러리 데이터 초기화</button>
		</section>

		<section class="section">
			<h3>기타</h3>
			<p>언어 선택 슬롯은 확보해 두고 실제 다국어는 후속 단계에서 연결한다.</p>
			<p>버전 정보: {versionLabel}</p>
			<button type="button" class="line-button" on:click={() => dispatch('opencredits')}>오픈소스 / 크레딧</button>
		</section>
	</div>
</ModalFrame>

<style>
	.settings-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1rem;
	}

	.section {
		display: grid;
		gap: 0.75rem;
		padding: 1rem;
		border-radius: 20px;
		background: rgba(255, 255, 255, 0.04);
		border: 1px solid rgba(255, 255, 255, 0.08);
	}

	h3,
	p,
	span {
		margin: 0;
	}

	label {
		display: grid;
		gap: 0.45rem;
		color: rgba(255, 247, 236, 0.88);
	}

	.toggle {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}

	input[type='range'],
	select {
		width: 100%;
	}

	.button-row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.line-button,
	.danger {
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 16px;
		padding: 0.8rem 0.95rem;
		background: rgba(255, 255, 255, 0.05);
		color: #fff7ec;
		cursor: pointer;
		font: inherit;
	}

	.danger {
		background: rgba(182, 63, 56, 0.22);
	}

	@media (max-width: 860px) {
		.settings-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
