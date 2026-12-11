import { useState } from 'react'
import { Link, Navigate } from 'react-router'
import { createOrder } from '../api.js'
import ProductSkeleton from '../components/ProductSkeleton.jsx'
import { useAuth } from '../context/AuthContext.js'
import { useCart } from '../context/CartContext.js'
import { useCatalog } from '../context/CatalogContext.js'
import { useGarage } from '../context/GarageContext.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { calculateDiscount, formatPrice } from '../utils/format.js'

function validate(form, hasIncompatibleParts = false) {
  const errors = {}
  if (form.name.trim().length < 2) {
    errors.name = 'Укажите контактное лицо (не менее 2 символов)'
  }
  if (form.phone.replace(/\D/g, '').length !== 11) {
    errors.phone = 'Телефон должен содержать 11 цифр (+7 900 123-45-67)'
  }
  if (form.delivery === 'courier' && form.address.trim() === '') {
    errors.address = 'Укажите точный адрес курьерской доставки'
  }
  const cleanPromo = form.promoCode.trim().toUpperCase()
  if (
    cleanPromo !== '' &&
    cleanPromo !== 'STUDENT10' &&
    cleanPromo !== 'AUTOPARTS10'
  ) {
    errors.promoCode = 'Неверный промокод (доступны: STUDENT10, AUTOPARTS10)'
  }
  if (hasIncompatibleParts && !form.confirmIncompatible) {
    errors.confirmIncompatible =
      'Подтвердите оформление, если деталь берётся для другого автомобиля'
  }
  if (!form.agree) {
    errors.agree = 'Необходимо подтвердить согласие на обработку персональных данных'
  }
  return errors
}

function CheckoutPage() {
  const { user } = useAuth()
  const { cartReady, lines, total, clearCart } = useCart()
  const { bumpCatalogVersion } = useCatalog()
  const { selectedCar, garageCars } = useGarage()

  const defaultName = user
    ? `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim() || user.username
    : ''

  const [form, setForm] = useState(() => ({
    name: defaultName,
    phone: user?.phone ?? '',
    delivery: 'pickup',
    address: '',
    comment: '',
    promoCode: '',
    confirmIncompatible: false,
    agree: false,
  }))
  const [submitted, setSubmitted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [serverErrors, setServerErrors] = useState({})
  const [placedOrderId, setPlacedOrderId] = useState(null)

  useDocumentTitle('Оформление заказа')

  if (placedOrderId !== null) {
    return (
      <Navigate
        to={`/orders/${placedOrderId}`}
        replace
        state={{ justPlaced: true }}
      />
    )
  }

  if (!cartReady) {
    return (
      <div className="container-xxl px-3 px-md-5 pt-4 mb-5">
        <ProductSkeleton count={2} />
      </div>
    )
  }

  if (lines.length === 0) {
    return <Navigate to="/cart" replace />
  }

  const carsToCheck = garageCars.length > 0 ? garageCars : selectedCar ? [selectedCar] : []
  const incompatibleParts =
    carsToCheck.length > 0
      ? lines
          .map((l) => l.product)
          .filter(
            (p) => p && !carsToCheck.some((car) => p.compat?.includes(car.carKey)),
          )
      : []

  const errors = validate(form, incompatibleParts.length > 0)
  const hasErrors = Object.keys(errors).length > 0

  const discount = calculateDiscount(total, form.promoCode)
  const finalTotal = total - discount

  function handleChange(e) {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
    if (Object.keys(serverErrors).length > 0) {
      setServerErrors({})
    }
  }

  function fieldError(clientField, apiField) {
    if (submitted && errors[clientField]) {
      return errors[clientField]
    }
    if (apiField && serverErrors[apiField]) {
      return [].concat(serverErrors[apiField]).join(' ')
    }
    return null
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitted(true)
    if (hasErrors) return

    setIsSubmitting(true)
    setSubmitError(null)
    setServerErrors({})

    try {
      const order = await createOrder({
        full_name: form.name.trim(),
        phone: form.phone.trim(),
        address: form.delivery === 'courier' ? form.address.trim() : 'Самовывоз',
        comment: form.comment.trim(),
        confirm_incompatible: form.confirmIncompatible,
        items: lines.map((l) => ({
          product_id: Number(l.productId),
          quantity: typeof l.quantity === 'number' ? l.quantity : 1,
        })),
      })

      setPlacedOrderId(order.id)
      clearCart()
      bumpCatalogVersion()
    } catch (err) {
      if (err.data && typeof err.data === 'object') {
        setServerErrors(err.data)
      }
      setSubmitError(err.message)
      setIsSubmitting(false)
    }
  }

  const nameErr = fieldError('name', 'full_name')
  const phoneErr = fieldError('phone', 'phone')
  const addressErr = fieldError('address', 'address')
  const commentErr = serverErrors.comment
    ? [].concat(serverErrors.comment).join(' ')
    : null

  return (
    <div className="container-xxl px-3 px-md-5 pt-4 mb-5">
      <div className="mb-4 border-bottom pb-3">
        <div
          className="font-sans-luxury text-muted mb-1"
          style={{ fontSize: '0.75rem' }}
        >
          ПОДТВЕРЖДЕНИЕ ЗАКАЗА
        </div>
        <h1 className="font-serif-luxury display-6 mb-0">Оформление доставки</h1>
      </div>

      {incompatibleParts.length > 0 && (
        <div className="alert alert-warning d-flex align-items-start gap-3 p-4 mb-4 border">
          <i
            className="bi bi-exclamation-triangle fs-4"
            style={{ color: 'var(--color-warning)' }}
          />
          <div>
            <h6 className="font-sans-luxury mb-1">ПРОВЕРЬТЕ СОВМЕСТИМОСТЬ</h6>
            <p className="mb-0 small text-muted">
              Внимание: следующие запчасти не совместимы с выбранной машиной из
              вашего гаража:
              <strong className="text-dark ms-1">
                {incompatibleParts.map((p) => p.title).join(', ')}
              </strong>
              . Вы можете продолжить оформление, если приобретаете деталь для
              другого автомобиля.
            </p>
          </div>
        </div>
      )}

      <div className="row g-5">
        <div className="col-lg-7">
          <div className="card border">
            <div className="card-header bg-white py-3">
              ДАННЫЕ ПОЛУЧАТЕЛЯ И АДРЕС ДОСТАВКИ
            </div>
            <div className="card-body p-4 p-lg-5">
              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label htmlFor="checkoutName" className="form-label label-caps">
                    Имя заказчика *
                  </label>
                  <input
                    id="checkoutName"
                    name="name"
                    className="form-control form-control-sm"
                    placeholder="Иван Петров"
                    value={form.name}
                    onChange={handleChange}
                  />
                  {nameErr && <div className="text-danger small mt-1">{nameErr}</div>}
                </div>

                <div className="mb-3">
                  <label htmlFor="checkoutPhone" className="form-label label-caps">
                    Номер телефона *
                  </label>
                  <input
                    id="checkoutPhone"
                    name="phone"
                    type="tel"
                    className="form-control form-control-sm"
                    placeholder="+7 913 111-22-33"
                    value={form.phone}
                    onChange={handleChange}
                  />
                  {phoneErr && <div className="text-danger small mt-1">{phoneErr}</div>}
                </div>

                <div className="mb-3">
                  <span className="form-label label-caps d-block">Способ доставки</span>
                  <div className="d-flex gap-4 mt-1">
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="radio"
                        name="delivery"
                        id="delPickup"
                        value="pickup"
                        checked={form.delivery === 'pickup'}
                        onChange={handleChange}
                      />
                      <label className="form-check-label small" htmlFor="delPickup">
                        Самовывоз со склада (бесплатно)
                      </label>
                    </div>
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="radio"
                        name="delivery"
                        id="delCourier"
                        value="courier"
                        checked={form.delivery === 'courier'}
                        onChange={handleChange}
                      />
                      <label className="form-check-label small" htmlFor="delCourier">
                        Курьерская доставка
                      </label>
                    </div>
                  </div>
                </div>

                {form.delivery === 'courier' && (
                  <div className="mb-3">
                    <label htmlFor="checkoutAddress" className="form-label label-caps">
                      Адрес доставки *
                    </label>
                    <input
                      id="checkoutAddress"
                      name="address"
                      className="form-control form-control-sm"
                      placeholder="г. Новосибирск, ул. Ленина, д. 10"
                      value={form.address}
                      onChange={handleChange}
                    />
                    {addressErr && (
                      <div className="text-danger small mt-1">{addressErr}</div>
                    )}
                  </div>
                )}

                <div className="mb-3">
                  <label htmlFor="checkoutComment" className="form-label label-caps">
                    VIN-код авто или комментарий к заказу
                  </label>
                  <textarea
                    id="checkoutComment"
                    name="comment"
                    rows="2"
                    className="form-control form-control-sm"
                    placeholder="Например: Toyota Camry 2018 (VIN: JTNB11...)"
                    value={form.comment}
                    onChange={handleChange}
                  />
                  {commentErr && (
                    <div className="text-danger small mt-1">{commentErr}</div>
                  )}
                </div>

                <div className="mb-3">
                  <label htmlFor="checkoutPromo" className="form-label label-caps">
                    Промокод
                  </label>
                  <input
                    id="checkoutPromo"
                    name="promoCode"
                    className="form-control form-control-sm"
                    placeholder="STUDENT10 или AUTOPARTS10"
                    value={form.promoCode}
                    onChange={handleChange}
                  />
                  {submitted && errors.promoCode && (
                    <div className="text-danger small mt-1">
                      {errors.promoCode}
                    </div>
                  )}
                </div>

                {incompatibleParts.length > 0 && (
                  <div className="mb-3 form-check">
                    <input
                      type="checkbox"
                      name="confirmIncompatible"
                      className="form-check-input"
                      id="confirmIncompatibleCheck"
                      checked={form.confirmIncompatible}
                      onChange={handleChange}
                    />
                    <label
                      className="form-check-label small text-dark fw-semibold"
                      htmlFor="confirmIncompatibleCheck"
                    >
                      Подтверждаю оформление заказа с деталями, несовместимыми с моим
                      гаражом *
                    </label>
                    {submitted && errors.confirmIncompatible && (
                      <div className="text-danger small mt-1">
                        {errors.confirmIncompatible}
                      </div>
                    )}
                  </div>
                )}

                <div className="mb-4 form-check">
                  <input
                    type="checkbox"
                    name="agree"
                    className="form-check-input"
                    id="agreeCheck"
                    checked={form.agree}
                    onChange={handleChange}
                  />
                  <label
                    className="form-check-label small text-muted"
                    htmlFor="agreeCheck"
                  >
                    Согласен на обработку персональных данных и условия
                    доставки *
                  </label>
                  {submitted && errors.agree && (
                    <div className="text-danger small mt-1">{errors.agree}</div>
                  )}
                </div>

                {submitError && (
                  <div className="alert alert-danger small mb-3" role="alert">
                    Не удалось оформить заказ: {submitError}
                  </div>
                )}

                <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mt-4 pt-3 border-top">
                  <Link
                    to="/cart"
                    className="font-sans-luxury text-muted text-decoration-none"
                    style={{ fontSize: '0.75rem' }}
                  >
                    ← ВЕРНУТЬСЯ В КОРЗИНУ
                  </Link>
                  <button
                    className="btn-cartier-dark px-5"
                    type="submit"
                    disabled={isSubmitting || (submitted && hasErrors)}
                  >
                    {isSubmitting ? 'ОТПРАВКА…' : 'ПОДТВЕРДИТЬ ЗАКАЗ'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card sticky-top border shadow-sm" style={{ top: '120px' }}>
            <div className="card-header bg-white py-3">СОСТАВ ВАШЕГО ЗАКАЗА</div>
            <ul className="list-group list-group-flush">
              {lines.map((line) => {
                const qty =
                  typeof line.quantity === 'number' ? line.quantity : 1
                return (
                  <li
                    key={line.productId}
                    className="list-group-item d-flex justify-content-between align-items-center py-3 px-4"
                  >
                    <div>
                      <div className="font-serif-luxury fs-6">
                        {line.product.title}
                      </div>
                      <small className="text-muted">
                        <span className="badge-sku me-1">
                          {line.product.sku}
                        </span>{' '}
                        × {qty} шт.
                      </small>
                    </div>
                    <span className="text-nowrap font-serif-luxury fs-5 fw-semibold">
                      {formatPrice(line.product.price * qty)}
                    </span>
                  </li>
                )
              })}

              {discount > 0 && (
                <li
                  className="list-group-item d-flex justify-content-between align-items-center py-2 px-4"
                  style={{ background: '#edf7ee' }}
                >
                  <span className="font-sans-luxury text-success small">
                    СКИДКА ПО ПРОМОКОДУ (10%):
                  </span>
                  <span className="font-serif-luxury text-success fw-bold">
                    −{formatPrice(discount)}
                  </span>
                </li>
              )}

              <li
                className="list-group-item d-flex justify-content-between align-items-center py-4 px-4"
                style={{ background: 'var(--color-alabaster)' }}
              >
                <span className="font-sans-luxury text-dark fw-bold">
                  ИТОГО К ОПЛАТЕ:
                </span>
                <span className="font-serif-luxury fs-3 text-nowrap text-dark fw-bold">
                  {formatPrice(finalTotal)}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CheckoutPage
