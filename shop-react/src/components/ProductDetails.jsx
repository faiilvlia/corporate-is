import { fetchProduct, fetchRelatedProducts } from '../api.js'
import { useFetch } from '../hooks/useFetch.js'
import { formatPrice } from '../utils/format.js'

function ProductDetails({
  productId,
  inCart,
  onAdd,
  onSelect,
  onClose,
  selectedCar,
}) {
  const {
    data: product,
    error,
    isLoading,
    reload,
  } = useFetch((signal) => fetchProduct(productId, { signal }), [productId])

  const category = product?.category ?? ''
  const {
    data: relatedList,
    error: relatedError,
    isLoading: relatedLoading,
  } = useFetch(
    (signal) => fetchRelatedProducts(category, { signal }),
    [category],
    { enabled: Boolean(category) },
  )

  const relatedProducts = (relatedList ?? [])
    .filter((item) => item.id !== productId)
    .slice(0, 3)

  let content
  if (isLoading) {
    content = <p className="text-muted py-4 mb-0">Загрузка карточки товара…</p>
  } else if (error) {
    content = (
      <div className="load-error-box my-2">
        <p className="text-danger mb-2">
          Не удалось загрузить товар: {error.message}
        </p>
        <button type="button" className="btn-cartier-dark btn-sm" onClick={reload}>
          ПОВТОРИТЬ
        </button>
      </div>
    )
  } else if (product) {
    const available = product.stock - inCart
    const discount = product.oldPrice
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : null
    const isCompatible = selectedCar
      ? product.compat?.includes(selectedCar.carKey)
      : null

    content = (
      <>
        <div className="row g-4 align-items-center">
          <div className="col-md-4 text-center">
            <img
              src={product.image || '/img/no-image.svg'}
              alt={product.title}
              className="img-fluid"
              style={{ maxHeight: '220px', objectFit: 'contain' }}
            />
          </div>
          <div className="col-md-8">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span className="badge-sku">{product.sku}</span>
              <span className="text-muted small font-sans-luxury">
                {product.category} • {product.manufacturer}
              </span>
              {isCompatible === true && (
                <span className="badge bg-success font-sans-luxury">
                  ✓ Подходит к {selectedCar.brand} {selectedCar.model}
                </span>
              )}
              {isCompatible === false && (
                <span className="badge bg-warning text-dark font-sans-luxury">
                  ⚠ Не совместимо с гаражом
                </span>
              )}
            </div>

            <h2 className="font-serif-luxury fs-2 mb-2">{product.title}</h2>
            <p className="text-muted small mb-3">{product.description}</p>

            <div className="d-flex flex-wrap align-items-baseline gap-3 mb-3">
              <span className="price fs-3 fw-bold">
                {formatPrice(product.price)}
              </span>
              {product.oldPrice && (
                <>
                  <s className="text-muted">{formatPrice(product.oldPrice)}</s>
                  <span className="badge bg-danger font-sans-luxury">
                    −{discount}%
                  </span>
                </>
              )}
            </div>

            <div className="mb-3">
              {product.stock > 0 ? (
                <span className="stock-indicator stock-indicator--in">
                  ● В наличии: {available} шт.
                </span>
              ) : (
                <span className="stock-indicator stock-indicator--out">
                  ○ Нет в наличии
                </span>
              )}
            </div>

            <div className="d-flex align-items-center gap-3">
              <button
                type="button"
                className="btn-cartier-dark"
                disabled={available <= 0}
                onClick={() => onAdd(product.id)}
              >
                <i className="bi bi-bag-plus me-1" />
                {available <= 0 ? 'МАКСИМУМ В КОРЗИНЕ' : 'В КОРЗИНУ'}
              </button>
              {inCart > 0 && (
                <span className="small text-success fw-semibold">
                  В корзине: {inCart} шт.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Похожие товары (Задание 3) */}
        <div className="mt-4 pt-4 border-top">
          <div
            className="font-sans-luxury text-muted mb-3"
            style={{ fontSize: '0.75rem', letterSpacing: '0.1em' }}
          >
            ПОХОЖИЕ ТОВАРЫ ИЗ КАТЕГОРИИ «{product.category.toUpperCase()}»
          </div>
          {relatedLoading && (
            <p className="small text-muted mb-0">Подбираем похожие запчасти…</p>
          )}
          {relatedError && (
            <p className="small text-danger mb-0">
              Не удалось загрузить похожие товары: {relatedError.message}
            </p>
          )}
          {!relatedLoading && !relatedError && relatedProducts.length === 0 && (
            <p className="small text-muted mb-0">
              Других товаров в этой категории пока нет.
            </p>
          )}
          {!relatedLoading && !relatedError && relatedProducts.length > 0 && (
            <div className="row g-3">
              {relatedProducts.map((item) => (
                <div key={item.id} className="col-md-4">
                  <button
                    type="button"
                    className="card p-3 border text-start w-100 bg-white h-100"
                    onClick={() => onSelect(item.id)}
                  >
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="badge-sku">{item.sku}</span>
                      <span className="small text-muted">{item.manufacturer}</span>
                    </div>
                    <div className="font-serif-luxury fs-6 text-dark mb-1">
                      {item.title}
                    </div>
                    <div className="small fw-bold text-dark mt-auto">
                      {formatPrice(item.price)}
                    </div>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </>
    )
  }

  return (
    <section className="card border shadow-sm p-4 mb-4 position-relative bg-white">
      <button
        type="button"
        className="btn-cartier btn-sm position-absolute top-0 end-0 m-3"
        onClick={onClose}
      >
        ЗАКРЫТЬ ✕
      </button>
      {content}
    </section>
  )
}

export default ProductDetails
