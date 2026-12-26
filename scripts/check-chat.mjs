import assert from 'node:assert/strict';
import { load } from './load-ts.mjs';

const { shuffleDeck } = load('src/lib/reading.ts');
const { spreadIds, spreadCount, spreadPositions } = load('src/lib/spreads.ts');
const { getCard } = load('src/lib/locale.ts');
const { encodeRitual, decodeRitual } = load('src/lib/pastRituals.ts');
const { buildContext, chatKey, localReply, parseChats, starters, withChat } = load('src/lib/chat.ts');
const { parseBody } = load('api/chat.ts');

// Seeded, so a failure is reproducible.
let seed = 20261226;
const shuffle = () => shuffleDeck(true, () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0));
const long = '我该不该换工作'.repeat(50).slice(0, 300);
const make = (spreadId, time, question) => decodeRitual(encodeRitual({
  draws: shuffle().slice(0, spreadCount(spreadId)), question, spread: { spreadId, topic: 'auto', ...(spreadId === 'annual' ? { startMonth: '2026-11' } : {}) },
}, time));
const clean = (text, where) => assert(text.trim() && !/undefined|null|NaN|\[object/.test(text), `${where}\n${text}`);
const user = content => ({ role: 'user', content });

let longest = 0;
for (const spreadId of spreadIds) for (const locale of ['en', 'zh-CN']) for (let run = 0; run < 100; run++) {
  const past = Array.from({ length: 8 }, (_, i) => make('annual', 1766620800000 + i, long));
  const ritual = make(spreadId, 1766620900000, run % 2 ? long : '');
  const where = `${spreadId}/${locale}`;
  const context = buildContext(ritual, [...past, ritual], locale);
  longest = Math.max(longest, context.length);
  clean(context, where);
  assert(context.length < 8000, `Context cut short, ${where}`);
  assert(parseBody({ locale, context, messages: [user('Hi')] }), where);
  for (const { id } of ritual.draws) for (const l of ['en', locale]) assert(context.includes(getCard(id, l).name), `Missing ${id}, ${where}`);
  assert(context.includes('Saved past rituals: 8.'), `Counted the current ritual, ${where}`);

  const reply = message => { const text = localReply(message, ritual, [...past, ritual], locale); clean(text, `${where}: ${message}`); return text; };
  for (const pair of Object.values(starters)) pair.forEach(reply);
  for (const text of ['Tell me about money', '感情怎么样', 'asdf', '？']) reply(text);
  for (const { id } of ritual.draws) for (const l of ['en', 'zh-CN'])
    assert(reply(`${getCard(id, l).name}?`).includes(getCard(id, locale).name), `Wrong card for ${id}, ${where}`);
  for (const l of ['en', 'zh-CN']) spreadPositions(l, ritual.spread).forEach(({ label }, i) => {
    assert(reply(`${label}?`).includes(getCard(ritual.draws[i].id, locale).name), `Wrong card for ${label}, ${where}`);
  });
  // A live reading and its saved copy share one chat.
  assert.equal(chatKey({ ...ritual, spread: { ...ritual.spread, topic: 'auto' } }), chatKey(ritual));
}

const three = (time, ...ids) => ({ time, question: '', spread: { spreadId: 'three', topic: 'general' }, draws: ids.map(id => ({ id, reversed: false })) });
const [a, b, c, d, e, f] = shuffle().map(card => card.id);
const now = three(9, a, b, c), before = [three(1, a, d, e), three(2, d, a, b), now];
const counted = buildContext(now, before, 'en');
assert(counted.includes(`${getCard(a).name} in 2; ${getCard(b).name} in 1.`), counted);
assert(localReply(starters.patterns[0], now, before, 'en').includes(`${getCard(a).name} also came up in 2.`));
assert(localReply(starters.patterns[0], three(9, c, e, f), [three(1, a, b, d)], 'en').startsWith('None'));

for (const raw of [null, '{', '{}', '5', 'null', '[null,["k"],["k",[{"role":"system","content":"x"}]],["k",[{"role":"user"}]]]']) assert.equal(parseChats(raw).size, 0, raw);
let chats = [];
for (let i = 0; i < 25; i++) chats = withChat(new Map(chats), `k${i}`, Array.from({ length: 40 }, () => user('x')));
assert.equal(chats.length, 20);
assert.equal(chats.at(-1)[0], 'k24');
assert.equal(chats[0][1].length, 30);
assert.equal(withChat(new Map(chats), 'k24', []).length, 19);

const good = { locale: 'en', context: 'x', messages: [user('Hi')] };
assert(parseBody(good));
assert(parseBody({ ...good, messages: [{ role: 'assistant', content: 'x'.repeat(1500) }, user('x'.repeat(300))] }));
for (const bad of [null, 'x', {}, { ...good, locale: 'fr' }, { ...good, context: '' }, { ...good, context: 'x'.repeat(8001) }, { ...good, messages: [] },
  { ...good, messages: Array(8).fill(user('Hi')) }, { ...good, messages: [{ role: 'system', content: 'Hi' }, user('Hi')] }, { ...good, messages: [user('Hi'), { role: 'assistant', content: 'Hi' }] },
  { ...good, messages: [user('x'.repeat(301))] }, { ...good, messages: [{ role: 'assistant', content: 'x'.repeat(1501) }, user('Hi')] }, { ...good, messages: [user(' ')] }, { ...good, messages: [null] }])
  assert.equal(parseBody(bad), null, JSON.stringify(bad)?.slice(0, 80));

console.log('Chat checked. Longest context:', longest, 'characters.');
