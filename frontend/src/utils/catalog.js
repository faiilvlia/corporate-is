export const CATALOG_PAGE_SIZE = 8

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

export function sortToOrdering(sort) {
  switch (sort) {
    case 'price-asc':
      return 'price'
    case 'price-desc':
      return '-price'
    case 'rating':
      return '-avg_rating'
    case 'title':
      return 'name'
    default:
      return ''
  }
}
