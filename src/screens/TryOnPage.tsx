import {
  AlertCircle,
  ArrowRight,
  ExternalLink,
  Info,
  Loader2,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ImageUploadCard } from '../components/ImageUploadCard';
import { SmartImage } from '../components/SmartImage';
import { SAMPLE_DESIGNS } from '../data/sampleCatalog';
import {
  createIdempotencyKey,
  pollTryOnJob,
  startTryOnJob,
} from '../services/tryOnApi';
import {
  SampleDesign,
  TryOnJobStatus,
  TryOnResult,
  UploadedImageAsset,
} from '../types/fashion';
import { prepareImageForClothsy } from '../utils/imagePreparation';

interface TryOnPageProps {
  personPhoto: UploadedImageAsset | null;
  garmentReference: UploadedImageAsset | null;
  tryOnResult: TryOnResult | null;
  onSetPersonPhoto: (asset: UploadedImageAsset | null) => void;
  onSetGarmentReference: (asset: UploadedImageAsset | null) => void;
  onSetTryOnResult: (result: TryOnResult | null) => void;
  onProceedToCustomRequest: (fitPreferenceNote: string) => void;
}

type FitIntent = 'Tailored Fit' | 'Relaxed Drape' | 'Structured Silhouette';
type GenerationStage = 'idle' | 'preparing' | 'uploading' | TryOnJobStatus;

const FIT_OPTIONS: FitIntent[] = [
  'Tailored Fit',
  'Relaxed Drape',
  'Structured Silhouette',
];

const STAGE_LABEL: Record<GenerationStage, string> = {
  idle: 'Ready',
  preparing: 'Optimizing images (JPEG / up to 4 MB)…',
  uploading: 'Uploading images securely to Clothsy AI…',
  queued: 'Try-on queued with Clothsy AI…',
  processing: 'Generating your virtual try-on preview…',
  succeeded: 'Preview complete',
  failed: 'Generation failed',
};

export function TryOnPage({
  personPhoto,
  garmentReference,
  tryOnResult,
  onSetPersonPhoto,
  onSetGarmentReference,
  onSetTryOnResult,
  onProceedToCustomRequest,
}: TryOnPageProps) {
  const [fitIntent, setFitIntent] = useState<FitIntent>('Tailored Fit');
  const [stagingNote, setStagingNote] = useState('');
  const [hasConsent, setHasConsent] = useState(false);
  const [stage, setStage] = useState<GenerationStage>('idle');
  const [tryOnError, setTryOnError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const cancelInFlightRequest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setStage('idle');
  };

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleLoadSampleGarment = (design: SampleDesign) => {
    cancelInFlightRequest();
    setTryOnError(null);
    onSetGarmentReference({
      id: design.id,
      sourceType: 'sample-reference',
      name: `${design.title} (Sample)`,
      mimeType: 'image/jpeg',
      sizeBytes: 0,
      previewUrl: design.imageUrl,
    });
  };

  const handleGenerateTryOn = async () => {
    if (!personPhoto || !garmentReference || !hasConsent || stage !== 'idle') {
      return;
    }

    cancelInFlightRequest();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setTryOnError(null);
    onSetTryOnResult(null);

    try {
      setStage('preparing');
      const preparedPerson = await prepareImageForClothsy(personPhoto);
      if (controller.signal.aborted) return;

      const isSampleGarment = garmentReference.sourceType === 'sample-reference';
      const preparedGarment = isSampleGarment
        ? null
        : await prepareImageForClothsy(garmentReference);
      if (controller.signal.aborted) return;

      setStage('uploading');
      const initialJob = await startTryOnJob({
        personBlob: preparedPerson.blob,
        personFileName: preparedPerson.fileName,
        garmentBlob: preparedGarment?.blob,
        garmentFileName: preparedGarment?.fileName,
        sampleDesignId: isSampleGarment ? garmentReference.id : undefined,
        consent: true,
        idempotencyKey: createIdempotencyKey(),
        signal: controller.signal,
      });

      let finalJob = initialJob;
      if (initialJob.status !== 'succeeded') {
        setStage(initialJob.status);
        finalJob = await pollTryOnJob({
          jobId: initialJob.id,
          signal: controller.signal,
          onProgress: (nextStatus) => {
            setStage(nextStatus);
          },
        });
      }

      if (!finalJob.resultUrl) {
        throw new Error(
          'Clothsy AI completed the request, but no preview image URL was returned.'
        );
      }

      onSetTryOnResult({
        jobId: finalJob.id,
        resultUrl: finalJob.resultUrl,
        fitIntent,
        createdAtIso: new Date().toISOString(),
      });
      setStage('idle');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setStage('idle');
        return;
      }
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Unable to complete the virtual try-on request right now.';
      setTryOnError(message);
      setStage('idle');
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  const bothStaged = Boolean(personPhoto && garmentReference);
  const isGenerating = stage !== 'idle';

  return (
    <div className="max-w-[1200px] mx-auto px-6 pt-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E5E2DC]">
        <div>
          <p className="text-xs text-[#6B6760] mb-2">
            Virtual Try-On Studio · Clothsy AI
          </p>
          <h1 className="font-editorial text-4xl md:text-5xl font-semibold text-[#141413]">
            Stage and preview your look
          </h1>
          <p className="text-sm text-[#575551] mt-2 max-w-2xl leading-relaxed">
            Upload your photograph and a clothing reference image separately. Images
            are automatically optimized to JPEG/PNG within 4 MB before generating a
            temporary Clothsy AI preview, and personal photos are never stored in browser
            storage.
          </p>
        </div>

        <div className="flex items-start gap-2.5 bg-white border border-[#E5E2DC] rounded-lg px-4 py-3 max-w-md">
          <Info className="w-4 h-4 text-[#1C3D32] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs text-[#575551] leading-relaxed">
            <strong className="font-semibold text-[#141413]">Privacy &amp; Session Notice:</strong>{' '}
            Your photograph and generated preview remain in memory for this session
            only. Only your garment reference details carry into a Custom Request.
          </p>
        </div>
      </div>

      {/* Dual Separate Image Upload Areas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <ImageUploadCard
          title="1. Your Photograph"
          subtitle="Upload a clear, front-facing portrait or full-length photo of yourself."
          emptyPrompt="Drag and drop your personal photograph here, or browse from your device."
          asset={personPhoto}
          onSelectAsset={(asset) => {
            cancelInFlightRequest();
            setTryOnError(null);
            onSetPersonPhoto(asset);
          }}
          onClearAsset={() => {
            cancelInFlightRequest();
            setTryOnError(null);
            onSetPersonPhoto(null);
          }}
        />

        <ImageUploadCard
          title="2. Garment Reference"
          subtitle="Upload a clothing design, sketch, or load a sample silhouette below."
          emptyPrompt="Drag and drop a clothing design image here, or pick a sample reference below."
          asset={garmentReference}
          onSelectAsset={(asset) => {
            cancelInFlightRequest();
            setTryOnError(null);
            onSetGarmentReference(asset);
          }}
          onClearAsset={() => {
            cancelInFlightRequest();
            setTryOnError(null);
            onSetGarmentReference(null);
          }}
        />
      </div>

      {/* Quick Sample Garment Reference Selector */}
      <section className="bg-white border border-[#E5E2DC] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#141413]">
              Or pre-load a sample garment reference
            </h2>
            <p className="text-xs text-[#6B6760] mt-0.5">
              Selecting a sample design sets Slot 2 without overwriting your personal
              photograph.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SAMPLE_DESIGNS.map((design) => {
            const isSelected = garmentReference?.id === design.id;
            return (
              <button
                key={design.id}
                type="button"
                onClick={() => handleLoadSampleGarment(design)}
                className={`text-left p-3 rounded-lg border transition-colors flex items-center gap-3 ${
                  isSelected
                    ? 'border-[#1C3D32] bg-[#1C3D32]/5'
                    : 'border-[#E5E2DC] hover:border-[#141413]'
                }`}
              >
                <img
                  src={design.imageUrl}
                  alt={design.imageAlt}
                  referrerPolicy="no-referrer"
                  className="w-12 h-14 object-cover rounded bg-[#F2F0EC] shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#141413] truncate">
                    {design.title}
                  </p>
                  <p className="text-[11px] text-[#6B6760] truncate">
                    Sample · {design.category}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Try-On Fit & Staging Workspace */}
      <section className="bg-white border border-[#E5E2DC] rounded-xl p-6 md:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#F0EDE6]">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-4 h-4 text-[#1C3D32]" aria-hidden="true" />
            <h2 className="font-editorial text-2xl font-semibold text-[#141413]">
              Try-On Staging &amp; Handoff
            </h2>
          </div>

          <span className="text-xs font-mono text-[#575551]">
            {bothStaged
              ? '2 of 2 references staged'
              : `${(personPhoto ? 1 : 0) + (garmentReference ? 1 : 0)} of 2 references staged`}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-5">
            <div>
              <span className="block text-xs font-semibold text-[#141413] mb-2">
                Desired fit &amp; drape intent
              </span>
              <div className="flex flex-wrap gap-2">
                {FIT_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setFitIntent(option)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                      fitIntent === option
                        ? 'bg-[#141413] text-white border-[#141413]'
                        : 'bg-[#FAF9F7] text-[#575551] border-[#E5E2DC] hover:border-[#141413]'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="tryon-fit-notes"
                className="block text-xs font-semibold text-[#141413] mb-2"
              >
                Optional fit or styling notes for your tailor
              </label>
              <textarea
                id="tryon-fit-notes"
                rows={3}
                value={stagingNote}
                onChange={(e) => setStagingNote(e.target.value)}
                placeholder="Example: Prefer slightly cropped hem, softer shoulder padding, or ankle-length trouser."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#D8D4CC] rounded-md text-[#141413] placeholder:text-[#8C8881] focus:outline-none focus:border-[#1C3D32]"
              />
            </div>

            <div className="rounded-lg bg-[#FAF9F7] border border-[#E5E2DC] p-3.5">
              <label
                htmlFor="clothsy-consent"
                className="flex items-start gap-2.5 cursor-pointer"
              >
                <input
                  id="clothsy-consent"
                  type="checkbox"
                  checked={hasConsent}
                  onChange={(e) => setHasConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#CBC6BC] text-[#1C3D32] focus:ring-[#1C3D32]"
                />
                <span className="text-xs text-[#3D3C38] leading-relaxed">
                  I confirm I am an adult (18+) and have permission to upload these
                  images for Clothsy AI virtual try-on processing.
                </span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={!bothStaged || !hasConsent || isGenerating}
                onClick={handleGenerateTryOn}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#1C3D32] rounded-md hover:bg-[#142D24] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                {isGenerating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {isGenerating ? 'Generating Preview…' : 'Generate Virtual Try-On'}
              </button>

              {isGenerating && (
                <button
                  type="button"
                  onClick={cancelInFlightRequest}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#8B2635] bg-[#FDF4F5] rounded-md hover:bg-[#F9E4E7] transition-colors whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  Cancel
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  onProceedToCustomRequest(
                    `Fit intent: ${fitIntent}.${stagingNote.trim() ? ` Notes: ${stagingNote.trim()}` : ''}`
                  )
                }
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-[#141413] bg-[#F2F0EC] rounded-md hover:bg-[#E5E2DC] transition-colors whitespace-nowrap"
              >
                Continue to Custom Request
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#FAF9F7] border border-[#E5E2DC] rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-[#141413]">
                Clothsy AI Render Status
              </h3>
              {isGenerating && (
                <span className="text-[11px] font-mono text-[#1C3D32]">
                  Active
                </span>
              )}
            </div>

            {isGenerating ? (
              <div
                aria-live="polite"
                className="py-10 px-4 rounded-lg bg-white border border-[#E5E2DC] flex flex-col items-center justify-center text-center gap-3"
              >
                <Loader2
                  className="w-6 h-6 text-[#1C3D32] animate-spin"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium text-[#141413]">
                  {STAGE_LABEL[stage]}
                </p>
                <p className="text-xs text-[#6B6760] max-w-sm">
                  Your try-on preview usually completes within 15–30 seconds.
                </p>
              </div>
            ) : tryOnError ? (
              <div
                role="alert"
                className="rounded-lg bg-[#FDF4F5] border border-[#F2CFD4] p-4 space-y-2"
              >
                <div className="flex items-start gap-2.5 text-[#8B2635]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-xs font-medium leading-relaxed">{tryOnError}</p>
                </div>
                {bothStaged && hasConsent && (
                  <button
                    type="button"
                    onClick={handleGenerateTryOn}
                    className="text-xs font-semibold text-[#141413] underline underline-offset-4 hover:text-[#1C3D32]"
                  >
                    Retry Virtual Try-On
                  </button>
                )}
              </div>
            ) : tryOnResult ? (
              <div className="space-y-4">
                <div className="relative aspect-[3/4] w-full max-h-[440px] overflow-hidden rounded-lg bg-[#F2F0EC] border border-[#E5E2DC]">
                  <SmartImage
                    src={tryOnResult.resultUrl}
                    alt={`AI virtual try-on preview for ${garmentReference?.name || 'selected garment'}`}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#575551] leading-relaxed flex-1 min-w-[220px]">
                    <strong className="font-semibold text-[#141413]">
                      AI-Generated Preview:
                    </strong>{' '}
                    Visual approximation only. Final tailoring, fit, and fabric drape are
                    crafted by your chosen designer.
                  </p>

                  <a
                    href={tryOnResult.resultUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#141413] bg-white border border-[#E5E2DC] rounded-md hover:border-[#141413] transition-colors whitespace-nowrap"
                  >
                    Open Preview
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ) : !bothStaged ? (
              <p className="text-sm text-[#575551] leading-relaxed">
                Upload your photograph and select or upload a garment reference above to
                generate a Clothsy AI virtual try-on preview.
              </p>
            ) : (
              <p className="text-sm text-[#575551] leading-relaxed">
                Both images are staged ({personPhoto?.name} + {garmentReference?.name}).
                Confirm the adult-user consent box and select{' '}
                <strong>Generate Virtual Try-On</strong>, or continue straight to your
                Custom Request.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
