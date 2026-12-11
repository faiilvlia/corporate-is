import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import ProductCard from '../components/ProductCard.jsx'
import { CartContext } from '../context/CartContext.js'
import { GarageContext } from '../context/GarageContext.js'

const PRODUCT = {
  id: 10,
  sku: 'BP-001',
  title: 'Колодки тормозные передние',
  manufacturer: 'Brembo',
  price: 2890,
  stock: 5,
  avg_rating: 4.8,
  reviews_count: 3,
  compat: ['Toyota_Camry'],
}

function renderCard({ quantityInCart = 0, addToCart = vi.fn(), selectedCar = null } = {}) {
  return render(
    <CartContext.Provider
      value={{ getQuantity: () => quantityInCart, addToCart }}
    >
      <GarageContext.Provider value={{ selectedCar }}>
        <MemoryRouter>
          <ProductCard product={PRODUCT} />
        </MemoryRouter>
      </GarageContext.Provider>
    </CartContext.Provider>,
  )
}

describe('ProductCard', () => {
  it('отображает карточку товара и бейдж совместимости с гаражом', () => {
    renderCard({
      selectedCar: {
        id: 1,
        brand: 'Toyota',
        model: 'Camry',
        year: 2018,
        carKey: 'Toyota_Camry',
      },
    })

    expect(screen.getByText('Колодки тормозные передние')).toBeInTheDocument()
    expect(screen.getByText('BP-001')).toBeInTheDocument()
    expect(screen.getByText(/ПОДХОДИТ ДЛЯ ВАШЕГО АВТО/)).toBeInTheDocument()
    expect(screen.getByText(/4\.8/)).toBeInTheDocument()
  })

  it('добавляет товар в корзину и блокирует кнопку при исчерпании остатка', async () => {
    const user = userEvent.setup()
    const addToCart = vi.fn()
    renderCard({ quantityInCart: 0, addToCart })

    await user.click(screen.getByRole('button', { name: /В КОРЗИНУ/i }))
    expect(addToCart).toHaveBeenCalledWith(10)

    const { rerender } = render(
      <CartContext.Provider value={{ getQuantity: () => 5, addToCart }}>
        <GarageContext.Provider value={{ selectedCar: null }}>
          <MemoryRouter>
            <ProductCard product={PRODUCT} />
          </MemoryRouter>
        </GarageContext.Provider>
      </CartContext.Provider>,
    )
    rerender(
      <CartContext.Provider value={{ getQuantity: () => 5, addToCart }}>
        <GarageContext.Provider value={{ selectedCar: null }}>
          <MemoryRouter>
            <ProductCard product={PRODUCT} />
          </MemoryRouter>
        </GarageContext.Provider>
      </CartContext.Provider>,
    )
    expect(screen.getByRole('button', { name: /В КОРЗИНЕ/i })).toBeDisabled()
  })
})
