import type { Metadata } from 'next';
import { PlannedPage } from '@/components/layout/nav';

export const metadata: Metadata = { title: 'Community gallery' };

export default function Page() {
  return <PlannedPage title="Community gallery">Sharing designs isn’t available yet.</PlannedPage>;
}
