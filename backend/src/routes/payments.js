import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authenticate } from '../middleware/auth.js'

const router = Router()
const prisma = new PrismaClient()

router.use(authenticate)

async function buildReceiptNumber(year, month) {
  const count = await prisma.receipt.count()
  return `RCP-${year}${String(month).padStart(2, '0')}-${String(count + 1).padStart(3, '0')}`
}

router.post('/', async (req, res) => {
  try {
    const { invoiceId, slipUrl, note, method } = req.body

    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId }, include: { payment: true } })
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' })
    if (invoice.payment) return res.status(400).json({ error: 'Invoice already paid' })

    const receiptNumber = await buildReceiptNumber(invoice.year, invoice.month)

    const payment = await prisma.payment.create({
      data: {
        invoiceId,
        amount: invoice.totalAmount,
        method: method || 'promptpay',
        slipUrl,
        note,
        receipt: { create: { receiptNumber } },
      },
      include: { receipt: true, invoice: true },
    })

    await prisma.invoice.update({ where: { id: invoiceId }, data: { status: 'PAID' } })

    res.status(201).json(payment)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/', async (req, res) => {
  const { propertyId } = req.query
  const payments = await prisma.payment.findMany({
    where: {
      invoice: { meter: { lease: { room: { propertyId: propertyId || undefined } } } },
    },
    include: {
      receipt: true,
      invoice: {
        include: {
          meter: { include: { lease: { include: { tenant: true, room: true } } } },
        },
      },
    },
    orderBy: { paidAt: 'desc' },
  })
  res.json(payments)
})

export default router
