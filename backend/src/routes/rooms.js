import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authenticate } from '../middleware/auth.js'

const router = Router()
const prisma = new PrismaClient()

router.use(authenticate)

router.post('/', async (req, res) => {
  try {
    const { propertyId, number, floor, type, size, baseRent, deposit, additionalFees } = req.body
    const room = await prisma.room.create({
      data: {
        propertyId,
        number,
        floor: +floor,
        type,
        size: size ? +size : null,
        baseRent: +baseRent,
        deposit: +deposit,
        additionalFees: additionalFees || [],
      },
    })
    res.status(201).json(room)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.put('/:id', async (req, res) => {
  try {
    const { number, floor, type, size, baseRent, deposit, additionalFees, status } = req.body
    const room = await prisma.room.update({
      where: { id: req.params.id },
      data: {
        number,
        floor: floor !== undefined ? +floor : undefined,
        type,
        size: size ? +size : null,
        baseRent: baseRent !== undefined ? +baseRent : undefined,
        deposit: deposit !== undefined ? +deposit : undefined,
        additionalFees,
        status,
      },
    })
    res.json(room)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    await prisma.room.delete({ where: { id: req.params.id } })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
