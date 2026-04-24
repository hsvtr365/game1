import type { CharacterId, CharacterProfile, DayId, EventDefinition, SlotId } from './types';

export const DAYS: DayId[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export const DAY_LABELS: Record<DayId, string> = {
	mon: '월요일',
	tue: '화요일',
	wed: '수요일',
	thu: '목요일',
	fri: '금요일',
	sat: '토요일',
	sun: '일요일'
};

export const SLOT_LABELS: Record<SlotId, string> = {
	lunch: '점심',
	afterschool: '방과 후',
	morning: '오전',
	afternoon: '오후'
};

export const DAY_SLOTS: Record<DayId, SlotId[]> = {
	mon: ['lunch', 'afterschool'],
	tue: ['lunch', 'afterschool'],
	wed: ['lunch', 'afterschool'],
	thu: ['lunch', 'afterschool'],
	fri: ['lunch', 'afterschool'],
	sat: ['morning', 'afternoon'],
	sun: ['morning', 'afternoon']
};

export const CHARACTER_PROFILES: Record<CharacterId, CharacterProfile> = {
	t: {
		id: 't',
		name: 'T',
		archetype: '츠',
		gift: {
			name: '한정판 북마크',
			cost: 40,
			affection: 12,
			trust: 5
		},
		weekendOffers: [
			{
				offerId: 't_sat_afternoon',
				day: 'sat',
				slot: 'afternoon',
				title: '서점 뒤 산책',
				description: '조용한 동네 서점 뒤편을 함께 걷는 약속'
			},
			{
				offerId: 't_sun_afternoon',
				day: 'sun',
				slot: 'afternoon',
				title: '강변 독서 데이트',
				description: '강변 벤치에서 책을 읽고 대화하는 약속'
			}
		]
	},
	y: {
		id: 'y',
		name: 'Y',
		archetype: '얀',
		gift: {
			name: '향수 샘플 세트',
			cost: 50,
			affection: 15,
			trust: 5
		},
		weekendOffers: [
			{
				offerId: 'y_sat_afternoon',
				day: 'sat',
				slot: 'afternoon',
				title: '비밀 영화 약속',
				description: '사람이 적은 극장에서 조용히 영화를 보는 약속'
			},
			{
				offerId: 'y_sun_morning',
				day: 'sun',
				slot: 'morning',
				title: '이른 공원 산책',
				description: '사람 없는 시간에 둘만 만나자는 약속'
			}
		]
	},
	s: {
		id: 's',
		name: 'S',
		archetype: '선',
		gift: {
			name: '수제 쿠키 박스',
			cost: 30,
			affection: 10,
			trust: 5
		},
		weekendOffers: [
			{
				offerId: 's_sat_morning',
				day: 'sat',
				slot: 'morning',
				title: '주말 브런치',
				description: '밝은 카페에서 브런치를 먹는 약속'
			},
			{
				offerId: 's_sun_morning',
				day: 'sun',
				slot: 'morning',
				title: '아침 운동 데이트',
				description: '가볍게 운동하고 시원한 음료를 마시는 약속'
			}
		]
	}
};

const DAY_EVENT_COPY: Record<
	CharacterId,
	Array<{
		title: string;
		body: string;
		ask_day_affection: number;
		ask_day_trust: number;
	}>
> = {
	t: [
		{
			title: 'T와 어색한 첫 대화',
			body: 'T는 눈을 피하면서도 먼저 말을 걸어왔다. 괜히 궁금해서 물어보는 거라며 오늘 수업 이야기를 꺼낸다.',
			ask_day_affection: 4,
			ask_day_trust: 0
		},
		{
			title: 'T의 빈정거림',
			body: 'T는 오늘도 날카로운 말을 던지지만, 반응을 살피는 속도가 조금 느려졌다. 경계가 아주 조금 내려간 날이다.',
			ask_day_affection: 5,
			ask_day_trust: 1
		},
		{
			title: 'T의 취약한 순간',
			body: '평소보다 말수가 적은 T가 가방에서 구겨진 메모를 꺼냈다. 숨기고 싶어 하지만 결국 고민을 털어놓는다.',
			ask_day_affection: 12,
			ask_day_trust: 5
		},
		{
			title: 'T의 인정',
			body: 'T는 내가 약속을 잘 기억한다는 점을 의외라고 말했다. 빈말처럼 들리지만 시선은 꽤 오래 머문다.',
			ask_day_affection: 5,
			ask_day_trust: 1
		},
		{
			title: 'T의 주말 기대',
			body: '주말 이야기를 꺼내자 T는 괜히 관심 없는 척하지만, 내가 시간을 비워 둘지 은근히 확인한다.',
			ask_day_affection: 13,
			ask_day_trust: 5
		}
	],
	y: [
		{
			title: 'Y의 다정한 관찰',
			body: 'Y는 내가 오늘 늦게 도착한 이유를 이미 알고 있었다. 놀랄 정도로 세세하게 관찰하고 있다.',
			ask_day_affection: 5,
			ask_day_trust: 0
		},
		{
			title: 'Y의 호의',
			body: 'Y는 자연스럽게 내 취향을 맞춘 화제를 꺼낸다. 편안하지만 이상할 정도로 정확하다.',
			ask_day_affection: 4,
			ask_day_trust: 0
		},
		{
			title: 'Y의 집착 징후',
			body: 'Y는 내가 누구와 점심을 먹었는지 가볍게 물었지만, 대답을 놓치지 않으려는 표정이 선명했다.',
			ask_day_affection: 12,
			ask_day_trust: 4
		},
		{
			title: 'Y의 서운함',
			body: 'Y는 연락이 짧았다고 조용히 말한다. 목소리는 부드럽지만, 이유를 듣고 싶어 한다.',
			ask_day_affection: 5,
			ask_day_trust: 1
		},
		{
			title: 'Y의 주말 제안',
			body: 'Y는 사람이 적은 시간대가 좋다며 먼저 주말 일정을 확인한다. 단둘이 있고 싶다는 의도가 숨겨지지 않는다.',
			ask_day_affection: 14,
			ask_day_trust: 5
		}
	],
	s: [
		{
			title: 'S의 밝은 인사',
			body: 'S는 오늘도 환하게 웃으며 다가왔다. 별일 아닌 대화인데도 분위기가 가벼워진다.',
			ask_day_affection: 4,
			ask_day_trust: 1
		},
		{
			title: 'S의 격려',
			body: 'S는 내가 피곤해 보인다고 먼저 챙겨 준다. 사소한 배려가 자연스럽게 이어진다.',
			ask_day_affection: 5,
			ask_day_trust: 1
		},
		{
			title: 'S의 진심',
			body: 'S는 늘 밝지만, 오늘은 조금 진지하게 자신의 불안을 말했다. 웃음 뒤에 있던 마음이 처음으로 보인다.',
			ask_day_affection: 11,
			ask_day_trust: 5
		},
		{
			title: 'S의 의지',
			body: 'S는 내가 함께 있으면 자신감이 생긴다고 말한다. 장난처럼 들리지만 꽤 솔직한 고백이다.',
			ask_day_affection: 5,
			ask_day_trust: 1
		},
		{
			title: 'S의 주말 약속',
			body: 'S는 주말에 같이 움직이면 좋겠다고 먼저 제안한다. 함께 있으면 즐거울 거라고 확신한다.',
			ask_day_affection: 13,
			ask_day_trust: 5
		}
	]
};

const WEEKDAYS: DayId[] = ['mon', 'tue', 'wed', 'thu', 'fri'];

export const CHARACTER_EVENTS: EventDefinition[] = Object.entries(DAY_EVENT_COPY).flatMap(
	([characterId, events]) =>
		events.map((event, index) => {
			const day = WEEKDAYS[index];
			const scriptLabel = `${characterId}_${day}`;

			return {
				event_id: `${characterId}_${day}`,
				character_id: characterId as CharacterId,
				available_days: [day],
				available_slots: ['lunch', 'afterschool'],
				required_flags: [],
				blocked_flags: [`seen_w{week}_${characterId}_${day}`],
				title: event.title,
				body: event.body,
				ask_day_affection: event.ask_day_affection,
				ask_day_trust: event.ask_day_trust,
				scriptLabel,
				next_flags: [`seen_w{week}_${characterId}_${day}`]
			};
		})
);

export const ENDING_COPY: Record<string, { title: string; body: string }> = {
	t_true: {
		title: 'T True Ending',
		body: '모든 모호한 관계를 정리하고 T 한 사람에게만 집중했다. 서툴지만 정직했던 선택이 결국 가장 단단한 관계로 이어졌다.'
	},
	s_true: {
		title: 'S True Ending',
		body: '가볍게 시작된 관계가 끝까지 흔들리지 않았다. S와의 신뢰는 가장 안전하고도 분명한 결말이 되었다.'
	},
	y_true: {
		title: 'Y True Ending',
		body: '위험을 관리하면서도 Y만을 선택했다. 아슬아슬했지만 의심이 폭주하기 전 선을 지켜냈다.'
	},
	two_secret: {
		title: 'Two Secret Ending',
		body: '두 관계를 끝까지 유지하는 데는 성공했다. 다만 균형 위에 선 결말이라 언제까지 비밀로 남을지는 알 수 없다.'
	},
	y_caught: {
		title: 'Y Caught Ending',
		body: '의심은 결국 감출 수 있는 수치를 넘었다. Y는 이미 대부분을 알고 있었고, 플레이어는 변명할 시간을 얻지 못했다.'
	},
	y_possessive: {
		title: 'Y Possessive Ending',
		body: 'Y의 감정은 사랑을 넘어 통제로 기울었다. 도망칠 수는 없지만 완전히 무너지기 전의 결말이다.'
	},
	failure: {
		title: 'Failure Ending',
		body: '어느 관계도 충분히 깊어지지 않았다. 시간을 썼지만 누구도 제대로 붙잡지 못한 채 1주가 끝났다.'
	},
	broken_promises: {
		title: 'Broken Promises Ending',
		body: '약속을 세 번 이상 깨는 순간, 더 이상 회복은 불가능해졌다. 숫자보다 행동이 먼저 신뢰를 무너뜨렸다.'
	}
};
