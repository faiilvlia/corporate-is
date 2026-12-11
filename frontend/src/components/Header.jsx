import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../context/AuthContext.js'
import { useCart } from '../context/CartContext.js'
import { useCatalog } from '../context/CatalogContext.js'
import { useGarage } from '../context/GarageContext.js'
import { categoriesList } from '../data/autopartsData.js'

function Header({ onOpenAddCarModal, onToggleMenu }) {
  const [garageOpen, setGarageOpen] = useState(false)
  const { user, logout } = useAuth()
  const { categories } = useCatalog()
  const { count } = useCart()
  const { garageCars, selectedCar, selectCar, removeCar } = useGarage()
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()

  const searchQuery = searchParams.get('q') ?? ''
  const navCategories =
    categories.length > 0
      ? categories
      : categoriesList.filter((cat) => cat.slug !== '')

  function handleSearchChange(value) {
    const isCatalogRoute =
      location.pathname === '/' || location.pathname.startsWith('/category/')
    if (isCatalogRoute) {
      const next = new URLSearchParams(searchParams)
      if (value) {
        next.set('q', value)
      } else {
        next.delete('q')
      }
      next.delete('page')
      setSearchParams(next, { replace: true })
    } else {
      navigate(value ? `/?q=${encodeURIComponent(value)}` : '/')
    }
  }

  return (
    <header className="cartier-floating-header">
      <div className="cartier-header-inner">
        {/* Левая часть: кнопка меню + десктопный поиск */}
        <div className="d-flex align-items-center gap-3">
          <button
            type="button"
            className="menu-trigger-btn"
            onClick={() => onToggleMenu(true)}
            aria-label="Меню навигации"
          >
            <span className="menu-trigger-bars" aria-hidden="true">
              <span />
              <span />
            </span>
            <span className="menu-trigger-label d-none d-sm-inline">МЕНЮ</span>
          </button>

          {/* Постоянный десктопный поиск в шапке */}
          <div className="header-search d-none d-lg-flex" role="search">
            <i className="bi bi-search header-search-icon" aria-hidden="true" />
            <input
              type="search"
              aria-label="Поиск по каталогу"
              className="header-search-input"
              placeholder="Поиск по названию, артикулу или OEM..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>
        </div>

        {/* Центр: Логотип бренда */}
        <Link to="/" className="cartier-brand-center text-decoration-none">
          <span className="cartier-main-logo">Veloce</span>
          <span className="cartier-sub-logo">ОРИГИНАЛЬНЫЕ КОМПЛЕКТУЮЩИЕ</span>
        </Link>

        {/* Правая часть: Гараж, Корзина, Профиль */}
        <div className="cartier-header-utilities">
          {/* Выпадающий список гаража */}
          <div className="dropdown position-relative">
            <button
              type="button"
              className="utility-link border-0 bg-transparent"
              onClick={() => setGarageOpen(!garageOpen)}
              title="Мой гараж"
            >
              <i className="bi bi-car-front" />
              <span className="d-none d-md-inline ms-1">
                {selectedCar
                  ? `${selectedCar.brand} ${selectedCar.model} (${selectedCar.year})`
                  : `ГАРАЖ (${garageCars.length})`}
              </span>
            </button>

            {garageOpen && (
              <div
                className="dropdown-menu dropdown-menu-end p-3 border shadow-sm show"
                style={{
                  minWidth: '300px',
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  zIndex: 1050,
                  background: '#ffffff',
                }}
              >
                <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                  <span
                    className="font-sans-luxury text-muted"
                    style={{ fontSize: '0.75rem' }}
                  >
                    МОЙ ГАРАЖ
                  </span>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none font-sans-luxury text-dark"
                    style={{ fontSize: '0.75rem' }}
                    onClick={() => {
                      setGarageOpen(false)
                      onOpenAddCarModal()
                    }}
                  >
                    + ДОБАВИТЬ
                  </button>
                </div>

                {garageCars.length > 0 ? (
                  <ul className="list-unstyled mb-0">
                    {garageCars.map((car) => {
                      const isSelected =
                        selectedCar && selectedCar.id === car.id
                      return (
                        <li
                          key={car.id}
                          className="d-flex justify-content-between align-items-center py-2 border-bottom"
                        >
                          <button
                            type="button"
                            className={`btn btn-link p-0 text-decoration-none text-start small ${
                              isSelected
                                ? 'fw-bold text-dark'
                                : 'text-secondary'
                            }`}
                            onClick={() => {
                              selectCar(isSelected ? null : car)
                              setGarageOpen(false)
                            }}
                          >
                            {isSelected ? '✓ ' : ''}
                            {car.brand} {car.model} ({car.year})
                          </button>
                          <button
                            type="button"
                            className="btn btn-link text-muted p-0 ms-2"
                            title="Удалить из гаража"
                            onClick={() => removeCar(car.id)}
                          >
                            ✕
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <div className="small text-muted py-2">
                    В гараже пока нет автомобилей. Добавьте свой автомобиль для
                    проверки совместимости.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Корзина */}
          <NavLink
            to="/cart"
            className={({ isActive }) =>
              `utility-link text-decoration-none ${isActive ? 'veloce-nav-active' : ''}`
            }
            title="Корзина"
          >
            <i className="bi bi-bag" />
            <span className="d-none d-md-inline ms-1">КОРЗИНА</span>
            {count > 0 && <span className="cart-counter-dot ms-1">{count}</span>}
          </NavLink>

          {/* Аккаунт */}
          {user ? (
            <>
              {user.is_manager && (
                <NavLink
                  to="/manager/orders"
                  className={({ isActive }) =>
                    `utility-link text-decoration-none text-danger fw-semibold d-none d-lg-inline-flex ${
                      isActive ? 'veloce-nav-active' : ''
                    }`
                  }
                >
                  <i className="bi bi-briefcase me-1" />
                  <span>ПАНЕЛЬ МЕНЕДЖЕРА</span>
                </NavLink>
              )}
              <NavLink
                to="/orders"
                className={({ isActive }) =>
                  `utility-link text-decoration-none d-none d-xl-inline-flex ${
                    isActive ? 'veloce-nav-active' : ''
                  }`
                }
              >
                <i className="bi bi-box-seam me-1" />
                <span>ЗАКАЗЫ</span>
              </NavLink>
              <NavLink
                to="/profile"
                className={({ isActive }) =>
                  `utility-link text-decoration-none d-none d-sm-inline-flex ${
                    isActive ? 'veloce-nav-active' : ''
                  }`
                }
                title="Профиль"
              >
                <i className="bi bi-person me-1" />
                <span>{user.username}</span>
              </NavLink>
              <button
                type="button"
                className="utility-link border-0 bg-transparent text-muted d-none d-md-inline-flex"
                onClick={logout}
                title="Выйти"
              >
                ВЫЙТИ
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `utility-link text-decoration-none d-none d-sm-inline-flex ${
                    isActive ? 'veloce-nav-active' : ''
                  }`
                }
              >
                ВОЙТИ
              </NavLink>
              <NavLink
                to="/register"
                className={({ isActive }) =>
                  `utility-link text-decoration-none d-none d-xl-inline-flex ${
                    isActive ? 'veloce-nav-active' : ''
                  }`
                }
              >
                РЕГИСТРАЦИЯ
              </NavLink>
            </>
          )}
        </div>
      </div>

      {/* Полоса категорий с NavLink */}
      <nav
        className="veloce-category-nav d-none d-md-flex justify-content-center gap-4 px-3 py-2 border-top"
        aria-label="Категории автозапчастей"
      >
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `veloce-cat-link ${isActive ? 'active' : ''}`
          }
        >
          Каталог
        </NavLink>
        {navCategories.map((cat) => (
          <NavLink
            key={cat.slug}
            to={`/category/${cat.slug}`}
            className={({ isActive }) =>
              `veloce-cat-link ${isActive ? 'active' : ''}`
            }
          >
            {cat.name}
          </NavLink>
        ))}
      </nav>
    </header>
  )
}

export default Header
