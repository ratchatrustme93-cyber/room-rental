import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authenticate } from '../middleware/auth.js'

const router = Router()
const prisma = new PrismaClient()

router.use(authenticate)

router.get('/', async (req, res) => {
  const tenants = await prisma.tenant.findMany({
    include: {
      leases: {
        where: { status: 'ACTIVE' },
        include: { room: { include: { property: true } } },
      },
    },
    orderBy: { name: 'asc' },
  })
  res.json(tenants)
})

router.get('/:id', async (req, res) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: req.params.id },
    include: { leases: { include: { room: true } } },
  })
  if (!tenant) return res.status(404).json({ error: 'Not found' })
  res.json(tenant)
})

router.post('/', async (req, res) => {
  try {
    const { name, phone, lineId, idCard } = req.body
    const tenant = await prisma.tenant.create({ data: { name, phone, lineId, idCard } })
    res.status(201).json(tenant)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.put('/:id', async (req, res) => {
  try {
    const { name, phone, lineId, idCard } = req.body
    const tenant = await prisma.tenant.update({
      where: { id: req.params.id },
      data: { name, phone, lineId, idCard },
    })
    res.json(tenant)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
