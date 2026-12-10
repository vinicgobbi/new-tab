import { useSyncExternalStore } from 'react';
import { settingsStore } from '@/storage/settings';

export function useSettings() {
  const settings = useSyncExternalStore(settingsStore.subscribe, settingsStore.getSnapshot);
  return [settings, settingsStore.update] as const;
}
