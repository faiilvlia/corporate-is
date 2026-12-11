import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { AuthContext } from '../context/AuthContext.js'
import { CartContext } from '../context/CartContext.js'
import LoginPage from '../pages/LoginPage.jsx'

describe('LoginPage', () => {
  it('отправляет логин и пароль при заполнении формы', async () => {
    const user = userEvent.setup()
    const loginMock = vi.fn().mockResolvedValue(undefined)

    render(
      <CartContext.Provider value={{ count: 0 }}>
        <AuthContext.Provider value={{ user: null, status: 'ready', login: loginMock }}>
          <MemoryRouter>
            <LoginPage />
          </MemoryRouter>
        </AuthContext.Provider>
      </CartContext.Provider>,
    )

    await user.type(screen.getByLabelText(/Имя пользователя/i), 'buyer')
    await user.type(screen.getByLabelText(/Пароль/i), 'buyer123')
    await user.click(screen.getByRole('button', { name: 'ВОЙТИ' }))

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith('buyer', 'buyer123')
    })
  })

  it('показывает сообщение об ошибке при неверном пароле (401)', async () => {
    const user = userEvent.setup()
    const err = new Error('Unauthorized')
    err.status = 401
    const loginMock = vi.fn().mockRejectedValue(err)

    render(
      <CartContext.Provider value={{ count: 0 }}>
        <AuthContext.Provider value={{ user: null, status: 'ready', login: loginMock }}>
          <MemoryRouter>
            <LoginPage />
          </MemoryRouter>
        </AuthContext.Provider>
      </CartContext.Provider>,
    )

    await user.type(screen.getByLabelText(/Имя пользователя/i), 'buyer')
    await user.type(screen.getByLabelText(/Пароль/i), 'wrong')
    await user.click(screen.getByRole('button', { name: 'ВОЙТИ' }))

    expect(
      await screen.findByText('Неверное имя пользователя или пароль'),
    ).toBeInTheDocument()
  })
})
