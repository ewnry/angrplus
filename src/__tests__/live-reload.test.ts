import { afterEach, describe, expect, it, vi } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const compiled = ts.transpileModule(fs.readFileSync(path.resolve('src/liveReload.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-live-reload-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('Source live-reload engine', () => {
  it('registers external customPreload.js and hot-reloads proxy.js preserving port and upstream endpoint', async () => {
    const homeDir = makeTempDir();
    const distDir = path.join(homeDir, 'repo-dist');
    fs.mkdirSync(distDir, { recursive: true });
    fs.writeFileSync(path.join(distDir, 'customPreload.js'), 'console.log("live-preload");\n', 'utf8');
    fs.writeFileSync(
      path.join(distDir, 'proxy.js'),
      `
      let port = 0;
      let upstream = '';
      let resolver = null;
      exports.startProxy = async (preferred) => { port = preferred || 50999; return port; };
      exports.stopProxy = async () => { port = 0; };
      exports.getProxyPort = () => port;
      exports.setLanguageServerPortResolver = (fn) => { resolver = fn; };
      exports.setUpstreamCloudCodeEndpoint = (url) => { upstream = url; };
      exports.getUpstreamCloudCodeEndpoint = () => upstream;
      exports.__meta = () => ({ port, upstream, lsPort: resolver ? resolver() : 0 });
      `,
      'utf8',
    );

    const cfgDir = path.join(homeDir, '.gemini', 'antigravity');
    fs.mkdirSync(cfgDir, { recursive: true });
    fs.writeFileSync(
      path.join(cfgDir, 'live-reload.json'),
      JSON.stringify({ enabled: true, distDir, autoReloadWindows: true }),
      'utf8',
    );

    let preloads: string[] = [];
    const ipcSyncHandlers = new Map<string, (event: { returnValue: unknown }) => void>();
    const ipcHandlers = new Map<string, (...args: unknown[]) => unknown>();
    const appEvents = new Map<string, () => void>();
    const reloadIgnoringCache = vi.fn();
    const reloadHubView = vi.fn();
    const reloadWebview = vi.fn();

    const bundledProxy = {
      startProxy: vi.fn().mockResolvedValue(51234),
      stopProxy: vi.fn().mockResolvedValue(undefined),
      getProxyPort: vi.fn(() => 51234),
      getUpstreamCloudCodeEndpoint: vi.fn(() => 'https://cloudcode-pa.googleapis.com'),
      setUpstreamCloudCodeEndpoint: vi.fn(),
      setLanguageServerPortResolver: vi.fn(),
    };

    const exports: Record<string, any> = {};
    const localRequire = (id: string) => {
      if (id === 'node:fs') return fs;
      if (id === 'node:path') return path;
      if (id === './proxy') return bundledProxy;
      if (id === 'electron') {
        return {
          app: {
            getPath: () => homeDir,
            whenReady: () => Promise.resolve(),
            on: (name: string, fn: () => void) => appEvents.set(name, fn),
          },
          session: {
            defaultSession: {
              getPreloads: () => preloads,
              setPreloads: (next: string[]) => {
                preloads = next;
              },
            },
          },
          ipcMain: {
            on: (name: string, fn: (event: { returnValue: unknown }) => void) => ipcSyncHandlers.set(name, fn),
            handle: (name: string, fn: (...args: unknown[]) => unknown) => ipcHandlers.set(name, fn),
          },
          BrowserWindow: {
            getAllWindows: () => [{ isDestroyed: () => false, webContents: { reloadIgnoringCache } }],
          },
          BaseWindow: {
            getAllWindows: () => [{
              isDestroyed: () => false,
              contentView: { children: [{ webContents: { isDestroyed: () => false, getURL: () => 'https://127.0.0.1:50000/', reloadIgnoringCache: reloadHubView } }] },
            }],
          },
          webContents: {
            getAllWebContents: () => [
              { isDestroyed: () => false, getType: () => 'webview', getURL: () => 'https://example.com/', reloadIgnoringCache: reloadWebview },
            ],
          },
        };
      }
      return require(id);
    };
    (localRequire as any).cache = require.cache;

    runInNewContext(compiled, {
      exports,
      require: localRequire,
      console,
      setTimeout,
      clearTimeout,
    });

    exports.installLiveReload(() => 54321);
    await Promise.resolve();

    expect(preloads).toEqual([path.join(distDir, 'customPreload.js')]);
    const syncEvent = { returnValue: false };
    ipcSyncHandlers.get('agy-live-reload:has-external-preload')!(syncEvent);
    expect(syncEvent.returnValue).toBe(true);

    const reloaded = await exports.hotReloadProxyFromDist(distDir);
    expect(reloaded).toBe(true);
    expect(bundledProxy.stopProxy).toHaveBeenCalledOnce();
    const active = exports.getActiveProxy();
    expect(active.__meta()).toEqual({
      port: 51234,
      upstream: 'https://cloudcode-pa.googleapis.com',
      lsPort: 54321,
    });

    const manual = await (ipcHandlers.get('live-reload:reload-now')!() as Promise<any>);
    expect(manual.success).toBe(true);
    expect(manual.proxyReloadCount).toBe(2);
    expect(manual.uiReloadCount).toBe(1);
    expect(reloadIgnoringCache).toHaveBeenCalledOnce();
    expect(reloadHubView).toHaveBeenCalledOnce();
    expect(reloadWebview).not.toHaveBeenCalled();

    appEvents.get('will-quit')?.();
  });

  it('keeps active proxy running if reloading proxy.js throws, and verifies proxy timeout/retry hardening', async () => {
    const homeDir = makeTempDir();
    const distDir = path.join(homeDir, 'broken-dist');
    fs.mkdirSync(distDir, { recursive: true });
    fs.writeFileSync(path.join(distDir, 'proxy.js'), 'throw new Error("simulated __ELECTRON_LOG__ crash");\n', 'utf8');

    const bundledProxy = {
      startProxy: vi.fn().mockResolvedValue(50999),
      stopProxy: vi.fn().mockResolvedValue(undefined),
      getProxyPort: vi.fn(() => 50999),
      getUpstreamCloudCodeEndpoint: vi.fn(() => 'https://cloudcode-pa.googleapis.com'),
    };
    const exports: Record<string, any> = {};
    const localRequire = (id: string) => {
      if (id === 'node:fs') return fs;
      if (id === 'node:path') return path;
      if (id === './proxy') return bundledProxy;
      if (id === 'electron') {
        return {
          app: { getPath: () => homeDir, whenReady: () => Promise.resolve(), on: () => {} },
          session: { defaultSession: {} },
          ipcMain: { on: () => {}, handle: () => {} },
          BrowserWindow: { getAllWindows: () => [] },
        };
      }
      return require(id);
    };
    (localRequire as any).cache = require.cache;
    runInNewContext(compiled, { exports, require: localRequire, console, setTimeout, clearTimeout });

    await expect(exports.hotReloadProxyFromDist(distDir)).rejects.toThrow(/simulated __ELECTRON_LOG__ crash/);
    // Active proxy must NEVER have been stopped before the new module loaded!
    expect(bundledProxy.stopProxy).not.toHaveBeenCalled();

    const proxySrc = fs.readFileSync(path.resolve('src/proxy.ts'), 'utf8');
    expect(proxySrc).toContain("import log from './safeLog';");
    expect(proxySrc).toContain('const streamTimeoutMs = isGeneration ? 600_000 : 90_000;');
    expect(proxySrc).toContain('SOCKET_RETRY_DELAYS_MS = [250, 650, 1400]');
    expect(proxySrc).toContain('HTTP_5XX_RETRY_DELAYS_MS = [350, 900]');
  });
});
