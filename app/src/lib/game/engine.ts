import {
	CHARACTER_EVENTS,
	CHARACTER_PROFILES,
	DAYS,
	DAY_LABELS,
	DAY_SLOTS,
	ENDING_COPY,
	SLOT_LABELS
} from './data';
import type {
	Appointment,
	CancelMethod,
	CancelOption,
	CharacterId,
	CharacterState,
	DialogueChoice,
	DialogueChoiceId,
	DialogueLogEntry,
	EndingId,
	EventDefinition,
	SaveData,
	SlotAction
} from './types';
import { getLastScriptWeek, getRenpyScene } from './scripts';
import type { RenpyScriptLine } from './scripts';

const EXPRESSION_THRESHOLDS = [30, 60, 80];
const DIRECT_CANCEL_BASE = { affection: 5, trust: 5, methodMult: 0.8 };
const MESSENGER_CANCEL_BASE = { affection: 10, trust: 10, methodMult: 1.0 };
const NO_SHOW_BASE = { affection: 15, trust: 20, methodMult: 1.5 };
const WEEKDAY_PART_TIME = 15;
const WEEKEND_PART_TIME = 25;
const SAME_DAY_CONFLICT = { affection: 14, trust: 14, suspicion: 25 };
const YANDERE_EXTREME_CHANCE = 95;
const YANDERE_INTERRUPTION_SUSPICION = 20;

type RenpySayLine = Extract<RenpyScriptLine, { kind: 'say' }>;
type RenpyShowLine = Extract<RenpyScriptLine, { kind: 'show' }>;
type RenpyPauseLine = Extract<RenpyScriptLine, { kind: 'pause' }>;
type RenpyAudioLine = Extract<RenpyScriptLine, { kind: 'audio' }>;
type RenpyAudioStopLine = Extract<RenpyScriptLine, { kind: 'audioStop' }>;
type RenpyAudioCommandLine = RenpyAudioLine | RenpyAudioStopLine;

export interface DialogueAudioCommand {
	index: number;
	line: RenpyAudioCommandLine;
}

export interface DialogueScriptState {
	line: RenpySayLine | null;
	pause: RenpyPauseLine | null;
	scene: string | null;
	show: RenpyShowLine | null;
	visibleCharacterId: CharacterId | null;
	transition: string | null;
	audioCommands: DialogueAudioCommand[];
	complete: boolean;
}

function cloneState<T>(value: T): T {
	return JSON.parse(JSON.stringify(value)) as T;
}

function clamp(value: number, min = 0, max = 100): number {
	return Math.max(min, Math.min(max, value));
}

function nextSeed(seed: number): number {
	return (seed * 1664525 + 1013904223) % 4294967296;
}

function randomFromSeed(seed: number): { seed: number; value: number } {
	const updatedSeed = nextSeed(seed);
	return { seed: updatedSeed, value: updatedSeed / 4294967296 };
}

function getDayIndex(day: SaveData['current_day']): number {
	return DAYS.indexOf(day);
}

function getCharacter(state: SaveData, characterId: CharacterId): CharacterState {
	return state.characters[characterId];
}

function updateExpressionStage(character: CharacterState): void {
	if (character.affection < EXPRESSION_THRESHOLDS[0]) {
		character.expression_stage = 0;
		return;
	}

	if (character.affection < EXPRESSION_THRESHOLDS[1]) {
		character.expression_stage = 1;
		return;
	}

	if (character.affection < EXPRESSION_THRESHOLDS[2]) {
		character.expression_stage = 2;
		return;
	}

	character.expression_stage = 3;
}

function flagExists(state: SaveData, flag: string): boolean {
	return state.flags.includes(flag);
}

function addFlag(state: SaveData, flag: string): void {
	if (!flagExists(state, flag)) {
		state.flags.push(flag);
	}
}

function formatWeekNumber(week: number): string {
	return String(week).padStart(2, '0');
}

function resolveEventFlag(state: SaveData, flag: string): string {
	return flag.replaceAll('{week}', formatWeekNumber(state.current_week));
}

function markSeenText(state: SaveData, textId: string): void {
	if (!state.seen_text_ids.includes(textId)) {
		state.seen_text_ids.push(textId);
	}
}

function addLog(state: SaveData, speaker: string, text: string, textId: string): void {
	const entry: DialogueLogEntry = {
		id: `${textId}_${state.dialogue_log.length + 1}`,
		week: state.current_week,
		day: state.current_day,
		slot: state.current_slot,
		speaker,
		text,
		text_id: textId
	};

	state.dialogue_log.push(entry);
	markSeenText(state, textId);
}

function setResultScreen(state: SaveData, title: string, body: string, textId: string): void {
	addLog(state, 'system', `${title}: ${body}`, textId);
	state.screen = {
		kind: 'result',
		title,
		body,
		textId
	};
}

function getCurrentEvent(state: SaveData, characterId: CharacterId): EventDefinition | undefined {
	return CHARACTER_EVENTS.find(
		(event) =>
			event.character_id === characterId &&
			event.available_days.includes(state.current_day) &&
			event.available_slots.includes(state.current_slot) &&
			event.required_flags.every((flag) => flagExists(state, resolveEventFlag(state, flag))) &&
			event.blocked_flags.every((flag) => !flagExists(state, resolveEventFlag(state, flag)))
	);
}

function getEventScriptLines(state: SaveData, event: EventDefinition): RenpyScriptLine[] {
	return getRenpyScene(state.current_week, state.current_day, event.scriptLabel).lines;
}

function getDialogueLineIndex(state: SaveData): number {
	if (state.screen.kind !== 'dialogue') return 0;
	return state.screen.lineIndex ?? 0;
}

function findNextInteractiveIndex(lines: RenpyScriptLine[], startIndex: number): number {
	return lines.findIndex((line, index) => index >= startIndex && (line.kind === 'say' || line.kind === 'pause'));
}

function isDialogueScriptComplete(state: SaveData, event: EventDefinition): boolean {
	return findNextInteractiveIndex(getEventScriptLines(state, event), getDialogueLineIndex(state)) === -1;
}

function getScriptSpeakerName(line: RenpySayLine): string {
	if (line.speaker === 'narrator') return 'Narrator';
	return CHARACTER_PROFILES[line.speaker].name;
}

export function getDialogueScriptState(state: SaveData): DialogueScriptState | null {
	if (state.screen.kind !== 'dialogue') return null;

	const event = getCurrentEvent(state, state.screen.characterId);
	if (!event) return null;
	const scriptLines = getEventScriptLines(state, event);

	const currentInteractiveIndex = findNextInteractiveIndex(scriptLines, getDialogueLineIndex(state));
	const complete = currentInteractiveIndex === -1;
	const activeLines = scriptLines.slice(0, complete ? scriptLines.length : currentInteractiveIndex + 1);
	const currentLine = complete ? null : scriptLines[currentInteractiveIndex];
	const line = currentLine?.kind === 'say' ? currentLine : null;
	const pause = currentLine?.kind === 'pause' ? currentLine : null;
	let scene: string | null = null;
	let show: RenpyShowLine | null = null;
	let visibleCharacterId: CharacterId | null = null;
	let transition: string | null = null;
	const audioCommands: DialogueAudioCommand[] = [];

	for (const [index, scriptLine] of activeLines.entries()) {
		if (scriptLine.kind === 'scene') {
			scene = scriptLine.background;
			transition = scriptLine.transition ?? transition;
		}
		if (scriptLine.kind === 'show') {
			visibleCharacterId = scriptLine.characterId;
			show = scriptLine;
			transition = scriptLine.transition ?? transition;
		}
		if (scriptLine.kind === 'hide') {
			if (visibleCharacterId === scriptLine.characterId) {
				visibleCharacterId = null;
				show = null;
			}
			transition = scriptLine.transition ?? transition;
		}
		if (scriptLine.kind === 'with') {
			transition = scriptLine.transition;
		}
		if (scriptLine.kind === 'audio' || scriptLine.kind === 'audioStop') {
			audioCommands.push({ index, line: scriptLine });
		}
	}

	return {
		line,
		pause,
		scene,
		show,
		visibleCharacterId,
		transition,
		audioCommands,
		complete
	};
}

function getAppointmentsForCharacter(state: SaveData, characterId: CharacterId): Appointment[] {
	return state.active_appointments.filter(
		(appointment) => appointment.character_id === characterId && appointment.status === 'planned'
	);
}

function getAppointmentsForSlot(state: SaveData): Appointment[] {
	return state.active_appointments.filter(
		(appointment) =>
			appointment.week === state.current_week &&
			appointment.day === state.current_day &&
			appointment.slot === state.current_slot &&
			appointment.status === 'planned'
	);
}

function applyCharacterDelta(state: SaveData, characterId: CharacterId, affectionDelta: number, trustDelta = 0): void {
	const character = getCharacter(state, characterId);
	character.affection = clamp(character.affection + affectionDelta);
	character.trust = clamp(character.trust + trustDelta);
	updateExpressionStage(character);
}

function getTrustMultiplier(trust: number): number {
	return 1 + (100 - trust) / 100;
}

function getTimeMultiplier(daysBeforeCancel: number): number {
	if (daysBeforeCancel >= 3) return 0.5;
	if (daysBeforeCancel === 2) return 0.7;
	if (daysBeforeCancel === 1) return 1.0;
	return 1.5;
}

function calculateDaysBeforeCancel(state: SaveData, appointment: Appointment): number {
	const currentDay = getDayIndex(state.current_day);
	const appointmentDay = getDayIndex(appointment.day);
	return Math.max(0, (appointment.week - state.current_week) * DAYS.length + appointmentDay - currentDay);
}

function resolveLoss(
	baseLoss: number,
	daysBeforeCancel: number,
	methodMult: number,
	trust: number
): number {
	const result = baseLoss * getTimeMultiplier(daysBeforeCancel) * methodMult * getTrustMultiplier(trust);
	return Math.round(result);
}

function createAppointment(state: SaveData, characterId: CharacterId, eventId: string): Appointment | null {
	const profile = CHARACTER_PROFILES[characterId];
	const createdOfferIds = state.active_appointments
		.filter((appointment) => appointment.character_id === characterId && appointment.week === state.current_week)
		.map((appointment) => appointment.created_by_event);
	const offer = profile.weekendOffers.find((item) => !createdOfferIds.includes(item.offerId));

	if (!offer) {
		return null;
	}

	const appointment: Appointment = {
		appointment_id: `w${formatWeekNumber(state.current_week)}_${offer.offerId}_${state.active_appointments.length + 1}`,
		character_id: characterId,
		week: state.current_week,
		day: offer.day,
		slot: offer.slot,
		status: 'planned',
		title: offer.title,
		description: offer.description,
		created_by_event: offer.offerId,
		cancel_method: null,
		days_before_cancel: null,
		lied_flag: false,
		discovered: false,
		conflict_processed: false
	};

	state.active_appointments.push(appointment);
	addFlag(state, `appointment_w${formatWeekNumber(state.current_week)}_${eventId}_${offer.offerId}`);

	return appointment;
}

function discoverLie(state: SaveData, appointment: Appointment, reason: string): void {
	if (appointment.discovered || !appointment.lied_flag) return;

	appointment.discovered = true;
	applyCharacterDelta(state, appointment.character_id, -30, -30);

	if (appointment.character_id === 'y') {
		state.y_suspicion = clamp(state.y_suspicion + 25);
	}

	addLog(
		state,
		CHARACTER_PROFILES[appointment.character_id].name,
		`${reason} 때문에 거짓말이 들통났다.`,
		`lie_discovered_${appointment.appointment_id}`
	);
}

function applySameDayConflict(state: SaveData, metCharacterId: CharacterId): void {
	const sameDayAppointments = state.active_appointments.filter(
		(appointment) =>
			appointment.week === state.current_week &&
			appointment.day === state.current_day &&
			appointment.character_id !== metCharacterId &&
			(appointment.status === 'cancelled' || appointment.status === 'no_show') &&
			!appointment.conflict_processed
	);

	for (const appointment of sameDayAppointments) {
		appointment.conflict_processed = true;
		applyCharacterDelta(state, appointment.character_id, -SAME_DAY_CONFLICT.affection, -SAME_DAY_CONFLICT.trust);

		if (appointment.character_id === 'y' || metCharacterId === 'y') {
			state.y_suspicion = clamp(state.y_suspicion + SAME_DAY_CONFLICT.suspicion);
		}

		if (appointment.lied_flag) {
			discoverLie(state, appointment, '같은 날 다른 사람을 만난 장면이 목격돼');
		}
	}
}

function markInteractionUsed(state: SaveData, characterId: CharacterId, event: EventDefinition): void {
	getCharacter(state, characterId).interacted_today = true;
	for (const flag of event.next_flags) {
		addFlag(state, resolveEventFlag(state, flag));
	}
}

function resolveCancelMethod(
	state: SaveData,
	characterId: CharacterId,
	appointmentId: string,
	method: 'direct' | 'messenger' | 'lie'
): SaveData {
	const next = cloneState(state);
	const appointment = next.active_appointments.find((item) => item.appointment_id === appointmentId);
	const event = getCurrentEvent(next, characterId);

	if (!appointment || !event) {
		return next;
	}

	const character = getCharacter(next, characterId);
	const repeatCount = character.repeat_cancel_count;
	const daysBeforeCancel = calculateDaysBeforeCancel(next, appointment);
	const cancelConfig = method === 'direct' ? DIRECT_CANCEL_BASE : MESSENGER_CANCEL_BASE;

	const affectionBase = cancelConfig.affection + repeatCount * 3;
	const trustBase = cancelConfig.trust + repeatCount * 5;
	const affectionLoss = resolveLoss(
		affectionBase,
		daysBeforeCancel,
		cancelConfig.methodMult,
		character.trust
	);
	const trustLoss = resolveLoss(trustBase, daysBeforeCancel, cancelConfig.methodMult, character.trust);

	appointment.status = 'cancelled';
	appointment.cancel_method = method === 'lie' ? 'messenger' : (method as CancelMethod);
	appointment.days_before_cancel = daysBeforeCancel;
	appointment.lied_flag = method === 'lie';

	applyCharacterDelta(next, characterId, -affectionLoss, -trustLoss);

	if (method === 'lie') {
		applyCharacterDelta(next, characterId, 0, -5);
	}

	character.repeat_cancel_count += 1;
	next.cancel_count += 1;
	markInteractionUsed(next, characterId, event);

	const methodLabel =
		method === 'direct' ? '직접 취소' : method === 'messenger' ? '메신저 취소' : '거짓말을 곁들인 메신저 취소';

	setResultScreen(
		next,
		`${CHARACTER_PROFILES[characterId].name} 약속 취소`,
		`${methodLabel}를 선택했다. 호감도 ${affectionLoss} / 신뢰 ${trustLoss} 손실.`,
		`cancel_${appointment.appointment_id}_${method}`
	);

	return next;
}

function resolveNoShow(state: SaveData, appointment: Appointment): void {
	const character = getCharacter(state, appointment.character_id);
	const affectionBase = NO_SHOW_BASE.affection + character.repeat_cancel_count * 3;
	const trustBase = NO_SHOW_BASE.trust + character.repeat_cancel_count * 5;
	const affectionLoss = resolveLoss(affectionBase, 0, NO_SHOW_BASE.methodMult, character.trust);
	const trustLoss = resolveLoss(trustBase, 0, NO_SHOW_BASE.methodMult, character.trust);

	appointment.status = 'no_show';
	appointment.cancel_method = 'no_show';
	appointment.days_before_cancel = 0;
	state.cancel_count += 1;
	character.repeat_cancel_count += 1;
	applyCharacterDelta(state, appointment.character_id, -affectionLoss, -trustLoss);

	addLog(
		state,
		CHARACTER_PROFILES[appointment.character_id].name,
		`${appointment.title}에 나타나지 않았다. 호감도 ${affectionLoss}, 신뢰 ${trustLoss} 손실.`,
		`no_show_${appointment.appointment_id}`
	);
}

function maybeTriggerYandereInterruption(state: SaveData, metCharacterId: CharacterId): void {
	if (metCharacterId === 'y') return;

	const y = getCharacter(state, 'y');
	if (!(y.affection >= 60 && y.trust <= 40)) return;

	const chance =
		y.affection >= 85 && y.trust <= 20
			? YANDERE_EXTREME_CHANCE
			: clamp(20 + Math.floor((y.affection - 60) * 1.5) - Math.floor((y.trust - 40) * 0.5), 0, 100);

	const randomResult = randomFromSeed(state.rng_seed);
	state.rng_seed = randomResult.seed;

	if (randomResult.value * 100 > chance) return;

	state.y_suspicion = clamp(state.y_suspicion + YANDERE_INTERRUPTION_SUSPICION);
	addLog(
		state,
		'Y',
		'갑작스럽게 나타나 대화를 끊어 버렸다. 분위기가 급격히 얼어붙는다.',
		`yandere_interrupt_${state.current_day}_${state.current_slot}`
	);

	for (const appointment of state.active_appointments) {
		if (appointment.character_id === 'y' && appointment.lied_flag && !appointment.discovered) {
			discoverLie(state, appointment, 'Y가 직접 현장에 나타나');
		}
	}
}

function getCurrentDaySlots(state: SaveData) {
	return DAY_SLOTS[state.current_day];
}

function advanceTime(state: SaveData): SaveData {
	const next = cloneState(state);
	const slots = getCurrentDaySlots(next);
	const currentSlotIndex = slots.indexOf(next.current_slot);

	if (currentSlotIndex < slots.length - 1) {
		next.current_slot = slots[currentSlotIndex + 1];
		next.screen = { kind: 'slot' };
		next.autosave_checkpoint = `w${formatWeekNumber(next.current_week)}:${next.current_day}:${next.current_slot}`;
		return next;
	}

	const currentDayIndex = getDayIndex(next.current_day);

	if (currentDayIndex === DAYS.length - 1) {
		if (next.current_week >= getLastScriptWeek()) {
			const ending = calculateEnding(next);
			next.ending = ending;
			next.screen = {
				kind: 'ending',
				ending,
				title: ENDING_COPY[ending].title,
				body: ENDING_COPY[ending].body
			};
			return next;
		}

		next.current_week += 1;
		next.current_day = DAYS[0];
		next.current_slot = DAY_SLOTS[next.current_day][0];
		for (const character of Object.values(next.characters)) {
			character.interacted_today = false;
		}
		next.screen = { kind: 'slot' };
		next.autosave_checkpoint = `w${formatWeekNumber(next.current_week)}:${next.current_day}:${next.current_slot}`;
		return next;
	}

	next.current_day = DAYS[currentDayIndex + 1];
	next.current_slot = DAY_SLOTS[next.current_day][0];

	for (const character of Object.values(next.characters)) {
		character.interacted_today = false;
	}

	next.screen = { kind: 'slot' };
	next.autosave_checkpoint = `w${formatWeekNumber(next.current_week)}:${next.current_day}:${next.current_slot}`;
	return next;
}

export function createInitialGameState(): SaveData {
	const characters = (['t', 'y', 's'] as CharacterId[]).reduce<Record<CharacterId, CharacterState>>(
		(accumulator, characterId) => {
			accumulator[characterId] = {
				id: characterId,
				affection: 0,
				trust: 50,
				interacted_today: false,
				repeat_cancel_count: 0,
				expression_stage: 0
			};
			return accumulator;
		},
		{} as Record<CharacterId, CharacterState>
	);

	return {
		current_week: 1,
		current_day: 'mon',
		current_slot: 'lunch',
		money: 60,
		y_suspicion: 0,
		cancel_count: 0,
		flags: [],
		seen_text_ids: [],
		autosave_checkpoint: 'w01:mon:lunch',
		active_appointments: [],
		characters,
		dialogue_log: [],
		skip_seen_text: false,
		screen: { kind: 'slot' },
		rng_seed: 17,
		ending: null
	};
}

export function getCurrentMomentLabel(state: SaveData): string {
	return `${state.current_week}주차 ${DAY_LABELS[state.current_day]} ${SLOT_LABELS[state.current_slot]}`;
}

export function getExpressionLabel(stage: number): string {
	return ['냉랭', '관심', '설렘', '몰입'][stage] ?? '냉랭';
}

export function getVisibleCharacterCards(state: SaveData) {
	return (Object.keys(state.characters) as CharacterId[]).map((characterId) => {
		const profile = CHARACTER_PROFILES[characterId];
		const character = state.characters[characterId];

		return {
			id: characterId,
			name: profile.name,
			archetype: profile.archetype,
			expression: getExpressionLabel(character.expression_stage),
			interactedToday: character.interacted_today
		};
	});
}

export function getSlotActions(state: SaveData): SlotAction[] {
	if (state.screen.kind !== 'slot') return [];

	const slotAppointments = getAppointmentsForSlot(state);

	if (state.current_day === 'sat' || state.current_day === 'sun') {
		const appointmentActions = slotAppointments.map<SlotAction>((appointment) => ({
			id: appointment.appointment_id,
			label: `${CHARACTER_PROFILES[appointment.character_id].name} - ${appointment.title}`,
			description: appointment.description,
			kind: 'appointment',
			characterId: appointment.character_id,
			appointmentId: appointment.appointment_id
		}));

		return [
			...appointmentActions,
			{
				id: 'part_time',
				label: '알바하기',
				description: slotAppointments.length > 0 ? '이 슬롯의 약속은 모두 노쇼 처리됩니다.' : '돈을 번다.',
				kind: 'part_time'
			}
		];
	}

	const characterActions = (Object.keys(state.characters) as CharacterId[])
		.filter((characterId) => !state.characters[characterId].interacted_today)
		.map((characterId) => {
			const event = getCurrentEvent(state, characterId);
			if (!event) return null;

			return {
				id: characterId,
				label: `${CHARACTER_PROFILES[characterId].name} 만나기`,
				description: event.title,
				kind: 'character' as const,
				characterId
			};
		})
		.filter(Boolean) as SlotAction[];

	return [
		...characterActions,
		{
			id: 'part_time',
			label: '알바하기',
			description: '이번 슬롯은 돈을 벌어 선물과 리스크 완충에 사용한다.',
			kind: 'part_time'
		}
	];
}

export function enterDialogue(state: SaveData, characterId: CharacterId): SaveData {
	const next = cloneState(state);
	const event = getCurrentEvent(next, characterId);

	if (!event) {
		return next;
	}

	next.screen = {
		kind: 'dialogue',
		characterId,
		eventId: event.event_id,
		lineIndex: 0
	};
	next.autosave_checkpoint = `w${formatWeekNumber(next.current_week)}:${next.current_day}:${next.current_slot}:dialogue:${characterId}`;
	return next;
}

export function getDialogueEvent(state: SaveData): EventDefinition | null {
	if (state.screen.kind !== 'dialogue') return null;
	return getCurrentEvent(state, state.screen.characterId) ?? null;
}

export function getDialogueChoices(state: SaveData): DialogueChoice[] {
	if (state.screen.kind !== 'dialogue') return [];
	const event = getCurrentEvent(state, state.screen.characterId);
	if (!event || !isDialogueScriptComplete(state, event)) return [];

	const appointmentCount = getAppointmentsForCharacter(state, state.screen.characterId).length;

	return [
		{
			id: 'ask_day',
			label: '오늘 어땠는지 묻기',
			description: '기본 호감도 상승, 일부 요일은 강한 이벤트로 이어진다.'
		},
		{
			id: 'weekend_plans',
			label: '주말 계획 묻기',
			description: '주말 약속을 생성하거나 힌트만 확인한다.'
		},
		{
			id: 'cancel_appointment',
			label: '약속 취소',
			description: appointmentCount > 0 ? '이미 잡힌 약속을 취소한다.' : '취소할 약속이 없다.',
			disabled: appointmentCount === 0
		},
		{
			id: 'give_gift',
			label: '선물 주기',
			description: `${CHARACTER_PROFILES[state.screen.characterId].gift.cost}원을 사용한다.`
		},
		{
			id: 'exit',
			label: '나가기',
			description: '대화를 짧게 마치고 슬롯을 종료한다.'
		}
	];
}

export function resolveDialogueChoice(state: SaveData, choiceId: DialogueChoiceId): SaveData {
	const next = cloneState(state);
	if (next.screen.kind !== 'dialogue') return next;

	const characterId = next.screen.characterId;
	const event = getCurrentEvent(next, characterId);
	if (!event) return next;
	if (!isDialogueScriptComplete(next, event)) return next;

	if (choiceId === 'cancel_appointment') {
		next.screen = {
			kind: 'cancel',
			characterId
		};
		next.autosave_checkpoint = `w${formatWeekNumber(next.current_week)}:${next.current_day}:${next.current_slot}:cancel:${characterId}`;
		return next;
	}

	if (choiceId === 'ask_day') {
		applyCharacterDelta(next, characterId, event.ask_day_affection, event.ask_day_trust);
		markInteractionUsed(next, characterId, event);
		setResultScreen(next, event.title, event.body, `ask_day_${event.event_id}`);
		return next;
	}

	if (choiceId === 'weekend_plans') {
		const appointment = createAppointment(next, characterId, event.event_id);
		markInteractionUsed(next, characterId, event);

		if (appointment) {
			setResultScreen(
				next,
				`${CHARACTER_PROFILES[characterId].name} 주말 제안`,
				`${DAY_LABELS[appointment.day]} ${SLOT_LABELS[appointment.slot]}에 "${appointment.title}" 약속이 생성됐다.`,
				`weekend_plan_${appointment.appointment_id}`
			);
		} else {
			setResultScreen(
				next,
				`${CHARACTER_PROFILES[characterId].name} 주말 계획`,
				'이미 제안 가능한 약속은 모두 잡혀 있다. 더 묻자 약간 경계하는 반응을 보였다.',
				`weekend_hint_${event.event_id}`
			);
		}

		return next;
	}

	if (choiceId === 'give_gift') {
		const gift = CHARACTER_PROFILES[characterId].gift;
		markInteractionUsed(next, characterId, event);

		if (next.money < gift.cost) {
			setResultScreen(
				next,
				`${CHARACTER_PROFILES[characterId].name} 선물 실패`,
				`돈이 부족해 ${gift.name}을 준비하지 못했다.`,
				`gift_fail_${event.event_id}`
			);
			return next;
		}

		next.money -= gift.cost;
		applyCharacterDelta(next, characterId, gift.affection, gift.trust);
		setResultScreen(
			next,
			`${CHARACTER_PROFILES[characterId].name} 선물`,
			`${gift.name}을 건넸다. 호감도 ${gift.affection}, 신뢰 ${gift.trust} 상승.`,
			`gift_${event.event_id}`
		);
		return next;
	}

	markInteractionUsed(next, characterId, event);
	setResultScreen(
		next,
		`${CHARACTER_PROFILES[characterId].name}와 짧은 대화`,
		'대화를 길게 이어 가지 않고 물러났다. 특별한 변화는 없지만 오늘의 기회는 끝났다.',
		`exit_${event.event_id}`
	);
	return next;
}

export function getCancelOptions(state: SaveData): CancelOption[] {
	if (state.screen.kind !== 'cancel') return [];

	return getAppointmentsForCharacter(state, state.screen.characterId).map((appointment) => ({
		appointmentId: appointment.appointment_id,
		label: `${DAY_LABELS[appointment.day]} ${SLOT_LABELS[appointment.slot]} - ${appointment.title}`,
		methods: [
			{
				id: 'direct',
				label: '직접 취소',
				description: '기본 손실이 가장 낮다.'
			},
			{
				id: 'messenger',
				label: '메신저 취소',
				description: '직접보다 더 큰 신뢰 손실이 발생한다.'
			},
			{
				id: 'lie',
				label: '거짓말하며 취소',
				description: '즉시 신뢰가 줄고, 나중에 들키면 큰 손실이 발생한다.'
			}
		]
	}));
}

export function resolveCancelChoice(
	state: SaveData,
	appointmentId: string,
	method: 'direct' | 'messenger' | 'lie'
): SaveData {
	if (state.screen.kind !== 'cancel') return state;
	return resolveCancelMethod(state, state.screen.characterId, appointmentId, method);
}

export function goBackToDialogue(state: SaveData): SaveData {
	const next = cloneState(state);
	if (next.screen.kind !== 'cancel') return next;
	const event = getCurrentEvent(next, next.screen.characterId);

	if (!event) {
		next.screen = { kind: 'slot' };
		return next;
	}

	next.screen = {
		kind: 'dialogue',
		characterId: next.screen.characterId,
		eventId: event.event_id,
		lineIndex: 0
	};
	return next;
}

export function advanceDialogueScript(state: SaveData): SaveData {
	const next = cloneState(state);
	if (next.screen.kind !== 'dialogue') return next;

	const event = getCurrentEvent(next, next.screen.characterId);
	if (!event) return next;
	const scriptLines = getEventScriptLines(next, event);

	const currentInteractiveIndex = findNextInteractiveIndex(scriptLines, getDialogueLineIndex(next));
	if (currentInteractiveIndex === -1) {
		next.screen.lineIndex = scriptLines.length;
		return next;
	}

	const currentLine = scriptLines[currentInteractiveIndex];
	if (currentLine.kind === 'say') {
		addLog(
			next,
			getScriptSpeakerName(currentLine),
			currentLine.text,
			`script_w${formatWeekNumber(next.current_week)}_${event.event_id}_${currentInteractiveIndex}`
		);
	}

	const nextInteractiveIndex = findNextInteractiveIndex(scriptLines, currentInteractiveIndex + 1);
	next.screen.lineIndex = nextInteractiveIndex === -1 ? scriptLines.length : nextInteractiveIndex;
	next.autosave_checkpoint = `w${formatWeekNumber(next.current_week)}:${next.current_day}:${next.current_slot}:dialogue:${next.screen.characterId}:line:${next.screen.lineIndex}`;
	return next;
}

export function resolveSlotAction(state: SaveData, action: SlotAction): SaveData {
	const next = cloneState(state);

	if (action.kind === 'character' && action.characterId) {
		return enterDialogue(next, action.characterId);
	}

	if (action.kind === 'part_time') {
		if (next.current_day === 'sat' || next.current_day === 'sun') {
			const appointments = getAppointmentsForSlot(next);
			for (const appointment of appointments) {
				resolveNoShow(next, appointment);
			}

			next.money += WEEKEND_PART_TIME;
			setResultScreen(
				next,
				'주말 알바',
				appointments.length > 0
					? `약속을 포기하고 알바를 선택했다. ${WEEKEND_PART_TIME}원을 벌었다.`
					: `${WEEKEND_PART_TIME}원을 벌었다.`,
				`part_time_${next.current_day}_${next.current_slot}`
			);
			return next;
		}

		next.money += WEEKDAY_PART_TIME;
		setResultScreen(
			next,
			'평일 알바',
			`${WEEKDAY_PART_TIME}원을 벌었다.`,
			`part_time_${next.current_day}_${next.current_slot}`
		);
		return next;
	}

	if (action.kind === 'appointment' && action.appointmentId && action.characterId) {
		const appointment = next.active_appointments.find((item) => item.appointment_id === action.appointmentId);
		if (!appointment) return next;

		const overlapping = getAppointmentsForSlot(next).filter(
			(item) => item.appointment_id !== appointment.appointment_id
		);
		for (const skipped of overlapping) {
			resolveNoShow(next, skipped);
		}

		appointment.status = 'fulfilled';
		applyCharacterDelta(next, action.characterId, 20, 5);
		maybeTriggerYandereInterruption(next, action.characterId);
		applySameDayConflict(next, action.characterId);

		setResultScreen(
			next,
			`${CHARACTER_PROFILES[action.characterId].name} 데이트`,
			`${appointment.title}를 무사히 진행했다. 호감도 20, 신뢰 5 상승.`,
			`date_${appointment.appointment_id}`
		);
		return next;
	}

	return next;
}

export function advanceAfterResult(state: SaveData): SaveData {
	if (state.screen.kind !== 'result') return state;
	return advanceTime(state);
}

export function restartGame(): SaveData {
	return createInitialGameState();
}

export function toggleSkipSeen(state: SaveData): SaveData {
	const next = cloneState(state);
	next.skip_seen_text = !next.skip_seen_text;
	return next;
}

export function calculateEnding(state: SaveData): EndingId {
	const t = state.characters.t.affection;
	const y = state.characters.y.affection;
	const s = state.characters.s.affection;
	const othersForT = Math.max(y, s);
	const othersForS = Math.max(t, y);
	const othersForY = Math.max(t, s);

	if (state.y_suspicion >= 80) return 'y_caught';
	if (state.cancel_count >= 3) return 'broken_promises';
	if (y >= 80 && state.y_suspicion >= 60 && state.y_suspicion <= 79) return 'y_possessive';
	if (t >= 80 && othersForT <= 40) return 't_true';
	if (s >= 80 && othersForS <= 40) return 's_true';
	if (y >= 80 && othersForY <= 30 && state.y_suspicion < 70) return 'y_true';
	if ([t, y, s].filter((value) => value >= 60).length >= 2 && state.y_suspicion < 50) return 'two_secret';
	return 'failure';
}

export function getVisibleAppointments(state: SaveData) {
	return state.active_appointments.map((appointment) => ({
		...appointment,
		dayLabel: DAY_LABELS[appointment.day],
		slotLabel: SLOT_LABELS[appointment.slot],
		characterName: CHARACTER_PROFILES[appointment.character_id].name
	}));
}

export function shouldCondenseText(state: SaveData, textId: string): boolean {
	return state.skip_seen_text && state.seen_text_ids.includes(textId);
}

export function getDebugSnapshot(state: SaveData) {
	return {
		week: state.current_week,
		day: state.current_day,
		slot: state.current_slot,
		money: state.money,
		y_suspicion: state.y_suspicion,
		cancel_count: state.cancel_count,
		ending: state.ending,
		characters: state.characters,
		appointments: state.active_appointments,
		flags: state.flags
	};
}
