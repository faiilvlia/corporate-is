import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDebounce } from '../hooks/useDebounce.js'

describe('useDebounce', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('обновляет значение только после истечения задержки', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value, 300),
      { initialProps: { value: 'кол' } },
    )

    expect(result.current).toBe('кол')

    rerender({ value: 'колодки' })
    expect(result.current).toBe('кол')

    act(() => {
      vi.advanceTimersByTime(299)
    })
    expect(result.current).toBe('кол')

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current).toBe('колодки')
  })

  it('сбрасывает таймер при частых изменениях ввода', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value, 300),
      { initialProps: { value: '' } },
    )

    rerender({ value: 'т' })
    act(() => {
      vi.advanceTimersByTime(200)
    })
    rerender({ value: 'тормоз' })
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(result.current).toBe('')

    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(result.current).toBe('тормоз')
  })
})
