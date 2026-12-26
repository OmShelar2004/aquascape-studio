import type { Metadata } from 'next';
import { PlannedPage } from '@/components/layout/nav';

export const metadata: Metadata = { title: 'Accounts' };

export default function Page() {
  return (
    <PlannedPage title="Accounts">
      Accounts aren’t available yet. You can design without one; your work is saved in this browser.
    </PlannedPage>
  );
}
