import { lazy } from 'react'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import Layout from './components/Layout.jsx'
import { orderLoader, productLoader } from './loaders.js'
import CartPage from './pages/CartPage.jsx'
import CatalogPage from './pages/CatalogPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import ProductPage from './pages/ProductPage.jsx'
import RouteErrorPage from './pages/RouteErrorPage.jsx'

const CheckoutPage = lazy(() => import('./pages/CheckoutPage.jsx'))
const OrderPage = lazy(() => import('./pages/OrderPage.jsx'))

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
        path: 'checkout',
        element: <CheckoutPage />,
      },
      {
        path: 'orders/:orderId',
        element: <OrderPage />,
        loader: orderLoader,
        errorElement: <RouteErrorPage />,
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
])

function App() {
  return <RouterProvider router={router} />
}

export default App
