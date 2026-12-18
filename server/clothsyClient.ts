export const CLOTHSY_API_BASE_URL = 'https://api.clothsyai.fabricvton.com/api/v1';
export const CLOTHSY_MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const CLOTHSY_ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png']);

const VALID_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export type TryOnJobStatus = 'queued' | 'processing' | 'succeeded' | 'failed';

export interface ClothsyTryOnResult {
  id: string;
  status: TryOnJobStatus;
  resultUrl?: string;
  errorMessage?: string;
}

export class ClothsyApiError extends Error {
  statusCode: number;
  retryAfterSeconds?: number;

  constructor(message: string, statusCode: number, retryAfterSeconds?: number) {
    super(message);
    this.name = 'ClothsyApiError';
    this.statusCode = statusCode;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function readStringField(
  obj: Record<string, unknown>,
  keys: string[]
): string | undefined {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  const nested = asRecord(obj.data);
  for (const key of keys) {
    const val = nested[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return undefined;
}

function normalizeStatus(raw?: string): TryOnJobStatus {
  const lower = (raw || '').toLowerCase();
  if (lower === 'succeeded' || lower === 'completed' || lower === 'done' || lower === 'success') {
    return 'succeeded';
  }
  if (lower === 'failed' || lower === 'error' || lower === 'cancelled' || lower === 'rejected') {
    return 'failed';
  }
  if (lower === 'processing' || lower === 'running' || lower === 'in_progress') {
    return 'processing';
  }
  return 'queued';
}

async function parseJsonSafe(response: Response): Promise<Record<string, unknown>> {
  try {
    const parsed = await response.json();
    return asRecord(parsed);
  } catch {
    return {};
  }
}

function translateUpstreamError(
  status: number,
  payload: Record<string, unknown>,
  retryAfterHeader: string | null
): ClothsyApiError {
  const upstreamMsg = readStringField(payload, ['message', 'error', 'detail']);

  if (status === 401 || status === 403) {
    return new ClothsyApiError(
      'Clothsy AI authentication failed on the server. Please check the configured CLOTHSY_API_KEY.',
      502
    );
  }

  if (status === 429) {
    const parsedRetry = retryAfterHeader ? Number.parseInt(retryAfterHeader, 10) : NaN;
    const retryAfter = Number.isFinite(parsedRetry) && parsedRetry > 0 ? parsedRetry : 5;
    return new ClothsyApiError(
      'Clothsy AI is currently busy. Please wait a moment and try again.',
      429,
      retryAfter
    );
  }

  if (status === 400 || status === 413 || status === 422) {
    return new ClothsyApiError(
      upstreamMsg || 'The uploaded images could not be accepted by Clothsy AI. Ensure both are JPEG or PNG under 4 MB.',
      400
    );
  }

  if (status === 404) {
    return new ClothsyApiError(
      upstreamMsg || 'The requested Clothsy try-on job could not be found.',
      404
    );
  }

  return new ClothsyApiError(
    upstreamMsg || 'Clothsy AI returned a temporary server error. Please try again.',
    502
  );
}

export async function uploadImageToClothsy(params: {
  apiKey: string;
  buffer: Buffer;
  mimeType: string;
  fileName: string;
  fetchImpl?: typeof fetch;
}): Promise<string> {
  const { apiKey, buffer, mimeType, fileName, fetchImpl = fetch } = params;

  if (!CLOTHSY_ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new ClothsyApiError('Images must be JPEG or PNG.', 400);
  }
  if (buffer.byteLength <= 0 || buffer.byteLength > CLOTHSY_MAX_IMAGE_BYTES) {
    throw new ClothsyApiError('Each image must be between 1 byte and 4 MB.', 400);
  }

  const formData = new FormData();
  const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
  formData.append('file', blob, fileName);

  const response = await fetchImpl(`${CLOTHSY_API_BASE_URL}/images`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
    },
    body: formData,
    signal: AbortSignal.timeout(30_000),
  });

  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw translateUpstreamError(
      response.status,
      payload,
      response.headers.get('retry-after')
    );
  }

  const imageId = readStringField(payload, ['id', 'image_id', 'imageId']);
  if (!imageId) {
    throw new ClothsyApiError(
      'Clothsy AI did not return an image identifier after upload.',
      502
    );
  }

  return imageId;
}

export async function createTryOnJob(params: {
  apiKey: string;
  personImageId: string;
  garmentImageId: string;
  consent: boolean;
  idempotencyKey: string;
  fetchImpl?: typeof fetch;
}): Promise<ClothsyTryOnResult> {
  const {
    apiKey,
    personImageId,
    garmentImageId,
    consent,
    idempotencyKey,
    fetchImpl = fetch,
  } = params;

  if (consent !== true) {
    throw new ClothsyApiError(
      'Adult user consent is required before starting a virtual try-on.',
      400
    );
  }

  const response = await fetchImpl(`${CLOTHSY_API_BASE_URL}/tryons`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({
      personImageId,
      garmentImageId,
      consent: true,
    }),
    signal: AbortSignal.timeout(30_000),
  });

  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw translateUpstreamError(
      response.status,
      payload,
      response.headers.get('retry-after')
    );
  }

  const jobId = readStringField(payload, ['id', 'tryon_id', 'tryonId']);
  if (!jobId) {
    throw new ClothsyApiError(
      'Clothsy AI did not return a try-on job identifier.',
      502
    );
  }

  return {
    id: jobId,
    status: normalizeStatus(readStringField(payload, ['status', 'state'])),
    resultUrl: readStringField(payload, [
      'result_url',
      'resultUrl',
      'output_url',
      'image_url',
    ]),
    errorMessage: readStringField(payload, ['error_message', 'errorMessage', 'error']),
  };
}

export async function getTryOnJobStatus(params: {
  apiKey: string;
  jobId: string;
  fetchImpl?: typeof fetch;
}): Promise<ClothsyTryOnResult> {
  const { apiKey, jobId, fetchImpl = fetch } = params;

  if (!VALID_ID_PATTERN.test(jobId)) {
    throw new ClothsyApiError('Invalid try-on job identifier.', 400);
  }

  const response = await fetchImpl(
    `${CLOTHSY_API_BASE_URL}/tryons/${encodeURIComponent(jobId)}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(20_000),
    }
  );

  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw translateUpstreamError(
      response.status,
      payload,
      response.headers.get('retry-after')
    );
  }

  const status = normalizeStatus(readStringField(payload, ['status', 'state']));
  const resultUrl = readStringField(payload, [
    'result_url',
    'resultUrl',
    'output_url',
    'image_url',
  ]);
  const errorMessage = readStringField(payload, [
    'error_message',
    'errorMessage',
    'error',
    'failure_reason',
  ]);

  return {
    id: readStringField(payload, ['id', 'tryon_id', 'tryonId']) || jobId,
    status,
    resultUrl,
    errorMessage,
  };
}
