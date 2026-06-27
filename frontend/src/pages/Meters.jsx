import { useEffect, useState } from 'react'
import { useProperty } from '../context/PropertyContext'
import api from '../api/axios'

const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']

export default function Meters() {
  const { selectedProperty } = useProperty()
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  const [rooms, setRooms] = useState([])
  const [meters, setMeters] = useState([])
  const [inputs, setInputs] = useState({})
  const [saving, setSaving] = useState({})
  const [errors, setErrors] = useState({})
  const [saved, setSaved] = useState({})

  const load = async () => {
    if (!selectedProperty) return
    const [roomsRes, metersRes] = await Promise.all([
      api.get(`/properties/${selectedProperty.id}/rooms`),
      api.get(`/meters?propertyId=${selectedProperty.id}&month=${month}&year=${year}`),
    ])
    const occupied = roomsRes.data.filter((r) => r.status === 'OCCUPIED')
    setRooms(occupied)
    setMeters(metersRes.data)

    const init = {}
    occupied.forEach((r) => {
      const lease = r.leases?.[0]
      if (!lease) return
      const existing = metersRes.data.find((m) => m.leaseId === lease.id)
      init[lease.id] = {
        electricCurr: existing?.electricCurr ?? '',
        waterCurr: existing?.waterCurr ?? '',
        meterId: existing?.id,
      }
    })
    setInputs(init)
    setSaved({})
    setErrors({})
  }

  useEffect(() => { load() }, [selectedProperty, month, year])

  const handleSave = async (lease) => {
    const inp = inputs[lease.id]
    if (!inp?.electricCurr || !inp?.waterCurr) {
      setErrors((p) => ({ ...p, [lease.id]: 'กรุณากรอกเลขมิเตอร์ทั้งสอง' }))
      return
    }
    setSaving((p) => ({ ...p, [lease.id]: true }))
    setErrors((p) => ({ ...p, [lease.id]: '' }))
    try {
      if (inp.meterId) {
        await api.put(`/meters/${inp.meterId}`, { electricCurr: +inp.electricCurr, waterCurr: +inp.waterCurr })
      } else {
        await api.post('/meters', { leaseId: lease.id, month, year, electricCurr: +inp.electricCurr, waterCurr: +inp.waterCurr })
      }
      setSaved((p) => ({ ...p, [lease.id]: true }))
      await load()
    } catch (err) {
      setErrors((p) => ({ ...p, [lease.id]: err.response?.data?.error || 'เกิดข้อผิดพลาด' }))
    } finally {
      setSaving((p) => ({ ...p, [lease.id]: false }))
    }
  }

  const existingMeter = (leaseId) => meters.find((m) => m.leaseId === leaseId)

  if (!selectedProperty) return <div className="p-8 text-gray-400">กรุณาเลือกอาคารก่อน</div>

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-800">บันทึกมิเตอร์ — {selectedProperty.name}</h1>
        <div className="flex gap-2">
          <select value={month} onChange={(e) => setMonth(+e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-400">
            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
          <select value={year} onChange={(e) => setYear(+e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-400">
            {[year - 1, year, year + 1].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      <div className="space-y-3">
        {rooms.map((room) => {
          const lease = room.leases?.[0]
          if (!lease) return null
          const inp = inputs[lease.id] || {}
          const existing = existingMeter(lease.id)
          const isSaved = !!existing

          return (
            <div key={room.id} className={`bg-white border rounded-xl p-4 ${isSaved ? 'border-green-200' : 'border-gray-200'}`}>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <span className="font-semibold text-gray-800">ห้อง {room.number}</span>
                  <span className="text-gray-500 text-sm ml-2">{lease.tenant?.name}</span>
                </div>
                {isSaved && <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">บันทึกแล้ว</span>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <MeterInput
                  label="⚡ มิเตอร์ไฟ"
                  prev={existing?.electricPrev ?? lease.electricStart}
                  curr={inp.electricCurr ?? ''}
                  units={existing?.electricUnits}
                  amount={existing?.electricAmount}
                  rate={selectedProperty.electricRate}
                  onChange={(v) => setInputs((p) => ({ ...p, [lease.id]: { ...p[lease.id], electricCurr: v } }))}
                />
                <MeterInput
                  label="💧 มิเตอร์น้ำ"
                  prev={existing?.waterPrev ?? lease.waterStart}
                  curr={inp.waterCurr ?? ''}
                  units={existing?.waterUnits}
                  amount={existing?.waterAmount}
                  rate={selectedProperty.waterRate}
                  onChange={(v) => setInputs((p) => ({ ...p, [lease.id]: { ...p[lease.id], waterCurr: v } }))}
                />
              </div>

              {errors[lease.id] && <p className="text-red-500 text-xs mt-2">{errors[lease.id]}</p>}

              <div className="mt-3 flex justify-end">
                <button
                  onClick={() => handleSave(lease)}
                  disabled={saving[lease.id]}
                  className="bg-indigo-600 text-white px-4 py-1.5 rounded-lg text-sm hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving[lease.id] ? 'กำลังบันทึก...' : isSaved ? 'อัพเดท' : 'บันทึก'}
                </button>
              </div>
            </div>
          )
        })}
        {rooms.length === 0 && <div className="text-center py-12 text-gray-400">ไม่มีห้องที่มีผู้เช่า</div>}
      </div>
    </div>
  )
}

function MeterInput({ label, prev, curr, units, amount, rate, onChange }) {
  const currentUnits = curr !== '' ? Math.max(0, +curr - +prev) : null
  const currentAmount = currentUnits !== null ? currentUnits * rate : null

  return (
    <div>
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <div className="flex items-center gap-2">
        <div className="text-sm text-gray-400 w-20">
          <span className="block text-xs">ก่อนหน้า</span>
          <span className="font-medium text-gray-600">{prev}</span>
        </div>
        <span className="text-gray-300">→</span>
        <input
          type="number"
          value={curr}
          onChange={(e) => onChange(e.target.value)}
          placeholder="ปัจจุบัน"
          className="w-24 border border-gray-200 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-400"
        />
      </div>
      {currentUnits !== null && (
        <p className="text-xs text-gray-500 mt-1">
          {currentUnits} หน่วย × {rate} = <span className="font-medium text-gray-700">฿{(currentAmount).toLocaleString()}</span>
        </p>
      )}
    </div>
  )
}
