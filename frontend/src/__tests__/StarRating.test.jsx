import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import StarRating from '../components/StarRating.jsx'

describe('StarRating', () => {
  it('отрисовывает 5 звёзд и отмечает выбранную оценку', () => {
    render(<StarRating value={4} onChange={vi.fn()} />)
    const radios = screen.getAllByRole('radio')
    expect(radios).toHaveLength(5)
    expect(radios[3]).toHaveAttribute('aria-checked', 'true')
    expect(radios[4]).toHaveAttribute('aria-checked', 'false')
  })

  it('вызывает onChange при клике по звезде', () => {
    const onChange = vi.fn()
    render(<StarRating value={5} onChange={onChange} />)
    fireEvent.click(screen.getByRole('radio', { name: /3 — Нормально/i }))
    expect(onChange).toHaveBeenCalledWith(3)
  })

  it('поддерживает навигацию с клавиатуры стрелками и Home/End', () => {
    const onChange = vi.fn()
    render(<StarRating value={3} onChange={onChange} />)
    const thirdStar = screen.getByRole('radio', { name: /3 — Нормально/i })

    fireEvent.keyDown(thirdStar, { key: 'ArrowRight' })
    expect(onChange).toHaveBeenCalledWith(4)

    fireEvent.keyDown(thirdStar, { key: 'ArrowLeft' })
    expect(onChange).toHaveBeenCalledWith(2)

    fireEvent.keyDown(thirdStar, { key: 'Home' })
    expect(onChange).toHaveBeenCalledWith(1)

    fireEvent.keyDown(thirdStar, { key: 'End' })
    expect(onChange).toHaveBeenCalledWith(5)
  })
})
