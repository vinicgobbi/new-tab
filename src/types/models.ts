// Derivados do array de configuração dos motores (fonte única).
import type { SearchEngineId } from '@/features/search/engines';
export type { SearchEngine, SearchEngineId } from '@/features/search/engines';

export type ID = string; // crypto.randomUUID()

export interface Category {
  id: ID;
  name: string;
  createdAt: number;
}

/**
 * Ícone escolhido à mão. Ausente = automático (favicon do site).
 * - `letter`: só a inicial;
 * - `custom`: imagem enviada, guardada à parte (chave `icon:<id>` no storage.sync).
 */
export type BookmarkIcon = 'letter' | 'custom';

export interface Bookmark {
  id: ID;
  categoryId: ID;
  title: string;
  url: string;
  createdAt: number;
  icon?: BookmarkIcon;
}

export type WallpaperSource =
  | { type: 'color'; color: string }
  | { type: 'gradient'; from: string; via?: string; to: string; angle: number }
  | { type: 'url'; url: string }
  | { type: 'upload'; imageId: string };

export interface WallpaperSettings {
  source: WallpaperSource;
  /** Opacidade da camada escura, 0–0.8. */
  dim: number;
  /** Desfoque em px, 0–20. */
  blur: number;
}

export interface Settings {
  schemaVersion: 1;
  theme: 'light' | 'dark' | 'system';
  searchEngine: SearchEngineId;
  wallpaper: WallpaperSettings;
  visibility: { search: boolean; bookmarks: boolean; categoryTabs: boolean };
}

/** Estado de interface local ao dispositivo (storage.local, não sincroniza). */
export interface UiState {
  lastCategoryId: ID | null;
}

export interface BackupFile {
  format: 'new-tab-backup';
  schemaVersion: 1;
  appVersion: string;
  exportedAt: string;
  settings: Settings;
  categories: Category[];
  bookmarks: Bookmark[];
  /** Imagens dos ícones escolhidos à mão (data URL), por id do favorito. */
  icons?: Record<ID, string>;
}
