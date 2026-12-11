import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '../api.js'
import { CartContext } from '../context/CartContext.js'
import { CatalogContext } from '../context/CatalogContext.js'
import ManagerReviewsPage from '../pages/manager/ManagerReviewsPage.jsx'

vi.mock('../api.js', async () => {
  const actual = await vi.importActual('../api.js')
  return {
    ...actual,
    fetchManagerReviews: vi.fn(),
    approveManagerReview: vi.fn(),
    rejectManagerReview: vi.fn(),
  }
})

const DEMO_REVIEWS = [
  {
    id: 11,
    product_id: 1,
    product_title: 'Фильтр воздушный',
    product_sku: 'AF-020',
    author_username: 'buyer',
    rating: 4,
    text: 'Отличный фильтр, встал без проблем.',
    is_approved: false,
    created_at: '2026-12-10T10:00:00Z',
  },
  {
    id: 12,
    product_id: 2,
    product_title: 'Свеча зажигания',
    product_sku: 'SP-501',
    author_username: 'ivan',
    rating: 2,
    text: 'Подозрительный отзыв.',
    is_approved: false,
    created_at: '2026-12-10T11:00:00Z',
  },
]

function renderReviewsPage() {
  return render(
    <CartContext.Provider value={{ count: 0 }}>
      <CatalogContext.Provider value={{ bumpCatalogVersion: vi.fn() }}>
        <MemoryRouter>
          <ManagerReviewsPage />
        </MemoryRouter>
      </CatalogContext.Provider>
    </CartContext.Provider>,
  )
}

describe('ManagerReviewsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.fetchManagerReviews.mockResolvedValue(DEMO_REVIEWS)
    api.approveManagerReview.mockResolvedValue({ ...DEMO_REVIEWS[0], is_approved: true })
    api.rejectManagerReview.mockResolvedValue({ detail: 'Удалено', id: 12 })
  })

  it('загружает очередь отзывов на модерацию', async () => {
    renderReviewsPage()
    expect(await screen.findByText('Фильтр воздушный')).toBeInTheDocument()
    expect(screen.getByText('Свеча зажигания')).toBeInTheDocument()
  })

  it('сразу убирает отзыв из очереди после одобрения или отклонения', async () => {
    const user = userEvent.setup()
    renderReviewsPage()

    expect(await screen.findByText('Фильтр воздушный')).toBeInTheDocument()

    const approveButtons = screen.getAllByRole('button', { name: 'Одобрить' })
    await user.click(approveButtons[0])

    await waitFor(() => {
      expect(api.approveManagerReview).toHaveBeenCalledWith(11)
      expect(screen.queryByText('Фильтр воздушный')).not.toBeInTheDocument()
    })

    const rejectButton = screen.getByRole('button', { name: 'Отклонить' })
    await user.click(rejectButton)

    await waitFor(() => {
      expect(api.rejectManagerReview).toHaveBeenCalledWith(12)
      expect(screen.queryByText('Свеча зажигания')).not.toBeInTheDocument()
    })
  })
})
