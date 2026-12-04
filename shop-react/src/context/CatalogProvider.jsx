import { fetchProducts } from '../api.js'
import { useFetch } from '../hooks/useFetch.js'
import { CatalogContext } from './CatalogContext.js'

function CatalogProvider({ children }) {
  const { data, error, isLoading, reload } = useFetch(
    (signal) => fetchProducts({ signal }),
    [],
  )

  const products = data ?? []
  const status = isLoading ? 'loading' : error ? 'error' : 'success'
  const categories = [...new Set(products.map((p) => p.category))].toSorted()

  const value = {
    products,
    categories,
    status,
    error: error ? error.message : null,
    retry: reload,
  }

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export default CatalogProvider
