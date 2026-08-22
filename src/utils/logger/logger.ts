export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

interface LogContext {
  module?: string;
  userId?: string;
  transactionId?: string;
  orderId?: string;
  [key: string]: unknown;
}

const SENSITIVE_KEYS = new Set([
  'password',
  'pin',
  'token',
  'secret',
  'authorization',
  'apiKey',
  'serviceRoleKey',
  'cvv',
  'cardNumber',
]);

function redactSensitiveData(data: unknown): unknown {
  if (!data || typeof data !== 'object') return data;
  if (Array.isArray(data)) return data.map(redactSensitiveData);

  const redacted: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase()) || key.toLowerCase().includes('secret') || key.toLowerCase().includes('key')) {
      redacted[key] = '***REDACTED***';
    } else if (typeof value === 'object' && value !== null) {
      redacted[key] = redactSensitiveData(value);
    } else {
      redacted[key] = value;
    }
  }
  return redacted;
}

class Logger {
  private formatLog(level: LogLevel, message: string, context?: LogContext) {
    const timestamp = new Date().toISOString();
    const safeContext = context ? redactSensitiveData(context) : undefined;
    return {
      timestamp,
      level,
      message,
      ...(safeContext ? { context: safeContext } : {}),
    };
  }

  debug(message: string, context?: LogContext) {
    if (process.env.NODE_ENV === 'production') return;
    console.debug(`[DEBUG] ${message}`, context ? redactSensitiveData(context) : '');
  }

  info(message: string, context?: LogContext) {
    console.info(`[INFO] ${message}`, context ? redactSensitiveData(context) : '');
  }

  warn(message: string, context?: LogContext) {
    console.warn(`[WARN] ${message}`, context ? redactSensitiveData(context) : '');
  }

  error(message: string, error?: unknown, context?: LogContext) {
    const errObj = error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : error;
    console.error(`[ERROR] ${message}`, { error: errObj, context: context ? redactSensitiveData(context) : undefined });
  }
}

export const logger = new Logger();
