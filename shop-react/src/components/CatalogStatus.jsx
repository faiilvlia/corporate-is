import { useCatalog } from '../context/CatalogContext.js'
import ProductSkeleton from './ProductSkeleton.jsx'

function CatalogStatus() {
  const { status, error, retry } = useCatalog()

  if (status === 'loading') {
    return <ProductSkeleton count={6} />
  }

  if (status === 'error') {
    return (
      <div className="load-error-box my-4">
        <h6 className="font-sans-luxury text-danger mb-2">
          НЕ УДАЛОСЬ ЗАГРУЗИТЬ КАТАЛОГ
        </h6>
        <p className="small text-muted mb-3">{error}</p>
        <button type="button" className="btn-cartier-dark btn-sm" onClick={retry}>
          ПОВТОРИТЬ
        </button>
      </div>
    )
  }

  return null
}

export default CatalogStatus
