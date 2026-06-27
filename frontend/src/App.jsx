import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { PropertyProvider } from './context/PropertyContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Properties from './pages/Properties'
import Rooms from './pages/Rooms'
import Tenants from './pages/Tenants'
import Meters from './pages/Meters'
import Invoices from './pages/Invoices'
import Payments from './pages/Payments'

function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex h-screen items-center justify-center text-gray-500">กำลังโหลด...</div>
  return user ? children : <Navigate to="/login" />
}

export default function App() {
  return (
    <AuthProvider>
      <PropertyProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/"
              element={
                <PrivateRoute>
                  <Layout />
                </PrivateRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="properties" element={<Properties />} />
              <Route path="rooms" element={<Rooms />} />
              <Route path="tenants" element={<Tenants />} />
              <Route path="meters" element={<Meters />} />
              <Route path="invoices" element={<Invoices />} />
              <Route path="payments" element={<Payments />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </PropertyProvider>
    </AuthProvider>
  )
}
