import type { AppIdentity } from '../../../shared/types.js';

export class ProcessIdentityCache {
  private lastPid: number | null = null;
  private lastApp: AppIdentity | null = null;

  public get(pid: number): AppIdentity | null {
    return pid === this.lastPid ? this.lastApp : null;
  }

  public set(pid: number, app: AppIdentity | null): void {
    this.lastPid = app !== null ? pid : null;
    this.lastApp = app;
  }

  public clear(): void {
    this.lastPid = null;
    this.lastApp = null;
  }
}
