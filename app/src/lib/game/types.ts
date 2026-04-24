export type CharacterId = 't' | 'y' | 's';
export type DayId = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export type SlotId = 'lunch' | 'afterschool' | 'morning' | 'afternoon';
export type AppointmentStatus = 'planned' | 'cancelled' | 'fulfilled' | 'no_show';
export type CancelMethod = 'direct' | 'messenger' | 'no_show';
export type DialogueChoiceId = 'ask_day' | 'weekend_plans' | 'cancel_appointment' | 'give_gift' | 'exit';
export type ScreenKind = 'slot' | 'dialogue' | 'cancel' | 'result' | 'ending';
export type EndingId =
	| 't_true'
	| 's_true'
	| 'y_true'
	| 'two_secret'
	| 'y_caught'
	| 'y_possessive'
	| 'failure'
	| 'broken_promises';

export interface CharacterProfile {
	id: CharacterId;
	name: string;
	archetype: string;
	gift: {
		name: string;
		cost: number;
		affection: number;
		trust: number;
	};
	weekendOffers: WeekendOffer[];
}

export interface WeekendOffer {
	offerId: string;
	day: DayId;
	slot: SlotId;
	title: string;
	description: string;
}

export interface CharacterState {
	id: CharacterId;
	affection: number;
	trust: number;
	interacted_today: boolean;
	repeat_cancel_count: number;
	expression_stage: number;
}

export interface Appointment {
	appointment_id: string;
	character_id: CharacterId;
	week: number;
	day: DayId;
	slot: SlotId;
	status: AppointmentStatus;
	title: string;
	description: string;
	created_by_event: string;
	cancel_method: CancelMethod | null;
	days_before_cancel: number | null;
	lied_flag: boolean;
	discovered: boolean;
	conflict_processed: boolean;
}

export interface EventDefinition {
	event_id: string;
	character_id: CharacterId;
	available_days: DayId[];
	available_slots: SlotId[];
	required_flags: string[];
	blocked_flags: string[];
	title: string;
	body: string;
	ask_day_affection: number;
	ask_day_trust: number;
	scriptLabel: string;
	next_flags: string[];
}

export interface DialogueLogEntry {
	id: string;
	week: number;
	day: DayId;
	slot: SlotId;
	speaker: string;
	text: string;
	text_id: string;
}

export type UIScreen =
	| {
			kind: 'slot';
	  }
	| {
			kind: 'dialogue';
			characterId: CharacterId;
			eventId: string;
			lineIndex?: number;
	  }
	| {
			kind: 'cancel';
			characterId: CharacterId;
	  }
	| {
			kind: 'result';
			title: string;
			body: string;
			textId: string;
	  }
	| {
			kind: 'ending';
			ending: EndingId;
			title: string;
			body: string;
	  };

export interface SaveData {
	current_week: number;
	current_day: DayId;
	current_slot: SlotId;
	money: number;
	y_suspicion: number;
	cancel_count: number;
	flags: string[];
	seen_text_ids: string[];
	autosave_checkpoint: string;
	active_appointments: Appointment[];
	characters: Record<CharacterId, CharacterState>;
	dialogue_log: DialogueLogEntry[];
	skip_seen_text: boolean;
	screen: UIScreen;
	rng_seed: number;
	ending: EndingId | null;
}

export interface SlotAction {
	id: string;
	label: string;
	description: string;
	kind: 'character' | 'part_time' | 'appointment';
	characterId?: CharacterId;
	appointmentId?: string;
}

export interface DialogueChoice {
	id: DialogueChoiceId;
	label: string;
	description: string;
	disabled?: boolean;
}

export interface CancelOption {
	appointmentId: string;
	label: string;
	methods: Array<{
		id: 'direct' | 'messenger' | 'lie';
		label: string;
		description: string;
	}>;
}
