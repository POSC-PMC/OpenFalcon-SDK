// SPDX-License-Identifier: MIT
import { existsSync, readJsonSync, removeSync, writeJsonSync } from "./fs.js";
import { getNativeModule } from "./native.js";

function storageMod(): any {
  return globalThis.$falcon?.storage ?? getNativeModule("storage");
}

export function kvGet(key: string): string | null {
  const s = storageMod();
  if (!s) return null;
  if (typeof s.getItemSync === "function") return s.getItemSync(key);
  if (typeof s.getSync === "function") return s.getSync(key);
  if (typeof s.getItem === "function") {
    const v = s.getItem(key);
    return typeof v === "string" ? v : null;
  }
  return null;
}

export function kvSet(key: string, value: string): void {
  const s = storageMod();
  if (!s) return;
  if (typeof s.setItemSync === "function") s.setItemSync(key, value);
  else if (typeof s.setSync === "function") s.setSync(key, value);
  else if (typeof s.setItem === "function") s.setItem(key, value);
}

export function kvGetJson<T>(key: string, fallback: T): T {
  const raw = kvGet(key);
  if (raw === null || raw === "") return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function kvSetJson(key: string, value: unknown): void {
  kvSet(key, JSON.stringify(value));
}

export function kvRemove(key: string): void {
  const s = storageMod();
  if (!s) return;
  if (typeof s.removeItemSync === "function") s.removeItemSync(key);
  else if (typeof s.removeItem === "function") s.removeItem(key);
}

export interface PageStateHandle<T extends Record<string, any>> {
  /** Restores saved snapshot (if evicted on 128 MB Lite devices) merged over initial defaults. */
  load(): T;
  /** Saves current snapshot to `tmp://` immediately (call in `onHide` / `beforeDestroy` or after updates). */
  save(state: T): void;
  /** Clears any saved transient snapshot for this page. */
  clear(): void;
}

/**
 * Cross-tier transient page state helper.
 * On 128 MB Lite devices (`maxIdleBackgroundApps === 0`), backgrounded apps are evicted to free RAM;
 * `definePageState` transparently snapshots and restores transient UI state via `tmp://`.
 */
export function definePageState<T extends Record<string, any>>(
  pageKey: string,
  initialState: T
): PageStateHandle<T> {
  const safeKey = pageKey.replace(/[^a-zA-Z0-9._-]/g, "_");
  const snapUri = `tmp://__page_state__/${safeKey}.json` as const;

  return {
    load(): T {
      const base = { ...initialState };
      if (!existsSync(snapUri)) return base;
      const saved = readJsonSync<Partial<T>>(snapUri, {});
      return { ...base, ...saved };
    },
    save(state: T): void {
      try {
        writeJsonSync(snapUri, state);
      } catch {
        // Ignore transient snapshot write errors
      }
    },
    clear(): void {
      try {
        removeSync(snapUri);
      } catch {
        // Ignore
      }
    },
  };
}
