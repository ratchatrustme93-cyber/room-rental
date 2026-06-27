import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authenticate } from '../middleware/auth.js'

const router = Router()
const prisma = new PrismaClient()

router.use(authenticate)

router.get('/', async (req, res) => {
  const { propertyId } = req.query
  const roomFilter = propertyId ? { propertyId } : { property: { userId: req.user.id } }

  const [totalRooms, occupiedRooms, vacantRooms, pendingInvoices, paidThisMonth, overdueInvoices] =
    await Promise.all([
      prisma.room.count({ where: roomFilter }),
      prisma.room.count({ where: { ...roomFilter, status: 'OCCUPIED' } }),
      prisma.room.count({ where: { ...roomFilter, status: 'VACANT' } }),
      prisma.invoice.findMany({
        where: {
          status: { in: ['PENDING', 'OVERDUE'] },
          meter: { lease: { room: roomFilter } },
        },
        include: { meter: { include: { lease: { include: { tenant: true, room: true } } } } },
        orderBy: { dueDate: 'asc' },
      }),
      prisma.invoice.aggregate({
        where: {
          status: 'PAID',
          year: new Date().getFullYear(),
          month: new Date().getMonth() + 1,
          meter: { lease: { room: roomFilter } },
        },
        _sum: { totalAmount: true },
      }),
      prisma.invoice.count({
        where: { status: 'OVERDUE', meter: { lease: { room: roomFilter } } },
      }),
    ])

  const pendingTotal = pendingInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0)

  res.json({
    rooms: { total: totalRooms, occupied: occupiedRooms, vacant: vacantRooms },
    invoices: {
      pendingCount: pendingInvoices.length,
      pendingTotal,
      paidThisMonth: paidThisMonth._sum.totalAmount || 0,
      overdueCount: overdueInvoices,
    },
    pendingList: pendingInvoices.slice(0, 10),
  })
})

export default router
