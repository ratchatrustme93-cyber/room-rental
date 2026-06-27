import { useEffect, useState } from 'react'
import { useProperty } from '../context/PropertyContext'
import api from '../api/axios'
import Modal from '../components/Modal'

const statusLabel = { VACANT: 'ว่าง', OCCUPIED: 'มีผู้เช่า', MAINTENANCE: 'ซ่อมบำรุง' }
const statusColor = {
  VACANT: 'bg-green-100 text-green-700',
  OCCUPIED: 'bg-blue-100 text-blue-700',
  MAINTENANCE: 'bg-orange-100 text-orange-700',
}

const emptyRoom = { number: '', floor: 1, type: '', size: '', baseRent: '', deposit: '', additionalFees: [] }
const emptyLease = { tenantId: '', newTenant: false, tenantName: '', tenantPhone: '', tenantLineId: '', tenantIdCard: '', startDate: '', agreedRent: '', electricStart: '', waterStart: '' }

export default function Rooms() {
  const { selectedProperty } = useProperty()
  const [rooms, setRooms] = useState([])
  const [tenants, setTenants] = useState([])
  const [roomModal, setRoomModal] = useState(false)
  const [leaseModal, setLeaseModal] = useState(false)
  const [endModal, setEndModal] = useState(false)
  const [selectedRoom, setSelectedRoom] = useState(null)
  const [form, setForm] = useState(emptyRoom)
  const [leaseForm, setLeaseForm] = useState(emptyLease)
  const [editing, setEditing] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    if (!selectedProperty) return
    const [roomsRes, tenantsRes] = await Promise.all([
      api.get(`/properties/${selectedProperty.id}/rooms`),
      api.get('/tenants'),
    ])
    setRooms(roomsRes.data)
    setTenants(tenantsRes.data)
  }

  useEffect(() => { load() }, [selectedProperty])

  const openAdd = () => { setForm(emptyRoom); setEditing(null); setRoomModal(true) }
  const openEdit = (r) => {
    setForm({ number: r.number, floor: r.floor, type: r.type || '', size: r.size || '', baseRent: r.baseRent, deposit: r.deposit, additionalFees: r.additionalFees || [] })
    setEditing(r.id); setRoomModal(true)
  }

  const handleRoomSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setError('')
    try {
      const data = { ...form, propertyId: selectedProperty.id }
      if (editing) await api.put(`/rooms/${editing}`, data)
      else await api.post('/rooms', data)
      setRoomModal(false); await load()
    } catch (err) { setError(err.response?.data?.error || 'เกิดข้อผิดพลาด') }
    finally { setLoading(false) }
  }

  const openLease = (r) => { setSelectedRoom(r); setLeaseForm({ ...emptyLease, agreedRent: r.baseRent }); setLeaseModal(true) }

  const handleLeaseSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setError('')
    try {
      let tenantId = leaseForm.tenantId
      if (leaseForm.newTenant) {
        const t = await api.post('/tenants', { name: leaseForm.tenantName, phone: leaseForm.tenantPhone, lineId: leaseForm.tenantLineId, idCard: leaseForm.tenantIdCard })
        tenantId = t.data.id
      }
      await api.post('/leases', { roomId: selectedRoom.id, tenantId, startDate: leaseForm.startDate, agreedRent: leaseForm.agreedRent, electricStart: leaseForm.electricStart, waterStart: leaseForm.waterStart })
      setLeaseModal(false); await load()
    } catch (err) { setError(err.response?.data?.error || 'เกิดข้อผิดพลาด') }
    finally { setLoading(false) }
  }

  const openEnd = (r) => { setSelectedRoom(r); setEndModal(true) }

  const handleEnd = async () => {
    setLoading(true)
    try {
      const activeLease = selectedRoom.leases[0]
      await api.put(`/leases/${activeLease.id}/end`, { endDate: new Date().toISOString() })
      setEndModal(false); await load()
    } catch (err) { setError(err.response?.data?.error || 'เกิดข้อผิดพลาด') }
    finally { setLoading(false) }
  }

  if (!selectedProperty) return <div className="p-8 text-gray-400">กรุณาเลือกอาคารก่อน</div>

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-800">ห้อง — {selectedProperty.name}</h1>
        <button onClick={openAdd} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700">
          + เพิ่มห้อง
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs">
            <tr>
              <th className="px-4 py-3 text-left">ห้อง</th>
              <th className="px-4 py-3 text-left">ชั้น</th>
              <th className="px-4 py-3 text-left">ราคา</th>
              <th className="px-4 py-3 text-left">ผู้เช่า</th>
              <th className="px-4 py-3 text-left">สถานะ</th>
              <th className="px-4 py-3 text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rooms.map((r) => {
              const activeLease = r.leases?.[0]
              return (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-800">{r.number}</td>
                  <td className="px-4 py-3 text-gray-500">{r.floor}</td>
                  <td className="px-4 py-3 text-gray-700">฿{r.baseRent?.toLocaleString()}</td>
                  <td className="px-4 py-3 text-gray-600">{activeLease?.tenant?.name ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full ${statusColor[r.status]}`}>{statusLabel[r.status]}</span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button onClick={() => openEdit(r)} className="text-xs text-indigo-600 hover:underline">แก้ไข</button>
                    {r.status === 'VACANT' && (
                      <button onClick={() => openLease(r)} className="text-xs text-green-600 hover:underline">รับเข้า</button>
                    )}
                    {r.status === 'OCCUPIED' && (
                      <button onClick={() => openEnd(r)} className="text-xs text-red-500 hover:underline">ย้ายออก</button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {rooms.length === 0 && <div className="text-center py-12 text-gray-400">ยังไม่มีห้อง</div>}
      </div>

      {roomModal && (
        <Modal title={editing ? 'แก้ไขห้อง' : 'เพิ่มห้อง'} onClose={() => setRoomModal(false)}>
          <form onSubmit={handleRoomSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <F label="เลขห้อง *" value={form.number} onChange={(v) => setForm({ ...form, number: v })} required />
              <F label="ชั้น" type="number" value={form.floor} onChange={(v) => setForm({ ...form, floor: v })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <F label="ประเภทห้อง" value={form.type} onChange={(v) => setForm({ ...form, type: v })} placeholder="standard" />
              <F label="ขนาด (ตร.ม.)" type="number" value={form.size} onChange={(v) => setForm({ ...form, size: v })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <F label="ราคาเช่า/เดือน *" type="number" value={form.baseRent} onChange={(v) => setForm({ ...form, baseRent: v })} required />
              <F label="มัดจำ *" type="number" value={form.deposit} onChange={(v) => setForm({ ...form, deposit: v })} required />
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button type="submit" disabled={loading} className="w-full bg-indigo-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">
              {loading ? 'กำลังบันทึก...' : 'บันทึก'}
            </button>
          </form>
        </Modal>
      )}

      {leaseModal && (
        <Modal title={`รับผู้เช่าเข้าห้อง ${selectedRoom?.number}`} onClose={() => setLeaseModal(false)}>
          <form onSubmit={handleLeaseSubmit} className="space-y-3">
            <div className="flex gap-3 text-sm mb-1">
              <label className="flex items-center gap-1.5">
                <input type="radio" checked={!leaseForm.newTenant} onChange={() => setLeaseForm({ ...leaseForm, newTenant: false })} />
                ผู้เช่าเดิม
              </label>
              <label className="flex items-center gap-1.5">
                <input type="radio" checked={leaseForm.newTenant} onChange={() => setLeaseForm({ ...leaseForm, newTenant: true })} />
                ผู้เช่าใหม่
              </label>
            </div>
            {!leaseForm.newTenant ? (
              <div>
                <label className="text-sm text-gray-600 block mb-1">เลือกผู้เช่า *</label>
                <select required value={leaseForm.tenantId} onChange={(e) => setLeaseForm({ ...leaseForm, tenantId: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
                  <option value="">— เลือก —</option>
                  {tenants.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.phone})</option>)}
                </select>
              </div>
            ) : (
              <>
                <F label="ชื่อ *" value={leaseForm.tenantName} onChange={(v) => setLeaseForm({ ...leaseForm, tenantName: v })} required />
                <F label="เบอร์โทร *" value={leaseForm.tenantPhone} onChange={(v) => setLeaseForm({ ...leaseForm, tenantPhone: v })} required />
                <div className="grid grid-cols-2 gap-3">
                  <F label="LINE ID" value={leaseForm.tenantLineId} onChange={(v) => setLeaseForm({ ...leaseForm, tenantLineId: v })} />
                  <F label="เลขบัตรประชาชน" value={leaseForm.tenantIdCard} onChange={(v) => setLeaseForm({ ...leaseForm, tenantIdCard: v })} />
                </div>
              </>
            )}
            <F label="วันที่เข้าอยู่ *" type="date" value={leaseForm.startDate} onChange={(v) => setLeaseForm({ ...leaseForm, startDate: v })} required />
            <F label="ราคาที่ตกลง (บ/เดือน) *" type="number" value={leaseForm.agreedRent} onChange={(v) => setLeaseForm({ ...leaseForm, agreedRent: v })} required />
            <div className="grid grid-cols-2 gap-3">
              <F label="เลขมิเตอร์ไฟเริ่มต้น" type="number" value={leaseForm.electricStart} onChange={(v) => setLeaseForm({ ...leaseForm, electricStart: v })} />
              <F label="เลขมิเตอร์น้ำเริ่มต้น" type="number" value={leaseForm.waterStart} onChange={(v) => setLeaseForm({ ...leaseForm, waterStart: v })} />
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button type="submit" disabled={loading} className="w-full bg-green-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50">
              {loading ? 'กำลังบันทึก...' : 'รับเข้าอยู่'}
            </button>
          </form>
        </Modal>
      )}

      {endModal && (
        <Modal title="ย้ายออก" onClose={() => setEndModal(false)}>
          <p className="text-gray-600 text-sm mb-4">ยืนยันการย้ายออกห้อง <strong>{selectedRoom?.number}</strong>?</p>
          {error && <p className="text-red-500 text-sm mb-2">{error}</p>}
          <div className="flex gap-3">
            <button onClick={() => setEndModal(false)} className="flex-1 border border-gray-200 py-2 rounded-lg text-sm hover:bg-gray-50">ยกเลิก</button>
            <button onClick={handleEnd} disabled={loading} className="flex-1 bg-red-500 text-white py-2 rounded-lg text-sm hover:bg-red-600 disabled:opacity-50">
              {loading ? 'กำลังดำเนินการ...' : 'ยืนยันย้ายออก'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function F({ label, value, onChange, type = 'text', required, placeholder }) {
  return (
    <div>
      <label className="text-sm text-gray-600 block mb-1">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} required={required} placeholder={placeholder}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
    </div>
  )
}
