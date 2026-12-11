import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import {
  createManagerProduct,
  fetchCarModels,
  fetchCategories,
  fetchManagerProduct,
  fetchManufacturers,
  updateManagerProduct,
} from '../../api.js'
import { useCatalog } from '../../context/CatalogContext.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

function validate(form) {
  const errors = {}
  if (!form.title.trim()) errors.title = 'Укажите название запчасти'
  if (!form.sku.trim()) errors.sku = 'Укажите артикул (SKU)'
  if (!form.category_id) errors.category_id = 'Выберите категорию'
  if (!form.manufacturer_id) errors.manufacturer_id = 'Выберите производителя'
  const priceNum = Number(form.price)
  if (!Number.isFinite(priceNum) || priceNum <= 0) {
    errors.price = 'Цена должна быть больше 0'
  }
  const stockNum = Number(form.stock)
  if (!Number.isInteger(stockNum) || stockNum < 0) {
    errors.stock = 'Остаток должен быть целым числом >= 0'
  }
  return errors
}

function ManagerProductFormPage() {
  const { productId } = useParams()
  const isEdit = Boolean(productId)
  const navigate = useNavigate()
  const { bumpCatalogVersion } = useCatalog()

  useDocumentTitle(
    isEdit ? 'Редактирование запчасти' : 'Добавление запчасти',
  )

  const [categories, setCategories] = useState([])
  const [manufacturers, setManufacturers] = useState([])
  const [carModels, setCarModels] = useState([])

  const [form, setForm] = useState({
    title: '',
    sku: '',
    oem_number: '',
    category_id: '',
    manufacturer_id: '',
    description: '',
    price: '',
    stock: '0',
    is_active: true,
    compatible_model_ids: [],
  })
  const [existingImage, setExistingImage] = useState(null)
  const [imageFile, setImageFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [submitted, setSubmitted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [serverErrors, setServerErrors] = useState({})

  useEffect(() => {
    const controller = new AbortController()

    async function loadInitial() {
      setLoading(true)
      setLoadError(null)
      try {
        const [cats, mfs, models, product] = await Promise.all([
          fetchCategories({ signal: controller.signal }),
          fetchManufacturers({ signal: controller.signal }),
          fetchCarModels({ signal: controller.signal }),
          isEdit
            ? fetchManagerProduct(productId, { signal: controller.signal })
            : Promise.resolve(null),
        ])
        setCategories(cats)
        setManufacturers(mfs)
        setCarModels(models)
        if (product) {
          setForm({
            title: product.title ?? '',
            sku: product.sku ?? '',
            oem_number: product.oem_number ?? '',
            category_id: String(product.category_id ?? ''),
            manufacturer_id: String(product.manufacturer_id ?? ''),
            description: product.description ?? '',
            price: String(product.price ?? ''),
            stock: String(product.stock ?? 0),
            is_active: Boolean(product.is_active),
            compatible_model_ids: (product.compatible_model_ids ?? []).map(Number),
          })
          setExistingImage(product.image || null)
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setLoadError(err.message)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadInitial()
    return () => controller.abort()
  }, [isEdit, productId])

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  function handleFileChange(e) {
    const file = e.target.files?.[0] ?? null
    setImageFile(file)
    setPreviewUrl(file ? URL.createObjectURL(file) : null)
  }

  function handleChange(e) {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
    if (Object.keys(serverErrors).length > 0) {
      setServerErrors({})
    }
  }

  function toggleCarModel(modelId) {
    setForm((prev) => {
      const exists = prev.compatible_model_ids.includes(modelId)
      return {
        ...prev,
        compatible_model_ids: exists
          ? prev.compatible_model_ids.filter((id) => id !== modelId)
          : [...prev.compatible_model_ids, modelId],
      }
    })
  }

  const clientErrors = validate(form)
  const hasErrors = Object.keys(clientErrors).length > 0

  function fieldError(name) {
    if (submitted && clientErrors[name]) return clientErrors[name]
    if (serverErrors[name]) return [].concat(serverErrors[name]).join(' ')
    return null
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitted(true)
    if (hasErrors) return

    setIsSubmitting(true)
    setSubmitError(null)
    setServerErrors({})

    const formData = new FormData()
    formData.append('title', form.title.trim())
    formData.append('sku', form.sku.trim())
    formData.append('oem_number', form.oem_number.trim())
    formData.append('category_id', form.category_id)
    formData.append('manufacturer_id', form.manufacturer_id)
    formData.append('description', form.description.trim())
    formData.append('price', String(form.price).trim())
    formData.append('stock', String(form.stock).trim())
    formData.append('is_active', form.is_active ? 'true' : 'false')
    for (const modelId of form.compatible_model_ids) {
      formData.append('compatible_model_ids', String(modelId))
    }
    if (imageFile) {
      formData.append('image', imageFile)
    }

    try {
      if (isEdit) {
        await updateManagerProduct(productId, formData)
      } else {
        await createManagerProduct(formData)
      }
      bumpCatalogVersion()
      navigate('/manager/products')
    } catch (err) {
      if (err.data && typeof err.data === 'object') {
        setServerErrors(err.data)
      }
      setSubmitError(err.message)
      setIsSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="container-xxl px-3 px-md-5">
        <p className="text-muted small">Загрузка формы запчасти…</p>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="container-xxl px-3 px-md-5">
        <div className="load-error-box">
          <p className="small text-danger mb-2">{loadError}</p>
          <Link to="/manager/products" className="btn btn-dark btn-sm">
            К списку товаров
          </Link>
        </div>
      </div>
    )
  }

  const shownImage = previewUrl || existingImage || '/no-image.svg'

  return (
    <div className="container-xxl px-3 px-md-5">
      <div className="mb-4">
        <Link to="/manager/products" className="small text-muted text-decoration-none">
          ← Назад к списку запчастей
        </Link>
        <h1 className="font-serif-luxury fs-2 mt-1 mb-0">
          {isEdit ? `Редактирование: ${form.title}` : 'Новая запчасть'}
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="card border shadow-sm bg-white p-4"
      >
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="row g-3">
              <div className="col-md-8">
                <label htmlFor="prodTitle" className="form-label label-caps">
                  Название запчасти *
                </label>
                <input
                  id="prodTitle"
                  name="title"
                  className="form-control form-control-sm"
                  value={form.title}
                  onChange={handleChange}
                />
                {fieldError('title') && (
                  <div className="text-danger small mt-1">{fieldError('title')}</div>
                )}
              </div>

              <div className="col-md-4">
                <label htmlFor="prodSku" className="form-label label-caps">
                  Артикул (SKU) *
                </label>
                <input
                  id="prodSku"
                  name="sku"
                  className="form-control form-control-sm"
                  value={form.sku}
                  onChange={handleChange}
                />
                {fieldError('sku') && (
                  <div className="text-danger small mt-1">{fieldError('sku')}</div>
                )}
              </div>

              <div className="col-md-4">
                <label htmlFor="prodOem" className="form-label label-caps">
                  OEM-номер
                </label>
                <input
                  id="prodOem"
                  name="oem_number"
                  className="form-control form-control-sm"
                  value={form.oem_number}
                  onChange={handleChange}
                />
              </div>

              <div className="col-md-4">
                <label htmlFor="prodCategory" className="form-label label-caps">
                  Категория *
                </label>
                <select
                  id="prodCategory"
                  name="category_id"
                  className="form-select form-select-sm"
                  value={form.category_id}
                  onChange={handleChange}
                >
                  <option value="">-- Выберите --</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {fieldError('category_id') && (
                  <div className="text-danger small mt-1">
                    {fieldError('category_id')}
                  </div>
                )}
              </div>

              <div className="col-md-4">
                <label htmlFor="prodManufacturer" className="form-label label-caps">
                  Производитель *
                </label>
                <select
                  id="prodManufacturer"
                  name="manufacturer_id"
                  className="form-select form-select-sm"
                  value={form.manufacturer_id}
                  onChange={handleChange}
                >
                  <option value="">-- Выберите --</option>
                  {manufacturers.map((mf) => (
                    <option key={mf.id} value={mf.id}>
                      {mf.name}
                    </option>
                  ))}
                </select>
                {fieldError('manufacturer_id') && (
                  <div className="text-danger small mt-1">
                    {fieldError('manufacturer_id')}
                  </div>
                )}
              </div>

              <div className="col-md-4">
                <label htmlFor="prodPrice" className="form-label label-caps">
                  Цена, ₽ *
                </label>
                <input
                  id="prodPrice"
                  name="price"
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="form-control form-control-sm"
                  value={form.price}
                  onChange={handleChange}
                />
                {fieldError('price') && (
                  <div className="text-danger small mt-1">{fieldError('price')}</div>
                )}
              </div>

              <div className="col-md-4">
                <label htmlFor="prodStock" className="form-label label-caps">
                  Остаток на складе *
                </label>
                <input
                  id="prodStock"
                  name="stock"
                  type="number"
                  min="0"
                  className="form-control form-control-sm"
                  value={form.stock}
                  onChange={handleChange}
                />
                {fieldError('stock') && (
                  <div className="text-danger small mt-1">{fieldError('stock')}</div>
                )}
              </div>

              <div className="col-md-4 d-flex align-items-end pb-1">
                <div className="form-check">
                  <input
                    id="prodActive"
                    name="is_active"
                    type="checkbox"
                    className="form-check-input"
                    checked={form.is_active}
                    onChange={handleChange}
                  />
                  <label htmlFor="prodActive" className="form-check-label small">
                    Показывать на витрине
                  </label>
                </div>
              </div>

              <div className="col-12">
                <label htmlFor="prodDesc" className="form-label label-caps">
                  Описание и характеристики
                </label>
                <textarea
                  id="prodDesc"
                  name="description"
                  rows="3"
                  className="form-control form-control-sm"
                  value={form.description}
                  onChange={handleChange}
                />
              </div>

              <div className="col-12">
                <div className="form-label label-caps mb-2">
                  Совместимые автомобили (Д11)
                </div>
                <div className="row g-2 border rounded p-2 bg-light">
                  {carModels.map((cm) => {
                    const checked = form.compatible_model_ids.includes(cm.id)
                    return (
                      <div key={cm.id} className="col-sm-6 col-md-4">
                        <div className="form-check">
                          <input
                            id={`cm-${cm.id}`}
                            type="checkbox"
                            className="form-check-input"
                            checked={checked}
                            onChange={() => toggleCarModel(cm.id)}
                          />
                          <label htmlFor={`cm-${cm.id}`} className="form-check-label small">
                            {cm.brand_name} {cm.name} ({cm.year_from}–{cm.year_to})
                          </label>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="border rounded p-3 bg-light">
              <label htmlFor="prodImage" className="form-label label-caps">
                Фотография детали
              </label>
              <div className="text-center bg-white border rounded p-3 mb-3">
                <img
                  src={shownImage}
                  alt="Предпросмотр запчасти"
                  className="img-fluid"
                  style={{ maxHeight: '200px', objectFit: 'contain' }}
                  onError={(e) => {
                    e.currentTarget.src = '/no-image.svg'
                  }}
                />
              </div>
              <input
                id="prodImage"
                type="file"
                accept="image/*"
                className="form-control form-control-sm"
                onChange={handleFileChange}
              />
              {fieldError('image') && (
                <div className="text-danger small mt-1">{fieldError('image')}</div>
              )}
              <div className="small text-muted mt-2">
                Файл загружается через FormData (multipart/form-data).
              </div>
            </div>
          </div>
        </div>

        {submitError && (
          <div className="alert alert-danger small mt-3 mb-0" role="alert">
            {submitError}
          </div>
        )}

        <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
          <Link to="/manager/products" className="btn btn-outline-secondary btn-sm">
            Отмена
          </Link>
          <button
            type="submit"
            className="btn btn-dark btn-sm px-4"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Сохранение…' : isEdit ? 'Сохранить изменения' : 'Создать запчасть'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default ManagerProductFormPage
