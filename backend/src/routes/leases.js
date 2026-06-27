import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authenticate } from '../middleware/auth.js'

const router = Router()
const prisma = new PrismaClient()

router.use(authenticate)

router.get('/:id', async (req, res) => {
  const lease = await prisma.lease.findUnique({
    where: { id: req.params.id },
    include: { tenant: true, room: { include: { property: true } }, meterReadings: true },
  })
  if (!lease) return res.status(404).json({ error: 'Not found' })
  res.json(lease)
})

router.post('/', async (req, res) => {
  try {
    const { roomId, tenantId, startDate, endDate, agreedRent, electricStart, waterStart } = req.body

    const activeExists = await prisma.lease.findFirst({ where: { roomId, status: 'ACTIVE' } })
    if (activeExists) return res.status(400).json({ error: 'Room already has an active lease' })

    const [lease] = await prisma.$transaction([
      prisma.lease.create({
        data: {
          roomId,
          tenantId,
          startDate: new Date(startDate),
          endDate: endDate ? new Date(endDate) : null,
          agreedRent: +agreedRent,
          electricStart: +electricStart || 0,
          waterStart: +waterStart || 0,
        },
        include: { tenant: true, room: true },
      }),
      prisma.room.update({ where: { id: roomId }, data: { status: 'OCCUPIED' } }),
    ])
    res.status(201).json(lease)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.put('/:id/end', async (req, res) => {
  try {
    const { endDate } = req.body
    const lease = await prisma.lease.findUnique({ where: { id: req.params.id } })
    if (!lease) return res.status(404).json({ error: 'Not found' })

    const [updated] = await prisma.$transaction([
      prisma.lease.update({
        where: { id: req.params.id },
        data: { status: 'ENDED', endDate: endDate ? new Date(endDate) : new Date() },
      }),
      prisma.room.update({ where: { id: lease.roomId }, data: { status: 'VACANT' } }),
    ])
    res.json(updated)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
