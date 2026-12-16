import { applyThemeIcon } from './themeIcons';
/** Addon-owned channels only; vendor desktop APIs are left intact. */
import { app, ipcMain, shell } from 'electron';
import * as path from 'node:path';
import * as cryptoStore from './cryptoStore';
import { getMessageRevisionStore, revisionToken } from './messageRevisions';
import { createModelManager } from './modelManagement';

export function hasNativeNotificationSettings(version = app.getVersion?.() || ''): boolean {
  const parts = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  return !!parts && (Number(parts[1]) > 2 || (Number(parts[1]) === 2 && Number(parts[2]) >= 26));
}

export function registerCustomModelHandlers(): void {
  const manager = createModelManager(path.join(app.getPath('home'), '.gemini', 'antigravity'), cryptoStore, (url) =>
    shell.openExternal(url),
  );
  const handle = (channel: string, action: (...args: any[]) => unknown) => {
    ipcMain.handle(channel, async (_event, ...args) => {
      try {
        return await action(...args);
      } catch (error) {
        if (channel === 'storage:get-custom-models' || channel === 'storage:export-custom-models') throw error;
        const status = (error as { status?: number }).status;
        return { success: false, error: (error as Error).message, ...(status ? { status } : {}) };
      }
    });
  };
  handle('network-route:get', () => ({ success:true, ...require('./networkRoute').publicSettings() }));
  handle('network-route:save', (settings: unknown) => { require('./networkRoute').saveSettings(settings); return {success:true}; });
  handle('network-route:list', () => ({success:true,...require('./networkRoute').listProfiles()}));
  handle('network-route:upsert', (profile: unknown) => ({success:true,id:require('./networkRoute').upsertProfile(profile)}));
  handle('network-route:activate', (id: string | null) => {require('./networkRoute').activateProfile(id);return {success:true};});
  handle('network-route:delete', (id: string) => {require('./networkRoute').deleteProfile(id);return {success:true};});
  const channelStatePath = path.join(app.getPath('userData'), 'antigravity-plus-channels.json');
  const channelVersion = () => `${require('./plusUpdater').ANTIGRAVITY_PLUS_VERSION}/${app.getVersion()}`;
  const readChannelState = (): { shownVersion?: string; opened?: Record<string, boolean> } => {
    try { return JSON.parse(require('node:fs').readFileSync(channelStatePath, 'utf8')); } catch { return {}; }
  };
  const saveChannelState = (state: object) => require('node:fs').writeFileSync(channelStatePath, JSON.stringify(state, null, 2));
  handle('plus-channels:status', () => { const state = readChannelState(); return { success: true, show: state.shownVersion !== channelVersion(), opened: state.opened || {} }; });
  handle('plus-channels:open', async (key: string) => {
    const links: Record<string, string> = {
      bylmen1_Folk: 'https://github.com/bylmen1_Folk',
      ewnry: 'https://t.me/ewnry',
      angrplus: 'https://t.me/AnGrPlus',
      unixmk: 'https://t.me/unixmk',
    };
    if (!Object.prototype.hasOwnProperty.call(links, key)) throw new Error('Unknown channel');
    await shell.openExternal(links[key]); const state = readChannelState(); state.opened = { ...state.opened, [key]: true }; saveChannelState(state); return { success: true };
  });
  handle('plus-channels:dismiss', () => { const state = readChannelState(); state.shownVersion = channelVersion(); saveChannelState(state); return { success: true }; });
  const customizationFile = path.join(app.getPath('home'), '.gemini', 'antigravity', 'plus-customizations.json');
  const readCustomizations = () => {
    const fs = require('node:fs');
    try { const data = JSON.parse(fs.readFileSync(customizationFile, 'utf8')); return { css: typeof data.css === 'string' ? data.css : '', cssEnabled: data.cssEnabled === true, themeSource: typeof data.themeSource === 'string' ? data.themeSource : '', themeScript: typeof data.themeScript === 'string' ? data.themeScript : '', plugins: Array.isArray(data.plugins) ? data.plugins.filter((p: any) => p && typeof p.id === 'string' && typeof p.code === 'string' && typeof p.name === 'string').slice(0, 50) : [] }; }
    catch (e: any) { if (e.code === 'ENOENT') return { css: '', cssEnabled: false, themeSource: '', themeScript: '', plugins: [] }; throw e; }
  };
  const themesDirectory = path.join(app.getPath('home'), '.gemini', 'antigravity', 'themes');
  handle('plus-customizations:themes', () => {
    const fs = require('node:fs'); fs.mkdirSync(themesDirectory, { recursive: true });
    return { success: true, files: fs.readdirSync(themesDirectory, { withFileTypes: true }).filter((entry: any) => entry.isFile() && /\.(css|plus)$/i.test(entry.name)).map((entry: any) => entry.name).sort((a: string, b: string) => a.localeCompare(b)), directory: themesDirectory };
  });
  handle('plus-customizations:theme-read', (name: string) => {
    if (typeof name !== 'string' || name !== path.basename(name) || !/\.(css|plus)$/i.test(name)) throw new Error('Invalid theme filename');
    const fs = require('node:fs'); const file = path.join(themesDirectory, name); const stat = fs.lstatSync(file); if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 2000000) throw new Error('Theme must be a CSS file under 2 MB');
    const scriptFile = path.join(themesDirectory, name.slice(0, -4) + '.js'); let themeScript = ''; if (/\.css$/i.test(name) && fs.existsSync(scriptFile)) { const info = fs.lstatSync(scriptFile); if (!info.isFile() || info.isSymbolicLink() || info.size > 500000) throw new Error('Theme script must be a regular JS file under 500 KB'); themeScript = fs.readFileSync(scriptFile, 'utf8'); } return { success: true, css: fs.readFileSync(file, 'utf8'), themeScript };
  });
  handle('plus-customizations:themes-open', async () => { const fs = require('node:fs'); fs.mkdirSync(themesDirectory, { recursive: true }); const error = await (shell as any).openPath(themesDirectory); if (error) throw new Error(error); return { success: true }; });
  handle('plus-plugins:list', () => {
    const catalog = require('./pluginCatalog');
    return { success: true, plugins: catalog.discoverPlugins().map((item: any) => ({ id: item.manifest.id, name: item.manifest.name, version: item.manifest.version, enabled: item.manifest.enabled, hasPatch: !!item.manifest.patch })) };
  });
  handle('plus-plugins:open', async () => {
    const catalog = require('./pluginCatalog'), fs = require('node:fs');
    fs.mkdirSync(catalog.pluginDirectory(), { recursive: true });
    const error = await (shell as any).openPath(catalog.pluginDirectory());
    if (error) throw new Error(error);
    return { success: true };
  });
  handle('plus-plugins:set-enabled', (id: string, enabled: boolean) => {
    if (typeof id !== 'string' || typeof enabled !== 'boolean') throw new Error('Invalid plugin state');
    const catalog = require('./pluginCatalog'), fs = require('node:fs');
    const item = catalog.discoverPlugins().find((plugin: any) => plugin.manifest.id === id);
    if (!item) throw new Error('Plugin not found');
    const file = catalog.pluginFile(item.directory, 'plus-plugin.json');
    const data = JSON.parse(fs.readFileSync(file, 'utf8')); data.enabled = enabled;
    const temp = path.join(item.directory, '.plus-plugin-' + require('node:crypto').randomUUID() + '.tmp');
    try { fs.writeFileSync(temp, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' }); fs.renameSync(temp, file); }
    finally { try { fs.unlinkSync(temp); } catch {} }
    return { success: true, restartRequired: true, hasPatch: !!item.manifest.patch };
  });
  handle('plus-customizations:read', () => readCustomizations());
  handle('plus-customizations:save', (value: any) => {
    if (!value || typeof value.css !== 'string' || value.css.length > 2000000 || (value.themeSource !== undefined && (typeof value.themeSource !== 'string' || value.themeSource.length > 2000000)) || (value.themeScript !== undefined && (typeof value.themeScript !== 'string' || value.themeScript.length > 500000)) || !Array.isArray(value.plugins) || value.plugins.length > 50 || value.plugins.some((p: any) => !p || typeof p.id !== 'string' || !/^[a-z0-9_-]{1,64}$/.test(p.id) || typeof p.name !== 'string' || p.name.length > 100 || typeof p.code !== 'string' || p.code.length > 500000 || typeof p.enabled !== 'boolean')) throw new Error('Invalid customization data');
    if (new Set(value.plugins.map((p: any) => p.id)).size !== value.plugins.length) throw new Error('Duplicate plugin ID');
    const fs = require('node:fs'); fs.mkdirSync(path.dirname(customizationFile), { recursive: true }); const tmp = customizationFile + '.tmp'; fs.writeFileSync(tmp, JSON.stringify({ css: value.css, cssEnabled: value.cssEnabled === true, themeSource: value.themeSource || '', themeScript: value.themeScript || '', plugins: value.plugins }, null, 2), { mode: 0o600 }); fs.renameSync(tmp, customizationFile); return { success: true };
  });
  const insightsRoot = path.join(app.getPath('home'), '.gemini', 'antigravity');
  let geminiWeb: any;
  const web = () => geminiWeb ||= new (require('./geminiWeb').GeminiWeb)(insightsRoot);
  const webFiles = new Map<string, { path:string; name:string; size:number; temporary?:boolean }>();
  const releaseWebFile=async(id:string)=>{const file=webFiles.get(id);webFiles.delete(id);if(file?.temporary)await require('node:fs/promises').unlink(file.path).catch(()=>{});};
  handle('gemini-web:stage-file',async(dataUrl:string,name:string)=>{
    if(typeof dataUrl!=='string'||dataUrl.length>28*1024*1024||typeof name!=='string')throw new Error('For files over 20 MB, use the attachment button.');
    const match=/^data:([a-zA-Z0-9.+_-]+\/[a-zA-Z0-9.+_-]+)?;base64,([a-zA-Z0-9+/=]*)$/.exec(dataUrl);if(!match)throw new Error('Invalid attachment.');
    const bytes=Buffer.from(match[2],'base64');if(bytes.length>20*1024*1024)throw new Error('For files over 20 MB, use the attachment button.');
    const fs=require('node:fs/promises'),id=require('node:crypto').randomUUID();
    const safeName=name.replace(/[\\/\x00-\x1f]/g,'_').slice(-160)||'attachment';
    const directory=path.join(app.getPath('temp'),'antigravity-cowork');await fs.mkdir(directory,{recursive:true});
    const file=path.join(directory,id+'-'+safeName);await fs.writeFile(file,bytes,{mode:0o600});
    webFiles.set(id,{path:file,name:safeName,size:bytes.length,temporary:true});
    return {id,name:safeName,size:bytes.length,...(/^image\/(png|jpeg|gif|webp)$/.test(match[1]||'')?{preview:dataUrl}:{})};
  });
  handle('gemini-web:release-file',(id:string)=>releaseWebFile(id));
  handle('gemini-web:pick-files', async () => {
    const result=await require('electron').dialog.showOpenDialog({title:'Attach to Gemini Web',properties:['openFile','multiSelections']});
    if(result.canceled)return [];
    const fs=require('node:fs/promises'),crypto=require('node:crypto');
    const selected=[];
    for(const file of result.filePaths.slice(0,10)){
      const stat=await fs.stat(file);if(!stat.isFile()||stat.size>100*1024*1024)throw new Error('Choose files smaller than 100 MB.');
      const id=crypto.randomUUID(),name=path.basename(file),ext=path.extname(file).toLowerCase();
      const mime=({'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.webp':'image/webp'} as any)[ext];
      const preview=mime&&stat.size<=5*1024*1024?`data:${mime};base64,${(await fs.readFile(file)).toString('base64')}`:undefined;
      webFiles.set(id,{path:file,name,size:stat.size});selected.push({id,name,size:stat.size,preview});
    }
    return selected;
  });
  handle('gemini-web:tools',()=>web().tools());
  handle('gemini-web:stop',()=>web().stop());
  handle('gemini-web:dialog-action',(name:string)=>web().dialogAction(name));
  handle('gemini-web:select-tool',(name:string)=>web().selectTool(name));
  handle('gemini-web:edit',(id:string,text:string,chat:string)=>web().edit(Number(id),text,chat));
  handle('gemini-web:media',(id:string,mediaId:string,chat:string)=>web().media(id,mediaId,chat));
  handle('gemini-web:configure', (enabled: boolean) => {
    if (typeof enabled !== 'boolean') throw new Error('Expected enabled boolean.');
    return require('./geminiWebSetup').configureGeminiWebMcp(app.getPath('home'), enabled);
  });
  handle('gemini-web:open', (mode = 'signin') => {
    if (!['signin', 'connect','background'].includes(mode)) throw new Error('Invalid browser mode.');
    return web().open(mode);
  });
  handle('gemini-web:status', () => web().status());
  handle('gemini-web:snapshot', () => web().snapshot());
  handle('gemini-web:navigate', (chatId = '') => web().navigate(chatId));
  handle('gemini-web:models', (parent = '') => {
    if (typeof parent !== 'string' || parent.length > 200) throw new Error('Invalid model submenu.');
    return web().models(parent);
  });
  handle('gemini-web:select-model', (name: string, parent = '') => {
    if (typeof name !== 'string' || !name || name.length > 200 || typeof parent !== 'string' || parent.length > 200) throw new Error('Invalid model choice.');
    return web().selectModel(name, parent);
  });
  handle('gemini-web:ask', async (prompt: string, expectedChat: string, fileIds: string[] = []) => {
    const state = await web().snapshot();
    if (typeof expectedChat !== 'string' || state.chatId !== expectedChat) throw new Error('The Web conversation changed. Refresh Cowork before sending.');
    if(!Array.isArray(fileIds)||fileIds.length>10||fileIds.some(id=>!webFiles.has(id)))throw new Error('Attachments changed. Choose the files again.');
    if(fileIds.length)await web().attach(fileIds.map(id=>webFiles.get(id)!.path));
    const result=await web().ask(prompt,undefined,fileIds.length>0);
    for(const id of fileIds)await releaseWebFile(id);
    return result;
  });
  handle('telemetry:read', (options = {}) => require('./telemetry').readTelemetry(insightsRoot, options.conversationId || '', options.days || 0));
  handle('pool:history', () => {
    const config = require('./accountPool').loadPoolConfig();
    const history = require('./quotaHistory');
    for (const account of config.accounts) if (account.lastQuota) history.recordQuota(insightsRoot, account.id, account.lastQuota);
    return history.getQuotaHistory(insightsRoot, config.accounts.map((account: any) => account.id));
  });
  handle('pool:fallback-models', () => manager.store.list().filter((model:any) => require('./geminiFallback').isGeminiByok(model)).map((model:any) => ({ name:model.name, label:model.displayName || model.externalModelName })));
  handle('plus:diagnostics', () => {
    const proxy = require('./proxy'), config = require('./accountPool').loadPoolConfig();
    const models = manager.store.list();
    const invalidModels = models.filter((model:any) => !require('./schemaValidator').validateCustomModel(model).valid).length;
    const fallbackConfigured = !!config.geminiFallbackModel && models.some((model:any) => model.name === config.geminiFallbackModel && require('./geminiFallback').isGeminiByok(model));
    return require('./diagnostics').diagnoseRuntime({ root: insightsRoot, appVersion: app.getVersion(), patchVersion: require('./plusUpdater').ANTIGRAVITY_PLUS_VERSION,
      proxyPort: proxy.getProxyPort(), languageServerPort: proxy.getLanguageServerPort(), accounts: config.accounts, models, invalidModels, fallbackConfigured });
  });
  handle('storage:inspect-space', () => require('./storageInsights').inspectStorage(insightsRoot, app.getPath('userData')));
  handle('storage:clean-space', (previewId: string) => require('./storageInsights').cleanStorage(previewId, (file: string) => shell.trashItem(file)));
  handle('messages:list-revisions', (conversationId: string) => ({ success: true, revisions: getMessageRevisionStore().list(conversationId) }));
  handle('messages:create-revision', (input) => {
    const revision = getMessageRevisionStore().create(input);
    return { success: true, revision, message: `${revision.text}\n\n${revisionToken(revision.id)}` };
  });
  handle('storage:get-custom-models', () => manager.store.list());
  handle('storage:save-custom-model', manager.saveModel);
  handle('storage:delete-custom-model', (name) => {
    manager.store.delete(name);
    return { success: true };
  });
  handle('storage:test-model-connection', (model) => manager.testModel(model));
  handle('storage:get-provider-presets', manager.presets);
  handle('storage:discover-models', manager.discoverModels);
  handle('storage:discover-local', manager.discoverLocal);
  handle('storage:export-custom-models', () => manager.store.export());
  handle('storage:import-custom-models', (payload) => ({ success: true, count: manager.store.import(payload) }));
  handle('storage:get-gateway', manager.getGateway);
  handle('storage:save-gateway', manager.saveGateway);
  handle('storage:test-gateway', manager.testGateway);
  handle('storage:import-gateway-models', manager.importGatewayModels);
  handle('storage:open-gateway-dashboard', manager.openDashboard);
  handle('storage:google-login', manager.googleLogin);
  handle('storage:google-login-cancel', manager.googleLoginCancel);
  handle('storage:google-test-account', manager.googleTestAccount);
  handle('storage:google-pool-status', manager.googlePoolStatus);

  // ─── Multi-Account Pool & Hot-Swap IPC ────────────────────────────────────
  let accountPool: typeof import('./accountPool') | null = null;
  try {
    accountPool = require('./accountPool');
  } catch {
    /* accountPool mock missing in unit tests */
  }

  let plusUpdater: typeof import('./plusUpdater') | null = null;
  try {
    plusUpdater = require('./plusUpdater');
  } catch {
    /* plusUpdater mock missing in unit tests */
  }

  handle('proxy:set-active-model', (label: unknown) => {
    if (typeof label === 'string') {
      try {
        require('./proxy').setActiveSelectedModelHint?.(label);
      } catch {
        /* ignore */
      }
    }
    return { success: true };
  });

  handle('pool:get-status', async () => {
    if (!accountPool) return { success: false, accounts: [], autoHotswap: false, combineLimits: false };
    const cfg = accountPool.loadPoolConfig();
    let summary = null;
    try {
      // Reading settings must never wait for OAuth / eight remote quota requests.
      const res = accountPool.mergeAccountQuotas(cfg.accounts, cfg.accounts.map((account) => account.lastQuota), cfg);
      summary = res.summary;
    } catch {
      /* ignore */
    }
    if (!summary || !Array.isArray(summary.groups) || summary.groups.length === 0) {
      try {
        const nativeSummary = require('./proxy').getLastNativeQuotaSummary?.() || null;
        if (nativeSummary) summary = nativeSummary;
      } catch {
        /* proxy may not be loaded in unit tests */
      }
    }
    return {
      success: true,
      accounts: cfg.accounts.map((a: any) => ({
        id: a.id,
        email: a.email,
        name: a.name,
        picture: a.picture,
        label: a.label,
        cooldownUntil: a.cooldownUntil || 0,
        isActive: a.id === cfg.activeAccountId,
        lastQuota: a.lastQuota,
      })),
      activeAccountId: cfg.activeAccountId,
      autoHotswap: cfg.autoHotswap === true,
      combineLimits: cfg.combineLimits === true,
      quotaDisplayMode: cfg.quotaDisplayMode || 'normalized',
      showActiveInLimits: cfg.showActiveInLimits === true,
      nativeNotifications: hasNativeNotificationSettings(),
      geminiFallbackModel: cfg.geminiFallbackModel || '',
      soundEnabled: cfg.soundEnabled !== false,
      soundTheme: cfg.soundTheme || 'ps5-notification.mp3',
      updateServerUrl: cfg.updateServerUrl || 'https://antigravity-plus-updates.unalty-api.workers.dev',
      autoCheckUpdates: cfg.autoCheckUpdates !== false,
      uiThemeMode: cfg.uiThemeMode || 'antigravity',
      promptEngineMode: cfg.promptEngineMode || 'antigravity',
      customPromptText: cfg.customPromptText || '',
      appVersion: plusUpdater?.ANTIGRAVITY_PLUS_VERSION || '2.1.0',
      summary,
    };
  });

  handle('pool:capture-native', () => ({ success: false, error: 'Account Pool is unavailable in the GitHub edition' }));

  handle('pool:start-login', () => ({ success: false, error: 'Account Pool is unavailable in the GitHub edition' }));

  handle('pool:cancel-login', () => ({ success: false, error: 'Account Pool is unavailable in the GitHub edition' }));

  handle('pool:set-active', () => ({ success: false, error: 'Account Pool is unavailable in the GitHub edition' }));

  handle(
    'pool:set-options',
    (options: {
      geminiFallbackModel?: string;
      autoHotswap?: boolean;
      combineLimits?: boolean;
      quotaDisplayMode?: 'normalized' | 'additive' | 'active';
      showActiveInLimits?: boolean;
      soundEnabled?: boolean;
      soundTheme?: string;
      updateServerUrl?: string;
      autoCheckUpdates?: boolean;
      promptEngineMode?: import('./accountPool').PromptEngineMode;
      customPromptText?: string;
      uiThemeMode?: import('./accountPool').UIThemeMode;
    }) => {
      if (!accountPool) return { success: false, error: 'Module not available' };
      const cfg = accountPool.loadPoolConfig();
      if (typeof options.autoHotswap === 'boolean') cfg.autoHotswap = options.autoHotswap;
      if (typeof options.combineLimits === 'boolean') cfg.combineLimits = options.combineLimits;
      if (options.quotaDisplayMode) cfg.quotaDisplayMode = options.quotaDisplayMode;
      if (typeof options.showActiveInLimits === 'boolean') cfg.showActiveInLimits = options.showActiveInLimits;
      if (typeof options.soundEnabled === 'boolean') cfg.soundEnabled = options.soundEnabled;
      if (options.soundTheme) cfg.soundTheme = options.soundTheme;
      if (options.updateServerUrl) cfg.updateServerUrl = options.updateServerUrl;
      if (typeof options.autoCheckUpdates === 'boolean') cfg.autoCheckUpdates = options.autoCheckUpdates;
      if (options.promptEngineMode) cfg.promptEngineMode = options.promptEngineMode;
      if (typeof options.customPromptText === 'string') cfg.customPromptText = options.customPromptText;
      if (options.uiThemeMode) {
        cfg.uiThemeMode = options.uiThemeMode;
      }
      if (typeof options.geminiFallbackModel === 'string') {
        if (options.geminiFallbackModel && !manager.store.list().some((model:any) => model.name === options.geminiFallbackModel && require('./geminiFallback').isGeminiByok(model))) throw new Error('Select an enabled Google Gemini API-key model on the official Gemini endpoint.');
        cfg.geminiFallbackModel = options.geminiFallbackModel;
      }
      accountPool.savePoolConfig(cfg);
      if (options.uiThemeMode) applyThemeIcon(options.uiThemeMode);
      return { success: true };
    },
  );

  handle('plus:check-admin', async () => {
    const elevation = require('./elevation');
    return elevation.checkAdministratorStatus(elevation.getAgentProcessId());
  });

  handle('plus:relaunch-admin', () => require('./elevation').relaunchAsAdministrator());

  handle('pool:remove-account', () => ({ success: false, error: 'Account Pool is unavailable in the GitHub edition' }));

  handle('pool:refresh-quota', () => {
    try {
      const nativeSummary = require('./proxy').getLastNativeQuotaSummary?.() || null;
      if (nativeSummary) return { success: true, summary: nativeSummary };
    } catch {
      /* proxy may not be loaded */
    }
    return { success: false, error: 'Account Pool is unavailable in the GitHub edition' };
  });

  handle('pool:export-config', () => ({ success: false, error: 'Account Pool is unavailable in the GitHub edition' }));

  handle('pool:import-config', () => ({ success: false, error: 'Account Pool is unavailable in the GitHub edition' }));

  handle('sound:get-audio-data', (soundName: string) => {
    const fs = require('node:fs');
    const safeName = path.basename(soundName || 'minecraft-notification.mp3');
    const candidatePaths = [
      path.join(app.getPath('home'), '.gemini', 'antigravity', 'sounds', safeName),
      path.join(__dirname, '..', '..', 'assets', 'sounds', safeName),
      path.join(app.getAppPath(), 'assets', 'sounds', safeName),
      path.join(app.getPath('home'), 'Downloads', safeName),
    ];
    for (const p of candidatePaths) {
      if (fs.existsSync(p)) {
        const buf = fs.readFileSync(p);
        return { success: true, dataUri: `data:audio/mpeg;base64,${buf.toString('base64')}`, filePath: p };
      }
    }
    const soundsDir = path.join(app.getPath('home'), '.gemini', 'antigravity', 'sounds');
    if (fs.existsSync(soundsDir)) {
      try {
        const files = fs.readdirSync(soundsDir).filter((f: string) => f.endsWith('.mp3'));
        if (files.length > 0) {
          const p = path.join(soundsDir, files[0]);
          const buf = fs.readFileSync(p);
          return { success: true, dataUri: `data:audio/mpeg;base64,${buf.toString('base64')}`, filePath: p };
        }
      } catch {
        /* ignore */
      }
    }
    return { success: false, error: 'Sound not found: ' + safeName };
  });

  handle('sound:play-sound-native', (soundName: string) => {
    return playNativeCompletionSound(soundName);
  });



  // ─── Antigravity+ In-App Updater IPC ──────────────────────────────────────
  handle('plus:get-version', () => ({
    version: plusUpdater?.ANTIGRAVITY_PLUS_VERSION || '2.1.0',
  }));

  handle('plus:check-update', async (customUrl?: string) => {
    if (!plusUpdater) return { success: false, updateAvailable: false, error: 'Updater module not available' };
    const url = customUrl || plusUpdater.DEFAULT_UPDATE_SERVER_URL;
    return await plusUpdater.checkForUpdates(url);
  });

  handle('plus:download-and-apply-update', async (targetUrl?: string) => {
    if (!plusUpdater) return { success: false, error: 'Updater module not available' };
    try {
      const { BrowserWindow } = require('electron');
      const onProgress = (progress: any) => {
        try {
          if (BrowserWindow) {
            for (const win of BrowserWindow.getAllWindows()) {
              win.webContents.send('plus:update-progress', progress);
            }
          }
        } catch {
          /* ignore */
        }
      };

      const check = await plusUpdater.checkForUpdates(plusUpdater.DEFAULT_UPDATE_SERVER_URL);
      if (!check.success || !check.updateAvailable) return { success: false, error: check.error || 'No update is available.' };
      const url = check.downloadUrl;
      if (targetUrl && targetUrl !== url) return { success: false, error: 'The update changed. Check for updates again.' };

      if (!url) {
        return { success: false, error: 'No update URL specified or available' };
      }

      const downloaded = await plusUpdater.downloadUpdate(url, onProgress);
      if (downloaded.type !== 'installer') throw new Error('The update server did not provide a compatible installer.');
      if (!/^[a-f0-9]{64}$/i.test(check.installerSha256 || '')) throw new Error('The update manifest has no installer checksum.');
      const hash = require('node:crypto').createHash('sha256').update(require('node:fs').readFileSync(downloaded.filePath)).digest('hex');
      if (hash.toLowerCase() !== check.installerSha256!.toLowerCase()) throw new Error('Update checksum mismatch. The installed application was not changed.');
      plusUpdater.applyUpdateAndRestart(downloaded.filePath);
      return { success: true, filePath: downloaded.filePath, type: downloaded.type };
    } catch (err: any) {
      return { success: false, error: err?.message || String(err) };
    }
  });

  // ─── Unified LanguageServer ConnectRPC & Project / Workspace IPC ──────────
  const ALLOWED_LS_METHODS = new Set([
    'GetAllCascadeTrajectories',
    'GetWorkspaceInfos',
    'GetWorkingDirectories',
    'SetWorkingDirectories',
    'AddTrackedWorkspace',
    'RemoveTrackedWorkspace',
    'ListProjects',
    'ReadProjects',
    'CreateProject',
    'UpdateProject',
    'DeleteProject',
    'StartCascade',
    'ForkConversation',
    'DeleteCascadeTrajectory',
    'UpdateConversationAnnotations',
    'ConvertTrajectoryToMarkdown',
    'SearchConversations',
    'CreateWorktree',
    'CheckoutWorktree',
    'DeleteWorktree',
    'GetWorktreeDiff',
    'CloneGitHubRepo',
    'ListTerminals',
    'CreateTerminal',
    'GetAllSkills',
    'GetAllWorkflows',
    'GetMcpServerStates',
    'ToggleMcpServer',
  ]);

  const toFileUri = (fsPath: string): string => {
    const normalized = path.resolve(fsPath).replace(/\\/g, '/');
    const encoded = normalized
      .split('/')
      .map((seg, i) => (i === 0 && /^[a-zA-Z]:$/.test(seg) ? `${seg[0].toLowerCase()}%3A` : encodeURIComponent(seg)))
      .join('/');
    return encoded.startsWith('/') ? `file://${encoded}` : `file:///${encoded}`;
  };

  const syncTrackedWorkspaceAndDirs = async (targetDir: string, projectName?: string): Promise<string> => {
    const uri = toFileUri(targetDir);
    await callLanguageServerRpc('AddTrackedWorkspace', {
      workspace: uri,
      doNotWatchFiles: false,
      isPassiveWorkspace: false,
    }).catch(() => null);
    try {
      const normTarget = path.resolve(targetDir).replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
      const listRes = await callLanguageServerRpc('ListProjects', { backend: 'BACKEND_TYPE_LOCAL' }).catch(() => null);
      const ids: string[] = Array.isArray(listRes?.data?.projectIds) ? listRes.data.projectIds.filter(Boolean) : [];
      let matchedProj: any = null;
      if (ids.length > 0) {
        const readRes = await callLanguageServerRpc('ReadProjects', { ids }).catch(() => null);
        const projects: any[] = Array.isArray(readRes?.data?.projects) ? readRes.data.projects : [];
        matchedProj = projects.find((p) => {
          const resources: any[] = Array.isArray(p?.projectResources?.resources) ? p.projectResources.resources : [];
          return resources.some((r) => {
            const raw = String(r?.folderUri || r?.gitFolder?.folderUri || '');
            return raw && decodeFileUriToPath(raw).replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase() === normTarget;
          });
        }) || null;
      }
      if (matchedProj) {
        if (matchedProj.archived === true) {
          await callLanguageServerRpc('UpdateProject', { project: { ...matchedProj, archived: false } }).catch(() => null);
        }
      } else {
        const { randomUUID } = require('crypto');
        const resolvedName = (projectName || path.basename(targetDir) || 'Project').trim();
        await callLanguageServerRpc('CreateProject', {
          backend: 'BACKEND_TYPE_LOCAL',
          project: {
            id: randomUUID(),
            name: resolvedName,
            projectResources: { resources: [{ folderUri: uri }] },
            permissionGrants: { v2Migrated: true },
            settings: {},
            isWorkspaceOnly: false,
          },
        }).catch(() => null);
      }
    } catch {
      /* ignore */
    }
    try {
      const dirsRes = await callLanguageServerRpc('GetWorkingDirectories', {}).catch(() => null);
      const rawDirs = dirsRes?.success !== false && Array.isArray(dirsRes?.data?.directories) ? dirsRes.data.directories : [];
      const existingUris: string[] = rawDirs
        .map((d: any) => String(d?.absoluteUri || d?.uri || '').trim())
        .filter(Boolean);
      // Never call SetWorkingDirectories with only [uri] if GetWorkingDirectories returned empty or failed — it would overwrite existing workspaces.
      if (existingUris.length > 0) {
        const normTarget = path.resolve(targetDir).toLowerCase();
        const alreadyTracked = existingUris.some((u) => {
          try {
            return path.resolve(decodeFileUriToPath(u)).toLowerCase() === normTarget;
          } catch {
            return u.toLowerCase() === uri.toLowerCase();
          }
        });
        if (!alreadyTracked) {
          await callLanguageServerRpc('SetWorkingDirectories', { directoryUris: [...existingUris, uri] }).catch(() => null);
        }
      }
    } catch {
      /* ignore */
    }
    return uri;
  };

  const resolveLsConnection = (): { baseUrl: string; csrfToken: string } => {
    let lsMod: any = null;
    try {
      const entry = Object.keys(require.cache || {}).find((k) => k.replace(/\\/g, '/').endsWith('/dist/languageServer.js'));
      if (entry) lsMod = (require.cache as any)[entry]?.exports;
      if (!lsMod) {
        const modPath = ['..', 'languageServer'].join('/');
        lsMod = (typeof module !== 'undefined' && typeof module.require === 'function' ? module.require : require)(modPath);
      }
    } catch {
      /* ignore when outside packaged vendor runtime */
    }
    let port = 0;
    try {
      port = Number(lsMod?.getLsPort?.() || 0);
    } catch {
      /* ignore */
    }
    if (!port) {
      try {
        port = Number(require('./proxy').getLanguageServerPort?.() || 0);
      } catch {
        /* ignore */
      }
    }
    let baseUrl = '';
    try {
      baseUrl = String(lsMod?.getLsBaseUrl?.() || '');
    } catch {
      /* ignore */
    }
    if (!baseUrl && port > 0) baseUrl = `https://127.0.0.1:${port}`;
    let csrfToken = '';
    try {
      csrfToken = String(lsMod?.getLsCsrfToken?.() || '');
    } catch {
      /* ignore */
    }
    return { baseUrl: baseUrl.replace(/\/+$/, ''), csrfToken };
  };

  const callLanguageServerRpc = (method: string, payload: Record<string, unknown> = {}): Promise<any> => {
    if (typeof method !== 'string' || !/^[A-Za-z][A-Za-z0-9]{1,80}$/.test(method) || !ALLOWED_LS_METHODS.has(method)) {
      return Promise.reject(new Error(`Disallowed LanguageServerService method: ${String(method)}`));
    }
    const { baseUrl, csrfToken } = resolveLsConnection();
    if (!baseUrl) {
      return Promise.reject(new Error('Language server is not ready yet.'));
    }
    const targetUrl = new URL(`${baseUrl}/exa.language_server_pb.LanguageServerService/${method}`);
    if (!['127.0.0.1', 'localhost'].includes(targetUrl.hostname)) {
      return Promise.reject(new Error('Refusing non-loopback LS RPC host.'));
    }
    const transport = targetUrl.protocol === 'https:' ? require('https') : require('http');
    const body = JSON.stringify(payload && typeof payload === 'object' ? payload : {});
    return new Promise((resolve, reject) => {
      const req = transport.request(
        {
          hostname: targetUrl.hostname,
          port: targetUrl.port || (targetUrl.protocol === 'https:' ? 443 : 80),
          path: targetUrl.pathname,
          method: 'POST',
          ...(targetUrl.protocol === 'https:' ? { rejectUnauthorized: false } : {}),
          headers: {
            'Content-Type': 'application/json',
            'Connect-Protocol-Version': '1',
            'Content-Length': Buffer.byteLength(body),
            ...(csrfToken ? { 'x-codeium-csrf-token': csrfToken } : {}),
          },
        },
        (res: any) => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
          res.on('end', () => {
            const raw = Buffer.concat(chunks).toString('utf8');
            const status = Number(res.statusCode || 0);
            let parsed: any = null;
            try {
              parsed = raw ? JSON.parse(raw) : {};
            } catch {
              parsed = { raw };
            }
            if (status >= 200 && status < 300) {
              resolve({ success: true, data: parsed });
            } else {
              const err = new Error(parsed?.message || parsed?.error || `LS RPC ${method} returned HTTP ${status}`) as Error & { status?: number };
              err.status = status;
              reject(err);
            }
          });
        },
      );
      req.setTimeout?.(15000, () => req.destroy(new Error(`LS RPC ${method} timed out`)));
      req.on('error', reject);
      req.write?.(body);
      req.end();
    });
  };

  const projectsMetaFile = path.join(insightsRoot, 'projects-meta.json');
  const sanitizeMetaMap = (raw: any): { projects: Record<string, { icon?: string; color?: string; label?: string; defaultBranch?: string; pinned?: boolean; archived?: boolean; worktrees?: string[]; folders?: string[] }>; chats: Record<string, { title?: string; pinned?: boolean; archived?: boolean; projectUri?: string; worktreeUri?: string }> } => {
    const out = { projects: {} as Record<string, any>, chats: {} as Record<string, any> };
    if (raw?.projects && typeof raw.projects === 'object') {
      for (const [k, v] of Object.entries(raw.projects).slice(0, 200)) {
        if (typeof k !== 'string' || !k || k.length > 512 || !v || typeof v !== 'object') continue;
        const p = v as any;
        out.projects[k] = {
          ...(typeof p.icon === 'string' ? { icon: p.icon.slice(0, 48) } : {}),
          ...(typeof p.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(p.color) ? { color: p.color } : {}),
          ...(typeof p.label === 'string' ? { label: p.label.slice(0, 120) } : {}),
          ...(typeof p.section === 'string' ? { section: p.section.slice(0, 40) } : {}),
          ...(typeof p.defaultBranch === 'string' ? { defaultBranch: p.defaultBranch.slice(0, 80) } : {}),
          ...(typeof p.pinned === 'boolean' ? { pinned: p.pinned } : {}),
          ...(typeof p.archived === 'boolean' ? { archived: p.archived } : {}),
          ...(Array.isArray(p.worktrees) ? { worktrees: p.worktrees.filter((w: unknown) => typeof w === 'string' && w.length < 512).slice(0, 20) } : {}),
          ...(Array.isArray(p.folders) ? { folders: p.folders.filter((f: unknown) => typeof f === 'string' && f.trim() && f.length < 512).slice(0, 20) } : {}),
        };
      }
    }
    if (raw?.chats && typeof raw.chats === 'object') {
      for (const [k, v] of Object.entries(raw.chats).slice(0, 1000)) {
        if (typeof k !== 'string' || !k || k.length > 200 || !v || typeof v !== 'object') continue;
        const c = v as any;
        out.chats[k] = {
          ...(typeof c.title === 'string' ? { title: c.title.slice(0, 200) } : {}),
          ...(typeof c.pinned === 'boolean' ? { pinned: c.pinned } : {}),
          ...(typeof c.archived === 'boolean' ? { archived: c.archived } : {}),
          ...(typeof c.projectUri === 'string' ? { projectUri: c.projectUri.slice(0, 512) } : {}),
          ...(typeof c.worktreeUri === 'string' ? { worktreeUri: c.worktreeUri.slice(0, 512) } : {}),
        };
      }
    }
    return out;
  };

  handle('ls:rpc', async (method: string, payload?: Record<string, unknown>) => callLanguageServerRpc(method, payload));

  handle('projects:list-meta', async () => {
    const fs = require('fs/promises');
    try {
      const content = await fs.readFile(projectsMetaFile, 'utf8');
      return { success: true, ...sanitizeMetaMap(JSON.parse(content)) };
    } catch (err: any) {
      if (err?.code === 'ENOENT') return { success: true, projects: {}, chats: {} };
      throw err;
    }
  });

  handle('projects:save-meta', async (meta: unknown) => {
    const fs = require('fs/promises');
    const sanitized = sanitizeMetaMap(meta);
    await fs.mkdir(path.dirname(projectsMetaFile), { recursive: true });
    await fs.writeFile(projectsMetaFile, JSON.stringify(sanitized, null, 2), { mode: 0o600 });
    return { success: true, ...sanitized };
  });

  const decodeFileUriToPath = (raw: string): string => {
    const trimmed = String(raw || '').trim().replace(/^["']|["']$/g, '');
    if (!trimmed.startsWith('file://')) return trimmed;
    try {
      let decoded = decodeURIComponent(trimmed.replace(/^file:\/\//i, ''));
      if (/^\/[a-zA-Z]:/.test(decoded)) decoded = decoded.slice(1);
      return decoded;
    } catch {
      return trimmed;
    }
  };

  handle('projects:reveal-in-explorer', async (projectPath: string) => {
    const fs = require('fs');
    const fsPromises = require('fs/promises');
    const target = decodeFileUriToPath(typeof projectPath === 'string' ? projectPath : '');
    if (!target || target.length > 1024) throw new Error('Invalid project path.');

    const candidates: string[] = [];
    const pushCandidate = (raw?: string) => {
      const cleaned = decodeFileUriToPath(raw || '');
      if (!cleaned) return;
      candidates.push(cleaned);
    };

    if (/^(?:[a-zA-Z]:[/\\]|\\\\|\/)/.test(target)) {
      pushCandidate(target);
    }

    const baseTarget = path.basename(target).toLowerCase();

    // Check saved projects-meta.json (folders & full path keys matching target or custom label)
    try {
      const rawMeta = await fsPromises.readFile(projectsMetaFile, 'utf8');
      const meta = JSON.parse(rawMeta);
      const entries = meta?.projects && typeof meta.projects === 'object' ? Object.entries(meta.projects) : [];
      for (const [k, v] of entries as Array<[string, any]>) {
        const keyBase = path.basename(decodeFileUriToPath(k)).toLowerCase();
        const labelLow = typeof v?.label === 'string' ? v.label.trim().toLowerCase() : '';
        if (k.toLowerCase() === target.toLowerCase() || keyBase === baseTarget || (labelLow && labelLow === target.toLowerCase())) {
          if (Array.isArray(v?.folders)) v.folders.forEach((f: unknown) => typeof f === 'string' && pushCandidate(f));
          if (/^(?:[a-zA-Z]:[/\\]|\\\\|\/)/.test(decodeFileUriToPath(k))) pushCandidate(k);
        }
      }
    } catch {
      /* ignore missing meta */
    }

    // Query LanguageServer workspaces/trajectories when UI passed a basename or display label
    const collectLsUris = (node: unknown, depth = 0, out: string[] = []): string[] => {
      if (!node || typeof node !== 'object' || depth > 5) return out;
      if (Array.isArray(node)) {
        for (const item of node) {
          if (typeof item === 'string' && (item.startsWith('file://') || /^(?:[a-zA-Z]:[/\\]|\/)/.test(item))) out.push(item);
          else collectLsUris(item, depth + 1, out);
        }
        return out;
      }
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        if (typeof v === 'string' && (/uri|path|folder|dir/i.test(k) || v.startsWith('file://') || /^[a-zA-Z]:[/\\]/.test(v))) {
          out.push(v);
        } else if (v && typeof v === 'object') {
          collectLsUris(v, depth + 1, out);
        }
      }
      return out;
    };

    if (!candidates.some((c) => { try { return fs.existsSync(path.resolve(c)); } catch { return false; } })) {
      const [wsInfos, workDirs, trajs] = await Promise.all([
        callLanguageServerRpc('GetWorkspaceInfos', {}).catch(() => null),
        callLanguageServerRpc('GetWorkingDirectories', {}).catch(() => null),
        callLanguageServerRpc('GetAllCascadeTrajectories', {}).catch(() => null),
      ]);
      const uris = [
        ...collectLsUris(wsInfos?.data),
        ...collectLsUris(workDirs?.data),
        ...collectLsUris(trajs?.data),
      ];
      for (const u of uris) {
        const dec = decodeFileUriToPath(u);
        if (path.basename(dec).toLowerCase() === baseTarget) pushCandidate(dec);
      }
      // Common workspace parent fallbacks
      const home = app.getPath('home');
      for (const root of [path.join(home, 'Projects'), path.join(home, 'Desktop'), path.join(home, 'Documents'), home]) {
        pushCandidate(path.join(root, path.basename(target)));
      }
    }

    let resolved = '';
    for (const c of candidates) {
      try {
        const abs = path.resolve(c);
        if (fs.existsSync(abs)) {
          resolved = abs;
          break;
        }
      } catch {
        /* try next candidate */
      }
    }
    if (!resolved) throw new Error('Folder does not exist.');

    const stat = fs.statSync(resolved);
    if (stat.isDirectory() && typeof (shell as any).openPath === 'function') {
      const err = await (shell as any).openPath(resolved);
      if (err) shell.showItemInFolder(resolved);
    } else {
      shell.showItemInFolder(resolved);
    }
    return { success: true, path: resolved };
  });

  handle('projects:pick-folder', async (defaultPath?: string) => {
    const result = await require('electron').dialog.showOpenDialog({
      title: 'Select Project Folder',
      ...(typeof defaultPath === 'string' && defaultPath ? { defaultPath } : {}),
      properties: ['openDirectory', 'createDirectory'],
    });
    if (result.canceled || !result.filePaths?.length) return { success: true, canceled: true };
    const selected = path.resolve(result.filePaths[0]);
    return { success: true, canceled: false, path: selected, uri: toFileUri(selected), name: path.basename(selected) };
  });

  handle('projects:create-folder', async (input: { parentDir?: string; name?: string; initGit?: boolean; instructions?: string; instructionsFile?: string } = {}) => {
    const fs = require('fs/promises');
    const folderName = typeof input?.name === 'string' ? input.name.trim() : '';
    if (!folderName || folderName.length > 120 || /[\\/:*?"<>|\x00-\x1f]/.test(folderName) || folderName === '.' || folderName === '..') {
      throw new Error('Invalid project folder name.');
    }
    const parentDir = path.resolve(typeof input?.parentDir === 'string' && input.parentDir.trim() ? input.parentDir.trim() : path.join(app.getPath('home'), 'Projects'));
    const targetDir = path.resolve(parentDir, folderName);
    if (path.dirname(targetDir) !== parentDir) throw new Error('Folder path traversal rejected.');
    await fs.mkdir(targetDir, { recursive: true });
    let gitInitialized = false;
    if (input?.initGit !== false) {
      const { execFile } = require('child_process');
      gitInitialized = await new Promise<boolean>((resolve) => {
        execFile('git', ['init'], { cwd: targetDir, timeout: 10000 }, (err: unknown) => resolve(!err));
      });
    }
    if (typeof input?.instructions === 'string' && input.instructions.trim()) {
      const file = input.instructionsFile === 'CLAUDE.md' ? 'CLAUDE.md' : 'AGENTS.md';
      await fs.writeFile(path.join(targetDir, file), input.instructions, 'utf8');
    }
    const uri = await syncTrackedWorkspaceAndDirs(targetDir, folderName);
    return { success: true, path: targetDir, uri, name: folderName, gitInitialized };
  });

  handle('projects:clone', async (input: { repoUrl?: string; parentDir?: string; folderName?: string } = {}) => {
    const fs = require('fs/promises');
    let repoUrl = typeof input?.repoUrl === 'string' ? input.repoUrl.trim() : '';
    if (!repoUrl || repoUrl.length > 500 || repoUrl.startsWith('-') || /[\x00-\x1f\s]/.test(repoUrl)) {
      throw new Error('Invalid repository URL.');
    }
    if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repoUrl)) {
      repoUrl = `https://github.com/${repoUrl}.git`;
    } else if (!/^(https?:\/\/|ssh:\/\/|git@[A-Za-z0-9_.-]+:)/.test(repoUrl)) {
      throw new Error('Use an https://, ssh://, git@ URL or owner/repo slug.');
    }
    const parentDir = path.resolve(typeof input?.parentDir === 'string' && input.parentDir.trim() ? input.parentDir.trim() : path.join(app.getPath('home'), 'Projects'));
    await fs.mkdir(parentDir, { recursive: true });
    const rawName = (typeof input?.folderName === 'string' && input.folderName.trim()) || repoUrl.split(/[/:]/).filter(Boolean).pop()?.replace(/\.git$/i, '') || 'cloned-repo';
    const folderName = path.basename(rawName);
    if (!folderName || /[\\/:*?"<>|\x00-\x1f]/.test(folderName) || folderName === '.' || folderName === '..') {
      throw new Error('Invalid target folder name.');
    }
    const targetDir = path.resolve(parentDir, folderName);
    if (path.dirname(targetDir) !== parentDir) throw new Error('Clone path traversal rejected.');
    const { execFile } = require('child_process');
    await new Promise<void>((resolve, reject) => {
      execFile('git', ['clone', '--', repoUrl, targetDir], { cwd: parentDir, timeout: 120000 }, (err: any, _stdout: string, stderr: string) => {
        if (err) reject(new Error((stderr || err.message || 'git clone failed').trim()));
        else resolve();
      });
    });
    const uri = await syncTrackedWorkspaceAndDirs(targetDir, folderName);
    return { success: true, path: targetDir, uri, name: folderName };
  });

  const resolveInstructionsPath = (projectPath: string, file?: string): string => {
    if (typeof projectPath !== 'string' || !projectPath.trim()) throw new Error('Project path is required.');
    const allowedFile = file === 'CLAUDE.md' ? 'CLAUDE.md' : file === 'AGENTS.md' ? 'AGENTS.md' : '';
    if (!allowedFile) throw new Error('Only AGENTS.md and CLAUDE.md are supported.');
    return path.join(path.resolve(projectPath), allowedFile);
  };

  handle('projects:read-instructions', async (input: { projectPath?: string; file?: string } = {}) => {
    const fs = require('fs/promises');
    const targetFile = resolveInstructionsPath(input?.projectPath || '', input?.file || 'AGENTS.md');
    try {
      const content = await fs.readFile(targetFile, 'utf8');
      return { success: true, exists: true, path: targetFile, content };
    } catch (err: any) {
      if (err?.code === 'ENOENT') return { success: true, exists: false, path: targetFile, content: '' };
      throw err;
    }
  });

  handle('projects:write-instructions', async (input: { projectPath?: string; file?: string; content?: string } = {}) => {
    const fs = require('fs/promises');
    const targetFile = resolveInstructionsPath(input?.projectPath || '', input?.file || 'AGENTS.md');
    const content = typeof input?.content === 'string' ? input.content : '';
    if (content.length > 500000) throw new Error('Instructions file exceeds 500 KB.');
    await fs.writeFile(targetFile, content, 'utf8');
    return { success: true, path: targetFile };
  });

  handle('projects:list-recent-files', async (input: { projectPath?: string; limit?: number } = {}) => {
    const fs = require('fs/promises');
    const rootRaw = typeof input?.projectPath === 'string' ? input.projectPath.trim() : '';
    if (!rootRaw) return { success: true, files: [] };
    const root = path.resolve(rootRaw);
    const limit = Math.max(5, Math.min(50, Number(input?.limit) || 30));
    const skipDirs = new Set(['.git', 'node_modules', 'dist', 'build', 'out', '.next', '.venv', '__pycache__', 'target', '.cache']);
    const collected: Array<{ name: string; relPath: string; ext: string; mtimeMs: number }> = [];
    const walk = async (dir: string, depth: number) => {
      if (depth > 3 || collected.length > 250) return;
      let entries: any[];
      try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return; }
      for (const entry of entries) {
        const name = String(entry.name || '');
        if (!name) continue;
        const full = path.join(dir, name);
        if (entry.isDirectory()) {
          if (!skipDirs.has(name) && !name.startsWith('.')) await walk(full, depth + 1);
        } else if (entry.isFile()) {
          try {
            const st = await fs.stat(full);
            const relPath = path.relative(root, full).replace(/\\/g, '/');
            collected.push({ name, relPath, ext: path.extname(name).toLowerCase(), mtimeMs: st.mtimeMs || 0 });
          } catch {}
        }
      }
    };
    await walk(root, 0);
    collected.sort((a, b) => b.mtimeMs - a.mtimeMs);
    return { success: true, files: collected.slice(0, limit) };
  });

  handle('workspace:open-external', async (input: { target?: string; path?: string } = {}) => {
    const fs = require('fs/promises');
    const target = typeof input?.target === 'string' ? input.target : 'explorer';
    const rawPath = typeof input?.path === 'string' && input.path.trim() ? path.resolve(input.path.trim()) : app.getPath('home');
    const info = await fs.stat(rawPath);
    if (!info) throw new Error('Target path does not exist.');
    if (target === 'explorer') {
      const err = await (shell as any).openPath?.(rawPath);
      if (err) shell.showItemInFolder?.(rawPath);
      return { success: true };
    }
    const { spawn } = require('child_process');
    const launch = (cmd: string, args: string[]) => {
      const child = spawn(cmd, args, { cwd: info.isDirectory() ? rawPath : path.dirname(rawPath), detached: true, stdio: 'ignore' });
      child.unref?.();
    };
    const cwd = info.isDirectory() ? rawPath : path.dirname(rawPath);
    if (target === 'vscode') launch(process.platform === 'win32' ? 'code.cmd' : 'code', [cwd]);
    else if (target === 'cursor') launch(process.platform === 'win32' ? 'cursor.cmd' : 'cursor', [cwd]);
    else if (target === 'antigravity') launch(process.platform === 'win32' ? 'antigravity.cmd' : 'antigravity', [cwd]);
    else if (target === 'terminal') {
      if (process.platform === 'win32') launch('powershell.exe', ['-NoExit', '-Command', `Set-Location -LiteralPath '${cwd.replace(/'/g, "''")}'`]);
      else if (process.platform === 'darwin') launch('open', ['-a', 'Terminal', cwd]);
      else launch('x-terminal-emulator', []);
    } else {
      throw new Error(`Unsupported target: ${target}`);
    }
    return { success: true };
  });
}

export function playNativeCompletionSound(soundName?: string): { success: boolean; filePath?: string; error?: string } {
  try {
    if (hasNativeNotificationSettings()) return { success: true };
    let soundTheme = soundName;
    try {
      const accountPool = require('./accountPool');
      const cfg = accountPool?.loadPoolConfig ? accountPool.loadPoolConfig() : null;
      if (cfg) {
        if (cfg.soundEnabled === false) return { success: true };
        if (!soundTheme && cfg.soundTheme) soundTheme = cfg.soundTheme;
      }
    } catch {
      /* ignore */
    }

    const safeName = path.basename(soundTheme || 'minecraft-notification.mp3');

    // Broadcast to all Electron renderer windows / BaseWindow WebContentsViews to play via Web Audio API / HTML5 Audio
    try {
      const { BrowserWindow, BaseWindow, webContents } = require('electron');
      const sentTo = new Set<any>();
      const dispatch = (wc: any) => {
        if (!wc || sentTo.has(wc) || wc.isDestroyed?.() || wc.getType?.() === 'webview') return;
        sentTo.add(wc);
        wc.send?.('agent:play-sound', safeName);
      };
      for (const win of BrowserWindow?.getAllWindows?.() || []) {
        if (!win?.isDestroyed?.()) dispatch(win.webContents);
      }
      for (const win of BaseWindow?.getAllWindows?.() || []) {
        if (win?.isDestroyed?.()) continue;
        dispatch(win.webContents);
        for (const child of win.contentView?.children || []) dispatch(child?.webContents);
      }
      for (const wc of webContents?.getAllWebContents?.() || []) {
        const url = typeof wc.getURL === 'function' ? String(wc.getURL() || '') : '';
        if (!url || /^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\//i.test(url)) dispatch(wc);
      }
    } catch {
      /* ignore in tests/headless */
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) };
  }
}

