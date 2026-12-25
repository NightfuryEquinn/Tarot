import type { Locale } from '../lib/locale';
import type { TarotCard } from './cards';

export type Story = {
  teaser: string;
  origin: string[];
  evolution: string[];
  symbols: { name: string; text: string }[];
  today: string[];
  detail: string;
  sources: string[];
};
export type BilingualStory = { en: Story; 'zh-CN': Story };
export type HistoryCard = { id: string; image: string; name: Record<Locale, string> };
export type HistorySummary = HistoryCard & Pick<TarotCard, 'arcana' | 'suit'> & { teaser: Record<Locale, string> };
