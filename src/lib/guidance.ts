import { local, type Locale } from './locale';
import type { Meaning } from '../data/cards';
import type { ReadingTopic } from './topics';
import type { PositionRole } from './spreads';

/** Upright usually supports and reversed usually strains. These faces are the exceptions. */
export const hardUpright = new Set([
  'major-15', 'major-16', 'major-18', 'wands-05', 'wands-10', 'cups-05',
  'swords-02', 'swords-03', 'swords-05', 'swords-08', 'swords-09', 'swords-10', 'pentacles-05',
]);
export const easyReversed = new Set([
  'major-05', 'major-15', 'major-18', 'wands-10', 'cups-04', 'cups-05', 'cups-07',
  'swords-03', 'swords-05', 'swords-07', 'swords-08', 'swords-09', 'swords-10', 'pentacles-04', 'pentacles-05',
]);
export type Tone = 'ease' | 'hard';
export const toneOf = ({ id, reversed }: { id: string; reversed: boolean }): Tone =>
  (reversed ? easyReversed.has(id) : !hardUpright.has(id)) ? 'ease' : 'hard';

/** `near` is the Celtic Cross near-future position, which shares the future role. */
type Voice = PositionRole | 'near';
type Line = [en: string, zh: string];
/** {k} is the drawn face, {o} the card's other face. The second line is used only when the two faces differ in tone. */
const voices: Record<Voice, Record<Tone, [Line, Line]>> = {
  present: {
    ease: [['“{k}” is what you have to work with right now.', '「{k}」是你眼下可以依靠的力量。'],
      ['Neglected, it can slip into “{o}”.', '若被忽略，它可能滑向「{o}」。']],
    hard: [['“{k}” is the pressure point right now.', '「{k}」是眼下压力最大的地方。'],
      ['The card’s other face, “{o}”, shows what relief could look like.', '这张牌的另一面「{o}」，提示缓解之后的样子。']],
  },
  challenge: {
    ease: [['“{k}” is hard to reach right now, or easy to overdo.', '「{k}」眼下要么难以做到，要么容易过头。'],
      ['Watch for the slide into “{o}”.', '留意它是否正滑向「{o}」。']],
    hard: [['“{k}” is what stands in the way.', '挡在前面的，是「{k}」。'],
      ['Working toward “{o}” loosens it.', '朝「{o}」努力，会让它松动。']],
  },
  root: {
    ease: [['“{k}” is the footing underneath this.', '「{k}」是这件事底下的根基。'],
      ['Where it wears thin, “{o}” shows up.', '根基变薄的地方，就会出现「{o}」。']],
    hard: [['“{k}” sits beneath this, often unspoken.', '「{k}」藏在这件事底下，常常没有说出口。'],
      ['The need under it is closer to “{o}”.', '它背后真正的需要，更接近「{o}」。']],
  },
  advice: {
    ease: [['Lead with “{k}”.', '从「{k}」入手。'],
      ['Stop before it tips into “{o}”.', '在它变成「{o}」之前收住。']],
    hard: [['Face “{k}” before anything else.', '先正视「{k}」，再谈其他。'],
      ['Then aim for “{o}”.', '然后把方向放在「{o}」上。']],
  },
  future: {
    ease: [['On the current path, “{k}” is within reach.', '照目前的方向走，「{k}」并不遥远。'],
      ['Left to drift, it can turn into “{o}”.', '若放任不管，它也可能变成「{o}」。']],
    hard: [['On the current path, this leads into “{k}”.', '照目前的方向走，会遇上「{k}」。'],
      ['A change now points it toward “{o}”.', '现在做出改变，就能转向「{o}」。']],
  },
  near: {
    ease: [['“{k}” is likely to show up soon.', '「{k}」可能很快就会出现。'],
      ['Meet it early, before it becomes “{o}”.', '早一点回应，别等它变成「{o}」。']],
    hard: [['“{k}” may show up soon.', '不久之后，可能会碰到「{k}」。'],
      ['Steering toward “{o}” softens it.', '往「{o}」的方向调整，会缓和一些。']],
  },
  past: {
    ease: [['“{k}” helped bring you here.', '「{k}」曾帮助你走到今天。'],
      ['If it has faded, you may feel “{o}” instead.', '如果它已经淡去，你现在感受到的可能是「{o}」。']],
    hard: [['“{k}” left its mark on this.', '「{k}」在这件事上留下了痕迹。'],
      ['You may already be moving toward “{o}”.', '你也许已经在走向「{o}」。']],
  },
  aims: {
    ease: [['You are aiming for “{k}”.', '你追求的是「{k}」。'],
      ['The risk along the way is “{o}”.', '路上要当心的是「{o}」。']],
    hard: [['“{k}” is shaping your goal, perhaps more than you would like.', '「{k}」正影响着你的目标，也许比你愿意承认的更多。'],
      ['What you want may be closer to “{o}”.', '你真正想要的，可能更接近「{o}」。']],
  },
  self: {
    ease: [['You are meeting this with “{k}”.', '你正以「{k}」来面对这件事。'],
      ['Under stress, that can turn into “{o}”.', '压力大时，它可能变成「{o}」。']],
    hard: [['“{k}” is coloring how you respond.', '「{k}」正影响着你的回应方式。'],
      ['The adjustment to try is “{o}”.', '可以试着调整到「{o}」。']],
  },
  environment: {
    ease: [['The people and conditions around you offer “{k}”.', '身边的人与环境，能带给你「{k}」。'],
      ['Stay alert to its other side, “{o}”.', '也要留意它的另一面「{o}」。']],
    hard: [['“{k}” is coming from around you, not only from you.', '「{k}」来自周围的环境，不全是你的问题。'],
      ['Look for the person or place that offers “{o}”.', '找一找能带来「{o}」的人或地方。']],
  },
  hopes: {
    ease: [['You hope for “{k}”.', '你盼望的是「{k}」。'],
      ['The fear beneath it is “{o}”.', '藏在底下的担心，是「{o}」。']],
    hard: [['You fear “{k}”.', '你担心的是「{k}」。'],
      ['The hope beneath it is “{o}”.', '藏在底下的盼望，是「{o}」。']],
  },
  guide: {
    ease: [['Return to “{k}” whenever the year feels scattered.', '这一年里，每当觉得散乱，就回到「{k}」。'],
      ['Treat “{o}” as a sign you have drifted.', '一旦出现「{o}」，就说明你偏离了重心。']],
    hard: [['“{k}” is the lesson that runs through the year.', '「{k}」是贯穿这一年的课题。'],
      ['Each step toward “{o}” counts.', '每朝「{o}」走一步，都算数。']],
  },
  month: {
    ease: [['A good month for “{k}”.', '这个月适合「{k}」。'],
      ['Watch for “{o}”.', '留意「{o}」的苗头。']],
    hard: [['“{k}” may test you this month.', '这个月，「{k}」可能会考验你。'],
      ['Make room for “{o}”.', '给「{o}」留一点空间。']],
  },
};
const sentenceCase = (text: string) => text.replace(/^“\p{Ll}/u, start => start.toUpperCase());
/** Reads a card through its position, using both of its faces. */
export function explainPosition(voice: Voice, tone: Tone, otherTone: Tone, keyword: string, other: string, locale: Locale) {
  const [main, turn] = voices[voice][tone];
  const fill = (line: Line) => sentenceCase(local(locale, ...line)
    .replace('{k}', keyword.toLowerCase()).replace('{o}', other.toLowerCase()));
  return tone === otherTone ? fill(main) : `${fill(main)}${local(locale, ' ', '')}${fill(turn)}`;
}

type Approach = 'active' | 'boundaries' | 'changing' | 'connecting' | 'pausing';
const approaches: Record<string, Approach> = {
  action: 'active', courage: 'active', creativity: 'active', purpose: 'active', independence: 'active',
  boundaries: 'boundaries', conflict: 'boundaries', responsibility: 'boundaries', balance: 'boundaries', stability: 'boundaries',
  change: 'changing', release: 'changing', uncertainty: 'changing', recovery: 'changing',
  connection: 'connecting', generosity: 'connecting', trust: 'connecting', hope: 'connecting',
};
const tips: Record<ReadingTopic, Record<Approach, [string, string]>> = {
  general: {
    active: ['Try one small, doable step and see what changes before committing more.', '先迈出一小步力所能及的行动，看看效果，再决定是否继续投入。'],
    boundaries: ['Separate what is yours to handle from obligations that belong to others.', '分清哪些事属于自己负责，哪些本应由他人承担。'],
    changing: ['Notice what is shifting and keep one steady daily routine while you adjust.', '看清正在变化的部分，在适应期里保留一项让你安心的日常习惯。'],
    connecting: ['Stay open to support around you and share what you need in plain words.', '对身边的支持保持开放，用平实的话说出自己的需要。'],
    pausing: ['Give yourself a moment to notice the pattern before deciding how to respond.', '先给自己一点时间看清眼前的规律，再决定怎样回应。'],
  },
  relationships: {
    active: ['Start one honest conversation or shared activity that shows your care in action.', '通过一次坦诚的对话或共同参与的小事，用行动表达你的心意。'],
    boundaries: ['State your need or boundary clearly, then listen to the other person without guessing their motives.', '清楚表达自己的需要或界限，也认真倾听对方，不急着猜测对方的用意。'],
    changing: ['Let go of old expectations that no longer fit, and talk about what both of you truly want now.', '放下已经不再适合这段关系的旧期待，聊聊双方现在真正想要什么。'],
    connecting: ['Build trust through small, warm gestures and give each other room to respond naturally.', '通过日常温暖的小举动积累信任，也给彼此自然回应的空间。'],
    pausing: ['Watch whether care, trust, and effort go both ways over time instead of judging by a single moment.', '拉长时间看看关心、信任和付出是否双向流动，不必凭某一个瞬间下定论。'],
  },
  work: {
    active: ['Test your idea or skill on a small task where you can quickly see the result.', '在一项能快速看到结果的小任务上，先试试你的想法或能力。'],
    boundaries: ['Make sure roles, deadlines, and support are clear before taking on extra work.', '在接下更多任务前，先确认清楚职责、期限和能获得的支持。'],
    changing: ['Update the part of your routine that is slowing you down while keeping what already works.', '调整工作或学习中拖慢节奏的做法，同时保留已经有效的习惯。'],
    connecting: ['Share credit, ask for practical feedback, and lean on people whose skills complement yours.', '主动交流想法、寻求实在的反馈，并与能力互补的人合作。'],
    pausing: ['Check recent feedback and your own energy before deciding whether to push ahead or change course.', '先回顾近期的反馈和自己的精力状态，再决定是继续坚持还是调整方向。'],
  },
  finances: {
    active: ['Take one simple step to see your numbers clearly, such as comparing real income and spending.', '先做一件能看清账目的小事，比如核对一下实际的收入和支出。'],
    boundaries: ['List what you already owe or spend, and check what you can comfortably afford before adding more.', '先列出现有的开销与责任，确认自己能稳妥承受后，再考虑新的支出。'],
    changing: ['Leave a buffer for unexpected costs instead of assuming everything will stay the same.', '为意料之外的开销留出余地，不要假设所有情况都会一成不变。'],
    connecting: ['Keep money agreements fair and clear so generosity never turns into hidden pressure.', '让涉及金钱或资源的约定公开透明，别让好意变成隐形的压力。'],
    pausing: ['Check the real numbers and terms first, and let clear facts guide any money decision.', '先核实清楚数字和条款，用确凿的事实来指导每一次财务决定。'],
  },
  growth: {
    active: ['Practice one small daily habit that matches your values and see how it feels in real life.', '在日常里练习一个符合自己心意的小习惯，感受它给生活带来的变化。'],
    boundaries: ['Notice where high standards turn into harsh self-pressure, and set a kinder, realistic goal.', '留意高标准何时变成了对自己的苛责，换成一个温和且能做到的目标。'],
    changing: ['Allow yourself to outgrow an old label; trying something new does not lock in your whole future.', '允许自己走出过去的标签；一次新的尝试并不需要决定一辈子。'],
    connecting: ['Treat yourself with the same patience and encouragement you would offer a close friend.', '像对待好朋友那样，给自己多一点耐心、鼓励与接纳。'],
    pausing: ['Make room for quiet rest and reflection, and pay attention to what helps you feel grounded.', '给休息和独处留出空间，留意哪些事能让自己真正踏实下来。'],
  },
};

/** Themes are listed by importance, so the first one decides the tip. */
export const topicTip = (meaning: Meaning, topic: ReadingTopic, locale: Locale) =>
  local(locale, ...tips[topic][approaches[meaning.themes[0]] ?? 'pausing']);
