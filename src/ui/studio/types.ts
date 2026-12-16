export type UiThemeMode = 'antigravity' | 'antigravity-old' | 'antigravity-flatnew' | 'claude' | 'codex' | 'zcode';
export type UiDensity = 'compact' | 'comfortable' | 'spacious';
export type UiFontChoice = 'native' | 'anthropic' | 'openai' | 'system' | 'mono';
export type UiAnimSpeed = 'reduced' | 'normal' | 'snappy';
export type NativeCodeAnimMode = 'native' | 'codex-sprites' | 'claude-clawd' | 'zcode-wf' | 'off';
export type StepsDisplayMode = 'native' | 'enhanced' | 'minimal';

export interface UiStudioPalette {
  canvas: string;
  sidebar: string;
  composer: string;
  accent: string;
  textPrimary: string;
  textMuted: string;
  border: string;
}

export interface UiStudioPreset {
  id: string;
  name: string;
  builtin?: boolean;
  paletteEnabled: boolean;
  palette: UiStudioPalette;
  radiusComposer: number;
  radiusRow: number;
  density: UiDensity;
  fontFamily: UiFontChoice;
  popoverBlur: number;
}

export interface ClaudeAnimConfig {
  clawd: boolean;
  shimmer: boolean;
  streamingFade: boolean;
  microMotion: boolean;
}

export interface CodexAnimConfig {
  sprites: boolean;
  shimmer: boolean;
  pulsingDot: boolean;
  springMotion: boolean;
}

export interface UiStudioConfig {
  paletteEnabled: boolean;
  activePresetId: string;
  palette: UiStudioPalette;
  radiusComposer: number;
  radiusRow: number;
  density: UiDensity;
  fontFamily: UiFontChoice;
  popoverBlur: number;
  animationSpeed: UiAnimSpeed;
  /** Default matches original native Antigravity Steps behavior across all 3 UIs. */
  stepsAnimated: boolean;
  stepsMode: StepsDisplayMode;
  /** Default Antigravity UI can borrow Codex WebP sprites or Claude Clawd + shimmer. */
  nativeCodeAnim: NativeCodeAnimMode;
  claudeAnim: ClaudeAnimConfig;
  codexAnim: CodexAnimConfig;
  customPresets: UiStudioPreset[];
}
