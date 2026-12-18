import { ArrowRight, Layers, Scissors, Sparkles } from 'lucide-react';
import { HERO_ATELIER_IMAGE, SAMPLE_DESIGNS } from '../data/sampleCatalog';
import { AppScreen, SampleDesign } from '../types/fashion';
import { SmartImage } from '../components/SmartImage';

interface HomePageProps {
  onNavigate: (screen: AppScreen) => void;
  onTryOnDesign: (design: SampleDesign) => void;
  onSelectDesigner: (designerId: string) => void;
}

export function HomePage({
  onNavigate,
  onTryOnDesign,
  onSelectDesigner,
}: HomePageProps) {
  const featuredDesigns = SAMPLE_DESIGNS.slice(0, 3);

  return (
    <div className="space-y-20">
      {/* Split Editorial Hero */}
      <section className="max-w-[1200px] mx-auto px-6 pt-10 md:pt-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#1C3D32] mb-4">
                Bespoke Discovery · Virtual Reference Staging · Custom Tailoring
              </p>
              <h1 className="font-editorial text-[clamp(2.5rem,4.4vw,4rem)] leading-[1.06] font-semibold text-[#141413] text-balance mb-6">
                From inspiration lookbook to a garment cut for you.
              </h1>
              <p className="text-base text-[#575551] leading-relaxed max-w-xl mb-8">
                SkillShow Fashion guides you from browsing independent garment designs
                to staging your photo alongside a reference silhouette, reviewing
                verified tailor portfolios, and drafting a structured custom request.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('discover')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#141413] rounded-md hover:bg-[#1C3D32] transition-colors whitespace-nowrap"
                >
                  Explore Designs &amp; Tailors
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('try-on')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#141413] bg-white border border-[#D8D4CC] rounded-md hover:border-[#141413] transition-colors whitespace-nowrap"
                >
                  Stage Virtual Try-On
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('designer-preview')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#1C3D32] bg-[#1C3D32]/5 border border-[#1C3D32]/30 rounded-md hover:bg-[#1C3D32]/10 transition-colors whitespace-nowrap"
                >
                  I'm a Designer — Preview My Design
                </button>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-[#E5E2DC] flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-4 gap-y-1.5 text-xs text-[#6B6760]">
              <span>Sample catalog active</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span>Clothsy AI try-on</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span>Local custom-brief drafts</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[340px] lg:min-h-[480px] rounded-xl overflow-hidden border border-[#E5E2DC] bg-[#F2F0EC]">
              <SmartImage
                src={HERO_ATELIER_IMAGE}
                alt="Tailored ivory wool blazer on an atelier dress form beside fabric swatches"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Platform Journey */}
      <section className="border-y border-[#E5E2DC] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 py-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-editorial text-3xl font-semibold text-[#141413]">
                How SkillShow Fashion works
              </h2>
              <p className="text-sm text-[#575551] mt-1">
                Three focused steps connecting style discovery with bespoke craft.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('request')}
              className="text-sm font-medium text-[#1C3D32] hover:underline self-start md:self-auto whitespace-nowrap"
            >
              Jump directly to Custom Request →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="pt-4 border-t border-[#E5E2DC]">
              <div className="flex items-center gap-2 text-xs font-mono text-[#6B6760] mb-2">
                <Layers className="w-3.5 h-3.5 text-[#1C3D32]" aria-hidden="true" />
                <span>01. Discover</span>
              </div>
              <h3 className="text-base font-semibold text-[#141413] mb-2">
                Browse silhouettes &amp; ateliers
              </h3>
              <p className="text-sm text-[#575551] leading-relaxed">
                Filter sample garment references by category and inspect independent
                tailor specialties, lead times, and portfolio work.
              </p>
            </div>

            <div className="pt-4 border-t border-[#E5E2DC]">
              <div className="flex items-center gap-2 text-xs font-mono text-[#6B6760] mb-2">
                <Sparkles className="w-3.5 h-3.5 text-[#1C3D32]" aria-hidden="true" />
                <span>02. Visualise</span>
              </div>
              <h3 className="text-base font-semibold text-[#141413] mb-2">
                Preview with Clothsy AI
              </h3>
              <p className="text-sm text-[#575551] leading-relaxed">
                Upload your photograph alongside a clothing reference and generate a
                temporary Clothsy AI virtual try-on preview before commissioning.
              </p>
            </div>

            <div className="pt-4 border-t border-[#E5E2DC]">
              <div className="flex items-center gap-2 text-xs font-mono text-[#6B6760] mb-2">
                <Scissors className="w-3.5 h-3.5 text-[#1C3D32]" aria-hidden="true" />
                <span>03. Commission</span>
              </div>
              <h3 className="text-base font-semibold text-[#141413] mb-2">
                Draft a custom-order brief
              </h3>
              <p className="text-sm text-[#575551] leading-relaxed">
                Specify fabric preferences, sizing notes, target occasion date, and
                design details tailored to your chosen studio.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Sample Preview */}
      <section className="max-w-[1200px] mx-auto px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs text-[#6B6760] mb-1">
              Sample Catalog · Illustrative Studio Pieces
            </p>
            <h2 className="font-editorial text-3xl font-semibold text-[#141413]">
              Featured silhouettes to explore
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="text-sm font-semibold text-[#141413] hover:text-[#1C3D32] transition-colors whitespace-nowrap"
          >
            View all sample designs →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredDesigns.map((design) => (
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
                <div className="p-5">
                  <div className="flex items-center gap-2 text-xs text-[#6B6760] mb-1.5">
                    <span>Sample</span>
                    <span aria-hidden="true">·</span>
                    <span>{design.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{design.turnaroundWeeks}</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#141413]">
                    {design.title}
                  </h3>
                  <p className="text-sm text-[#575551] mt-1">{design.fabric}</p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-[#F0EDE6] flex items-center justify-between gap-3">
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
                  className="px-3 py-1.5 text-xs font-semibold text-[#141413] bg-[#F2F0EC] rounded-md hover:bg-[#141413] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Stage Try-On
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
