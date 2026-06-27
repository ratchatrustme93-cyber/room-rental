import { useEffect, useState } from 'react'
import api from '../api/axios'
import Modal from '../components/Modal'

const empty = { name: '', phone: '', lineId: '', idCard: '' }

export default function Tenants() {
  const [tenants, setTenants] = useState([])
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(empty)
  const [editing, setEditing] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    const res = await api.get('/tenants')
    setTenants(res.data)
  }

  useEffect(() => { load() }, [])

  const openAdd = () => { setForm(empty); setEditing(null); setModal(true) }
  const openEdit = (t) => { setForm({ name: t.name, phone: t.phone, lineId: t.lineId || '', idCard: t.idCard || '' }); setEditing(t.id); setModal(true) }

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setError('')
    try {
      if (editing) await api.put(`/tenants/${editing}`, form)
      else await api.post('/tenants', form)
      setModal(false); await load()
    } catch (err) { setError(err.response?.data?.error || 'เกิดข้อผิดพลาด') }
    finally { setLoading(false) }
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-800">ผู้เช่า</h1>
        <button onClick={openAdd} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700">
          + เพิ่มผู้เช่า
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs">
            <tr>
              <th className="px-4 py-3 text-left">ชื่อ</th>
              <th className="px-4 py-3 text-left">เบอร์โทร</th>
              <th className="px-4 py-3 text-left">LINE ID</th>
              <th className="px-4 py-3 text-left">ห้องปัจจุบัน</th>
              <th className="px-4 py-3 text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {tenants.map((t) => {
              const activeLease = t.leases?.[0]
              return (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-800">{t.name}</td>
                  <td className="px-4 py-3 text-gray-600">{t.phone}</td>
                  <td className="px-4 py-3 text-gray-500">{t.lineId || '—'}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {activeLease ? `${activeLease.room.property.name} / ห้อง ${activeLease.room.number}` : <span className="text-gray-300">—</span>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => openEdit(t)} className="text-xs text-indigo-600 hover:underline">แก้ไข</button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {tenants.length === 0 && <div className="text-center py-12 text-gray-400">ยังไม่มีผู้เช่า</div>}
      </div>

      {modal && (
        <Modal title={editing ? 'แก้ไขผู้เช่า' : 'เพิ่มผู้เช่า'} onClose={() => setModal(false)}>
          <form onSubmit={handleSubmit} className="space-y-3">
            <F label="ชื่อ *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
            <F label="เบอร์โทร *" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} required />
            <F label="LINE ID" value={form.lineId} onChange={(v) => setForm({ ...form, lineId: v })} />
            <F label="เลขบัตรประชาชน" value={form.idCard} onChange={(v) => setForm({ ...form, idCard: v })} />
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button type="submit" disabled={loading} className="w-full bg-indigo-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">
              {loading ? 'กำลังบันทึก...' : 'บันทึก'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  )
}

function F({ label, value, onChange, required }) {
  return (
    <div>
      <label className="text-sm text-gray-600 block mb-1">{label}</label>
      <input type="text" value={value} onChange={(e) => onChange(e.target.value)} required={required}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
    </div>
  )
}
