import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../context/AuthContext.js'

function RequireAuth() {
  const { user, status } = useAuth()
  const location = useLocation()

  if (status === 'checking') {
    return (
      <div className="container-xxl px-3 px-md-5 py-5 text-muted">
        Проверяем авторизацию…
      </div>
    )
  }

  if (user === null) {
    return (
      <Navigate to="/login" replace state={{ from: location.pathname }} />
    )
  }

  return <Outlet />
}

export default RequireAuth
