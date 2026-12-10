import type { MessageKey } from '@/shared/i18n';
import type { WallpaperSource } from '@/types/models';

type GradientSource = Extract<WallpaperSource, { type: 'gradient' }>;

/** Gradientes prontos; o primeiro é o fundo padrão da extensão. */
export const GRADIENT_PRESETS: { id: string; nameKey: MessageKey; source: GradientSource }[] = [
  {
    id: 'dusk',
    nameKey: 'presetDusk',
    source: { type: 'gradient', from: '#1e3b4d', via: '#56705f', to: '#c9a36b', angle: 172 },
  },
  {
    id: 'night',
    nameKey: 'presetNight',
    source: { type: 'gradient', from: '#0f1c2e', via: '#24324f', to: '#4a3f6b', angle: 160 },
  },
  {
    id: 'fog',
    nameKey: 'presetFog',
    source: { type: 'gradient', from: '#8a9ba3', via: '#b5bfbf', to: '#d9d4c7', angle: 180 },
  },
  {
    id: 'forest',
    nameKey: 'presetForest',
    source: { type: 'gradient', from: '#16302a', via: '#2c5442', to: '#6f8a5c', angle: 200 },
  },
  {
    id: 'ember',
    nameKey: 'presetEmber',
    source: { type: 'gradient', from: '#2a1a24', via: '#7a3b33', to: '#d08a4e', angle: 165 },
  },
];

export const COLOR_PRESETS = ['#1e3b4d', '#2b2d42', '#3d4a3d', '#5c4b51', '#8c7b6b', '#d9d4c7'];
