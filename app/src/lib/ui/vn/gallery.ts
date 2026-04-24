import { CHARACTER_EVENTS, ENDING_COPY } from '$lib/game/data';
import type { CharacterId, SaveData } from '$lib/game/types';
import { getCharacterProfilePath } from './character-assets';
import type { GalleryProgress, GallerySectionView } from './types';

const STORAGE_KEY = 'vn_gallery_progress_v1';

const GALLERY_CATALOG = {
	cg: [
		{ id: 'cg_t_sat_afternoon', title: 'T 주말 산책', description: '토요일 오후의 서점 거리 장면.', meta: '서점 / 산책', assetPath: '/assets/gallery/cg/t-sat-afternoon.webp' },
		{ id: 'cg_t_sun_afternoon', title: 'T 강변 데이트', description: '일요일 오후의 강변 벤치 장면.', meta: '강변 / 벤치', assetPath: '/assets/gallery/cg/t-sun-afternoon.webp' },
		{ id: 'cg_y_sat_afternoon', title: 'Y 영화 약속', description: '토요일 오후 극장 장면.', meta: '극장 / 영화', assetPath: '/assets/gallery/cg/y-sat-afternoon.webp' },
		{ id: 'cg_y_sun_morning', title: 'Y 이른 공원', description: '일요일 오전 공원 장면.', meta: '공원 / 이른 만남', assetPath: '/assets/gallery/cg/y-sun-morning.webp' },
		{ id: 'cg_s_sat_morning', title: 'S 브런치', description: '토요일 오전 브런치 장면.', meta: '카페 / 브런치', assetPath: '/assets/gallery/cg/s-sat-morning.webp' },
		{ id: 'cg_s_sun_morning', title: 'S 산책 데이트', description: '일요일 오전 이동 장면.', meta: '이동 / 산책', assetPath: '/assets/gallery/cg/s-sun-morning.webp' }
	],
	ending: Object.entries(ENDING_COPY).map(([endingId, copy]) => ({
		id: `ending_${endingId}`,
		title: copy.title,
		description: copy.body,
		meta: '엔딩 회상',
		assetPath: `/assets/gallery/endings/${endingId}.webp`
	})),
	event: CHARACTER_EVENTS.map((event) => ({
		id: `event_${event.event_id}`,
		title: event.title,
		description: event.body,
		meta: `${event.character_id.toUpperCase()} 이벤트`,
		assetPath: `/assets/gallery/events/${event.event_id}.webp`
	})),
	music: [
		{ id: 'music_title', title: 'Title Theme', description: '타이틀 화면 테마.', meta: 'BGM', assetPath: '/assets/audio/music/title-theme.webp' },
		{ id: 'music_weekday', title: 'Weekday Loop', description: '평일 루프용 기본 테마.', meta: 'BGM', assetPath: '/assets/audio/music/weekday-loop.webp' },
		{ id: 'music_weekend', title: 'Weekend Date', description: '주말 약속 장면 테마.', meta: 'BGM', assetPath: '/assets/audio/music/weekend-date.webp' },
		{ id: 'music_tension', title: 'Hidden Pressure', description: '의심치 상승 구간의 긴장 테마.', meta: 'BGM', assetPath: '/assets/audio/music/tension.webp' },
		{ id: 'music_truth', title: 'True Route', description: '개별 True Ending용 테마.', meta: 'BGM', assetPath: '/assets/audio/music/true-route.webp' },
		{ id: 'music_secret', title: 'Secret Route', description: '비정상 엔딩 및 비밀 루트 테마.', meta: 'BGM', assetPath: '/assets/audio/music/secret-route.webp' }
	],
	profile: (['t', 'y', 's'] as CharacterId[]).map((characterId) => ({
		id: `profile_${characterId}`,
		title: `${characterId.toUpperCase()} 프로필`,
		description: `${characterId.toUpperCase()}의 성향과 진행 메모.`,
		meta: '프로필',
		assetPath: getCharacterProfilePath(characterId)
	}))
};

function unique(values: string[]): string[] {
	return [...new Set(values)];
}

export function loadGalleryProgress(): GalleryProgress {
	if (typeof localStorage === 'undefined') {
		return { unlocked: [] };
	}

	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) {
			return { unlocked: ['music_title'] };
		}

		const parsed = JSON.parse(raw) as GalleryProgress;
		return {
			unlocked: unique(parsed.unlocked ?? ['music_title'])
		};
	} catch {
		return { unlocked: ['music_title'] };
	}
}

export function saveGalleryProgress(progress: GalleryProgress): void {
	if (typeof localStorage === 'undefined') return;
	localStorage.setItem(STORAGE_KEY, JSON.stringify({ unlocked: unique(progress.unlocked) }));
}

export function clearGalleryProgress(): void {
	if (typeof localStorage === 'undefined') return;
	localStorage.removeItem(STORAGE_KEY);
}

export function mergeGalleryProgress(current: GalleryProgress, unlockIds: string[]): GalleryProgress {
	return {
		unlocked: unique([...current.unlocked, ...unlockIds])
	};
}

function getCharacterSeenCount(state: SaveData, characterId: CharacterId): number {
	return state.flags.filter((flag) => flag.startsWith(`seen_${characterId}_`)).length;
}

export function deriveGalleryUnlocks(state: SaveData): string[] {
	const unlocks = ['music_title'];

	for (const appointment of state.active_appointments) {
		if (appointment.status === 'fulfilled') {
			unlocks.push(`cg_${appointment.created_by_event}`);
			unlocks.push('music_weekend');
		}
	}

	for (const event of CHARACTER_EVENTS) {
		const seenFlag = `seen_${event.character_id}_${event.available_days[0]}`;
		if (state.flags.includes(seenFlag) || state.seen_text_ids.includes(`ask_day_${event.event_id}`)) {
			unlocks.push(`event_${event.event_id}`);
			unlocks.push('music_weekday');
			unlocks.push(`profile_${event.character_id}`);
		}
	}

	if (state.y_suspicion > 0 || state.seen_text_ids.some((textId) => textId.startsWith('yandere_interrupt_'))) {
		unlocks.push('music_tension');
	}

	if (state.ending) {
		unlocks.push(`ending_${state.ending}`);
		if (state.ending === 't_true' || state.ending === 's_true' || state.ending === 'y_true') {
			unlocks.push('music_truth');
		} else {
			unlocks.push('music_secret');
		}
	}

	for (const characterId of ['t', 'y', 's'] as CharacterId[]) {
		if (getCharacterSeenCount(state, characterId) > 0 || state.characters[characterId].affection >= 60) {
			unlocks.push(`profile_${characterId}`);
		}
	}

	return unique(unlocks);
}

function buildSection<T extends { id: string; title: string; description: string; meta: string; assetPath: string }>(
	id: GallerySectionView['id'],
	title: string,
	description: string,
	items: T[],
	unlockedIds: string[]
): GallerySectionView {
	const unlockedCount = items.filter((item) => unlockedIds.includes(item.id)).length;

	return {
		id,
		title,
		description,
		completionLabel: `${unlockedCount} / ${items.length}`,
		items: items.map((item) => ({
			id: item.id,
			title: item.title,
			description: item.description,
			unlocked: unlockedIds.includes(item.id),
			assetPath: item.assetPath,
			meta: item.meta
		}))
	};
}

export function buildGallerySections(progress: GalleryProgress): GallerySectionView[] {
	const unlockedIds = unique(progress.unlocked);

	return [
		buildSection('cg', 'CG', '주말 데이트와 주요 장면을 모아 둔다.', GALLERY_CATALOG.cg, unlockedIds),
		buildSection('ending', '엔딩', '고정 8종 엔딩 회상 목록이다.', GALLERY_CATALOG.ending, unlockedIds),
		buildSection('event', '이벤트', '평일 이벤트와 회상 장면을 확인한다.', GALLERY_CATALOG.event, unlockedIds),
		buildSection('music', '음악', 'BGM 및 사운드 카탈로그.', GALLERY_CATALOG.music, unlockedIds),
		buildSection('profile', '프로필', '캐릭터 진행 상태에 따라 열리는 프로필 정보.', GALLERY_CATALOG.profile, unlockedIds)
	];
}
