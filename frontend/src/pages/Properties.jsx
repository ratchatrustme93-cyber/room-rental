import { useEffect, useState } from 'react'
import { useProperty } from '../context/PropertyContext'
import api from '../api/axios'
import Modal from '../components/Modal'

const empty = { name: '', address: '', electricRate: 8, waterRate: 18, promptpayId: '' }

export default function Properties() {
  const { fetchProperties } = useProperty()
  const [properties, setProperties] = useState([])
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(empty)
  const [editing, setEditing] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    const res = await api.get('/properties')
    setProperties(res.data)
  }

  useEffect(() => { load() }, [])

  const openAdd = () => { setForm(empty); setEditing(null); setModal(true) }
  const openEdit = (p) => { setForm({ name: p.name, address: p.address || '', electricRate: p.electricRate, waterRate: p.waterRate, promptpayId: p.promptpayId || '' }); setEditing(p.id); setModal(true) }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      if (editing) await api.put(`/properties/${editing}`, form)
      else await api.post('/properties', form)
      setModal(false)
      await load()
      fetchProperties()
    } catch (err) {
      setError(err.response?.data?.error || 'เกิดข้อผิดพลาด')
    } finally { setLoading(false) }
  }

  const handleDelete = async (id) => {
    if (!confirm('ลบอาคารนี้?')) return
    await api.delete(`/properties/${id}`)
    await load(); fetchProperties()
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-800">อาคาร / หอพัก</h1>
        <button onClick={openAdd} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700">
          + เพิ่มอาคาร
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {properties.map((p) => (
          <div key={p.id} className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-semibold text-gray-800">{p.name}</h2>
                {p.address && <p className="text-sm text-gray-500 mt-0.5">{p.address}</p>}
              </div>
              <div className="flex gap-1">
                <button onClick={() => openEdit(p)} className="text-xs text-indigo-600 hover:underline px-2 py-1">แก้ไข</button>
                <button onClick={() => handleDelete(p.id)} className="text-xs text-red-500 hover:underline px-2 py-1">ลบ</button>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div className="bg-gray-50 rounded-lg p-2">
                <p className="text-xs text-gray-400">ค่าไฟ</p>
                <p className="font-medium text-gray-700">{p.electricRate} บ/หน่วย</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-2">
                <p className="text-xs text-gray-400">ค่าน้ำ</p>
                <p className="font-medium text-gray-700">{p.waterRate} บ/หน่วย</p>
              </div>
            </div>
            {p.promptpayId && <p className="text-xs text-gray-400 mt-2">PromptPay: {p.promptpayId}</p>}
            <p className="text-xs text-gray-400 mt-1">{p._count?.rooms ?? 0} ห้อง</p>
          </div>
        ))}
        {properties.length === 0 && (
          <div className="col-span-3 text-center py-12 text-gray-400">
            ยังไม่มีอาคาร — กด "เพิ่มอาคาร" เพื่อเริ่มต้น
          </div>
        )}
      </div>

      {modal && (
        <Modal title={editing ? 'แก้ไขอาคาร' : 'เพิ่มอาคาร'} onClose={() => setModal(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="ชื่ออาคาร *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
            <Field label="ที่อยู่" value={form.address} onChange={(v) => setForm({ ...form, address: v })} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="ค่าไฟ (บ/หน่วย)" type="number" value={form.electricRate} onChange={(v) => setForm({ ...form, electricRate: v })} />
              <Field label="ค่าน้ำ (บ/หน่วย)" type="number" value={form.waterRate} onChange={(v) => setForm({ ...form, waterRate: v })} />
            </div>
            <Field label="PromptPay (เบอร์/เลขบัตร)" value={form.promptpayId} onChange={(v) => setForm({ ...form, promptpayId: v })} placeholder="0812345678" />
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

function Field({ label, value, onChange, type = 'text', required, placeholder }) {
  return (
    <div>
      <label className="text-sm text-gray-600 block mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        placeholder={placeholder}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
      />
    </div>
  )
}
