import { useEffect, useState } from 'react'
import { Link, useLoaderData } from 'react-router'
import {
  createProductReview,
  fetchProduct,
  fetchProductReviews,
  fetchProducts,
} from '../api.js'
import StarRating from '../components/StarRating.jsx'
import { useAuth } from '../context/AuthContext.js'
import { useCart } from '../context/CartContext.js'
import { useCatalog } from '../context/CatalogContext.js'
import { useGarage } from '../context/GarageContext.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useFetch } from '../hooks/useFetch.js'
import { formatPrice } from '../utils/format.js'
import { pushRecentId } from '../utils/recentStorage.js'

const dateFormat = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium',
})

function ProductPage() {
  const initialProduct = useLoaderData()
  const [productOverride, setProductOverride] = useState(null)
  const product =
    productOverride && productOverride.id === initialProduct.id
      ? productOverride
      : initialProduct

  const { user } = useAuth()
  const { getQuantity, addToCart, registerProducts } = useCart()
  const { bumpCatalogVersion } = useCatalog()
  const { selectedCar } = useGarage()

  const [rating, setRating] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [reviewError, setReviewError] = useState(null)
  const [reviewFieldErrors, setReviewFieldErrors] = useState({})
  const [reviewSuccess, setReviewSuccess] = useState(false)
  const [isReviewSubmitting, setIsReviewSubmitting] = useState(false)

  const [extraReviewsState, setExtraReviewsState] = useState({
    productId: null,
    items: [],
    page: 1,
    hasMore: null,
  })
  const [reviewsLoadingMore, setReviewsLoadingMore] = useState(false)

  useDocumentTitle(product.title)

  useEffect(() => {
    pushRecentId(product.id)
    registerProducts([product])
  }, [product, registerProducts])

  const { data: firstReviewsData, isLoading: reviewsLoading } = useFetch(
    (signal) => fetchProductReviews(product.id, { page: 1, signal }),
    [product.id],
  )

  const firstPageItems = Array.isArray(firstReviewsData)
    ? firstReviewsData
    : (firstReviewsData?.results ?? [])
  const hasSameProductExtra = extraReviewsState.productId === product.id
  const reviews = hasSameProductExtra
    ? [...firstPageItems, ...extraReviewsState.items]
    : firstPageItems
  const reviewsPage = hasSameProductExtra ? extraReviewsState.page : 1
  const reviewsHasMore = hasSameProductExtra && extraReviewsState.hasMore !== null
    ? extraReviewsState.hasMore
    : Boolean(firstReviewsData?.next)
  const reviewsTotal = firstReviewsData?.count ?? reviews.length

  const { data: relatedResponse, isLoading: relatedLoading } = useFetch(
    (signal) =>
      fetchProducts({
        category: product.category_slug,
        pageSize: 4,
        signal,
      }),
    [product.category_slug],
  )

  const relatedProducts = (relatedResponse?.results ?? [])
    .filter((item) => String(item.id) !== String(product.id))
    .slice(0, 3)

  const inCart = getQuantity(product.id)
  const available = product.stock - inCart
  const isCompatible = selectedCar
    ? product.compat?.includes(selectedCar.carKey)
    : null

  const categoryHref = product.category_slug
    ? `/category/${product.category_slug}`
    : '/'

  async function handleLoadMoreReviews() {
    const nextPage = reviewsPage + 1
    setReviewsLoadingMore(true)
    try {
      const data = await fetchProductReviews(product.id, { page: nextPage })
      const list = Array.isArray(data) ? data : (data.results ?? [])
      setExtraReviewsState((prev) => ({
        productId: product.id,
        items: prev.productId === product.id ? [...prev.items, ...list] : list,
        page: nextPage,
        hasMore: Boolean(data?.next),
      }))
    } catch {
      // игнорируем сбой подгрузки
    } finally {
      setReviewsLoadingMore(false)
    }
  }

  async function handleReviewSubmit(e) {
    e.preventDefault()
    setIsReviewSubmitting(true)
    setReviewError(null)
    setReviewFieldErrors({})
    setReviewSuccess(false)

    try {
      await createProductReview(product.id, {
        rating: Number(rating),
        text: reviewText,
      })
      setReviewText('')
      setRating(5)
      setReviewSuccess(true)
      const freshProduct = await fetchProduct(product.id)
      setProductOverride(freshProduct)
      registerProducts([freshProduct])
      bumpCatalogVersion()
    } catch (err) {
      if (err.data && typeof err.data === 'object') {
        setReviewFieldErrors(err.data)
      }
      setReviewError(err.message)
    } finally {
      setIsReviewSubmitting(false)
    }
  }

  return (
    <div className="container-xxl px-3 px-md-5 pt-4 mb-5">
      {/* Хлебные крошки */}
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
              src={product.image || '/no-image.svg'}
              alt={product.title}
              className="img-fluid"
              style={{ maxHeight: '320px', objectFit: 'contain' }}
              onError={(e) => {
                e.currentTarget.src = '/no-image.svg'
              }}
            />
          </div>

          <div className="col-md-7">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
              <span className="badge-sku">{product.sku}</span>
              {product.oem_number && (
                <span className="badge bg-light text-dark border font-sans-luxury">
                  OEM: {product.oem_number}
                </span>
              )}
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

            <h1 className="font-serif-luxury display-6 mb-2">{product.title}</h1>

            <div className="mb-3">
              {product.avg_rating ? (
                <span className="rating-badge">
                  <span className="rating-star-gold">★</span> {product.avg_rating}
                  <span className="text-muted small ms-1">
                    ({product.reviews_count} отз.)
                  </span>
                </span>
              ) : (
                <span className="text-muted small">Отзывов пока нет</span>
              )}
            </div>

            <p className="text-muted mb-4">{product.description}</p>

            <div className="d-flex flex-wrap align-items-baseline gap-3 mb-3">
              <span className="price fs-2 fw-bold">
                {formatPrice(product.price)}
              </span>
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

      {/* Блок отзывов (Модуль М1) */}
      <section className="card border shadow-sm bg-white p-4 p-lg-5 mt-5">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <h2 className="font-serif-luxury fs-3 mb-0">Отзывы покупателей</h2>
          {reviewsTotal > 0 && (
            <span className="small text-muted">
              Показано {reviews.length} из {reviewsTotal}
            </span>
          )}
        </div>

        <div className="row g-5">
          <div className="col-lg-7">
            {reviewsLoading && (
              <p className="small text-muted">Загрузка отзывов…</p>
            )}
            {!reviewsLoading && reviews.length === 0 && (
              <p className="small text-muted mb-0">
                На эту запчасть пока нет одобренных отзывов.
              </p>
            )}
            {!reviewsLoading && reviews.length > 0 && (
              <div className="d-flex flex-column gap-3">
                {reviews.map((rev) => (
                  <article key={rev.id} className="p-3 border bg-light">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <div>
                        <strong className="small">{rev.author_username}</strong>
                        <span className="ms-2 rating-star-gold">
                          {'★'.repeat(rev.rating)}
                          {'☆'.repeat(5 - rev.rating)}
                        </span>
                      </div>
                      <span className="small text-muted">
                        {dateFormat.format(new Date(rev.created_at))}
                      </span>
                    </div>
                    <p className="small mb-0 text-dark">{rev.text}</p>
                  </article>
                ))}
                {reviewsHasMore && (
                  <div className="pt-2">
                    <button
                      type="button"
                      className="btn-cartier btn-sm"
                      disabled={reviewsLoadingMore}
                      onClick={handleLoadMoreReviews}
                    >
                      {reviewsLoadingMore ? 'ЗАГРУЗКА…' : 'ПОКАЗАТЬ ЕЩЁ'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="col-lg-5">
            {reviewSuccess && (
              <div className="alert alert-success small mb-3" role="status">
                Спасибо! Отзыв отправлен на модерацию и появится после проверки
                менеджером.
              </div>
            )}

            {!user ? (
              <div className="p-4 border bg-light">
                <p className="small text-muted mb-3">
                  Чтобы оставить отзыв о запчасти, войдите в личный кабинет.
                </p>
                <Link
                  to="/login"
                  state={{ from: `/products/${product.id}` }}
                  className="btn-cartier-dark btn-sm text-decoration-none"
                >
                  ВОЙТИ И НАПИСАТЬ ОТЗЫВ
                </Link>
              </div>
            ) : product.can_review ? (
              <form onSubmit={handleReviewSubmit} className="p-4 border bg-light">
                <h6 className="font-sans-luxury mb-3">ОСТАВИТЬ ОТЗЫВ</h6>
                <div className="mb-3">
                  <label htmlFor="reviewRating" className="form-label label-caps d-block">
                    Оценка
                  </label>
                  <StarRating
                    id="reviewRating"
                    value={rating}
                    onChange={setRating}
                    label="Оценка товара"
                  />
                  {reviewFieldErrors.rating && (
                    <div className="text-danger small mt-1">
                      {[].concat(reviewFieldErrors.rating).join(' ')}
                    </div>
                  )}
                </div>

                <div className="mb-3">
                  <label htmlFor="reviewText" className="form-label label-caps">
                    Комментарий *
                  </label>
                  <textarea
                    id="reviewText"
                    rows="3"
                    className="form-control form-control-sm"
                    placeholder="Расскажите о качестве детали и совместимости..."
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    required
                  />
                  {reviewFieldErrors.text && (
                    <div className="text-danger small mt-1">
                      {[].concat(reviewFieldErrors.text).join(' ')}
                    </div>
                  )}
                </div>

                {reviewError && !reviewFieldErrors.text && !reviewFieldErrors.rating && (
                  <div className="alert alert-danger small py-2 mb-3">
                    {reviewError}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn-cartier-dark btn-sm w-100"
                  disabled={isReviewSubmitting}
                >
                  {isReviewSubmitting ? 'ОТПРАВКА…' : 'ОТПРАВИТЬ НА МОДЕРАЦИЮ'}
                </button>
              </form>
            ) : (
              <div className="p-4 border bg-light">
                <h6 className="font-sans-luxury mb-2">ПРАВИЛО ОТЗЫВОВ (М1)</h6>
                <p className="small text-muted mb-0">
                  Оставить отзыв на эту запчасть можно только после её получения в
                  выполненном заказе (не более одного отзыва от покупателя).
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Похожие товары */}
      {!relatedLoading && relatedProducts.length > 0 && (
        <section className="mt-5">
          <div
            className="font-sans-luxury text-muted mb-3"
            style={{ fontSize: '0.78rem', letterSpacing: '0.12em' }}
          >
            ПОХОЖИЕ ЗАПЧАСТИ ИЗ КАТЕГОРИИ «{product.category.toUpperCase()}»
          </div>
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
        </section>
      )}
    </div>
  )
}

export default ProductPage
