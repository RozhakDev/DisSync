import { describe, expect, it } from 'vitest';
import {
  extractFileName,
  isAppExcluded,
  normalizeExclusionEntry,
  sanitizeAppName,
} from '../../../src/main/domain/privacy.js';
import { APP_FIXTURES } from '../../support/fixtures.js';

describe('privacy & sanitization', () => {
  it('extracts filenames from Windows and POSIX paths', () => {
    expect(extractFileName('C:\\Program Files\\Code\\Code.exe')).toBe('Code.exe');
    expect(extractFileName('/usr/bin/notepad.exe')).toBe('notepad.exe');
  });

  it('sanitizes app names without exposing full paths, extensions, or control chars', () => {
    expect(sanitizeAppName('C:\\Tools\\MyApp.exe', 'fallback.exe')).toBe('MyApp');
    expect(sanitizeAppName('My\r\nApp\t Name.exe', 'fallback.exe')).toBe('My App Name');
    expect(sanitizeAppName('', 'notepad.exe')).toBe('notepad');
    expect(sanitizeAppName('   ', '   ')).toBe('Unknown App');
  });

  it('caps sanitized display name length at 128 characters', () => {
    const longName = `${'a'.repeat(200)}.exe`;
    expect(sanitizeAppName(longName, 'fallback.exe')).toHaveLength(128);
  });

  it('matches exclusions case-insensitively with or without extension', () => {
    expect(normalizeExclusionEntry('  KeePass.EXE ')).toBe('keepass');
    expect(isAppExcluded(APP_FIXTURES.vscode, ['code'])).toBe(true);
    expect(isAppExcluded(APP_FIXTURES.vscode, ['CODE.exe'])).toBe(true);
    expect(isAppExcluded(APP_FIXTURES.vscode, ['notepad'])).toBe(false);
  });
});
