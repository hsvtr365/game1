import type { CharacterId, SaveData } from '$lib/game/types';

export type CharacterSpritePosition = 'center' | 'left' | 'right' | 'left-center' | 'right-center';
export type CharacterSpriteRenderMode = 'layered' | 'legacy';

export interface CharacterAppearance {
	characterId: CharacterId;
	assetId: string;
	outfitName: string;
	outfitStateCode: number;
	faceConceptCode: string;
	moodCode: string;
	position: CharacterSpritePosition;
	renderMode: CharacterSpriteRenderMode;
	height: number;
}

export interface CharacterAppearanceOverride {
	outfitName?: string;
	outfitStateCode?: number;
	faceConceptCode?: string;
	moodCode?: string;
	position?: CharacterSpritePosition | string | null;
	renderMode?: CharacterSpriteRenderMode;
}

interface CharacterAssetConfig {
	assetId: string;
	defaultOutfit: string;
	height: number;
	position: CharacterSpritePosition;
	faceConceptCode: string;
	moodsByExpressionStage: [string, string, string, string];
	cancelMood: string;
}

const CHARACTER_ASSETS: Record<CharacterId, CharacterAssetConfig> = {
	t: {
		assetId: 'hajeong-001',
		defaultOutfit: 'normal',
		height: 191,
		position: 'center',
		faceConceptCode: 'normal',
		moodsByExpressionStage: ['calm', 'smile', 'shy', 'bright'],
		cancelMood: 'serious'
	},
	y: {
		assetId: 'keon-001',
		defaultOutfit: 'shirt_white',
		height: 191,
		position: 'center',
		faceConceptCode: 'normal',
		moodsByExpressionStage: ['calm', 'smile', 'blush', 'bright'],
		cancelMood: 'frown'
	},
	s: {
		assetId: 'sinwoo-001',
		defaultOutfit: 'white_shirt1',
		height: 191,
		position: 'center',
		faceConceptCode: 'normal',
		moodsByExpressionStage: ['calm', 'smile', 'smile_blush', 'bright'],
		cancelMood: 'angry'
	}
};

function clampExpressionStage(stage: number): 0 | 1 | 2 | 3 {
	if (stage <= 0) return 0;
	if (stage === 1) return 1;
	if (stage === 2) return 2;
	return 3;
}

function resolvePosition(position: CharacterAppearanceOverride['position'], fallback: CharacterSpritePosition) {
	if (
		position === 'center' ||
		position === 'left' ||
		position === 'right' ||
		position === 'left-center' ||
		position === 'right-center'
	) {
		return position;
	}

	return fallback;
}

export function getCharacterAssetConfig(characterId: CharacterId): CharacterAssetConfig {
	return CHARACTER_ASSETS[characterId];
}

export function getCharacterProfilePath(characterId: CharacterId): string {
	const config = getCharacterAssetConfig(characterId);
	return `/assets/images/${config.assetId}/${config.assetId}_profile.png`;
}

export function getCharacterAppearance(
	characterId: CharacterId,
	state: SaveData,
	override: CharacterAppearanceOverride | null = null
): CharacterAppearance {
	const config = getCharacterAssetConfig(characterId);
	const character = state.characters[characterId];
	const stage = clampExpressionStage(character.expression_stage);
	const moodCode = state.screen.kind === 'cancel' ? config.cancelMood : config.moodsByExpressionStage[stage];

	return {
		characterId,
		assetId: config.assetId,
		outfitName: override?.outfitName ?? config.defaultOutfit,
		outfitStateCode: override?.outfitStateCode ?? 0,
		faceConceptCode: override?.faceConceptCode ?? config.faceConceptCode,
		moodCode: override?.moodCode ?? moodCode,
		position: resolvePosition(override?.position, config.position),
		renderMode: override?.renderMode ?? 'layered',
		height: config.height
	};
}
