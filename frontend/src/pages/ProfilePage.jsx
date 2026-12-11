import { useState } from 'react'
import { useAuth } from '../context/AuthContext.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'

function ProfilePage() {
  const { user, updateProfile } = useAuth()
  const [form, setForm] = useState({
    first_name: user?.first_name ?? '',
    last_name: user?.last_name ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useDocumentTitle('Профиль')

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setSaved(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)
    setFieldErrors({})
    setSaved(false)

    try {
      await updateProfile(form)
      setSaved(true)
    } catch (err) {
      if (err.data && typeof err.data === 'object') {
        setFieldErrors(err.data)
      } else {
        setError(err.message)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="container-xxl px-3 px-md-5 pt-4 mb-5">
      <div
        className="card border shadow-sm bg-white p-4 p-lg-5 mx-auto"
        style={{ maxWidth: '580px' }}
      >
        <div
          className="font-sans-luxury text-muted mb-1"
          style={{ fontSize: '0.75rem' }}
        >
          УЧЁТНАЯ ЗАПИСЬ: {user?.username}
        </div>
        <h1 className="font-serif-luxury display-6 mb-4">Профиль покупателя</h1>

        {saved && (
          <div className="alert alert-success small py-2 mb-3">
            Изменения сохранены и будут подставляться при оформлении заказа.
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="row g-3 mb-3">
            <div className="col-sm-6">
              <label htmlFor="profFirst" className="form-label label-caps">
                Имя
              </label>
              <input
                id="profFirst"
                name="first_name"
                className="form-control form-control-sm"
                value={form.first_name}
                onChange={handleChange}
              />
              {fieldErrors.first_name && (
                <div className="text-danger small mt-1">
                  {[].concat(fieldErrors.first_name).join(' ')}
                </div>
              )}
            </div>
            <div className="col-sm-6">
              <label htmlFor="profLast" className="form-label label-caps">
                Фамилия
              </label>
              <input
                id="profLast"
                name="last_name"
                className="form-control form-control-sm"
                value={form.last_name}
                onChange={handleChange}
              />
              {fieldErrors.last_name && (
                <div className="text-danger small mt-1">
                  {[].concat(fieldErrors.last_name).join(' ')}
                </div>
              )}
            </div>
          </div>

          <div className="mb-3">
            <label htmlFor="profEmail" className="form-label label-caps">
              Электронная почта
            </label>
            <input
              id="profEmail"
              name="email"
              type="email"
              className="form-control form-control-sm"
              value={form.email}
              onChange={handleChange}
            />
            {fieldErrors.email && (
              <div className="text-danger small mt-1">
                {[].concat(fieldErrors.email).join(' ')}
              </div>
            )}
          </div>

          <div className="mb-4">
            <label htmlFor="profPhone" className="form-label label-caps">
              Контактный телефон
            </label>
            <input
              id="profPhone"
              name="phone"
              type="tel"
              className="form-control form-control-sm"
              value={form.phone}
              onChange={handleChange}
            />
            {fieldErrors.phone && (
              <div className="text-danger small mt-1">
                {[].concat(fieldErrors.phone).join(' ')}
              </div>
            )}
          </div>

          {error && <div className="alert alert-danger small py-2 mb-3">{error}</div>}

          <button
            type="submit"
            className="btn-cartier-dark px-4"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'СОХРАНЕНИЕ…' : 'СОХРАНИТЬ ИЗМЕНЕНИЯ'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default ProfilePage
