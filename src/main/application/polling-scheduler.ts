export class PollingScheduler {
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;
  private epoch = 0;

  public start(intervalMs: number, task: () => Promise<void>): void {
    this.stop();
    this.timer = setInterval(() => {
      void task();
    }, intervalMs);
  }

  public stop(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  public invalidate(): void {
    this.epoch += 1;
  }

  public async run(task: (isStale: () => boolean) => Promise<void>): Promise<void> {
    if (this.isRunning) {
      return;
    }
    this.isRunning = true;
    const currentEpoch = this.epoch;
    try {
      await task(() => currentEpoch !== this.epoch);
    } finally {
      this.isRunning = false;
    }
  }
}
