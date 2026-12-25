import { spreadCount } from './spreads';
import type { ReadingState } from './reading';
export type RitualStage = 'intention' | 'shuffle' | 'choose' | 'reveal' | 'reading';
export function resumeRitual(reading: ReadingState): { stage: RitualStage; focus: number } {
  if (!reading.deck.length) return { stage: 'intention', focus: 0 };
  if (!reading.revealed.length) return { stage: 'choose', focus: 0 };
  const focus = reading.selected.findIndex(index => !reading.revealed.includes(reading.deck[index].id));
  return focus < 0 ? { stage: 'reading', focus: spreadCount(reading.spreadId)-1 } : { stage: 'reveal', focus };
}
export function nextReveal(reading: ReadingState, focus: number) {
  return reading.selected.findIndex((index, slot) => slot > focus && !reading.revealed.includes(reading.deck[index].id));
}
