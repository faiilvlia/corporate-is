import { useState } from 'react'
import {
  approveManagerReview,
  fetchManagerReviews,
  rejectManagerReview,
} from '../../api.js'
import { useCatalog } from '../../context/CatalogContext.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { useFetch } from '../../hooks/useFetch.js'

const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' })

function ManagerReviewsPage() {
  const { bumpCatalogVersion } = useCatalog()
  const [removedIds, setRemovedIds] = useState([])
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState(null)

  useDocumentTitle('Модерация отзывов — Рабочее место персонала')

  const {
    data: reviewsData,
    error,
    isLoading,
    reload,
  } = useFetch(
    (signal) => fetchManagerReviews({ isApproved: 'false', signal }),
    [],
  )

  const reviews = (reviewsData ?? []).filter(
    (rev) => !removedIds.includes(rev.id),
  )

  async function handleApprove(reviewId) {
    setBusyId(reviewId)
    setActionError(null)
    try {
      await approveManagerReview(reviewId)
      setRemovedIds((prev) => [...prev, reviewId])
      bumpCatalogVersion()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  async function handleReject(reviewId) {
    setBusyId(reviewId)
    setActionError(null)
    try {
      await rejectManagerReview(reviewId)
      setRemovedIds((prev) => [...prev, reviewId])
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="container-xxl px-3 px-md-5">
      <div className="mb-4">
        <div
          className="font-sans-luxury text-muted"
          style={{ fontSize: '0.75rem' }}
        >
          РАБОЧЕЕ МЕСТО ПЕРСОНАЛА • МОДУЛЬ М1
        </div>
        <h1 className="font-serif-luxury fs-2 mb-0">
          Очередь отзывов на модерацию
        </h1>
      </div>

      {actionError && (
        <div className="alert alert-danger small mb-3" role="alert">
          {actionError}
        </div>
      )}

      {isLoading && <p className="text-muted small">Загружаем отзывы…</p>}

      {!isLoading && error && (
        <div className="load-error-box">
          <p className="small text-danger mb-2">{error.message}</p>
          <button type="button" className="btn btn-dark btn-sm" onClick={reload}>
            Повторить
          </button>
        </div>
      )}

      {!isLoading && !error && reviews.length === 0 && (
        <div className="card border bg-white p-4 text-center text-muted small">
          Новых отзывов на модерацию нет. Все отзывы проверены!
        </div>
      )}

      {!isLoading && !error && reviews.length > 0 && (
        <div className="d-flex flex-column gap-3">
          {reviews.map((rev) => {
            const busy = busyId === rev.id
            return (
              <article key={rev.id} className="card border shadow-sm bg-white p-3 p-md-4">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                  <div>
                    <span className="badge-sku me-2">{rev.product_sku}</span>
                    <strong>{rev.product_title}</strong>
                  </div>
                  <span className="small text-muted">
                    {dateFormat.format(new Date(rev.created_at))}
                  </span>
                </div>

                <div className="mb-2 small">
                  Автор: <strong>{rev.author_username}</strong>{' '}
                  <span
                    className="ms-2 rating-star-gold"
                    aria-label={`Оценка ${rev.rating} из 5`}
                  >
                    {'★'.repeat(rev.rating)}
                    {'☆'.repeat(5 - rev.rating)}
                  </span>
                </div>

                <p className="small mb-3">{rev.text}</p>

                <div className="d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    disabled={busy}
                    onClick={() => handleApprove(rev.id)}
                  >
                    {busy ? 'Обработка…' : 'Одобрить'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm"
                    disabled={busy}
                    onClick={() => handleReject(rev.id)}
                  >
                    Отклонить
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default ManagerReviewsPage
