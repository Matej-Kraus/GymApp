import type { KeyValueStore } from '@/core'

/**
 * Webový adaptér úložiště — implementace portu `KeyValueStore` z jádra
 * postavená na localStorage prohlížeče. (V mobilní verzi sem přijde MMKV.)
 */
export const localStorageStore: KeyValueStore = {
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
  removeItem: (key) => localStorage.removeItem(key),
}
