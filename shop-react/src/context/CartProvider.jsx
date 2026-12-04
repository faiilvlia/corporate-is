import { useEffect, useReducer } from 'react'
import { cartReducer } from '../utils/cartReducer.js'
import { loadCart, saveCart } from '../utils/cartStorage.js'
import { CartContext } from './CartContext.js'
import { useCatalog } from './CatalogContext.js'

function CartProvider({ children }) {
  const { products } = useCatalog()
  const [cartItems, dispatch] = useReducer(cartReducer, undefined, loadCart)

  useEffect(() => {
    saveCart(cartItems)
  }, [cartItems])

  const lines = cartItems
    .map((item) => ({
      ...item,
      product: products.find(
        (product) => String(product.id) === String(item.productId),
      ),
    }))
    .filter((line) => line.product !== undefined)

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
    const product = products.find((p) => String(p.id) === String(productId))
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

  const value = {
    cartItems,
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
