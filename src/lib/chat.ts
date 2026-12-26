import { buildReading, meaningFor } from './reading';
import { encodeRitual, type PastRitual } from './pastRituals';
import { getCard, local, type Locale } from './locale';
import { spreadName, spreadPositions, type PositionRole } from './spreads';
import { detectTopic } from './topics';

type Ritual = Omit<PastRitual, 'time'>;
/** Why the offline engine answered instead of the model. */
export type Fallback = 'quota' | 'network' | 'down';
export type ChatMessage = { role: 'user' | 'assistant'; content: string; reasoning?: string; offline?: Fallback };

export const starters = {
  explain: ['Explain this simply', '简单解释一下'],
  key: ['Which card matters most?', '哪张牌最重要？'],
  first: ['What should I do first?', '我该先做什么？'],
  patterns: ['Any patterns with my past rituals?', '和过往解读有什么共通之处？'],
} satisfies Record<string, [string, string]>;

/** The draw, spread, topic, and question. The same for a live report and its saved copy. */
export const chatKey = (ritual: Ritual) => encodeRitual(ritual, 0).slice(1).join('|');
export const otherRituals = (ritual: Ritual, past: PastRitual[]) => past.filter(item => chatKey(item) !== chatKey(ritual));

/** Cards in this draw that also came up in earlier rituals. */
function repeats(ritual: Ritual, past: PastRitual[]) {
  const others = otherRituals(ritual, past);
  return ritual.draws
    .map(({ id }) => ({ id, times: others.filter(item => item.draws.some(draw => draw.id === id)).length }))
    .filter(({ times }) => times).sort((a, b) => b.times - a.times);
}

/** What the model is told. English costs far fewer tokens, so Chinese adds only the names it must use. */
export function buildContext(ritual: Ritual, past: PastRitual[], locale: Locale): string {
  const { draws, question, spread } = ritual;
  const reading = buildReading(draws, question, 'en', spread);
  const labels = spreadPositions(locale, spread);
  const both = (en: string, own: string) => en === own ? en : `${en} (${own})`;
  const name = (id: string) => both(getCard(id).name, getCard(id, locale).name);
  const face = (draw: { id: string; reversed: boolean }) => `${name(draw.id)}${draw.reversed ? ', reversed' : ''}`;
  const others = otherRituals(ritual, past);
  return [
    `Question: ${question.trim() || '(none asked)'}`,
    `Focus: ${reading.context.name}. Spread: ${spreadName(spread.spreadId, 'en')}.`,
    `Summary: ${reading.summary}`,
    'Cards:',
    ...reading.cards.map(({ draw, position, meaning, explanation }, i) =>
      `${i + 1}. ${both(position.label, labels[i].label)}: ${face(draw)}. Keywords: ${meaning.keywords.join(', ')}. ${explanation}`),
    'Connections:',
    ...reading.connections.map(({ title, text }) => `- ${title}: ${text}`),
    `Suggested next step: ${reading.nextStep}`,
    `Saved past rituals: ${others.length}.`,
    ...(others.length ? [
      `Cards from this reading in past rituals: ${repeats(ritual, past).map(({ id, times }) => `${name(id)} in ${times}`).join('; ') || 'none'}.`,
      'Most recent:',
      ...others.slice(-5).reverse().map(item => `- ${new Date(item.time).toISOString().slice(0, 10)}, ${spreadName(item.spread.spreadId, 'en')}, asked “${item.question.trim().slice(0, 120) || 'nothing'}”: ${item.draws.map(face).join('; ')}`),
    ] : []),
  ].join('\n').slice(0, 8000);
}

const positionWords: Partial<Record<PositionRole, string[]>> = {
  past: ['past', '过去'], present: ['present', '现在', '当下'], future: ['future', '未来', '将来'], challenge: ['challenge', '挑战', '阻碍'],
  root: ['root', 'foundation', '原因'], advice: ['advice', '建议'], aims: ['aims', 'goal', '目标'], self: ['approach', '应对'],
  environment: ['environment', '环境'], hopes: ['hopes', 'fears', '希望', '担忧'], guide: ['guide', '指引'],
};
/** Whole words in English. In Chinese, 1月 must not match inside 11月. */
const mentions = (text: string, term: string) => new RegExp(/[a-z]/i.test(term) ? `\\b${term}\\b` : `(?<!\\d)${term}`).test(text);

/**
 * Answers from the built-in reading when the model cannot.
 * ponytail: keyword matching with no memory of the chat; an in-browser model is the upgrade.
 */
export function localReply(message: string, ritual: Ritual, past: PastRitual[], locale: Locale): string {
  const { draws, question, spread } = ritual;
  const reading = buildReading(draws, question, locale, spread);
  const text = message.normalize('NFKC'), lower = text.toLowerCase();
  const asks = (pair: string[]) => pair.some(value => value.normalize('NFKC') === text.trim());
  const name = (id: string) => getCard(id, locale).name;
  const gap = local(locale, ' ', ''), colon = local(locale, ': ', '：');
  const about = (i: number) => {
    const { draw, position, meaning, explanation } = reading.cards[i];
    return `${position.label}${colon}${name(draw.id)}${draw.reversed ? local(locale, ' (reversed)', '（逆位）') : ''}\n${explanation}${gap}${meaning.text}\n${meaning.advice}`;
  };

  if (asks(starters.explain)) return `${reading.summary}\n\n${reading.nextStep}`;
  if (asks(starters.key)) return about(draws.findIndex(draw => meaningFor(draw, locale).advice === reading.nextStep));
  if (asks(starters.first)) return `${reading.nextStep}\n\n${reading.reflection}`;
  if (asks(starters.patterns) || /past (ritual|reading)s?|过往/.test(lower)) {
    const found = repeats(ritual, past).slice(0, 5);
    const total = otherRituals(ritual, past).length;
    if (!found.length) return local(locale, `None of these cards came up in your other saved rituals (${total}).`, `这些牌没有出现在你保存的其他解读中（共${total}次）。`);
    return `${local(locale, `Compared with your other saved rituals (${total}):`, `与你保存的其他解读相比（共${total}次）：`)}\n${found.map(({ id, times }) =>
      local(locale, `${name(id)} also came up in ${times}.`, `${name(id)}还出现在其中${times}次。`)).join('\n')}`;
  }

  const byCard = draws.flatMap(({ id }, i) =>
    [getCard(id).name.replace(/^The /, '').toLowerCase(), getCard(id, 'zh-CN').name].some(term => mentions(lower, term)) ? [i] : []);
  const byPosition = () => {
    const en = spreadPositions('en', spread), zh = spreadPositions('zh-CN', spread);
    return en.flatMap(({ role, label }, i) => (role === 'month'
      // Case matters: “May” is a month, “may” is not.
      ? mentions(text, label.split(' ')[0]) || mentions(text, zh[i].label.split('年')[1])
      : [label.toLowerCase(), zh[i].label, ...(positionWords[role] ?? [])].some(term => mentions(lower, term))) ? [i] : []);
  };
  const matched = byCard.length ? byCard : byPosition();
  if (matched.length) return matched.slice(0, 2).map(about).join('\n\n');

  const topic = detectTopic(message);
  if (topic !== 'general') {
    const focused = buildReading(draws, question, locale, { ...spread, topic });
    return [focused.context.lens, ...focused.cards.filter(card => card.application).slice(0, 3).map(card => `${name(card.draw.id)}${colon}${card.application}`)].join('\n\n');
  }
  return `${reading.summary}\n\n${reading.nextStep}`;
}

let quotaUntil = 0;
/** Asks the model, or says why the offline engine should answer. */
export async function askModel(context: string, messages: ChatMessage[], locale: Locale): Promise<{ text: string; reasoning: string } | Fallback> {
  if (!navigator.onLine) return 'network';
  if (Date.now() < quotaUntil) return 'quota';
  let response: Response;
  try {
    response = await fetch('/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(30_000),
      body: JSON.stringify({ locale, context, messages: messages.slice(-7).map(({ role, content }) => ({ role, content: content.slice(0, 1500) })) }),
    });
  } catch (error) { return error instanceof DOMException && error.name === 'TimeoutError' ? 'down' : 'network'; }
  if (response.status === 429) {
    quotaUntil = Date.now() + (Number(response.headers.get('Retry-After')) || 60) * 1000;
    return 'quota';
  }
  try {
    const { text, reasoning } = await response.json();
    return response.ok && typeof text === 'string' && text ? { text, reasoning: typeof reasoning === 'string' ? reasoning : '' } : 'down';
  } catch { return 'down'; }
}

const KEY = 'midnight-arcana.chats.v1';
const isMessage = (m: ChatMessage) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'
  && (m.reasoning === undefined || typeof m.reasoning === 'string') && (m.offline === undefined || ['quota', 'network', 'down'].includes(m.offline));
export function parseChats(raw: string | null): Map<string, ChatMessage[]> {
  try {
    const value = JSON.parse(raw ?? '[]');
    return new Map(value.filter((entry: unknown) => Array.isArray(entry) && typeof entry[0] === 'string' && Array.isArray(entry[1]) && entry[1].every(isMessage)));
  } catch { return new Map(); }
}
/** Keeps chats small enough that they cannot crowd out saved rituals. */
export function withChat(chats: Map<string, ChatMessage[]>, key: string, messages: ChatMessage[]) {
  chats.delete(key); // re-adding makes it the newest
  if (messages.length) chats.set(key, messages.slice(-30).map(m => ({ ...m, content: m.content.slice(0, 4000), ...(m.reasoning ? { reasoning: m.reasoning.slice(0, 2000) } : {}) })));
  return [...chats].slice(-20);
}
// These throw when the browser blocks storage, like those in pastRituals.ts.
export const loadChat = (ritual: Ritual) => parseChats(localStorage.getItem(KEY)).get(chatKey(ritual)) ?? [];
/** An empty list deletes the chat. */
export const saveChat = (ritual: Ritual, messages: ChatMessage[]) =>
  localStorage.setItem(KEY, JSON.stringify(withChat(parseChats(localStorage.getItem(KEY)), chatKey(ritual), messages)));
