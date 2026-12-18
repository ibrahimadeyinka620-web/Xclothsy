import { AppScreen } from '../types/fashion';

interface FooterProps {
  onNavigate: (screen: AppScreen) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[#E5E2DC] bg-[#FAF9F7] mt-20">
      <div className="max-w-[1200px] mx-auto px-6 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="font-editorial text-xl font-semibold text-[#141413]">
            SkillShow Fashion
          </p>
          <p className="text-xs text-[#6B6760] mt-1 max-w-md leading-relaxed">
            Independent fashion discovery, Clothsy AI virtual try-on, and bespoke request
            drafts. Sample studio profiles are illustrative; backend accounts and
            payments are queued for upcoming phases.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#575551]">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="hover:text-[#141413] transition-colors whitespace-nowrap"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="hover:text-[#141413] transition-colors whitespace-nowrap"
          >
            Discover
          </button>
          <button
            type="button"
            onClick={() => onNavigate('try-on')}
            className="hover:text-[#141413] transition-colors whitespace-nowrap"
          >
            Virtual Try-On
          </button>
          <button
            type="button"
            onClick={() => onNavigate('request')}
            className="hover:text-[#141413] transition-colors whitespace-nowrap"
          >
            Custom Request
          </button>
        </div>
      </div>
    </footer>
  );
}
