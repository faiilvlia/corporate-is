import { cancelOrder, changeManagerOrderStatus } from './api.js'

export async function managerOrderStatusAction({ request }) {
  const formData = await request.formData()
  const orderId = formData.get('orderId')
  const nextStatus = formData.get('status')

  try {
    const order = await changeManagerOrderStatus(orderId, nextStatus)
    return { ok: true, order }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}

export async function cancelOrderAction({ params }) {
  try {
    const order = await cancelOrder(params.orderId)
    return { ok: true, order }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}
