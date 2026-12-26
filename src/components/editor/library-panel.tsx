'use client';
import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { assetCatalogue, type AssetDefinition } from '@/assets/catalogue';
import { useEditorStore } from '@/store/editor-store';
import type { AssetCategory } from '@/types/design';

const filters: { id: AssetCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'hardscape', label: 'Stone' },
  { id: 'driftwood', label: 'Wood' },
  { id: 'plants', label: 'Plants' },
];

function useThumbnails() {
  const [images, setImages] = useState<Record<string, string>>({});
  useEffect(() => {
    let current = true;
    import('@/editor/3d/thumbnails')
      .then((m) => m.renderThumbnails())
      .then((result) => current && setImages(result))
      // Without WebGL the names still work; the viewport explains the problem.
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, []);
  return images;
}

function AssetButton({ asset, image }: { asset: AssetDefinition; image?: string }) {
  const addAsset = useEditorStore((s) => s.addAsset);
  return (
    <li>
      <button
        type="button"
        onClick={() => addAsset(asset.id)}
        aria-label={`Add ${asset.name}`}
        className="grid w-full gap-2 rounded-sm p-1.5 text-left hover:bg-fern"
      >
        <span className="grid aspect-square place-items-center overflow-hidden rounded-xs bg-[radial-gradient(circle_at_50%_40%,#4b6156,#26362d)]">
          {image && (
            // Drawn in the browser as a data URL, so there is nothing for next/image to optimise.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="size-full" />
          )}
        </span>
        <span className="px-0.5">
          <span className="block text-sm">{asset.name}</span>
          <span className="block text-xs text-lichen">{asset.dimensions.join(' × ')} cm</span>
        </span>
      </button>
    </li>
  );
}

export function LibraryPanel() {
  const images = useThumbnails();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<AssetCategory | 'all'>('all');
  const assets = assetCatalogue.filter(
    (a) =>
      a.placeable &&
      (filter === 'all' || a.category === filter) &&
      a.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <section aria-label="Library" className="grid content-start gap-3 p-4">
      <h2 className="text-xl">Library</h2>
      <label className="flex h-9 items-center gap-2 rounded-sm border border-line bg-peat px-2.5 text-lichen focus-within:border-ochre">
        <Search size={15} aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name"
          aria-label="Search the library"
          className="w-full bg-transparent text-sm text-bone outline-none placeholder:text-lichen"
        />
      </label>
      <div role="group" aria-label="Filter by type" className="flex gap-1">
        {filters.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
            className="min-h-8 rounded-sm px-2.5 text-sm text-lichen hover:text-bone aria-pressed:bg-fern aria-pressed:text-bone"
          >
            {label}
          </button>
        ))}
      </div>
      {assets.length > 0 ? (
        <ul className="grid grid-cols-3 gap-1 lg:grid-cols-2">
          {assets.map((asset) => (
            <AssetButton key={asset.id} asset={asset} image={images[asset.id]} />
          ))}
        </ul>
      ) : (
        <p className="py-6 text-sm text-lichen">Nothing matches. Try another name or type.</p>
      )}
      <p className="border-t border-line pt-3 text-xs leading-relaxed text-lichen">
        These are stand-in shapes at typical sizes. Resize them to match your own pieces.
      </p>
    </section>
  );
}
