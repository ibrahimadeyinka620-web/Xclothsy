import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLOTHSY_COMPRESS_THRESHOLD_BYTES,
  computeScaledDimensions,
  replaceFileExtension,
  shouldNormalizeImage,
} from './imagePreparation.ts';

test('shouldNormalizeImage flags WebP and oversized files while keeping small JPEG/PNG intact', () => {
  assert.equal(
    shouldNormalizeImage({ mimeType: 'image/jpeg', sizeBytes: 1_500_000 }),
    false
  );
  assert.equal(
    shouldNormalizeImage({ mimeType: 'image/png', sizeBytes: 2_000_000 }),
    false
  );
  assert.equal(
    shouldNormalizeImage({ mimeType: 'image/webp', sizeBytes: 500_000 }),
    true
  );
  assert.equal(
    shouldNormalizeImage({
      mimeType: 'image/jpeg',
      sizeBytes: CLOTHSY_COMPRESS_THRESHOLD_BYTES + 1,
    }),
    true
  );
});

test('replaceFileExtension replaces extensions cleanly', () => {
  assert.equal(replaceFileExtension('lookbook.webp', '.jpg'), 'lookbook.jpg');
  assert.equal(replaceFileExtension('portrait', '.jpg'), 'portrait.jpg');
  assert.equal(replaceFileExtension('my.studio.photo.png', '.jpg'), 'my.studio.photo.jpg');
});

test('computeScaledDimensions scales longest edge proportionally', () => {
  assert.deepEqual(computeScaledDimensions(1200, 900, 1600), {
    width: 1200,
    height: 900,
  });
  assert.deepEqual(computeScaledDimensions(3200, 2400, 1600), {
    width: 1600,
    height: 1200,
  });
  assert.deepEqual(computeScaledDimensions(1500, 3000, 1500), {
    width: 750,
    height: 1500,
  });
});
