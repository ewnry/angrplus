/**
 * Universal Project Icon & Emoji System for Antigravity+
 * Works identically across Codex UI, Claude UI, and Default Antigravity UI.
 * Uses official OpenAI Codex v26.1120 SVG icons + 8-color swatch palette + Emoji picker.
 */

import { CODEX_OFFICIAL_ICONS } from '../codex/icons';
import { claudeIconGlyph } from '../claude/icons';
import { ZCODE_ICONS } from '../zcode/icons';
import { t } from './i18n';

export const PROJECT_ICON_COLORS = [
  '#ececec', '#f87171', '#fb923c', '#facc15',
  '#4ade80', '#3b82f6', '#a78bfa', '#f472b6',
] as const;

export const CLAUDE_PROJECT_COLORS = [
  '#d97757', '#faf9f5', '#c6613f', '#e5a93b',
  '#5fa777', '#5b9bd5', '#9d7cd8', '#d46a8e',
] as const;

export const ZCODE_PROJECT_COLORS = [
  '#38bdf8', '#a78bfa', '#22d3ee', '#34d399',
  '#fbbf24', '#fb7185', '#e2e8f0', '#818cf8',
] as const;

export const ALL_PROJECT_COLORS: readonly string[] = [
  ...new Set<string>([...PROJECT_ICON_COLORS, ...CLAUDE_PROJECT_COLORS, ...ZCODE_PROJECT_COLORS]),
];

export const CLAUDE_PROJECT_ICONS: ReadonlyArray<{ id: string; label: string; glyph: string }> = [
  { id: 'claude:Folder', label: 'Folder', glyph: 'Folder' },
  { id: 'claude:FolderOpen', label: 'Open Folder', glyph: 'FolderOpen' },
  { id: 'claude:Code', label: 'Code', glyph: 'Code' },
  { id: 'claude:GitBranch', label: 'Branch', glyph: 'GitBranch' },
  { id: 'claude:Globe', label: 'Web', glyph: 'Globe' },
  { id: 'claude:File', label: 'File', glyph: 'File' },
  { id: 'claude:Files', label: 'Files', glyph: 'Files' },
  { id: 'claude:Home', label: 'Home', glyph: 'Home' },
  { id: 'claude:Star', label: 'Star', glyph: 'Star' },
  { id: 'claude:ExtendedThinking', label: 'Thinking', glyph: 'ExtendedThinking' },
  { id: 'claude:Settings', label: 'Settings', glyph: 'Settings' },
  { id: 'claude:Image', label: 'Media', glyph: 'Image' },
  { id: 'claude:History', label: 'History', glyph: 'History' },
  { id: 'claude:Edit', label: 'Notes', glyph: 'Edit' },
];

export const ZCODE_PROJECT_ICONS: ReadonlyArray<{ id: string; label: string; svg: string }> = [
  { id: 'zcode:folder', label: 'Folder', svg: ZCODE_ICONS.folder },
  { id: 'zcode:terminal', label: 'Terminal', svg: ZCODE_ICONS.terminal },
  { id: 'zcode:gitBranch', label: 'Git', svg: ZCODE_ICONS.gitBranch },
  { id: 'zcode:zap', label: 'Fast', svg: ZCODE_ICONS.zap },
  { id: 'zcode:brain', label: 'AI', svg: ZCODE_ICONS.brain },
  { id: 'zcode:skills', label: 'Skills', svg: ZCODE_ICONS.skills },
  { id: 'zcode:plugins', label: 'Plugins', svg: ZCODE_ICONS.plugins },
  { id: 'zcode:automations', label: 'Auto', svg: ZCODE_ICONS.automations },
  { id: 'zcode:settings', label: 'Tools', svg: ZCODE_ICONS.settings },
  { id: 'zcode:plan', label: 'Plan', svg: ZCODE_ICONS.plan },
  { id: 'zcode:agent', label: 'Agent', svg: ZCODE_ICONS.agent },
];

export const PROJECT_ICON_CATALOG: ReadonlyArray<{ id: string; label: string; svg: string }> = [
  { id: 'folder',   label: 'Folder',   svg: CODEX_OFFICIAL_ICONS.folder16 },
  { id: 'dollar',   label: 'Finance',  svg: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="6"/><path d="M9.8 5.8c-.4-.6-1-.9-1.8-.9-1 0-1.7.5-1.7 1.3 0 1.8 3.6.9 3.6 2.8 0 .8-.7 1.4-1.9 1.4-.9 0-1.6-.3-2-.9M8 4v1.1M8 10.9V12"/></svg>' },
  { id: 'doc',      label: 'Docs',     svg: CODEX_OFFICIAL_ICONS.doc16 },
  { id: 'graduation', label: 'Study',  svg: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 6.2 8 3.2l6.5 3L8 9.2 1.5 6.2Z"/><path d="M4 7.5v3.3c0 1 1.8 1.9 4 1.9s4-.9 4-1.9V7.5"/><path d="M14.5 6.4V10"/></svg>' },
  { id: 'compose',  label: 'Edit',     svg: CODEX_OFFICIAL_ICONS.compose16 },
  { id: 'nib',      label: 'Design',   svg: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="m8 2.2 4.2 5.2-1.9 5.1H5.7L3.8 7.4 8 2.2Z"/><path d="M8 2.2v5"/><circle cx="8" cy="8.1" r="1"/></svg>' },
  { id: 'code',     label: 'Code',     svg: CODEX_OFFICIAL_ICONS.code16 },
  { id: 'terminal', label: 'Terminal', svg: CODEX_OFFICIAL_ICONS.terminal16 },
  { id: 'music',    label: 'Audio',    svg: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M6.2 11.8V4.2l6.6-1.4v7.6"/><circle cx="4.5" cy="11.8" r="1.7"/><circle cx="11.1" cy="10.4" r="1.7"/></svg>' },
  { id: 'cake',     label: 'Fun',      svg: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5h10v4.3H3z"/><path d="M2.5 8.5c0-1.5 1.1-2.5 2.5-2.5h6c1.4 0 2.5 1 2.5 2.5"/><path d="M8 3.2c.6.8.6 1.5 0 2.1-.6-.6-.6-1.3 0-2.1Z"/></svg>' },
  { id: 'puzzle',   label: 'Modules',  svg: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5.5h3v-.8a1.3 1.3 0 1 1 2.6 0v.8h2.9v2.8h.8a1.3 1.3 0 1 1 0 2.6h-.8v2.6H3V5.5Z"/></svg>' },
  { id: 'palette',  label: 'UI Art',   svg: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2a6 6 0 0 0 0 12c.9 0 1.4-.6 1.4-1.3 0-.4-.2-.7-.2-1 0-.7.5-1.2 1.2-1.2H12a2 2 0 0 0 2-2.2A6 6 0 0 0 8 2Z"/><circle cx="5.2" cy="7.5" r=".7" fill="currentColor"/><circle cx="7" cy="5.2" r=".7" fill="currentColor"/><circle cx="10.2" cy="5.7" r=".7" fill="currentColor"/></svg>' },
  { id: 'health',   label: 'Monitor',  svg: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 2.5v3.7a3.2 3.2 0 0 0 6.4 0V2.5"/><path d="M7.7 9.4v1.9a2.5 2.5 0 0 0 5 0V9.5"/><circle cx="12.7" cy="8.2" r="1.2"/></svg>' },
  { id: 'plugin',   label: 'Plugin',   svg: CODEX_OFFICIAL_ICONS.plugin16 },
  { id: 'books',    label: 'Library',  svg: CODEX_OFFICIAL_ICONS.books16 },
  { id: 'briefcase',label: 'Work',     svg: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><rect x="2.2" y="5" width="11.6" height="8" rx="1.6"/><path d="M5.6 5V3.5A1.2 1.2 0 0 1 6.8 2.3h2.4a1.2 1.2 0 0 1 1.2 1.2V5"/></svg>' },
  { id: 'chart',    label: 'Metrics',  svg: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 13V9.2h2.6V13H2.5ZM6.7 13V3.2h2.6V13H6.7ZM10.9 13V6.4h2.6V13h-2.6Z"/></svg>' },
  { id: 'dumbbell', label: 'Power',    svg: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M5.2 8h5.6M3.8 5.2v5.6M12.2 5.2v5.6M2.2 6.3v3.4M13.8 6.3v3.4"/></svg>' },
  { id: 'scale',    label: 'Legal',    svg: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.5v10.5M4.5 13h7M3 5.2h10"/><path d="M3 5.2 1.8 8.8a1.7 1.7 0 0 0 2.4 0L3 5.2ZM13 5.2l-1.2 3.6a1.7 1.7 0 0 0 2.4 0L13 5.2Z"/></svg>' },
  { id: 'plane',    label: 'Deploy',   svg: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M13.8 2.2 2.2 7l4.6 1.8L8.6 13.8l5.2-11.6Z"/><path d="m6.8 8.8 3.4-3.4"/></svg>' },
  { id: 'globe',    label: 'Globe',    svg: CODEX_OFFICIAL_ICONS.globe16 },
  { id: 'branch',   label: 'Git',      svg: CODEX_OFFICIAL_ICONS.branch16 },
  { id: 'bolt',     label: 'Fast',     svg: CODEX_OFFICIAL_ICONS.bolt16 },
  { id: 'photo',    label: 'Media',    svg: CODEX_OFFICIAL_ICONS.photo16 },
  { id: 'settings', label: 'Tools',    svg: CODEX_OFFICIAL_ICONS.settings16 },
  { id: 'flask',    label: 'Lab',      svg: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2.5h4M6.8 2.5v3.3l-3.6 5.9a1.4 1.4 0 0 0 1.2 2.1h7.2a1.4 1.4 0 0 0 1.2-2.1L9.2 5.8V2.5"/><path d="M5 10.2h6"/></svg>' },
  { id: 'brain',    label: 'AI Brain', svg: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3a2.2 2.2 0 0 0-2.2 2.2c0 .4.1.8.3 1.1A2.2 2.2 0 0 0 3 8.2c0 .9.5 1.7 1.3 2-.2.4-.3.8-.3 1.2A2 2 0 0 0 6 13.5c.9 0 1.7-.6 2-1.4.3.8 1.1 1.4 2 1.4a2 2 0 0 0 2-2.1c0-.4-.1-.8-.3-1.2.8-.3 1.3-1.1 1.3-2 0-.8-.4-1.5-1.1-1.9.2-.3.3-.7.3-1.1A2.2 2.2 0 0 0 10 3c-.8 0-1.5.4-2 1.1C7.5 3.4 6.8 3 6 3Z"/><path d="M8 4.1v8"/></svg>' },
  { id: 'heart',    label: 'Favorite', svg: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13.2s-5.3-3.4-5.3-7A2.9 2.9 0 0 1 8 4.4a2.9 2.9 0 0 1 5.3 1.8c0 3.6-5.3 7-5.3 7Z"/></svg>' },
  { id: 'gift',     label: 'Release',  svg: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6.2" width="11" height="2.4" rx=".6"/><path d="M3.5 8.6v4.9h9V8.6M8 6.2v7.3"/><path d="M8 6.2H5.6a1.4 1.4 0 1 1 0-2.8C7.1 3.4 8 6.2 8 6.2Zm0 0h2.4a1.4 1.4 0 1 0 0-2.8C8.9 3.4 8 6.2 8 6.2Z"/></svg>' },
  { id: 'home',     label: 'Home',     svg: CODEX_OFFICIAL_ICONS.homeFill20 },
  { id: 'pin',      label: 'Location', svg: CODEX_OFFICIAL_ICONS.pinLocation20 },
  { id: 'calendar', label: 'Schedule', svg: CODEX_OFFICIAL_ICONS.calendar20 },
  { id: 'bell',     label: 'Alerts',   svg: CODEX_OFFICIAL_ICONS.bell20 },
];

export const PROJECT_EMOJIS: ReadonlyArray<{ emoji: string; keywords: string }> = [
  { emoji: '🚀', keywords: 'rocket launch space' },
  { emoji: '🔥', keywords: 'fire hot flame' },
  { emoji: '⚡', keywords: 'bolt fast lightning' },
  { emoji: '🧠', keywords: 'brain ai smart' },
  { emoji: '🧪', keywords: 'flask lab science test' },
  { emoji: '🎮', keywords: 'game play sbox' },
  { emoji: '🌐', keywords: 'globe web vpn net' },
  { emoji: '📁', keywords: 'folder project' },
  { emoji: '🛠️', keywords: 'tools build wrench' },
  { emoji: '🎨', keywords: 'art design ui paint' },
  { emoji: '📦', keywords: 'box package bundle' },
  { emoji: '🤖', keywords: 'robot bot agent' },
  { emoji: '✨', keywords: 'sparkle magic star' },
  { emoji: '💎', keywords: 'gem diamond crystal' },
  { emoji: '🛡️', keywords: 'shield security guard' },
  { emoji: '💻', keywords: 'laptop code dev' },
  { emoji: '📱', keywords: 'phone mobile app' },
  { emoji: '🎵', keywords: 'music audio sound' },
  { emoji: '📚', keywords: 'books docs study' },
  { emoji: '🏆', keywords: 'trophy win gold' },
  { emoji: '😀', keywords: 'smile happy face' },
  { emoji: '👍', keywords: 'thumbs up like' },
  { emoji: '❤️', keywords: 'heart love red' },
  { emoji: '🎉', keywords: 'party celebrate' },
];

export function renderProjectIconMarkup(icon?: string, color?: string): string {
  const safeColor = color && /^#[0-9a-fA-F]{3,8}$/.test(color) ? color : '#ececec';
  if (icon && icon.startsWith('emoji:')) {
    const ch = icon.slice(6).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    return `<span class="agy-proj-emoji-glyph" aria-hidden="true">${ch}</span>`;
  }
  if (icon && icon.startsWith('claude:')) {
    const glyphName = icon.slice(7);
    const markup = claudeIconGlyph(glyphName, 15);
    if (markup) return `<span class="agy-proj-svg-glyph" style="color:${safeColor}" aria-hidden="true">${markup}</span>`;
  }
  if (icon && icon.startsWith('zcode:')) {
    const zFound = ZCODE_PROJECT_ICONS.find((z) => z.id === icon);
    if (zFound) return `<span class="agy-proj-svg-glyph" style="color:${safeColor}" aria-hidden="true">${zFound.svg}</span>`;
  }
  const found = PROJECT_ICON_CATALOG.find((i) => i.id === icon) || PROJECT_ICON_CATALOG[0];
  return `<span class="agy-proj-svg-glyph" style="color:${safeColor}" aria-hidden="true">${found.svg}</span>`;
}

export type ProjectEditScope = 'all' | 'codex' | 'claude' | 'zcode';

export interface ProjectEditModalOptions {
  scope: ProjectEditScope;
  projectPath: string;
  currentName: string;
  defaultName: string;
  currentIcon?: string;
  currentColor?: string;
  folders?: string[];
  onPickFolder?: () => Promise<string | null>;
  onSave: (next: { label: string; icon: string; color: string; folders: string[] }) => Promise<void> | void;
  onDelete?: () => Promise<void> | void;
  onReset?: () => Promise<void> | void;
}

/**
 * Project Editor Modal matching Codex Desktop ("Редактировать проект" + floating Icon/Emoji popover + Source folders),
 * tailored for both Modified Default Antigravity (`scope: 'all'`) and Codex (`scope: 'codex'`), plus Claude & ZCode.
 */
export function openProjectEditModal(opts: ProjectEditModalOptions): void {
  document.getElementById('agy-proj-edit-overlay')?.remove();

  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const folderBasename = (p: string) => p.replace(/[\\/]+$/, '').split(/[\\/]/).pop() || p;
  const defaultColor = opts.scope === 'claude'
    ? CLAUDE_PROJECT_COLORS[0]
    : opts.scope === 'zcode'
      ? ZCODE_PROJECT_COLORS[0]
      : PROJECT_ICON_COLORS[0];
  const defaultIcon = opts.scope === 'claude'
    ? 'claude:Folder'
    : opts.scope === 'zcode'
      ? 'zcode:folder'
      : 'folder';

  let selectedIcon = opts.currentIcon || defaultIcon;
  let selectedColor = opts.currentColor || defaultColor;
  let activePack: 'codex' | 'claude' | 'zcode' | 'emoji' = opts.scope === 'all'
    ? (selectedIcon.startsWith('claude:') ? 'claude' : selectedIcon.startsWith('zcode:') ? 'zcode' : selectedIcon.startsWith('emoji:') ? 'emoji' : 'codex')
    : opts.scope === 'claude'
      ? 'claude'
      : opts.scope === 'zcode'
        ? 'zcode'
        : (selectedIcon.startsWith('emoji:') ? 'emoji' : 'codex');

  const initialFolders = Array.isArray(opts.folders) && opts.folders.length
    ? [...new Set(opts.folders.filter(Boolean))]
    : (opts.projectPath ? [opts.projectPath] : []);
  const foldersList = [...initialFolders];

  const colors = opts.scope === 'all'
    ? ALL_PROJECT_COLORS
    : opts.scope === 'claude'
      ? CLAUDE_PROJECT_COLORS
      : opts.scope === 'zcode'
        ? ZCODE_PROJECT_COLORS
        : PROJECT_ICON_COLORS;

  const tabs: Array<{ id: 'codex' | 'claude' | 'zcode' | 'emoji'; label: string }> = opts.scope === 'all'
    ? [
        { id: 'emoji', label: 'Эмодзи' },
        { id: 'codex', label: 'Значки' },
        { id: 'claude', label: 'Claude' },
        { id: 'zcode', label: 'ZCode' },
      ]
    : opts.scope === 'codex'
      ? [
          { id: 'emoji', label: 'Эмодзи' },
          { id: 'codex', label: 'Значки' },
        ]
      : [
          { id: 'emoji', label: 'Эмодзи' },
          { id: opts.scope === 'claude' ? 'claude' : 'zcode', label: 'Значки' },
        ];

  const isClaude = opts.scope === 'claude';
  const overlay = document.createElement('div');
  overlay.id = 'agy-proj-edit-overlay';
  overlay.className = `agy-cx-modal-overlay agy-pe-scope-${opts.scope}`;
  overlay.innerHTML = `
    <div class="agy-pe-modal" role="dialog" aria-modal="true" aria-label="${isClaude ? 'Project Settings' : 'Редактировать проект'}" data-edit-scope="${opts.scope}">
      <div class="agy-pe-hdr">
        <h3>${isClaude ? 'Project Settings' : 'Редактировать проект'}</h3>
        <button type="button" class="agy-pe-close" aria-label="Close">✕</button>
      </div>
      <div class="agy-pe-name-row">
        <button type="button" class="agy-pe-icon-btn" id="agy-pe-icon-btn" aria-label="Выбрать значок" aria-expanded="false">
          <span class="agy-pe-preview" id="agy-pe-preview">${renderProjectIconMarkup(selectedIcon, selectedColor)}</span>
        </button>
        <input type="text" class="agy-pe-input" id="agy-pe-name" value="${esc(opts.currentName || opts.defaultName)}" placeholder="${esc(opts.defaultName)}" />
      </div>

      <div class="agy-pe-popover" id="agy-pe-icon-popover" hidden>
        <div class="agy-pe-pop-top">
          <div class="agy-pe-tabs" id="agy-pe-tabs">
            ${tabs.map((tb) => `<button type="button" class="agy-pe-tab${activePack === tb.id ? ' active' : ''}" data-pack="${tb.id}">${esc(tb.label)}</button>`).join('')}
          </div>
          <button type="button" class="agy-pe-clear-btn" id="agy-pe-clear">${isClaude ? 'Reset' : 'Очистить'}</button>
        </div>
        <div class="agy-pe-search-wrap">
          <span class="agy-pe-search-ico" aria-hidden="true">${CODEX_OFFICIAL_ICONS.search16}</span>
          <input type="search" class="agy-pe-search" id="agy-pe-search" placeholder="${isClaude ? 'Search icons' : 'Поиск значков'}" />
        </div>
        <div class="agy-pe-colors" id="agy-pe-colors">
          ${colors.map((c) => `<button type="button" class="agy-pe-swatch${selectedColor.toLowerCase() === c.toLowerCase() ? ' active' : ''}" data-color="${c}" title="${c}" style="background:${c};"></button>`).join('')}
        </div>
        <div class="agy-pe-grid" id="agy-pe-grid"></div>
      </div>

      <div class="agy-pe-sec-label">${isClaude ? 'Source folders' : 'Исходные папки'}</div>
      <div class="agy-pe-folders-card" id="agy-pe-folders-card">
        <div class="agy-pe-folders-list" id="agy-pe-folders-list"></div>
        <button type="button" class="agy-pe-folder-add" id="agy-pe-add-folder">
          <span class="agy-pe-folder-ico" aria-hidden="true">${CODEX_OFFICIAL_ICONS.folderPlus16}</span>
          <span>${isClaude ? 'Add folder' : 'Добавить папку'}</span>
        </button>
      </div>

      <div class="agy-pe-footer">
        <button type="button" class="agy-pe-btn-danger" id="agy-pe-delete">${isClaude ? 'Delete Project' : 'Удалить локальный проект'}</button>
        <div class="agy-pe-footer-right">
          <button type="button" class="agy-pe-btn-ghost" id="agy-pe-cancel">${isClaude ? 'Cancel' : 'Отмена'}</button>
          <button type="button" class="agy-pe-btn-primary" id="agy-pe-save">${isClaude ? 'Save' : 'Сохранить'}</button>
        </div>
      </div>
    </div>
  `;
  document.body.append(overlay);

  const modalEl = overlay.querySelector<HTMLElement>('.agy-pe-modal')!;
  const previewEl = overlay.querySelector<HTMLElement>('#agy-pe-preview')!;
  const iconBtn = overlay.querySelector<HTMLButtonElement>('#agy-pe-icon-btn')!;
  const popoverEl = overlay.querySelector<HTMLElement>('#agy-pe-icon-popover')!;
  const colorsEl = overlay.querySelector<HTMLElement>('#agy-pe-colors')!;
  const searchInput = overlay.querySelector<HTMLInputElement>('#agy-pe-search')!;
  const nameInput = overlay.querySelector<HTMLInputElement>('#agy-pe-name')!;
  const gridEl = overlay.querySelector<HTMLElement>('#agy-pe-grid')!;
  const foldersListEl = overlay.querySelector<HTMLElement>('#agy-pe-folders-list')!;

  const updatePreview = () => {
    previewEl.innerHTML = renderProjectIconMarkup(selectedIcon, selectedColor);
  };

  const renderFolders = () => {
    foldersListEl.innerHTML = '';
    for (let i = 0; i < foldersList.length; i++) {
      const f = foldersList[i];
      const row = document.createElement('div');
      row.className = 'agy-pe-folder-row';
      row.innerHTML = `
        <span class="agy-pe-folder-ico" aria-hidden="true">${CODEX_OFFICIAL_ICONS.folder16}</span>
        <span class="agy-pe-folder-name" title="${esc(f)}">${esc(folderBasename(f))}</span>
        <button type="button" class="agy-pe-folder-del" aria-label="Убрать папку">×</button>
      `;
      row.querySelector('.agy-pe-folder-del')?.addEventListener('click', (ev) => {
        ev.stopPropagation();
        foldersList.splice(i, 1);
        renderFolders();
      });
      foldersListEl.append(row);
    }
  };

  const renderGrid = () => {
    const q = searchInput.value.trim().toLowerCase();
    colorsEl.style.display = activePack === 'emoji' ? 'none' : 'flex';
    searchInput.placeholder = activePack === 'emoji' ? (isClaude ? 'Search emojis' : 'Поиск эмодзи') : (isClaude ? 'Search icons' : 'Поиск значков');

    if (activePack === 'codex') {
      const items = PROJECT_ICON_CATALOG.filter((ic) => !q || ic.label.toLowerCase().includes(q) || ic.id.includes(q));
      gridEl.innerHTML = items.map((ic) =>
        `<button type="button" class="agy-pe-cell${selectedIcon === ic.id ? ' active' : ''}" data-icon="${ic.id}" title="${ic.label}" style="color:${selectedColor};">${ic.svg}</button>`,
      ).join('');
    } else if (activePack === 'claude') {
      const items = CLAUDE_PROJECT_ICONS.filter((ic) => !q || ic.label.toLowerCase().includes(q) || ic.id.toLowerCase().includes(q));
      gridEl.innerHTML = items.map((ic) =>
        `<button type="button" class="agy-pe-cell${selectedIcon === ic.id ? ' active' : ''}" data-icon="${ic.id}" title="${ic.label}" style="color:${selectedColor};">${claudeIconGlyph(ic.glyph, 16)}</button>`,
      ).join('');
    } else if (activePack === 'zcode') {
      const items = ZCODE_PROJECT_ICONS.filter((ic) => !q || ic.label.toLowerCase().includes(q) || ic.id.toLowerCase().includes(q));
      gridEl.innerHTML = items.map((ic) =>
        `<button type="button" class="agy-pe-cell${selectedIcon === ic.id ? ' active' : ''}" data-icon="${ic.id}" title="${ic.label}" style="color:${selectedColor};">${ic.svg}</button>`,
      ).join('');
    } else {
      const items = PROJECT_EMOJIS.filter((em) => !q || em.keywords.includes(q));
      gridEl.innerHTML = items.map((em) =>
        `<button type="button" class="agy-pe-cell emoji${selectedIcon === `emoji:${em.emoji}` ? ' active' : ''}" data-icon="emoji:${em.emoji}" title="${em.keywords}">${em.emoji}</button>`,
      ).join('');
    }
    gridEl.querySelectorAll<HTMLButtonElement>('.agy-pe-cell').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        selectedIcon = btn.dataset.icon || selectedIcon;
        gridEl.querySelectorAll('.agy-pe-cell').forEach((b) => b.classList.toggle('active', b === btn));
        updatePreview();
      });
    });
  };

  renderFolders();
  renderGrid();

  const togglePopover = (open?: boolean) => {
    const nextOpen = typeof open === 'boolean' ? open : popoverEl.hidden;
    popoverEl.hidden = !nextOpen;
    iconBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
    if (nextOpen) {
      setTimeout(() => searchInput.focus(), 10);
    }
  };

  iconBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    togglePopover();
  });

  modalEl.addEventListener('click', (ev) => {
    const tNode = ev.target as Node;
    if (!popoverEl.hidden && !popoverEl.contains(tNode) && !iconBtn.contains(tNode)) {
      togglePopover(false);
    }
  });

  searchInput.addEventListener('input', renderGrid);

  overlay.querySelector('#agy-pe-clear')?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    selectedIcon = defaultIcon;
    selectedColor = defaultColor;
    overlay.querySelectorAll('.agy-pe-swatch').forEach((b) => b.classList.toggle('active', (b as HTMLElement).dataset.color?.toLowerCase() === defaultColor.toLowerCase()));
    updatePreview();
    renderGrid();
  });

  overlay.querySelectorAll<HTMLButtonElement>('.agy-pe-swatch').forEach((sw) => {
    sw.addEventListener('click', (ev) => {
      ev.stopPropagation();
      selectedColor = sw.dataset.color || selectedColor;
      overlay.querySelectorAll('.agy-pe-swatch').forEach((b) => b.classList.toggle('active', b === sw));
      updatePreview();
      renderGrid();
    });
  });

  overlay.querySelectorAll<HTMLButtonElement>('.agy-pe-tab').forEach((tb) => {
    tb.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const nextPack = tb.dataset.pack as 'codex' | 'claude' | 'zcode' | 'emoji';
      if (!nextPack) return;
      activePack = nextPack;
      overlay.querySelectorAll('.agy-pe-tab').forEach((b) => b.classList.toggle('active', b === tb));
      renderGrid();
    });
  });

  overlay.querySelector('#agy-pe-add-folder')?.addEventListener('click', async () => {
    const picked = await opts.onPickFolder?.();
    if (picked && !foldersList.some((x) => x.toLowerCase() === picked.toLowerCase())) {
      foldersList.push(picked);
      renderFolders();
    }
  });

  const close = () => {
    document.removeEventListener('keydown', onKey);
    overlay.remove();
  };
  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') {
      if (!popoverEl.hidden) togglePopover(false);
      else close();
    } else if (ev.key === 'Enter' && document.activeElement === nameInput) {
      ev.preventDefault();
      overlay.querySelector<HTMLButtonElement>('#agy-pe-save')?.click();
    }
  };
  document.addEventListener('keydown', onKey);

  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  overlay.querySelector('.agy-pe-close')?.addEventListener('click', close);
  overlay.querySelector('#agy-pe-cancel')?.addEventListener('click', close);
  overlay.querySelector('#agy-pe-delete')?.addEventListener('click', async () => {
    await (opts.onDelete ? opts.onDelete() : opts.onReset?.());
    close();
  });
  overlay.querySelector('#agy-pe-save')?.addEventListener('click', async () => {
    const label = nameInput.value.trim();
    await opts.onSave({
      label: label === opts.defaultName ? '' : label,
      icon: selectedIcon,
      color: selectedColor,
      folders: foldersList,
    });
    close();
  });

  nameInput.focus();
  nameInput.select();
}

export interface CreateProjectModalCallbacks {
  onPickFolder: () => Promise<string | null>;
  onCreate: (opts: { name: string; parentDir: string; icon: string; color: string }) => Promise<{ ok: boolean; error?: string }>;
}

export function openCodexCreateProjectModal(cb: CreateProjectModalCallbacks): void {
  document.getElementById('agy-cx-create-proj-overlay')?.remove();

  let selectedIcon = 'folder';
  let selectedColor: string = PROJECT_ICON_COLORS[0];
  let pickedFolder = '';
  let pickerTab: 'icons' | 'emoji' = 'icons';

  const overlay = document.createElement('div');
  overlay.id = 'agy-cx-create-proj-overlay';
  overlay.className = 'agy-cx-modal-overlay';
  overlay.innerHTML = `
    <div class="agy-cx-create-modal" role="dialog" aria-modal="true" aria-label="${t('createProject')}">
      <div class="agy-cx-cm-hdr">
        <h3>${t('createProject')}</h3>
        <button type="button" class="agy-cx-cm-close" aria-label="Close">✕</button>
      </div>
      <div class="agy-cx-cm-name-row">
        <button type="button" class="agy-cx-cm-icon-trigger" id="agy-cm-icon-btn" title="${t('iconsTab')}">
          ${renderProjectIconMarkup(selectedIcon, selectedColor)}
        </button>
        <input type="text" class="agy-cx-cm-input" id="agy-cm-name" placeholder="${t('projectName')}" />
      </div>
      <div class="agy-cx-cm-sec-lbl">${t('sourceFolders')}</div>
      <div class="agy-cx-cm-drop">
        <div class="agy-cx-cm-drop-sub" id="agy-cm-folder-lbl">Add a folder on <strong>this computer</strong></div>
        <button type="button" class="agy-cx-cm-add-btn" id="agy-cm-add-folder">${CODEX_OFFICIAL_ICONS.folderPlus16}<span>${t('addFolder')}</span></button>
      </div>
      <div class="agy-cx-cm-err" id="agy-cm-err"></div>
      <div class="agy-cx-cm-footer">
        <button type="button" class="agy-cx-cm-cancel">${t('cancel')}</button>
        <button type="button" class="agy-cx-cm-submit" id="agy-cm-submit">${t('createProject')}</button>
      </div>
    </div>
  `;
  document.body.append(overlay);

  const modal = overlay.querySelector<HTMLElement>('.agy-cx-create-modal')!;
  const iconBtn = overlay.querySelector<HTMLButtonElement>('#agy-cm-icon-btn')!;
  const nameInput = overlay.querySelector<HTMLInputElement>('#agy-cm-name')!;
  const folderLbl = overlay.querySelector<HTMLElement>('#agy-cm-folder-lbl')!;
  const errEl = overlay.querySelector<HTMLElement>('#agy-cm-err')!;
  const submitBtn = overlay.querySelector<HTMLButtonElement>('#agy-cm-submit')!;

  let pickerPop: HTMLDivElement | null = null;
  const closePicker = () => { pickerPop?.remove(); pickerPop = null; };
  const closeAll = () => { closePicker(); overlay.remove(); };

  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeAll(); });
  overlay.querySelector('.agy-cx-cm-close')?.addEventListener('click', closeAll);
  overlay.querySelector('.agy-cx-cm-cancel')?.addEventListener('click', closeAll);

  const refreshIconTrigger = () => {
    iconBtn.innerHTML = renderProjectIconMarkup(selectedIcon, selectedColor);
  };

  const openIconPicker = () => {
    if (pickerPop) { closePicker(); return; }
    pickerPop = document.createElement('div');
    pickerPop.className = 'agy-cx-icon-picker';
    pickerPop.innerHTML = `
      <div class="agy-cx-ip-tabs">
        <button type="button" class="agy-cx-ip-tab" data-tab="emoji">${t('emojiTab')}</button>
        <button type="button" class="agy-cx-ip-tab" data-tab="icons">${t('iconsTab')}</button>
      </div>
      <input type="search" class="agy-cx-ip-search" placeholder="${t('searchIcons')}" />
      <div class="agy-cx-ip-colors"></div>
      <div class="agy-cx-ip-grid"></div>
    `;
    modal.append(pickerPop);

    const searchInp = pickerPop.querySelector<HTMLInputElement>('.agy-cx-ip-search')!;
    const colorsRow = pickerPop.querySelector<HTMLElement>('.agy-cx-ip-colors')!;
    const grid = pickerPop.querySelector<HTMLElement>('.agy-cx-ip-grid')!;

    const renderPicker = () => {
      if (!pickerPop) return;
      pickerPop.querySelectorAll<HTMLButtonElement>('.agy-cx-ip-tab').forEach((b) => {
        b.classList.toggle('active', b.dataset.tab === pickerTab);
      });
      searchInp.placeholder = pickerTab === 'icons' ? t('searchIcons') : t('searchEmojis');
      colorsRow.style.display = pickerTab === 'icons' ? 'flex' : 'none';
      colorsRow.innerHTML = '';
      if (pickerTab === 'icons') {
        for (const c of PROJECT_ICON_COLORS) {
          const sw = document.createElement('button');
          sw.type = 'button';
          sw.className = `agy-cx-ip-swatch ${selectedColor === c ? 'active' : ''}`;
          sw.style.background = c;
          sw.addEventListener('click', (ev) => {
            ev.stopPropagation();
            selectedColor = c;
            refreshIconTrigger();
            renderPicker();
          });
          colorsRow.append(sw);
        }
      }
      grid.innerHTML = '';
      const q = searchInp.value.trim().toLowerCase();
      if (pickerTab === 'icons') {
        for (const item of PROJECT_ICON_CATALOG) {
          if (q && !item.label.toLowerCase().includes(q) && !item.id.includes(q)) continue;
          const cell = document.createElement('button');
          cell.type = 'button';
          cell.className = `agy-cx-ip-cell ${selectedIcon === item.id ? 'active' : ''}`;
          cell.title = item.label;
          cell.style.color = selectedColor;
          cell.innerHTML = item.svg;
          cell.addEventListener('click', (ev) => {
            ev.stopPropagation();
            selectedIcon = item.id;
            refreshIconTrigger();
            closePicker();
          });
          grid.append(cell);
        }
      } else {
        for (const item of PROJECT_EMOJIS) {
          if (q && !item.keywords.includes(q)) continue;
          const cell = document.createElement('button');
          cell.type = 'button';
          cell.className = `agy-cx-ip-cell emoji ${selectedIcon === 'emoji:' + item.emoji ? 'active' : ''}`;
          cell.textContent = item.emoji;
          cell.addEventListener('click', (ev) => {
            ev.stopPropagation();
            selectedIcon = 'emoji:' + item.emoji;
            refreshIconTrigger();
            closePicker();
          });
          grid.append(cell);
        }
      }
    };

    pickerPop.querySelectorAll<HTMLButtonElement>('.agy-cx-ip-tab').forEach((b) => {
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        pickerTab = b.dataset.tab === 'emoji' ? 'emoji' : 'icons';
        searchInp.value = '';
        renderPicker();
      });
    });
    searchInp.addEventListener('input', renderPicker);
    renderPicker();
  };

  iconBtn.addEventListener('click', (ev) => { ev.stopPropagation(); openIconPicker(); });

  overlay.querySelector('#agy-cm-add-folder')?.addEventListener('click', async () => {
    const picked = await cb.onPickFolder();
    if (picked) {
      pickedFolder = picked;
      folderLbl.textContent = picked;
      if (!nameInput.value.trim()) {
        const base = picked.replace(/[\\/]+$/, '').split(/[\\/]/).pop() || '';
        if (base) nameInput.value = base;
      }
    }
  });

  submitBtn.addEventListener('click', async () => {
    const name = nameInput.value.trim();
    if (!name) { errEl.textContent = 'Enter a project name'; nameInput.focus(); return; }
    submitBtn.disabled = true;
    errEl.textContent = '';
    const res = await cb.onCreate({ name, parentDir: pickedFolder, icon: selectedIcon, color: selectedColor });
    if (res.ok) {
      closeAll();
    } else {
      errEl.textContent = res.error || 'Could not create project';
      submitBtn.disabled = false;
    }
  });

  setTimeout(() => nameInput.focus(), 15);
}

export const UNIVERSAL_PROJECT_ICONS_CSS = `
/* ─── Universal Project Icon Badges (Default Antigravity + Codex + Claude) ── */
.agy-proj-svg-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  flex: none;
}
.agy-proj-svg-glyph svg {
  width: 16px !important;
  height: 16px !important;
  display: block;
}
.agy-proj-emoji-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  font-size: 14.5px;
  line-height: 1;
  flex: none;
}
body:not(.agy-theme-codex):not(.agy-theme-claude) [data-testid="project-header"]:has(.agy-project-badge) [data-testid="project-header-icon"] {
  display: none !important;
}
body:not(.agy-theme-codex):not(.agy-theme-claude) [data-testid="project-header"] .agy-project-badge {
  display: inline-flex !important;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  margin-right: 6px;
  background: transparent !important;
  border: none !important;
  padding: 0 !important;
  flex: none;
}
body:not(.agy-theme-codex):not(.agy-theme-claude) [data-testid="project-header"]:has(.agy-project-badge) > div > div > svg:first-of-type {
  display: none !important;
}

/* ─── Codex Create Project Modal + Icon/Emoji Picker (Images 1–3) ─────── */
.agy-cx-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 10090;
  background: rgba(0, 0, 0, 0.56);
  display: flex;
  align-items: center;
  justify-content: center;
  animation: codex-motion-fade-in 0.14s ease both;
}
.agy-cx-create-modal {
  position: relative;
  width: 460px;
  max-width: calc(100vw - 32px);
  background: #212121;
  border: 1px solid rgba(252, 252, 252, 0.084);
  border-radius: 20px;
  padding: 20px 22px 18px;
  box-shadow: 0 20px 56px rgba(0, 0, 0, 0.65);
  color: #fcfcfc;
  font-family: 'OpenAISans', system-ui, -apple-system, sans-serif;
}
.agy-cx-cm-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}
.agy-cx-cm-hdr h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -0.015em;
}
.agy-cx-cm-close {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: rgba(252, 252, 252, 0.6);
  cursor: pointer;
}
.agy-cx-cm-close:hover { background: rgba(255, 255, 255, 0.08); color: #fff; }
.agy-cx-cm-name-row {
  display: flex;
  align-items: center;
  border: 1px solid rgba(252, 252, 252, 0.14);
  border-radius: 12px;
  background: #1a1a1a;
  overflow: hidden;
  transition: border-color 0.14s ease, box-shadow 0.14s ease;
}
.agy-cx-cm-name-row:focus-within {
  border-color: #0285ff;
  box-shadow: 0 0 0 1px #0285ff;
}
.agy-cx-cm-icon-trigger {
  width: 42px;
  height: 40px;
  border: none;
  border-right: 1px solid rgba(252, 252, 252, 0.10);
  background: transparent;
  color: #ececec;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex: none;
}
.agy-cx-cm-icon-trigger:hover { background: rgba(255, 255, 255, 0.06); }
.agy-cx-cm-input {
  flex: 1 1 auto;
  height: 40px;
  padding: 0 12px;
  border: none;
  outline: none;
  background: transparent;
  color: #fcfcfc;
  font-size: 14px;
}
.agy-cx-cm-sec-lbl {
  margin: 16px 0 8px;
  font-size: 12.5px;
  font-weight: 600;
  color: #ececec;
}
.agy-cx-cm-drop {
  border: 1px solid rgba(252, 252, 252, 0.084);
  border-radius: 14px;
  background: #1a1a1a;
  padding: 22px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  text-align: center;
}
.agy-cx-cm-drop-sub {
  font-size: 13px;
  color: rgba(252, 252, 252, 0.65);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.agy-cx-cm-add-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 14px;
  border-radius: 999px;
  border: 1px solid rgba(252, 252, 252, 0.10);
  background: #2a2a2a;
  color: #fcfcfc;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}
.agy-cx-cm-add-btn:hover { background: #333333; }
.agy-cx-cm-err {
  min-height: 16px;
  margin-top: 8px;
  font-size: 12px;
  color: #f87171;
}
.agy-cx-cm-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 10px;
}
.agy-cx-cm-cancel {
  height: 36px;
  padding: 0 14px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: rgba(252, 252, 252, 0.72);
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
}
.agy-cx-cm-cancel:hover { background: rgba(255, 255, 255, 0.06); color: #fff; }
.agy-cx-cm-submit {
  height: 36px;
  padding: 0 18px;
  border: none;
  border-radius: 999px;
  background: #fcfcfc;
  color: #111111;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
}
.agy-cx-cm-submit:hover { background: #e8e8e8; }
.agy-cx-icon-picker {
  position: absolute;
  left: 20px;
  top: 104px;
  width: 288px;
  background: #212121;
  border: 1px solid rgba(252, 252, 252, 0.10);
  border-radius: 16px;
  padding: 10px;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.68);
  z-index: 10;
}
.agy-cx-ip-tabs {
  display: inline-flex;
  gap: 4px;
  margin-bottom: 8px;
}
.agy-cx-ip-tab {
  height: 28px;
  padding: 0 12px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: rgba(252, 252, 252, 0.58);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
}
.agy-cx-ip-tab.active {
  background: #2f2f2f;
  color: #fcfcfc;
}
.agy-cx-ip-search {
  width: 100%;
  height: 32px;
  padding: 0 10px;
  margin-bottom: 10px;
  border: 1px solid rgba(252, 252, 252, 0.10);
  border-radius: 8px;
  background: #181818;
  color: #fcfcfc;
  font-size: 12.5px;
  outline: none;
  box-sizing: border-box;
}
.agy-cx-ip-colors {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
  padding: 0 2px;
}
.agy-cx-ip-swatch {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  border: 2px solid transparent;
  cursor: pointer;
  padding: 0;
}
.agy-cx-ip-swatch.active {
  box-shadow: 0 0 0 2px #212121, 0 0 0 3.5px #fcfcfc;
}
.agy-cx-ip-grid {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 4px;
  max-height: 152px;
  overflow-y: auto;
}
.agy-cx-ip-cell {
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 8px;
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
}
.agy-cx-ip-cell.emoji { font-size: 17px; }
.agy-cx-ip-cell:hover,
.agy-cx-ip-cell.active { background: rgba(255, 255, 255, 0.10); }

/* Claude Desktop warm CDS surface adaptation for Create Project modal */
body.agy-theme-claude .agy-cx-create-modal,
body.agy-theme-claude .agy-cx-icon-picker {
  background: var(--cds-surface-3, #262624);
  border-color: var(--cds-border-default, rgba(222, 220, 209, 0.14));
  color: var(--cds-text-primary, #faf9f5);
  font-family: 'AnthropicSans', system-ui, sans-serif;
}
body.agy-theme-claude .agy-cx-cm-name-row,
body.agy-theme-claude .agy-cx-cm-drop,
body.agy-theme-claude .agy-cx-ip-search {
  background: var(--cds-surface-2, #1f1e1d);
  color: var(--cds-text-primary, #faf9f5);
}
body.agy-theme-claude .agy-cx-cm-name-row:focus-within {
  border-color: var(--cds-accent-primary, #d97757);
  box-shadow: 0 0 0 1px var(--cds-accent-primary, #d97757);
}
body.agy-theme-claude .agy-cx-cm-submit {
  background: var(--cds-text-primary, #faf9f5);
  color: var(--cds-surface-0, #141413);
}
body.agy-theme-codex .agy-cx-create-modal,
body.agy-theme-codex .agy-cx-icon-picker {
  background: var(--cx-bg-popover, #212121);
  border-color: var(--cx-card-border, rgba(255, 255, 255, 0.12));
  color: var(--cx-text, #fcfcfc);
}
body.agy-theme-codex :is(.agy-cx-cm-name-row, .agy-cx-cm-drop, .agy-cx-ip-search) {
  background: var(--cx-bg-surface, #191919);
  color: var(--cx-text, #fcfcfc);
  border-color: var(--cx-border, rgba(255, 255, 255, 0.1));
}
body.agy-theme-codex .agy-cx-cm-submit {
  background: var(--cx-text, #fcfcfc);
  color: var(--cx-bg-main, #111111);
}
`;
