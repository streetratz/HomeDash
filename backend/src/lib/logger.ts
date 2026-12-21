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

const KNOWN_ERROR_NAMES = [
  'Error',
  'TypeError',
  'RangeError',
  'SyntaxError',
  'AbortError',
  'TimeoutError',
  'AppError',
  'SqliteError',
] as const;

const KNOWN_ERROR_CODES = [
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'ENOTFOUND',
  'EAI_AGAIN',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'EPIPE',
  'ENOENT',
  'EACCES',
  'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_HEADERS_TIMEOUT',
  'UND_ERR_BODY_TIMEOUT',
  'UND_ERR_SOCKET',
  'SQLITE_BUSY',
  'SQLITE_CONSTRAINT',
] as const;

/**
 * Loggable fields for a caught error, never its message or stack. Driver and
 * provider errors can embed SQL bind values, request URLs, or upstream response
 * bodies. Name and code are reported only when they match a fixed allowlist, so
 * the logged strings always come from this module rather than the error itself.
 */
export function errorSummary(err: unknown): { errorName: string; errorCode?: string } {
  if (!(err instanceof Error)) return { errorName: typeof err };
  const name = KNOWN_ERROR_NAMES.find((known) => known === err.name) ?? 'OtherError';
  const rawCode = (err as { code?: unknown }).code;
  const code = KNOWN_ERROR_CODES.find((known) => known === rawCode);
  return code ? { errorName: name, errorCode: code } : { errorName: name };
}
