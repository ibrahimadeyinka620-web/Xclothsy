import fs from 'node:fs/promises';
import path from 'node:path';

export interface SampleAssetSpec {
  fileName: string;
  mimeType: 'image/jpeg';
}

export const SAMPLE_DESIGN_FILES: Record<string, SampleAssetSpec> = {
  'design-camel-trench': {
    fileName: 'design_tailored_trench_1797433251024.jpg',
    mimeType: 'image/jpeg',
  },
  'design-emerald-gown': {
    fileName: 'design_silk_evening_1797433252825.jpg',
    mimeType: 'image/jpeg',
  },
  'design-indigo-suit': {
    fileName: 'design_indigo_suit_1797433251690.jpg',
    mimeType: 'image/jpeg',
  },
  'design-ivory-linen': {
    fileName: 'design_linen_ensemble_1797433254260.jpg',
    mimeType: 'image/jpeg',
  },
};

export async function resolveSampleAssetBuffer(
  sampleDesignId: string,
  projectRoot: string
): Promise<{ buffer: Buffer; mimeType: 'image/jpeg'; fileName: string } | null> {
  if (!Object.prototype.hasOwnProperty.call(SAMPLE_DESIGN_FILES, sampleDesignId)) {
    return null;
  }

  const spec = SAMPLE_DESIGN_FILES[sampleDesignId];
  const candidateDirs = [
    path.resolve(projectRoot, 'src', 'assets', 'images'),
    path.resolve(projectRoot, 'dist', 'src', 'assets', 'images'),
  ];

  for (const baseDir of candidateDirs) {
    const resolvedPath = path.resolve(baseDir, spec.fileName);
    if (!resolvedPath.startsWith(baseDir + path.sep)) {
      continue;
    }

    try {
      const buffer = await fs.readFile(resolvedPath);
      return {
        buffer,
        mimeType: spec.mimeType,
        fileName: spec.fileName,
      };
    } catch {
      // Try next candidate directory
    }
  }

  return null;
}
