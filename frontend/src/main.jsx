import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import AuthProvider from './context/AuthProvider.jsx'
import CartProvider from './context/CartProvider.jsx'
import CatalogProvider from './context/CatalogProvider.jsx'
import GarageProvider from './context/GarageProvider.jsx'
import './shop.css'
import './App.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <CatalogProvider>
        <GarageProvider>
          <CartProvider>
            <App />
          </CartProvider>
        </GarageProvider>
      </CatalogProvider>
    </AuthProvider>
  </StrictMode>,
)
