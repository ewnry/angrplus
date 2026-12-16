/**
 * Collects every log line (electron-log + console) into <project>/logs/antigravity-plus-YYYY-MM-DD.log.
 * Secrets (tokens, client secrets) are redacted. Override the folder with ANTIGRAVITY_PLUS_LOG_DIR.
 * Idempotent: installLogCollector() may be called from several modules.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { format } from 'node:util';

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const KEEP_DAYS = 14;
const MAX_LINE = 8000;
const INSTALLED = Symbol.for('antigravity-plus.logCollector');

export function redactSecrets(text: string): string {
  return text
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi, '$1[REDACTED]')
    .replace(/\bya29\.[A-Za-z0-9._-]+/g, '[REDACTED_TOKEN]')
    .replace(/\b1\/\/[A-Za-z0-9._-]{20,}/g, '[REDACTED_REFRESH]')
    .replace(
      /("?(?:access_token|refresh_token|id_token|client_secret|clientSecret|accessToken|refreshToken|idToken|apiKey|api_key)"?\s*[:=]\s*)("[^"]*"|[^\s,&}]+)/gi,
      '$1"[REDACTED]"',
    );
}

export function resolveLogDir(): string {
  const fromEnv = process.env.ANTIGRAVITY_PLUS_LOG_DIR?.trim();
  if (fromEnv) return fromEnv;
  return path.resolve(__dirname, '..', 'logs');
}

function pruneOld(dir: string): void {
  try {
    const limit = Date.now() - KEEP_DAYS * 86_400_000;
    for (const name of fs.readdirSync(dir)) {
      if (!/^antigravity-plus-.*\.log$/.test(name)) continue;
      const file = path.join(dir, name);
      if (fs.statSync(file).mtimeMs < limit) fs.unlinkSync(file);
    }
  } catch {
    /* best effort */
  }
}

export function installLogCollector(): string | null {
  const g = globalThis as Record<symbol, unknown>;
  if (g[INSTALLED]) return g[INSTALLED] as string;
  let dir = resolveLogDir();
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch {
    return null;
  }
  g[INSTALLED] = dir;
  pruneOld(dir);

  let part = 0;
  const fileFor = (): string => {
    const day = new Date().toISOString().slice(0, 10);
    for (;;) {
      const file = path.join(dir, `antigravity-plus-${day}${part ? `.${part}` : ''}.log`);
      try {
        if (fs.statSync(file).size >= MAX_FILE_BYTES) {
          part++;
          continue;
        }
      } catch {
        /* does not exist yet */
      }
      return file;
    }
  };

  let writing = false;
  const write = (level: string, source: string, args: unknown[]): void => {
    if (writing) return;
    writing = true;
    try {
      let line = redactSecrets(format(...(args as [unknown])));
      if (line.length > MAX_LINE) line = line.slice(0, MAX_LINE) + '…[truncated]';
      fs.appendFileSync(
        fileFor(),
        `${new Date().toISOString()} [${level}] [${source}] pid=${process.pid} ${line}\n`,
      );
    } catch {
      /* never break the app because of logging */
    } finally {
      writing = false;
    }
  };

  const wrap = <T extends object>(target: T, source: string, map: Record<string, string>): void => {
    for (const [method, level] of Object.entries(map)) {
      const original = (target as Record<string, unknown>)[method];
      if (typeof original !== 'function') continue;
      (target as Record<string, unknown>)[method] = function (this: unknown, ...args: unknown[]) {
        write(level, source, args);
        return (original as (...a: unknown[]) => unknown).apply(this, args);
      };
    }
  };

  wrap(console, 'console', { log: 'INFO', info: 'INFO', warn: 'WARN', error: 'ERROR', debug: 'DEBUG' });
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const electronLog = require('electron-log');
    const target = electronLog?.default ?? electronLog;
    if (target) wrap(target, 'electron-log', { info: 'INFO', warn: 'WARN', error: 'ERROR', debug: 'DEBUG', verbose: 'VERBOSE' });
  } catch {
    /* electron-log unavailable (tests/headless) */
  }
  process.on('uncaughtException', (err) => write('FATAL', 'process', ['uncaughtException:', err?.stack || err]));
  process.on('unhandledRejection', (reason) =>
    write('ERROR', 'process', ['unhandledRejection:', (reason as Error)?.stack || reason]),
  );
  write('INFO', 'collector', [`log collector started, dir=${dir}`]);
  return dir;
}
