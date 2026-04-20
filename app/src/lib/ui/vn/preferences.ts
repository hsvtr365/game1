import { browser } from '$app/environment';
import type { UiMetrics, UiPreferences } from './types';

const STORAGE_KEY = 'vn_ui_preferences_v1';

export const DEFAULT_UI_PREFERENCES: UiPreferences = {
	audio: {
		masterVolume: 80,
		bgmEnabled: true,
		sfxEnabled: true,
		voiceEnabled: true
	},
	text: {
		textSpeed: 60,
		autoSpeed: 55,
		allowFullSkip: false
	},
	ui: {
		uiScale: 'medium',
		dialogueOpacity: 88,
		fontScale: 'medium',
		nameplateScale: 'medium',
		safeAreaPadding: 14
	},
	display: {
		fullscreen: false,
		aspectPolicy: 'letterbox',
		resolutionScale: 'high'
	},
	mobile: {
		vibrationEnabled: true,
		resumePolicy: 'confirm',
		notificationsEnabled: false,
		showBatteryNotice: true
	},
	data: {
		autosaveEnabled: true
	}
};

function clonePreferences(value: UiPreferences): UiPreferences {
	return JSON.parse(JSON.stringify(value)) as UiPreferences;
}

export function loadUiPreferences(): UiPreferences {
	if (!browser) {
		return clonePreferences(DEFAULT_UI_PREFERENCES);
	}

	try {
		const raw = window.localStorage.getItem(STORAGE_KEY);
		if (!raw) {
			return clonePreferences(DEFAULT_UI_PREFERENCES);
		}

		const parsed = JSON.parse(raw) as Partial<UiPreferences>;
		return {
			audio: { ...DEFAULT_UI_PREFERENCES.audio, ...parsed.audio },
			text: { ...DEFAULT_UI_PREFERENCES.text, ...parsed.text },
			ui: { ...DEFAULT_UI_PREFERENCES.ui, ...parsed.ui },
			display: { ...DEFAULT_UI_PREFERENCES.display, ...parsed.display },
			mobile: { ...DEFAULT_UI_PREFERENCES.mobile, ...parsed.mobile },
			data: { ...DEFAULT_UI_PREFERENCES.data, ...parsed.data }
		};
	} catch {
		return clonePreferences(DEFAULT_UI_PREFERENCES);
	}
}

export function saveUiPreferences(value: UiPreferences): void {
	if (!browser) return;
	window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
}

export function clearUiPreferences(): void {
	if (!browser) return;
	window.localStorage.removeItem(STORAGE_KEY);
}

function resolveScale(size: 'small' | 'medium' | 'large', values: Record<'small' | 'medium' | 'large', number>) {
	return values[size];
}

export function getUiMetrics(preferences: UiPreferences): UiMetrics {
	return {
		uiScale: resolveScale(preferences.ui.uiScale, {
			small: 0.92,
			medium: 1,
			large: 1.08
		}),
		bodyScale: resolveScale(preferences.ui.fontScale, {
			small: 0.94,
			medium: 1,
			large: 1.08
		}),
		nameScale: resolveScale(preferences.ui.nameplateScale, {
			small: 0.9,
			medium: 1,
			large: 1.1
		}),
		dialogueOpacity: preferences.ui.dialogueOpacity / 100,
		safeAreaPadding: preferences.ui.safeAreaPadding
	};
}
