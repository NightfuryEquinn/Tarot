import { cards } from '../data/cards';
import { cardById, type DrawnCard } from './reading';
import { spreadCount, spreadIds, type SpreadContext, type SpreadId } from './spreads';
import { topicContext, type ReadingTopic } from './topics';

/**
 * Only the draw is stored; the report is rebuilt from it. The same cards always
 * give the same report, until a release changes the wording in reading.ts.
 */
const KEY = 'midnight-arcana.rituals.v1';
type Row = [time: number, spreadId: SpreadId, topic: ReadingTopic, startMonth: string, cards: string, question: string];
export type RitualSpread = SpreadContext & { spreadId: SpreadId; topic?: ReadingTopic | 'auto' };
export type PastRitual = { time: number; draws: DrawnCard[]; question: string; spread: RitualSpread };

/** Two base-36 characters per card. Relies on the fixed deck order in cards.ts. */
const cardIndex = new Map(cards.map((card, index) => [card.id, index]));
export const encodeRitual = ({ draws, question, spread }: Omit<PastRitual, 'time'>, time: number): Row => [
  time, spread.spreadId,
  topicContext(question, 'en', spread.topic).topic, // resolved now, so later keyword changes cannot alter it
  spread.startMonth ?? '',
  draws.map(draw => (cardIndex.get(draw.id)! * 2 + Number(draw.reversed)).toString(36).padStart(2, '0')).join(''),
  question,
];
export function decodeRitual(row: unknown): PastRitual | null {
  if (!Array.isArray(row)) return null;
  const [time, spreadId, topic, startMonth, code, question] = row;
  if (!Number.isSafeInteger(time) || time <= 0 || !spreadIds.includes(spreadId)) return null;
  if (!['general', 'relationships', 'work', 'finances', 'growth'].includes(topic)) return null;
  if (typeof startMonth !== 'string' || (spreadId === 'annual' ? !/^\d{4}-(0[1-9]|1[0-2])$/.test(startMonth) : startMonth)) return null;
  if (typeof question !== 'string' || question.length > 300) return null;
  if (typeof code !== 'string' || !/^([0-9a-z]{2})+$/.test(code) || code.length !== spreadCount(spreadId) * 2) return null;
  const draws = code.match(/../g)!.map(pair => {
    const value = parseInt(pair, 36);
    return { id: cards[value >> 1]?.id, reversed: value % 2 === 1 };
  });
  if (!draws.every(draw => cardById.has(draw.id)) || new Set(draws.map(draw => draw.id)).size !== draws.length) return null;
  return { time, draws, question, spread: { spreadId, topic, ...(startMonth ? { startMonth } : {}) } };
}
function rows(raw: string | null): unknown[] {
  try {
    const value = JSON.parse(raw ?? '[]');
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}
export const parseRituals = (raw: string | null) => rows(raw).map(decodeRitual).filter(ritual => ritual !== null);

// These throw when the browser blocks storage. Callers show a notice.
export const hasArchive = () => localStorage.getItem(KEY) !== null;
/** Oldest first. */
export const loadRituals = () => parseRituals(localStorage.getItem(KEY));
export function saveRitual(ritual: Omit<PastRitual, 'time'>) {
  const saved = rows(localStorage.getItem(KEY));
  // The time doubles as the id, so keep it unique.
  const last = Math.max(0, ...saved.map(row => decodeRitual(row)?.time ?? 0));
  localStorage.setItem(KEY, JSON.stringify([...saved, encodeRitual(ritual, Math.max(Date.now(), last + 1))]));
}
export const deleteRitual = (time: number) =>
  localStorage.setItem(KEY, JSON.stringify(rows(localStorage.getItem(KEY)).filter(row => decodeRitual(row)?.time !== time)));
