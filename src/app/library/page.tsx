import type { Metadata } from 'next';
import { assetCatalogue } from '@/assets/catalogue';
import { Nav } from '@/components/layout/nav';

export const metadata: Metadata = { title: 'Library' };

export default function LibraryPage() {
  return (
    <main>
      <Nav />
      <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
        <h1 className="text-4xl">Library</h1>
        <p className="mt-2 mb-8 max-w-xl text-lichen">
          Everything you can place today. All of it is stand-in shapes generated at typical sizes,
          not scans of real pieces.
        </p>
        <ul className="border-t border-line">
          {assetCatalogue
            .filter((a) => a.placeable)
            .map((a) => (
              <li
                key={a.id}
                className="grid gap-x-6 border-b border-line py-3 sm:grid-cols-[12rem_1fr_auto]"
              >
                <span className="font-display text-lg">{a.name}</span>
                <span className="text-lichen">{a.material}</span>
                <span>{a.dimensions.join(' × ')} cm</span>
              </li>
            ))}
        </ul>
      </section>
    </main>
  );
}
