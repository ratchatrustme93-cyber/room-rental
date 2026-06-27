import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useProperty } from '../context/PropertyContext'
import { useEffect } from 'react'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/properties', label: 'อาคาร', icon: '🏢' },
  { to: '/rooms', label: 'ห้อง', icon: '🚪' },
  { to: '/tenants', label: 'ผู้เช่า', icon: '👤' },
  { to: '/meters', label: 'มิเตอร์', icon: '⚡' },
  { to: '/invoices', label: 'บิล', icon: '📄' },
  { to: '/payments', label: 'การชำระ', icon: '💰' },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const { properties, selectedProperty, selectProperty, fetchProperties } = useProperty()
  const navigate = useNavigate()

  useEffect(() => { fetchProperties() }, [])

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <div className="flex h-screen bg-gray-50">
      <aside className="w-56 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h1 className="text-base font-bold text-indigo-600">Room Rental</h1>
          <p className="text-xs text-gray-500 mt-0.5">ระบบจัดการหอพัก</p>
        </div>

        <div className="p-3 border-b border-gray-200">
          <label className="text-xs text-gray-500 mb-1 block">อาคาร</label>
          <select
            className="w-full text-sm border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-400"
            value={selectedProperty?.id || ''}
            onChange={(e) => selectProperty(properties.find((p) => p.id === e.target.value) || null)}
          >
            {properties.length === 0 && <option value="">— ยังไม่มีอาคาร —</option>}
            {properties.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        <nav className="flex-1 p-2 space-y-0.5">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 font-medium'
                    : 'text-gray-600 hover:bg-gray-100'
                }`
              }
            >
              <span>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-gray-200">
          <p className="text-xs text-gray-500 truncate mb-2">{user?.name}</p>
          <button
            onClick={handleLogout}
            className="w-full text-xs text-red-500 hover:text-red-700 text-left px-2 py-1 rounded hover:bg-red-50"
          >
            ออกจากระบบ
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
