import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ErrorBoundary from '../components/ErrorBoundary.jsx'

function BrokenWidget() {
  throw new Error('Тестовый сбой компонента')
}

describe('ErrorBoundary', () => {
  let consoleSpy

  beforeEach(() => {
    consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleSpy.mockRestore()
  })

  it('перехватывает ошибку отрисовки и показывает понятное сообщение со ссылкой на главную', () => {
    render(
      <MemoryRouter>
        <ErrorBoundary>
          <BrokenWidget />
        </ErrorBoundary>
      </MemoryRouter>,
    )

    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText('Что-то пошло не так')).toBeInTheDocument()
    expect(screen.getByText('Тестовый сбой компонента')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'НА ГЛАВНУЮ' })).toHaveAttribute(
      'href',
      '/',
    )
  })
})
