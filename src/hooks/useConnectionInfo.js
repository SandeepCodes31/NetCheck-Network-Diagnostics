import { useCallback, useEffect, useState } from 'react'
import {
  getConnectionDetails,
  getNetworkConnectionApi,
} from '../utils/connectionInfo'

export function useConnectionInfo() {
  const [connection, setConnection] = useState(() => getConnectionDetails())

  const refreshConnection = useCallback(() => {
    setConnection(getConnectionDetails())
  }, [])

  useEffect(() => {
    const api = getNetworkConnectionApi()
    if (!api || typeof api.addEventListener !== 'function') {
      return undefined
    }

    function handleChange() {
      setConnection(getConnectionDetails())
    }

    api.addEventListener('change', handleChange)
    return () => {
      api.removeEventListener('change', handleChange)
    }
  }, [])

  return {
    connection,
    refreshConnection,
  }
}
