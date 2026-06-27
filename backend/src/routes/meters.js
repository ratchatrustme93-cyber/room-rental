import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authenticate } from '../middleware/auth.js'

const router = Router()
const prisma = new PrismaClient()

router.use(authenticate)

router.get('/', async (req, res) => {
  const { propertyId, month, year } = req.query
  const meters = await prisma.meterReading.findMany({
    where: {
      month: month ? +month : undefined,
      year: year ? +year : undefined,
      lease: { room: { propertyId: propertyId || undefined } },
    },
    include: { lease: { include: { tenant: true, room: true } }, invoice: true },
    orderBy: { lease: { room: { number: 'asc' } } },
  })
  res.json(meters)
})

router.post('/', async (req, res) => {
  try {
    const { leaseId, month, year, electricCurr, waterCurr } = req.body

    const lease = await prisma.lease.findUnique({
      where: { id: leaseId },
      include: { room: { include: { property: true } } },
    })
    if (!lease) return res.status(404).json({ error: 'Lease not found' })

    const { electricRate, waterRate } = lease.room.property

    const prevReading = await prisma.meterReading.findFirst({
      where: { leaseId },
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
    })

    const electricPrev = prevReading ? prevReading.electricCurr : lease.electricStart
    const waterPrev = prevReading ? prevReading.waterCurr : lease.waterStart
    const electricUnits = +electricCurr - electricPrev
    const waterUnits = +waterCurr - waterPrev

    if (electricUnits < 0 || waterUnits < 0) {
      return res.status(400).json({ error: 'Current reading cannot be less than previous' })
    }

    const meter = await prisma.meterReading.create({
      data: {
        leaseId,
        month: +month,
        year: +year,
        electricPrev,
        electricCurr: +electricCurr,
        electricUnits,
        electricRateSnapshot: electricRate,
        electricAmount: electricUnits * electricRate,
        waterPrev,
        waterCurr: +waterCurr,
        waterUnits,
        waterRateSnapshot: waterRate,
        waterAmount: waterUnits * waterRate,
      },
      include: { lease: { include: { tenant: true, room: true } } },
    })
    res.status(201).json(meter)
  } catch (err) {
    if (err.code === 'P2002') return res.status(400).json({ error: 'Meter reading for this month already exists' })
    res.status(500).json({ error: err.message })
  }
})

router.put('/:id', async (req, res) => {
  try {
    const { electricCurr, waterCurr } = req.body
    const existing = await prisma.meterReading.findUnique({
      where: { id: req.params.id },
      include: { lease: { include: { room: { include: { property: true } } } } },
    })
    if (!existing) return res.status(404).json({ error: 'Not found' })

    const { electricRate, waterRate } = existing.lease.room.property
    const electricUnits = +electricCurr - existing.electricPrev
    const waterUnits = +waterCurr - existing.waterPrev

    const meter = await prisma.meterReading.update({
      where: { id: req.params.id },
      data: {
        electricCurr: +electricCurr,
        electricUnits,
        electricRateSnapshot: electricRate,
        electricAmount: electricUnits * electricRate,
        waterCurr: +waterCurr,
        waterUnits,
        waterRateSnapshot: waterRate,
        waterAmount: waterUnits * waterRate,
      },
    })
    res.json(meter)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
