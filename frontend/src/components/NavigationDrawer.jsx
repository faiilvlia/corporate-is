import { Link, NavLink } from 'react-router'
import { useAuth } from '../context/AuthContext.js'
import { useCatalog } from '../context/CatalogContext.js'
import { categoriesList } from '../data/autopartsData.js'

function NavigationDrawer({ isOpen, onClose }) {
  const { user, logout } = useAuth()
  const { categories } = useCatalog()

  const drawerCategories = [
    { slug: '', name: 'ВСЕ АВТОЗАПЧАСТИ', sub: 'ПОЛНЫЙ КАТАЛОГ КОМПЛЕКТУЮЩИХ' },
    ...(categories.length > 0
      ? categories.map((c) => ({
          slug: c.slug,
          name: c.name,
          sub: c.description || 'ОРИГИНАЛ И OEM',
        }))
      : categoriesList.filter((c) => c.slug !== '')),
  ]

  return (
    <>
      <div
        className={`app-menu-backdrop ${isOpen ? 'is-open' : ''}`}
        onClick={onClose}
      />
      <aside
        className={`app-menu-drawer ${isOpen ? 'is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Меню навигации"
      >
        <div>
          <button
            type="button"
            className="app-menu-close-btn"
            onClick={onClose}
            aria-label="Закрыть меню"
          >
            <span>✕</span> <span>ЗАКРЫТЬ</span>
          </button>
        </div>

        <div className="app-menu-title">
          <div className="t-top">
            <span className="fst-italic fw-light">Авто</span>{' '}
            <span className="text-uppercase">ЗАПЧАСТИ</span>
          </div>
          <div className="t-bottom">
            <span className="fst-italic fw-light">Магазин</span>{' '}
            <span className="text-uppercase">Veloce</span>
          </div>
        </div>

        <div className="app-menu-chapter-heading">КАТЕГОРИИ</div>

        <div className="d-flex flex-column gap-2">
          {drawerCategories.map((cat, idx) => (
            <NavLink
              key={cat.slug || 'all'}
              to={cat.slug ? `/category/${cat.slug}` : '/'}
              end={cat.slug === ''}
              className={({ isActive }) =>
                `app-menu-item text-start text-decoration-none w-100 ${
                  isActive ? 'fw-bold' : ''
                }`
              }
              onClick={onClose}
            >
              <div className="menu-gem-part">
                <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                  {idx % 5 === 0 && (
                    <polygon
                      points="20,4 36,14 30,36 10,36 4,14"
                      fill="#5b6d82"
                      stroke="#5b6d82"
                      strokeWidth="1.2"
                    />
                  )}
                  {idx % 5 === 1 && (
                    <rect
                      x="12"
                      y="8"
                      width="16"
                      height="24"
                      rx="3"
                      fill="#146b42"
                      stroke="#146b42"
                      strokeWidth="1.2"
                    />
                  )}
                  {idx % 5 === 2 && (
                    <circle
                      cx="20"
                      cy="20"
                      r="14"
                      fill="#a40b40"
                      stroke="#a40b40"
                      strokeWidth="1.2"
                    />
                  )}
                  {idx % 5 === 3 && (
                    <circle
                      cx="20"
                      cy="20"
                      r="14"
                      fill="#244b8a"
                      stroke="#244b8a"
                      strokeWidth="1.2"
                    />
                  )}
                  {idx % 5 === 4 && (
                    <path
                      d="M16 6h8v28h-8z"
                      fill="#d49b27"
                      stroke="#d49b27"
                      strokeWidth="1.2"
                    />
                  )}
                </svg>
              </div>
              <div>
                <span className="app-menu-item-title">{cat.name}</span>
                <span className="app-menu-item-sub">{cat.sub}</span>
              </div>
            </NavLink>
          ))}
        </div>

        <div className="app-menu-chapter-heading mt-4">АККАУНТ</div>
        {user ? (
          <div className="p-3">
            <div className="font-sans-luxury text-muted mb-2 small">
              ВЫ ВОШЛИ КАК: <strong>{user.username}</strong>
            </div>
            {user.is_manager && (
              <Link
                to="/manager/orders"
                className="app-menu-item-title d-block mb-2 text-decoration-none text-danger"
                onClick={onClose}
              >
                <i className="bi bi-briefcase me-2" /> ПАНЕЛЬ МЕНЕДЖЕРА
              </Link>
            )}
            <Link
              to="/orders"
              className="app-menu-item-title d-block mb-2 text-decoration-none"
              onClick={onClose}
            >
              <i className="bi bi-box-seam me-2" /> МОИ ЗАКАЗЫ
            </Link>
            <Link
              to="/profile"
              className="app-menu-item-title d-block mb-3 text-decoration-none"
              onClick={onClose}
            >
              <i className="bi bi-person me-2" /> ПРОФИЛЬ
            </Link>
            <button
              type="button"
              className="btn-cartier btn-sm w-100"
              onClick={() => {
                logout()
                onClose()
              }}
            >
              ВЫЙТИ ИЗ КАБИНЕТА
            </button>
          </div>
        ) : (
          <div className="p-3">
            <p className="small text-muted mb-3">
              Войдите в личный кабинет для оформления заказов и публикации отзывов.
            </p>
            <div className="d-flex gap-2">
              <Link
                to="/login"
                className="btn-cartier-dark btn-sm flex-fill text-center text-decoration-none"
                onClick={onClose}
              >
                ВОЙТИ
              </Link>
              <Link
                to="/register"
                className="btn-cartier btn-sm flex-fill text-center text-decoration-none"
                onClick={onClose}
              >
                РЕГИСТРАЦИЯ
              </Link>
            </div>
          </div>
        )}
      </aside>
    </>
  )
}

export default NavigationDrawer
