import { useCallback, useState } from 'react'
import { fetchCategories } from '../api.js'
import { useFetch } from '../hooks/useFetch.js'
import { CatalogContext } from './CatalogContext.js'

function CatalogProvider({ children }) {
  const [catalogVersion, setCatalogVersion] = useState(0)
  const { data, error, isLoading, reload } = useFetch(
    (signal) => fetchCategories({ signal }),
    [],
  )

  const categories = data ?? []
  const status = isLoading ? 'loading' : error ? 'error' : 'success'

  const bumpCatalogVersion = useCallback(() => {
    setCatalogVersion((prev) => prev + 1)
  }, [])

  const value = {
    categories,
    status,
    error: error ? error.message : null,
    retry: reload,
    catalogVersion,
    bumpCatalogVersion,
  }

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export default CatalogProvider
