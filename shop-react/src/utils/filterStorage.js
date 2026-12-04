const FILTERS_KEY = 'veloce-filters'

export const initialFiltersState = {
  query: '',
  category: '',
  brand: '',
  model: '',
  year: '',
  manufacturer: '',
  onlyInStock: false,
  sort: 'default',
}

export function loadFilters() {
  try {
    const saved = sessionStorage.getItem(FILTERS_KEY)
    if (!saved) return initialFiltersState
    const parsed = JSON.parse(saved)
    if (!parsed || typeof parsed !== 'object') return initialFiltersState
    return { ...initialFiltersState, ...parsed }
  } catch {
    return initialFiltersState
  }
}

export function saveFilters(filters) {
  sessionStorage.setItem(FILTERS_KEY, JSON.stringify(filters))
}
