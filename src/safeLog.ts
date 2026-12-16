/**
 * Hot-reload-safe wrapper around electron-log.
 * During live-reload from an external dist/ directory, requiring a second copy of
 * `electron-log` from the workspace node_modules crashes with:
 *   Error: Attempted to register a second handler for '__ELECTRON_LOG__'
 * Reusing the already-loaded host module from require.cache (or globalThis) avoids
 * duplicate IPC registration while keeping all logs unified in main.log.
 */

export interface LoggerLike {
  info: (...args: unknown[]) => void;
  warn: (...args: unknown[]) => void;
  error: (...args: unknown[]) => void;
  debug?: (...args: unknown[]) => void;
  log?: (...args: unknown[]) => void;
}

const g = globalThis as { __agySharedElectronLog?: LoggerLike };

function resolveSafeLog(): LoggerLike {
  if (g.__agySharedElectronLog) return g.__agySharedElectronLog;
  try {
    const cache = typeof require !== 'undefined' && require.cache ? require.cache : undefined;
    if (cache) {
      for (const [key, mod] of Object.entries(cache)) {
        if (/[\\/]electron-log[\\/]/i.test(key) && mod?.exports) {
          const candidate = (mod.exports as { default?: LoggerLike }).default || (mod.exports as LoggerLike);
          if (candidate && typeof candidate.info === 'function' && typeof candidate.error === 'function') {
            g.__agySharedElectronLog = candidate;
            return candidate;
          }
        }
      }
    }
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const loaded = require('electron-log');
    const resolved: LoggerLike = loaded?.default || loaded;
    if (resolved && typeof resolved.info === 'function') {
      g.__agySharedElectronLog = resolved;
      return resolved;
    }
  } catch {
    // Fallback cleanly to console (e.g. if electron-log cannot initialize in hot-reload/headless context)
  }
  return console;
}

const log: LoggerLike = resolveSafeLog();
export default log;
