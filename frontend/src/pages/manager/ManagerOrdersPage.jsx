import { useEffect } from 'react'
import { useFetcher, useSearchParams } from 'react-router'
import { fetchManagerOrders } from '../../api.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { useFetch } from '../../hooks/useFetch.js'
import { formatPrice } from '../../utils/format.js'

const STATUS_META = {
  new: { label: 'Новый', badge: 'bg-primary' },
  confirmed: { label: 'Подтверждён', badge: 'bg-info text-dark' },
  shipped: { label: 'Передан в доставку', badge: 'bg-warning text-dark' },
  done: { label: 'Выполнен', badge: 'bg-success' },
  cancelled: { label: 'Отменён', badge: 'bg-secondary' },
}

const ACTION_LABELS = {
  confirmed: 'Подтвердить',
  shipped: 'В доставку',
  done: 'Выполнить',
  cancelled: 'Отменить',
}

const dateTimeFormat = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'short',
  timeStyle: 'short',
})

function ManagerOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const statusFilter = searchParams.get('status') ?? ''

  const fetcher = useFetcher()

  useDocumentTitle('Заказы — Рабочее место персонала')

  const {
    data: ordersData,
    error,
    isLoading,
    reload,
  } = useFetch(
    (signal) => fetchManagerOrders({ status: statusFilter, signal }),
    [statusFilter],
  )

  useEffect(() => {
    if (fetcher.data?.ok) {
      reload()
    }
  }, [fetcher.data, reload])

  function handleStatusFilter(nextStatus) {
    if (nextStatus) {
      setSearchParams({ status: nextStatus })
    } else {
      setSearchParams({})
    }
  }

  function handleTransition(orderId, nextStatus) {
    fetcher.submit(
      { orderId: String(orderId), status: nextStatus },
      { method: 'post', action: '/manager/orders' },
    )
  }

  const actionError = fetcher.data?.ok === false ? fetcher.data.error : null

  const orders = ordersData ?? []
  const isMutating = fetcher.state !== 'idle'
  const mutatingOrderId = fetcher.formData?.get('orderId')

  return (
    <div className="container-xxl px-3 px-md-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div
            className="font-sans-luxury text-muted"
            style={{ fontSize: '0.75rem' }}
          >
            РАБОЧЕЕ МЕСТО ПЕРСОНАЛА
          </div>
          <h1 className="font-serif-luxury fs-2 mb-0">Управление заказами</h1>
        </div>

        <div className="d-flex flex-wrap gap-2" role="group" aria-label="Фильтр по статусу">
          <button
            type="button"
            className={`btn btn-sm ${statusFilter === '' ? 'btn-dark' : 'btn-outline-dark'}`}
            onClick={() => handleStatusFilter('')}
          >
            Все
          </button>
          {Object.entries(STATUS_META).map(([code, meta]) => (
            <button
              key={code}
              type="button"
              className={`btn btn-sm ${
                statusFilter === code ? 'btn-dark' : 'btn-outline-dark'
              }`}
              onClick={() => handleStatusFilter(code)}
            >
              {meta.label}
            </button>
          ))}
        </div>
      </div>

      {actionError && (
        <div className="alert alert-danger small mb-3" role="alert">
          {actionError}
        </div>
      )}

      {isLoading && <p className="text-muted small">Загружаем заказы…</p>}

      {!isLoading && error && (
        <div className="load-error-box">
          <p className="small text-danger mb-2">{error.message}</p>
          <button type="button" className="btn btn-dark btn-sm" onClick={reload}>
            Повторить
          </button>
        </div>
      )}

      {!isLoading && !error && orders.length === 0 && (
        <div className="card border p-4 bg-white text-center text-muted small">
          Заказов с выбранным статусом не найдено.
        </div>
      )}

      {!isLoading && !error && orders.length > 0 && (
        <div className="d-flex flex-column gap-3">
          {orders.map((order) => {
            const meta = STATUS_META[order.status] ?? {
              label: order.status_display,
              badge: 'bg-secondary',
            }
            const busy = isMutating && String(mutatingOrderId) === String(order.id)

            return (
              <article key={order.id} className="card border shadow-sm bg-white p-3 p-md-4">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 pb-3 border-bottom">
                  <div>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <span className="fw-bold font-serif-luxury fs-5">
                        Заказ №{order.id}
                      </span>
                      <span className={`badge ${meta.badge}`}>{meta.label}</span>
                    </div>
                    <div className="small text-muted mt-1">
                      Покупатель: <strong>{order.full_name}</strong> ({order.username}) •{' '}
                      {order.phone} • {dateTimeFormat.format(new Date(order.created_at))}
                    </div>
                    <div className="small text-muted">Адрес: {order.address}</div>
                    {order.comment && (
                      <div className="small text-muted">
                        Комментарий: {order.comment}
                      </div>
                    )}
                  </div>

                  <div className="text-md-end">
                    <div className="fw-bold fs-5 font-serif-luxury">
                      {formatPrice(order.total_price)}
                    </div>
                  </div>
                </div>

                <ul className="list-unstyled small my-3 mb-0">
                  {order.items.map((item) => (
                    <li
                      key={`${order.id}-${item.product_id}`}
                      className="d-flex justify-content-between py-1"
                    >
                      <span>
                        <span className="badge-sku me-1">{item.sku}</span>
                        {item.title} × {item.quantity} шт.
                      </span>
                      <span className="fw-semibold text-nowrap">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="d-flex flex-wrap align-items-center gap-2 mt-3 pt-3 border-top">
                  {order.allowed_transitions && order.allowed_transitions.length > 0 ? (
                    order.allowed_transitions.map((nextCode) => (
                      <button
                        key={nextCode}
                        type="button"
                        disabled={busy}
                        className={`btn btn-sm ${
                          nextCode === 'cancelled'
                            ? 'btn-outline-danger'
                            : 'btn-dark'
                        }`}
                        onClick={() => handleTransition(order.id, nextCode)}
                      >
                        {busy ? 'Обновление…' : ACTION_LABELS[nextCode] ?? nextCode}
                      </button>
                    ))
                  ) : (
                    <span className="small text-muted">
                      Заказ в финальном статусе — переходы недоступны
                    </span>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default ManagerOrdersPage
