import { DEFAULT_SETTINGS, sanitizeSettings, type Settings } from "./settings";
import { storage } from "./storage";

let current: Settings = DEFAULT_SETTINGS;
let loaded = false;
const subscribers = new Set<() => void>();

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  current = sanitizeSettings(storage.loadSettings<Partial<Settings>>());
  loaded = true;
}

export const settingsStore = {
  subscribe(fn: () => void) {
    subscribers.add(fn);
    const onStorage = (e: StorageEvent) => {
      if (e.key && e.key.startsWith("regnum:settings")) {
        loaded = false;
        ensureLoaded();
        fn();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      subscribers.delete(fn);
      window.removeEventListener("storage", onStorage);
    };
  },
  getSnapshot(): Settings {
    ensureLoaded();
    return current;
  },
  getServerSnapshot(): Settings {
    return DEFAULT_SETTINGS;
  },
  update(partial: Partial<Settings>) {
    ensureLoaded();
    current = sanitizeSettings({ ...current, ...partial });
    storage.saveSettings(current);
    subscribers.forEach((fn) => fn());
  },
  reset() {
    current = DEFAULT_SETTINGS;
    loaded = true;
    storage.saveSettings(current);
    subscribers.forEach((fn) => fn());
  },
};
