import { z } from "zod";
import "@testing-library/jest-dom/vitest";

z.config({ jitless: true });

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

const memStorage = createMemoryStorage();
if (typeof globalThis.localStorage === "undefined" || typeof globalThis.localStorage.setItem !== "function") {
  Object.defineProperty(globalThis, "localStorage", {
    value: memStorage,
    configurable: true,
    writable: true,
  });
}
if (typeof window !== "undefined" && typeof window.localStorage?.setItem !== "function") {
  Object.defineProperty(window, "localStorage", {
    value: memStorage,
    configurable: true,
    writable: true,
  });
}

