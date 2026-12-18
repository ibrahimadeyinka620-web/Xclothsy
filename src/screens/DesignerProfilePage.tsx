import { ArrowLeft, ArrowRight, Check, Info, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PortfolioWork, SampleDesigner } from '../types/fashion';
import { SmartImage } from '../components/SmartImage';

interface DesignerProfilePageProps {
  designer: SampleDesigner;
  onBackToDiscover: () => void;
  onStartCustomRequest: (designerId: string, optionName?: string) => void;
}

export function DesignerProfilePage({
  designer,
  onBackToDiscover,
  onStartCustomRequest,
}: DesignerProfilePageProps) {
  const [selectedWork, setSelectedWork] = useState<PortfolioWork | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedWork(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="max-w-[1200px] mx-auto px-6 pt-8 space-y-14">
      {/* Back Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToDiscover}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#575551] hover:text-[#141413] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to Discover
        </button>

        <div className="flex items-center gap-2 text-xs text-[#575551]">
          <Info className="w-3.5 h-3.5 text-[#1C3D32]" aria-hidden="true" />
          <span>Sample Designer Profile · Illustrative Data</span>
        </div>
      </div>

      {/* Studio Header Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch pb-10 border-b border-[#E5E2DC]">
        <div className="lg:col-span-5">
          <div className="h-full min-h-[300px] rounded-xl overflow-hidden border border-[#E5E2DC] bg-[#F2F0EC]">
            <SmartImage
              src={designer.heroImageUrl}
              alt={designer.heroImageAlt}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6760] mb-2">
              <span>{designer.city}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{designer.yearsActive} years active</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Turnaround {designer.turnaround}</span>
            </div>

            <h1 className="font-editorial text-4xl md:text-5xl font-semibold text-[#141413]">
              {designer.studioName}
            </h1>
            <p className="text-sm font-medium text-[#1C3D32] mt-1">
              Principal Designer &amp; Tailor: {designer.name}
            </p>

            <p className="text-base text-[#575551] leading-relaxed mt-5 max-w-2xl">
              {designer.bio}
            </p>

            <div className="mt-6">
              <h2 className="text-xs font-semibold text-[#141413] mb-3">
                Craft Capabilities
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {designer.capabilities.map((cap) => (
                  <li
                    key={cap}
                    className="flex items-center gap-2 text-sm text-[#575551]"
                  >
                    <Check
                      className="w-4 h-4 text-[#1C3D32] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-[#E5E2DC] flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="block text-xs text-[#6B6760]">
                Custom commissions starting from
              </span>
              <span className="font-mono text-xl font-medium tabular-nums text-[#141413]">
                {designer.startingPrice}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onStartCustomRequest(designer.id)}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#141413] rounded-md hover:bg-[#1C3D32] transition-colors whitespace-nowrap"
            >
              Request Custom Piece
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Portfolio Archive */}
      <section aria-labelledby="portfolio-heading" className="space-y-6">
        <div>
          <h2
            id="portfolio-heading"
            className="font-editorial text-3xl font-semibold text-[#141413]"
          >
            Selected portfolio works
          </h2>
          <p className="text-sm text-[#575551] mt-1">
            Select any study piece to inspect construction notes and fabric swatches.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {designer.portfolio.map((work) => (
            <button
              key={work.id}
              type="button"
              onClick={() => setSelectedWork(work)}
              className="text-left bg-white border border-[#E5E2DC] rounded-xl overflow-hidden hover:border-[#141413] transition-colors flex flex-col justify-between"
            >
              <div className="aspect-[3/4] w-full bg-[#F2F0EC] overflow-hidden">
                <SmartImage
                  src={work.imageUrl}
                  alt={work.title}
                  fallbackTitle={work.title}
                  fallbackSwatchHex={work.swatchHex}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 w-full space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs text-[#6B6760]">
                  <span>{work.season}</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: work.swatchHex }}
                      className="w-3 h-3 rounded-full border border-black/15"
                    />
                    {work.swatchLabel}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-[#141413]">
                  {work.title}
                </h3>
                <p className="text-xs text-[#575551]">{work.fabric}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Custom Order Options */}
      <section aria-labelledby="order-options-heading" className="space-y-6">
        <div>
          <h2
            id="order-options-heading"
            className="font-editorial text-3xl font-semibold text-[#141413]"
          >
            Custom-order options
          </h2>
          <p className="text-sm text-[#575551] mt-1">
            Choose a commissioning format to pre-fill your Custom Request brief.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {designer.orderOptions.map((option) => (
            <div
              key={option.id}
              className="bg-white border border-[#E5E2DC] rounded-xl p-6 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="text-lg font-semibold text-[#141413]">
                    {option.name}
                  </h3>
                  <span className="font-mono text-sm font-medium tabular-nums text-[#1C3D32]">
                    From {option.startingEstimate}
                  </span>
                </div>
                <p className="text-xs text-[#6B6760] tabular-nums">
                  Typical lead time: {option.leadTime}
                </p>
                <p className="text-sm text-[#575551] leading-relaxed pt-1">
                  {option.includes}
                </p>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => onStartCustomRequest(designer.id, option.name)}
                  className="px-4 py-2 text-xs font-semibold text-[#141413] bg-[#F2F0EC] rounded-md hover:bg-[#141413] hover:text-white transition-colors whitespace-nowrap"
                >
                  Select &amp; Start Request
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Portfolio Work Lightbox Modal */}
      {selectedWork && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="portfolio-modal-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedWork(null)}
        >
          <div
            className="bg-white border border-[#E5E2DC] rounded-xl max-w-2xl w-full overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E2DC]">
              <div>
                <p className="text-xs text-[#6B6760]">{selectedWork.season}</p>
                <h3
                  id="portfolio-modal-title"
                  className="font-editorial text-2xl font-semibold text-[#141413]"
                >
                  {selectedWork.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedWork(null)}
                aria-label="Close portfolio item details"
                className="w-9 h-9 rounded-md border border-[#E5E2DC] flex items-center justify-center text-[#141413] hover:bg-[#F2F0EC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2">
              <div className="aspect-[3/4] bg-[#F2F0EC]">
                <SmartImage
                  src={selectedWork.imageUrl}
                  alt={selectedWork.title}
                  fallbackTitle={selectedWork.title}
                  fallbackSwatchHex={selectedWork.swatchHex}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-[#6B6760]">Material</p>
                    <p className="text-sm text-[#141413] mt-0.5">{selectedWork.fabric}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#6B6760]">
                      Construction Notes
                    </p>
                    <p className="text-sm text-[#575551] leading-relaxed mt-0.5">
                      {selectedWork.notes}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: selectedWork.swatchHex }}
                      className="w-5 h-5 rounded-full border border-black/15"
                    />
                    <span className="text-xs text-[#575551]">
                      Swatch: {selectedWork.swatchLabel}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const workTitle = selectedWork.title;
                    setSelectedWork(null);
                    onStartCustomRequest(designer.id, workTitle);
                  }}
                  className="w-full px-4 py-2.5 text-xs font-semibold text-white bg-[#141413] rounded-md hover:bg-[#1C3D32] transition-colors"
                >
                  Request Similar Piece
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
