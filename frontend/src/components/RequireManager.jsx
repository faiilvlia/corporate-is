import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../context/AuthContext.js'
import ForbiddenPage from '../pages/ForbiddenPage.jsx'

function RequireManager() {
  const { user, status } = useAuth()
  const location = useLocation()

  if (status === 'checking') {
    return (
      <div className="container-xxl px-3 px-md-5 py-5 text-muted">
        Проверяем права доступа…
      </div>
    )
  }

  if (user === null) {
    return (
      <Navigate to="/login" replace state={{ from: location.pathname }} />
    )
  }

  if (!user.is_manager) {
    return <ForbiddenPage />
  }

  return <Outlet />
}

export default RequireManager
