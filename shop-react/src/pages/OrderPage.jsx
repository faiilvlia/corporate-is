import { Link, useLoaderData } from 'react-router'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { formatPrice } from '../utils/format.js'

function OrderPage() {
  const order = useLoaderData()

  useDocumentTitle(`Заказ №${order.id}`)

  return (
    <div className="container-xxl px-3 px-md-5 pt-4 mb-5">
      <div className="card border shadow-sm bg-white p-4 p-lg-5 mx-auto" style={{ maxWidth: '720px' }}>
        <div className="alert alert-success border mb-4">
          <strong>Спасибо, {order.customer?.name}!</strong> Заказ №{order.id}{' '}
          успешно оформлен.
        </div>

        <h1 className="font-serif-luxury display-6 mb-3">
          Состав заказа №{order.id}
        </h1>
        <p className="small text-muted mb-4">
          Получатель: <strong>{order.customer?.name}</strong>,{' '}
          {order.customer?.phone}
          {order.customer?.delivery === 'courier' && order.customer?.address
            ? `, ${order.customer.address}`
            : ', Самовывоз'}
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
              <tr key={item.productId}>
                <td>
                  <div className="font-serif-luxury fs-6">{item.title}</div>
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

        {order.discount > 0 && (
          <div className="d-flex justify-content-between text-success small mb-2">
            <span>Скидка по промокоду:</span>
            <span>−{formatPrice(order.discount)}</span>
          </div>
        )}

        <div className="d-flex justify-content-between align-items-baseline border-top pt-3 mb-4">
          <span className="font-sans-luxury fw-bold">ИТОГО:</span>
          <span className="font-serif-luxury fs-3 fw-bold">
            {formatPrice(order.total)}
          </span>
        </div>

        <div>
          <Link to="/" className="btn-cartier-dark text-decoration-none">
            ← ПРОДОЛЖИТЬ ПОКУПКИ
          </Link>
        </div>
      </div>
    </div>
  )
}

export default OrderPage
