import { useEffect, useState } from 'react'
import { useProperty } from '../context/PropertyContext'
import api from '../api/axios'
import Modal from '../components/Modal'
import { QRCodeSVG } from 'qrcode.react'

const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']
const statusLabel = { PENDING: 'รอชำระ', PAID: 'ชำระแล้ว', OVERDUE: 'เกินกำหนด' }
const statusColor = { PENDING: 'bg-yellow-100 text-yellow-700', PAID: 'bg-green-100 text-green-700', OVERDUE: 'bg-red-100 text-red-700' }
const fmt = (n) => n?.toLocaleString('th-TH', { minimumFractionDigits: 2 }) ?? '0.00'

export default function Invoices() {
  const { selectedProperty } = useProperty()
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  const [statusFilter, setStatusFilter] = useState('')
  const [invoices, setInvoices] = useState([])
  const [selected, setSelected] = useState(null)
  const [generating, setGenerating] = useState(false)
  const [dueDate, setDueDate] = useState('')
  const [payModal, setPayModal] = useState(false)
  const [payNote, setPayNote] = useState('')
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    if (!selectedProperty) return
    const params = new URLSearchParams({ propertyId: selectedProperty.id, month, year })
    if (statusFilter) params.set('status', statusFilter)
    const res = await api.get(`/invoices?${params}`)
    setInvoices(res.data)
  }

  useEffect(() => { load() }, [selectedProperty, month, year, statusFilter])

  const handleGenerate = async () => {
    if (!dueDate) return alert('กรุณาเลือกวันครบกำหนด')
    setGenerating(true)
    try {
      const res = await api.post('/invoices/bulk', { propertyId: selectedProperty.id, month, year, dueDate })
      alert(`สร้างบิลสำเร็จ ${res.data.created} รายการ`)
      await load()
    } catch (err) {
      alert(err.response?.data?.error || 'เกิดข้อผิดพลาด')
    } finally { setGenerating(false) }
  }

  const handlePay = async () => {
    setPaying(true); setError('')
    try {
      await api.post('/payments', { invoiceId: selected.id, note: payNote })
      setPayModal(false); setSelected(null)
      await load()
    } catch (err) { setError(err.response?.data?.error || 'เกิดข้อผิดพลาด') }
    finally { setPaying(false) }
  }

  if (!selectedProperty) return <div className="p-8 text-gray-400">กรุณาเลือกอาคารก่อน</div>

  return (
    <div className="p-6">
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <h1 className="text-xl font-bold text-gray-800 mr-2">บิล — {selectedProperty.name}</h1>
        <select value={month} onChange={(e) => setMonth(+e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none">
          {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
        </select>
        <select value={year} onChange={(e) => setYear(+e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none">
          {[year - 1, year, year + 1].map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none">
          <option value="">ทั้งหมด</option>
          <option value="PENDING">รอชำระ</option>
          <option value="PAID">ชำระแล้ว</option>
          <option value="OVERDUE">เกินกำหนด</option>
        </select>

        <div className="flex gap-2 ml-auto items-center">
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none" />
          <button onClick={handleGenerate} disabled={generating}
            className="bg-indigo-600 text-white px-4 py-1.5 rounded-lg text-sm hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap">
            {generating ? 'กำลังสร้าง...' : 'สร้างบิลทั้งหมด'}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs">
            <tr>
              <th className="px-4 py-3 text-left">เลขบิล</th>
              <th className="px-4 py-3 text-left">ห้อง</th>
              <th className="px-4 py-3 text-left">ผู้เช่า</th>
              <th className="px-4 py-3 text-right">ค่าเช่า</th>
              <th className="px-4 py-3 text-right">ค่าไฟ</th>
              <th className="px-4 py-3 text-right">ค่าน้ำ</th>
              <th className="px-4 py-3 text-right">รวม</th>
              <th className="px-4 py-3 text-left">สถานะ</th>
              <th className="px-4 py-3 text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {invoices.map((inv) => {
              const lease = inv.meter.lease
              return (
                <tr key={inv.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-500 font-mono text-xs">{inv.invoiceNumber}</td>
                  <td className="px-4 py-3 font-medium text-gray-800">ห้อง {lease.room.number}</td>
                  <td className="px-4 py-3 text-gray-600">{lease.tenant.name}</td>
                  <td className="px-4 py-3 text-right text-gray-700">{fmt(inv.rentAmount)}</td>
                  <td className="px-4 py-3 text-right text-gray-700">{fmt(inv.electricAmount)}</td>
                  <td className="px-4 py-3 text-right text-gray-700">{fmt(inv.waterAmount)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-800">฿{fmt(inv.totalAmount)}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${statusColor[inv.status]}`}>{statusLabel[inv.status]}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => setSelected(inv)} className="text-xs text-indigo-600 hover:underline">ดูบิล</button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {invoices.length === 0 && <div className="text-center py-12 text-gray-400">ไม่มีบิล</div>}
      </div>

      {selected && !payModal && (
        <Modal title={`บิล ${selected.invoiceNumber}`} onClose={() => setSelected(null)}>
          <div className="space-y-4">
            <div className="text-sm space-y-1 text-gray-600">
              <p>ห้อง <strong>{selected.meter.lease.room.number}</strong> — {selected.meter.lease.tenant.name}</p>
              <p>เดือน {MONTHS[selected.month - 1]} {selected.year}</p>
              <p>ครบกำหนด {new Date(selected.dueDate).toLocaleDateString('th-TH')}</p>
            </div>
            <div className="border-t border-gray-100 pt-3 space-y-1.5 text-sm">
              <Row label="ค่าเช่า" value={`฿${fmt(selected.rentAmount)}`} />
              <Row label={`ค่าไฟ (${selected.meter.electricUnits} หน่วย)`} value={`฿${fmt(selected.electricAmount)}`} />
              <Row label={`ค่าน้ำ (${selected.meter.waterUnits} หน่วย)`} value={`฿${fmt(selected.waterAmount)}`} />
              {selected.additionalItems?.map((item, i) => (
                <Row key={i} label={item.name} value={`฿${fmt(item.amount)}`} />
              ))}
              <div className="border-t border-gray-100 pt-2 mt-2">
                <Row label="รวมทั้งหมด" value={`฿${fmt(selected.totalAmount)}`} bold />
              </div>
            </div>

            {selected.promptpayQr && (
              <div className="flex flex-col items-center gap-2 py-2">
                <p className="text-xs text-gray-500">สแกน PromptPay เพื่อชำระ</p>
                <QRCodeSVG value={selected.promptpayQr} size={180} />
                <p className="text-sm font-bold text-indigo-600">฿{fmt(selected.totalAmount)}</p>
              </div>
            )}

            {selected.status !== 'PAID' && (
              <button onClick={() => setPayModal(true)} className="w-full bg-green-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-green-700">
                ยืนยันรับเงินแล้ว
              </button>
            )}
            {selected.payment?.receipt && (
              <p className="text-center text-xs text-gray-500">ใบเสร็จ: {selected.payment.receipt.receiptNumber}</p>
            )}
          </div>
        </Modal>
      )}

      {payModal && selected && (
        <Modal title="ยืนยันการชำระเงิน" onClose={() => setPayModal(false)}>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">ยืนยันรับชำระบิล <strong>{selected.invoiceNumber}</strong> จำนวน <strong>฿{fmt(selected.totalAmount)}</strong></p>
            <div>
              <label className="text-sm text-gray-600 block mb-1">หมายเหตุ (ไม่บังคับ)</label>
              <input type="text" value={payNote} onChange={(e) => setPayNote(e.target.value)} placeholder="เช่น โอนผ่าน PromptPay"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <div className="flex gap-3">
              <button onClick={() => setPayModal(false)} className="flex-1 border border-gray-200 py-2 rounded-lg text-sm hover:bg-gray-50">ยกเลิก</button>
              <button onClick={handlePay} disabled={paying} className="flex-1 bg-green-600 text-white py-2 rounded-lg text-sm hover:bg-green-700 disabled:opacity-50">
                {paying ? 'กำลังบันทึก...' : 'ยืนยัน'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

function Row({ label, value, bold }) {
  return (
    <div className={`flex justify-between ${bold ? 'font-semibold text-gray-800' : 'text-gray-600'}`}>
      <span>{label}</span><span>{value}</span>
    </div>
  )
}
