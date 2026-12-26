import type { Metadata } from 'next';
import { Nav } from '@/components/layout/nav';
import { ProjectList } from '@/components/projects/project-list';

export const metadata: Metadata = { title: 'My designs' };

export default function DashboardPage() {
  return (
    <main>
      <Nav />
      <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
        <h1 className="text-4xl">My designs</h1>
        <p className="mt-2 mb-8 text-lichen">
          Kept in this browser only. Clearing site data deletes them.
        </p>
        <ProjectList />
      </section>
    </main>
  );
}
