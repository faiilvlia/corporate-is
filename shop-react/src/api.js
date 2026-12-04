const API_URL = 'http://localhost:3001'

async function request(path, options = {}) {
  let response
  try {
    response = await fetch(API_URL + path, options)
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error
    }
    throw new Error('Сервер недоступен. Проверьте, что запущен npm run api')
  }

  if (!response.ok) {
    const error = new Error(`Сервер ответил ошибкой ${response.status}`)
    error.status = response.status
    throw error
  }

  return response.json()
}

export function fetchProducts({ search = '', signal } = {}) {
  const query = search.trim()
  const path = query
    ? `/products?title:contains=${encodeURIComponent(query)}`
    : '/products'
  return request(path, { signal })
}

export function fetchProduct(id, { signal } = {}) {
  return request(`/products/${id}`, { signal })
}

export function fetchRelatedProducts(category, { signal } = {}) {
  return request(`/products?category=${encodeURIComponent(category)}`, { signal })
}

export function createOrder(order, { signal } = {}) {
  return request('/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(order),
    signal,
  })
}

export function fetchOrder(id, { signal } = {}) {
  return request(`/orders/${id}`, { signal })
}
