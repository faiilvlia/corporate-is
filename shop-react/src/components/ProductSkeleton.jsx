function ProductSkeleton({ count = 6 }) {
  return (
    <div className="row g-4" aria-label="Загрузка каталога">
      {Array.from({ length: count }, (_, idx) => (
        <div key={idx} className="col-12 col-md-6 col-xl-4">
          <div className="product-card h-100 product-skeleton">
            <div className="product-card-topbar">
              <span className="skeleton-box" style={{ width: '64px', height: '16px' }} />
              <span className="skeleton-box" style={{ width: '72px', height: '14px' }} />
            </div>
            <div className="product-card-media">
              <div className="skeleton-box" style={{ width: '140px', height: '140px' }} />
            </div>
            <div className="p-3 p-xl-4 d-flex flex-column flex-grow-1 gap-2">
              <div className="skeleton-box" style={{ width: '85%', height: '20px' }} />
              <div className="skeleton-box" style={{ width: '60%', height: '20px' }} />
              <div className="skeleton-box mt-2" style={{ width: '100px', height: '14px' }} />
              <div className="mt-auto pt-3">
                <div className="skeleton-box mb-2" style={{ width: '90px', height: '24px' }} />
                <div className="skeleton-box" style={{ width: '100%', height: '38px' }} />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default ProductSkeleton
