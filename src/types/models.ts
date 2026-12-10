export type ID = string; // crypto.randomUUID()

export interface Category {
  id: ID;
  name: string;
  createdAt: number;
}

export interface Bookmark {
  id: ID;
  categoryId: ID;
  title: string;
  url: string;
  createdAt: number;
}

export type SearchEngineId = 'google' | 'bing' | 'duckduckgo' | 'brave' | 'ecosia' | 'startpage';

export interface SearchEngine {
  id: SearchEngineId;
  name: string;
  /** SVG empacotado na extensão (sem requisição externa). */
  icon: string;
  /** URL com o marcador `{query}`, ex.: 'https://duckduckgo.com/?q={query}'. */
  urlTemplate: string;
}

export type WallpaperSource =
  | { type: 'color'; color: string }
  | { type: 'gradient'; from: string; to: string; angle: number }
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
}
