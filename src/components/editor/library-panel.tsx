'use client';
import { Search, ZoomIn } from 'lucide-react';
import { useState } from 'react';
import { assetCatalogue, assetFamilies, type AssetDefinition } from '@/assets/catalogue';
import { thumbnailUrl } from '@/assets/models';
import { useEditorStore } from '@/store/editor-store';
import type { AssetCategory } from '@/types/design';
import { DragPicture, startAssetDrag, wasJustDragged } from './asset-drag';
import { AssetPreview } from './asset-preview';

const filters: { id: AssetCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'hardscape', label: 'Stone' },
  { id: 'driftwood', label: 'Wood' },
  { id: 'plants', label: 'Plants' },
];

function AssetCard({ asset, onPreview }: { asset: AssetDefinition; onPreview: () => void }) {
  const addAsset = useEditorStore((s) => s.addAsset);
  const title = `${asset.name}, ${asset.shape.toLowerCase()}`;
  return (
    <li className="group relative">
      <button
        type="button"
        aria-label={`Add ${title}`}
        onPointerDown={(e) => startAssetDrag(e, asset)}
        onClick={() => !wasJustDragged() && addAsset(asset.id)}
        className="grid w-full cursor-grab! gap-1 rounded-sm p-1 text-left select-none hover:bg-fern"
      >
        <span className="aspect-square overflow-hidden rounded-xs bg-[radial-gradient(circle_at_50%_40%,#4b6156,#26362d)]">
          {/* Already small and compressed; next/image would only add a round trip. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumbnailUrl(asset)}
            alt=""
            width={256}
            height={256}
            loading="lazy"
            draggable={false}
            className="size-full"
          />
        </span>
        <span className="text-sm leading-tight">{asset.shape}</span>
        <span className="text-xs text-lichen">{asset.dimensions.join('×')}</span>
      </button>
      <button
        type="button"
        title="Look closer"
        aria-label={`Look closer at ${title}`}
        onClick={onPreview}
        className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-xs bg-peat/75 text-bone hover:bg-peat focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
      >
        <ZoomIn size={15} />
      </button>
    </li>
  );
}

export function LibraryPanel() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<AssetCategory | 'all'>('all');
  const [preview, setPreview] = useState<AssetDefinition | null>(null);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const groups = assetFamilies
    .filter((family) => filter === 'all' || family.category === filter)
    .map((family) => ({
      family,
      assets: assetCatalogue.filter((a) => {
        const text = `${a.name} ${a.shape} ${a.material}`.toLowerCase();
        return a.family === family.id && words.every((word) => text.includes(word));
      }),
    }))
    .filter(({ assets }) => assets.length > 0);

  return (
    <section aria-label="Library" className="grid content-start gap-3 p-4">
      <h2 className="text-xl">Library</h2>
      <label className="flex h-9 items-center gap-2 rounded-sm border border-line bg-peat px-2.5 text-lichen focus-within:border-ochre">
        <Search size={15} aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search stone, wood, plants"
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
      <p className="text-xs text-lichen">
        <span className="[@media(hover:none)]:hidden">Drag into the tank, or click to add. </span>
        <span className="[@media(hover:hover)]:hidden">Tap to add. </span>
        Sizes are length, height and depth in cm.
      </p>
      {groups.length === 0 && (
        <p className="py-6 text-sm text-lichen">Nothing matches. Try another name or type.</p>
      )}
      {groups.map(({ family, assets }) => (
        <section key={family.id} aria-label={family.name} className="border-t border-line pt-3">
          <h3 className="mb-1.5 text-sm font-semibold">{family.name}</h3>
          <ul className="-mx-1 grid grid-cols-3 gap-1 max-lg:sm:grid-cols-5">
            {assets.map((asset) => (
              <AssetCard key={asset.id} asset={asset} onPreview={() => setPreview(asset)} />
            ))}
          </ul>
        </section>
      ))}
      <p className="border-t border-line pt-3 text-xs leading-relaxed text-lichen">
        These models are generated, not scans of real pieces. Resize them to match your own.
      </p>
      <DragPicture />
      {preview && <AssetPreview asset={preview} onClose={() => setPreview(null)} />}
    </section>
  );
}
