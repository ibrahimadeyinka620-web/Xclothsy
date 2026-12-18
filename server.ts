import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import multer, { MulterError } from 'multer';
import {
  CLOTHSY_ALLOWED_MIME_TYPES,
  CLOTHSY_MAX_IMAGE_BYTES,
  ClothsyApiError,
  createTryOnJob,
  getTryOnJobStatus,
  uploadImageToClothsy,
} from './server/clothsyClient.ts';
import { resolveSampleAssetBuffer } from './server/sampleAssets.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: CLOTHSY_MAX_IMAGE_BYTES,
    files: 2,
  },
});

function sendApiError(res: Response, error: unknown) {
  if (error instanceof ClothsyApiError) {
    if (error.retryAfterSeconds) {
      res.setHeader('Retry-After', String(error.retryAfterSeconds));
    }
    return res.status(error.statusCode).json({
      error: error.message,
      retryAfterSeconds: error.retryAfterSeconds,
    });
  }

  if (error instanceof MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'Each uploaded image must be 4 MB or smaller.',
      });
    }
    return res.status(400).json({
      error: 'Invalid image upload payload.',
    });
  }

  const message =
    error instanceof Error && error.name === 'TimeoutError'
      ? 'Clothsy AI took too long to respond. Please try again.'
      : 'Unable to process virtual try-on request right now.';
  return res.status(502).json({ error: message });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      clothsyConfigured: Boolean(process.env.CLOTHSY_API_KEY?.trim()),
    });
  });

  app.post(
    '/api/tryons',
    (req: Request, res: Response, next: NextFunction) => {
      upload.fields([
        { name: 'personImage', maxCount: 1 },
        { name: 'garmentImage', maxCount: 1 },
      ])(req, res, (err) => {
        if (err) {
          return sendApiError(res, err);
        }
        return next();
      });
    },
    async (req: Request, res: Response) => {
      try {
        const apiKey = process.env.CLOTHSY_API_KEY?.trim();
        if (!apiKey) {
          return res.status(503).json({
            error:
              'Clothsy AI API key is not configured on the server. Add CLOTHSY_API_KEY in Settings > Secrets.',
          });
        }

        const consentRaw = req.body?.consent;
        const hasConsent = consentRaw === true || consentRaw === 'true';
        if (!hasConsent) {
          return res.status(400).json({
            error:
              'Please confirm the adult-user consent statement before generating a virtual try-on.',
          });
        }

        const files = req.files as
          | Record<string, Express.Multer.File[]>
          | undefined;
        const personFile = files?.personImage?.[0];
        if (!personFile) {
          return res.status(400).json({
            error: 'Please upload your photograph before starting a try-on.',
          });
        }
        if (!CLOTHSY_ALLOWED_MIME_TYPES.has(personFile.mimetype)) {
          return res.status(400).json({
            error: 'Your photograph must be a JPEG or PNG image.',
          });
        }

        let garmentBuffer: Buffer;
        let garmentMimeType: string;
        let garmentFileName: string;

        const uploadedGarment = files?.garmentImage?.[0];
        const sampleDesignId =
          typeof req.body?.sampleDesignId === 'string'
            ? req.body.sampleDesignId.trim()
            : '';

        if (uploadedGarment) {
          if (!CLOTHSY_ALLOWED_MIME_TYPES.has(uploadedGarment.mimetype)) {
            return res.status(400).json({
              error: 'The garment reference must be a JPEG or PNG image.',
            });
          }
          garmentBuffer = uploadedGarment.buffer;
          garmentMimeType = uploadedGarment.mimetype;
          garmentFileName = uploadedGarment.originalname || 'garment.jpg';
        } else if (sampleDesignId) {
          const sampleAsset = await resolveSampleAssetBuffer(
            sampleDesignId,
            __dirname
          );
          if (!sampleAsset) {
            return res.status(400).json({
              error: 'Selected sample garment reference was not found.',
            });
          }
          garmentBuffer = sampleAsset.buffer;
          garmentMimeType = sampleAsset.mimeType;
          garmentFileName = sampleAsset.fileName;
        } else {
          return res.status(400).json({
            error: 'Please upload or select a garment reference image.',
          });
        }

        const headerKey = req.get('Idempotency-Key')?.trim();
        const idempotencyKey =
          headerKey && /^[a-zA-Z0-9_-]{8,128}$/.test(headerKey)
            ? headerKey
            : crypto.randomUUID();

        const [personImageId, garmentImageId] = await Promise.all([
          uploadImageToClothsy({
            apiKey,
            buffer: personFile.buffer,
            mimeType: personFile.mimetype,
            fileName: personFile.originalname || 'person.jpg',
          }),
          uploadImageToClothsy({
            apiKey,
            buffer: garmentBuffer,
            mimeType: garmentMimeType,
            fileName: garmentFileName,
          }),
        ]);

        const job = await createTryOnJob({
          apiKey,
          personImageId,
          garmentImageId,
          consent: true,
          idempotencyKey,
        });

        return res.status(202).json(job);
      } catch (error) {
        return sendApiError(res, error);
      }
    }
  );

  app.get('/api/tryons/:id', async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.CLOTHSY_API_KEY?.trim();
      if (!apiKey) {
        return res.status(503).json({
          error:
            'Clothsy AI API key is not configured on the server. Add CLOTHSY_API_KEY in Settings > Secrets.',
        });
      }

      const rawId = req.params.id;
      const jobId = Array.isArray(rawId) ? rawId[0] : rawId;
      const status = await getTryOnJobStatus({
        apiKey,
        jobId,
      });

      return res.json(status);
    } catch (error) {
      return sendApiError(res, error);
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SkillShow Fashion server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
