import type { ILogger } from '../domain/ports.js';

type LogLevel = 'INFO' | 'WARN' | 'ERROR';

function formatPrefix(level: LogLevel, message: string): string {
  return `[${new Date().toISOString()}] [${level}] [DisSync] ${message}`;
}

export class ConsoleLogger implements ILogger {
  public info(message: string, context?: Record<string, unknown>): void {
    const prefix = formatPrefix('INFO', message);
    if (context !== undefined) {
      console.info(prefix, context);
      return;
    }
    console.info(prefix);
  }

  public warn(message: string, context?: Record<string, unknown>): void {
    const prefix = formatPrefix('WARN', message);
    if (context !== undefined) {
      console.warn(prefix, context);
      return;
    }
    console.warn(prefix);
  }

  public error(message: string, context?: Record<string, unknown>): void {
    const prefix = formatPrefix('ERROR', message);
    if (context !== undefined) {
      console.error(prefix, context);
      return;
    }
    console.error(prefix);
  }
}
