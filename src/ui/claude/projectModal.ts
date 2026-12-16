/**
 * Authentic Claude Desktop v4.29.0.0 2-Step "Create a new project" Wizard
 * Reverse-engineered directly from ion-dist.asar:
 *  - Step 1 (Start from scratch vs Use an existing folder): c17beaa76-B6rgOs-Q.js
 *  - Step 2 (Name + Local folder + Instructions -> CLAUDE.md): c259d3b84-BNhVT4LQ.js
 *  - Official Anthropic icon font (Anthropicons-Variable): c0f671921-cvFTkbeX.woff2
 */

import { claudeIconGlyph } from './icons';
import { PROJECT_ICON_CATALOG, PROJECT_ICON_COLORS, renderProjectIconMarkup } from '../shared/projectIcons';

export interface ClaudeProjectModalCallbacks {
  onPickFolder: () => Promise<string | null>;
  onCreate: (opts: {
    mode: 'scratch' | 'existing';
    name: string;
    folderPath: string;
    instructions: string;
    icon?: string;
    color?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

export function openClaudeCreateProjectModal(cb: ClaudeProjectModalCallbacks): void {
  document.getElementById('agy-cl-create-proj-overlay')?.remove();

  let step: 'choose' | 'form' = 'choose';
  let mode: 'scratch' | 'existing' = 'scratch';
  let folderPath = '';
  let selectedIcon = PROJECT_ICON_CATALOG[0]?.id || 'folder';
  let selectedColor: string = PROJECT_ICON_COLORS[0] || '#d97757';

  const overlay = document.createElement('div');
  overlay.id = 'agy-cl-create-proj-overlay';
  overlay.className = 'agy-cl-modal-overlay';
  const dialog = document.createElement('div');
  dialog.className = 'agy-cl-proj-modal';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'Create a new project');
  overlay.append(dialog);
  document.body.append(overlay);

  const close = () => overlay.remove();
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

  const render = () => {
    if (step === 'choose') {
      dialog.innerHTML = `
        <div class="agy-cl-pm-hdr">
          <h3>Create a new project</h3>
          <button type="button" class="agy-cl-pm-close" aria-label="Close">✕</button>
        </div>
        <p class="agy-cl-pm-sub">A dedicated place for ongoing work, where context builds over time. Files and instructions stay in a folder on your computer.</p>
        <div class="agy-cl-pm-cards">
          <button type="button" class="agy-cl-pm-card" data-mode="scratch">
            <span class="agy-cl-pm-card-ico">${claudeIconGlyph('Add', 18, true)}</span>
            <span class="agy-cl-pm-card-body">
              <strong>Start from scratch</strong>
              <span>Set up a new folder with instructions and files.</span>
            </span>
          </button>
          <button type="button" class="agy-cl-pm-card" data-mode="existing">
            <span class="agy-cl-pm-card-ico">${claudeIconGlyph('FolderOpen', 18)}</span>
            <span class="agy-cl-pm-card-body">
              <strong>Use an existing folder</strong>
              <span>Give Claude a folder you already work from.</span>
            </span>
          </button>
        </div>
      `;
      dialog.querySelector('.agy-cl-pm-close')?.addEventListener('click', close);
      dialog.querySelectorAll<HTMLButtonElement>('.agy-cl-pm-card').forEach((card) => {
        card.addEventListener('click', async () => {
          mode = card.dataset.mode === 'existing' ? 'existing' : 'scratch';
          if (mode === 'existing') {
            const picked = await cb.onPickFolder();
            if (picked) folderPath = picked;
          }
          step = 'form';
          render();
        });
      });
      return;
    }

    const defaultName = folderPath ? (folderPath.replace(/[\\/]+$/, '').split(/[\\/]/).pop() || '') : '';
    dialog.innerHTML = `
      <div class="agy-cl-pm-hdr">
        <h3>${mode === 'scratch' ? 'Start a new project' : 'Use an existing folder'}</h3>
        <button type="button" class="agy-cl-pm-close" aria-label="Close">✕</button>
      </div>
      <div class="agy-cl-pm-field">
        <label for="agy-cl-pm-name">Name</label>
        <input id="agy-cl-pm-name" type="text" class="agy-cl-pm-input" placeholder="Project name" value="${defaultName.replace(/"/g, '&quot;')}" />
      </div>
      <div class="agy-cl-pm-field">
        <label>Local folder</label>
        <div class="agy-cl-pm-folder-row">
          <span class="agy-cl-pm-folder-path" id="agy-cl-pm-folder-txt">${folderPath ? `${claudeIconGlyph('Folder', 15)}<span></span>` : '<span class="muted">Select a folder...</span>'}</span>
          <button type="button" class="agy-cl-pm-ghost" id="agy-cl-pm-pick">${folderPath ? 'Change' : 'Choose folder'}</button>
        </div>
      </div>
      <div class="agy-cl-pm-field">
        <label>Icon &amp; color</label>
        <div class="agy-cl-pm-appear">
          <span class="agy-cl-pm-preview" id="agy-cl-pm-preview">${renderProjectIconMarkup(selectedIcon, selectedColor)}</span>
          <div class="agy-cl-pm-colors">
            ${PROJECT_ICON_COLORS.map((hex) => `<button type="button" class="agy-cl-pm-color-dot${selectedColor === hex ? ' active' : ''}" data-color="${hex}" title="${hex}" style="background:${hex};"></button>`).join('')}
          </div>
        </div>
        <div class="agy-cl-pm-icons">
          ${PROJECT_ICON_CATALOG.map((ic) => `<button type="button" class="agy-cl-pm-ico-btn${selectedIcon === ic.id ? ' active' : ''}" data-icon="${ic.id}" title="${ic.label}">${ic.svg}</button>`).join('')}
        </div>
      </div>
      <div class="agy-cl-pm-field">
        <label for="agy-cl-pm-inst">Instructions</label>
        <textarea id="agy-cl-pm-inst" class="agy-cl-pm-textarea" rows="3" placeholder="Tell Claude how to work in this project (optional)"></textarea>
      </div>
      <div class="agy-cl-pm-err" id="agy-cl-pm-err"></div>
      <div class="agy-cl-pm-footer">
        <button type="button" class="agy-cl-pm-ghost" id="agy-cl-pm-back">Back</button>
        <div style="display:flex;gap:8px;">
          <button type="button" class="agy-cl-pm-ghost" id="agy-cl-pm-cancel">Cancel</button>
          <button type="button" class="agy-cl-pm-primary" id="agy-cl-pm-submit">Create project</button>
        </div>
      </div>
    `;
    const folderTxtSpan = dialog.querySelector<HTMLElement>('#agy-cl-pm-folder-txt span:last-child');
    if (folderPath && folderTxtSpan) folderTxtSpan.textContent = folderPath;

    const nameInp = dialog.querySelector<HTMLInputElement>('#agy-cl-pm-name')!;
    const instInp = dialog.querySelector<HTMLTextAreaElement>('#agy-cl-pm-inst')!;
    const errEl = dialog.querySelector<HTMLElement>('#agy-cl-pm-err')!;
    const submitBtn = dialog.querySelector<HTMLButtonElement>('#agy-cl-pm-submit')!;

    dialog.querySelector('.agy-cl-pm-close')?.addEventListener('click', close);
    dialog.querySelector('#agy-cl-pm-cancel')?.addEventListener('click', close);
    dialog.querySelector('#agy-cl-pm-back')?.addEventListener('click', () => { step = 'choose'; render(); });
    dialog.querySelector('#agy-cl-pm-pick')?.addEventListener('click', async () => {
      const picked = await cb.onPickFolder();
      if (picked) {
        folderPath = picked;
        if (!nameInp.value.trim()) {
          const base = picked.replace(/[\\/]+$/, '').split(/[\\/]/).pop() || '';
          if (base) nameInp.value = base;
        }
        render();
      }
    });
    dialog.querySelectorAll<HTMLButtonElement>('.agy-cl-pm-color-dot').forEach((dot) => {
      dot.addEventListener('click', () => {
        selectedColor = dot.dataset.color || selectedColor;
        dialog.querySelectorAll('.agy-cl-pm-color-dot').forEach((d) => d.classList.toggle('active', d === dot));
        const prev = dialog.querySelector<HTMLElement>('#agy-cl-pm-preview');
        if (prev) prev.innerHTML = renderProjectIconMarkup(selectedIcon, selectedColor);
      });
    });
    dialog.querySelectorAll<HTMLButtonElement>('.agy-cl-pm-ico-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedIcon = btn.dataset.icon || selectedIcon;
        dialog.querySelectorAll('.agy-cl-pm-ico-btn').forEach((b) => b.classList.toggle('active', b === btn));
        const prev = dialog.querySelector<HTMLElement>('#agy-cl-pm-preview');
        if (prev) prev.innerHTML = renderProjectIconMarkup(selectedIcon, selectedColor);
      });
    });
    submitBtn.addEventListener('click', async () => {
      const name = nameInp.value.trim();
      if (!name) { errEl.textContent = 'Enter a project name.'; nameInp.focus(); return; }
      submitBtn.disabled = true;
      errEl.textContent = '';
      const res = await cb.onCreate({
        mode,
        name,
        folderPath,
        instructions: instInp.value.trim(),
        icon: selectedIcon,
        color: selectedColor,
      });
      if (res.ok) close();
      else {
        errEl.textContent = res.error || 'Could not create project.';
        submitBtn.disabled = false;
      }
    });
    setTimeout(() => nameInp.focus(), 15);
  };

  render();
}

export const CLAUDE_PROJECT_MODAL_CSS = `
/* ─── Claude Desktop v4.29 2-Step Create Project Wizard (CDS) ─────────── */
.agy-cl-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 10090;
  background: rgba(14, 14, 13, 0.64);
  display: flex;
  align-items: center;
  justify-content: center;
}
.agy-cl-proj-modal {
  width: 468px;
  max-width: calc(100vw - 32px);
  background: var(--cds-surface-3, #262624);
  border: 1px solid var(--cds-border-2, rgba(222, 220, 209, 0.14));
  border-radius: 16px;
  padding: 20px 22px 18px;
  box-shadow: 0 20px 56px rgba(0, 0, 0, 0.56);
  color: var(--cds-text-1, #faf9f5);
  font-family: 'AnthropicSans', system-ui, -apple-system, sans-serif;
}
.agy-cl-pm-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.agy-cl-pm-hdr h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -0.015em;
  color: var(--cds-text-1, #faf9f5);
}
.agy-cl-pm-close {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--cds-text-3, #9c9a92);
  cursor: pointer;
}
.agy-cl-pm-close:hover { background: var(--cds-fill-ghost-hover, rgba(255, 255, 255, 0.06)); color: var(--cds-text-1, #faf9f5); }
.agy-cl-pm-sub {
  margin: 0 0 16px;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--cds-text-2, #c2c0b6);
}
.agy-cl-pm-cards {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.agy-cl-pm-card {
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 15px;
  border-radius: 12px;
  border: 1px solid var(--cds-border-2, rgba(222, 220, 209, 0.14));
  background: var(--cds-surface-2, #1f1e1d);
  color: var(--cds-text-1, #faf9f5);
  text-align: left;
  cursor: pointer;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}
.agy-cl-pm-card:hover {
  background: var(--cds-surface-4, #30302e);
  border-color: var(--cds-border-strong, rgba(222, 220, 209, 0.24));
}
.agy-cl-pm-card-ico {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: var(--cds-fill-ghost-hover, rgba(255, 255, 255, 0.05));
  color: var(--cds-text-1, #faf9f5);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.agy-cl-pm-card-body {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.agy-cl-pm-card-body strong {
  font-size: 14px;
  font-weight: 500;
  color: var(--cds-text-1, #faf9f5);
}
.agy-cl-pm-card-body span {
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--cds-text-3, #9c9a92);
}
.agy-cl-pm-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.agy-cl-pm-appear {
  display: flex;
  align-items: center;
  gap: 10px;
}
.agy-cl-pm-preview {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  border: 1px solid var(--cds-border-2, rgba(222, 220, 209, 0.14));
  background: var(--cds-surface-2, #1f1e1d);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.agy-cl-pm-colors {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
}
.agy-cl-pm-color-dot {
  width: 18px;
  height: 18px;
  border-radius: 999px;
  border: 2px solid transparent;
  cursor: pointer;
  padding: 0;
  transition: transform 120ms ease, border-color 120ms ease;
}
.agy-cl-pm-color-dot:hover { transform: scale(1.12); }
.agy-cl-pm-color-dot.active { border-color: #faf9f5; box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.45); }
.agy-cl-pm-icons {
  display: grid;
  grid-template-columns: repeat(9, 1fr);
  gap: 5px;
  margin-top: 2px;
}
.agy-cl-pm-ico-btn {
  height: 30px;
  border-radius: 7px;
  border: 1px solid transparent;
  background: var(--cds-surface-2, #1f1e1d);
  color: var(--cds-text-2, #c2c0b6);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
}
.agy-cl-pm-ico-btn:hover { background: var(--cds-surface-4, #30302e); color: var(--cds-text-1, #faf9f5); }
.agy-cl-pm-ico-btn.active { border-color: #d97757; background: rgba(217, 119, 87, 0.14); color: #faf9f5; }
  margin-top: 12px;
}
.agy-cl-pm-field label {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--cds-text-2, #c2c0b6);
}
.agy-cl-pm-input,
.agy-cl-pm-textarea {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid var(--cds-border-2, rgba(222, 220, 209, 0.14));
  border-radius: 10px;
  background: var(--cds-surface-2, #1f1e1d);
  color: var(--cds-text-1, #faf9f5);
  font-size: 13.5px;
  padding: 9px 12px;
  outline: none;
  font-family: inherit;
}
.agy-cl-pm-input:focus,
.agy-cl-pm-textarea:focus {
  border-color: var(--cds-accent-primary, #d97757);
}
.agy-cl-pm-textarea { resize: vertical; min-height: 74px; }
.agy-cl-pm-folder-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 10px;
  border: 1px solid var(--cds-border-2, rgba(222, 220, 209, 0.14));
  border-radius: 10px;
  background: var(--cds-surface-2, #1f1e1d);
}
.agy-cl-pm-folder-path {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12.5px;
  color: var(--cds-text-1, #faf9f5);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.agy-cl-pm-folder-path .muted { color: var(--cds-text-3, #9c9a92); }
.agy-cl-pm-err {
  min-height: 16px;
  margin-top: 8px;
  font-size: 12px;
  color: #e49b64;
}
.agy-cl-pm-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 14px;
}
.agy-cl-pm-ghost {
  height: 32px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid var(--cds-border-2, rgba(222, 220, 209, 0.14));
  background: transparent;
  color: var(--cds-text-2, #c2c0b6);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}
.agy-cl-pm-ghost:hover { background: var(--cds-fill-ghost-hover, rgba(255, 255, 255, 0.06)); color: var(--cds-text-1, #faf9f5); }
.agy-cl-pm-primary {
  height: 32px;
  padding: 0 14px;
  border-radius: 8px;
  border: none;
  background: var(--cds-text-1, #faf9f5);
  color: var(--cds-surface-0, #141413);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.agy-cl-pm-primary:hover { filter: brightness(0.92); }
`;
