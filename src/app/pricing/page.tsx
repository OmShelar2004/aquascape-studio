import type { Metadata } from 'next';
import { PlannedPage } from '@/components/layout/nav';

export const metadata: Metadata = { title: 'Pricing' };

export default function Page() {
  return (
    <PlannedPage title="Pricing">
      There are no paid plans yet. Everything in the studio is free to use.
    </PlannedPage>
  );
}
