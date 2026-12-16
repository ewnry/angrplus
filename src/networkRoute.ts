import * as fs from 'node:fs';
import * as path from 'node:path';
import * as http from 'node:http';
import * as https from 'node:https';
import { app } from 'electron';
import { decryptString, encryptString } from './cryptoStore';
import { randomUUID } from 'node:crypto';
const { SocksProxyAgent } = require('socks-proxy-agent');
const { HttpsProxyAgent } = require('https-proxy-agent');

export type NetworkMode = 'direct' | 'socks4' | 'socks5' | 'http' | 'relay';
export interface NetworkSettings { mode: NetworkMode; endpoint: string; secret: string }
interface NetworkProfile extends NetworkSettings { id:string; name:string }
interface ProfileStore { activeId:string | null; profiles:NetworkProfile[] }
const HOSTS: Record<string,string> = {
  'daily-cloudcode-pa.googleapis.com': 'cloudcode',
  'cloudcode-pa.googleapis.com': 'cloudcode',
  'oauth2.googleapis.com': 'oauth',
  'www.googleapis.com': 'googleapis',
  'generativelanguage.googleapis.com': 'generative',
};

function filePath(): string {
  return path.join(app.getPath('home'), '.gemini', 'antigravity', 'network-route.json');
}
function loadStore(): ProfileStore {
  const file = filePath();
  if (!fs.existsSync(file)) return { activeId:null, profiles:[] };
  const data = JSON.parse(fs.readFileSync(file,'utf8'));
  const decrypt = (value: string) => value ? decryptString(value) : '';
  const entries = Array.isArray(data.profiles) ? data.profiles : data.mode && data.mode !== 'direct' ? [{id:'legacy',name:'Saved connection',...data}] : [];
  const profiles = entries.map((entry: any) => ({id:entry.id,name:entry.name,mode:entry.mode,endpoint:decrypt(entry.endpoint || ''),secret:decrypt(entry.secret || '')}));
  if (profiles.some((entry: NetworkProfile) => entry.endpoint.startsWith('DECRYPTION_FAILED') || entry.secret.startsWith('DECRYPTION_FAILED'))) throw new Error('Network credentials could not be decrypted');
  const activeId = Array.isArray(data.profiles) ? data.activeId || null : profiles[0]?.id || null;
  if (activeId && !profiles.some((entry: NetworkProfile) => entry.id === activeId)) throw new Error('Active network connection is missing');
  return {activeId,profiles};
}
function writeStore(store: ProfileStore): void {
  const file=filePath(); fs.mkdirSync(path.dirname(file),{recursive:true});
  const tmp=`${file}.${process.pid}.tmp`;
  const profiles=store.profiles.map(entry=>({...entry,endpoint:encryptString(entry.endpoint),secret:encryptString(entry.secret)}));
  fs.writeFileSync(tmp,JSON.stringify({version:2,activeId:store.activeId,profiles},null,2),{mode:0o600});
  fs.renameSync(tmp,file);
}
export function readSettings(): NetworkSettings {
  const store=loadStore();
  return store.profiles.find(entry=>entry.id===store.activeId) || {mode:'direct',endpoint:'',secret:''};
}
export function publicSettings(): {mode:NetworkMode;endpoint:string;hasSecret:boolean} {
  const settings = readSettings();
  let endpoint = settings.endpoint;
  if (endpoint) { const parsed = new URL(endpoint); parsed.username=''; parsed.password=''; endpoint=parsed.toString().replace(/\/$/,''); }
  return {mode:settings.mode,endpoint,hasSecret:!!settings.secret};
}
function validateSettings(input: NetworkSettings, previous?: NetworkSettings): NetworkSettings {
  if (!['direct','socks4','socks5','http','relay'].includes(input.mode)) throw new Error('Invalid network mode');
  let endpoint = input.endpoint.trim();
  let secret = input.secret || '';
  if (input.mode !== 'direct') {
    const url = new URL(endpoint);
    const allowed: Record<Exclude<NetworkMode,'direct'>,string[]> = { socks4:['socks4:','socks4a:'], socks5:['socks5:','socks5h:'], http:['http:','https:'], relay:['https:'] };
    if (!allowed[input.mode].includes(url.protocol) || !url.hostname || url.hash || url.search) throw new Error('Invalid server address for this mode');
    if (input.mode === 'relay' && (url.username || url.password)) throw new Error('Relay credentials must be entered in the key field');
    if (!url.username && !url.password && previous?.mode === input.mode && previous.endpoint) {
      const old = new URL(previous.endpoint);
      if (old.protocol === url.protocol && old.hostname === url.hostname && old.port === url.port && old.pathname === url.pathname) { url.username=old.username; url.password=old.password; }
    }
    endpoint = url.toString().replace(/\/$/,'');
    if (!secret && previous?.mode === input.mode && previous.endpoint === endpoint) secret=previous.secret;
    if (input.mode === 'relay' && !secret) throw new Error('Enter the relay key');
  } else { endpoint=''; secret=''; }
  return {mode:input.mode,endpoint,secret};
}
export function saveSettings(input: NetworkSettings): void {
  const store=loadStore();
  if (input.mode === 'direct') { store.activeId=null; writeStore(store); return; }
  const previous=store.profiles.find(entry=>entry.id===store.activeId);
  const settings=validateSettings(input,previous);
  if (previous) Object.assign(previous,settings);
  else { const profile={...settings,id:randomUUID(),name:'Saved connection'};store.profiles.push(profile);store.activeId=profile.id; }
  writeStore(store);
}
export function listProfiles(): {activeId:string|null; profiles:Array<{id:string;name:string;mode:NetworkMode;endpoint:string;hasSecret:boolean}>} {
  const store=loadStore();
  return {activeId:store.activeId,profiles:store.profiles.map(entry=>{
    const parsed=new URL(entry.endpoint); parsed.username='';parsed.password='';
    return {id:entry.id,name:entry.name,mode:entry.mode,endpoint:parsed.toString().replace(/\/$/,''),hasSecret:!!entry.secret};
  })};
}
export function upsertProfile(input: NetworkSettings & {id?:string;name:string}): string {
  const store=loadStore(), previous=input.id ? store.profiles.find(entry=>entry.id===input.id) : undefined;
  if (input.id && !previous) throw new Error('Connection no longer exists');
  if (input.mode === 'direct') throw new Error('Direct connection does not need a profile');
  const name=typeof input.name==='string' ? input.name.trim().slice(0,80) : '';
  if (!name) throw new Error('Enter a connection name');
  const value=validateSettings(input,previous);
  const id = previous?.id || randomUUID();
  if (previous) Object.assign(previous,value,{name});
  else store.profiles.push({...value,id,name});
  writeStore(store);
  return id;
}
export function activateProfile(id:string|null): void {
  const store=loadStore(); if (id && !store.profiles.some(entry=>entry.id===id)) throw new Error('Connection no longer exists');
  store.activeId=id || null; writeStore(store);
}
export function deleteProfile(id:string): void {
  const store=loadStore(); if (!store.profiles.some(entry=>entry.id===id)) throw new Error('Connection no longer exists');
  store.profiles=store.profiles.filter(entry=>entry.id!==id); if (store.activeId===id) store.activeId=null; writeStore(store);
}
let systemProxyCache: { at: number; value: string | null } | null = null;
let electronProxyCache: { at: number; value: string | null } | null = null;
let electronProxyInflight: Promise<string | null> | null = null;
const agentCache = new Map<string, any>();

function normalizeProxyUrl(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol === 'socks:') { u.protocol = 'socks5:'; }
    if (!['http:', 'https:', 'socks4:', 'socks4a:', 'socks5:', 'socks5h:'].includes(u.protocol)) return null;
    if ((u.hostname === '127.0.0.1' || u.hostname === 'localhost') && u.port === '50999') return null;
    return u.toString().replace(/\/$/, '');
  } catch {
    return null;
  }
}

export function parseChromiumProxyString(pacResult: string): string | null {
  for (const part of String(pacResult || '').split(';')) {
    const trimmed = part.trim();
    if (!trimmed || /^DIRECT$/i.test(trimmed)) return null;
    const m = /^(PROXY|HTTPS|SOCKS5|SOCKS4|SOCKS)\s+([^\s;]+)$/i.exec(trimmed);
    if (!m) continue;
    const kind = m[1].toUpperCase();
    const hostPort = m[2];
    const scheme = kind === 'HTTPS' ? 'https' : kind === 'SOCKS4' ? 'socks4' : (kind === 'SOCKS5' || kind === 'SOCKS') ? 'socks5' : 'http';
    const normalized = normalizeProxyUrl(/^[a-z]+:\/\//i.test(hostPort) ? hostPort : `${scheme}://${hostPort}`);
    if (normalized) return normalized;
  }
  return null;
}

export function warmSystemProxy(targetUrl = 'https://daily-cloudcode-pa.googleapis.com'): Promise<string | null> {
  const now = Date.now();
  if (electronProxyCache && now - electronProxyCache.at < 15000) return Promise.resolve(electronProxyCache.value);
  if (electronProxyInflight) return electronProxyInflight;
  let resolveProxyFn: ((url: string) => Promise<string>) | undefined;
  try {
    const electron = require('electron');
    if (typeof electron?.session?.defaultSession?.resolveProxy === 'function') {
      resolveProxyFn = (url: string) => electron.session.defaultSession.resolveProxy(url);
    }
  } catch {
    /* electron session unavailable in unit tests */
  }
  if (!resolveProxyFn) return Promise.resolve(null);
  electronProxyInflight = Promise.race([
    resolveProxyFn(targetUrl).then((res) => parseChromiumProxyString(res)).catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
  ]).then((value) => {
    electronProxyCache = { at: Date.now(), value };
    return value;
  }).finally(() => {
    electronProxyInflight = null;
  });
  return electronProxyInflight;
}

function getCachedProxyAgent(endpoint: string): any {
  let agent = agentCache.get(endpoint);
  if (agent) return agent;
  agent = /^socks/i.test(endpoint) ? new SocksProxyAgent(endpoint) : new HttpsProxyAgent(endpoint);
  if (agentCache.size >= 16) agentCache.delete(agentCache.keys().next().value!);
  agentCache.set(endpoint, agent);
  return agent;
}

/** Mirrors the official app: honour the OS / Electron / environment proxy when no explicit profile is active. */
export function systemProxyUrl(): string | null {
  const now = Date.now();
  const env = process.env;
  const fromEnv = env.HTTPS_PROXY || env.https_proxy || env.ALL_PROXY || env.all_proxy || env.HTTP_PROXY || env.http_proxy;
  if (fromEnv) return normalizeProxyUrl(fromEnv);
  if (electronProxyCache && now - electronProxyCache.at < 30000) return electronProxyCache.value;
  void warmSystemProxy();
  if (systemProxyCache && now - systemProxyCache.at < 30000) return systemProxyCache.value;
  let value: string | null = null;
  if (process.platform === 'win32') {
    try {
      const out: string = require('node:child_process').execFileSync('reg', ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings'], { encoding: 'utf8', timeout: 2000, windowsHide: true });
      const enabled = /ProxyEnable\s+REG_DWORD\s+0x1\b/i.test(out);
      const server = /ProxyServer\s+REG_SZ\s+(.+)/i.exec(out)?.[1]?.trim();
      if (enabled && server) {
        const map: Record<string, string> = {};
        for (const part of server.split(';')) {
          const eq = part.indexOf('=');
          if (eq === -1) map[''] = part; else map[part.slice(0, eq).toLowerCase()] = part.slice(eq + 1);
        }
        const pick = map.https || map[''] || map.http;
        if (pick) value = /^[a-z][a-z0-9+.-]*:\/\//i.test(pick) ? pick : `http://${pick}`;
        else if (map.socks) value = `socks5://${map.socks}`;
      }
    } catch { /* no system proxy readable: stay direct */ }
  }
  if (value) value = normalizeProxyUrl(value);
  systemProxyCache = { at: now, value };
  return value;
}
export function requestGoogle(urlValue: string | URL, options: https.RequestOptions, callback: (res:http.IncomingMessage)=>void): http.ClientRequest {
  const url = new URL(urlValue.toString());
  const host = url.hostname.toLowerCase();
  const route = HOSTS[host];
  if (!route || url.protocol !== 'https:') return https.request(url,options,callback);
  const cfg = readSettings();
  if (cfg.mode === 'direct') {
    const system = systemProxyUrl();
    if (!system) return https.request(url,options,callback);
    return https.request(url,{...options,agent:getCachedProxyAgent(system)},callback);
  }
  if (cfg.mode === 'relay') {
    const base = new URL(cfg.endpoint + '/');
    const target = new URL(`relay/${route}${url.pathname}${url.search}`,base);
    if (target.origin !== base.origin) throw new Error('Invalid relay target');
    const headers = { ...options.headers, 'x-agy-relay-key':cfg.secret } as http.OutgoingHttpHeaders;
    for (const key of Object.keys(headers)) if (key.toLowerCase()==='host') delete headers[key];
    return https.request(target,{...options,headers,rejectUnauthorized:true},callback);
  }
  return https.request(url,{...options,agent:getCachedProxyAgent(cfg.endpoint)},callback);
}
