import { useEffect, useState } from 'react'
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

function loadGarageCars() {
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

function GarageProvider({ children }) {
  const [garageCars, setGarageCars] = useState(loadGarageCars)
  const [selectedCarId, setSelectedCarId] = useState(() => {
    const stored = loadSelectedCarId()
    return stored === null ? 'toyota_camry_2018_default' : stored
  })

  useEffect(() => {
    localStorage.setItem(GARAGE_KEY, JSON.stringify(garageCars))
  }, [garageCars])

  useEffect(() => {
    localStorage.setItem(SELECTED_CAR_KEY, selectedCarId || '')
  }, [selectedCarId])

  const selectedCar =
    garageCars.find((car) => car.id === selectedCarId) ?? null

  function selectCar(car) {
    setSelectedCarId(car ? car.id : '')
  }

  function addCar(newCar) {
    setGarageCars((prev) => [...prev, newCar])
    setSelectedCarId(newCar.id)
  }

  function removeCar(carId) {
    setGarageCars((prev) => prev.filter((c) => c.id !== carId))
    if (selectedCarId === carId) {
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
