import assert from 'node:assert/strict';
import { load } from './load-ts.mjs';

const { cards } = load('src/data/cards.ts');
const { shuffleDeck, buildReading, cardById } = load('src/lib/reading.ts');
const { spreadIds, spreadCount } = load('src/lib/spreads.ts');
const { hardUpright, easyReversed } = load('src/lib/guidance.ts');
const { encodeRitual, decodeRitual, parseRituals } = load('src/lib/pastRituals.ts');

// Seeded source, so a failure is reproducible.
let seed = 20261225;
const source = () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return (t ^ (t >>> 14)) >>> 0;
};
// Results come from another VM realm, so compare by value.
const same = (a, b, message) => assert.equal(JSON.stringify(a), JSON.stringify(b), message);
const words = text => text.trim().split(/\s+/).length;
const strings = value => typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];
const occurrences = (text, part) => text.split(part).length - 1;

for (const id of [...hardUpright, ...easyReversed]) assert(cardById.has(id), `Unknown card in tone table: ${id}`);

const summaryLimit = { three: 75, five: 95, celtic: 105, annual: 90 };
const totals = {};
for (const spreadId of spreadIds) for (const locale of ['en', 'zh-CN']) {
  let sum = 0;
  const runs = 300;
  for (let run = 0; run < runs; run++) {
    const draws = shuffleDeck(run % 4 > 0, source).slice(0, spreadCount(spreadId));
    const topic = ['auto', 'general', 'relationships', 'work', 'finances', 'growth'][run % 6];
    const spread = { spreadId, topic, ...(spreadId === 'annual' ? { startMonth: '2026-11' } : {}) };
    const question = run % 2 ? 'Should I change jobs?' : '';
    const report = buildReading(draws, question, locale, spread);
    const where = `${spreadId}/${locale}: ${draws.map(d => d.id + (d.reversed ? 'r' : '')).join(' ')}`;

    for (const text of strings(report)) assert(!/undefined|null|NaN|\[object|\s{2}|\.\.|。。/.test(text), `${where}\n${text}`);
    const visible = [
      report.summary, report.nextStep, report.reflection, report.context.lens,
      ...report.quarters.map(q => q.text), ...report.connections.map(c => c.text),
      ...report.cards.flatMap(c => [c.explanation, c.meaning.text, c.application, c.meaning.advice]),
    ].filter(Boolean);
    const all = visible.join('\n');
    const guidance = report.nextStep;
    for (const { meaning, explanation } of report.cards) {
      assert(explanation, where);
      assert.equal(occurrences(all, meaning.advice), meaning.advice === guidance ? 2 : 1, `Repeated advice, ${where}\n${meaning.advice}`);
    }
    const tips = report.cards.map(c => c.application).filter(Boolean);
    assert.equal(new Set(tips).size, tips.length, `Repeated tip, ${where}`);
    assert(tips.length, `No topic tip, ${where}`);

    assert(report.connections.length >= 1, `No connections, ${where}`);
    for (const list of [report.connections.map(c => c.ids.join()), report.connections.map(c => c.title), report.connections.map(c => c.text.split(/(?<=[.。])\s*/).at(-1))])
      assert.equal(new Set(list).size, list.length, `Repeated connection, ${where}`);
    if (locale === 'en') {
      assert(words(report.summary) <= summaryLimit[spreadId], `Long summary (${words(report.summary)}), ${where}\n${report.summary}`);
      for (const c of report.connections) assert(words(c.text) <= 50, `Long connection (${words(c.text)}), ${where}\n${c.text}`);
      for (const c of report.cards) assert(words(c.explanation) <= 35, `Long explanation, ${where}\n${c.explanation}`);
      sum += words(all);
    } else sum += all.length;

    // A past ritual must rebuild exactly the same report from its stored row.
    const row = JSON.parse(JSON.stringify(encodeRitual({ draws, question, spread }, 1766620800000 + run)));
    const ritual = decodeRitual(row);
    assert(ritual, `Row did not decode, ${where}`);
    assert(JSON.stringify(row).length - question.length < 100, `Row too large: ${JSON.stringify(row)}`);
    same(buildReading(ritual.draws, ritual.question, locale, ritual.spread), report, `Past ritual differs, ${where}`);
  }
  totals[`${spreadId}/${locale}`] = Math.round(sum / runs);
}

// The same position must read differently for different cards.
for (const index of [0, 1, 4]) {
  const texts = new Set(cards.flatMap(card => [false, true].map(reversed => {
    const rest = cards.filter(c => c.id !== card.id).slice(0, 4).map(c => ({ id: c.id, reversed: false }));
    rest.splice(index, 0, { id: card.id, reversed });
    return buildReading(rest, '', 'en', { spreadId: 'five' }).cards[index].explanation;
  })));
  assert(texts.size >= 150, `Position ${index} gives only ${texts.size} texts for 156 card faces`);
}

const good = [1766620800000, 'three', 'work', '', '00021a', 'Q'];
assert(decodeRitual(good));
for (const [i, bad] of [[0, 'x'], [0, -1], [1, 'two'], [1, 'five'], [2, 'luck'], [4, '0000ZZ'], [4, '0001'], [4, '00024c'], [4, '000001'], [5, 'x'.repeat(301)], [5, 7]])
  assert.equal(decodeRitual(good.with(i, bad)), null, `Accepted a corrupt row: ${good.with(i, bad)}`);
assert.equal(decodeRitual(good.with(1, 'annual')), null);
same(parseRituals('{'), []);
same(parseRituals(null), []);
assert.equal(parseRituals(JSON.stringify([null, 'x', good, [1]])).length, 1);

console.log('Readings checked. Average report length (words; characters for Chinese):', totals);
