import { Suspense } from 'react'
import { Link, NavLink, Outlet, useNavigation } from 'react-router'
import { useAuth } from '../context/AuthContext.js'
import ErrorBoundary from './ErrorBoundary.jsx'

function ManagerLayout() {
  const { user, logout } = useAuth()
  const navigation = useNavigation()
  const isNavigating = navigation.state !== 'idle'

  return (
    <div className="min-vh-100 d-flex flex-column bg-light">
      {isNavigating && (
        <div
          className="veloce-route-progress"
          role="progressbar"
          aria-label="Загрузка страницы"
        />
      )}

      <header className="bg-dark text-white border-bottom border-secondary">
        <div className="container-xxl px-3 px-md-5 py-3 d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div className="d-flex flex-wrap align-items-center gap-3">
            <Link
              to="/manager/orders"
              className="text-white text-decoration-none font-serif-luxury fs-4"
            >
              Veloce <span className="fs-6 text-warning font-sans-luxury">STAFF</span>
            </Link>
            <nav className="d-flex flex-wrap gap-2" aria-label="Навигация персонала">
              <NavLink
                to="/manager/orders"
                className={({ isActive }) =>
                  `btn btn-sm ${isActive ? 'btn-light text-dark' : 'btn-outline-light'}`
                }
              >
                Заказы
              </NavLink>
              <NavLink
                to="/manager/products"
                className={({ isActive }) =>
                  `btn btn-sm ${isActive ? 'btn-light text-dark' : 'btn-outline-light'}`
                }
              >
                Каталог
              </NavLink>
              <NavLink
                to="/manager/reviews"
                className={({ isActive }) =>
                  `btn btn-sm ${isActive ? 'btn-light text-dark' : 'btn-outline-light'}`
                }
              >
                Отзывы (М1)
              </NavLink>
            </nav>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-3 small">
            <Link to="/" className="text-white-50 text-decoration-none">
              ← На витрину
            </Link>
            <span className="text-white-50">
              Сотрудник: <strong className="text-white">{user?.username}</strong>
            </span>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm text-white"
              onClick={logout}
            >
              Выйти
            </button>
          </div>
        </div>
      </header>

      <main className="flex-grow-1 py-4">
        <ErrorBoundary>
          <Suspense
            fallback={
              <div className="container-xxl px-3 px-md-5 py-5 text-muted">
                Загрузка рабочего места…
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  )
}

export default ManagerLayout
