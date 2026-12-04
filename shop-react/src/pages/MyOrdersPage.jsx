import { Link } from 'react-router'
import { fetchOrders } from '../api.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useFetch } from '../hooks/useFetch.js'
import { formatPrice } from '../utils/format.js'

const dateFormat = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

function MyOrdersPage() {
  const { data: orders, error, isLoading, reload } = useFetch(
    (signal) => fetchOrders({ signal }),
    [],
  )

  useDocumentTitle('Мои заказы')

  return (
    <div className="container-xxl px-3 px-md-5 pt-4 mb-5">
      <div className="mb-4 border-bottom pb-3 d-flex justify-content-between align-items-end">
        <div>
          <div
            className="font-sans-luxury text-muted mb-1"
            style={{ fontSize: '0.75rem' }}
          >
            ИСТОРИЯ ПОКУПОК
          </div>
          <h1 className="font-serif-luxury display-6 mb-0">Мои заказы</h1>
        </div>
        <Link
          to="/"
          className="font-sans-luxury text-muted text-decoration-none"
          style={{ fontSize: '0.75rem' }}
        >
          ← В КАТАЛОГ
        </Link>
      </div>

      {isLoading && <p className="text-muted">Загрузка заказов…</p>}

      {!isLoading && error && (
        <div className="load-error-box">
          <p className="text-danger mb-2">
            Не удалось загрузить заказы: {error.message}
          </p>
          <button
            type="button"
            className="btn-cartier-dark btn-sm"
            onClick={reload}
          >
            ПОВТОРИТЬ
          </button>
        </div>
      )}

      {!isLoading && !error && orders && orders.length === 0 && (
        <div className="card border p-5 text-center">
          <p className="text-muted mb-3">У вас пока нет оформленных заказов.</p>
          <div>
            <Link to="/" className="btn-cartier-dark text-decoration-none">
              ПЕРЕЙТИ В КАТАЛОГ
            </Link>
          </div>
        </div>
      )}

      {!isLoading && !error && orders && orders.length > 0 && (
        <div className="card border shadow-sm bg-white">
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr className="small text-muted font-sans-luxury">
                  <th className="ps-4">ЗАКАЗ</th>
                  <th>ДАТА</th>
                  <th>СТАТУС</th>
                  <th className="text-end pe-4">СУММА</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="ps-4">
                      <Link
                        to={`/orders/${order.id}`}
                        className="fw-semibold text-dark text-decoration-none"
                      >
                        Заказ №{order.id}
                      </Link>
                    </td>
                    <td className="small text-muted">
                      {dateFormat.format(new Date(order.created_at))}
                    </td>
                    <td>
                      <span
                        className={`badge font-sans-luxury ${
                          order.status === 'cancelled'
                            ? 'bg-danger'
                            : order.status === 'done'
                              ? 'bg-success'
                              : 'bg-dark'
                        }`}
                      >
                        {order.status_display}
                      </span>
                    </td>
                    <td className="text-end pe-4 fw-semibold">
                      {formatPrice(order.total_price)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default MyOrdersPage
