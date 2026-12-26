import type { Metadata } from 'next';
import { assetCatalogue, assetFamilies } from '@/assets/catalogue';
import { thumbnailUrl } from '@/assets/models';
import { Nav } from '@/components/layout/nav';

export const metadata: Metadata = { title: 'Library' };

export default function LibraryPage() {
  return (
    <main>
      <Nav />
      <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
        <h1 className="text-4xl">Library</h1>
        <p className="mt-2 mb-8 max-w-xl text-lichen">
          Everything you can place today. The models are generated to typical sizes, not scanned
          from real pieces.
        </p>
        <ul className="border-t border-line">
          {assetFamilies.map((family) => (
            <li
              key={family.id}
              className="grid gap-x-8 gap-y-4 border-b border-line py-6 md:grid-cols-[16rem_1fr]"
            >
              <div>
                <h2 className="text-2xl">{family.name}</h2>
                <p className="text-lichen">{family.material}</p>
              </div>
              <ul className="grid grid-cols-3 gap-4">
                {assetCatalogue
                  .filter((a) => a.family === family.id)
                  .map((a) => (
                    <li key={a.id} className="text-sm">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={thumbnailUrl(a)}
                        alt={`${a.name}, ${a.shape.toLowerCase()}`}
                        width={256}
                        height={256}
                        loading="lazy"
                        className="room mb-2 aspect-square w-full"
                      />
                      {a.shape}
                      <span className="block text-lichen">{a.dimensions.join(' × ')} cm</span>
                    </li>
                  ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
