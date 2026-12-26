import Link from 'next/link';
import { buttonClass } from '@/components/ui/button';

export function Nav() {
  return (
    <nav aria-label="Main" className="flex h-18 items-center gap-2 px-5 sm:gap-5 sm:px-8">
      <Link href="/" className="mr-auto font-display text-lg whitespace-nowrap sm:text-xl">
        Aquascape Studio
      </Link>
      <Link href="/library" className="px-1 text-sm text-lichen hover:text-bone max-sm:hidden">
        Library
      </Link>
      <Link
        href="/dashboard"
        className="whitespace-nowrap px-1 text-sm text-lichen hover:text-bone"
      >
        My designs
      </Link>
      <Link href="/create" className={buttonClass('primary', 'whitespace-nowrap max-sm:px-2.5')}>
        New design
      </Link>
    </nav>
  );
}

/** Shell for pages whose feature isn't built yet. Says so plainly. */
export function PlannedPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main>
      <Nav />
      <section className="px-5 py-16 sm:px-8">
        <h1 className="mb-4 text-4xl">{title}</h1>
        <p className="max-w-lg text-lichen">{children}</p>
      </section>
    </main>
  );
}
