import type { TryOnJobResponse, TryOnJobStatus } from '../types/fashion';

export class TryOnClientError extends Error {
  statusCode: number;
  retryAfterSeconds?: number;

  constructor(message: string, statusCode: number, retryAfterSeconds?: number) {
    super(message);
    this.name = 'TryOnClientError';
    this.statusCode = statusCode;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tryon-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function parseErrorResponse(response: Response, fallback: string): Promise<TryOnClientError> {
  let message = fallback;
  let retryAfterSeconds: number | undefined;

  try {
    const body = (await response.json()) as {
      error?: string;
      retryAfterSeconds?: number;
    };
    if (typeof body?.error === 'string' && body.error.trim()) {
      message = body.error.trim();
    }
    if (typeof body?.retryAfterSeconds === 'number' && body.retryAfterSeconds > 0) {
      retryAfterSeconds = body.retryAfterSeconds;
    }
  } catch {
    // Keep fallback message
  }

  return new TryOnClientError(message, response.status, retryAfterSeconds);
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export async function startTryOnJob(params: {
  personBlob: Blob;
  personFileName: string;
  garmentBlob?: Blob;
  garmentFileName?: string;
  sampleDesignId?: string;
  consent: boolean;
  idempotencyKey: string;
  signal?: AbortSignal;
}): Promise<TryOnJobResponse> {
  const formData = new FormData();
  formData.append('personImage', params.personBlob, params.personFileName);
  formData.append('consent', String(params.consent));

  if (params.garmentBlob) {
    formData.append(
      'garmentImage',
      params.garmentBlob,
      params.garmentFileName || 'garment.jpg'
    );
  } else if (params.sampleDesignId) {
    formData.append('sampleDesignId', params.sampleDesignId);
  }

  const response = await fetch('/api/tryons', {
    method: 'POST',
    headers: {
      'Idempotency-Key': params.idempotencyKey,
    },
    body: formData,
    signal: params.signal,
  });

  if (!response.ok) {
    throw await parseErrorResponse(
      response,
      'Could not start the virtual try-on request. Please try again.'
    );
  }

  return (await response.json()) as TryOnJobResponse;
}

export async function pollTryOnJob(params: {
  jobId: string;
  signal?: AbortSignal;
  onProgress?: (status: TryOnJobStatus) => void;
  maxAttempts?: number;
}): Promise<TryOnJobResponse> {
  const maxAttempts = params.maxAttempts ?? 30;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (params.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const delayMs = attempt < 5 ? 1800 : 3200;
    await sleepWithAbort(delayMs, params.signal);

    const response = await fetch(`/api/tryons/${encodeURIComponent(params.jobId)}`, {
      method: 'GET',
      signal: params.signal,
    });

    if (response.status === 429) {
      const err = await parseErrorResponse(response, 'Clothsy AI is busy.');
      const waitMs = Math.min((err.retryAfterSeconds ?? 5) * 1000, 12000);
      await sleepWithAbort(waitMs, params.signal);
      continue;
    }

    if (!response.ok) {
      throw await parseErrorResponse(
        response,
        'Unable to check virtual try-on status. Please try again.'
      );
    }

    const data = (await response.json()) as TryOnJobResponse;
    params.onProgress?.(data.status);

    if (data.status === 'succeeded') {
      if (!data.resultUrl) {
        throw new TryOnClientError(
          'Clothsy AI finished processing, but no preview image URL was returned.',
          502
        );
      }
      return data;
    }

    if (data.status === 'failed') {
      throw new TryOnClientError(
        data.errorMessage ||
          'Clothsy AI could not generate a try-on image for these inputs. Try clearer front-facing images.',
        422
      );
    }
  }

  throw new TryOnClientError(
    'Virtual try-on is taking longer than expected. Please try again in a moment.',
    504
  );
}
