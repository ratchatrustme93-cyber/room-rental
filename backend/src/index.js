import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
dotenv.config()

import authRoutes from './routes/auth.js'
import propertyRoutes from './routes/properties.js'
import roomRoutes from './routes/rooms.js'
import tenantRoutes from './routes/tenants.js'
import leaseRoutes from './routes/leases.js'
import meterRoutes from './routes/meters.js'
import invoiceRoutes from './routes/invoices.js'
import paymentRoutes from './routes/payments.js'
import dashboardRoutes from './routes/dashboard.js'

const app = express()
app.use(cors())
app.use(express.json())

app.use('/api/auth', authRoutes)
app.use('/api/properties', propertyRoutes)
app.use('/api/rooms', roomRoutes)
app.use('/api/tenants', tenantRoutes)
app.use('/api/leases', leaseRoutes)
app.use('/api/meters', meterRoutes)
app.use('/api/invoices', invoiceRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/dashboard', dashboardRoutes)

const PORT = process.env.PORT || 3004
app.listen(PORT, () => console.log(`Room Rental API running on port ${PORT}`))
