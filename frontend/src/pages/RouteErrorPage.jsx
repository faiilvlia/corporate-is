import { isRouteErrorResponse, Link, Navigate, useLocation, useRouteError } from 'react-router'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'

function RouteErrorPage() {
  const error = useRouteError()
  const { pathname } = useLocation()

  const status = isRouteErrorResponse(error) ? error.status : error?.status
  const isProduct = pathname.startsWith('/products/')
  const isOrder = pathname.startsWith('/orders/')

  let heading = 'Ошибка загрузки'
  if (status === 404) {
    if (isProduct) {
      heading = 'Товар не найден'
    } else if (isOrder) {
      heading = 'Заказ не найден'
    } else {
      heading = 'Страница не найдена'
    }
  }

  useDocumentTitle(heading)

  if (status === 401) {
    return <Navigate to="/login" replace state={{ from: pathname }} />
  }

  return (
    <div className="container-xxl px-3 px-md-5 pt-4 mb-5">
      <div
        className="card border shadow-sm bg-white p-5 text-center mx-auto"
        style={{ maxWidth: '580px' }}
      >
        <div className="font-sans-luxury text-danger small mb-2">
          {status ? `КОД ${status}` : 'СБОЙ ЗАГРУЗКИ'}
        </div>
        <h1 className="font-serif-luxury display-6 mb-3">{heading}</h1>
        {status !== 404 && error?.message && (
          <p className="text-danger small mb-4">{error.message}</p>
        )}
        <div>
          <Link to="/" className="btn-cartier-dark text-decoration-none">
            ← ВЕРНУТЬСЯ В КАТАЛОГ
          </Link>
        </div>
      </div>
    </div>
  )
}

export default RouteErrorPage
