import { useEffect } from 'react'
import { Link, useLoaderData } from 'react-router'
import { fetchRelatedProducts } from '../api.js'
import { useCart } from '../context/CartContext.js'
import { useGarage } from '../context/GarageContext.js'
import { categoriesList } from '../data/autopartsData.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useFetch } from '../hooks/useFetch.js'
import { formatPrice } from '../utils/format.js'
import { pushRecentId } from '../utils/recentStorage.js'

function ProductPage() {
  const product = useLoaderData()
  const { getQuantity, addToCart } = useCart()
  const { selectedCar } = useGarage()

  useDocumentTitle(product.title)

  useEffect(() => {
    pushRecentId(product.id)
  }, [product.id])

  const {
    data: relatedList,
    error: relatedError,
    isLoading: relatedLoading,
  } = useFetch(
    (signal) => fetchRelatedProducts(product.category, { signal }),
    [product.category],
  )

  const relatedProducts = (relatedList ?? [])
    .filter((item) => String(item.id) !== String(product.id))
    .slice(0, 3)

  const inCart = getQuantity(product.id)
  const available = product.stock - inCart
  const discount = product.oldPrice
    ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
    : null
  const isCompatible = selectedCar
    ? product.compat?.includes(selectedCar.carKey)
    : null

  const categoryObj = categoriesList.find((c) => c.name === product.category)
  const categoryHref = categoryObj?.slug
    ? `/category/${categoryObj.slug}`
    : `/?category=${encodeURIComponent(product.category)}`

  return (
    <div className="container-xxl px-3 px-md-5 pt-4 mb-5">
      {/* Хлебные крошки (Задание 2) */}
      <nav className="veloce-breadcrumbs mb-4" aria-label="Хлебные крошки">
        <Link to="/">Каталог</Link>
        <span>/</span>
        <Link to={categoryHref}>{product.category}</Link>
        <span>/</span>
        <span className="text-dark fw-medium">{product.title}</span>
      </nav>

      <div className="card border shadow-sm bg-white p-4 p-lg-5">
        <div className="row g-5 align-items-center">
          <div className="col-md-5 text-center">
            <img
              src={product.image || '/img/no-image.svg'}
              alt={product.title}
              className="img-fluid"
              style={{ maxHeight: '320px', objectFit: 'contain' }}
            />
          </div>

          <div className="col-md-7">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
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

            <h1 className="font-serif-luxury display-6 mb-3">{product.title}</h1>
            <p className="text-muted mb-4">{product.description}</p>

            <div className="d-flex flex-wrap align-items-baseline gap-3 mb-3">
              <span className="price fs-2 fw-bold">
                {formatPrice(product.price)}
              </span>
              {product.oldPrice && (
                <>
                  <s className="text-muted fs-5">{formatPrice(product.oldPrice)}</s>
                  <span className="badge bg-danger font-sans-luxury">
                    −{discount}%
                  </span>
                </>
              )}
            </div>

            <div className="mb-4">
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

            <div className="d-flex flex-wrap align-items-center gap-3">
              <button
                type="button"
                className="btn-cartier-dark px-5"
                disabled={available <= 0}
                onClick={() => addToCart(product.id)}
              >
                <i className="bi bi-bag-plus me-2" />
                {available <= 0 ? 'МАКСИМУМ В КОРЗИНЕ' : 'ДОБАВИТЬ В КОРЗИНУ'}
              </button>

              {inCart > 0 && (
                <span className="small text-success fw-semibold">
                  В корзине: {inCart} шт.{' '}
                  <Link to="/cart" className="text-decoration-underline ms-1">
                    Перейти в корзину →
                  </Link>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Похожие товары */}
      <section className="mt-5">
        <div
          className="font-sans-luxury text-muted mb-3"
          style={{ fontSize: '0.78rem', letterSpacing: '0.12em' }}
        >
          ПОХОЖИЕ ЗАПЧАСТИ ИЗ КАТЕГОРИИ «{product.category.toUpperCase()}»
        </div>
        {relatedLoading && (
          <p className="small text-muted">Подбираем похожие запчасти…</p>
        )}
        {relatedError && (
          <p className="small text-danger">
            Не удалось загрузить похожие товары: {relatedError.message}
          </p>
        )}
        {!relatedLoading && !relatedError && relatedProducts.length > 0 && (
          <div className="row g-3">
            {relatedProducts.map((item) => (
              <div key={item.id} className="col-md-4">
                <Link
                  to={`/products/${item.id}`}
                  className="card p-3 border text-decoration-none bg-white h-100"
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
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default ProductPage
