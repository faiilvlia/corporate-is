import { useState } from 'react'
import { Link } from 'react-router'
import { fetchManagerProducts } from '../../api.js'
import { useDebounce } from '../../hooks/useDebounce.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { useFetch } from '../../hooks/useFetch.js'
import { formatPrice } from '../../utils/format.js'

function ManagerProductsPage() {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)

  useDocumentTitle('Каталог — Рабочее место персонала')

  const {
    data: productsData,
    error,
    isLoading,
    reload,
  } = useFetch(
    (signal) => fetchManagerProducts({ search: debouncedSearch, signal }),
    [debouncedSearch],
  )

  const products = productsData?.results ?? productsData ?? []

  return (
    <div className="container-xxl px-3 px-md-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div
            className="font-sans-luxury text-muted"
            style={{ fontSize: '0.75rem' }}
          >
            РАБОЧЕЕ МЕСТО ПЕРСОНАЛА
          </div>
          <h1 className="font-serif-luxury fs-2 mb-0">Каталог запчастей</h1>
        </div>

        <Link to="/manager/products/new" className="btn btn-dark btn-sm">
          + Добавить запчасть
        </Link>
      </div>

      <div className="mb-3" style={{ maxWidth: '420px' }}>
        <label htmlFor="managerProductSearch" className="form-label label-caps">
          Поиск по названию, артикулу или OEM
        </label>
        <input
          id="managerProductSearch"
          type="search"
          className="form-control form-control-sm"
          placeholder="Например: колодки или BP-001..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {isLoading && <p className="text-muted small">Загрузка каталога…</p>}

      {!isLoading && error && (
        <div className="load-error-box">
          <p className="small text-danger mb-2">{error.message}</p>
          <button type="button" className="btn btn-dark btn-sm" onClick={reload}>
            Повторить
          </button>
        </div>
      )}

      {!isLoading && !error && (
        <div className="card border shadow-sm bg-white">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 small">
              <thead className="table-light">
                <tr>
                  <th>Фото</th>
                  <th>Артикул</th>
                  <th>Название</th>
                  <th>Категория</th>
                  <th>Цена</th>
                  <th>Остаток</th>
                  <th>Витрина</th>
                  <th className="text-end">Действие</th>
                </tr>
              </thead>
              <tbody>
                {products.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center text-muted py-4">
                      Запчасти не найдены
                    </td>
                  </tr>
                ) : (
                  products.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <img
                          src={item.image || '/no-image.svg'}
                          alt={item.title}
                          width="44"
                          height="44"
                          style={{ objectFit: 'contain' }}
                          onError={(e) => {
                            e.currentTarget.src = '/no-image.svg'
                          }}
                        />
                      </td>
                      <td>
                        <span className="badge-sku">{item.sku}</span>
                      </td>
                      <td className="fw-semibold">{item.title}</td>
                      <td>{item.category}</td>
                      <td className="text-nowrap">{formatPrice(item.price)}</td>
                      <td>
                        <span
                          className={
                            item.stock > 0 ? 'text-success fw-semibold' : 'text-danger'
                          }
                        >
                          {item.stock} шт.
                        </span>
                      </td>
                      <td>
                        {item.is_active ? (
                          <span className="badge bg-success">Активна</span>
                        ) : (
                          <span className="badge bg-secondary">Скрыта</span>
                        )}
                      </td>
                      <td className="text-end">
                        <Link
                          to={`/manager/products/${item.id}/edit`}
                          className="btn btn-outline-dark btn-sm"
                        >
                          Изменить
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default ManagerProductsPage
