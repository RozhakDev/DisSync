import { toErrorMessage } from '../../../shared/errors.js';
import { RECONNECT_BASE_DELAY_MS, RECONNECT_MAX_DELAY_MS } from '../../domain/constants.js';
import type { ILogger } from '../../domain/ports.js';

export function computeBackoffDelay(attempt: number): number {
  const safeAttempt = Math.max(0, attempt);
  return Math.min(RECONNECT_MAX_DELAY_MS, RECONNECT_BASE_DELAY_MS * 2 ** safeAttempt);
}

export class ReconnectScheduler {
  private readonly logger: ILogger;
  private attempt = 0;
  private timer: NodeJS.Timeout | null = null;

  constructor(logger: ILogger) {
    this.logger = logger;
  }

  public isScheduled(): boolean {
    return this.timer !== null;
  }

  public schedule(task: () => Promise<void>): void {
    if (this.timer !== null) {
      return;
    }

    const delayMs = computeBackoffDelay(this.attempt);
    this.attempt += 1;
    this.logger.info('Scheduling Discord RPC reconnect', { delayMs, attempt: this.attempt });

    this.timer = setTimeout(() => {
      this.timer = null;
      void task().catch((error) => {
        this.logger.warn('Reconnect attempt failed', { error: toErrorMessage(error) });
      });
    }, delayMs);
  }

  public reset(): void {
    this.attempt = 0;
    this.cancel();
  }

  public cancel(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
