import { createContext, useContext, useState, useEffect } from 'react'
import api from '../api/axios'

const PropertyContext = createContext(null)

export function PropertyProvider({ children }) {
  const [properties, setProperties] = useState([])
  const [selectedProperty, setSelectedProperty] = useState(null)

  const fetchProperties = async () => {
    try {
      const res = await api.get('/properties')
      setProperties(res.data)
      const saved = localStorage.getItem('selectedPropertyId')
      const found = res.data.find((p) => p.id === saved) || res.data[0] || null
      setSelectedProperty(found)
    } catch {}
  }

  const selectProperty = (property) => {
    setSelectedProperty(property)
    if (property) localStorage.setItem('selectedPropertyId', property.id)
  }

  return (
    <PropertyContext.Provider value={{ properties, selectedProperty, selectProperty, fetchProperties }}>
      {children}
    </PropertyContext.Provider>
  )
}

export const useProperty = () => useContext(PropertyContext)
