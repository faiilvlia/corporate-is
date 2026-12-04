export const CATALOG_PAGE_SIZE = 4

export const defaultFilters = {
  query: '',
  category: '',
  brand: '',
  model: '',
  year: '',
  manufacturer: '',
  onlyInStock: false,
  sort: 'default',
  page: 1,
}

export function filtersFromSearchParams(searchParams, forcedCategory = '') {
  const rawPage = Number.parseInt(searchParams.get('page') ?? '1', 10)
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1

  return {
    query: searchParams.get('q') ?? '',
    category: forcedCategory || (searchParams.get('category') ?? ''),
    brand: searchParams.get('brand') ?? '',
    model: searchParams.get('model') ?? '',
    year: searchParams.get('year') ?? '',
    manufacturer: searchParams.get('manufacturer') ?? '',
    onlyInStock: searchParams.get('stock') === '1',
    sort: searchParams.get('sort') ?? 'default',
    page,
  }
}

export function filtersToSearchParams(filters, { omitCategory = false } = {}) {
  const params = {}
  if (filters.query !== '') params.q = filters.query
  if (!omitCategory && filters.category !== '') params.category = filters.category
  if (filters.brand !== '') params.brand = filters.brand
  if (filters.model !== '') params.model = filters.model
  if (filters.year !== '') params.year = filters.year
  if (filters.manufacturer !== '') params.manufacturer = filters.manufacturer
  if (filters.onlyInStock) params.stock = '1'
  if (filters.sort !== 'default') params.sort = filters.sort
  if (filters.page > 1) params.page = String(filters.page)
  return params
}

export function filterProducts(products, filters) {
  const query = filters.query.trim().toLowerCase()
  return products.filter((product) => {
    if (query) {
      const matchTitle = product.title.toLowerCase().includes(query)
      const matchSku = product.sku?.toLowerCase().includes(query)
      const matchMf = product.manufacturer?.toLowerCase().includes(query)
      if (!matchTitle && !matchSku && !matchMf) return false
    }
    if (filters.category && product.category !== filters.category) return false
    if (filters.manufacturer && product.manufacturer !== filters.manufacturer)
      return false
    if (filters.onlyInStock && product.stock <= 0) return false
    if (filters.model && !product.compat?.includes(filters.model)) return false
    return true
  })
}

export function sortProducts(products, sort) {
  if (sort === 'price-asc') {
    return products.toSorted((a, b) => a.price - b.price)
  }
  if (sort === 'price-desc') {
    return products.toSorted((a, b) => b.price - a.price)
  }
  if (sort === 'rating') {
    return products.toSorted((a, b) => (b.rating || 0) - (a.rating || 0))
  }
  if (sort === 'title') {
    return products.toSorted((a, b) => a.title.localeCompare(b.title, 'ru'))
  }
  return products
}
