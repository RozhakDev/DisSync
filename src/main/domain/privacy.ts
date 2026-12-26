import type { AppIdentity } from '../../shared/types.js';

const MAX_DETAILS_LENGTH = 128;

export function sanitizeAppName(rawName: string, fallbackExecutable: string): string {
  const candidate = rawName.trim().length > 0 ? rawName.trim() : fallbackExecutable.trim();
  const baseName = stripExecutableExtension(extractFileName(candidate));
  const cleaned = baseName.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();

  if (cleaned.length === 0) {
    return 'Unknown App';
  }

  return cleaned.length > MAX_DETAILS_LENGTH ? cleaned.slice(0, MAX_DETAILS_LENGTH) : cleaned;
}

export function extractFileName(pathOrName: string): string {
  const normalized = pathOrName.replace(/\\/g, '/');
  const segments = normalized.split('/');
  return segments[segments.length - 1] ?? pathOrName;
}

export function stripExecutableExtension(fileName: string): string {
  return fileName.replace(/\.(exe|app|bat|cmd)$/i, '');
}

export function normalizeExclusionEntry(entry: string): string {
  return stripExecutableExtension(extractFileName(entry.trim())).toLowerCase();
}

export function isAppExcluded(app: AppIdentity, exclusions: readonly string[]): boolean {
  if (exclusions.length === 0) {
    return false;
  }

  const exeKey = normalizeExclusionEntry(app.executableName);
  const displayKey = normalizeExclusionEntry(app.displayName);

  return exclusions.some((entry) => {
    const key = normalizeExclusionEntry(entry);
    return key.length > 0 && (key === exeKey || key === displayKey);
  });
}
