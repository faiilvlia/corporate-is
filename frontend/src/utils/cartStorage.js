const CART_KEY = 'veloce-cart'

export function loadCart() {
  try {
    const saved = localStorage.getItem(CART_KEY)
    const parsed = saved ? JSON.parse(saved) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveCart(cartItems) {
  localStorage.setItem(CART_KEY, JSON.stringify(cartItems))
}
