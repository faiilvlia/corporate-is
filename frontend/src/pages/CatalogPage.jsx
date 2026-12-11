import { Link, useParams, useSearchParams } from 'react-router'
import { fetchProducts } from '../api.js'
import HeroLanding from '../components/HeroLanding.jsx'
import ProductList from '../components/ProductList.jsx'
import ProductSkeleton from '../components/ProductSkeleton.jsx'
import SidebarFilters from '../components/SidebarFilters.jsx'
import { useCart } from '../context/CartContext.js'
import { useCatalog } from '../context/CatalogContext.js'
import { useGarage } from '../context/GarageContext.js'
import { categoriesList } from '../data/autopartsData.js'
import { useDebounce } from '../hooks/useDebounce.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useFetch } from '../hooks/useFetch.js'
import {
  CATALOG_PAGE_SIZE,
  filtersFromSearchParams,
  filtersToSearchParams,
  sortToOrdering,
} from '../utils/catalog.js'
import { formatPrice } from '../utils/format.js'
import { loadRecentIds } from '../utils/recentStorage.js'

function CatalogPage() {
  const { categorySlug } = useParams()
  const { categories, catalogVersion } = useCatalog()
  const { productsById, registerProducts } = useCart()
  const { selectedCar, selectCar } = useGarage()
  const [searchParams, setSearchParams] = useSearchParams()

  const activeCategoryObj =
    categorySlug
      ? categories.find((c) => c.slug === categorySlug) ??
        categoriesList.find((c) => c.slug === categorySlug)
      : null
  const forcedCategory = activeCategoryObj ? activeCategoryObj.slug : ''
  const activeCategoryTitle = activeCategoryObj ? activeCategoryObj.name : ''

  const filters = filtersFromSearchParams(searchParams, forcedCategory)
  const debouncedQuery = useDebounce(filters.query.trim(), 300)

  useDocumentTitle(activeCategoryTitle || 'Каталог')

  const ordering = sortToOrdering(filters.sort)

  const {
    data: pageData,
    error,
    isLoading,
    reload,
  } = useFetch(
    (signal) =>
      fetchProducts({
        page: filters.page,
        pageSize: CATALOG_PAGE_SIZE,
        search: debouncedQuery,
        category: filters.category,
        manufacturer: filters.manufacturer,
        brand: filters.brand,
        model: filters.model,
        year: filters.year,
        inStock: filters.onlyInStock,
        ordering,
        signal,
      }),
    [
      filters.page,
      debouncedQuery,
      filters.category,
      filters.manufacturer,
      filters.brand,
      filters.model,
      filters.year,
      filters.onlyInStock,
      ordering,
      catalogVersion,
    ],
    {
      onSuccess(data) {
        registerProducts(data.results)
      },
    },
  )

  function updateFilter(name, value) {
    const nextFilters = {
      ...filters,
      [name]: value,
      ...(name === 'brand' ? { model: '' } : {}),
      page: 1,
    }
    setSearchParams(
      filtersToSearchParams(nextFilters, { omitCategory: Boolean(categorySlug) }),
      { replace: name === 'query' },
    )
  }

  function applyGarageFilter() {
    if (!selectedCar) return
    const nextFilters = {
      ...filters,
      brand: selectedCar.brand,
      model: selectedCar.carKey,
      year: String(selectedCar.year),
      page: 1,
    }
    setSearchParams(
      filtersToSearchParams(nextFilters, { omitCategory: Boolean(categorySlug) }),
    )
  }

  function setPage(pageNumber) {
    const nextFilters = { ...filters, page: pageNumber }
    setSearchParams(
      filtersToSearchParams(nextFilters, { omitCategory: Boolean(categorySlug) }),
    )
  }

  function resetFilters() {
    setSearchParams({})
  }

  const showHero =
    !categorySlug &&
    !filters.category &&
    !filters.query &&
    !filters.brand &&
    !filters.model &&
    !filters.manufacturer &&
    !filters.onlyInStock &&
    filters.page === 1

  const products = pageData?.results ?? []
  const totalCount = pageData?.count ?? 0
  const totalPages = Math.max(1, Math.ceil(totalCount / CATALOG_PAGE_SIZE))
  const currentPage = Math.min(filters.page, totalPages)

  const recentIds = loadRecentIds()
  const recentProducts = recentIds
    .map((id) => productsById[String(id)])
    .filter((p) => p !== undefined && p !== null)

  return (
    <>
      {showHero && <HeroLanding />}
      <div id="catalog-anchor" />

      <div className="container-xxl px-3 px-md-5 mb-5">
        <div className="catalog-curtain">
          <div className="row g-4 pt-4">
            {/* Боковая колонка фильтров */}
            <div className="col-lg-3">
              <SidebarFilters
                filters={filters}
                onChange={updateFilter}
                onReset={resetFilters}
              />
            </div>

            {/* Основная витрина */}
            <div className="col-lg-9">
              {categorySlug && !activeCategoryObj && (
                <div className="alert alert-warning border mb-3 small">
                  Категория «{categorySlug}» не найдена.{' '}
                  <Link to="/">Показать весь каталог</Link>
                </div>
              )}

              {selectedCar && (
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-3 mb-3 bg-white border shadow-sm">
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <span
                      className="badge bg-dark py-2 px-3 fw-normal font-sans-luxury"
                      style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}
                    >
                      ГАРАЖ: {selectedCar.brand} {selectedCar.model} ({selectedCar.year})
                    </span>
                    <button
                      type="button"
                      className="btn-cartier-dark btn-sm"
                      onClick={applyGarageFilter}
                    >
                      Подобрать под моё авто
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-muted p-0 text-decoration-none"
                    onClick={() => selectCar(null)}
                  >
                    Сбросить авто ✕
                  </button>
                </div>
              )}

              {/* Блок недавно просмотренных */}
              {recentProducts.length > 0 && (
                <section className="card border bg-white p-3 mb-4 shadow-sm">
                  <div
                    className="font-sans-luxury text-muted mb-2"
                    style={{ fontSize: '0.72rem', letterSpacing: '0.12em' }}
                  >
                    ВЫ СМОТРЕЛИ
                  </div>
                  <div className="row g-2">
                    {recentProducts.map((item) => (
                      <div key={item.id} className="col-6 col-md-3">
                        <Link
                          to={`/products/${item.id}`}
                          className="d-block p-2 border bg-light text-decoration-none h-100"
                        >
                          <div className="badge-sku mb-1">{item.sku}</div>
                          <div className="small text-dark fw-medium text-truncate">
                            {item.title}
                          </div>
                          <div className="small text-muted">
                            {formatPrice(item.price)}
                          </div>
                        </Link>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Верхняя строка управления */}
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 pb-3 mb-3 border-bottom">
                <div className="small font-sans-luxury text-muted">
                  НАЙДЕНО ДЕТАЛЕЙ: <strong>{totalCount}</strong>
                  {activeCategoryTitle && (
                    <span className="badge bg-secondary ms-2">
                      {activeCategoryTitle}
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

              {isLoading && <ProductSkeleton count={6} />}

              {!isLoading && error && (
                <div className="load-error-box my-3">
                  <h6 className="font-sans-luxury text-danger mb-2">
                    НЕ УДАЛОСЬ ЗАГРУЗИТЬ КАТАЛОГ
                  </h6>
                  <p className="small text-muted mb-3">{error.message}</p>
                  <button
                    type="button"
                    className="btn-cartier-dark btn-sm"
                    onClick={reload}
                  >
                    ПОВТОРИТЬ
                  </button>
                </div>
              )}

              {!isLoading && !error && (
                <>
                  <ProductList
                    products={products}
                    onResetFilters={resetFilters}
                  />

                  {/* Серверная пагинация */}
                  {totalPages > 1 && (
                    <nav
                      className="d-flex justify-content-center align-items-center gap-2 mt-4 pt-3 border-top"
                      aria-label="Страницы каталога"
                    >
                      <button
                        type="button"
                        className="btn-cartier btn-sm"
                        disabled={currentPage <= 1}
                        onClick={() => setPage(currentPage - 1)}
                      >
                        ← НАЗАД
                      </button>
                      {Array.from({ length: totalPages }, (_, idx) => {
                        const p = idx + 1
                        return (
                          <button
                            key={p}
                            type="button"
                            className={`btn-sm ${
                              p === currentPage
                                ? 'btn-cartier-dark'
                                : 'btn-cartier'
                            }`}
                            onClick={() => setPage(p)}
                          >
                            {p}
                          </button>
                        )
                      })}
                      <button
                        type="button"
                        className="btn-cartier btn-sm"
                        disabled={currentPage >= totalPages}
                        onClick={() => setPage(currentPage + 1)}
                      >
                        ВПЕРЁД →
                      </button>
                    </nav>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default CatalogPage
