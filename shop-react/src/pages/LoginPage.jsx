import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'

function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useDocumentTitle('Вход')

  const from = location.state?.from ?? '/'

  if (user !== null && !isSubmitting) {
    return <Navigate to="/" replace />
  }

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)
    try {
      await login(form.username, form.password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(
        err.status === 401
          ? 'Неверное имя пользователя или пароль'
          : err.message,
      )
      setIsSubmitting(false)
    }
  }

  return (
    <div className="container-xxl px-3 px-md-5 pt-4 mb-5">
      <div
        className="card border shadow-sm bg-white p-4 p-lg-5 mx-auto"
        style={{ maxWidth: '480px' }}
      >
        <div
          className="font-sans-luxury text-muted mb-1"
          style={{ fontSize: '0.75rem' }}
        >
          ЛИЧНЫЙ КАБИНЕТ
        </div>
        <h1 className="font-serif-luxury display-6 mb-3">Вход в магазин</h1>

        {location.state?.from && (
          <div className="alert alert-info small py-2 mb-3">
            Чтобы продолжить, войдите в свою учётную запись.
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="loginUsername" className="form-label label-caps">
              Имя пользователя *
            </label>
            <input
              id="loginUsername"
              name="username"
              className="form-control form-control-sm"
              autoComplete="username"
              value={form.username}
              onChange={handleChange}
              required
            />
          </div>

          <div className="mb-3">
            <label htmlFor="loginPassword" className="form-label label-caps">
              Пароль *
            </label>
            <input
              id="loginPassword"
              name="password"
              type="password"
              className="form-control form-control-sm"
              autoComplete="current-password"
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>

          {error && <div className="alert alert-danger small py-2 mb-3">{error}</div>}

          <button
            type="submit"
            className="btn-cartier-dark w-100 mb-3"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'ВХОДИМ…' : 'ВОЙТИ'}
          </button>
        </form>

        <div className="small text-muted text-center border-top pt-3">
          Нет учётной записи?{' '}
          <Link to="/register" state={location.state} className="fw-semibold">
            Зарегистрироваться
          </Link>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
