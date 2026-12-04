import { createContext, useContext } from 'react'

export const GarageContext = createContext(null)

export function useGarage() {
  const context = useContext(GarageContext)
  if (context === null) {
    throw new Error('useGarage можно вызывать только внутри GarageProvider')
  }
  return context
}
