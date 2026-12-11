import { useCallback, useEffect, useReducer, useState } from 'react'
import { fetchProduct } from '../api.js'
import { cartReducer } from '../utils/cartReducer.js'
import { loadCart, saveCart } from '../utils/cartStorage.js'
import { CartContext } from './CartContext.js'

function CartProvider({ children }) {
  const [cartItems, dispatch] = useReducer(cartReducer, undefined, loadCart)
  const [productsById, setProductsById] = useState({})

  useEffect(() => {
    saveCart(cartItems)
  }, [cartItems])

  const registerProducts = useCallback((list) => {
    if (!Array.isArray(list) || list.length === 0) return
    setProductsById((prev) => {
      const next = { ...prev }
      for (const p of list) {
        if (p && p.id !== undefined) {
          next[String(p.id)] = p
        }
      }
      return next
    })
  }, [])

  const missingIds = cartItems
    .map((item) => String(item.productId))
    .filter((id) => productsById[id] === undefined)
  const missingKey = [...new Set(missingIds)].toSorted().join(',')

  useEffect(() => {
    if (!missingKey) return
    const ids = missingKey.split(',')
    const controller = new AbortController()
    let active = true

    Promise.all(
      ids.map((id) =>
        fetchProduct(id, { signal: controller.signal }).catch((err) => {
          if (err.name === 'AbortError') throw err
          return null
        }),
      ),
    )
      .then((results) => {
        if (!active || controller.signal.aborted) return
        setProductsById((prev) => {
          const next = { ...prev }
          ids.forEach((id, idx) => {
            next[id] = results[idx]
          })
          return next
        })
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          // игнорируем при отмене
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [missingKey])

  const lines = cartItems
    .map((item) => ({
      ...item,
      product: productsById[String(item.productId)] ?? undefined,
    }))
    .filter((line) => line.product !== undefined && line.product !== null)

  const count = lines.reduce(
    (sum, line) => sum + (typeof line.quantity === 'number' ? line.quantity : 0),
    0,
  )

  const total = lines.reduce(
    (sum, line) =>
      sum +
      line.product.price *
        (typeof line.quantity === 'number' ? line.quantity : 0),
    0,
  )

  function getQuantity(productId) {
    const item = cartItems.find(
      (i) => String(i.productId) === String(productId),
    )
    return item && typeof item.quantity === 'number' ? item.quantity : 0
  }

  function addToCart(productId) {
    dispatch({ type: 'add', productId })
  }

  function changeQuantity(productId, delta) {
    dispatch({ type: 'changeQuantity', productId, delta })
  }

  function setQuantity(productId, quantity) {
    const product = productsById[String(productId)]
    dispatch({
      type: 'setQuantity',
      productId,
      quantity,
      maxStock: product ? product.stock : 1,
    })
  }

  function removeFromCart(productId) {
    dispatch({ type: 'remove', productId })
  }

  function clearCart() {
    dispatch({ type: 'clear' })
  }

  const cartReady = missingKey === ''

  const value = {
    cartItems,
    cartReady,
    productsById,
    registerProducts,
    lines,
    count,
    total,
    getQuantity,
    addToCart,
    changeQuantity,
    setQuantity,
    removeFromCart,
    clearCart,
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export default CartProvider
