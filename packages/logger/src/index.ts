import pino, { Logger, LoggerOptions } from 'pino';

// Sensitive fields to redact
const REDACT_PATHS = [
  'password',
  'token',
  'accessToken',
  'refreshToken',
  'secret',
  'authorization',
  'cookie',
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-cookie"]',
];

interface CreateLoggerOptions {
  name?: string;
  level?: string;
  pretty?: boolean;
}

/**
 * Create a configured pino logger instance
 */
export function createLogger(options: CreateLoggerOptions = {}): Logger {
  const { name = 'app', level = process.env.LOG_LEVEL || 'info', pretty = process.env.NODE_ENV !== 'production' } = options;

  const loggerOptions: LoggerOptions = {
    name,
    level,
    redact: {
      paths: REDACT_PATHS,
      censor: '[REDACTED]',
    },
    formatters: {
      level: (label) => ({ level: label }),
    },
    timestamp: pino.stdTimeFunctions.isoTime,
  };

  if (pretty) {
    return pino({
      ...loggerOptions,
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
        },
      },
    });
  }

  return pino(loggerOptions);
}

// Default logger instance
export const logger = createLogger();

// Child logger factory for modules
export function getModuleLogger(moduleName: string): Logger {
  return logger.child({ module: moduleName });
}

// Request logger factory
export function getRequestLogger(requestId: string): Logger {
  return logger.child({ requestId });
}

export type { Logger };
