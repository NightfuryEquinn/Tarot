import { explainPosition, toneOf, topicTip, type Tone } from './guidance';
import { spreadPositions, spreadCount, currentMonth, spreadIds, type SpreadContext, type SpreadId, type PositionRole } from './spreads';
import { getCard, local, suitNames, themeName, type Locale } from './locale';
import { cards, type Meaning } from '../data/cards';
import { topicContext, type ReadingTopic } from './topics';

export type DrawnCard = { id: string; reversed: boolean };
export type ReadingState = {
  version: 2; spreadId: SpreadId; startMonth?: string; topic?: ReadingTopic | 'auto'; question: string; reversals: boolean;
  deck: DrawnCard[]; selected: number[]; revealed: string[];
};
export const getPositions = (locale: Locale = 'en', context: SpreadContext = {}) => spreadPositions(locale, context);
export const emptyReading: ReadingState = { version: 2, spreadId: 'three', question: '', reversals: true, deck: [], selected: [], revealed: [] };
export const cardById = new Map(cards.map(card => [card.id, card]));
export function meaningFor(draw: DrawnCard, locale: Locale = 'en'): Meaning {
  const card = getCard(draw.id, locale);
  if (!card) throw new Error('Unknown card');
  return draw.reversed ? card.reversed : card.upright;
}

// Rejection sampling avoids modulo bias. The injectable source supports reproducible tests.
export function randomInt(limit: number, source = () => crypto.getRandomValues(new Uint32Array(1))[0]): number {
  if (!Number.isInteger(limit) || limit < 1 || limit > 0x100000000) throw new Error('Invalid random range');
  const ceiling = Math.floor(0x100000000 / limit) * limit;
  let value: number;
  do { value = source(); } while (value >= ceiling);
  return value % limit;
}
export function shuffleDeck(reversals = true, source?: () => number): DrawnCard[] {
  const deck = cards.map(card => ({ id: card.id, reversed: reversals && randomInt(2, source) === 1 }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, source);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
export type ReadingAction =
  | { type: 'restore'; state: ReadingState }
  | { type: 'question'; value: string }
  | { type: 'reversals'; value: boolean }
  | { type: 'start'; deck: DrawnCard[] }
  | { type: 'select'; index: number }
  | { type: 'undo' }
  | { type: 'revealRemaining' }
  | { type: 'reveal'; id: string }
  | { type: 'topic'; value: ReadingTopic | 'auto' }
  | { type: 'spread'; value: SpreadId }
  | { type: 'reset' };
export function readingReducer(state: ReadingState, action: ReadingAction): ReadingState {
  switch (action.type) {
    case 'topic': return state.deck.length ? state : { ...state, topic: action.value };
    case 'spread': {
      if (state.deck.length) return state;
      const { startMonth: previousMonth, ...rest } = state;
      return { ...rest, spreadId: action.value, ...(action.value === 'annual' ? { startMonth: currentMonth() } : {}) };
    }
    case 'restore': return action.state;
    case 'question': return state.deck.length ? state : { ...state, question: action.value.slice(0, 300) };
    case 'reversals': return state.deck.length ? state : { ...state, reversals: action.value };
    case 'start': return state.selected.length ? state : { ...state, deck: action.deck, selected: [], revealed: [] };
    case 'select':
      if (state.selected.length >= spreadCount(state.spreadId) || !Number.isInteger(action.index) || !state.deck[action.index] || state.selected.includes(action.index)) return state;
      return { ...state, selected: [...state.selected, action.index] };
    case 'undo':
      return state.revealed.length || !state.selected.length ? state : { ...state, selected: state.selected.slice(0, -1) };
    case 'revealRemaining':
      return state.selected.length === spreadCount(state.spreadId)
        ? { ...state, revealed: state.selected.map(index => state.deck[index].id) }
        : state;
    case 'reveal':
      if (state.selected.length !== spreadCount(state.spreadId) || !state.selected.some(i => state.deck[i].id === action.id) || state.revealed.includes(action.id)) return state;
      return { ...state, revealed: [...state.revealed, action.id] };
    case 'reset': return { ...emptyReading, reversals: state.reversals };
  }
}
export function restoreReading(raw: string | null): ReadingState | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    if (v.version === 1) { v.version = 2; v.spreadId = 'five'; }
    if (!spreadIds.includes(v.spreadId)) return null;
    if (v.spreadId === 'annual' && (typeof v.startMonth !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(v.startMonth))) return null;
    const count = spreadCount(v.spreadId);
    if (v.topic !== undefined && !['auto', 'general', 'relationships', 'work', 'finances', 'growth'].includes(v.topic)) return null;
    if (v.version !== 2 || typeof v.question !== 'string' || v.question.length > 300 || typeof v.reversals !== 'boolean') return null;
    if (!Array.isArray(v.deck) || ![0, 78].includes(v.deck.length) || !v.deck.every((d: DrawnCard) => d && cardById.has(d.id) && typeof d.reversed === 'boolean' && (v.reversals || !d.reversed)) || new Set(v.deck.map((d: DrawnCard) => d.id)).size !== v.deck.length) return null;
    if (!Array.isArray(v.selected) || v.selected.length > count || new Set(v.selected).size !== v.selected.length || !v.selected.every((i: number) => Number.isInteger(i) && i >= 0 && i < v.deck.length)) return null;
    if (!Array.isArray(v.revealed) || new Set(v.revealed).size !== v.revealed.length || !v.revealed.every((id: string) => v.selected.some((i: number) => v.deck[i].id === id)) || (v.revealed.length && v.selected.length !== count)) return null;
    return { version: 2, spreadId: v.spreadId, ...(v.startMonth ? { startMonth: v.startMonth } : {}), ...(v.topic ? { topic: v.topic } : {}), question: v.question, reversals: v.reversals, deck: v.deck, selected: v.selected, revealed: v.revealed };
  } catch { return null; }
}

type ConnectionKind = 'resonance' | 'tension' | 'position';
export type Connection = { ids: [string, string]; title: string; text: string; kind: ConnectionKind };

const suitDomains: Record<string, [string, string]> = {
  wands: ['drive and creative energy', '行动力与创造力'],
  cups: ['feelings and relationships', '情感与人际关系'],
  swords: ['thoughts, decisions, and communication', '思考、决定与沟通'],
  pentacles: ['work, money, and daily care', '工作、财务与日常照顾'],
};
const contrasts: [string, string, string, string][] = [
  ['action', 'patience', 'take one small step and give the rest time.', '先迈出一小步，其余的交给时间。'],
  ['connection', 'independence', 'stay close without losing your own space.', '保持亲近，也别丢了自己的空间。'],
  ['stability', 'change', 'keep one routine steady while the rest moves.', '在变动之中，保留一个稳定的日常支点。'],
  ['clarity', 'uncertainty', 'act on what you know and leave the open parts open.', '先按已知的行动，未明朗的不必强求答案。'],
  ['release', 'responsibility', 'sort what is yours to carry from what you can put down.', '分清哪些该由你承担，哪些可以放下。'],
  ['conflict', 'balance', 'look for a fair adjustment, not a win.', '寻找公平的调整，而不是争输赢。'],
  ['generosity', 'boundaries', 'give what you can spare, and say where it stops.', '给出你给得起的，也说清楚界限在哪里。'],
  ['action', 'reflection', 'decide how long you will think, then move.', '给思考定一个期限，然后动起来。'],
  ['trust', 'uncertainty', 'trust in small amounts and let proof build.', '先给一点信任，让事实慢慢证明。'],
  ['purpose', 'release', 'drop what no longer serves the goal, not the goal itself.', '放下不再有用的做法，而不是放下目标。'],
];
/** Elemental dignities: fire and water oppose, as do air and earth. Fire and air, water and earth, support each other. */
const elements: Record<string, { clash: boolean; en: string; zh: string }> = {
  'cups+wands': { clash: true, en: 'Drive and feeling pull in different directions here, so let neither decide alone.', zh: '冲劲与感受在这里各执一端，别只听其中一方。' },
  'pentacles+swords': { clash: true, en: 'What makes sense on paper and what works in practice differ here, so test the idea small.', zh: '道理上说得通，与实际行得通，在这里并不一致，先小范围试一试。' },
  'swords+wands': { clash: false, en: 'Clear thinking feeds action here, so plan briefly and then begin.', zh: '清晰的思路能推动行动，简单计划一下就可以开始。' },
  'cups+pentacles': { clash: false, en: 'Feeling and practical care strengthen each other here, so show it in something concrete.', zh: '感受与实际的照顾彼此增强，用一件具体的事表达出来。' },
};
const ranks: [plural: string, zh: string, en: string, zhMeaning: string][] = [
  ['Aces', '王牌', 'a fresh start in more than one area', '不止一个方面正在重新开始'],
  ['Twos', '二', 'a choice or a partnership to weigh', '有选择或合作关系需要权衡'],
  ['Threes', '三', 'early growth that needs other people', '初步的成长，需要他人一起参与'],
  ['Fours', '四', 'a pause to make things stable', '先停一停，把根基稳住'],
  ['Fives', '五', 'a disruption that asks you to adjust', '有波折，需要做出调整'],
  ['Sixes', '六', 'repair and give-and-take after difficulty', '困难之后的修复与往来'],
  ['Sevens', '七', 'a moment to check whether the effort still makes sense', '是时候检视这份投入是否还值得'],
  ['Eights', '八', 'movement built on steady work', '在持续努力中向前推进'],
  ['Nines', '九', 'something close to complete, and tiring', '事情接近完成，也容易疲惫'],
  ['Tens', '十', 'the end of one cycle and the weight it leaves', '一个阶段走到尽头，也留下了分量'],
  ['Pages', '侍从', 'learning and news', '学习与新消息'],
  ['Knights', '骑士', 'pursuit and momentum', '追求与冲劲'],
  ['Queens', '王后', 'care and inner confidence', '关怀与内在的自信'],
  ['Kings', '国王', 'leadership and control', '主导与掌控'],
];
const counts: [string, string][] = [['No', '零'], ['One', '一'], ['Two', '两'], ['Three', '三'], ['Four', '四']];
const themeCounts = new Map<string, number>();
for (const card of cards) for (const face of [card.upright, card.reversed])
  for (const theme of face.themes) themeCounts.set(theme, (themeCounts.get(theme) ?? 0) + 1);

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
const cardLabel = (draw: DrawnCard, locale: Locale = 'en') => `${getCard(draw.id, locale).name}${draw.reversed ? local(locale, ' reversed', '（逆位）') : ''}`;
const keywordOf = (draw: DrawnCard, locale: Locale) => meaningFor(draw, locale).keywords[0].toLowerCase();
/** Card name with its leading keyword: The Fool (“beginnings”). */
const cited = (draw: DrawnCard, locale: Locale) => local(locale, `${cardLabel(draw)} (“${keywordOf(draw, 'en')}”)`, `${cardLabel(draw, locale)}「${keywordOf(draw, locale)}」`);

/** Pairs a reader compares first in each spread. */
const keyPairs: Record<SpreadId, [number, number][]> = {
  three: [[0, 1], [1, 2]],
  five: [[0, 1], [2, 0], [3, 4]],
  celtic: [[0, 1], [2, 4], [3, 5], [6, 7], [8, 9]],
  annual: Array.from({ length: 12 }, (_, month) => [12, month]),
};
const connectionLimit: Record<SpreadId, number> = { three: 2, five: 3, celtic: 5, annual: 4 };

type Relation = { kind: ConnectionKind; score: number; title: string; text: string };
function relate(a: DrawnCard, b: DrawnCard, toneA: Tone, toneB: Tone, locale: Locale): Relation[] {
  const ca = getCard(a.id, locale), cb = getCard(b.id, locale);
  const ta = meaningFor(a, locale).themes, tb = meaningFor(b, locale).themes;
  const relations: Relation[] = [];
  for (const [x, y, en, zh] of contrasts) if ((ta.includes(x) && tb.includes(y)) || (ta.includes(y) && tb.includes(x))) relations.push({
    kind: 'tension', score: 5,
    title: local(locale, `${capitalize(x)} & ${y}`, `${themeName(x, locale)}与${themeName(y, locale)}`),
    text: local(locale, `${capitalize(x)} pulls against ${y}: ${en}`, `${themeName(x, locale)}与${themeName(y, locale)}互相拉扯：${zh}`),
  });
  for (const theme of ta) if (tb.includes(theme)) relations.push({
    // A theme found all over the deck says little when two cards share it.
    kind: 'resonance', score: 2 + 4 * (1 - themeCounts.get(theme)! / 50),
    title: local(locale, `${capitalize(theme)}, seen twice`, `${themeName(theme, locale)}，两次出现`),
    text: toneA === toneB
      ? local(locale, `Both turn on ${theme}, so treat it as one issue, not two.`, `两张牌都围绕「${themeName(theme, locale)}」，不妨当作同一件事来看。`)
      : local(locale, `Both turn on ${theme}, once as a strength and once as a strain.`, `两张牌都围绕「${themeName(theme, locale)}」，一次是助力，一次是压力。`),
  });
  if (ca.suit && cb.suit) {
    const element = elements[[ca.suit, cb.suit].sort().join('+')];
    const names = local(locale, `${capitalize(ca.suit)} & ${capitalize(cb.suit)}`, `${suitNames[ca.suit]}与${suitNames[cb.suit]}`);
    if (element) relations.push({ kind: element.clash ? 'tension' : 'resonance', score: element.clash ? 4 : 3, title: names, text: local(locale, element.en, element.zh) });
    if (ca.suit === cb.suit) relations.push({
      kind: 'resonance', score: 3,
      title: local(locale, `Two ${capitalize(ca.suit)}`, `两张${suitNames[ca.suit]}`),
      text: local(locale, `Both are ${capitalize(ca.suit)}, so this plays out in ${suitDomains[ca.suit][0]}.`, `两张都是${suitNames[ca.suit]}，重点落在${suitDomains[ca.suit][1]}。`),
    });
    if (ca.number === cb.number) {
      const [plural, zh, en, zhMeaning] = ranks[ca.number - 1];
      relations.push({
        kind: 'resonance', score: 4.5,
        title: local(locale, `Two ${plural}`, `两张${zh}`),
        text: local(locale, `Two ${plural} together point to ${en}.`, `两张${zh}同时出现，提示${zhMeaning}。`),
      });
    }
  }
  const byTone: Record<`${Tone}-${Tone}`, [string, string]> = {
    'ease-ease': ['They back each other up, so use them together.', '两张牌互相支持，可以一起运用。'],
    'ease-hard': ['Lean on the first to handle the second.', '借助前一张的力量，来应对后一张。'],
    'hard-ease': ['The second shows a way out of the first.', '后一张指出了走出前一张的路。'],
    'hard-hard': ['Both ask for energy, so take them one at a time.', '两张都很耗心力，一次只处理一件。'],
  };
  relations.push({
    kind: 'position', score: 1,
    title: local(locale, `${cardLabel(a)} & ${cardLabel(b)}`, `${cardLabel(a, locale)}与${cardLabel(b, locale)}`),
    text: local(locale, ...byTone[`${toneA}-${toneB}`]),
  });
  return relations;
}

export function connectReading(draws: DrawnCard[], locale: Locale = 'en', spread: SpreadContext = {}): Connection[] {
  const spreadId = spread.spreadId ?? 'five';
  if (draws.length !== spreadCount(spreadId)) return [];
  const positions = getPositions(locale, spread);
  const candidates: { pair: [number, number]; relation: Relation; score: number }[] = [];
  // Any card in the challenge position is something to work through, even a supportive one.
  const tone = (i: number): Tone => positions[i].role === 'challenge' ? 'hard' : toneOf(draws[i]);
  const add = (pair: [number, number], bonus: number) => relate(draws[pair[0]], draws[pair[1]], tone(pair[0]), tone(pair[1]), locale)
    .forEach(relation => candidates.push({ pair, relation, score: relation.score + bonus }));
  const key = keyPairs[spreadId];
  key.forEach(pair => add(pair, 6));
  for (let i = 0; i < draws.length; i++) for (let j = i + 1; j < draws.length; j++)
    if (!key.some(pair => pair.includes(i) && pair.includes(j))) add([i, j], 0);

  const chosen: typeof candidates = [];
  while (chosen.length < connectionLimit[spreadId]) {
    const used = new Set(chosen.flatMap(c => c.pair));
    const value = (c: (typeof candidates)[number]) => c.score + c.pair.filter(i => !used.has(i)).length * 2;
    // Each pair, title, and closing sentence appears once.
    const open = candidates.filter(c => !chosen.some(d => d.pair === c.pair
      || d.relation.title === c.relation.title || d.relation.text === c.relation.text));
    if (!open.length) break;
    chosen.push(open.reduce((best, c) => value(c) > value(best) ? c : best));
  }
  return chosen.map(({ pair: [i, j], relation: { kind, title, text } }) => ({
    ids: [draws[i].id, draws[j].id], kind, title,
    text: local(locale,
      `${positions[i].label}: ${cited(draws[i], locale)}. ${positions[j].label}: ${cited(draws[j], locale)}. ${text}`,
      `${positions[i].label}：${cited(draws[i], locale)}；${positions[j].label}：${cited(draws[j], locale)}。${text}`),
  }));
}

/** What stands out across the whole spread. Thresholds sit above what a random draw usually gives. */
function spreadPatterns(draws: DrawnCard[], locale: Locale): string[] {
  const n = draws.length;
  const limit = (three: number, five: number, celtic: number, annual: number) => n === 3 ? three : n === 5 ? five : n === 10 ? celtic : annual;
  const found = draws.map(draw => cardById.get(draw.id)!);
  const minors = found.filter(card => card.suit);
  const majorCount = n - minors.length;
  const tally = <T,>(values: T[]) => [...values.reduce((map, value) => map.set(value, (map.get(value) ?? 0) + 1), new Map<T, number>())].sort((a, b) => b[1] - a[1]);
  const patterns: string[] = [];

  if (majorCount >= limit(2, 3, 5, 6)) patterns.push(local(locale,
    `${majorCount} of ${n} cards are Major Arcana, so this touches a larger life theme.`,
    `${n}张牌中有${majorCount}张大阿尔卡那，说明这关系到更大的人生课题。`));
  const [suit, suitTotal] = tally(minors.map(card => card.suit!))[0] ?? ['', 0];
  if (suitTotal >= limit(2, 3, 4, 5)) patterns.push(local(locale,
    `${capitalize(suit)} lead, so the weight falls on ${suitDomains[suit]?.[0]}.`,
    `${suitNames[suit]}最多，重心落在${suitDomains[suit]?.[1]}。`));
  const [rank, rankTotal] = tally(minors.map(card => card.number))[0] ?? [0, 0];
  if (rankTotal >= limit(2, 2, 3, 3)) {
    const [plural, zh, en, zhMeaning] = ranks[rank - 1];
    patterns.push(local(locale, `${counts[rankTotal][0]} ${plural} point to ${en}.`, `${counts[rankTotal][1]}张${zh}，提示${zhMeaning}。`));
  }
  if (minors.filter(card => card.number > 10).length >= limit(2, 3, 5, 6)) patterns.push(local(locale,
    'Several court cards suggest that people, or the roles you play, matter here.', '宫廷牌较多，说明人物或你所扮演的角色很关键。'));
  if (draws.filter(draw => draw.reversed).length >= limit(3, 4, 7, 9)) patterns.push(local(locale,
    'Most cards are reversed, so much of this is still working itself out.', '多数牌是逆位，说明很多事还在内部酝酿。'));
  if (n >= 10) {
    const missing = Object.keys(suitDomains).find(name => !minors.some(card => card.suit === name));
    if (missing) patterns.push(local(locale,
      `No ${capitalize(missing)} appear, so check whether ${suitDomains[missing][0]} are being left out.`,
      `没有出现${suitNames[missing]}，看看是否忽略了${suitDomains[missing][1]}。`));
  }
  if (!majorCount && n >= 5) patterns.push(local(locale,
    'With no Major Arcana, this is about everyday choices you can adjust.', '没有大阿尔卡那，说明这关乎日常中可以调整的选择。'));
  return patterns.slice(0, 2);
}

const arcs: Record<`${Tone}-${Tone}`, [string, string]> = {
  'ease-ease': ['The direction stays supportive, so protect what already works.', '整体走向平稳有利，守住已经有效的部分。'],
  'ease-hard': ['It moves from strength toward a test, so prepare early.', '它从顺势走向考验，宜早做准备。'],
  'hard-ease': ['The direction is from strain toward ease.', '整体从紧绷走向舒缓。'],
  'hard-hard': ['The strain will not lift by itself, so something in the approach has to change.', '压力不会自行消散，需要改变应对的方式。'],
};

export function summarizeReading(draws: DrawnCard[], locale: Locale = 'en', spread: SpreadContext = {}): string {
  const spreadId = spread.spreadId ?? 'five';
  if (draws.length !== spreadCount(spreadId)) return '';
  const c = draws.map(draw => cited(draw, locale));
  const arc = (from: number, to: number) => local(locale, ...arcs[`${toneOf(draws[from])}-${toneOf(draws[to])}`]);
  const story: Record<SpreadId, () => string[]> = {
    three: () => [
      local(locale, `${c[0]} set this up, ${c[1]} is where you stand, and ${c[2]} is where it is heading.`, `${c[0]}铺垫了过去，${c[1]}是你此刻的位置，${c[2]}则是接下来的方向。`),
      arc(0, 2),
    ],
    five: () => [
      local(locale, `${c[0]} is the heart of this, crossed by ${c[1]}. Beneath both lies ${c[2]}. What you can work on is ${c[3]}, and the path leads toward ${c[4]}.`, `核心是${c[0]}，迎面而来的阻碍是${c[1]}，底下的原因是${c[2]}。你可以着力的是${c[3]}，前方通向${c[4]}。`),
      arc(0, 4),
    ],
    celtic: () => [
      local(locale, `At the heart, ${c[0]} is crossed by ${c[1]}. Your aim is colored by ${c[4]}, and your approach by ${c[6]}. The path leads toward ${c[9]}.`, `核心是${c[0]}，与它交错的阻碍是${c[1]}。影响目标的是${c[4]}，影响应对方式的是${c[6]}，前方通向${c[9]}。`),
      arc(0, 9),
    ],
    annual: () => {
      const months = getPositions(locale, spread);
      const hard = (from: number) => draws.slice(from, from + 6).filter(draw => toneOf(draw) === 'hard').length;
      const difference = hard(0) - hard(6);
      return [
        local(locale, `${c[12]} ${toneOf(draws[12]) === 'ease' ? 'guides the year' : 'sets the lesson for the year'}. It opens in ${months[0].label} with ${c[0]} and closes in ${months[11].label} with ${c[11]}.`, `${toneOf(draws[12]) === 'ease' ? '全年指引' : '全年课题'}是${c[12]}。${months[0].label}以${c[0]}开启，${months[11].label}以${c[11]}收束。`),
        difference >= 2 ? local(locale, 'The first half asks more of you; the second gives more room.', '前半年要求更多，后半年更有余地。')
          : difference <= -2 ? local(locale, 'The first half gives more room; the second asks more of you.', '前半年较为从容，后半年要求更多。')
          : local(locale, 'Demanding and supportive months are spread fairly evenly.', '费力与顺心的月份分布得比较均匀。'),
      ];
    },
  };
  return [...spreadPatterns(draws, locale), ...story[spreadId]()].join(local(locale, ' ', ''));
}

export function interpretPosition(draw: DrawnCard, index: number, locale: Locale = 'en', spread: SpreadContext = {}) {
  const position = getPositions(locale, spread)[index];
  if (!position) throw new Error('Unknown spread position');
  const other = { ...draw, reversed: !draw.reversed };
  return {
    draw,
    position,
    meaning: meaningFor(draw, locale),
    explanation: explainPosition(
      spread.spreadId === 'celtic' && index === 5 ? 'near' : position.role,
      toneOf(draw), toneOf(other), keywordOf(draw, locale), keywordOf(other, locale), locale,
    ),
  };
}

export function buildReading(draws: DrawnCard[], question = '', locale: Locale = 'en', spread: SpreadContext & { topic?: ReadingTopic | 'auto' } = {}) {
  if (draws.length !== spreadCount(spread.spreadId)) throw new Error('Wrong card count for spread');
  const guidance = draws[spread.spreadId === 'three' ? 1 : spread.spreadId === 'celtic' ? 6 : spread.spreadId === 'annual' ? 12 : 3];
  const context = topicContext(question, locale, spread.topic);
  const positions = getPositions(locale, spread);
  const seen = new Set<string>();
  return {
    context,
    summary: summarizeReading(draws, locale, spread),
    cards: draws.map((draw, index) => {
      const card = interpretPosition(draw, index, locale, spread);
      const tip = topicTip(card.meaning, context.topic, locale);
      // Cards with the same main theme share a tip. Show it once.
      const application = seen.has(tip) ? '' : tip;
      seen.add(tip);
      return { ...card, application };
    }),
    quarters: spread.spreadId === 'annual' ? [0, 3, 6, 9].map(start => {
      const group = draws.slice(start, start + 3);
      const themes = new Map<string, number>();
      group.forEach(d => meaningFor(d, locale).themes.forEach(t => themes.set(t, (themes.get(t) ?? 0) + 1)));
      const repeated = [...themes].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).map(([t]) => themeName(t, locale));
      return {
        title: `${positions[start].label} – ${positions[start + 2].label}`,
        text: group.map((d, i) => local(locale, `${positions[start + i].label}: ${cited(d, locale)}.`, `${positions[start + i].label}：${cited(d, locale)}。`)).join(local(locale, ' ', '')),
        themes: repeated,
      };
    }) : [],
    connections: connectReading(draws, locale, spread),
    nextStep: meaningFor(guidance, locale).advice,
    reflection: local(locale, `With “${keywordOf(guidance, locale)}” in mind: ${context.prompt}`, `带着「${keywordOf(guidance, locale)}」想一想：${context.prompt}`),
  };
}
