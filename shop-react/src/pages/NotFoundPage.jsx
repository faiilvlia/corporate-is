import { Link, useLocation } from 'react-router'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'

function NotFoundPage() {
  const { pathname } = useLocation()

  useDocumentTitle('Страница не найдена')

  return (
    <div className="container-xxl px-3 px-md-5 pt-4 mb-5">
      <div
        className="card border shadow-sm bg-white p-5 text-center mx-auto"
        style={{ maxWidth: '580px' }}
      >
        <div className="font-sans-luxury text-muted small mb-2">ОШИБКА 404</div>
        <h1 className="font-serif-luxury display-6 mb-3">
          Страница не найдена
        </h1>
        <p className="text-muted small mb-4">
          Адреса <code>{pathname}</code> в магазине Veloce нет.
        </p>
        <div>
          <Link to="/" className="btn-cartier-dark text-decoration-none">
            ← НА ГЛАВНУЮ
          </Link>
        </div>
      </div>
    </div>
  )
}

export default NotFoundPage
