import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authenticate } from '../middleware/auth.js'
import { generatePromptPayPayload } from '../utils/promptpay.js'

const router = Router()
const prisma = new PrismaClient()

router.use(authenticate)

async function buildInvoiceNumber(month, year) {
  const count = await prisma.invoice.count({ where: { month, year } })
  return `INV-${year}${String(month).padStart(2, '0')}-${String(count + 1).padStart(3, '0')}`
}

router.get('/', async (req, res) => {
  const { propertyId, status, month, year } = req.query
  const invoices = await prisma.invoice.findMany({
    where: {
      status: status || undefined,
      month: month ? +month : undefined,
      year: year ? +year : undefined,
      meter: { lease: { room: { propertyId: propertyId || undefined } } },
    },
    include: {
      meter: { include: { lease: { include: { tenant: true, room: { include: { property: true } } } } } },
      payment: { include: { receipt: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
  res.json(invoices)
})

router.get('/:id', async (req, res) => {
  const invoice = await prisma.invoice.findUnique({
    where: { id: req.params.id },
    include: {
      meter: { include: { lease: { include: { tenant: true, room: { include: { property: true } } } } } },
      payment: { include: { receipt: true } },
    },
  })
  if (!invoice) return res.status(404).json({ error: 'Not found' })
  res.json(invoice)
})

router.post('/', async (req, res) => {
  try {
    const { meterId, dueDate } = req.body

    const meter = await prisma.meterReading.findUnique({
      where: { id: meterId },
      include: {
        lease: { include: { room: { include: { property: true } } } },
        invoice: true,
      },
    })
    if (!meter) return res.status(404).json({ error: 'Meter reading not found' })
    if (meter.invoice) return res.status(400).json({ error: 'Invoice already exists for this meter reading' })

    const { lease } = meter
    const { room } = lease
    const additionalFees = room.additionalFees || []
    const additionalAmount = additionalFees.reduce((sum, f) => sum + f.amount, 0)
    const totalAmount = lease.agreedRent + meter.electricAmount + meter.waterAmount + additionalAmount

    let promptpayQr = null
    if (room.property.promptpayId) {
      promptpayQr = generatePromptPayPayload(room.property.promptpayId, totalAmount)
    }

    const invoiceNumber = await buildInvoiceNumber(meter.month, meter.year)

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        month: meter.month,
        year: meter.year,
        rentAmount: lease.agreedRent,
        electricAmount: meter.electricAmount,
        waterAmount: meter.waterAmount,
        additionalAmount,
        additionalItems: additionalFees,
        totalAmount,
        dueDate: new Date(dueDate),
        promptpayQr,
        meterId,
      },
      include: {
        meter: { include: { lease: { include: { tenant: true, room: { include: { property: true } } } } } },
      },
    })
    res.status(201).json(invoice)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/bulk', async (req, res) => {
  try {
    const { propertyId, month, year, dueDate } = req.body

    const meters = await prisma.meterReading.findMany({
      where: {
        month: +month,
        year: +year,
        invoice: null,
        lease: { status: 'ACTIVE', room: { propertyId } },
      },
      include: { lease: { include: { room: { include: { property: true } } } } },
    })

    const created = []
    for (const meter of meters) {
      const { lease } = meter
      const { room } = lease
      const additionalFees = room.additionalFees || []
      const additionalAmount = additionalFees.reduce((sum, f) => sum + f.amount, 0)
      const totalAmount = lease.agreedRent + meter.electricAmount + meter.waterAmount + additionalAmount

      let promptpayQr = null
      if (room.property.promptpayId) {
        promptpayQr = generatePromptPayPayload(room.property.promptpayId, totalAmount)
      }

      const invoiceNumber = await buildInvoiceNumber(+month, +year)
      const invoice = await prisma.invoice.create({
        data: {
          invoiceNumber,
          month: +month,
          year: +year,
          rentAmount: lease.agreedRent,
          electricAmount: meter.electricAmount,
          waterAmount: meter.waterAmount,
          additionalAmount,
          additionalItems: additionalFees,
          totalAmount,
          dueDate: new Date(dueDate),
          promptpayQr,
          meterId: meter.id,
        },
      })
      created.push(invoice)
    }
    res.status(201).json({ created: created.length, invoices: created })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.put('/:id/overdue', async (req, res) => {
  const invoice = await prisma.invoice.update({
    where: { id: req.params.id },
    data: { status: 'OVERDUE' },
  })
  res.json(invoice)
})

export default router
