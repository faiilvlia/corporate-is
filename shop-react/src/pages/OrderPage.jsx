import { useState } from 'react'
import { Link, useLoaderData, useLocation } from 'react-router'
import { cancelOrder } from '../api.js'
import { useCatalog } from '../context/CatalogContext.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { formatPrice } from '../utils/format.js'

const dateFormat = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'long',
  timeStyle: 'short',
})

function OrderPage() {
  const initialOrder = useLoaderData()
  const location = useLocation()
  const { bumpCatalogVersion } = useCatalog()

  const [orderOverride, setOrderOverride] = useState(null)
  const [cancelError, setCancelError] = useState(null)
  const [isCancelling, setIsCancelling] = useState(false)

  const order =
    orderOverride && orderOverride.id === initialOrder.id
      ? orderOverride
      : initialOrder

  useDocumentTitle(`Заказ №${order.id}`)

  async function handleCancel() {
    setIsCancelling(true)
    setCancelError(null)
    try {
      const updated = await cancelOrder(order.id)
      setOrderOverride(updated)
      bumpCatalogVersion()
    } catch (err) {
      setCancelError(err.message)
    } finally {
      setIsCancelling(false)
    }
  }

  return (
    <div className="container-xxl px-3 px-md-5 pt-4 mb-5">
      <div
        className="card border shadow-sm bg-white p-4 p-lg-5 mx-auto"
        style={{ maxWidth: '760px' }}
      >
        {location.state?.justPlaced && (
          <div className="alert alert-success border mb-4">
            <strong>Спасибо, {order.full_name}!</strong> Заказ №{order.id}{' '}
            успешно оформлен.
          </div>
        )}

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
          <h1 className="font-serif-luxury display-6 mb-0">
            Заказ №{order.id}
          </h1>
          <span
            className={`badge font-sans-luxury py-2 px-3 ${
              order.status === 'cancelled'
                ? 'bg-danger'
                : order.status === 'done'
                  ? 'bg-success'
                  : 'bg-dark'
            }`}
          >
            {order.status_display}
          </span>
        </div>

        <p className="small text-muted mb-2">
          Оформлен: {dateFormat.format(new Date(order.created_at))}
        </p>
        <p className="small text-muted mb-4">
          Получатель: <strong>{order.full_name}</strong>, {order.phone},{' '}
          {order.address}
        </p>

        <table className="table align-middle mb-4">
          <thead>
            <tr className="small text-muted font-sans-luxury">
              <th>ЗАПЧАСТЬ</th>
              <th>КОЛ-ВО</th>
              <th className="text-end">СУММА</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.product_id}>
                <td>
                  <Link
                    to={`/products/${item.product_id}`}
                    className="font-serif-luxury fs-6 text-dark text-decoration-none d-block"
                  >
                    {item.title}
                  </Link>
                  {item.sku && <span className="badge-sku">{item.sku}</span>}
                </td>
                <td>{item.quantity} шт.</td>
                <td className="text-end fw-semibold">
                  {formatPrice(item.price * item.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="d-flex justify-content-between align-items-baseline border-top pt-3 mb-4">
          <span className="font-sans-luxury fw-bold">ИТОГО:</span>
          <span className="font-serif-luxury fs-3 fw-bold">
            {formatPrice(order.total_price)}
          </span>
        </div>

        {cancelError && (
          <div className="alert alert-danger small mb-3">{cancelError}</div>
        )}

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <Link to="/orders" className="btn-cartier btn-sm text-decoration-none">
            ← МОИ ЗАКАЗЫ
          </Link>

          {(order.can_be_cancelled || order.status === 'new') && (
            <button
              type="button"
              className="btn btn-outline-danger btn-sm font-sans-luxury"
              disabled={isCancelling}
              onClick={handleCancel}
            >
              {isCancelling ? 'ОТМЕНА…' : 'ОТМЕНИТЬ ЗАКАЗ'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default OrderPage
