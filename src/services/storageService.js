// Safe localStorage wrapper – never throws on corrupted data.
const PREFIX = 'pgerp:';
const hasLS = () => { try { return typeof localStorage !== 'undefined'; } catch { return false; } };

export const storage = {
  load(key, fallback = null) {
    if (!hasLS()) return fallback;
    try {
      const raw = localStorage.getItem(PREFIX + key);
      if (raw == null) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      console.warn('[storage] corrupted key reset:', key);
      try { localStorage.removeItem(PREFIX + key); } catch { /* ignore */ }
      return fallback;
    }
  },
  save(key, value) {
    if (!hasLS()) return false;
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); return true; }
    catch (e) { console.warn('[storage] save failed', key, e); return false; }
  },
  remove(key) { if (hasLS()) try { localStorage.removeItem(PREFIX + key); } catch { /* ignore */ } },
  clearAll() {
    if (!hasLS()) return;
    Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
  },
};
