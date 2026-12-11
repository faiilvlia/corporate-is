import { fetchOrder, fetchProduct } from './api.js'

export async function productLoader({ params, request }) {
  return fetchProduct(params.productId, { signal: request.signal })
}

export async function orderLoader({ params, request }) {
  return fetchOrder(params.orderId, { signal: request.signal })
}
