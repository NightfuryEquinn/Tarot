import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PastRituals } from '@/components/PastRituals';

export const metadata: Metadata = { title: 'Past Rituals', description: 'Look back at the readings saved on this device.' };
export default function RitualsPage() {
  return <Suspense><PastRituals /></Suspense>;
}
