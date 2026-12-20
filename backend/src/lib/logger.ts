import pino, { type Logger } from 'pino';

let appLogger: Logger = pino({ level: 'silent' });

export function setAppLogger(logger: unknown): void {
  if (
    typeof logger !== 'object' ||
    logger === null ||
    !('debug' in logger) ||
    !('info' in logger) ||
    !('warn' in logger) ||
    !('error' in logger)
  ) {
    throw new TypeError('Application logger does not implement the required pino methods');
  }
  appLogger = logger as Logger;
}

export function getAppLogger(): Logger {
  return appLogger;
}

/**
 * Loggable fields for a caught error: its name and code, never its message or
 * stack. Driver and provider errors can embed SQL bind values, request URLs, or
 * upstream response bodies.
 */
export function errorSummary(err: unknown): { errorName: string; errorCode?: string } {
  if (!(err instanceof Error)) return { errorName: typeof err };
  const code = (err as { code?: unknown }).code;
  return typeof code === 'string' && /^[A-Za-z0-9_.-]{1,64}$/.test(code)
    ? { errorName: err.name, errorCode: code }
    : { errorName: err.name };
}
