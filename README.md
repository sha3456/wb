# 🏅 نظام وسام — Backend API

## Tech Stack
- **Node.js** + **Express.js**
- **MongoDB** + **Mongoose**
- **JWT** for authentication
- **pdfkit** for PDF certificate generation
- **qrcode** for QR generation

---

## Project Structure

```
wasam-backend/
├── config/
│   └── db.js                  # MongoDB connection
├── controllers/
│   ├── authController.js      # Login / register / getMe
│   ├── activityController.js  # CRUD + QR generation
│   ├── participationController.js  # QR scan + manual + approve
│   ├── certificateController.js    # PDF certificate download
│   ├── statsController.js     # Dashboard statistics
│   └── userController.js      # Student management
├── middleware/
│   ├── auth.js                # protect + restrictTo
│   └── errorHandler.js        # Central error handler
├── models/
│   ├── User.js                # Teacher & Student
│   ├── Activity.js            # Activity + virtual status
│   ├── Participation.js       # QR/manual registrations
│   └── Medal.js               # Bronze / Silver / Gold
├── routes/
│   ├── auth.js
│   ├── activities.js
│   ├── participations.js
│   ├── certificates.js
│   ├── stats.js
│   └── users.js
├── utils/
│   ├── medals.js              # Medal award logic
│   ├── certificate.js         # PDF generation
│   └── seeder.js              # Demo data seeder
├── .env.example
├── server.js                  # Entry point
└── package.json
```

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
```

### 3. Seed demo data
```bash
npm run seed
```

### 4. Start the server
```bash
# Development (with nodemon)
npm run dev

# Production
npm start
```

Server runs on `http://localhost:5000`

---

## API Reference

### Auth
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/login` | Public | تسجيل الدخول |
| POST | `/api/auth/register` | Public | تسجيل حساب جديد |
| GET | `/api/auth/me` | Auth | بيانات المستخدم الحالي |
| PATCH | `/api/auth/change-password` | Auth | تغيير كلمة المرور |

### Activities
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/activities` | Auth | جميع الأنشطة |
| GET | `/api/activities/:id` | Auth | نشاط محدد |
| POST | `/api/activities` | Teacher | إضافة نشاط |
| PATCH | `/api/activities/:id` | Teacher | تعديل نشاط |
| DELETE | `/api/activities/:id` | Teacher | حذف نشاط |
| GET | `/api/activities/:id/qr` | Teacher | QR Code للنشاط |
| GET | `/api/activities/:id/participants` | Teacher | المشاركون |

### Participations
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/participations` | Auth | المشاركات |
| POST | `/api/participations/scan` | Student | مسح QR |
| POST | `/api/participations/manual` | Teacher | تسجيل يدوي |
| PATCH | `/api/participations/:id/approve` | Teacher | اعتماد مشاركة |
| PATCH | `/api/participations/:id/reject` | Teacher | رفض مشاركة |

### Certificates
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/certificates/student/:id` | Auth | شهادات طالبة |
| GET | `/api/certificates/:participationId/download` | Auth | تحميل شهادة PDF |

### Stats
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/stats/overview` | Teacher | إحصائيات عامة |
| GET | `/api/stats/leaderboard` | Teacher | ترتيب الطالبات |
| GET | `/api/stats/monthly` | Teacher | إحصائيات شهرية |
| GET | `/api/stats/medals-distribution` | Teacher | توزيع الأوسمة |
| GET | `/api/stats/student/:id` | Auth | إحصائيات طالبة |

### Users
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/users` | Teacher | جميع الطالبات |
| POST | `/api/users` | Teacher | إنشاء حساب طالبة |
| GET | `/api/users/:id` | Teacher | بيانات طالبة |
| PATCH | `/api/users/:id` | Auth | تحديث بيانات |
| DELETE | `/api/users/:id` | Teacher | حذف حساب |

---

## Demo Accounts (after seed)

| Role | Email | Password |
|------|-------|----------|
| 👩‍🏫 Teacher | teacher@school.sa | 123456 |
| 👩‍🎓 Student | sara@school.sa | 123456 |
| 👩‍🎓 Student | noura@school.sa | 123456 |

---

## Medal System

| Medal | Threshold |
|-------|-----------|
| 🥉 وسام المشاركة | 3 participations |
| 🥈 وسام النشاط | 5 participations |
| 🥇 وسام التميز | 10 participations |

Medals are awarded automatically after each approved participation.

---

## QR Scan Security

1. **Time-locked** — QR only works between `startTime` and `endTime`
2. **One-time** — each student can only scan once per activity
3. **Token-based** — each activity has a unique UUID token embedded in the QR
4. **Optional GPS** — if activity has coordinates, student location is verified within radius

---

## Connecting Frontend

In your React app's `.env`:
```
REACT_APP_API_URL=http://localhost:5000/api
```
