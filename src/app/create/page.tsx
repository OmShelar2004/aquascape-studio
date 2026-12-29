import type { Metadata } from 'next';
import { Nav } from '@/components/layout/nav';
import { CreateForm } from '@/components/projects/create-form';

export const metadata: Metadata = { title: 'New design' };

export default function CreatePage() {
  return (
    <main>
      <Nav />
      <CreateForm />
    </main>
  );
}
