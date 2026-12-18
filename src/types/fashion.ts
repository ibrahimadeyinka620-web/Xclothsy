export type AppScreen =
  | 'home'
  | 'discover'
  | 'try-on'
  | 'designer'
  | 'request'
  | 'designer-preview';

export type GarmentCategory =
  | 'All'
  | 'Tailoring'
  | 'Eveningwear'
  | 'Outerwear'
  | 'Resort Linen';

export interface SampleDesign {
  id: string;
  isSample: true;
  title: string;
  category: Exclude<GarmentCategory, 'All'>;
  designerId: string;
  designerName: string;
  fabric: string;
  silhouette: string;
  turnaroundWeeks: string;
  estimateRange: string;
  imageUrl: string;
  imageAlt: string;
  description: string;
}

export interface PortfolioWork {
  id: string;
  title: string;
  season: string;
  fabric: string;
  notes: string;
  imageUrl?: string;
  swatchHex: string;
  swatchLabel: string;
}

export interface CustomOrderOption {
  id: string;
  name: string;
  leadTime: string;
  startingEstimate: string;
  includes: string;
}

export interface SampleDesigner {
  id: string;
  isSample: true;
  name: string;
  studioName: string;
  city: string;
  specialty: string;
  yearsActive: number;
  turnaround: string;
  startingPrice: string;
  bio: string;
  heroImageUrl: string;
  heroImageAlt: string;
  capabilities: string[];
  portfolio: PortfolioWork[];
  orderOptions: CustomOrderOption[];
}

export interface UploadedImageAsset {
  id: string;
  sourceType: 'user-upload' | 'sample-reference';
  name: string;
  mimeType: string;
  sizeBytes: number;
  previewUrl: string;
  file?: File;
}

export type TryOnJobStatus = 'queued' | 'processing' | 'succeeded' | 'failed';

export interface TryOnJobResponse {
  id: string;
  status: TryOnJobStatus;
  resultUrl?: string;
  errorMessage?: string;
}

export interface TryOnResult {
  jobId: string;
  resultUrl: string;
  fitIntent: string;
  createdAtIso: string;
}

export type SizingMethod = 'standard' | 'custom-measurements';

export interface CustomRequestFormState {
  customerName: string;
  customerEmail: string;
  designerId: string;
  garmentTitle: string;
  category: Exclude<GarmentCategory, 'All'>;
  preferredFabric: string;
  description: string;
  sizingMethod: SizingMethod;
  standardSize: string;
  measurementsNote: string;
  targetDate: string;
  budgetRange: string;
}

export interface CustomRequestErrors {
  customerName?: string;
  customerEmail?: string;
  garmentTitle?: string;
  description?: string;
  measurementsNote?: string;
}

export interface CustomRequestDraft {
  id: string;
  dataSource: 'local-user-draft';
  createdAtIso: string;
  designerId: string;
  designerLabel: string;
  customerName: string;
  customerEmail: string;
  garmentTitle: string;
  category: Exclude<GarmentCategory, 'All'>;
  preferredFabric: string;
  description: string;
  sizingSummary: string;
  targetDate: string;
  budgetRange: string;
  referenceName?: string;
  referenceSourceType?: 'user-upload' | 'sample-reference';
  referencePreviewUrl?: string;
}
