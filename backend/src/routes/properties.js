import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authenticate } from '../middleware/auth.js'

const router = Router()
const prisma = new PrismaClient()

router.use(authenticate)

router.get('/', async (req, res) => {
  const properties = await prisma.property.findMany({
    where: { userId: req.user.id },
    include: { _count: { select: { rooms: true } } },
    orderBy: { createdAt: 'asc' },
  })
  res.json(properties)
})

router.get('/:id', async (req, res) => {
  const property = await prisma.property.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  })
  if (!property) return res.status(404).json({ error: 'Not found' })
  res.json(property)
})

router.post('/', async (req, res) => {
  try {
    const { name, address, electricRate, waterRate, promptpayId } = req.body
    const property = await prisma.property.create({
      data: { name, address, electricRate: +electricRate, waterRate: +waterRate, promptpayId, userId: req.user.id },
    })
    res.status(201).json(property)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.put('/:id', async (req, res) => {
  try {
    const { name, address, electricRate, waterRate, promptpayId } = req.body
    const property = await prisma.property.updateMany({
      where: { id: req.params.id, userId: req.user.id },
      data: { name, address, electricRate: +electricRate, waterRate: +waterRate, promptpayId },
    })
    res.json(property)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    await prisma.property.deleteMany({ where: { id: req.params.id, userId: req.user.id } })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/:propertyId/rooms', async (req, res) => {
  const rooms = await prisma.room.findMany({
    where: { propertyId: req.params.propertyId },
    include: {
      leases: {
        where: { status: 'ACTIVE' },
        include: { tenant: true },
        take: 1,
      },
    },
    orderBy: [{ floor: 'asc' }, { number: 'asc' }],
  })
  res.json(rooms)
})

export default router
