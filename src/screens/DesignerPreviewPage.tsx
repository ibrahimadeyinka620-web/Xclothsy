import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Info,
  Loader2,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ImageUploadCard } from '../components/ImageUploadCard';
import { SmartImage } from '../components/SmartImage';
import {
  createIdempotencyKey,
  pollTryOnJob,
  startTryOnJob,
} from '../services/tryOnApi';
import { TryOnJobStatus, TryOnResult, UploadedImageAsset } from '../types/fashion';
import { prepareImageForClothsy } from '../utils/imagePreparation';

interface DesignerPreviewPageProps {
  personPhoto: UploadedImageAsset | null;
  designReference: UploadedImageAsset | null;
  tryOnResult: TryOnResult | null;
  onSetPersonPhoto: (asset: UploadedImageAsset | null) => void;
  onSetDesignReference: (asset: UploadedImageAsset | null) => void;
  onSetTryOnResult: (result: TryOnResult | null) => void;
  onNavigateHome: () => void;
  onNavigateCustomerTryOn: () => void;
}

type GenerationStage = 'idle' | 'preparing' | 'uploading' | TryOnJobStatus;

const STAGE_LABEL: Record<GenerationStage, string> = {
  idle: 'Ready',
  preparing: 'Optimizing design & portrait (JPEG / up to 4 MB)…',
  uploading: 'Uploading images securely to Clothsy AI…',
  queued: 'Designer preview queued with Clothsy AI…',
  processing: 'Rendering design preview…',
  succeeded: 'Preview complete',
  failed: 'Generation failed',
};

export function DesignerPreviewPage({
  personPhoto,
  designReference,
  tryOnResult,
  onSetPersonPhoto,
  onSetDesignReference,
  onSetTryOnResult,
  onNavigateHome,
  onNavigateCustomerTryOn,
}: DesignerPreviewPageProps) {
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

  const handleGeneratePreview = async () => {
    if (!personPhoto || !designReference || !hasConsent || stage !== 'idle') {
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

      const preparedDesign = await prepareImageForClothsy(designReference);
      if (controller.signal.aborted) return;

      setStage('uploading');
      const initialJob = await startTryOnJob({
        personBlob: preparedPerson.blob,
        personFileName: preparedPerson.fileName,
        garmentBlob: preparedDesign.blob,
        garmentFileName: preparedDesign.fileName,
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
        fitIntent: 'Designer Studio Sample',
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
          : 'Unable to complete the designer preview request right now.';
      setTryOnError(message);
      setStage('idle');
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  const bothStaged = Boolean(personPhoto && designReference);
  const isGenerating = stage !== 'idle';

  return (
    <div className="max-w-[1200px] mx-auto px-6 pt-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E5E2DC]">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#1C3D32]/10 text-[#1C3D32]">
              Designer Studio Workspace
            </span>
            <span className="text-xs text-[#6B6760]">· Clothsy AI Preview</span>
          </div>
          <h1 className="font-editorial text-4xl md:text-5xl font-semibold text-[#141413]">
            Preview your clothing design before sample production
          </h1>
          <p className="text-sm text-[#575551] mt-2 max-w-2xl leading-relaxed">
            Upload your original clothing design or sketch alongside a consenting adult
            model photograph to evaluate visual appearance, check drape, and reduce
            unnecessary material sampling.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#141413] bg-white border border-[#E5E2DC] rounded-md hover:border-[#141413] transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Return to Home
          </button>
          <button
            type="button"
            onClick={onNavigateCustomerTryOn}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#141413] rounded-md hover:bg-[#1C3D32] transition-colors whitespace-nowrap"
          >
            Switch to Customer View
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Dual Separate Upload Areas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <ImageUploadCard
          title="1. Clothing Design / Reference"
          subtitle="Upload your garment sketch, flat lay, or lookbook design photograph."
          emptyPrompt="Drag and drop your clothing design image here, or browse from your device."
          asset={designReference}
          onSelectAsset={(asset) => {
            cancelInFlightRequest();
            setTryOnError(null);
            onSetDesignReference(asset);
          }}
          onClearAsset={() => {
            cancelInFlightRequest();
            setTryOnError(null);
            onSetDesignReference(null);
          }}
        />

        <ImageUploadCard
          title="2. Consenting Model Photograph"
          subtitle="Upload a clear photograph of a consenting adult model or mannequin form."
          emptyPrompt="Drag and drop a model photograph here, or browse from your device."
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
      </div>

      {/* Designer Staging & Generation Workspace */}
      <section className="bg-white border border-[#E5E2DC] rounded-xl p-6 md:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#F0EDE6]">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-4 h-4 text-[#1C3D32]" aria-hidden="true" />
            <h2 className="font-editorial text-2xl font-semibold text-[#141413]">
              Designer Evaluation &amp; Generation
            </h2>
          </div>

          <span className="text-xs font-mono text-[#575551]">
            {bothStaged
              ? 'Design & model staged'
              : `${(designReference ? 1 : 0) + (personPhoto ? 1 : 0)} of 2 uploaded`}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-5">
            <div className="rounded-lg bg-[#FAF9F7] border border-[#E5E2DC] p-4 space-y-3">
              <label
                htmlFor="designer-consent"
                className="flex items-start gap-2.5 cursor-pointer"
              >
                <input
                  id="designer-consent"
                  type="checkbox"
                  checked={hasConsent}
                  onChange={(e) => setHasConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#CBC6BC] text-[#1C3D32] focus:ring-[#1C3D32]"
                />
                <span className="text-xs text-[#3D3C38] leading-relaxed">
                  I confirm that I own or have commercial rights to this clothing design
                  and have obtained model consent for virtual AI preview generation.
                </span>
              </label>
            </div>

            <div className="rounded-lg bg-[#FAF9F7] border border-[#E5E2DC] p-4">
              <div className="flex items-start gap-2.5 text-xs text-[#575551] leading-relaxed">
                <Info className="w-4 h-4 text-[#1C3D32] shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  <strong className="font-semibold text-[#141413]">Disclaimer:</strong>{' '}
                  Virtual previews are visual estimates and do not guarantee physical fit,
                  fabric behaviour, stitch stretch, or comfort. Always produce physical
                  muslins for final tailoring validation.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={!bothStaged || !hasConsent || isGenerating}
                onClick={handleGeneratePreview}
                className="inline-flex items-center gap-2 px-6 py-3 text-xs font-semibold text-white bg-[#1C3D32] rounded-md hover:bg-[#142D24] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                {isGenerating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {isGenerating ? 'Generating Design Preview…' : 'Generate Design Preview'}
              </button>

              {isGenerating && (
                <button
                  type="button"
                  onClick={cancelInFlightRequest}
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-xs font-semibold text-[#8B2635] bg-[#FDF4F5] rounded-md hover:bg-[#F9E4E7] transition-colors whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  Cancel
                </button>
              )}

              {(tryOnResult || designReference) && (
                <button
                  type="button"
                  onClick={() => {
                    onSetTryOnResult(null);
                    onSetDesignReference(null);
                    onSetPersonPhoto(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-xs font-semibold text-[#141413] bg-[#F2F0EC] rounded-md hover:bg-[#E5E2DC] transition-colors whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Try Another Design
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#FAF9F7] border border-[#E5E2DC] rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-[#141413]">
                Design Preview &amp; Comparison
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
                className="py-12 px-4 rounded-lg bg-white border border-[#E5E2DC] flex flex-col items-center justify-center text-center gap-3"
              >
                <Loader2
                  className="w-6 h-6 text-[#1C3D32] animate-spin"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium text-[#141413]">
                  {STAGE_LABEL[stage]}
                </p>
                <p className="text-xs text-[#6B6760] max-w-sm">
                  Clothsy AI is synthesizing your clothing design onto the model portrait.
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
                    onClick={handleGeneratePreview}
                    className="text-xs font-semibold text-[#141413] underline underline-offset-4 hover:text-[#1C3D32]"
                  >
                    Retry Generation
                  </button>
                )}
              </div>
            ) : tryOnResult ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-semibold text-[#6B6760]">
                      Original Design
                    </span>
                    <div className="aspect-[3/4] overflow-hidden rounded-lg bg-[#F2F0EC] border border-[#E5E2DC]">
                      <SmartImage
                        src={designReference?.previewUrl || ''}
                        alt="Original clothing design reference"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-semibold text-[#1C3D32]">
                      AI Preview Result
                    </span>
                    <div className="aspect-[3/4] overflow-hidden rounded-lg bg-[#F2F0EC] border border-[#1C3D32]/40">
                      <SmartImage
                        src={tryOnResult.resultUrl}
                        alt="Clothsy AI virtual preview result"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <a
                    href={tryOnResult.resultUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#141413] bg-white border border-[#E5E2DC] rounded-md hover:border-[#141413] transition-colors whitespace-nowrap"
                  >
                    Open Full Preview
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      onSetTryOnResult(null);
                      onSetDesignReference(null);
                    }}
                    className="text-xs font-medium text-[#1C3D32] hover:underline"
                  >
                    Test Another Design →
                  </button>
                </div>
              </div>
            ) : !bothStaged ? (
              <p className="text-sm text-[#575551] leading-relaxed">
                Upload your clothing design and a consenting model photograph above to
                render a Clothsy AI preview side-by-side with your original work.
              </p>
            ) : (
              <p className="text-sm text-[#575551] leading-relaxed">
                Both images are staged ({designReference?.name} + {personPhoto?.name}).
                Check the commercial rights consent box and click{' '}
                <strong>Generate Design Preview</strong> to render your preview.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
