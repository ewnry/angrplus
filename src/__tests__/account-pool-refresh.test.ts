import { afterEach, describe, expect, it, vi } from 'vitest';
import { EventEmitter } from 'node:events';
import * as https from 'node:https';

const disk = vi.hoisted(() => ({ current: '', temporary: '' }));
vi.mock('electron', () => ({ app: { getPath: () => 'C:/fixture' } }));
vi.mock('electron-log', () => ({ default: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock('node:fs', () => ({
  existsSync: () => true,
  readFileSync: () => disk.current,
  writeFileSync: (_path: string, content: string) => { disk.temporary = content; },
  renameSync: () => { disk.current = disk.temporary; },
}));
vi.mock('node:https', () => ({ request: vi.fn() }));
vi.mock('../networkRoute', async () => { const client = await import('node:https'); return { requestGoogle: (...args: any[]) => (client.request as any)(...args) }; });
import { loadPoolConfig, savePoolConfig, refreshPooledAccount, fetchAccountQuota, type PooledAccount } from '../accountPool';

afterEach(() => vi.clearAllMocks());
describe('pool OAuth concurrency', () => {
  it('shares one refresh and preserves quota/cooldown changes made while waiting', async () => {
    const account: PooledAccount = { id: 'a', email: 'fixture@example.invalid', refreshToken: 'fixture-refresh', clientId: 'fixture', cooldownUntil: 0 };
    disk.current = JSON.stringify({ accounts: [account] });
    let respond: (response: EventEmitter) => void;
    const request = Object.assign(new EventEmitter(), { write: vi.fn(), end: vi.fn(), setTimeout: vi.fn(), destroy: vi.fn() });
    vi.mocked(https.request).mockImplementation(((_url, _options, callback) => { respond = callback; return request; }) as any);
    const first = refreshPooledAccount(account);
    const second = refreshPooledAccount(account);
    expect(first).toBe(second);
    expect(https.request).toHaveBeenCalledTimes(1);
    const config = loadPoolConfig();
    config.accounts[0].cooldownUntil = 123456;
    config.accounts[0].modelCooldowns = { claude: 987654 };
    savePoolConfig(config);
    const response = Object.assign(new EventEmitter(), { statusCode: 200 });
    respond!(response);
    response.emit('data', JSON.stringify({ access_token: 'fixture-access', expires_in: 3600 })); response.emit('end');
    const refreshed = await first;
    expect(refreshed.cooldownUntil).toBe(123456);
    expect(loadPoolConfig().accounts[0]).toMatchObject({ accessToken: 'fixture-access', modelCooldowns: { claude: 987654 } });
  });

  it('falls back to fetchAvailableModels and classifies 5h vs weekly windows when retrieveUserQuotaSummary returns 403', async () => {
    const account: PooledAccount = {
      id: 'b',
      email: 'trial@example.invalid',
      refreshToken: 'fixture-refresh',
      accessToken: 'fixture-access',
      expiresAt: Date.now() + 3600_000,
      clientId: 'fixture',
      cooldownUntil: 0,
    };
    disk.current = JSON.stringify({ accounts: [account] });
    const reset5h = new Date(Date.now() + 4 * 3600 * 1000).toISOString();
    const reset7d = new Date(Date.now() + 6 * 24 * 3600 * 1000).toISOString();
    vi.mocked(https.request).mockImplementation(((url: URL, _options: any, callback: any) => {
      const req = Object.assign(new EventEmitter(), { write: vi.fn(), end: vi.fn(), setTimeout: vi.fn(), destroy: vi.fn() });
      queueMicrotask(() => {
        if (String(url).includes('retrieveUserQuotaSummary')) {
          const res = Object.assign(new EventEmitter(), { statusCode: 403 });
          callback(res);
          res.emit('data', JSON.stringify({ error: { code: 403, status: 'PERMISSION_DENIED' } }));
          res.emit('end');
        } else {
          const res = Object.assign(new EventEmitter(), { statusCode: 200 });
          callback(res);
          res.emit('data', JSON.stringify({
            models: {
              'gemini-3.5-flash-lite': { displayName: 'Gemini 3.5 Flash Lite', quotaInfo: { remainingFraction: 0.9, resetTime: reset5h } },
              'gemini-4-hydrogen-sonar': { displayName: 'Gemini 4 Hydrogen', quotaInfo: { remainingFraction: 0.6, resetTime: reset7d } },
            },
          }));
          res.emit('end');
        }
      });
      return req;
    }) as any);

    const quota = await fetchAccountQuota(account);
    expect(quota?.remainingFraction).toBeCloseTo(0.6, 4);
    const geminiGroup = quota?.groups?.find((g) => g.displayName === 'Gemini');
    expect(geminiGroup?.buckets.find((b) => b.id === 'gemini-3.5-flash-lite')?.window).toBe('5h');
    expect(geminiGroup?.buckets.find((b) => b.id === 'gemini-4-hydrogen-sonar')?.window).toBe('weekly');
  });
});
