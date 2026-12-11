import { useEffect, useState } from 'react'
import { addGarageCar, deleteGarageCar, fetchGarage } from '../api.js'
import { useAuth } from './AuthContext.js'
import { GarageContext } from './GarageContext.js'

const GARAGE_KEY = 'veloce-garage'
const SELECTED_CAR_KEY = 'veloce-selected-car'

const defaultGarageCars = [
  {
    id: 'toyota_camry_2018_default',
    brand: 'Toyota',
    model: 'Camry',
    year: 2018,
    carKey: 'Toyota_Camry',
  },
]

function loadGuestGarageCars() {
  try {
    const saved = localStorage.getItem(GARAGE_KEY)
    const parsed = saved ? JSON.parse(saved) : null
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : defaultGarageCars
  } catch {
    return defaultGarageCars
  }
}

function loadSelectedCarId() {
  try {
    return localStorage.getItem(SELECTED_CAR_KEY)
  } catch {
    return 'toyota_camry_2018_default'
  }
}

function mapApiCar(item) {
  return {
    id: item.id,
    car_model_id: item.car_model_id,
    brand: item.brand,
    model: item.model,
    year: item.year,
    carKey: item.car_key ?? `${item.brand}_${item.model}`,
  }
}

function GarageProvider({ children }) {
  const { user } = useAuth()
  const [guestCars, setGuestCars] = useState(loadGuestGarageCars)
  const [serverCars, setServerCars] = useState([])
  const [selectedCarId, setSelectedCarId] = useState(() => {
    const stored = loadSelectedCarId()
    return stored === null ? 'toyota_camry_2018_default' : stored
  })

  useEffect(() => {
    localStorage.setItem(GARAGE_KEY, JSON.stringify(guestCars))
  }, [guestCars])

  useEffect(() => {
    localStorage.setItem(SELECTED_CAR_KEY, String(selectedCarId || ''))
  }, [selectedCarId])

  useEffect(() => {
    if (!user) {
      return undefined
    }
    const controller = new AbortController()
    fetchGarage({ signal: controller.signal })
      .then((list) => {
        if (!controller.signal.aborted) {
          const mapped = list.map(mapApiCar)
          setServerCars(mapped)
          setSelectedCarId((prev) => {
            if (mapped.some((c) => String(c.id) === String(prev))) return prev
            return mapped[0]?.id ?? ''
          })
        }
      })
      .catch(() => {
        // Ошибку загрузки гаража игнорируем, список остаётся пустым
      })
    return () => controller.abort()
  }, [user])

  const garageCars = user ? serverCars : guestCars
  const selectedCar =
    garageCars.find((car) => String(car.id) === String(selectedCarId)) ?? null

  function selectCar(car) {
    setSelectedCarId(car ? car.id : '')
  }

  async function addCar(newCar) {
    if (user && newCar.car_model_id) {
      const created = await addGarageCar({
        car_model_id: Number(newCar.car_model_id),
        year: Number(newCar.year),
      })
      const mapped = mapApiCar(created)
      setServerCars((prev) => [mapped, ...prev])
      setSelectedCarId(mapped.id)
      return mapped
    }
    setGuestCars((prev) => [...prev, newCar])
    setSelectedCarId(newCar.id)
    return newCar
  }

  async function removeCar(carId) {
    if (user) {
      await deleteGarageCar(carId)
      setServerCars((prev) => prev.filter((c) => String(c.id) !== String(carId)))
    } else {
      setGuestCars((prev) => prev.filter((c) => String(c.id) !== String(carId)))
    }
    if (String(selectedCarId) === String(carId)) {
      setSelectedCarId('')
    }
  }

  const value = {
    garageCars,
    selectedCar,
    selectCar,
    addCar,
    removeCar,
  }

  return (
    <GarageContext.Provider value={value}>{children}</GarageContext.Provider>
  )
}

export default GarageProvider
