import { app } from 'electron';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { APP_ICON_FILENAME, ENV_DISCORD_CLIENT_ID_KEY } from '../../shared/constants.js';

const ENV_LINE_REGEX = new RegExp(`^${ENV_DISCORD_CLIENT_ID_KEY}\\s*=\\s*(.+)$`);

export function loadEnvClientId(): string {
  const fromEnv = process.env[ENV_DISCORD_CLIENT_ID_KEY]?.trim();
  if (fromEnv && fromEnv.length > 0) {
    return fromEnv;
  }

  const candidatePaths = [
    resolve(process.cwd(), '.env'),
    join(app.getAppPath(), '.env'),
  ];

  for (const envPath of candidatePaths) {
    if (!existsSync(envPath)) {
      continue;
    }

    try {
      const content = readFileSync(envPath, 'utf-8');
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (trimmed.length === 0 || trimmed.startsWith('#')) {
          continue;
        }
        const match = ENV_LINE_REGEX.exec(trimmed);
        if (match && match[1]) {
          return match[1].trim().replace(/^["']|["']$/g, '');
        }
      }
    } catch {
      continue;
    }
  }

  return '';
}

export function resolveIconPath(): string {
  const fallback = resolve(process.cwd(), 'resources', 'icons', APP_ICON_FILENAME);
  const candidates = [
    join(process.resourcesPath, 'icons', APP_ICON_FILENAME),
    join(app.getAppPath(), 'resources', 'icons', APP_ICON_FILENAME),
    fallback,
  ];
  return candidates.find((candidate) => existsSync(candidate)) ?? fallback;
}
