import { CheckCircle2, Info, Trash2 } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { SAMPLE_DESIGNERS } from '../data/sampleCatalog';
import {
  CustomRequestDraft,
  CustomRequestErrors,
  CustomRequestFormState,
  GarmentCategory,
  UploadedImageAsset,
} from '../types/fashion';
import {
  createCustomRequestDraft,
  validateCustomRequest,
} from '../utils/fashionLogic';
import { ImageUploadCard } from '../components/ImageUploadCard';

interface CustomRequestPageProps {
  initialDesignerId: string;
  initialPromptNote?: string;
  stagedGarmentReference: UploadedImageAsset | null;
  onUpdateStagedReference: (asset: UploadedImageAsset | null) => void;
  drafts: CustomRequestDraft[];
  storageWarning?: string | null;
  onSaveDraft: (draft: CustomRequestDraft) => void;
  onDeleteDraft: (id: string) => void;
}

const REQUEST_CATEGORIES: Exclude<GarmentCategory, 'All'>[] = [
  'Tailoring',
  'Eveningwear',
  'Outerwear',
  'Resort Linen',
];

const BUDGET_RANGES = [
  '$400 – $650',
  '$650 – $1,000',
  '$1,000 – $1,600',
  '$1,600+',
];

export function CustomRequestPage({
  initialDesignerId,
  initialPromptNote,
  stagedGarmentReference,
  onUpdateStagedReference,
  drafts,
  storageWarning,
  onSaveDraft,
  onDeleteDraft,
}: CustomRequestPageProps) {
  const [form, setForm] = useState<CustomRequestFormState>({
    customerName: '',
    customerEmail: '',
    designerId: initialDesignerId,
    garmentTitle: '',
    category: 'Tailoring',
    preferredFabric: '',
    description: initialPromptNote || '',
    sizingMethod: 'standard',
    standardSize: 'M',
    measurementsNote: '',
    targetDate: '',
    budgetRange: '$650 – $1,000',
  });

  const [errors, setErrors] = useState<CustomRequestErrors>({});
  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null);

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      designerId: initialDesignerId,
      description:
        initialPromptNote && !prev.description.trim()
          ? initialPromptNote
          : prev.description,
    }));
  }, [initialDesignerId, initialPromptNote]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const validationErrors = validateCustomRequest(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setLastCreatedId(null);
      return;
    }

    setErrors({});
    const newDraft = createCustomRequestDraft(
      form,
      SAMPLE_DESIGNERS,
      stagedGarmentReference
        ? {
            name: stagedGarmentReference.name,
            sourceType: stagedGarmentReference.sourceType,
            previewUrl: stagedGarmentReference.previewUrl,
          }
        : undefined
    );

    onSaveDraft(newDraft);
    setLastCreatedId(newDraft.id);
    setForm((prev) => ({
      ...prev,
      garmentTitle: '',
      preferredFabric: '',
      description: '',
      measurementsNote: '',
      targetDate: '',
    }));
  };

  return (
    <div className="max-w-[1200px] mx-auto px-6 pt-10 space-y-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E5E2DC]">
        <div>
          <p className="text-xs text-[#6B6760] mb-2">
            Custom Request Brief · Local Session Drafts
          </p>
          <h1 className="font-editorial text-4xl md:text-5xl font-semibold text-[#141413]">
            Describe the garment you want created
          </h1>
          <p className="text-sm text-[#575551] mt-2 max-w-2xl leading-relaxed">
            Share silhouette details, preferred materials, and sizing notes. Submitted
            briefs are saved locally in your browser so you can review or refine your
            requests without payment or live backend submission yet.
          </p>
        </div>

        <div className="flex items-start gap-2.5 bg-white border border-[#E5E2DC] rounded-lg px-4 py-3 max-w-md">
          <Info className="w-4 h-4 text-[#1C3D32] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs text-[#575551] leading-relaxed">
            <strong className="font-semibold text-[#141413]">Interface Preview:</strong>{' '}
            Requests created here are stored as local user drafts in{' '}
            <code className="font-mono text-[11px]">localStorage</code>. No live order
            transmission or payment processing is active.
          </p>
        </div>
      </div>

      {storageWarning && (
        <div
          role="alert"
          className="bg-[#FDF4F5] border border-[#8B2635]/30 rounded-xl p-4 text-xs text-[#8B2635]"
        >
          {storageWarning}
        </div>
      )}

      {lastCreatedId && (
        <div
          role="status"
          className="bg-[#1C3D32]/8 border border-[#1C3D32]/30 rounded-xl p-5 flex items-start gap-3"
        >
          <CheckCircle2
            className="w-5 h-5 text-[#1C3D32] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-[#141413]">
              Custom request draft <span className="font-mono">{lastCreatedId}</span> saved
              to your browser session.
            </p>
            <p className="text-xs text-[#575551] mt-1">
              Review your saved briefs in the Local Session Drafts panel below.
            </p>
          </div>
        </div>
      )}

      {/* Main Form + Reference Attachment */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-8 bg-white border border-[#E5E2DC] rounded-xl p-6 md:p-8 space-y-6"
        >
          <h2 className="font-editorial text-2xl font-semibold text-[#141413] pb-4 border-b border-[#F0EDE6]">
            Garment specification &amp; contact details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="req-customer-name"
                className="block text-xs font-semibold text-[#141413] mb-1.5"
              >
                Your full name *
              </label>
              <input
                id="req-customer-name"
                type="text"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                placeholder="e.g. Nadia Mensah"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#D8D4CC] rounded-md text-[#141413] focus:outline-none focus:border-[#1C3D32]"
              />
              {errors.customerName && (
                <p role="alert" className="text-xs text-[#8B2635] mt-1">
                  {errors.customerName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="req-customer-email"
                className="block text-xs font-semibold text-[#141413] mb-1.5"
              >
                Email address *
              </label>
              <input
                id="req-customer-email"
                type="email"
                value={form.customerEmail}
                onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                placeholder="nadia@example.com"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#D8D4CC] rounded-md text-[#141413] focus:outline-none focus:border-[#1C3D32]"
              />
              {errors.customerEmail && (
                <p role="alert" className="text-xs text-[#8B2635] mt-1">
                  {errors.customerEmail}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="req-designer"
                className="block text-xs font-semibold text-[#141413] mb-1.5"
              >
                Preferred designer or studio (Sample)
              </label>
              <select
                id="req-designer"
                value={form.designerId}
                onChange={(e) => setForm({ ...form, designerId: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#D8D4CC] rounded-md text-[#141413] focus:outline-none focus:border-[#1C3D32]"
              >
                <option value="open-brief">Open Brief (Match any suitable tailor)</option>
                {SAMPLE_DESIGNERS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.studioName} — {d.name} ({d.city})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="req-category"
                className="block text-xs font-semibold text-[#141413] mb-1.5"
              >
                Garment category
              </label>
              <select
                id="req-category"
                value={form.category}
                onChange={(e) =>
                  setForm({
                    ...form,
                    category: e.target.value as Exclude<GarmentCategory, 'All'>,
                  })
                }
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#D8D4CC] rounded-md text-[#141413] focus:outline-none focus:border-[#1C3D32]"
              >
                {REQUEST_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="req-garment-title"
                className="block text-xs font-semibold text-[#141413] mb-1.5"
              >
                Garment title *
              </label>
              <input
                id="req-garment-title"
                type="text"
                value={form.garmentTitle}
                onChange={(e) => setForm({ ...form, garmentTitle: e.target.value })}
                placeholder="e.g. Belted Emerald Silk Dress"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#D8D4CC] rounded-md text-[#141413] focus:outline-none focus:border-[#1C3D32]"
              />
              {errors.garmentTitle && (
                <p role="alert" className="text-xs text-[#8B2635] mt-1">
                  {errors.garmentTitle}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="req-fabric"
                className="block text-xs font-semibold text-[#141413] mb-1.5"
              >
                Preferred fabric &amp; color
              </label>
              <input
                id="req-fabric"
                type="text"
                value={form.preferredFabric}
                onChange={(e) => setForm({ ...form, preferredFabric: e.target.value })}
                placeholder="e.g. Heavyweight mulberry silk, deep forest"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#D8D4CC] rounded-md text-[#141413] focus:outline-none focus:border-[#1C3D32]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="req-description"
              className="block text-xs font-semibold text-[#141413] mb-1.5"
            >
              Design description &amp; silhouette notes *
            </label>
            <textarea
              id="req-description"
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe neckline, sleeve shape, hem length, closures, lining, or changes compared to your reference image."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#D8D4CC] rounded-md text-[#141413] focus:outline-none focus:border-[#1C3D32]"
            />
            {errors.description && (
              <p role="alert" className="text-xs text-[#8B2635] mt-1">
                {errors.description}
              </p>
            )}
          </div>

          {/* Sizing Approach */}
          <div className="space-y-3 pt-2">
            <span className="block text-xs font-semibold text-[#141413]">
              Sizing approach
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setForm({ ...form, sizingMethod: 'standard' })}
                className={`px-3.5 py-2 text-xs font-medium rounded-md border transition-colors ${
                  form.sizingMethod === 'standard'
                    ? 'bg-[#141413] text-white border-[#141413]'
                    : 'bg-[#FAF9F7] text-[#575551] border-[#E5E2DC]'
                }`}
              >
                Standard Base Size
              </button>
              <button
                type="button"
                onClick={() =>
                  setForm({ ...form, sizingMethod: 'custom-measurements' })
                }
                className={`px-3.5 py-2 text-xs font-medium rounded-md border transition-colors ${
                  form.sizingMethod === 'custom-measurements'
                    ? 'bg-[#141413] text-white border-[#141413]'
                    : 'bg-[#FAF9F7] text-[#575551] border-[#E5E2DC]'
                }`}
              >
                Custom Measurements
              </button>
            </div>

            {form.sizingMethod === 'standard' ? (
              <div className="max-w-xs">
                <label
                  htmlFor="req-standard-size"
                  className="block text-xs text-[#575551] mb-1"
                >
                  Select base size
                </label>
                <select
                  id="req-standard-size"
                  value={form.standardSize}
                  onChange={(e) => setForm({ ...form, standardSize: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm bg-[#FAF9F7] border border-[#D8D4CC] rounded-md text-[#141413]"
                >
                  {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="req-measurements"
                  className="block text-xs text-[#575551] mb-1"
                >
                  Enter key measurements (cm or inches) *
                </label>
                <input
                  id="req-measurements"
                  type="text"
                  value={form.measurementsNote}
                  onChange={(e) =>
                    setForm({ ...form, measurementsNote: e.target.value })
                  }
                  placeholder="e.g. Chest 94cm, Waist 76cm, Hip 100cm, Height 172cm"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#D8D4CC] rounded-md text-[#141413] focus:outline-none focus:border-[#1C3D32]"
                />
                {errors.measurementsNote && (
                  <p role="alert" className="text-xs text-[#8B2635] mt-1">
                    {errors.measurementsNote}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="req-target-date"
                className="block text-xs font-semibold text-[#141413] mb-1.5"
              >
                Target occasion date (optional)
              </label>
              <input
                id="req-target-date"
                type="date"
                value={form.targetDate}
                onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#D8D4CC] rounded-md text-[#141413] focus:outline-none focus:border-[#1C3D32]"
              />
            </div>

            <div>
              <label
                htmlFor="req-budget"
                className="block text-xs font-semibold text-[#141413] mb-1.5"
              >
                Estimated budget range
              </label>
              <select
                id="req-budget"
                value={form.budgetRange}
                onChange={(e) => setForm({ ...form, budgetRange: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#D8D4CC] rounded-md text-[#141413] focus:outline-none focus:border-[#1C3D32]"
              >
                {BUDGET_RANGES.map((range) => (
                  <option key={range} value={range}>
                    {range}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-[#F0EDE6] flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#6B6760]">
              Saves locally as a request draft. No payment is collected.
            </p>
            <button
              type="submit"
              className="px-6 py-3 text-sm font-semibold text-white bg-[#141413] rounded-md hover:bg-[#1C3D32] transition-colors whitespace-nowrap"
            >
              Save Custom Request Draft
            </button>
          </div>
        </form>

        {/* Reference Attachment Slot */}
        <div className="lg:col-span-4">
          <ImageUploadCard
            title="Design Reference"
            subtitle="Optional inspiration image attached to this custom request."
            emptyPrompt="Attach a garment sketch or photo reference (optional)."
            asset={stagedGarmentReference}
            onSelectAsset={onUpdateStagedReference}
            onClearAsset={() => onUpdateStagedReference(null)}
          />
        </div>
      </div>

      {/* Saved User Drafts List */}
      <section aria-labelledby="saved-drafts-heading" className="space-y-5 pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="saved-drafts-heading"
              className="font-editorial text-3xl font-semibold text-[#141413]"
            >
              Your session request drafts
            </h2>
            <p className="text-xs text-[#6B6760] mt-0.5">
              User-created interface data stored locally in this browser.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#6B6760]">
            {drafts.length} {drafts.length === 1 ? 'draft' : 'drafts'}
          </span>
        </div>

        {drafts.length === 0 ? (
          <div className="bg-white border border-[#E5E2DC] rounded-xl p-8 text-center">
            <p className="text-sm text-[#575551]">
              You have not saved any custom request drafts yet. Complete the form above
              to preview how a bespoke brief is captured.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {drafts.map((draft) => (
              <article
                key={draft.id}
                className="bg-white border border-[#E5E2DC] rounded-xl p-6 space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    {draft.referencePreviewUrl && (
                      <img
                        src={draft.referencePreviewUrl}
                        alt={draft.referenceName || draft.garmentTitle}
                        referrerPolicy="no-referrer"
                        className="w-12 h-16 object-cover rounded border border-[#E5E2DC] shrink-0 bg-[#F2F0EC]"
                      />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6760]">
                        <span className="font-mono">{draft.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>Local Draft</span>
                        <span aria-hidden="true">·</span>
                        <span>{draft.category}</span>
                      </div>
                      <h3 className="text-lg font-semibold text-[#141413] mt-1">
                        {draft.garmentTitle}
                      </h3>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteDraft(draft.id)}
                    aria-label={`Delete draft ${draft.garmentTitle}`}
                    className="p-2 text-[#6B6760] hover:text-[#8B2635] rounded-md hover:bg-[#FDF4F5] transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-sm text-[#575551] leading-relaxed">
                  {draft.description}
                </p>

                {draft.referenceName && !draft.referencePreviewUrl && (
                  <p className="text-xs text-[#6B6760]">
                    Uploaded reference attached during session: {draft.referenceName}
                  </p>
                )}

                <div className="pt-3 border-t border-[#F0EDE6] grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="block text-[#6B6760]">Target Studio</span>
                    <span className="font-medium text-[#141413]">
                      {draft.designerLabel}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[#6B6760]">Sizing</span>
                    <span className="font-medium text-[#141413]">
                      {draft.sizingSummary}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[#6B6760]">Fabric</span>
                    <span className="font-medium text-[#141413]">
                      {draft.preferredFabric}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[#6B6760]">Budget &amp; Timeline</span>
                    <span className="font-mono tabular-nums font-medium text-[#141413]">
                      {draft.budgetRange} · {draft.targetDate}
                    </span>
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
