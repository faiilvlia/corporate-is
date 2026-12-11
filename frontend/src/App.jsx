import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { cancelOrderAction, managerOrderStatusAction } from './actions.js'
import Layout from './components/Layout.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import RequireManager from './components/RequireManager.jsx'
import { orderLoader, productLoader } from './loaders.js'
import CartPage from './pages/CartPage.jsx'
import CatalogPage from './pages/CatalogPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MyOrdersPage from './pages/MyOrdersPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import ProductPage from './pages/ProductPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import RouteErrorPage from './pages/RouteErrorPage.jsx'

const CheckoutPage = lazy(() => import('./pages/CheckoutPage.jsx'))
const OrderPage = lazy(() => import('./pages/OrderPage.jsx'))

// Расширение Р6: ленивая загрузка всего рабочего места персонала
const ManagerLayout = lazy(() => import('./components/ManagerLayout.jsx'))
const ManagerOrdersPage = lazy(
  () => import('./pages/manager/ManagerOrdersPage.jsx'),
)
const ManagerProductsPage = lazy(
  () => import('./pages/manager/ManagerProductsPage.jsx'),
)
const ManagerProductFormPage = lazy(
  () => import('./pages/manager/ManagerProductFormPage.jsx'),
)
const ManagerReviewsPage = lazy(
  () => import('./pages/manager/ManagerReviewsPage.jsx'),
)

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      {
        index: true,
        element: <CatalogPage />,
      },
      {
        path: 'category/:categorySlug',
        element: <CatalogPage />,
      },
      {
        path: 'products/:productId',
        element: <ProductPage />,
        loader: productLoader,
        errorElement: <RouteErrorPage />,
      },
      {
        path: 'cart',
        element: <CartPage />,
      },
      {
        path: 'login',
        element: <LoginPage />,
      },
      {
        path: 'register',
        element: <RegisterPage />,
      },
      {
        element: <RequireAuth />,
        children: [
          {
            path: 'checkout',
            element: <CheckoutPage />,
          },
          {
            path: 'orders',
            element: <MyOrdersPage />,
          },
          {
            path: 'orders/:orderId',
            element: <OrderPage />,
            loader: orderLoader,
            action: cancelOrderAction,
            errorElement: <RouteErrorPage />,
          },
          {
            path: 'profile',
            element: <ProfilePage />,
          },
        ],
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
  {
    path: 'manager',
    element: <RequireManager />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: (
          <Suspense
            fallback={
              <div className="container-xxl px-3 px-md-5 py-5 text-muted">
                Загрузка рабочего места…
              </div>
            }
          >
            <ManagerLayout />
          </Suspense>
        ),
        children: [
          {
            index: true,
            element: <Navigate to="/manager/orders" replace />,
          },
          {
            path: 'orders',
            element: <ManagerOrdersPage />,
            action: managerOrderStatusAction,
            errorElement: <RouteErrorPage />,
          },
          {
            path: 'products',
            element: <ManagerProductsPage />,
            errorElement: <RouteErrorPage />,
          },
          {
            path: 'products/new',
            element: <ManagerProductFormPage />,
            errorElement: <RouteErrorPage />,
          },
          {
            path: 'products/:productId/edit',
            element: <ManagerProductFormPage />,
            errorElement: <RouteErrorPage />,
          },
          {
            path: 'reviews',
            element: <ManagerReviewsPage />,
            errorElement: <RouteErrorPage />,
          },
        ],
      },
    ],
  },
])

function App() {
  return <RouterProvider router={router} />
}

export default App
