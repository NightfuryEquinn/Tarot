import type { Metadata } from 'next';
import { Terms } from '@/components/Terms';

export const metadata: Metadata = { title: 'Terms & Privacy', description: 'Terms of use, disclaimers, and how your data is handled.' };
export default function TermsPage() {
  return <Terms />;
}
