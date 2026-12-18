import { useEffect, useState } from 'react';
import { Scissors } from 'lucide-react';

interface SmartImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackSwatchHex?: string;
}

export function SmartImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  fallbackSwatchHex = '#ECEAE4',
}: SmartImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center p-6 text-center bg-[#F2F0EC] border border-[#E5E2DC] ${className}`}
      >
        <div
          aria-hidden="true"
          style={{ backgroundColor: fallbackSwatchHex }}
          className="w-12 h-12 rounded-full border border-black/15 mb-4 shadow-xs"
        />
        <Scissors className="w-4 h-4 text-[#575551] mb-2 opacity-75" aria-hidden="true" />
        <p className="font-editorial text-lg font-semibold text-[#141413]">
          {fallbackTitle || alt}
        </p>
        <p className="text-xs text-[#575551] mt-1">Atelier Study Plate</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
