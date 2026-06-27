import { useEffect, useState } from 'react'
import { useProperty } from '../context/PropertyContext'
import api from '../api/axios'

const fmt = (n) => n?.toLocaleString('th-TH', { minimumFractionDigits: 2 }) ?? '0.00'

const statusBadge = {
  PENDING: 'bg-yellow-100 text-yellow-700',
  OVERDUE: 'bg-red-100 text-red-700',
}

export default function Dashboard() {
  const { selectedProperty } = useProperty()
  const [data, setData] = useState(null)

  useEffect(() => {
    const params = selectedProperty ? `?propertyId=${selectedProperty.id}` : ''
    api.get(`/dashboard${params}`).then((res) => setData(res.data))
  }, [selectedProperty])

  if (!data) return <div className="p-8 text-gray-400">กำลังโหลด...</div>

  const { rooms, invoices, pendingList } = data
  const occupancyRate = rooms.total ? Math.round((rooms.occupied / rooms.total) * 100) : 0

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-xl font-bold text-gray-800">
        Dashboard {selectedProperty ? `— ${selectedProperty.name}` : ''}
      </h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="ห้องทั้งหมด" value={rooms.total} sub={`อัตราเข้าพัก ${occupancyRate}%`} color="indigo" />
        <StatCard label="มีผู้เช่า" value={rooms.occupied} sub="ห้อง" color="green" />
        <StatCard label="ห้องว่าง" value={rooms.vacant} sub="ห้อง" color="gray" />
        <StatCard label="เก็บได้เดือนนี้" value={`฿${fmt(invoices.paidThisMonth)}`} sub="บาท" color="blue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-700 mb-1">ยอดค้างชำระ</h2>
          <p className="text-3xl font-bold text-red-500">฿{fmt(invoices.pendingTotal)}</p>
          <p className="text-sm text-gray-400 mt-1">{invoices.pendingCount} บิล / เกินกำหนด {invoices.overdueCount} บิล</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-700 mb-3">รายการค้างชำระ</h2>
          {pendingList.length === 0 ? (
            <p className="text-sm text-gray-400">ไม่มีรายการค้างชำระ</p>
          ) : (
            <div className="space-y-2">
              {pendingList.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between text-sm">
                  <div>
                    <span className="font-medium text-gray-700">
                      ห้อง {inv.meter.lease.room.number}
                    </span>
                    <span className="text-gray-400 ml-2">{inv.meter.lease.tenant.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-700">฿{fmt(inv.totalAmount)}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${statusBadge[inv.status]}`}>
                      {inv.status === 'OVERDUE' ? 'เกินกำหนด' : 'รอชำระ'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value, sub, color }) {
  const colors = {
    indigo: 'bg-indigo-50 text-indigo-700',
    green: 'bg-green-50 text-green-700',
    gray: 'bg-gray-50 text-gray-600',
    blue: 'bg-blue-50 text-blue-700',
  }
  return (
    <div className={`rounded-xl p-4 ${colors[color]}`}>
      <p className="text-xs font-medium opacity-70">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
      <p className="text-xs opacity-60 mt-0.5">{sub}</p>
    </div>
  )
}
