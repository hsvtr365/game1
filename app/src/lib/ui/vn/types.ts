import type { EndingId } from '$lib/game/types';

export interface ChoiceCard {
	id: string;
	label: string;
	description: string;
	disabled?: boolean;
	tone?: 'default' | 'danger' | 'muted';
}

export interface ChoiceGroup {
	id: string;
	label: string;
	description?: string;
	choices: ChoiceCard[];
}

export interface UiPreferences {
	audio: {
		masterVolume: number;
		bgmEnabled: boolean;
		sfxEnabled: boolean;
		voiceEnabled: boolean;
	};
	text: {
		textSpeed: number;
		autoSpeed: number;
		allowFullSkip: boolean;
	};
	ui: {
		uiScale: 'small' | 'medium' | 'large';
		dialogueOpacity: number;
		fontScale: 'small' | 'medium' | 'large';
		nameplateScale: 'small' | 'medium' | 'large';
		safeAreaPadding: number;
	};
	display: {
		fullscreen: boolean;
		aspectPolicy: 'contain' | 'cover' | 'letterbox';
		resolutionScale: 'low' | 'medium' | 'high';
	};
	mobile: {
		vibrationEnabled: boolean;
		resumePolicy: 'resume' | 'confirm' | 'title';
		notificationsEnabled: boolean;
		showBatteryNotice: boolean;
	};
	data: {
		autosaveEnabled: boolean;
	};
}

export interface UiMetrics {
	uiScale: number;
	bodyScale: number;
	nameScale: number;
	dialogueOpacity: number;
	safeAreaPadding: number;
}

export interface GalleryProgress {
	unlocked: string[];
}

export interface GalleryItemView {
	id: string;
	title: string;
	description: string;
	unlocked: boolean;
	assetPath: string;
	meta: string;
}

export interface GallerySectionView {
	id: 'cg' | 'ending' | 'event' | 'music' | 'profile';
	title: string;
	description: string;
	completionLabel: string;
	items: GalleryItemView[];
}

export interface ShopCard {
	id: string;
	title: string;
	description: string;
	unlocks: string;
	status: string;
}

export interface CreditLine {
	label: string;
	value: string;
}

export interface EndingAction {
	id: 'restart' | 'title' | 'gallery';
	label: string;
}

export interface EndingViewModel {
	ending: EndingId;
	title: string;
	body: string;
	assetPath: string;
}
