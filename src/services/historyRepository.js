import {
  createSessionId,
  parseStoredHistory,
  sanitizeHistoryRecord,
} from '../utils/historyAnalytics.js'

const DEFAULT_STORAGE_KEY = 'netcheck-diagnostic-history'
const DEFAULT_MAX_RECORDS = 100

function getBrowserLocalStorage() {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function writeSafely(storage, key, records) {
  if (!storage) return false
  let candidate = [...records]

  while (candidate.length >= 0) {
    try {
      storage.setItem(key, JSON.stringify(candidate))
      return true
    } catch {
      if (candidate.length === 0) return false
      // Trim oldest entries if storage quota is exceeded
      candidate = candidate.slice(0, Math.floor(candidate.length / 2))
    }
  }
  return false
}

/**
 * Creates a modular storage repository backed by localStorage.
 * Exposes a clean CRUD interface (load, add, remove, clear) so it can be
 * swapped for an HTTP/database adapter without modifying UI or hook callers.
 */
export function createLocalHistoryAdapter({
  storageKey = DEFAULT_STORAGE_KEY,
  maxRecords = DEFAULT_MAX_RECORDS,
  getStorage = getBrowserLocalStorage,
} = {}) {
  return {
    load() {
      const storage = getStorage()
      if (!storage) {
        return { records: [], hadCorruption: false }
      }

      try {
        const raw = storage.getItem(storageKey)
        const parsed = parseStoredHistory(raw)
        if (parsed.hadCorruption) {
          writeSafely(storage, storageKey, parsed.records)
        }
        return parsed
      } catch {
        return { records: [], hadCorruption: true }
      }
    },

    add(inputRecord) {
      const clean = sanitizeHistoryRecord({
        id: createSessionId(),
        timestamp: Date.now(),
        ...inputRecord,
      })

      if (!clean) {
        return this.load().records
      }

      const { records: existing } = this.load()
      const next = [clean, ...existing.filter((item) => item.id !== clean.id)].slice(
        0,
        maxRecords,
      )
      writeSafely(getStorage(), storageKey, next)
      return next
    },

    remove(id) {
      const { records: existing } = this.load()
      const next = existing.filter((item) => item.id !== id)
      writeSafely(getStorage(), storageKey, next)
      return next
    },

    clear() {
      const storage = getStorage()
      if (storage) {
        try {
          storage.removeItem(storageKey)
        } catch {
          // Ignore restricted storage environments
        }
      }
      return []
    },
  }
}

export const historyRepository = createLocalHistoryAdapter()
