import {
  CustomRequestDraft,
  CustomRequestErrors,
  CustomRequestFormState,
  GarmentCategory,
  SampleDesign,
  SampleDesigner,
} from '../types/fashion';

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function filterDesigns(
  designs: SampleDesign[],
  category: GarmentCategory,
  searchQuery: string
): SampleDesign[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  return designs.filter((design) => {
    const matchesCategory = category === 'All' || design.category === category;
    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;
    const haystack = [
      design.title,
      design.designerName,
      design.fabric,
      design.category,
      design.silhouette,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export function filterDesigners(
  designers: SampleDesigner[],
  searchQuery: string
): SampleDesigner[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  if (!normalizedQuery) return designers;
  return designers.filter((designer) => {
    const haystack = [
      designer.name,
      designer.studioName,
      designer.city,
      designer.specialty,
      ...designer.capabilities,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export function validateImageFile(file: {
  name: string;
  type: string;
  size: number;
}): { valid: true } | { valid: false; error: string } {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: 'Please upload a JPEG, PNG, or WebP image file.',
    };
  }
  if (file.size <= 0) {
    return {
      valid: false,
      error: 'The selected image file appears to be empty.',
    };
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Image size must be 10 MB or smaller.',
    };
  }
  return { valid: true };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateCustomRequest(
  form: CustomRequestFormState
): CustomRequestErrors {
  const errors: CustomRequestErrors = {};

  if (form.customerName.trim().length < 2) {
    errors.customerName = 'Enter your full name (at least 2 characters).';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(form.customerEmail.trim())) {
    errors.customerEmail = 'Enter a valid email address for designer follow-up.';
  }

  if (form.garmentTitle.trim().length < 3) {
    errors.garmentTitle = 'Provide a short title for the piece you want created.';
  }

  if (form.description.trim().length < 20) {
    errors.description =
      'Describe the silhouette, fit, and key details in at least 20 characters.';
  }

  if (
    form.sizingMethod === 'custom-measurements' &&
    form.measurementsNote.trim().length < 8
  ) {
    errors.measurementsNote =
      'Include your key measurements (e.g., chest, waist, hip, height) or switch to Standard Size.';
  }

  return errors;
}

export function createCustomRequestDraft(
  form: CustomRequestFormState,
  designers: SampleDesigner[],
  reference?: {
    name: string;
    previewUrl: string;
    sourceType?: 'user-upload' | 'sample-reference';
  }
): CustomRequestDraft {
  const matchedDesigner = designers.find((d) => d.id === form.designerId);
  const designerLabel = matchedDesigner
    ? `${matchedDesigner.studioName} (${matchedDesigner.name} · Sample)`
    : 'Open Tailor Brief (Unassigned)';

  const sizingSummary =
    form.sizingMethod === 'standard'
      ? `Standard base size ${form.standardSize}`
      : `Custom measurements: ${form.measurementsNote.trim()}`;

  return {
    id: `REQ-${Date.now().toString(36).toUpperCase()}`,
    dataSource: 'local-user-draft',
    createdAtIso: new Date().toISOString(),
    designerId: form.designerId,
    designerLabel,
    customerName: form.customerName.trim(),
    customerEmail: form.customerEmail.trim(),
    garmentTitle: form.garmentTitle.trim(),
    category: form.category,
    preferredFabric: form.preferredFabric.trim() || 'Open to tailor recommendation',
    description: form.description.trim(),
    sizingSummary,
    targetDate: form.targetDate.trim() || 'Flexible timeline',
    budgetRange: form.budgetRange,
    referenceName: reference?.name,
    referenceSourceType: reference?.sourceType,
    referencePreviewUrl: reference?.previewUrl,
  };
}

export function serializeDraftsForStorage(
  drafts: CustomRequestDraft[]
): CustomRequestDraft[] {
  return drafts.map((draft) => {
    const isUploadedImage =
      draft.referenceSourceType === 'user-upload' ||
      Boolean(draft.referencePreviewUrl?.startsWith('data:'));

    if (!isUploadedImage) {
      return draft;
    }

    const { referencePreviewUrl: _omitted, ...safeDraft } = draft;
    return safeDraft;
  });
}
