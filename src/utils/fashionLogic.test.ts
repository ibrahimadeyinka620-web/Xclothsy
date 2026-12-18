import test from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE_DESIGNERS, SAMPLE_DESIGNS } from '../data/sampleCatalog';
import { CustomRequestFormState } from '../types/fashion';
import {
  createCustomRequestDraft,
  filterDesigners,
  filterDesigns,
  formatFileSize,
  serializeDraftsForStorage,
  validateCustomRequest,
  validateImageFile,
} from './fashionLogic';

test('filterDesigns filters by category and search query accurately', () => {
  const all = filterDesigns(SAMPLE_DESIGNS, 'All', '');
  assert.equal(all.length, SAMPLE_DESIGNS.length);

  const outerwear = filterDesigns(SAMPLE_DESIGNS, 'Outerwear', '');
  assert.equal(outerwear.length, 1);
  assert.equal(outerwear[0].id, 'design-camel-trench');

  const silkQuery = filterDesigns(SAMPLE_DESIGNS, 'All', 'mulberry silk');
  assert.equal(silkQuery.length, 1);
  assert.equal(silkQuery[0].id, 'design-emerald-gown');
});

test('filterDesigners matches studio name, city, or specialty', () => {
  const milan = filterDesigners(SAMPLE_DESIGNERS, 'Milan');
  assert.equal(milan.length, 1);
  assert.equal(milan[0].id, 'designer-verriere');

  const linen = filterDesigners(SAMPLE_DESIGNERS, 'linen');
  assert.equal(linen.length, 1);
  assert.equal(linen[0].id, 'designer-kamo');
});

test('validateImageFile rejects unsupported types, empty files, and >10MB files', () => {
  const badType = validateImageFile({
    name: 'doc.pdf',
    type: 'application/pdf',
    size: 1024,
  });
  assert.equal(badType.valid, false);

  const empty = validateImageFile({
    name: 'empty.png',
    type: 'image/png',
    size: 0,
  });
  assert.equal(empty.valid, false);

  const tooLarge = validateImageFile({
    name: 'huge.jpg',
    type: 'image/jpeg',
    size: 12 * 1024 * 1024,
  });
  assert.equal(tooLarge.valid, false);

  const valid = validateImageFile({
    name: 'portrait.webp',
    type: 'image/webp',
    size: 250000,
  });
  assert.equal(valid.valid, true);
});

test('formatFileSize formats bytes, KB, and MB cleanly', () => {
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(2 * 1024 * 1024), '2.00 MB');
});

test('validateCustomRequest catches missing required fields and accepts valid input', () => {
  const invalidForm: CustomRequestFormState = {
    customerName: 'A',
    customerEmail: 'not-an-email',
    designerId: 'designer-verriere',
    garmentTitle: 'Co',
    category: 'Outerwear',
    preferredFabric: '',
    description: 'Too short',
    sizingMethod: 'custom-measurements',
    standardSize: 'M',
    measurementsNote: '',
    targetDate: '',
    budgetRange: '$500 – $850',
  };

  const errors = validateCustomRequest(invalidForm);
  assert.ok(errors.customerName);
  assert.ok(errors.customerEmail);
  assert.ok(errors.garmentTitle);
  assert.ok(errors.description);
  assert.ok(errors.measurementsNote);

  const validForm: CustomRequestFormState = {
    ...invalidForm,
    customerName: 'Nadia Mensah',
    customerEmail: 'nadia@example.com',
    garmentTitle: 'Belted Camel Wool Coat',
    description:
      'Double-breasted below-knee coat with structured lapels and deep welt pockets.',
    measurementsNote: 'Bust 92cm, Waist 74cm, Height 170cm',
  };

  const validErrors = validateCustomRequest(validForm);
  assert.deepEqual(validErrors, {});

  const draft = createCustomRequestDraft(validForm, SAMPLE_DESIGNERS, {
    name: 'trench-ref.jpg',
    sourceType: 'sample-reference',
    previewUrl: '/src/assets/images/design_tailored_trench_1797433251024.jpg',
  });
  assert.equal(draft.dataSource, 'local-user-draft');
  assert.ok(draft.id.startsWith('REQ-'));
  assert.match(draft.designerLabel, /Atelier Verrière/);
});

test('serializeDraftsForStorage strips uploaded data URLs while keeping sample references', () => {
  const form: CustomRequestFormState = {
    customerName: 'Nadia Mensah',
    customerEmail: 'nadia@example.com',
    designerId: 'open-brief',
    garmentTitle: 'Bespoke Coat',
    category: 'Outerwear',
    preferredFabric: 'Wool',
    description: 'Detailed double-breasted tailored coat with horn buttons.',
    sizingMethod: 'standard',
    standardSize: 'M',
    measurementsNote: '',
    targetDate: '',
    budgetRange: '$650 – $1,000',
  };

  const uploadedDraft = createCustomRequestDraft(form, SAMPLE_DESIGNERS, {
    name: 'user-photo.jpg',
    sourceType: 'user-upload',
    previewUrl: 'data:image/jpeg;base64,' + 'A'.repeat(5000),
  });
  const sampleDraft = createCustomRequestDraft(form, SAMPLE_DESIGNERS, {
    name: 'Sample Trench',
    sourceType: 'sample-reference',
    previewUrl: '/src/assets/images/design_tailored_trench_1797433251024.jpg',
  });

  const serialized = serializeDraftsForStorage([uploadedDraft, sampleDraft]);
  assert.equal(serialized[0].referenceName, 'user-photo.jpg');
  assert.equal(serialized[0].referencePreviewUrl, undefined);
  assert.equal(
    serialized[1].referencePreviewUrl,
    '/src/assets/images/design_tailored_trench_1797433251024.jpg'
  );
});
