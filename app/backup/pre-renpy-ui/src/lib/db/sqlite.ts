import { Capacitor } from '@capacitor/core';
import {
	CapacitorSQLite,
	SQLiteConnection,
	type SQLiteDBConnection
} from '@capacitor-community/sqlite';
import { browser } from '$app/environment';
import type { SaveData } from '$lib/game/types';

const sqlite = new SQLiteConnection(CapacitorSQLite);
const DB_NAME = 'vn_game';
const DB_VERSION = 1;
const AUTOSAVE_SLOT = 'autosave';

let webStoreReady = false;
let schemaReady = false;

export function getPlatform(): string {
	return Capacitor.getPlatform();
}

async function ensureWebElements(): Promise<void> {
	if (!browser || getPlatform() !== 'web') return;

	const { applyPolyfills, defineCustomElements } = await import('jeep-sqlite/loader');
	const { defineCustomElements: definePwaElements } = await import('@ionic/pwa-elements/loader');

	await applyPolyfills();
	definePwaElements(window);
	defineCustomElements(window);

	if (!document.querySelector('jeep-sqlite')) {
		document.body.appendChild(document.createElement('jeep-sqlite'));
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
	await ensureGameStorage();

	const db = await openDatabase();
	await db.run(
		`INSERT OR REPLACE INTO game_saves (slot, payload, updated_at) VALUES (?, ?, ?);`,
		[AUTOSAVE_SLOT, JSON.stringify(payload), new Date().toISOString()]
	);

	if (getPlatform() === 'web') {
		await sqlite.saveToStore(DB_NAME);
	}

	await closeDatabase(db);
}

export async function loadAutosave(): Promise<SaveData | null> {
	await ensureGameStorage();

	const db = await openDatabase();
	const result = await db.query(`SELECT payload FROM game_saves WHERE slot = ?;`, [AUTOSAVE_SLOT]);
	await closeDatabase(db);

	const row = result.values?.[0];
	if (!row?.payload) {
		return null;
	}

	return JSON.parse(String(row.payload)) as SaveData;
}

export async function clearAutosave(): Promise<void> {
	await ensureGameStorage();

	const db = await openDatabase();
	await db.run(`DELETE FROM game_saves WHERE slot = ?;`, [AUTOSAVE_SLOT]);

	if (getPlatform() === 'web') {
		await sqlite.saveToStore(DB_NAME);
	}

	await closeDatabase(db);
}
