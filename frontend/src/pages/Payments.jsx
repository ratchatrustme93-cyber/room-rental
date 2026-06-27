import { useEffect, useState } from 'react'
import { useProperty } from '../context/PropertyContext'
import api from '../api/axios'

const fmt = (n) => n?.toLocaleString('th-TH', { minimumFractionDigits: 2 }) ?? '0.00'
const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']

export default function Payments() {
  const { selectedProperty } = useProperty()
  const [payments, setPayments] = useState([])

  const load = async () => {
    if (!selectedProperty) return
    const res = await api.get(`/payments?propertyId=${selectedProperty.id}`)
    setPayments(res.data)
  }

  useEffect(() => { load() }, [selectedProperty])

  const totalThisMonth = payments
    .filter((p) => {
      const d = new Date(p.paidAt)
      const now = new Date()
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    })
    .reduce((sum, p) => sum + p.amount, 0)

  if (!selectedProperty) return <div className="p-8 text-gray-400">กรุณาเลือกอาคารก่อน</div>

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-800">ประวัติการชำระ — {selectedProperty.name}</h1>
        <div className="bg-green-50 text-green-700 px-4 py-2 rounded-lg text-sm font-medium">
          เดือนนี้: ฿{fmt(totalThisMonth)}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs">
            <tr>
              <th className="px-4 py-3 text-left">ใบเสร็จ</th>
              <th className="px-4 py-3 text-left">ห้อง</th>
              <th className="px-4 py-3 text-left">ผู้เช่า</th>
              <th className="px-4 py-3 text-left">บิล</th>
              <th className="px-4 py-3 text-right">จำนวนเงิน</th>
              <th className="px-4 py-3 text-left">วันที่รับ</th>
              <th className="px-4 py-3 text-left">หมายเหตุ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {payments.map((p) => {
              const lease = p.invoice.meter.lease
              return (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{p.receipt?.receiptNumber ?? '—'}</td>
                  <td className="px-4 py-3 font-medium text-gray-800">ห้อง {lease.room.number}</td>
                  <td className="px-4 py-3 text-gray-600">{lease.tenant.name}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{MONTHS[p.invoice.month - 1]} {p.invoice.year}</td>
                  <td className="px-4 py-3 text-right font-semibold text-green-700">฿{fmt(p.amount)}</td>
                  <td className="px-4 py-3 text-gray-500">{new Date(p.paidAt).toLocaleDateString('th-TH')}</td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{p.note || '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {payments.length === 0 && <div className="text-center py-12 text-gray-400">ยังไม่มีประวัติการชำระ</div>}
      </div>
    </div>
  )
}
