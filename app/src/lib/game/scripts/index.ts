import { parseRenpyScript } from './renpy';
import type { RenpyScene } from './renpy';

type ScriptSourceMap = Record<string, string>;
type RenpySceneMap = Record<string, Record<string, Record<string, RenpyScene>>>;

const SCRIPT_MODULES = import.meta.glob('./[0-9][0-9]/*.rpy', {
	query: '?raw',
	import: 'default',
	eager: true
}) as ScriptSourceMap;

export function formatScriptWeek(week: number): string {
	return String(week).padStart(2, '0');
}

export const RENPY_SCENES: RenpySceneMap = Object.entries(SCRIPT_MODULES).reduce<RenpySceneMap>(
	(accumulator, [path, source]) => {
		const match = path.match(/^\.\/(\d{2})\/([a-z]+)\.rpy$/);
		if (!match) {
			throw new Error(`Ren'Py 스크립트 경로 규칙이 올바르지 않다: ${path}`);
		}

		const [, week, day] = match;
		accumulator[week] ??= {};
		accumulator[week][day] = parseRenpyScript(source);
		return accumulator;
	},
	{}
);

export const AVAILABLE_SCRIPT_WEEKS = Object.keys(RENPY_SCENES)
	.map((week) => Number(week))
	.sort((left, right) => left - right);

export function getLastScriptWeek(): number {
	if (AVAILABLE_SCRIPT_WEEKS.length === 0) {
		throw new Error('Ren\'Py 스크립트 주차 폴더를 찾을 수 없다.');
	}

	return AVAILABLE_SCRIPT_WEEKS[AVAILABLE_SCRIPT_WEEKS.length - 1];
}

export function getRenpyScene(week: number, day: string, label: string): RenpyScene {
	const weekKey = formatScriptWeek(week);
	const scene = RENPY_SCENES[weekKey]?.[day]?.[label];
	if (!scene) {
		throw new Error(`Ren'Py 스크립트 label을 찾을 수 없다: ${weekKey}/${day}.rpy:${label}`);
	}
	return scene;
}

export type { RenpyScriptLine } from './renpy';
