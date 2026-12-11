import { useState } from 'react'

const RATING_LABELS = {
  1: '1 — Очень плохо',
  2: '2 — Плохо',
  3: '3 — Нормально',
  4: '4 — Хорошо',
  5: '5 — Отлично',
}

function StarRating({ value, onChange, id = 'star-rating', label = 'Оценка' }) {
  const [hoverValue, setHoverValue] = useState(0)
  const current = Number(value) || 5
  const display = hoverValue || current

  function handleKeyDown(e, star) {
    let next = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      next = Math.min(5, star + 1)
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      next = Math.max(1, star - 1)
    } else if (e.key === 'Home') {
      next = 1
    } else if (e.key === 'End') {
      next = 5
    }
    if (next !== null) {
      e.preventDefault()
      onChange(next)
      const targetBtn = document.getElementById(`${id}-star-${next}`)
      targetBtn?.focus()
    }
  }

  return (
    <div>
      <div
        id={id}
        role="radiogroup"
        aria-label={label}
        className="d-inline-flex align-items-center gap-1"
        onMouseLeave={() => setHoverValue(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= display
          const isChecked = star === current
          return (
            <button
              key={star}
              id={`${id}-star-${star}`}
              type="button"
              role="radio"
              aria-checked={isChecked}
              aria-label={RATING_LABELS[star]}
              tabIndex={isChecked ? 0 : -1}
              className="star-rating-btn border-0 bg-transparent p-1 fs-4 lh-1"
              style={{
                color: active ? '#d49b27' : '#d0d5dd',
                cursor: 'pointer',
              }}
              onMouseEnter={() => setHoverValue(star)}
              onClick={() => onChange(star)}
              onKeyDown={(e) => handleKeyDown(e, star)}
            >
              {active ? '★' : '☆'}
            </button>
          )
        })}
        <span className="small text-muted ms-2">{RATING_LABELS[current]}</span>
      </div>
    </div>
  )
}

export default StarRating
