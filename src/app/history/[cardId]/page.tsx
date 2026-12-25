import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cards, type TarotCard } from '@/data/cards';
import { getCard } from '@/lib/locale';
import { histories, validateHistories } from '@/data/history';
import { HistoryArticle } from '@/components/HistoryArticle';

const historyCard = ({ id, image, name }: TarotCard) => ({ id, image, name: { en: name, 'zh-CN': getCard(id, 'zh-CN').name } });

export const dynamicParams = false;
export function generateStaticParams() {
  validateHistories();
  return cards.map(card => ({ cardId: card.id }));
}
export async function generateMetadata({ params }: { params: Promise<{ cardId: string }> }): Promise<Metadata> {
  const { cardId } = await params;
  const card = cards.find(c => c.id === cardId);
  return card ? { title: `${card.name} · History & Stories`, description: histories[cardId].en.teaser } : {};
}
export default async function CardHistoryPage({ params }: { params: Promise<{ cardId: string }> }) {
  const { cardId } = await params;
  const index = cards.findIndex(c => c.id === cardId);
  if (index < 0) notFound();
  const previous = cards[index - 1], next = cards[index + 1];
  return <HistoryArticle card={historyCard(cards[index])} previous={previous && historyCard(previous)}
    next={next && historyCard(next)} story={histories[cardId]} />;
}
