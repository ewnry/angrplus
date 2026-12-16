import * as fs from 'node:fs';
import * as path from 'node:path';
import { app, BrowserWindow, ipcMain, session } from 'electron';

export interface LiveReloadConfig {
  enabled: boolean;
  distDir: string;
  sourceDir?: string;
  autoReloadWindows?: boolean;
  updatedAt?: number;
}

export interface LiveReloadStatus {
  enabled: boolean;
  distDir: string;
  active: boolean;
  preloadRegistered: boolean;
  lastReloadAt: number | null;
  proxyReloadCount: number;
  uiReloadCount: number;
  lastError: string | null;
}

interface ProxyModuleLike {
  startProxy(preferredPortOverride?: number): Promise<number>;
  stopProxy(): Promise<void>;
  getProxyPort(): number;
  setLanguageServerPortResolver?(resolver: () => number): void;
  setUpstreamCloudCodeEndpoint?(url: string): void;
  getUpstreamCloudCodeEndpoint?(): string;
}

const DEBOUNCE_MS = 250;

let installed = false;
let lsPortResolver: (() => number) | null = null;
let activeProxy: ProxyModuleLike | null = null;
let configWatcher: fs.FSWatcher | null = null;
let distWatcher: fs.FSWatcher | null = null;
let watchedDistDir = '';
let registeredPreloadPath: string | null = null;
let pendingChangedFiles = new Set<string>();
let reloadTimer: NodeJS.Timeout | null = null;
let reloading = false;
let rerunNeeded = false;

let lastReloadAt: number | null = null;
let proxyReloadCount = 0;
let uiReloadCount = 0;
let lastError: string | null = null;

export function getLiveReloadConfigPath(): string {
  return path.join(app.getPath('home'), '.gemini', 'antigravity', 'live-reload.json');
}

export function readLiveReloadConfig(): LiveReloadConfig | null {
  try {
    const file = getLiveReloadConfigPath();
    if (!fs.existsSync(file)) return null;
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || typeof parsed.distDir !== 'string' || !parsed.distDir.trim()) {
      return null;
    }
    return {
      enabled: parsed.enabled === true,
      distDir: path.resolve(parsed.distDir.trim()),
      sourceDir: typeof parsed.sourceDir === 'string' ? path.resolve(parsed.sourceDir) : undefined,
      autoReloadWindows: parsed.autoReloadWindows !== false,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : undefined,
    };
  } catch {
    return null;
  }
}

export function getActiveProxy(): ProxyModuleLike {
  if (activeProxy) return activeProxy;
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require('./proxy') as ProxyModuleLike;
}

export function isLivePreloadRegistered(): boolean {
  return registeredPreloadPath !== null;
}

export function getLiveReloadStatus(): LiveReloadStatus {
  const cfg = readLiveReloadConfig();
  return {
    enabled: cfg?.enabled === true,
    distDir: cfg?.distDir || '',
    active: Boolean(distWatcher),
    preloadRegistered: registeredPreloadPath !== null,
    lastReloadAt,
    proxyReloadCount,
    uiReloadCount,
    lastError,
  };
}

interface SessionWithPreloads {
  getPreloads?: () => string[];
  setPreloads?: (preloads: string[]) => void;
}

function getDefaultSession(): SessionWithPreloads | null {
  try {
    return (session?.defaultSession as unknown as SessionWithPreloads) || null;
  } catch {
    return null;
  }
}

function syncSessionPreload(distDir: string | null): boolean {
  const ses = getDefaultSession();
  if (!ses || typeof ses.getPreloads !== 'function' || typeof ses.setPreloads !== 'function') {
    registeredPreloadPath = null;
    return false;
  }
  const existing = (ses.getPreloads() || []).filter((p: string) => p !== registeredPreloadPath);
  if (!distDir) {
    if (registeredPreloadPath) {
      ses.setPreloads(existing);
      registeredPreloadPath = null;
    }
    return false;
  }
  const candidate = path.join(distDir, 'customPreload.js');
  if (!fs.existsSync(candidate)) {
    if (registeredPreloadPath) {
      ses.setPreloads(existing);
      registeredPreloadPath = null;
    }
    return false;
  }
  ses.setPreloads([...existing, candidate]);
  registeredPreloadPath = candidate;
  return true;
}

function evictModuleTree(distDir: string): void {
  const normalizedDist = path.resolve(distDir).toLowerCase() + path.sep;
  for (const key of Object.keys(require.cache || {})) {
    const lower = path.resolve(key).toLowerCase();
    if (lower.startsWith(normalizedDist)) {
      delete require.cache[key];
    }
  }
}

function seedSharedElectronLog(distDir: string): void {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const hostLog = require('electron-log');
    const distLogId = require.resolve('electron-log', { paths: [distDir] });
    if (distLogId && require.cache && !require.cache[distLogId]) {
      require.cache[distLogId] = {
        id: distLogId,
        filename: distLogId,
        loaded: true,
        exports: hostLog,
      } as NodeJS.Module;
    }
  } catch {
    /* ignore in test/headless environments without electron-log */
  }
}

export async function hotReloadProxyFromDist(distDir: string): Promise<boolean> {
  const proxyEntry = path.join(distDir, 'proxy.js');
  if (!fs.existsSync(proxyEntry)) return false;

  const current = getActiveProxy();
  const previousPort = typeof current.getProxyPort === 'function' ? current.getProxyPort() : 0;
  const previousUpstream =
    typeof current.getUpstreamCloudCodeEndpoint === 'function' ? current.getUpstreamCloudCodeEndpoint() : undefined;

  // Load and validate the next proxy BEFORE stopping the active server so any load error never kills the running proxy
  evictModuleTree(distDir);
  seedSharedElectronLog(distDir);
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const nextProxy = require(proxyEntry) as ProxyModuleLike;
  if (typeof nextProxy?.startProxy !== 'function') {
    throw new Error('Reloaded proxy module is missing startProxy()');
  }

  if (typeof current.stopProxy === 'function') {
    await current.stopProxy();
  }

  try {
    if (lsPortResolver && typeof nextProxy.setLanguageServerPortResolver === 'function') {
      nextProxy.setLanguageServerPortResolver(lsPortResolver);
    }
    if (previousUpstream && typeof nextProxy.setUpstreamCloudCodeEndpoint === 'function') {
      nextProxy.setUpstreamCloudCodeEndpoint(previousUpstream);
    }

    await nextProxy.startProxy(previousPort > 0 ? previousPort : undefined);
    activeProxy = nextProxy;
    proxyReloadCount++;
    lastReloadAt = Date.now();
    return true;
  } catch (err) {
    // Roll back to previous proxy so port 50999 is never left dead
    if (typeof current.startProxy === 'function') {
      try {
        await current.startProxy(previousPort > 0 ? previousPort : undefined);
      } catch {
        /* ignore rollback failure */
      }
    }
    throw err;
  }
}

function collectUiWebContents(): Array<{
  isDestroyed?: () => boolean;
  reloadIgnoringCache?: () => void;
  reload?: () => void;
  getURL?: () => string;
  getType?: () => string;
  session?: SessionWithPreloads;
}> {
  const seen = new Set<any>();
  const add = (wc: any) => {
    if (!wc || seen.has(wc) || wc.isDestroyed?.()) return;
    if (wc.getType?.() === 'webview') return;
    const url = typeof wc.getURL === 'function' ? String(wc.getURL() || '') : '';
    if (url && !/^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\//i.test(url)) return;
    seen.add(wc);
  };
  try {
    for (const win of BrowserWindow?.getAllWindows?.() || []) {
      if (!win || win.isDestroyed?.()) continue;
      add((win as any).webContents);
    }
  } catch { /* ignore */ }
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const electronMod = require('electron') as Record<string, any>;
    for (const win of electronMod?.BaseWindow?.getAllWindows?.() || []) {
      if (!win || win.isDestroyed?.()) continue;
      add(win.webContents);
      for (const child of win.contentView?.children || []) {
        add(child?.webContents);
      }
    }
    for (const wc of electronMod?.webContents?.getAllWebContents?.() || []) {
      add(wc);
    }
  } catch { /* ignore */ }
  return Array.from(seen);
}

function reloadOpenWindows(): number {
  let count = 0;
  try {
    for (const wc of collectUiWebContents()) {
      if (typeof wc?.reloadIgnoringCache === 'function') {
        wc.reloadIgnoringCache();
        count++;
      } else if (typeof wc?.reload === 'function') {
        wc.reload();
        count++;
      }
    }
  } catch {
    /* ignore */
  }
  return count;
}

async function applyLiveChanges(changedFiles: Set<string>, forceAll = false): Promise<void> {
  if (reloading) {
    rerunNeeded = true;
    for (const f of changedFiles) pendingChangedFiles.add(f);
    return;
  }
  reloading = true;
  try {
    const cfg = readLiveReloadConfig();
    if (!cfg || !cfg.enabled || !fs.existsSync(cfg.distDir)) return;

    const files = [...changedFiles].map((f) => f.replace(/\\/g, '/').toLowerCase());
    const preloadChanged = forceAll || files.some((f) => f === 'custompreload.js' || f.startsWith('ui/'));
    const backendChanged =
      forceAll ||
      files.some(
        (f) =>
          f.endsWith('.js') &&
          f !== 'custompreload.js' &&
          !f.startsWith('ui/') &&
          !f.startsWith('__tests__/'),
      );

    lastError = null;
    if (backendChanged) {
      try {
        await hotReloadProxyFromDist(cfg.distDir);
        console.log(`[Antigravity+ LiveReload] Hot-reloaded proxy from ${cfg.distDir}`);
      } catch (backendErr) {
        lastError = backendErr instanceof Error ? backendErr.message : String(backendErr);
        console.error('[Antigravity+ LiveReload] Failed to hot-reload proxy:', backendErr);
      }
    }
    if (preloadChanged) {
      try {
        const ok = syncSessionPreload(cfg.distDir);
        if (ok && cfg.autoReloadWindows !== false) {
          const reloadedCount = reloadOpenWindows();
          uiReloadCount++;
          lastReloadAt = Date.now();
          console.log(`[Antigravity+ LiveReload] Reloaded UI preload (${reloadedCount} window(s)) from ${cfg.distDir}`);
        }
      } catch (preloadErr) {
        lastError = preloadErr instanceof Error ? preloadErr.message : String(preloadErr);
        console.error('[Antigravity+ LiveReload] Failed to reload UI preload:', preloadErr);
      }
    }
  } catch (err) {
    lastError = err instanceof Error ? err.message : String(err);
    console.error('[Antigravity+ LiveReload] Failed to apply live changes:', err);
  } finally {
    reloading = false;
    if (rerunNeeded) {
      rerunNeeded = false;
      const next = new Set(pendingChangedFiles);
      pendingChangedFiles.clear();
      void applyLiveChanges(next);
    }
  }
}

function scheduleReload(filename: string): void {
  pendingChangedFiles.add(filename);
  if (reloadTimer) clearTimeout(reloadTimer);
  reloadTimer = setTimeout(() => {
    reloadTimer = null;
    const batch = new Set(pendingChangedFiles);
    pendingChangedFiles.clear();
    void applyLiveChanges(batch);
  }, DEBOUNCE_MS);
}

function stopDistWatcher(): void {
  if (distWatcher) {
    try {
      distWatcher.close();
    } catch {
      /* ignore */
    }
    distWatcher = null;
  }
  watchedDistDir = '';
}

function syncLiveWatcher(): void {
  const cfg = readLiveReloadConfig();
  if (!cfg || !cfg.enabled || !fs.existsSync(cfg.distDir)) {
    stopDistWatcher();
    syncSessionPreload(null);
    return;
  }
  syncSessionPreload(cfg.distDir);
  if (distWatcher && watchedDistDir === cfg.distDir) return;
  stopDistWatcher();
  try {
    distWatcher = fs.watch(cfg.distDir, { recursive: true }, (_eventType, filename) => {
      if (!filename) return;
      const name = String(filename).replace(/\\/g, '/');
      if (!name.endsWith('.js')) return;
      scheduleReload(name);
    });
    watchedDistDir = cfg.distDir;
    console.log(`[Antigravity+ LiveReload] Watching source dist: ${cfg.distDir}`);
  } catch (err) {
    lastError = err instanceof Error ? err.message : String(err);
    console.error('[Antigravity+ LiveReload] Could not watch distDir:', err);
  }
}

export function installLiveReload(getLanguageServerPort: () => number): void {
  if (installed) return;
  installed = true;
  lsPortResolver = getLanguageServerPort;

  // Always register synchronous preload check so renderer never blocks on sendSync.
  try {
    ipcMain?.on?.('agy-live-reload:has-external-preload', (event) => {
      (event as unknown as { returnValue: boolean }).returnValue = isLivePreloadRegistered();
    });
    ipcMain?.handle?.('live-reload:status', () => ({ success: true, ...getLiveReloadStatus() }));
    ipcMain?.handle?.('live-reload:reload-now', async () => {
      await applyLiveChanges(new Set(['proxy.js', 'customPreload.js']), true);
      return { success: !lastError, ...getLiveReloadStatus() };
    });
  } catch {
    /* ignore in minimal test mocks */
  }

  void app?.whenReady?.().then(() => {
    syncLiveWatcher();
    try {
      const cfgDir = path.dirname(getLiveReloadConfigPath());
      if (fs.existsSync(cfgDir)) {
        configWatcher = fs.watch(cfgDir, (_eventType, filename) => {
          if (filename && String(filename).toLowerCase() === 'live-reload.json') {
            syncLiveWatcher();
          }
        });
      }
    } catch {
      /* ignore */
    }
  });

  app?.on?.('will-quit', () => {
    stopDistWatcher();
    if (configWatcher) {
      try {
        configWatcher.close();
      } catch {
        /* ignore */
      }
      configWatcher = null;
    }
  });
}
