# Room Rental — ระบบจัดการหอพัก / อพาร์ตเมนต์ / ห้องเช่า

ระบบจัดการหอพักสำหรับเจ้าของที่ยังใช้สมุด/Excel — ครอบคลุมตั้งแต่จัดการห้อง, สัญญาผู้เช่า, มิเตอร์น้ำ/ไฟ, ออกบิล, ไปจนถึง PromptPay QR

---

## Tech Stack

```
React + Vite (Tailwind)  →  Express REST API  →  Prisma ORM  →  PostgreSQL
```

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios
- **Backend:** Express, Prisma, JWT Auth, bcryptjs
- **DB:** PostgreSQL — DB name: `room_rental`
- **Port:** Backend 3004 · Frontend 5173

---

## Architecture Decisions

### 1. ค่าน้ำ / ค่าไฟ — ตั้งระดับ Property
ราคาต่อหน่วยตั้งแยกได้ต่อ property เพราะเจ้าของแต่ละที่คิดไม่เท่ากัน
- ค่าไฟ: กำหนด `electric_rate` (บาท/หน่วย) ต่อ property
- ค่าน้ำ: กำหนด `water_rate` (บาท/หน่วย) ต่อ property
- เปลี่ยนราคาได้โดยไม่กระทบบิลเก่า (snapshot ราคา ณ เวลาออกบิล)

### 2. ค่าอื่น (Additional Fees) — configurable ต่อห้อง
รองรับค่าบริการเพิ่มเติมรายเดือน กำหนดต่อห้อง เช่น:
- ค่า WiFi, ค่าที่จอดรถ, ค่าส่วนกลาง
- เก็บเป็น JSON array `{ name, amount }` ใน Room model
- แสดงแยกรายการในบิล

### 3. Multi-property — รองรับตั้งแต่ Phase 1
เพิ่ม `property_id` ใน schema ตั้งแต่แรก migration ทีหลังแพงกว่า
- Owner คนเดียวมีหลาย property ได้
- Dashboard กรอง per property หรือดูรวมทั้งหมด

### 4. PromptPay — Phase 1: Generate QR + Manual Confirm
- สร้าง PromptPay QR (มาตรฐาน EMVCo) จาก เบอร์/เลขบัตร ของเจ้าของ
- ผู้เช่า scan จ่าย → แนบ slip รูปภาพ
- Staff/Owner กด "ยืนยันรับเงิน" ด้วยตัวเอง → ระบบออกใบเสร็จ
- **Phase 2:** auto-reconcile ผ่าน bank webhook หรือ Omise

---

## Core Data Model

```
Owner
 └── Property (อาคาร/หอพัก)
      ├── electric_rate, water_rate
      └── Room (ห้อง)
           ├── type, size, base_rent, deposit
           ├── additional_fees: [{ name, amount }]
           └── Lease (สัญญา) ── Tenant (ผู้เช่า)
                ├── start_date, end_date, agreed_rent
                └── MeterReading (มิเตอร์รายเดือน)
                     ├── electric_prev/curr → units × rate
                     ├── water_prev/curr → units × rate
                     └── Invoice (บิล)
                          ├── rent + electric + water + additional_fees
                          ├── promptpay_qr
                          └── Payment
                               └── Receipt (ใบเสร็จ)
```

---

## Features

### Phase 1 — MVP

#### Auth
- Owner สมัคร/ล็อกอิน (JWT)
- Role: `OWNER` (full access) · `STAFF` (daily ops, no settings)
- First registered user = Owner

#### Property Management
- เพิ่ม/แก้ไข/ลบ property
- ตั้ง `electric_rate` และ `water_rate` ต่อ property
- ตั้ง PromptPay number (เบอร์โทร / เลขบัตรประชาชน) ต่อ property

#### Room Management
- เพิ่มห้องพร้อมชั้น, เลขห้อง, ประเภท, ขนาด, ราคาเช่า, เงินมัดจำ
- ค่าบริการเพิ่มเติมรายเดือนต่อห้อง (WiFi, ที่จอดรถ ฯลฯ)
- สถานะห้อง: ว่าง / มีผู้เช่า / ปิดซ่อม

#### Tenant & Lease
- บันทึกข้อมูลผู้เช่า (ชื่อ, เบอร์, LINE ID, เลขบัตร)
- ผูกสัญญากับห้อง: วันเข้า, วันออก, ราคาที่ตกลง
- บันทึกเลขมิเตอร์แรกเข้า (น้ำ/ไฟ)
- ยกเลิกสัญญา / ย้ายออก พร้อมคืนมัดจำ

#### Meter Reading
- บันทึกเลขมิเตอร์น้ำ/ไฟรายเดือนต่อห้อง
- คำนวณยูนิตอัตโนมัติ: `curr - prev`
- แสดงเลขก่อนหน้าอัตโนมัติเพื่อลดความผิดพลาด
- บันทึกรวมหลายห้องในครั้งเดียว (bulk entry)

#### Invoice (บิล)
- ออกบิลรายเดือนต่อห้องอัตโนมัติ
- รายการ: ค่าเช่า + ค่าไฟ + ค่าน้ำ + ค่าอื่น
- Snapshot ราคา ณ วันออกบิล (ไม่กระทบถ้าเปลี่ยน rate ทีหลัง)
- สถานะบิล: pending / paid / overdue

#### Payment & Receipt
- PromptPay QR อัตโนมัติต่อบิล (จำนวนเงินตรง)
- ผู้เช่าแนบรูป slip
- Staff/Owner กด confirm → ระบบออกใบเสร็จ
- บันทึกวันที่รับเงิน, ช่องทางชำระ

#### Dashboard
- สรุป: ห้องทั้งหมด / ว่าง / มีผู้เช่า
- ยอดที่ต้องเก็บเดือนนี้
- ยอดที่เก็บได้แล้ว / ค้างชำระ
- รายการค้างชำระ (เกิน X วัน)

---

### Phase 2

| Feature | รายละเอียด |
|---|---|
| PDF Invoice | ออกบิลเป็น PDF ส่งหรือพิมพ์ได้ |
| PDF Receipt | ใบเสร็จรับเงิน PDF มีเลขที่ใบเสร็จ |
| PDF Contract | template สัญญาเช่าไทย พร้อมข้อมูลผู้เช่า/ห้อง |
| Line Notify | แจ้งเตือนบิลออกแล้ว, ค้างชำระ, สัญญาใกล้หมด |
| Reports | รายได้รายเดือน, อัตราเข้าพัก, ห้องค้างนาน |
| Expense Tracking | บันทึกค่าใช้จ่ายซ่อมแซม/ส่วนกลาง |

---

### Phase 3

| Feature | รายละเอียด |
|---|---|
| Tenant Portal | ผู้เช่า login ดูบิล ประวัติชำระ แจ้งปัญหา |
| Auto-Reconcile | PromptPay webhook / Omise ยืนยันการชำระอัตโนมัติ |
| Mobile PWA | ใช้งานบนมือถือ (เจ้าของ + ผู้เช่า) |
| SaaS Multi-tenant | แยก workspace ต่อเจ้าของ สำหรับ scale ขาย |

---

## Folder Structure

```
room-rental/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── index.js
│   │   ├── middleware/
│   │   │   └── auth.js
│   │   └── routes/
│   │       ├── auth.js
│   │       ├── properties.js
│   │       ├── rooms.js
│   │       ├── tenants.js
│   │       ├── leases.js
│   │       ├── meters.js
│   │       ├── invoices.js
│   │       └── payments.js
│   ├── .env
│   └── package.json
└── frontend/
    ├── src/
    │   ├── pages/
    │   │   ├── Dashboard.jsx
    │   │   ├── Properties.jsx
    │   │   ├── Rooms.jsx
    │   │   ├── Tenants.jsx
    │   │   ├── Meters.jsx
    │   │   ├── Invoices.jsx
    │   │   └── Payments.jsx
    │   ├── components/
    │   ├── api/
    │   │   └── axios.js
    │   └── App.jsx
    └── package.json
```

---

## Getting Started

```bash
# Backend
cd room-rental/backend
npm install
cp .env.example .env        # ตั้ง DATABASE_URL + JWT_SECRET
npx prisma db push
npm run dev                 # port 3004

# Frontend
cd room-rental/frontend
npm install
npm run dev                 # port 5173
```

---

## Environment Variables

```env
# backend/.env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/room_rental"
JWT_SECRET="your-secret-key"
PORT=3004
PROMPTPAY_ID=""             # เบอร์โทร หรือ เลขบัตรประชาชน (ตั้งต่อ property ในภายหลัง)
```
