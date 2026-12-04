import { useEffect } from 'react'
import { useCart } from '../context/CartContext.js'

export function useDocumentTitle(title) {
  const { count } = useCart()

  useEffect(() => {
    const base = title ? `${title} — Veloce` : 'Veloce — Оригинальные комплектующие'
    document.title = count > 0 ? `(${count}) ${base}` : base
  }, [title, count])
}
