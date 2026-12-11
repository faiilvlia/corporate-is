import { Link } from 'react-router'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'

function ForbiddenPage() {
  useDocumentTitle('Нет доступа')

  return (
    <div className="container-xxl px-3 px-md-5 py-5">
      <div
        className="card border shadow-sm bg-white p-4 p-lg-5 mx-auto text-center"
        style={{ maxWidth: '520px' }}
      >
        <div
          className="font-sans-luxury text-danger mb-2"
          style={{ fontSize: '0.8rem', letterSpacing: '0.12em' }}
        >
          ОШИБКА ДОСТУПА • 403
        </div>
        <h1 className="font-serif-luxury display-6 mb-3">Нет доступа</h1>
        <p className="small text-muted mb-4">
          Рабочее место персонала доступно только сотрудникам с ролью менеджера или
          администратора.
        </p>
        <div className="d-flex justify-content-center gap-2">
          <Link to="/" className="btn-cartier-dark btn-sm text-decoration-none">
            НА ВИТРИНУ
          </Link>
          <Link to="/orders" className="btn-cartier btn-sm text-decoration-none">
            МОИ ЗАКАЗЫ
          </Link>
        </div>
      </div>
    </div>
  )
}

export default ForbiddenPage
