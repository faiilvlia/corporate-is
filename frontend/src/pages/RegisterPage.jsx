import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'

const initialForm = {
  username: '',
  email: '',
  first_name: '',
  last_name: '',
  phone: '',
  password: '',
  password2: '',
}

function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState(initialForm)
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useDocumentTitle('Регистрация')

  if (user !== null && !isSubmitting) {
    return <Navigate to="/" replace />
  }

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: null }))
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (form.password !== form.password2) {
      setFieldErrors({ password2: ['Пароли не совпадают'] })
      return
    }
    setIsSubmitting(true)
    setError(null)
    setFieldErrors({})

    try {
      await register({
        username: form.username,
        email: form.email,
        first_name: form.first_name,
        last_name: form.last_name,
        phone: form.phone,
        password: form.password,
      })
      navigate(location.state?.from ?? '/', { replace: true })
    } catch (err) {
      if (err.data && typeof err.data === 'object') {
        setFieldErrors(err.data)
      } else {
        setError(err.message)
      }
      setIsSubmitting(false)
    }
  }

  function renderFieldError(field) {
    if (!fieldErrors[field]) return null
    return (
      <div className="text-danger small mt-1">
        {[].concat(fieldErrors[field]).join(' ')}
      </div>
    )
  }

  return (
    <div className="container-xxl px-3 px-md-5 pt-4 mb-5">
      <div
        className="card border shadow-sm bg-white p-4 p-lg-5 mx-auto"
        style={{ maxWidth: '520px' }}
      >
        <div
          className="font-sans-luxury text-muted mb-1"
          style={{ fontSize: '0.75rem' }}
        >
          НОВЫЙ ПОКУПАТЕЛЬ
        </div>
        <h1 className="font-serif-luxury display-6 mb-3">Регистрация</h1>

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="regUsername" className="form-label label-caps">
              Имя пользователя *
            </label>
            <input
              id="regUsername"
              name="username"
              className="form-control form-control-sm"
              autoComplete="username"
              value={form.username}
              onChange={handleChange}
              required
            />
            {renderFieldError('username')}
          </div>

          <div className="row g-2 mb-3">
            <div className="col-sm-6">
              <label htmlFor="regFirst" className="form-label label-caps">
                Имя
              </label>
              <input
                id="regFirst"
                name="first_name"
                className="form-control form-control-sm"
                value={form.first_name}
                onChange={handleChange}
              />
              {renderFieldError('first_name')}
            </div>
            <div className="col-sm-6">
              <label htmlFor="regLast" className="form-label label-caps">
                Фамилия
              </label>
              <input
                id="regLast"
                name="last_name"
                className="form-control form-control-sm"
                value={form.last_name}
                onChange={handleChange}
              />
              {renderFieldError('last_name')}
            </div>
          </div>

          <div className="mb-3">
            <label htmlFor="regEmail" className="form-label label-caps">
              Электронная почта
            </label>
            <input
              id="regEmail"
              name="email"
              type="email"
              className="form-control form-control-sm"
              value={form.email}
              onChange={handleChange}
            />
            {renderFieldError('email')}
          </div>

          <div className="mb-3">
            <label htmlFor="regPhone" className="form-label label-caps">
              Телефон
            </label>
            <input
              id="regPhone"
              name="phone"
              type="tel"
              className="form-control form-control-sm"
              placeholder="+7 913 111-22-33"
              value={form.phone}
              onChange={handleChange}
            />
            {renderFieldError('phone')}
          </div>

          <div className="mb-3">
            <label htmlFor="regPassword" className="form-label label-caps">
              Пароль *
            </label>
            <input
              id="regPassword"
              name="password"
              type="password"
              className="form-control form-control-sm"
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange}
              required
            />
            {renderFieldError('password')}
          </div>

          <div className="mb-3">
            <label htmlFor="regPassword2" className="form-label label-caps">
              Пароль ещё раз *
            </label>
            <input
              id="regPassword2"
              name="password2"
              type="password"
              className="form-control form-control-sm"
              autoComplete="new-password"
              value={form.password2}
              onChange={handleChange}
              required
            />
            {renderFieldError('password2')}
          </div>

          {error && <div className="alert alert-danger small py-2 mb-3">{error}</div>}
          {renderFieldError('detail')}

          <button
            type="submit"
            className="btn-cartier-dark w-100 mb-3"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'РЕГИСТРИРУЕМ…' : 'ЗАРЕГИСТРИРОВАТЬСЯ'}
          </button>
        </form>

        <div className="small text-muted text-center border-top pt-3">
          Уже есть учётная запись?{' '}
          <Link to="/login" state={location.state} className="fw-semibold">
            Войти
          </Link>
        </div>
      </div>
    </div>
  )
}

export default RegisterPage
