import { Capacitor } from '@capacitor/core';
import {
	CapacitorSQLite,
	SQLiteConnection,
	type SQLiteDBConnection
} from '@capacitor-community/sqlite';
import { browser } from '$app/environment';
import { DAY_LABELS, SLOT_LABELS } from '$lib/game/data';
import type { EndingId, SaveData, ScreenKind } from '$lib/game/types';

const sqlite = new SQLiteConnection(CapacitorSQLite);
const DB_NAME = 'vn_game';
const DB_VERSION = 1;
const AUTOSAVE_SLOT = 'autosave';
export const MANUAL_SAVE_SLOTS = ['manual_1', 'manual_2', 'manual_3', 'manual_4', 'manual_5', 'manual_6'] as const;
export type SaveSlotId = typeof AUTOSAVE_SLOT | (typeof MANUAL_SAVE_SLOTS)[number];

export interface SaveSlotSummary {
	slot: SaveSlotId;
	label: string;
	kind: 'autosave' | 'manual';
	empty: boolean;
	updatedAt: string | null;
	checkpoint: string | null;
	summary: string;
	dayLabel: string | null;
	slotLabel: string | null;
	money: number | null;
	pendingAppointments: number | null;
	ending: EndingId | null;
	screenKind: ScreenKind | null;
}

let webStoreReady = false;
let schemaReady = false;

export function getPlatform(): string {
	return Capacitor.getPlatform();
}

async function ensureWebElements(): Promise<void> {
	if (!browser || getPlatform() !== 'web') return;

	const { defineCustomElements: defineJeepSqlite } = await import('jeep-sqlite/loader');
	const { applyPolyfills, defineCustomElements: definePwaElements } = await import('@ionic/pwa-elements/loader');

	await applyPolyfills();
	definePwaElements(window);
	defineJeepSqlite(window);

	const existingElement = document.querySelector('jeep-sqlite');
	const jeepSqlite = existingElement ?? document.createElement('jeep-sqlite');

	if (!jeepSqlite.getAttribute('wasmpath')) {
		jeepSqlite.setAttribute('wasmpath', '/assets');
	}

	if (!existingElement) {
		document.body.appendChild(jeepSqlite);
	}

	await customElements.whenDefined('jeep-sqlite');
}

export async function initializeSQLite(): Promise<void> {
	if (!browser) return;

	if (getPlatform() === 'web' && !webStoreReady) {
		await ensureWebElements();
		await sqlite.initWebStore();
		webStoreReady = true;
	}
}

async function openDatabase(): Promise<SQLiteDBConnection> {
	await initializeSQLite();

	const consistency = (await sqlite.checkConnectionsConsistency()).result;
	const hasConnection = (await sqlite.isConnection(DB_NAME, false)).result;

	const db =
		consistency && hasConnection
			? await sqlite.retrieveConnection(DB_NAME, false)
			: await sqlite.createConnection(DB_NAME, false, 'no-encryption', DB_VERSION, false);

	await db.open();
	return db;
}

async function closeDatabase(db: SQLiteDBConnection): Promise<void> {
	await db.close();
	await sqlite.closeConnection(DB_NAME, false);
}

function getSlotLabel(slot: SaveSlotId): string {
	if (slot === AUTOSAVE_SLOT) return '오토세이브';
	const index = MANUAL_SAVE_SLOTS.indexOf(slot as (typeof MANUAL_SAVE_SLOTS)[number]) + 1;
	return `수동 슬롯 ${index}`;
}

function buildEmptySummary(slot: SaveSlotId): SaveSlotSummary {
	return {
		slot,
		label: getSlotLabel(slot),
		kind: slot === AUTOSAVE_SLOT ? 'autosave' : 'manual',
		empty: true,
		updatedAt: null,
		checkpoint: null,
		summary: '저장 데이터가 없다.',
		dayLabel: null,
		slotLabel: null,
		money: null,
		pendingAppointments: null,
		ending: null,
		screenKind: null
	};
}

function buildSummary(slot: SaveSlotId, payload: SaveData, updatedAt: string): SaveSlotSummary {
	const pendingAppointments = payload.active_appointments.filter((appointment) => appointment.status === 'planned').length;

	return {
		slot,
		label: getSlotLabel(slot),
		kind: slot === AUTOSAVE_SLOT ? 'autosave' : 'manual',
		empty: false,
		updatedAt,
		checkpoint: payload.autosave_checkpoint,
		summary: payload.ending
			? `${payload.current_week}주차 ${DAY_LABELS[payload.current_day]} ${SLOT_LABELS[payload.current_slot]} / 엔딩 ${payload.ending}`
			: `${payload.current_week}주차 ${DAY_LABELS[payload.current_day]} ${SLOT_LABELS[payload.current_slot]} / 소지금 ${payload.money}원 / 예약 ${pendingAppointments}건`,
		dayLabel: DAY_LABELS[payload.current_day],
		slotLabel: SLOT_LABELS[payload.current_slot],
		money: payload.money,
		pendingAppointments,
		ending: payload.ending,
		screenKind: payload.screen.kind
	};
}

function normalizeSaveData(payload: SaveData): SaveData {
	const raw = payload as SaveData & { current_week?: number };
	const currentWeek = raw.current_week ?? 1;

	return {
		...payload,
		current_week: currentWeek,
		active_appointments: payload.active_appointments.map((appointment) => ({
			...appointment,
			week: appointment.week ?? currentWeek
		})),
		dialogue_log: payload.dialogue_log.map((entry) => ({
			...entry,
			week: entry.week ?? currentWeek
		}))
	};
}

async function saveSlot(slot: SaveSlotId, payload: SaveData): Promise<void> {
	await ensureGameStorage();

	const db = await openDatabase();
	await db.run(
		`INSERT OR REPLACE INTO game_saves (slot, payload, updated_at) VALUES (?, ?, ?);`,
		[slot, JSON.stringify(payload), new Date().toISOString()]
	);

	if (getPlatform() === 'web') {
		await sqlite.saveToStore(DB_NAME);
	}

	await closeDatabase(db);
}

export async function ensureGameStorage(): Promise<void> {
	if (schemaReady) return;

	const db = await openDatabase();

	await db.execute(`
		CREATE TABLE IF NOT EXISTS bootstrap_meta (
			key TEXT PRIMARY KEY NOT NULL,
			value TEXT NOT NULL
		);
		CREATE TABLE IF NOT EXISTS game_saves (
			slot TEXT PRIMARY KEY NOT NULL,
			payload TEXT NOT NULL,
			updated_at TEXT NOT NULL
		);
	`);

	await db.run(
		`INSERT OR REPLACE INTO bootstrap_meta (key, value) VALUES (?, ?);`,
		['schema_initialized_at', new Date().toISOString()]
	);

	if (getPlatform() === 'web') {
		await sqlite.saveToStore(DB_NAME);
	}

	await closeDatabase(db);
	schemaReady = true;
}

export async function saveAutosave(payload: SaveData): Promise<void> {
	await saveSlot(AUTOSAVE_SLOT, payload);
}

export async function loadSaveSlot(slot: SaveSlotId): Promise<SaveData | null> {
	await ensureGameStorage();

	const db = await openDatabase();
	const result = await db.query(`SELECT payload FROM game_saves WHERE slot = ?;`, [slot]);
	await closeDatabase(db);

	const row = result.values?.[0];
	if (!row?.payload) {
		return null;
	}

	return normalizeSaveData(JSON.parse(String(row.payload)) as SaveData);
}

export async function loadAutosave(): Promise<SaveData | null> {
	return loadSaveSlot(AUTOSAVE_SLOT);
}

export async function saveManualSlot(slot: (typeof MANUAL_SAVE_SLOTS)[number], payload: SaveData): Promise<void> {
	await saveSlot(slot, payload);
}

export async function deleteSaveSlot(slot: SaveSlotId): Promise<void> {
	await ensureGameStorage();

	const db = await openDatabase();
	await db.run(`DELETE FROM game_saves WHERE slot = ?;`, [slot]);

	if (getPlatform() === 'web') {
		await sqlite.saveToStore(DB_NAME);
	}

	await closeDatabase(db);
}

export async function clearAutosave(): Promise<void> {
	await deleteSaveSlot(AUTOSAVE_SLOT);
}

export async function clearAllSaves(): Promise<void> {
	await ensureGameStorage();

	const db = await openDatabase();
	await db.run(`DELETE FROM game_saves;`, []);

	if (getPlatform() === 'web') {
		await sqlite.saveToStore(DB_NAME);
	}

	await closeDatabase(db);
}

export async function listSaveSlots(): Promise<SaveSlotSummary[]> {
	await ensureGameStorage();

	const db = await openDatabase();
	const result = await db.query(`SELECT slot, payload, updated_at FROM game_saves;`, []);
	await closeDatabase(db);

	const summaries = new Map<SaveSlotId, SaveSlotSummary>();

	for (const row of result.values ?? []) {
		const slot = String(row.slot) as SaveSlotId;
		const payload = normalizeSaveData(JSON.parse(String(row.payload)) as SaveData);
		summaries.set(slot, buildSummary(slot, payload, String(row.updated_at)));
	}

	const orderedSlots: SaveSlotId[] = [AUTOSAVE_SLOT, ...MANUAL_SAVE_SLOTS];
	return orderedSlots.map((slot) => summaries.get(slot) ?? buildEmptySummary(slot));
}
