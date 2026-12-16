import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { JSDOM } from 'jsdom';
import { buildSync } from 'esbuild';

describe('recovery window interactions', () => {
  it('switches to direct and retries without navigating externally', async () => {
    const code = buildSync({ entryPoints: ['src/customPreload.ts'], bundle: true, write: false, platform: 'browser', target: 'es2020', format: 'cjs', external: ['electron'], logLevel: 'silent' }).outputFiles[0].text;
    const dom = new JSDOM(`<body data-agy-recovery><form data-recovery-form hidden><input name="name"><select name="mode"><option value="socks5">SOCKS5</option><option value="relay">Relay</option></select><input name="endpoint"><label class="key" hidden><input name="secret"></label></form><p data-recovery-error></p><button data-recovery-direct>Direct</button></body>`, { url: 'https://local.test/' });
    const invoke = vi.fn().mockResolvedValue({ success: true });
    runInNewContext(code, { exports: {}, module: { exports: {} }, require: () => ({ ipcRenderer: { invoke, on: vi.fn(), send: vi.fn(), sendSync: vi.fn() }, webFrame: {} }), window: dom.window, document: dom.window.document });
    dom.window.dispatchEvent(new dom.window.Event('DOMContentLoaded'));
    (dom.window.document.querySelector('[data-recovery-direct]') as HTMLButtonElement).click();
    await new Promise(resolve => setTimeout(resolve, 0));
    const calls = invoke.mock.calls.filter(c => c[0] !== 'plus-customizations:read');
    expect(calls).toEqual([['network-route:activate', null], ['agy-recovery:retry']]);
    expect(dom.window.location.href).toBe('https://local.test/');
  });
});
