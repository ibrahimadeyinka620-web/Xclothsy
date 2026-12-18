import { ChangeEvent, DragEvent, useId, useRef, useState } from 'react';
import { ImagePlus, Replace, Trash2, Upload } from 'lucide-react';
import { UploadedImageAsset } from '../types/fashion';
import { formatFileSize, validateImageFile } from '../utils/fashionLogic';
import { SmartImage } from './SmartImage';

interface ImageUploadCardProps {
  title: string;
  subtitle: string;
  emptyPrompt: string;
  asset: UploadedImageAsset | null;
  onSelectAsset: (asset: UploadedImageAsset) => void;
  onClearAsset: () => void;
  acceptHint?: string;
}

export function ImageUploadCard({
  title,
  subtitle,
  emptyPrompt,
  asset,
  onSelectAsset,
  onClearAsset,
  acceptHint = 'JPEG, PNG, or WebP up to 10 MB',
}: ImageUploadCardProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const processFile = (file: File) => {
    const check = validateImageFile(file);
    if (!check.valid) {
      setErrorMessage(check.error);
      return;
    }
    setErrorMessage(null);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSelectAsset({
          id: `upload-${Date.now()}`,
          sourceType: 'user-upload',
          name: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          previewUrl: reader.result,
          file,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processFile(file);
    }
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  return (
    <section className="bg-white border border-[#E5E2DC] rounded-xl p-6 flex flex-col justify-between">
      <div>
        <div className="flex items-baseline justify-between gap-4 mb-1">
          <h2 className="font-editorial text-2xl font-semibold text-[#141413]">
            {title}
          </h2>
          <span className="text-xs text-[#6B6760] whitespace-nowrap">
            {asset
              ? asset.sourceType === 'sample-reference'
                ? 'Sample reference'
                : 'Your file'
              : 'No file selected'}
          </span>
        </div>
        <p className="text-sm text-[#575551] mb-5">{subtitle}</p>
      </div>

      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="sr-only"
      />

      {asset ? (
        <div className="space-y-4">
          <div className="relative aspect-[3/4] w-full max-h-[380px] overflow-hidden rounded-lg bg-[#F2F0EC] border border-[#E5E2DC]">
            <SmartImage
              src={asset.previewUrl}
              alt={asset.name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#141413] truncate max-w-[240px]">
                {asset.name}
              </p>
              <p className="text-xs text-[#6B6760] font-mono tabular-nums">
                {asset.sourceType === 'sample-reference'
                  ? 'Catalog sample image'
                  : formatFileSize(asset.sizeBytes)}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#141413] bg-[#F2F0EC] rounded-md hover:bg-[#E5E2DC] transition-colors whitespace-nowrap"
              >
                <Replace className="w-3.5 h-3.5" aria-hidden="true" />
                Replace
              </button>
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  onClearAsset();
                }}
                aria-label={`Remove ${title}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#8B2635] bg-[#FDF4F5] rounded-md hover:bg-[#F9E4E7] transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Clear
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`aspect-[3/4] max-h-[380px] rounded-lg border border-dashed transition-colors flex flex-col items-center justify-center p-6 text-center ${
            isDragging
              ? 'border-[#1C3D32] bg-[#1C3D32]/5'
              : 'border-[#CBC6BC] bg-[#FAF9F7]'
          }`}
        >
          <div className="w-12 h-12 rounded-full bg-white border border-[#E5E2DC] flex items-center justify-center mb-4">
            <ImagePlus className="w-5 h-5 text-[#1C3D32]" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-[#141413] max-w-xs mb-1.5">
            {emptyPrompt}
          </p>
          <p className="text-xs text-[#6B6760] mb-5">{acceptHint}</p>
          <label
            htmlFor={inputId}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#141413] rounded-md hover:bg-[#1C3D32] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            Choose Image
          </label>
        </div>
      )}

      {errorMessage && (
        <p role="alert" className="mt-3 text-xs font-medium text-[#8B2635]">
          {errorMessage}
        </p>
      )}
    </section>
  );
}
