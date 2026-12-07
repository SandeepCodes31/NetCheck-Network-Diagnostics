import { useCallback, useEffect, useMemo, useState } from 'react'
import { historyRepository } from '../services/historyRepository'
import {
  computeHistoryStats,
  filterHistoryByRange,
} from '../utils/historyAnalytics'

export function useNetworkHistory(repository = historyRepository) {
  const [initialState] = useState(() => repository.load())
  const [records, setRecords] = useState(initialState.records)
  const [hadCorruption, setHadCorruption] = useState(initialState.hadCorruption)
  const [range, setRange] = useState('30d')

  useEffect(() => {
    function handleStorageChange(event) {
      if (event.key !== 'netcheck-diagnostic-history') return
      const loaded = repository.load()
      setRecords(loaded.records)
      if (loaded.hadCorruption) {
        setHadCorruption(true)
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [repository])

  const addSession = useCallback(
    (session) => {
      const next = repository.add(session)
      setRecords(next)
      return next
    },
    [repository],
  )

  const deleteSession = useCallback(
    (id) => {
      const next = repository.remove(id)
      setRecords(next)
    },
    [repository],
  )

  const clearHistory = useCallback(() => {
    const next = repository.clear()
    setRecords(next)
    setHadCorruption(false)
  }, [repository])

  const dismissCorruptionNotice = useCallback(() => {
    setHadCorruption(false)
  }, [])

  const filteredRecords = useMemo(
    () => filterHistoryByRange(records, range),
    [records, range],
  )

  const stats = useMemo(
    () => computeHistoryStats(filteredRecords),
    [filteredRecords],
  )

  return {
    records,
    filteredRecords,
    stats,
    range,
    setRange,
    hadCorruption,
    dismissCorruptionNotice,
    addSession,
    deleteSession,
    clearHistory,
  }
}
