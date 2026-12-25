import type { Metadata } from 'next';
import { HistoryHub } from '@/components/HistoryHub';
import { histories, validateHistories } from '@/data/history';
import { cards } from '@/data/cards';
import { getCard } from '@/lib/locale';

export const metadata: Metadata = { title: 'History & Stories', description: 'Discover the history, art, and symbolism behind all 78 tarot cards.' };
export default function HistoryPage() {
  validateHistories();
  const summaries = cards.map(({ id, image, arcana, suit, name }) => ({
    id, image, arcana, suit,
    name: { en: name, 'zh-CN': getCard(id, 'zh-CN').name },
    teaser: { en: histories[id].en.teaser, 'zh-CN': histories[id]['zh-CN'].teaser },
  }));
  return <HistoryHub summaries={summaries} />;
}
