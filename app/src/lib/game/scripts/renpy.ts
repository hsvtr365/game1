import type { CharacterId } from '../types';

export type RenpyAudioChannel = 'music' | 'sound' | 'voice' | 'audio' | string;

export type RenpyScriptLine =
	| {
			kind: 'scene';
			background: string;
			transition: string | null;
	  }
	| {
			kind: 'show';
			characterId: CharacterId;
			outfitName: string;
			outfitStateCode: number;
			faceConceptCode: string;
			moodCode: string;
			position: string | null;
			transition: string | null;
	  }
	| {
			kind: 'hide';
			characterId: CharacterId;
			transition: string | null;
	  }
	| {
			kind: 'with';
			transition: string;
	  }
	| {
			kind: 'audio';
			action: 'play' | 'queue';
			channel: RenpyAudioChannel;
			sources: string[];
			fadein: number | null;
			fadeout: number | null;
			loop: boolean | null;
			volume: number | null;
			ifChanged: boolean;
	  }
	| {
			kind: 'audioStop';
			channel: RenpyAudioChannel;
			fadeout: number | null;
	  }
	| {
			kind: 'pause';
			duration: number | null;
	  }
	| {
			kind: 'say';
			speaker: CharacterId | 'narrator';
			text: string;
	  }
	| {
			kind: 'return';
	  };

export interface RenpyScene {
	label: string;
	lines: RenpyScriptLine[];
}

const CHARACTER_IDS = new Set<CharacterId>(['t', 'y', 's']);

function isCharacterId(value: string): value is CharacterId {
	return CHARACTER_IDS.has(value as CharacterId);
}

function parseQuotedText(raw: string): string {
	return raw.replace(/\\"/g, '"').replace(/\\n/g, '\n');
}

function parseNumber(value: string, rawLine: string): number {
	const parsed = Number(value);
	if (!Number.isFinite(parsed)) {
		throw new Error(`Ren'Py 숫자 값을 해석할 수 없다: ${rawLine}`);
	}
	return parsed;
}

function stripInlineTransition(line: string): { statement: string; transition: string | null } {
	const match = line.match(/^(.*?)\s+with\s+([A-Za-z_][A-Za-z0-9_]*(?:\([^)]*\))?|None)$/);
	if (!match) {
		return { statement: line, transition: null };
	}

	return {
		statement: match[1].trim(),
		transition: match[2]
	};
}

function parseAudioSources(raw: string, rawLine: string): { sources: string[]; clauses: string } {
	const listMatch = raw.match(/^\[\s*(.*?)\s*\]\s*(.*)$/);
	if (listMatch) {
		const sources = [...listMatch[1].matchAll(/"([^"]+)"/g)].map((match) => parseQuotedText(match[1]));
		if (sources.length === 0) {
			throw new Error(`Ren'Py 오디오 목록을 해석할 수 없다: ${rawLine}`);
		}
		return { sources, clauses: listMatch[2].trim() };
	}

	const quotedMatch = raw.match(/^"([^"]+)"\s*(.*)$/);
	if (quotedMatch) {
		return {
			sources: [parseQuotedText(quotedMatch[1])],
			clauses: quotedMatch[2].trim()
		};
	}

	const nameMatch = raw.match(/^([A-Za-z_][A-Za-z0-9_.-]*)\s*(.*)$/);
	if (nameMatch) {
		return {
			sources: [nameMatch[1]],
			clauses: nameMatch[2].trim()
		};
	}

	throw new Error(`Ren'Py 오디오 대상을 해석할 수 없다: ${rawLine}`);
}

function parseAudioClauses(clauses: string, rawLine: string) {
	const tokens = clauses ? clauses.split(/\s+/) : [];
	let fadein: number | null = null;
	let fadeout: number | null = null;
	let loop: boolean | null = null;
	let volume: number | null = null;
	let ifChanged = false;

	for (let index = 0; index < tokens.length; index += 1) {
		const token = tokens[index];

		if (token === 'fadein' || token === 'fadeout' || token === 'volume') {
			const value = tokens[index + 1];
			if (value === undefined) {
				throw new Error(`Ren'Py 오디오 ${token} 값을 찾을 수 없다: ${rawLine}`);
			}
			if (token === 'fadein') fadein = parseNumber(value, rawLine);
			if (token === 'fadeout') fadeout = parseNumber(value, rawLine);
			if (token === 'volume') volume = parseNumber(value, rawLine);
			index += 1;
			continue;
		}

		if (token === 'loop') {
			loop = true;
			continue;
		}

		if (token === 'noloop') {
			loop = false;
			continue;
		}

		if (token === 'if_changed') {
			ifChanged = true;
			continue;
		}

		throw new Error(`지원하지 않는 Ren'Py 오디오 절: ${token}`);
	}

	return { fadein, fadeout, loop, volume, ifChanged };
}

function parseLine(rawLine: string): RenpyScriptLine | null {
	const line = rawLine.trim();
	if (!line || line.startsWith('#')) return null;

	const pauseMatch = line.match(/^pause(?:\s+([0-9]+(?:\.[0-9]+)?))?$/);
	if (pauseMatch) {
		return {
			kind: 'pause',
			duration: pauseMatch[1] ? parseNumber(pauseMatch[1], line) : null
		};
	}

	const withMatch = line.match(/^with\s+([A-Za-z_][A-Za-z0-9_]*(?:\([^)]*\))?|None)$/);
	if (withMatch) {
		return { kind: 'with', transition: withMatch[1] };
	}

	const stopMatch = line.match(/^stop\s+([A-Za-z_][A-Za-z0-9_]*)(?:\s+fadeout\s+([0-9]+(?:\.[0-9]+)?))?$/);
	if (stopMatch) {
		return {
			kind: 'audioStop',
			channel: stopMatch[1],
			fadeout: stopMatch[2] ? parseNumber(stopMatch[2], line) : null
		};
	}

	const audioMatch = line.match(/^(play|queue)\s+([A-Za-z_][A-Za-z0-9_]*)\s+(.+)$/);
	if (audioMatch) {
		const { sources, clauses } = parseAudioSources(audioMatch[3], line);
		return {
			kind: 'audio',
			action: audioMatch[1] as 'play' | 'queue',
			channel: audioMatch[2],
			sources,
			...parseAudioClauses(clauses, line)
		};
	}

	const { statement, transition } = stripInlineTransition(line);

	const sceneMatch = statement.match(/^scene\s+([A-Za-z0-9_./-]+)$/);
	if (sceneMatch) {
		return { kind: 'scene', background: sceneMatch[1], transition };
	}

	const hideMatch = statement.match(/^hide\s+([A-Za-z0-9_]+)$/);
	if (hideMatch && isCharacterId(hideMatch[1])) {
		return { kind: 'hide', characterId: hideMatch[1], transition };
	}

	const showMatch = statement.match(/^show\s+(.+)$/);
	if (showMatch) {
		const [imageExpression, positionExpression] = showMatch[1].split(/\s+at\s+/, 2);
		const imageParts = imageExpression.trim().split(/\s+/);
		const [characterId, outfitName, thirdPart, fourthPart] = imageParts;

		if (!isCharacterId(characterId) || !outfitName || !thirdPart || imageParts.length > 4) {
			throw new Error(`지원하지 않는 Ren'Py show 문법: ${line}`);
		}

		const hasExplicitStateCode = fourthPart !== undefined && /^\d+$/.test(thirdPart);
		const hasExplicitFaceConcept = fourthPart !== undefined && !hasExplicitStateCode;

		return {
			kind: 'show',
			characterId,
			outfitName,
			outfitStateCode: hasExplicitStateCode ? Number(thirdPart) : 0,
			faceConceptCode: hasExplicitFaceConcept ? thirdPart : 'normal',
			moodCode: fourthPart ?? thirdPart,
			position: positionExpression?.trim() ?? null,
			transition
		};
	}

	const sayMatch = line.match(/^([A-Za-z0-9_]+)\s+"(.*)"$/);
	if (sayMatch && isCharacterId(sayMatch[1])) {
		return { kind: 'say', speaker: sayMatch[1], text: parseQuotedText(sayMatch[2]) };
	}

	const narratorMatch = line.match(/^"(.*)"$/);
	if (narratorMatch) {
		return { kind: 'say', speaker: 'narrator', text: parseQuotedText(narratorMatch[1]) };
	}

	if (line === 'return') {
		return { kind: 'return' };
	}

	throw new Error(`지원하지 않는 Ren'Py 스크립트 문법: ${line}`);
}

export function parseRenpyScript(source: string): Record<string, RenpyScene> {
	const scenes: Record<string, RenpyScene> = {};
	let currentScene: RenpyScene | null = null;

	for (const rawLine of source.split(/\r?\n/)) {
		const labelMatch = rawLine.trim().match(/^label\s+([A-Za-z0-9_]+):$/);
		if (labelMatch) {
			currentScene = {
				label: labelMatch[1],
				lines: []
			};
			scenes[currentScene.label] = currentScene;
			continue;
		}

		if (!currentScene) {
			if (rawLine.trim() && !rawLine.trim().startsWith('#')) {
				throw new Error(`label 밖에 스크립트 명령이 있다: ${rawLine.trim()}`);
			}
			continue;
		}

		const parsedLine = parseLine(rawLine);
		if (parsedLine) {
			currentScene.lines.push(parsedLine);
		}
	}

	return scenes;
}
