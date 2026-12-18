import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  CLOTHSY_API_BASE_URL,
  ClothsyApiError,
  createTryOnJob,
  getTryOnJobStatus,
  uploadImageToClothsy,
} from './clothsyClient.ts';
import { resolveSampleAssetBuffer } from './sampleAssets.ts';

test('resolveSampleAssetBuffer resolves allowlisted sample images and rejects traversal', async () => {
  const rootDir = path.resolve(process.cwd());
  const valid = await resolveSampleAssetBuffer('design-camel-trench', rootDir);
  assert.ok(valid);
  assert.equal(valid.mimeType, 'image/jpeg');
  assert.ok(valid.buffer.byteLength > 1000);

  const traversal = await resolveSampleAssetBuffer('../../package.json', rootDir);
  assert.equal(traversal, null);

  const unknown = await resolveSampleAssetBuffer('nonexistent-id', rootDir);
  assert.equal(unknown, null);
});

test('uploadImageToClothsy validates type/size and sends Bearer auth to POST /images', async () => {
  await assert.rejects(
    () =>
      uploadImageToClothsy({
        apiKey: 'test-key',
        buffer: Buffer.from('abc'),
        mimeType: 'image/webp',
        fileName: 'photo.webp',
      }),
    (err: unknown) => err instanceof ClothsyApiError && err.statusCode === 400
  );

  let capturedUrl = '';
  let capturedAuth = '';
  const mockFetch: typeof fetch = async (input, init) => {
    capturedUrl = String(input);
    capturedAuth = new Headers(init?.headers).get('Authorization') || '';
    return new Response(JSON.stringify({ id: 'img_123' }), { status: 201 });
  };

  const imageId = await uploadImageToClothsy({
    apiKey: 'secret-token',
    buffer: Buffer.from([1, 2, 3, 4]),
    mimeType: 'image/jpeg',
    fileName: 'person.jpg',
    fetchImpl: mockFetch,
  });

  assert.equal(imageId, 'img_123');
  assert.equal(capturedUrl, `${CLOTHSY_API_BASE_URL}/images`);
  assert.equal(capturedAuth, 'Bearer secret-token');
});

test('createTryOnJob enforces consent and forwards Idempotency-Key', async () => {
  await assert.rejects(
    () =>
      createTryOnJob({
        apiKey: 'test-key',
        personImageId: 'img_p',
        garmentImageId: 'img_g',
        consent: false,
        idempotencyKey: 'idem-12345678',
      }),
    (err: unknown) => err instanceof ClothsyApiError && err.statusCode === 400
  );

  let capturedIdempotency = '';
  let capturedAuth = '';
  let capturedBody = '';
  const mockFetch: typeof fetch = async (_input, init) => {
    const headers = new Headers(init?.headers);
    capturedIdempotency = headers.get('Idempotency-Key') || '';
    capturedAuth = headers.get('Authorization') || '';
    capturedBody = String(init?.body || '');
    return new Response(
      JSON.stringify({ id: 'tryon_99', status: 'queued' }),
      { status: 202 }
    );
  };

  const job = await createTryOnJob({
    apiKey: 'secret-token',
    personImageId: 'img_p',
    garmentImageId: 'img_g',
    consent: true,
    idempotencyKey: 'idem-key-1234',
    fetchImpl: mockFetch,
  });

  assert.equal(job.id, 'tryon_99');
  assert.equal(job.status, 'queued');
  assert.equal(capturedIdempotency, 'idem-key-1234');
  assert.equal(capturedAuth, 'Bearer secret-token');
  assert.deepEqual(JSON.parse(capturedBody), {
    personImageId: 'img_p',
    garmentImageId: 'img_g',
    consent: true,
  });
});

test('getTryOnJobStatus rejects invalid IDs and normalizes succeeded responses', async () => {
  await assert.rejects(
    () =>
      getTryOnJobStatus({
        apiKey: 'test-key',
        jobId: '../admin',
      }),
    (err: unknown) => err instanceof ClothsyApiError && err.statusCode === 400
  );

  const mockFetch: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        id: 'tryon_99',
        status: 'completed',
        result_url: 'https://cdn.example.com/temp-result.jpg',
      }),
      { status: 200 }
    );

  const result = await getTryOnJobStatus({
    apiKey: 'secret-token',
    jobId: 'tryon_99',
    fetchImpl: mockFetch,
  });

  assert.equal(result.status, 'succeeded');
  assert.equal(result.resultUrl, 'https://cdn.example.com/temp-result.jpg');
});
