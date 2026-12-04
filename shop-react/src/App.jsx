import { useState, useReducer, useEffect } from 'react'
import CursorFollower from './components/CursorFollower.jsx'
import Header from './components/Header.jsx'
import NavigationDrawer from './components/NavigationDrawer.jsx'
import AddCarModal from './components/AddCarModal.jsx'
import HeroLanding from './components/HeroLanding.jsx'
import SidebarFilters from './components/SidebarFilters.jsx'
import ProductList from './components/ProductList.jsx'
import ProductDetails from './components/ProductDetails.jsx'
import ProductSkeleton from './components/ProductSkeleton.jsx'
import CartPage from './components/CartPage.jsx'
import CheckoutPage from './components/CheckoutPage.jsx'
import Footer from './components/Footer.jsx'
import { createOrder, fetchProducts } from './api.js'
import { useFetch } from './hooks/useFetch.js'
import { cartReducer } from './utils/cartReducer.js'
import { loadCart, saveCart } from './utils/cartStorage.js'
import { initialFiltersState, loadFilters, saveFilters } from './utils/filterStorage.js'
import { formatPrice } from './utils/format.js'
import './shop.css'
import './App.css'

const initialGarageCars = [
  {
    id: 'toyota_camry_2018_default',
    brand: 'Toyota',
    model: 'Camry',
    year: 2018,
    carKey: 'Toyota_Camry',
  },
]

function App() {
  const [knownProducts, setKnownProducts] = useState({})
  const [totalCatalogCount, setTotalCatalogCount] = useState(0)
  const [cartItems, dispatch] = useReducer(cartReducer, undefined, loadCart)
  const [currentView, setCurrentView] = useState('catalog') // 'catalog' | 'cart' | 'checkout'
  const [filters, setFilters] = useState(loadFilters)
  const [debouncedQuery, setDebouncedQuery] = useState(() => filters.query.trim())
  const [garageCars, setGarageCars] = useState(initialGarageCars)
  const [selectedCar, setSelectedCar] = useState(initialGarageCars[0])
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isAddCarModalOpen, setIsAddCarModalOpen] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [lastOrderSuccess, setLastOrderSuccess] = useState(null)

  useEffect(() => {
    saveCart(cartItems)
  }, [cartItems])

  useEffect(() => {
    saveFilters(filters)
  }, [filters])

  // Debounced server search (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(filters.query.trim())
    }, 300)
    return () => clearTimeout(timer)
  }, [filters.query])

  const {
    data: fetchedProducts,
    error: loadError,
    isLoading,
    reload: retryLoad,
  } = useFetch(
    (signal) => fetchProducts({ search: debouncedQuery, signal }),
    [debouncedQuery],
    {
      onSuccess(data) {
        setKnownProducts((prev) => {
          const next = { ...prev }
          for (const product of data) {
            next[product.id] = product
          }
          return next
        })
        if (debouncedQuery === '') {
          setTotalCatalogCount(data.length)
        }
      },
    },
  )

  const catalog = fetchedProducts ?? []

  // Caustic ambient glow tracking
  useEffect(() => {
    function handlePointerMove(e) {
      const glow = document.getElementById('causticAmbientGlow')
      if (glow) {
        const x = (e.clientX / window.innerWidth) * 100
        const y = (e.clientY / window.innerHeight) * 100
        glow.style.setProperty('--glow-x', `${x}%`)
        glow.style.setProperty('--glow-y', `${y}%`)
      }
    }
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', handlePointerMove)
  }, [])

  // Filtering products (текстовый поиск выполняется на сервере с debounce)
  const filteredProducts = catalog.filter((product) => {
    if (filters.category && product.category !== filters.category) {
      return false
    }

    if (filters.manufacturer && product.manufacturer !== filters.manufacturer) {
      return false
    }

    if (filters.onlyInStock && product.stock <= 0) {
      return false
    }

    if (filters.model && !product.compat.includes(filters.model)) {
      return false
    }

    return true
  })

  // Sorting products
  const sortedProducts = filteredProducts.toSorted((a, b) => {
    if (filters.sort === 'price-asc') return a.price - b.price
    if (filters.sort === 'price-desc') return b.price - a.price
    if (filters.sort === 'rating') return (b.rating || 0) - (a.rating || 0)
    if (filters.sort === 'title') return a.title.localeCompare(b.title, 'ru')
    return 0
  })

  // Cart calculations (прячем позиции без загруженных данных товара)
  const cartLines = cartItems
    .map((item) => ({
      ...item,
      product: knownProducts[item.productId],
    }))
    .filter((line) => line.product !== undefined)

  const cartCount = cartLines.reduce(
    (sum, line) => sum + (typeof line.quantity === 'number' ? line.quantity : 0),
    0,
  )

  const cartTotal = cartLines.reduce(
    (sum, line) =>
      sum +
      (line.product ? line.product.price : 0) *
        (typeof line.quantity === 'number' ? line.quantity : 0),
    0,
  )

  useEffect(() => {
    document.title =
      cartCount > 0
        ? `(${cartCount}) Veloce — Оригинальные комплектующие`
        : 'Veloce — Оригинальные комплектующие'
  }, [cartCount])

  function updateFilter(name, value) {
    setFilters((prev) => ({ ...prev, [name]: value }))
  }

  function resetFilters() {
    setFilters(initialFiltersState)
  }

  function handleSelectCategoryFromHero(category) {
    setFilters((prev) => ({ ...prev, category }))
    setCurrentView('catalog')
  }

  function getQuantity(productId) {
    const item = cartItems.find((i) => i.productId === productId)
    return item && typeof item.quantity === 'number' ? item.quantity : 0
  }

  function addToCart(productId) {
    dispatch({ type: 'add', productId })
    setLastOrderSuccess(null)
  }

  function changeQuantity(productId, delta) {
    dispatch({ type: 'changeQuantity', productId, delta })
  }

  function setQuantity(productId, quantity) {
    const product = knownProducts[productId]
    dispatch({
      type: 'setQuantity',
      productId,
      quantity,
      maxStock: product ? product.stock : 1,
    })
  }

  function removeFromCart(productId) {
    dispatch({ type: 'remove', productId })
  }

  function clearCart() {
    dispatch({ type: 'clear' })
  }

  function handleAddCar(newCar) {
    setGarageCars((prev) => [...prev, newCar])
    setSelectedCar(newCar)
  }

  function handleRemoveCar(carId) {
    setGarageCars((prev) => prev.filter((c) => c.id !== carId))
    if (selectedCar && selectedCar.id === carId) {
      setSelectedCar(null)
    }
  }

  async function handlePlaceOrder(orderData) {
    setIsSubmitting(true)
    setSubmitError(null)
    try {
      // Задание 4: свежая проверка остатков перед отправкой заказа на сервер
      const freshProducts = await fetchProducts()
      const freshMap = Object.fromEntries(freshProducts.map((p) => [p.id, p]))
      setKnownProducts((prev) => ({ ...prev, ...freshMap }))

      const shortages = []
      for (const line of cartLines) {
        const qty = typeof line.quantity === 'number' ? line.quantity : 1
        const actual = freshMap[line.productId]
        const availableStock = actual ? actual.stock : 0
        if (availableStock < qty) {
          shortages.push(
            `«${line.product.title}»: на складе ${availableStock} шт., в корзине ${qty} шт.`,
          )
        }
      }

      if (shortages.length > 0) {
        setSubmitError(
          `Недостаточно товара на складе: ${shortages.join('; ')}`,
        )
        return
      }

      const order = await createOrder({
        customer: orderData,
        items: cartLines.map((l) => ({
          productId: l.productId,
          title: l.product ? l.product.title : '',
          sku: l.product ? l.product.sku : '',
          price: l.product ? l.product.price : 0,
          quantity: typeof l.quantity === 'number' ? l.quantity : 1,
        })),
        discount: orderData.discount || 0,
        total: orderData.finalTotal ?? cartTotal,
        createdAt: new Date().toISOString(),
      })

      dispatch({ type: 'clear' })
      setLastOrderSuccess(order)
      setCurrentView('catalog')
    } catch (error) {
      setSubmitError(error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const showHero =
    currentView === 'catalog' &&
    !filters.category &&
    !filters.query &&
    !filters.brand &&
    !filters.model &&
    !filters.manufacturer

  return (
    <div className="veloce-exact-app">
      {/* Caustic Ambient Glow */}
      <div className="caustic-ambient-glow" id="causticAmbientGlow" aria-hidden="true" />

      {/* Инерционный курсор */}
      <CursorFollower label="ВЫБЕРИТЕ УЗЕЛ" />

      {/* Боковое меню */}
      <NavigationDrawer
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onSelectCategory={(category) => {
          updateFilter('category', category)
          setCurrentView('catalog')
        }}
      />

      {/* Модальное окно добавления авто в гараж */}
      <AddCarModal
        isOpen={isAddCarModalOpen}
        onClose={() => setIsAddCarModalOpen(false)}
        onAddCar={handleAddCar}
      />

      {/* Плавающая шапка Veloce */}
      <Header
        cartCount={cartCount}
        garageCars={garageCars}
        selectedCar={selectedCar}
        onSelectCar={setSelectedCar}
        onRemoveCar={handleRemoveCar}
        onOpenAddCarModal={() => setIsAddCarModalOpen(true)}
        onToggleMenu={setIsMenuOpen}
        searchQuery={filters.query}
        onSearchChange={(q) => {
          updateFilter('query', q)
          if (currentView !== 'catalog') setCurrentView('catalog')
        }}
        currentView={currentView}
        onNavigate={setCurrentView}
      />

      {/* Полноэкранный интерактивный лендинг (только на главной) */}
      {showHero && <HeroLanding onSelectCategory={handleSelectCategoryFromHero} />}

      {/* Якорь каталога */}
      <div id="catalog-anchor" />

      {/* Основной контент */}
      <div className="container-xxl px-3 px-md-5 mb-5">
        {/* Сообщение об успешном заказе */}
        {lastOrderSuccess && (
          <div
            className="alert alert-success alert-dismissible fade show mt-4 border shadow-sm"
            role="alert"
          >
            <div className="d-flex align-items-center gap-2">
              <i className="bi bi-check-circle-fill fs-5 text-success" />
              <div>
                <strong>Спасибо, {lastOrderSuccess.customer.name}!</strong> Заказ №
                {lastOrderSuccess.id ?? lastOrderSuccess.number} на сумму{' '}
                <strong>{formatPrice(lastOrderSuccess.total)}</strong> успешно оформлен.
                {lastOrderSuccess.discount > 0 &&
                  ` Скидка 10%: ${formatPrice(lastOrderSuccess.discount)}.`}
                <div className="small text-muted mt-1">
                  Детали списаны со склада, менеджер свяжется с вами по номеру{' '}
                  {lastOrderSuccess.customer.phone}.
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn-close"
              onClick={() => setLastOrderSuccess(null)}
              aria-label="Закрыть"
            />
          </div>
        )}

        {/* ПРЕДСТАВЛЕНИЕ КАТАЛОГА */}
        {currentView === 'catalog' && (
          <div className="catalog-curtain">
            <div className="row g-4 pt-4">
              {/* Боковая колонка фильтров (3 колонки) */}
              <div className="col-lg-3">
                <SidebarFilters
                  filters={filters}
                  onChange={updateFilter}
                  onReset={resetFilters}
                />
              </div>

              {/* Основная витрина каталога (9 колонок) */}
              <div className="col-lg-9">
                {/* Чип выбранного автомобиля из гаража */}
                {selectedCar && (
                  <div className="d-flex align-items-center justify-content-between p-3 mb-3 bg-white border shadow-sm">
                    <div className="d-flex align-items-center gap-2">
                      <span
                        className="badge bg-dark py-2 px-3 fw-normal font-sans-luxury"
                        style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}
                      >
                        ГАРАЖ: {selectedCar.brand} {selectedCar.model} ({selectedCar.year})
                      </span>
                      <span className="small text-muted">
                        Отображаются совместимые оригинальные запчасти
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-link btn-sm text-muted p-0 text-decoration-none"
                      onClick={() => setSelectedCar(null)}
                    >
                      Сбросить авто ✕
                    </button>
                  </div>
                )}

                {/* Верхняя строка управления каталогом */}
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 pb-3 mb-3 border-bottom">
                  <div className="small font-sans-luxury text-muted">
                    НАЙДЕНО ДЕТАЛЕЙ: <strong>{sortedProducts.length}</strong> ИЗ{' '}
                    {totalCatalogCount || catalog.length}
                    {filters.category && (
                      <span className="badge bg-secondary ms-2">
                        {filters.category}
                      </span>
                    )}
                  </div>

                  <div className="d-flex align-items-center gap-2">
                    <label
                      htmlFor="topSortSelect"
                      className="small text-muted font-sans-luxury text-nowrap"
                    >
                      Сортировка:
                    </label>
                    <select
                      id="topSortSelect"
                      className="form-select form-select-sm"
                      style={{ width: 'auto' }}
                      value={filters.sort}
                      onChange={(e) => updateFilter('sort', e.target.value)}
                    >
                      <option value="default">По умолчанию</option>
                      <option value="price-asc">Сначала доступные</option>
                      <option value="price-desc">Сначала дорогие</option>
                      <option value="rating">По рейтингу</option>
                      <option value="title">По названию (А–Я)</option>
                    </select>
                  </div>
                </div>

                {/* Подробная карточка выбранного товара */}
                {selectedId !== null && (
                  <ProductDetails
                    productId={selectedId}
                    inCart={getQuantity(selectedId)}
                    onAdd={addToCart}
                    onSelect={setSelectedId}
                    onClose={() => setSelectedId(null)}
                    selectedCar={selectedCar}
                  />
                )}

                {/* Сетка карточек товаров */}
                {isLoading && <ProductSkeleton count={6} />}
                {!isLoading && loadError && (
                  <div className="load-error-box my-3">
                    <h6 className="font-sans-luxury text-danger mb-2">
                      НЕ УДАЛОСЬ ЗАГРУЗИТЬ КАТАЛОГ
                    </h6>
                    <p className="small text-muted mb-3">{loadError.message}</p>
                    <button
                      type="button"
                      className="btn-cartier-dark btn-sm"
                      onClick={retryLoad}
                    >
                      ПОВТОРИТЬ
                    </button>
                  </div>
                )}
                {!isLoading && !loadError && (
                  <ProductList
                    products={sortedProducts}
                    cartItems={cartItems}
                    onAdd={addToCart}
                    onSelect={setSelectedId}
                    onResetFilters={resetFilters}
                    selectedCar={selectedCar}
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {/* ПРЕДСТАВЛЕНИЕ КОРЗИНЫ */}
        {currentView === 'cart' && (
          <CartPage
            lines={cartLines}
            total={cartTotal}
            onChangeQuantity={changeQuantity}
            onSetQuantity={setQuantity}
            onRemove={removeFromCart}
            onClear={clearCart}
            onNavigate={setCurrentView}
            selectedCar={selectedCar}
          />
        )}

        {/* ПРЕДСТАВЛЕНИЕ ОФОРМЛЕНИЯ ЗАКАЗА */}
        {currentView === 'checkout' && (
          <CheckoutPage
            lines={cartLines}
            total={cartTotal}
            isSubmitting={isSubmitting}
            submitError={submitError}
            onNavigate={(view) => {
              setSubmitError(null)
              setCurrentView(view)
            }}
            onSubmitOrder={handlePlaceOrder}
            selectedCar={selectedCar}
          />
        )}
      </div>

      {/* Футер */}
      <Footer
        onNavigate={setCurrentView}
        onOpenAddCarModal={() => setIsAddCarModalOpen(true)}
      />
    </div>
  )
}

export default App
