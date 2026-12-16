/**
 * Authentic Antigravity Official AI Model Icons (`iconDetails.uri` / `iconDetails.darkUri`).
 *
 * Mirrors Antigravity 2.40's own `KU` / `svc` / `tvc` / `rvc` icon components:
 * 1. Reads the exact official `iconDetails: { uri, darkUri }` from Antigravity's React fiber
 *    (`modelOptions` / `selectedModel`) and renders the genuine `<img data-testid="model-selector-icon">`.
 * 2. Harvests live `<img data-testid="model-selector-icon">` from `[data-testid="model-selector-trigger"]`
 *    into a family/provider cache so every UI (Codex, Claude, ZCode, Modified Default) always displays
 *    Google's exact live icons with zero homemade icon substitutions.
 * 3. For `Orchestrator` parent rows, renders an empty 14px spacer slot (`reserveSlot`, matching
 *    Antigravity's `rvc` component) so text aligns cleanly with model rows.
 * 4. For `Orchestrator` submenu items (`Neon`, `Carbon`, `Argon`, etc.), inherits the matching real
 *    model's `iconDetails` from `modelOptions`.
 */

export interface OfficialModelIconDetails {
  uri?: string;
  darkUri?: string;
}

export interface ModelOptionIconSource {
  label?: string;
  iconDetails?: OfficialModelIconDetails;
}

const harvestedUrlsByFamily = new Map<string, OfficialModelIconDetails>();
const harvestedUrlsByProvider = new Map<string, OfficialModelIconDetails>();

function safeIconUrl(raw?: string): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const s = raw.trim();
  if (!s) return undefined;
  if (/^https:\/\//i.test(s) || /^data:image\/(?:png|svg\+xml|webp|jpeg|gif);/i.test(s)) return s;
  return undefined;
}

function normalizeFamilyKey(label: string): string {
  return String(label || '')
    .replace(/\s*\((?:Minimal|Low|Medium|High|Extra\s+High|XHigh|Max)\)\s*$/i, '')
    .trim()
    .toLowerCase();
}

export function detectModelProvider(label: string): 'gemini' | 'claude' | 'openai' | 'other' {
  const s = String(label || '').trim().toLowerCase();
  if (!s) return 'other';
  if (/claude|sonnet|opus|haiku|anthropic/.test(s)) return 'claude';
  if (/gemini|gemma|imagen|veo|palm|\bneon\b|\bcarbon\b|\bargon\b|\bhydrogen\b/.test(s)) return 'gemini';
  if (/\bgpt\b|gpt-|openai|codex|chatgpt|\bo[134](?:-|\b)/.test(s)) return 'openai';
  return 'other';
}

function isLightUiTheme(): boolean {
  if (typeof document === 'undefined') return false;
  const html = document.documentElement;
  const body = document.body;
  if (body?.getAttribute('data-codex-preset') === 'light' || html?.getAttribute('data-codex-preset') === 'light') return true;
  if (html?.classList.contains('light') || html?.getAttribute('data-theme') === 'light') return true;
  if (body?.getAttribute('data-theme') === 'light') return true;
  return false;
}

function pickUriForTheme(details?: OfficialModelIconDetails): string | undefined {
  if (!details) return undefined;
  const light = safeIconUrl(details.uri);
  const dark = safeIconUrl(details.darkUri);
  return isLightUiTheme() ? (light || dark) : (dark || light);
}

/**
 * Records official `iconDetails` from Antigravity's `modelOptions` / `selectedModel`
 * AND harvests any live `<img data-testid="model-selector-icon">` in the native trigger.
 */
export function recordOfficialModelIcons(
  selected?: ModelOptionIconSource | null,
  options?: ReadonlyArray<ModelOptionIconSource> | null,
): void {
  const ingest = (entry?: ModelOptionIconSource | null) => {
    if (!entry?.label || !entry.iconDetails) return;
    const uri = safeIconUrl(entry.iconDetails.uri);
    const darkUri = safeIconUrl(entry.iconDetails.darkUri);
    if (!uri && !darkUri) return;
    const clean: OfficialModelIconDetails = { ...(uri ? { uri } : {}), ...(darkUri ? { darkUri } : {}) };
    const fam = normalizeFamilyKey(entry.label);
    if (fam) harvestedUrlsByFamily.set(fam, clean);
    const prov = detectModelProvider(entry.label);
    if (prov !== 'other' && !harvestedUrlsByProvider.has(prov)) {
      harvestedUrlsByProvider.set(prov, clean);
    }
  };
  ingest(selected);
  if (Array.isArray(options)) {
    for (const opt of options) ingest(opt);
  }
  if (typeof document !== 'undefined' && selected?.label) {
    const trigger = document.querySelector<HTMLElement>('[data-testid="model-selector-trigger"]');
    const img = trigger?.querySelector<HTMLImageElement>('img[data-testid="model-selector-icon"], img[data-icon]');
    const src = safeIconUrl(img?.getAttribute('src') || img?.src || '');
    if (src) {
      const fam = normalizeFamilyKey(selected.label);
      const prov = detectModelProvider(selected.label);
      const prev = fam ? harvestedUrlsByFamily.get(fam) : undefined;
      const entry: OfficialModelIconDetails = isLightUiTheme()
        ? { ...prev, uri: src }
        : { ...prev, darkUri: src };
      if (fam) harvestedUrlsByFamily.set(fam, entry);
      if (prov !== 'other') harvestedUrlsByProvider.set(prov, { ...harvestedUrlsByProvider.get(prov), ...entry });
    }
  }
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Resolves the genuine official Antigravity icon URL for a model label or option.
 * Also maps Orchestrator variants (e.g. `Orchestrator (Neon)` -> `Gemini 4 Neon`'s official icon).
 */
export function resolveOfficialModelIconUrl(
  label: string,
  directDetails?: OfficialModelIconDetails,
  allOptions?: ReadonlyArray<ModelOptionIconSource>,
): string | undefined {
  const direct = pickUriForTheme(directDetails);
  if (direct) return direct;

  const fam = normalizeFamilyKey(label);
  const directCached = fam ? pickUriForTheme(harvestedUrlsByFamily.get(fam)) : undefined;
  if (directCached) return directCached;

  // Match Orchestrator variant name (e.g. "Orchestrator (Neon)" -> "Gemini 4 Neon") against allOptions
  const orchMatch = /^orchestrator\s*(?:\(([^)]+)\)|[-–—:]\s*(.+))$/i.exec(label.trim());
  const variantToken = (orchMatch?.[1] || orchMatch?.[2] || '').trim().toLowerCase();
  if (variantToken && Array.isArray(allOptions)) {
    const variantHit = allOptions.find((o) =>
      o.label && !/^orchestrator\b/i.test(o.label) && o.label.toLowerCase().includes(variantToken) && pickUriForTheme(o.iconDetails),
    );
    const hitUrl = pickUriForTheme(variantHit?.iconDetails);
    if (hitUrl) return hitUrl;
  }

  // Exact family match in allOptions (e.g. sibling effort variant carries iconDetails)
  if (fam && Array.isArray(allOptions)) {
    const famHit = allOptions.find((o) => o.label && normalizeFamilyKey(o.label) === fam && pickUriForTheme(o.iconDetails));
    const hitUrl = pickUriForTheme(famHit?.iconDetails);
    if (hitUrl) return hitUrl;
  }

  // Same provider match (Gemini / Claude / OpenAI) from allOptions or live cache
  const prov = detectModelProvider(variantToken || label);
  if (prov !== 'other') {
    if (Array.isArray(allOptions)) {
      const provHit = allOptions.find((o) => o.label && !/^orchestrator\b/i.test(o.label) && detectModelProvider(o.label) === prov && pickUriForTheme(o.iconDetails));
      const hitUrl = pickUriForTheme(provHit?.iconDetails);
      if (hitUrl) return hitUrl;
    }
    const cachedProv = pickUriForTheme(harvestedUrlsByProvider.get(prov));
    if (cachedProv) return cachedProv;
  }

  return undefined;
}

/**
 * Renders the empty 14px slot used by Antigravity's `rvc` component for `Orchestrator`
 * (or rows without an official icon) so all model names line up cleanly.
 */
export function renderModelIconSpacer(size = 14): string {
  return `<span class="agy-model-brand-icon agy-model-brand-spacer" data-icon="" aria-hidden="true" style="width:${size}px;height:${size}px;"></span>`;
}

/**
 * Renders ONLY the real official Antigravity `<img>` model icon (from `iconDetails` / live DOM).
 * Never draws homemade placeholder shapes on Orchestrator or unknown models.
 */
export function renderOfficialModelIcon(
  label: string,
  size = 14,
  options?: {
    iconDetails?: OfficialModelIconDetails;
    allOptions?: ReadonlyArray<ModelOptionIconSource>;
    reserveSlot?: boolean;
  },
): string {
  const url = resolveOfficialModelIconUrl(label, options?.iconDetails, options?.allOptions);
  if (!url) {
    return options?.reserveSlot ? renderModelIconSpacer(size) : '';
  }
  const prov = detectModelProvider(label);
  return `<span class="agy-model-brand-icon" data-model-brand="${prov}" data-icon="" aria-hidden="true" style="width:${size}px;height:${size}px;"><img data-icon="" data-testid="model-selector-icon" src="${escapeAttr(url)}" alt="" aria-hidden="true" draggable="false" referrerpolicy="no-referrer" width="${size}" height="${size}" style="width:${size}px;height:${size}px;object-fit:contain;display:block;" /></span>`;
}
