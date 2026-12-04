import {
  clearAccessToken,
  getAccessToken,
  saveAccessToken,
} from './utils/tokenStorage.js'

const API_URL = import.meta.env.VITE_API_URL ?? ''
const UNAVAILABLE =
  'Сервер недоступен. Проверьте, что запущен Django: python manage.py runserver'

let onUnauthorized = () => {}
let refreshPromise = null

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler
}

async function send(path, { method = 'GET', body, auth = true, signal } = {}) {
  const headers = {}
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  const token = getAccessToken()
  if (auth && token) {
    headers.Authorization = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(API_URL + path, {
      method,
      headers,
      credentials: 'include',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (err) {
    if (err.name === 'AbortError') {
      throw err
    }
    throw new Error(UNAVAILABLE)
  }

  if (response.status === 502) {
    throw new Error(UNAVAILABLE)
  }

  return response
}

async function performTokenRefresh() {
  const response = await send('/api/auth/token/refresh/', {
    method: 'POST',
    auth: false,
  })
  if (!response.ok) {
    return false
  }
  const data = await response.json()
  saveAccessToken(data.access)
  return true
}

// Задание 5: одно обновление access-токена на все параллельные 401-запросы
function refreshAccessTokenShared() {
  if (!refreshPromise) {
    refreshPromise = performTokenRefresh().finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

function formatErrorMessage(data) {
  if (!data || typeof data !== 'object') {
    return ''
  }
  if (typeof data.detail === 'string') {
    return data.detail
  }
  return Object.entries(data)
    .map(([field, messages]) => `${field}: ${[].concat(messages).join(' ')}`)
    .join('; ')
}

async function request(path, options = {}) {
  let response = await send(path, options)

  if (response.status === 401 && options.auth !== false) {
    const refreshed = await refreshAccessTokenShared()
    if (refreshed) {
      response = await send(path, options)
    } else {
      clearAccessToken()
      onUnauthorized()
    }
  }

  if (!response.ok) {
    let data = null
    let message = `Сервер ответил ошибкой ${response.status}`
    try {
      data = await response.json()
      message = formatErrorMessage(data) || message
    } catch {
      // тело ответа не JSON
    }
    const error = new Error(message)
    error.status = response.status
    error.data = data
    throw error
  }

  if (response.status === 204) {
    return null
  }

  return response.json()
}

export function fetchCategories({ signal } = {}) {
  return request('/api/catalog/categories/', { auth: false, signal })
}

export function fetchProducts({
  page = 1,
  pageSize = 8,
  search = '',
  category = '',
  manufacturer = '',
  inStock = false,
  model = '',
  ordering = '',
  signal,
} = {}) {
  const params = new URLSearchParams()
  if (page > 1) params.set('page', String(page))
  if (pageSize !== 8) params.set('page_size', String(pageSize))
  if (search.trim()) params.set('search', search.trim())
  if (category) params.set('category', category)
  if (manufacturer) params.set('manufacturer', manufacturer)
  if (inStock) params.set('in_stock', '1')
  if (model) params.set('model', model)
  if (ordering) params.set('ordering', ordering)

  const qs = params.toString()
  return request(`/api/catalog/products/${qs ? `?${qs}` : ''}`, {
    auth: false,
    signal,
  })
}

export function fetchProduct(id, { signal } = {}) {
  return request(`/api/catalog/products/${id}/`, { auth: false, signal })
}

export function fetchProductReviews(id, { signal } = {}) {
  return request(`/api/catalog/products/${id}/reviews/`, { auth: false, signal })
}

export function createProductReview(id, data) {
  return request(`/api/catalog/products/${id}/reviews/`, {
    method: 'POST',
    body: data,
  })
}

export function login(username, password) {
  return request('/api/auth/token/', {
    method: 'POST',
    body: { username, password },
    auth: false,
  })
}

export function register(data) {
  return request('/api/auth/register/', {
    method: 'POST',
    body: data,
    auth: false,
  })
}

export function logout() {
  return request('/api/auth/logout/', {
    method: 'POST',
    auth: false,
  })
}

export function fetchMe({ signal } = {}) {
  return request('/api/auth/me/', { signal })
}

export function updateMe(data) {
  return request('/api/auth/me/', {
    method: 'PATCH',
    body: data,
  })
}

export function createOrder(order) {
  return request('/api/orders/', {
    method: 'POST',
    body: order,
  })
}

export function fetchOrders({ signal } = {}) {
  return request('/api/orders/', { signal })
}

export function fetchOrder(id, { signal } = {}) {
  return request(`/api/orders/${id}/`, { signal })
}

export function cancelOrder(id) {
  return request(`/api/orders/${id}/cancel/`, { method: 'POST' })
}
