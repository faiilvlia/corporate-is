const RECENT_KEY = 'veloce-recent'
const MAX_RECENT = 4

export function loadRecentIds() {
  try {
    const saved = localStorage.getItem(RECENT_KEY)
    const parsed = saved ? JSON.parse(saved) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function pushRecentId(id) {
  const normalized = String(id)
  const current = loadRecentIds().map(String)
  const next = [normalized, ...current.filter((item) => item !== normalized)].slice(
    0,
    MAX_RECENT,
  )
  localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  return next
}
