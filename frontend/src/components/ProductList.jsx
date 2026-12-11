import ProductCard from './ProductCard.jsx'

function ProductList({ products, onResetFilters }) {
  if (products.length === 0) {
    return (
      <div className="card py-5 text-center my-4">
        <div className="card-body py-4">
          <div className="font-serif-luxury display-6 mb-2">
            Запчастей не найдено
          </div>
          <p className="text-muted small mb-4">
            По заданным параметрам автомобиля или поисковому запросу ничего не
            найдено.
          </p>
          {onResetFilters && (
            <button
              type="button"
              className="btn-cartier-dark"
              onClick={onResetFilters}
            >
              СБРОСИТЬ ВСЕ ФИЛЬТРЫ
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="row g-4">
      {products.map((product) => (
        <div key={product.id} className="col-12 col-md-6 col-xl-4">
          <ProductCard product={product} />
        </div>
      ))}
    </div>
  )
}

export default ProductList
