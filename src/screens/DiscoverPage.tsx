import { Info, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SAMPLE_DESIGNERS, SAMPLE_DESIGNS } from '../data/sampleCatalog';
import { GarmentCategory, SampleDesign } from '../types/fashion';
import { filterDesigners, filterDesigns } from '../utils/fashionLogic';
import { SmartImage } from '../components/SmartImage';

interface DiscoverPageProps {
  onTryOnDesign: (design: SampleDesign) => void;
  onSelectDesigner: (designerId: string) => void;
  onStartCustomRequest: (designerId?: string) => void;
}

const CATEGORIES: GarmentCategory[] = [
  'All',
  'Tailoring',
  'Eveningwear',
  'Outerwear',
  'Resort Linen',
];

export function DiscoverPage({
  onTryOnDesign,
  onSelectDesigner,
  onStartCustomRequest,
}: DiscoverPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<GarmentCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const visibleDesigns = useMemo(
    () => filterDesigns(SAMPLE_DESIGNS, selectedCategory, searchQuery),
    [selectedCategory, searchQuery]
  );

  const visibleDesigners = useMemo(
    () => filterDesigners(SAMPLE_DESIGNERS, searchQuery),
    [searchQuery]
  );

  return (
    <div className="max-w-[1200px] mx-auto px-6 pt-10 space-y-12">
      {/* Header & Sample Data Boundary Notice */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E5E2DC]">
        <div>
          <p className="text-xs text-[#6B6760] mb-2">
            Discover · Sample Lookbook &amp; Independent Tailors
          </p>
          <h1 className="font-editorial text-4xl md:text-5xl font-semibold text-[#141413]">
            Curated designs &amp; studios
          </h1>
          <p className="text-sm text-[#575551] mt-2 max-w-2xl leading-relaxed">
            Explore silhouette references and specialist tailors. Load any piece into
            the Virtual Try-On staging workspace or open a studio profile to inspect
            custom-order options.
          </p>
        </div>

        <div className="flex items-start gap-2.5 bg-white border border-[#E5E2DC] rounded-lg px-4 py-3 max-w-md">
          <Info className="w-4 h-4 text-[#1C3D32] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs text-[#575551] leading-relaxed">
            <strong className="font-semibold text-[#141413]">Sample Data Notice:</strong>{' '}
            All designs, prices, and designer profiles below are sample catalog entries
            for interface demonstration, distinct from your uploaded photos and local
            request drafts.
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          role="group"
          aria-label="Filter designs by category"
          className="flex flex-wrap items-center gap-1 p-1 bg-[#F2F0EC] rounded-lg self-start"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#141413] font-semibold shadow-xs'
                    : 'text-[#575551] hover:text-[#141413]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <label htmlFor="discover-search" className="sr-only">
            Search designs or designers
          </label>
          <Search
            className="w-4 h-4 text-[#6B6760] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="discover-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search fabric, city, or designer..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#D8D4CC] rounded-md text-[#141413] placeholder:text-[#8C8881] focus:outline-none focus:border-[#1C3D32]"
          />
        </div>
      </div>

      {/* Sample Designs Grid */}
      <section aria-labelledby="sample-designs-heading" className="space-y-6">
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="sample-designs-heading"
            className="font-editorial text-3xl font-semibold text-[#141413]"
          >
            Sample fashion designs
          </h2>
          <span className="text-xs text-[#6B6760] font-mono tabular-nums">
            {visibleDesigns.length} shown
          </span>
        </div>

        {visibleDesigns.length === 0 ? (
          <div className="bg-white border border-[#E5E2DC] rounded-xl p-10 text-center">
            <p className="text-sm font-medium text-[#141413]">
              No sample designs match &ldquo;{searchQuery}&rdquo; in {selectedCategory}.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#141413] rounded-md hover:bg-[#1C3D32] transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {visibleDesigns.map((design) => (
              <article
                key={design.id}
                className="bg-white border border-[#E5E2DC] rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <div className="aspect-[3/4] bg-[#F2F0EC] overflow-hidden">
                    <SmartImage
                      src={design.imageUrl}
                      alt={design.imageAlt}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-[#6B6760]">
                      <span>Sample</span>
                      <span aria-hidden="true">·</span>
                      <span>{design.category}</span>
                    </div>
                    <h3 className="text-base font-semibold text-[#141413] leading-snug">
                      {design.title}
                    </h3>
                    <p className="text-xs text-[#575551] leading-relaxed">
                      {design.fabric} · {design.silhouette}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-[#141413] pt-1">
                      Est. {design.estimateRange} · {design.turnaroundWeeks}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-[#F0EDE6] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectDesigner(design.designerId)}
                    className="text-xs font-medium text-[#575551] hover:text-[#141413] transition-colors truncate"
                  >
                    {design.designerName}
                  </button>
                  <button
                    type="button"
                    onClick={() => onTryOnDesign(design)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#141413] rounded-md hover:bg-[#1C3D32] transition-colors whitespace-nowrap shrink-0"
                  >
                    Try On
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Sample Designers & Tailors */}
      <section aria-labelledby="sample-designers-heading" className="space-y-6 pt-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="sample-designers-heading"
            className="font-editorial text-3xl font-semibold text-[#141413]"
          >
            Sample designers &amp; tailors
          </h2>
          <span className="text-xs text-[#6B6760] font-mono tabular-nums">
            {visibleDesigners.length} studios
          </span>
        </div>

        {visibleDesigners.length === 0 ? (
          <div className="bg-white border border-[#E5E2DC] rounded-xl p-10 text-center">
            <p className="text-sm font-medium text-[#141413]">
              No sample studios match &ldquo;{searchQuery}&rdquo;.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {visibleDesigners.map((designer) => (
              <article
                key={designer.id}
                className="bg-white border border-[#E5E2DC] rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/3] bg-[#F2F0EC] overflow-hidden">
                    <SmartImage
                      src={designer.heroImageUrl}
                      alt={designer.heroImageAlt}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-[#6B6760]">
                      <span>Sample Studio</span>
                      <span aria-hidden="true">·</span>
                      <span>{designer.city}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{designer.yearsActive} yrs</span>
                    </div>
                    <h3 className="font-editorial text-2xl font-semibold text-[#141413]">
                      {designer.studioName}
                    </h3>
                    <p className="text-xs font-medium text-[#1C3D32]">
                      Lead Tailor: {designer.name}
                    </p>
                    <p className="text-sm text-[#575551] leading-relaxed pt-1">
                      {designer.specialty}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-4 border-t border-[#F0EDE6] flex items-center justify-between gap-3">
                  <span className="text-xs font-mono tabular-nums text-[#575551]">
                    From {designer.startingPrice} · {designer.turnaround}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectDesigner(designer.id)}
                      className="px-3 py-1.5 text-xs font-semibold text-[#141413] bg-[#F2F0EC] rounded-md hover:bg-[#E5E2DC] transition-colors whitespace-nowrap"
                    >
                      View Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartCustomRequest(designer.id)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#141413] rounded-md hover:bg-[#1C3D32] transition-colors whitespace-nowrap"
                    >
                      Request
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
