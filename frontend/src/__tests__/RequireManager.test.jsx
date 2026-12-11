import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import RequireManager from '../components/RequireManager.jsx'
import { AuthContext } from '../context/AuthContext.js'
import { CartContext } from '../context/CartContext.js'

function renderWithAuth(authValue, initialEntry = '/manager/orders') {
  return render(
    <CartContext.Provider value={{ count: 0 }}>
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/login" element={<div>Страница входа</div>} />
            <Route element={<RequireManager />}>
              <Route path="/manager/orders" element={<div>Рабочее место</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </CartContext.Provider>,
  )
}

describe('RequireManager', () => {
  it('перенаправляет анонимного пользователя на страницу входа', () => {
    renderWithAuth({ user: null, status: 'ready' })
    expect(screen.getByText('Страница входа')).toBeInTheDocument()
  })

  it('показывает страницу «Нет доступа» обычному покупателю', () => {
    renderWithAuth({
      user: { username: 'buyer', is_manager: false },
      status: 'ready',
    })
    expect(screen.getByText('Нет доступа')).toBeInTheDocument()
    expect(screen.queryByText('Рабочее место')).not.toBeInTheDocument()
  })

  it('пропускает менеджера к защищённому маршруту', () => {
    renderWithAuth({
      user: { username: 'manager', is_manager: true },
      status: 'ready',
    })
    expect(screen.getByText('Рабочее место')).toBeInTheDocument()
  })
})
