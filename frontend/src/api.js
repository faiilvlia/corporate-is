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
  const isFormData =
    typeof FormData !== 'undefined' && body instanceof FormData
  const headers = {}
  if (body !== undefined && !isFormData) {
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
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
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

export function fetchManufacturers({ signal } = {}) {
  return request('/api/catalog/manufacturers/', { auth: false, signal })
}

export function fetchCarModels({ brand = '', signal } = {}) {
  const qs = brand ? `?brand=${encodeURIComponent(brand)}` : ''
  return request(`/api/catalog/car-models/${qs}`, { auth: false, signal })
}

export function fetchProducts({
  page = 1,
  pageSize = 8,
  search = '',
  category = '',
  manufacturer = '',
  brand = '',
  model = '',
  year = '',
  inStock = false,
  garage = false,
  ordering = '',
  signal,
} = {}) {
  const params = new URLSearchParams()
  if (page > 1) params.set('page', String(page))
  if (pageSize !== 8) params.set('page_size', String(pageSize))
  if (search.trim()) params.set('search', search.trim())
  if (category) params.set('category', category)
  if (manufacturer) params.set('manufacturer', manufacturer)
  if (brand) params.set('brand', brand)
  if (model) params.set('model', model)
  if (year) params.set('year', String(year))
  if (inStock) params.set('in_stock', '1')
  if (garage) params.set('garage', '1')
  if (ordering) params.set('ordering', ordering)

  const qs = params.toString()
  return request(`/api/catalog/products/${qs ? `?${qs}` : ''}`, {
    auth: Boolean(garage),
    signal,
  })
}

export function fetchProduct(id, { signal } = {}) {
  return request(`/api/catalog/products/${id}/`, { signal })
}

export function fetchProductReviews(id, { page = 1, signal } = {}) {
  const qs = page > 1 ? `?page=${page}` : ''
  return request(`/api/catalog/products/${id}/reviews/${qs}`, {
    auth: false,
    signal,
  })
}

export function createProductReview(id, data) {
  return request(`/api/catalog/products/${id}/reviews/`, {
    method: 'POST',
    body: data,
  })
}

export function fetchGarage({ signal } = {}) {
  return request('/api/garage/', { signal })
}

export function addGarageCar(data) {
  return request('/api/garage/', {
    method: 'POST',
    body: data,
  })
}

export function deleteGarageCar(id) {
  return request(`/api/garage/${id}/`, {
    method: 'DELETE',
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

// --- Рабочее место персонала (/api/manager/) ---

export function fetchManagerOrders({ status = '', search = '', signal } = {}) {
  const params = new URLSearchParams()
  if (status) params.set('status', status)
  if (search.trim()) params.set('search', search.trim())
  const qs = params.toString()
  return request(`/api/manager/orders/${qs ? `?${qs}` : ''}`, { signal })
}

export function changeManagerOrderStatus(id, status) {
  return request(`/api/manager/orders/${id}/status/`, {
    method: 'POST',
    body: { status },
  })
}

export function fetchManagerProducts({ search = '', signal } = {}) {
  const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''
  return request(`/api/manager/products/${qs}`, { signal })
}

export function fetchManagerProduct(id, { signal } = {}) {
  return request(`/api/manager/products/${id}/`, { signal })
}

export function createManagerProduct(formData) {
  return request('/api/manager/products/', {
    method: 'POST',
    body: formData,
  })
}

export function updateManagerProduct(id, formData) {
  return request(`/api/manager/products/${id}/`, {
    method: 'PATCH',
    body: formData,
  })
}

export function deleteManagerProduct(id) {
  return request(`/api/manager/products/${id}/`, {
    method: 'DELETE',
  })
}

export function fetchManagerReviews({ isApproved = 'false', signal } = {}) {
  const qs = `?is_approved=${encodeURIComponent(isApproved)}`
  return request(`/api/manager/reviews/${qs}`, { signal })
}

export function approveManagerReview(id) {
  return request(`/api/manager/reviews/${id}/approve/`, { method: 'POST' })
}

export function rejectManagerReview(id) {
  return request(`/api/manager/reviews/${id}/reject/`, { method: 'POST' })
}
