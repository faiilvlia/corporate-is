import { useEffect, useState } from 'react'
import { fetchCarModels } from '../api.js'
import { brands as fallbackBrands } from '../data/autopartsData.js'

let nextCarId = 1

function AddCarModal({ isOpen, onClose, onAddCar }) {
  const [carModels, setCarModels] = useState([])
  const [selectedBrand, setSelectedBrand] = useState('')
  const [selectedModelId, setSelectedModelId] = useState('')
  const [year, setYear] = useState('2018')
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!isOpen) return undefined
    const controller = new AbortController()
    fetchCarModels({ signal: controller.signal })
      .then((list) => {
        if (!controller.signal.aborted && Array.isArray(list)) {
          setCarModels(list)
        }
      })
      .catch(() => {
        // Fallback на локальный справочник при отсутствии сети
        const flat = fallbackBrands.flatMap((b) =>
          b.models.map((m) => ({
            id: m.id,
            brand_name: b.name,
            name: m.name,
            year_from: m.yearFrom,
            year_to: m.yearTo,
            car_key: m.id,
            isFallback: true,
          })),
        )
        setCarModels(flat)
      })
    return () => controller.abort()
  }, [isOpen])

  if (!isOpen) return null

  const brandNames = Array.from(new Set(carModels.map((m) => m.brand_name)))
  const availableModels = carModels.filter((m) => m.brand_name === selectedBrand)
  const chosenModel = availableModels.find(
    (m) => String(m.id) === String(selectedModelId),
  )

  async function handleSubmit(e) {
    e.preventDefault()
    if (!chosenModel) return

    setError(null)
    setIsSubmitting(true)
    try {
      await onAddCar({
        id: `${chosenModel.car_key}_${year}_${nextCarId++}`,
        car_model_id: chosenModel.isFallback ? null : chosenModel.id,
        brand: chosenModel.brand_name,
        model: chosenModel.name,
        year: parseInt(year, 10) || 2018,
        carKey: chosenModel.car_key,
      })
      setSelectedBrand('')
      setSelectedModelId('')
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <div
        className="modal-backdrop fade show"
        onClick={onClose}
        style={{ zIndex: 1060 }}
      />
      <div
        className="modal fade show d-block"
        tabIndex="-1"
        role="dialog"
        aria-modal="true"
        aria-label="Добавить автомобиль в гараж"
        style={{ zIndex: 1065 }}
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content border">
            <div className="modal-header">
              <h5 className="modal-title font-sans-luxury fs-6">
                ДОБАВИТЬ АВТОМОБИЛЬ В ГАРАЖ
              </h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                aria-label="Закрыть"
              />
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body p-4">
                <div className="mb-3">
                  <label htmlFor="modalBrandSelect" className="form-label label-caps">
                    Марка автомобиля
                  </label>
                  <select
                    id="modalBrandSelect"
                    className="form-select form-select-sm"
                    value={selectedBrand}
                    onChange={(e) => {
                      setSelectedBrand(e.target.value)
                      setSelectedModelId('')
                      setError(null)
                    }}
                    required
                  >
                    <option value="">-- Выберите марку --</option>
                    {brandNames.map((bName) => (
                      <option key={bName} value={bName}>
                        {bName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-3">
                  <label htmlFor="modalModelSelect" className="form-label label-caps">
                    Модель
                  </label>
                  <select
                    id="modalModelSelect"
                    className="form-select form-select-sm"
                    value={selectedModelId}
                    onChange={(e) => {
                      setSelectedModelId(e.target.value)
                      setError(null)
                    }}
                    disabled={!selectedBrand}
                    required
                  >
                    <option value="">
                      {selectedBrand
                        ? '-- Выберите модель --'
                        : '-- Сначала выберите марку --'}
                    </option>
                    {availableModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.year_from}–{m.year_to})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-3">
                  <label htmlFor="modalYearInput" className="form-label label-caps">
                    Год выпуска
                  </label>
                  <input
                    type="number"
                    id="modalYearInput"
                    className="form-control form-control-sm"
                    placeholder="2018"
                    min="1990"
                    max="2026"
                    value={year}
                    onChange={(e) => {
                      setYear(e.target.value)
                      setError(null)
                    }}
                    required
                  />
                </div>

                {error && (
                  <div className="alert alert-danger small py-2 mb-0" role="alert">
                    {error}
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-cartier btn-sm"
                  onClick={onClose}
                >
                  ОТМЕНА
                </button>
                <button
                  type="submit"
                  className="btn-cartier-dark btn-sm"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'СОХРАНЕНИЕ…' : 'СОХРАНИТЬ В ГАРАЖ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  )
}

export default AddCarModal
