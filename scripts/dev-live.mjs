#!/usr/bin/env node
// Watch src/, rebuild dist/ on change, and link running Antigravity+ via ~/.gemini/antigravity/live-reload.json.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PROJECT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = path.join(PROJECT, 'src');
const DIST_DIR = path.join(PROJECT, 'dist');
const CONFIG_PATH = path.join(os.homedir(), '.gemini', 'antigravity', 'live-reload.json');

const args = new Set(process.argv.slice(2));
const persistOnExit = args.has('--persist');
const disableOnly = args.has('--off');
const noWindowReload = args.has('--no-window-reload');

function writeConfig(enabled) {
  fs.mkdirSync(path.dirname(CONFIG_PATH), { recursive: true });
  const payload = {
    enabled,
    distDir: DIST_DIR,
    sourceDir: SRC_DIR,
    autoReloadWindows: !noWindowReload,
    updatedAt: Date.now(),
  };
  const tmp = `${CONFIG_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, CONFIG_PATH);
}

if (disableOnly) {
  writeConfig(false);
  console.log(`[live] Disabled live reload (${CONFIG_PATH})`);
  process.exit(0);
}

let building = false;
let queued = false;
let debounceTimer = null;

function runBuild(reason) {
  if (building) {
    queued = true;
    return;
  }
  building = true;
  const started = Date.now();
  console.log(`[live] Building (${reason})...`);
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const child = spawn(npmCmd, ['run', 'build'], {
    cwd: PROJECT,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  child.on('exit', (code) => {
    building = false;
    const elapsed = ((Date.now() - started) / 1000).toFixed(2);
    if (code === 0) {
      writeConfig(true);
      console.log(`[live] Rebuilt in ${elapsed}s — running Antigravity+ will hot-reload automatically.`);
    } else {
      console.error(`[live] Build failed (exit ${code}) after ${elapsed}s.`);
    }
    if (queued) {
      queued = false;
      runBuild('queued change');
    }
  });
}

writeConfig(true);
console.log(`[live] Enabled live reload: ${CONFIG_PATH}`);
console.log(`[live] Watching ${SRC_DIR} -> ${DIST_DIR}`);
console.log('[live] Press Ctrl+C to stop (pass --persist to keep live-reload enabled after exit).');

runBuild('initial');

const watcher = fs.watch(SRC_DIR, { recursive: true }, (_eventType, filename) => {
  if (!filename) return;
  const normalized = String(filename).replace(/\\/g, '/');
  if (!normalized.endsWith('.ts') || normalized.startsWith('__tests__/')) return;
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    runBuild(normalized);
  }, 250);
});

function shutdown() {
  watcher.close();
  if (!persistOnExit) {
    try {
      writeConfig(false);
      console.log('\n[live] Disabled live reload.');
    } catch {
      /* ignore */
    }
  } else {
    console.log('\n[live] Stopped watcher (live-reload kept enabled via --persist).');
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
