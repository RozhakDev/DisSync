import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function createTempDirTracker(prefix = 'dissync-test-') {
  const dirs: string[] = [];

  return {
    async create(): Promise<string> {
      const dir = await mkdtemp(join(tmpdir(), prefix));
      dirs.push(dir);
      return dir;
    },
    async cleanup(): Promise<void> {
      while (dirs.length > 0) {
        const dir = dirs.pop();
        if (dir) {
          await rm(dir, { recursive: true, force: true });
        }
      }
    },
  };
}
